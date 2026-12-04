import { promises as fs } from 'node:fs';
import { generateWithAgentCli, type ImageProviderConfig } from './broll.js';
import { generateChatGptImages, type ChatGptImageOptions, type ChatGptImageRequest, type ChatGptImageResult } from './chatgpt-images.js';
import { recordUsage } from './usage.js';
import { reportStep } from './pipelines.js';

/**
 * Owner rule (2026-12-03): pictures for Pooja's and every clinic's reels come from Codex image generation ($imagegen,
 * the ChatGPT plan, no browser) first; ChatGPT in Chrome only makes the ones Codex could not. Same result shape as
 * generateChatGptImages, so call sites swap one for the other. `byCodex` = how many Codex made.
 */
export type CodexFirstResult = ChatGptImageResult & { byCodex: number };

export function codexRequestPrompt(request: ChatGptImageRequest) {
  return [
    request.prompt.trim(),
    '',
    `Aspect: ${request.aspect === '9:16' ? 'vertical 9:16 (portrait)' : 'horizontal 16:9'}.`,
    request.check ? 'Follow the look the prompt describes exactly (a 3D cartoon illustration, never photorealistic). No text, letters or numbers.'
      : request.designed ? 'This is a DESIGNED picture: follow the prompt exactly, including its exact text and the logo.' : 'Photorealistic, no text, logos or watermarks unless the prompt asks for them.',
    ...(request.references?.length ? ['Use the attached reference image(s) exactly as the prompt describes.'] : []),
    ...(request.check ? ['', `Before you finish, open the picture you made and check it: ${request.check} If it fails any point, make it again with the problem fixed (at most 2 more tries) and save only the final picture.`] : []),
  ].join('\n');
}

export async function generateImagesCodexFirst(options: ChatGptImageOptions & {
  codex: Pick<ImageProviderConfig, 'codexBin' | 'codexModel'>;
  /** Tests swap the Codex maker. */
  makeCodex?: (request: ChatGptImageRequest) => Promise<void>;
  makeChatGpt?: (options: ChatGptImageOptions) => Promise<ChatGptImageResult>;
  /** Orchestration: which maker runs first and which (if any) makes the missing ones. Default Codex, then ChatGPT. */
  order?: Array<'codex' | 'chatgpt'>;
  step?: string;
  /** The step's Codex image model and effort (AI map); empty = the app default (gpt-6-luna, low). */
  codexModel?: string; codexEffort?: string;
}): Promise<CodexFirstResult> {
  const order = options.order?.length ? options.order : ['codex', 'chatgpt'] as const;
  if (order[0] === 'chatgpt') {
    // ChatGPT first: the same flow with the makers swapped round.
    const chat = await (options.makeChatGpt ?? generateChatGptImages)(options)
      .catch((error) => { void reportStep(options.step, { ok: false, error }); return Object.assign([] as ChatGptImageRequest[], { lastMessage: error instanceof Error ? error.message : String(error), logPath: '' }); });
    const missing = options.requests.filter((r) => !chat.includes(r));
    if (!missing.length) { await reportStep(options.step, { ok: true }); return Object.assign(chat, { byCodex: 0 }); }
    if (!order.includes('codex')) { await reportStep(options.step, { ok: false, error: chat.lastMessage || 'ChatGPT made no picture' }); return Object.assign(chat, { byCodex: 0 }); }
    options.onLine?.(`ChatGPT missed ${missing.length}; Codex image gen makes ${missing.length === 1 ? 'it' : 'those'}…`);
    const rest = await generateImagesCodexFirst({ ...options, requests: missing, order: ['codex'], step: undefined });
    const ordered = options.requests.filter((r) => chat.includes(r) || rest.includes(r));
    await reportStep(options.step, rest.length ? { ok: true, backup: 'Codex image gen' } : { ok: false, error: rest.lastMessage || chat.lastMessage });
    return Object.assign(ordered, { lastMessage: rest.lastMessage || chat.lastMessage, logPath: chat.logPath, byCodex: rest.byCodex });
  }
  const requests = options.requests;
  const have = async (file: string) => ((await fs.stat(file).catch(() => null))?.size ?? 0) > 10_000;
  const log = (line: string) => options.onLine?.(line);
  const made: ChatGptImageRequest[] = [];
  const makeCodex = options.makeCodex ?? (options.codex.codexBin
    ? async (request: ChatGptImageRequest) => {
      await generateWithAgentCli('codex-cli', codexRequestPrompt(request), { ...options.codex, codexImageModel: options.codexModel, codexImageEffort: options.codexEffort } as ImageProviderConfig, options.workDir, request.outputPath, request.references ?? []);
    }
    : undefined);
  if (makeCodex && requests.length) {
    log(`Codex image gen: ${requests.length} picture${requests.length === 1 ? '' : 's'}…`);
    let next = 0;
    const worker = async () => {
      while (next < requests.length) {
        const request = requests[next++];
        for (let attempt = 0; attempt < 2 && !(await have(request.outputPath)); attempt++) {
          if (options.signal?.aborted) throw new Error('Stopped.');
          try { await makeCodex(request); } catch (error) { log(`codex ${request.id}: ${error instanceof Error ? error.message.slice(0, 160) : String(error)}`); }
        }
        if (await have(request.outputPath)) { made.push(request); await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'pictures' }).catch(() => undefined); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  } else if (!options.codex.codexBin) log('Codex CLI not found; using ChatGPT in Chrome.');
  const byCodex = made.length;
  const missing = requests.filter((r) => !made.includes(r));
  if (missing.length && !order.includes('chatgpt')) {
    await reportStep(options.step, { ok: false, error: `Codex made ${byCodex} of ${requests.length}` });
    return Object.assign(requests.filter((r) => made.includes(r)), { lastMessage: `Codex made ${byCodex} of ${requests.length}`, logPath: '', byCodex });
  }
  let lastMessage = byCodex ? `Codex made ${byCodex} of ${requests.length}` : ''; let logPath = '';
  if (missing.length) {
    if (byCodex || makeCodex) log(`Codex missed ${missing.length}; ChatGPT in Chrome makes ${missing.length === 1 ? 'it' : 'those'}…`);
    const chat = await (options.makeChatGpt ?? generateChatGptImages)({ ...options, requests: missing })
      .catch((error) => Object.assign([] as ChatGptImageRequest[], { lastMessage: error instanceof Error ? error.message : String(error), logPath: '' }));
    made.push(...chat); lastMessage = chat.lastMessage || lastMessage; logPath = chat.logPath;
  }
  await reportStep(options.step, made.length === requests.length ? { ok: true, ...(missing.length ? { backup: 'ChatGPT in Chrome' } : {}) } : { ok: false, error: lastMessage || 'pictures missing' });
  // Keep the callers' order.
  const ordered = requests.filter((r) => made.includes(r));
  return Object.assign(ordered, { lastMessage, logPath, byCodex });
}
