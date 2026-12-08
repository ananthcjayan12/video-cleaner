// npm run stick:duo -- examples/clinic-onam.json [projects-directory] [--voice-only]
// --voice-only: make and save the dialogue audio and the stick draft, but skip the video render (listen first).
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, promises as fs } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { atomicWriteJson, saveProject, type Project, type Word } from '../server/project-store.js';
import { loadClinic } from '../server/brand-setup.js';
import { cleanDuoLines, loadCinemaCast, makeDuoDialogue, spokenText, type DuoLine, type DuoSpeaker } from '../server/stick-duo.js';
import { loadStudioSettings } from '../server/stick-narration.js';
import { renderStickReel, saveStickDraft, stickAssetsDir, type StickDuoLook } from '../server/stick-reel.js';

type Speaker = DuoSpeaker;
/**
 * Optional episode settings:
 * - voices.vackachan: an ElevenLabs personal voice name or ID; always spoken with eleven_v3 (default "Jithu", the
 *   achayan mimicry clone). Write v3 tags in his lines ([shouting], [laughs], [sarcastic]...) for exact expressions.
 * - voices.jithu: a Gemini prebuilt voice name (default: the Stick Studio voice). Jithu is always Gemini, recorded
 *   exactly like his solo stick reels (Stick Studio settings, all his lines in one take, cut back into lines).
 * - vackachanSpeed: tempo for Vackachan's lines, 0.9–1.4, pitch kept (default 1.3, approved 2026-12-02).
 * - stability: ElevenLabs v3 stability, 0 (most acted), 0.5 (natural, default) or 1 (robust).
 * - tracker: up to three chapter labels shown on top, as in Cinematic reels.
 * - set: path to a background picture, as in Cinematic reels.
 */
type Episode = { clinicEndCard?: boolean; duoLook?: StickDuoLook; cinemaCast?: boolean; jithuElevenVoiceId?: string; clinicBrand?: string; title: string; lines: DuoLine[]; voices?: Partial<Record<Speaker, string>>; stability?: number; vackachanSpeed?: number; tracker?: string[]; set?: string };
const run = promisify(execFile);
const ffmpeg = (args: string[]) => run('ffmpeg', args, { maxBuffer: 8 * 1024 * 1024 });
const json = async (file: string) => JSON.parse(await fs.readFile(file, 'utf8'));
const home = os.homedir();
const voiceOnly = process.argv.includes('--voice-only');
const args = process.argv.slice(2).filter((a) => a !== '--voice-only');
if (!args[0]) throw new Error('Pass an episode JSON with title and lines. See examples/clinic-onam.json.');
const episode = await json(args[0]) as Episode;
if (episode.clinicBrand && !/^[a-z0-9-]+$/.test(episode.clinicBrand)) throw new Error('Invalid clinic brand.');
const clinic = episode.clinicBrand ? await loadClinic(episode.clinicBrand) : undefined;
if (clinic) {
  const fill = (text: string) => text.replace(/\{\{(clinicName|doctorName|place|phone|instagram)\}\}/g, (_, field: 'clinicName' | 'doctorName' | 'place' | 'phone' | 'instagram') => {
    const value = clinic[field];
    if (!value) throw new Error('Missing clinic field ' + field);
    return value;
  });
  episode.lines = episode.lines.map(line => ({ ...line, text: fill(line.text), card: line.card && fill(line.card) }));
}
const cinemaCast = episode.cinemaCast && episode.clinicBrand
  ? await loadCinemaCast(episode.clinicBrand)
  : undefined;
if (episode.cinemaCast && !cinemaCast) throw new Error('Configure the cinema cast for this clinic first.');
const lines = cleanDuoLines(episode.lines);
if (!episode.title || !lines.length || lines.length !== episode.lines?.length) throw new Error('Expected a title and 1–40 valid dialogue lines (speaker jithu or vackachan, text, optional pose, face, card, offscreen).');
const config = await json(path.join(home, '.video-cleaner/config.json'));
const root = path.resolve(args[1] ?? path.join(home, 'VideoCleaner/projects'));
const id = randomUUID();
const dir = path.join(root, id);
await fs.mkdir(dir, { recursive: true });
const sourcePath = path.join(dir, 'dialogue.wav');
const { words, scenes, seconds } = await makeDuoDialogue({
  lines, endCard: episode.clinicEndCard && clinic?.clinicName ? { title: clinic.clinicName, subtitle: [clinic.place, clinic.phone].filter(Boolean).join(' · ') } : undefined, studio: await loadStudioSettings(), geminiApiKey: config.geminiApiKey, elevenLabsApiKey: config.elevenLabsApiKey,
  cacheDir: path.join(home, '.video-cleaner/stick-studio/duo-takes'), outWav: sourcePath,
  voices: { jithuElevenVoiceId: episode.jithuElevenVoiceId, vackachanVoice: process.env.VACKACHAN_VOICE_ID || episode.voices?.vackachan, jithuVoice: process.env.JITHU_VOICE || episode.voices?.jithu, stability: episode.stability, vackachanSpeed: episode.vackachanSpeed, ...cinemaCast },
  log: (m) => console.log(m), progress: (stage) => console.log(stage),
});
const now = new Date().toISOString();
const project: Project = { id, workspaceId: episode.clinicBrand, workDir: dir, name: episode.title, createdAt: now, updatedAt: now, sourcePath, sourceName: 'dialogue.wav', media: { duration: seconds, size: (await fs.stat(sourcePath)).size, hdr: false }, transcript: { text: lines.map((l) => spokenText(l.text)).join(' '), words } };
await saveProject(project);

// The set picture lives in the project's stick-assets folder, like a Cinematic reel's set.
let set: string | undefined;
if (episode.set) {
  set = 'set' + (path.extname(episode.set).toLowerCase() || '.jpg');
  await fs.mkdir(stickAssetsDir(project), { recursive: true });
  await fs.copyFile(path.resolve(path.dirname(args[0]), episode.set), path.join(stickAssetsDir(project), set));
}
const draft = await saveStickDraft(project, { version: 2, style: 'vackachan-jithu', faces: 'stick-demo', duoLook: episode.duoLook, scenes, words, music: 0.25, sfx: 0.75, useOpenverse: true,
  ...(episode.tracker?.length ? { tracker: episode.tracker } : {}), ...(set ? { set } : {}) });
if (voiceOnly) { console.log('Voice only. Listen to:', sourcePath); process.exit(0); }
const exportsDir = path.join(dir, 'exports');
await fs.mkdir(exportsDir, { recursive: true });
const exportName = episode.duoLook ? 'clinic-cinema.mp4' : 'vackachan-jithu.mp4';
const output = path.join(exportsDir, exportName);
const visual = path.join(dir, 'visual.mp4');
let progress = -1;
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => existsSync(p));

// The renderer's browser loads the set over HTTP: serve this project's stick-assets folder on a local port while rendering.
const assets = stickAssetsDir(project);
const server = createServer(async (req, res) => {
  const name = path.basename(decodeURIComponent(req.url ?? ''));
  try { res.end(await fs.readFile(path.join(assets, name))); } catch { res.statusCode = 404; res.end(); }
});
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const assetBase = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
console.log('Rendering', dir);
try {
  await renderStickReel({ project, draft, output, visual, chromeBin: chrome, ffmpeg, assetBase, progress: (n, stage) => { const step = Math.floor(n * 10); if (step !== progress) { console.log(stage); progress = step; } } });
} finally { server.close(); }
await atomicWriteJson(path.join(dir, 'stick-render.json'), { state: 'ready', progress: 1, url: '/api/projects/' + id + '/exports/' + exportName });
await fs.rm(visual, { force: true });
console.log(output);
