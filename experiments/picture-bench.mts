// Time one picture per engine on the same prompt: npx tsx experiments/picture-bench.mts <outDir> codex|chatgpt [codex|chatgpt]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { generateWithAgentCli } from '../server/broll.js';
import { generateChatGptImagesHere } from '../server/chatgpt-images.js';

const [out, ...engines] = process.argv.slice(2);
await fs.mkdir(out, { recursive: true });
const prompt = `A cinematic film still, vertical 2:3. Night, a small dental clinic on a Kerala town street during Onam: the rolling shutter is pulled down and padlocked, a marigold pookalam on the step, warm sodium street light, a young Malayali man in a mundu holding his cheek in pain, looking at his phone which glows on his face. Shot on ARRI Alexa, 35mm anamorphic lens, shallow depth of field, soft haze, teal-and-amber grade, natural film grain. Photorealistic, real skin texture. No text, no logos.`;
const codexBin = '/home/ananthu/.npm-global/bin/codex';
await Promise.all(engines.map(async (engine) => {
  const file = path.join(path.resolve(out), `${engine}.png`);
  const t0 = Date.now();
  try {
    if (engine === 'codex') await generateWithAgentCli('codex-cli', prompt, { codexBin } as never, path.resolve(out), file);
    else await generateChatGptImagesHere({ engine: { provider: 'claude', model: 'claude-opus-5-5', claudeBin: '/home/ananthu/.local/bin/claude' }, workDir: path.resolve(out), requests: [{ id: 'bench', prompt, outputPath: file, aspect: '9:16' }], timeoutMs: 15 * 60_000 } as never);
    console.log(engine, 'ok', Math.round((Date.now() - t0) / 1000) + 's', file);
  } catch (error) { console.log(engine, 'FAILED', Math.round((Date.now() - t0) / 1000) + 's', error instanceof Error ? error.message.slice(0, 300) : error); }
}));
