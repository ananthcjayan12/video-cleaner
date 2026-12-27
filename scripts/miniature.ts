/**
 * Miniature stories by hand (the app uses the same maker, server/miniature.ts):
 *   tsx scripts/miniature.ts library                        cut-outs for poses in cast.json that have none yet
 *   tsx scripts/miniature.ts caption <account> <title> <script.md> <dir>   post.json: caption and hashtags
 *   tsx scripts/miniature.ts make <account> <title> <script.md> <dir> [voices|plan|pictures|film]
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateWithAgentCli } from '../server/broll.js';
import { cutPoses, loadCast, makeMiniature, miniatureCaptionPrompt, miniatureLibrary, parseMiniScript, type MiniatureTools, type MiniStep } from '../server/miniature.js';
import { alignKnownScript } from '../server/stt.js';
import { generateStructuredText } from '../server/text-models.js';

const [what, account, title, scriptFile, dir, until] = process.argv.slice(2); const config = JSON.parse(await fs.readFile(path.join(os.homedir(), '.video-cleaner', 'config.json'), 'utf8')); const lib = miniatureLibrary();
const codexBin = path.join(os.homedir(), '.local', 'bin', 'codex-practireel'); const work = dir ?? path.join(lib, 'work'); await fs.mkdir(work, { recursive: true }); let last = '';
const tools: MiniatureTools = {
  elevenLabsKey: config.elevenLabsApiKey, geminiKey: config.geminiApiKey, ffmpegBin: 'ffmpeg', chromeBin: '/opt/google/chrome/chrome', python: path.join(os.homedir(), '.video-cleaner', 'rembg-venv', 'bin', 'python'), account, project: path.basename(work), music: true,
  ask: (task, prompt, schema) => generateStructuredText({ choice: { provider: 'claude-cli', model: task === 'plan' ? 'claude-opus-5-5' : 'claude-sonnet-5-6', effort: 'medium' } as never, config: { claudeBin: 'claude' } as never, workDir: work, outputName: `mini-${task}`, prompt, schema }),
  look: async (prompt, image, schema) => { const copy = path.join(work, `look-${path.basename(image)}`); await fs.copyFile(image, copy); try { return await generateStructuredText({ choice: { provider: 'gemini', model: 'gemini-3.8-flash' } as never, config: { geminiApiKey: config.geminiApiKey } as never, workDir: work, outputName: 'mini-look', prompt, schema, images: [copy] }); } finally { await fs.rm(copy, { force: true }); } },
  images: async (requests) => { let next = 0; const made: string[] = []; await Promise.all(Array.from({ length: 5 }, async () => { while (next < requests.length) { const q = requests[next++]; for (let i = 0; i < 2 && !(await fs.stat(q.outputPath).catch(() => null)); i += 1) await generateWithAgentCli('codex-cli', q.prompt, { codexBin } as never, work, q.outputPath, q.references).catch((error) => console.error(q.id, String(error).slice(0, 200))); made.push(q.id); } })); return made; },
  align: async (audio, text) => (await alignKnownScript(audio, text, { apiKey: config.elevenLabsApiKey, ffmpegBin: 'ffmpeg', workDir: work })).words,
  heavy: (_label, fn) => fn(), say: (detail) => { const line = detail.replace(/\d+%/, ''); if (line !== last) console.log(new Date().toISOString().slice(11, 19), path.basename(work), detail); last = line; },
};
if (what === 'library') {
  const cast = (await loadCast())!; const jobs = Object.values(cast.members).flatMap((m) => (m.kind === 'doctor' ? Object.keys(m.poses) : [m.base.replace(/\.png$/, '')])).map((id) => ({ id, raw: path.join(lib, 'raw', `${id}.png`), publicDir: path.join(lib, 'public'), maskDir: path.join(lib, 'mask') }));
  await cutPoses(jobs, tools, work);
} else if (what === 'caption') {
  const cast = (await loadCast())!; const prompt = miniatureCaptionPrompt({ title, lines: parseMiniScript(await fs.readFile(scriptFile, 'utf8')), cast, doctors: cast.accounts[account].doctors });
  const post = await tools.ask('caption', prompt, { type: 'object', additionalProperties: false, required: ['caption', 'hashtags'], properties: { caption: { type: 'string' }, hashtags: { type: 'array', items: { type: 'string' } } } });
  await fs.writeFile(path.join(work, 'post.json'), JSON.stringify(post, null, 1));
} else { const done = await makeMiniature(work, title, await fs.readFile(scriptFile, 'utf8'), tools, (step) => console.log(new Date().toISOString().slice(11, 19), path.basename(work), `== ${step}`), until as MiniStep); if (done) console.log(done.video, done.duration); }
process.exit(0);
