/** The API behind "Set up PractiReel" (clinic-setup.ts): called by the audits app's server with its key (x-setup-key), or
 *  by the owner signed in here. Never by a clinic's login. */
import { execFile } from 'node:child_process';
import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import express from 'express';
import { DARK_CARD, drawEndCard, type EndCardColours } from './clinic-endcard.js';
import { makeEndCard } from './brand-outro.js';
import { loadClinic, setupDir } from './brand-setup.js';
import { brandDir, loadBrandTheme } from './brand-theme.js';
import { nichePack } from './niche-packs.js';
import { cleanDoctors } from './clinic-doctors.js';
import { clinicPersona, clinicPersonaId, cleanPoses } from './clinic-thumbs.js';
import * as kit from './clinic-setup.js';
import * as onboard from './clinic-onboard.js';
import { openPassword } from './member-passwords.js';
import { openLinks } from './shared-media.js';
import { looksDir } from './talking-head.js';
import { ELEVEN_TTS_MODEL, saveStudioSettings } from './stick-narration.js';
import { composeStickThumbnail, nextThumbLook, personaLooks, personaPoseDir, preparePose, type JithuPose, type StickThumbText, type ThumbPersona } from './stick-thumbnail.js';
import { addMember, createWorkspace, loadWorkspaces, saveWorkspaces, updateWorkspace } from './workspaces.js';

const exec = promisify(execFile);
export type SetupDeps = {
  configDir: string; isAdmin: (req: express.Request) => Promise<boolean>; ownerUsername: () => Promise<string | undefined>;
  tools: () => Promise<{ ffmpegBin?: string; chromeBin?: string; elevenLabsApiKey?: string }>;
  uploads: { create: (input: { name: unknown; size: unknown }) => Promise<unknown>; append: (id: string, offset: number, req: express.Request) => Promise<unknown>; video: (id: string) => Promise<string>; seconds: (file: string) => Promise<number> };
  /** One structured answer from the AI (images must sit in workDir). */
  ask: (options: { workDir: string; prompt: string; schema: Record<string, unknown>; images?: string[]; name: string }) => Promise<unknown>;
  /** A doctor's recording as short written requests. */
  voiceNote: (options: { file: string; workDir: string; prompt: string }) => Promise<string>;
  /** Headline, photo and icons for one sample thumbnail. */
  thumbText: (options: { persona: ThumbPersona; poses: JithuPose[]; title: string; idea: string; notes?: string; recent: string[]; workDir: string }) => Promise<StickThumbText>;
  /** Write one planned reel's script into "Script to check"; it waits for approval. Returns its id. */
  writeScript: (options: { workspaceId: string; doctor: string; day: string; time: string; title: string; idea: string }) => Promise<string>;
  /** Which of these scripts still wait, are approved, or are gone. */
  scripts: (workspaceId: string, ids: string[]) => Promise<Record<string, 'waiting' | 'approved'>>;
  connected: (workspaceId: string) => Promise<boolean>;
};
const running = new Map<string, Promise<void>>(); const writing = new Map<string, Promise<void>>();
const bad = (message: string, status = 400) => Object.assign(new Error(message), { status });
const exists = async (file: string) => Boolean(await fs.stat(file).catch(() => null));
const LOGO_NAMES = ['logo-setup.png', 'logo-light.png', 'logo-dark.png', 'logo.png', 'logo.jpg'];

async function setupToken(configDir: string) {
  const file = path.join(configDir, 'setup-token'); const saved = (await fs.readFile(file, 'utf8').catch(() => '')).trim(); if (saved) return saved;
  const token = randomBytes(32).toString('base64url'); await fs.writeFile(file, token, { mode: 0o600 }); return token;
}
/** Light or dark card, whichever the logo reads on; a logo with a solid background gets that colour behind it. */
export async function cardColours(ffmpegBin: string, logo?: string): Promise<EndCardColours> {
  if (!logo) return DARK_CARD;
  const { stdout } = await exec(ffmpegBin, ['-v', 'error', '-i', logo, '-vf', 'scale=64:64:flags=neighbor,format=rgba', '-frames:v', '1', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 20 }) as unknown as { stdout: Buffer };
  const at = (i: number) => [stdout[i * 4], stdout[i * 4 + 1], stdout[i * 4 + 2], stdout[i * 4 + 3]]; const light = ([r, g, b]: number[]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const corners = [0, 63, 63 * 64, 64 * 64 - 1].map(at); const solid = corners.every((c) => c[3] > 240);
  const LIGHT = (ground: string): EndCardColours => ({ ground, ink: '#16201D', soft: '#4C5A56', accent: '#2F6B5E' });
  if (solid) { const ground = `#${corners[0].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`; return light(corners[0]) > 0.6 ? LIGHT(ground) : light(corners[0]) < 0.25 ? { ...DARK_CARD, ground } : { ...DARK_CARD, ground, ink: '#FFFFFF', soft: '#FFFFFF', accent: '#FFFFFF' }; }
  let sum = 0; let n = 0; for (let i = 0; i < 4096; i++) { const c = at(i); if (c[3] > 128) { sum += light(c); n++; } }
  return n && sum / n < 0.5 ? LIGHT('#F7F5F0') : DARK_CARD;
}

export function clinicSetupRoutes(app: express.Express, deps: SetupDeps) {
  let token = ''; void setupToken(deps.configDir).then((value) => { token = value; }, (error) => console.error('[setup] no key:', error));
  const router = express.Router();
  router.use((req, res, next) => { void (async () => {
    const given = Buffer.from(req.get('x-setup-key') ?? ''); const want = Buffer.from(token);
    if ((want.length && given.length === want.length && timingSafeEqual(given, want)) || await deps.isAdmin(req)) return next();
    res.status(401).json({ error: 'Not allowed.' });
  })().catch(next); });
  const run = (work: (req: express.Request, res: express.Response) => Promise<unknown>) => (req: express.Request, res: express.Response) => { void work(req, res).then((body) => { if (!res.headersSent) res.json(body ?? { ok: true }); }).catch((error) => { if (!res.headersSent) res.status(error?.status ?? 500).json({ error: error instanceof Error ? error.message : String(error), ...(error?.expected !== undefined ? { expected: error.expected } : {}) }); }); };
  const need = async (req: express.Request) => { const setup = await kit.loadSetup(kit.setupKey(req.params.key)); if (!setup) throw bad('This setup was not started yet.', 404); return setup; };
  const filesOf = (setup: kit.ClinicSetup) => path.join(kit.setupDirOf(setup.key), 'files');
  const logoOf = async (setup: kit.ClinicSetup) => { const own = path.join(filesOf(setup), 'logo.png'); if (await exists(own)) return own; if (!setup.workspaceId) return undefined; for (const name of LOGO_NAMES) { const file = path.join(setupDir(setup.workspaceId), name); if (await exists(file)) return file; } return undefined; };
  const view = async (setup: kit.ClinicSetup) => {
    const { research: _research, ...clinic } = setup.clinic; const ids = setup.topics.flatMap((topic) => (topic.readyId ? [topic.readyId] : []));
    const states = setup.workspaceId && ids.length ? await deps.scripts(setup.workspaceId, ids) : {};
    // A change cut off by a restart is not "being made" for ever.
    const revisions = setup.revisions?.map((item) => (item.state === 'now' && !running.has(setup.key) ? { ...item, state: 'failed' as const, error: 'It was interrupted.' } : item));
    return { ...setup, ...(revisions ? { revisions } : {}), clinic: { ...clinic, logo: Boolean(await logoOf(setup)) }, busy: running.has(setup.key), writing: writing.has(setup.key), missing: kit.missingDetails(setup), problems: setup.stage === 'kit' ? kit.kitProblems(setup) : [],
      topics: setup.topics.map((topic) => ({ ...topic, state: topic.readyId ? states[topic.readyId] ?? 'gone' : topic.error ? 'failed' : 'planned' })),
      // the strip's colours as the reels draw it (the account's theme: bar = ribbon, icon and role = glow), for the audits app's preview
      doctors: await (async () => { const theme = await loadBrandTheme(setup.workspaceId, nichePack(setup.clinic.niche as Parameters<typeof nichePack>[0])); const colours = { bar: theme.ribbon, accent: theme.glow };
        return setup.doctors.map((doctor) => ({ ...doctor, strip: { ...kit.stripOf(doctor, setup.clinic), colours } })); })(), ...(setup.workspaceId ? { connected: await deps.connected(setup.workspaceId) } : {}) };
  };

  router.get('/:key', run(async (req) => { const setup = await kit.loadSetup(kit.setupKey(req.params.key)); return { setup: setup ? await view(setup) : null }; }));
  /** Details: created on the first save. The kit already made stays; changed names go into the strip and end screen on approval. */
  router.put('/:key', run(async (req) => {
    const key = kit.setupKey(req.params.key); const old = await kit.loadSetup(key); if (running.has(key)) throw bad('The kit is being made. Wait until it is ready.', 409);
    const now = new Date().toISOString();
    const setup: kit.ClinicSetup = { key, stage: old?.stage ?? 'details', steps: old?.steps ?? kit.emptySteps(), topics: old?.topics ?? [], createdAt: old?.createdAt ?? now, updatedAt: now, ...(old?.workspaceId ? { workspaceId: old.workspaceId } : {}), ...(old?.login ? { login: old.login } : {}), ...(old?.endscreen ? { endscreen: old.endscreen } : {}), ...(old?.samples ? { samples: old.samples } : {}), ...(old?.version ? { version: old.version } : {}), ...(old?.revisions ? { revisions: old.revisions } : {}), ...(old?.doctorOk ? { doctorOk: old.doctorOk } : {}),
      clinic: kit.cleanClinic(req.body?.clinic, old?.clinic), doctors: req.body?.doctors === undefined ? old?.doctors ?? [] : kit.cleanSetupDoctors(req.body.doctors, old?.doctors) };
    // Another phone, address or doctor name: the end screen is drawn again.
    if (old && setup.steps.endscreen.state === 'done' && JSON.stringify([old.clinic, old.doctors.map((d) => [d.name, d.degrees, d.role])]) !== JSON.stringify([setup.clinic, setup.doctors.map((d) => [d.name, d.degrees, d.role])])) setup.steps.endscreen = { state: 'wait' };
    return { setup: await view(await kit.saveSetup(setup)) };
  }));
  router.put('/:key/logo', express.raw({ type: () => true, limit: '12mb' }), run(async (req) => {
    const setup = await need(req); const { ffmpegBin } = await deps.tools(); if (!ffmpegBin) throw new Error('FFmpeg was not found.');
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw bad('Choose a picture of the logo.');
    const dir = filesOf(setup); await fs.mkdir(dir, { recursive: true }); const raw = path.join(dir, `logo-${randomUUID().slice(0, 8)}.bin`); await fs.writeFile(raw, req.body);
    try { await exec(ffmpegBin, ['-nostdin', '-v', 'error', '-y', '-i', raw, '-frames:v', '1', '-vf', "scale='min(1200,iw)':-2", path.join(dir, 'logo.png')], { timeout: 30_000 }); } catch { throw bad('That file could not be read as a picture.'); } finally { await fs.rm(raw, { force: true }); }
    setup.steps.endscreen = { state: 'wait' }; return { setup: await view(await kit.saveSetup(setup)) };
  }));
  router.post('/:key/uploads', run(async (req) => { await need(req); return deps.uploads.create({ name: req.body?.name, size: req.body?.size }); }));
  router.put('/:key/uploads/:id', run(async (req) => { await need(req); return deps.uploads.append(String(req.params.id), Number(req.query.offset), req); }));

  /** Tie the setup to an account that is already there, with the kit it has (Roots & Co., made by hand on 2026-12-21). */
  router.post('/:key/link', run(async (req) => {
    const setup = await need(req); const id = String(req.body?.workspaceId ?? ''); const data = await loadWorkspaces(); const workspace = data.workspaces.find((w) => w.id === id && w.id !== 'personal'); if (!workspace) throw bad('No such account.', 404);
    const clinic = await loadClinic(id) as Awaited<ReturnType<typeof loadClinic>> & { doctors?: unknown }; const doctors = cleanDoctors(clinic.doctors);
    setup.workspaceId = id; setup.login = data.members.find((m) => m.workspaceId === id)?.username;
    setup.clinic = kit.cleanClinic({ ...setup.clinic, ...Object.fromEntries(['clinicName', 'place', 'address', 'phone', 'hours', 'instagram', 'about'].flatMap((k) => ((clinic as any)[k] ? [[k, (clinic as any)[k]]] : []))), niche: workspace.niche, reelsPerMonth: workspace.reelsPerMonth ?? 30 }, setup.clinic);
    setup.doctors = await Promise.all(doctors.map(async (doctor): Promise<kit.SetupDoctor> => {
      const strip = doctor.nameStrip?.name ?? doctor.name; const dir = personaPoseDir({ id: clinicPersonaId(id, doctors.length > 1 ? doctor : undefined) } as ThumbPersona);
      const poses = cleanPoses(await fs.readFile(path.join(dir, 'poses.json'), 'utf8').then((text) => JSON.parse(text).poses, () => []));
      return { id: doctor.id, name: doctor.name, degrees: strip.startsWith(doctor.name) ? strip.slice(doctor.name.length).replace(/^,\s*/, '') : '', role: doctor.nameStrip?.role ?? '', pronoun: doctor.pronoun ?? 'they', topics: doctor.topics ?? '', videos: [],
        faces: (doctor.faceLooks ?? []).map((file) => ({ id: file.replace(/\.\w+$/, ''), file, keep: true })), poses: poses.map((pose) => ({ id: pose.id, label: pose.label, file: `pose-${pose.id}.png`, keep: true })),
        ...(doctor.cloneVoiceId ? { voiceId: doctor.cloneVoiceId, ...(doctor.voiceSettings?.stability === 1 ? { voicePick: 'steady' as const } : doctor.voiceSettings?.stability === 0 ? { voicePick: 'expressive' as const } : {}) } : {}) };
    }));
    return { setup: await view(await kit.saveSetup(setup)) };
  }));

  /** Makes everything that is not made yet; pressed again after a failure it carries on from what is missing. */
  router.post('/:key/make', run(async (req) => {
    const setup = await need(req); if (running.has(setup.key)) return { setup: await view(setup) };
    const have = setup.doctors.filter((doctor) => !doctor.videos.length && !(doctor.voiceId && doctor.faces?.length && doctor.poses?.length)).map((doctor) => `a video of ${doctor.name}`);
    const missing = [...kit.missingDetails(setup).filter((line) => !line.startsWith('a video of ')), ...have]; if (missing.length) throw bad(`Still needed: ${missing.join(', ')}.`);
    if (setup.stage === 'details') setup.stage = 'making'; for (const step of kit.STEPS) if (setup.steps[step].state === 'failed' || setup.steps[step].state === 'now') setup.steps[step] = { state: 'wait' };
    await kit.saveSetup(setup);
    const work = makeKit(setup).catch((error) => console.error(`[setup] ${setup.key}:`, error)).finally(() => running.delete(setup.key)); running.set(setup.key, work);
    return { setup: await view(setup) };
  }));
  async function step(setup: kit.ClinicSetup, name: kit.SetupStep, work: (note: (text: string) => void) => Promise<string>) {
    if (setup.steps[name].state === 'done') return true;
    setup.steps[name] = { state: 'now' }; await kit.saveSetup(setup);
    try { const note = await work((text) => { setup.steps[name] = { state: 'now', note: text }; void kit.saveSetup(setup); }); setup.steps[name] = { state: 'done', note }; await kit.saveSetup(setup); return true; }
    catch (error) { const why = error instanceof Error ? error.message : String(error); console.error(`[setup] ${setup.key} ${name}: ${why}`); setup.steps[name] = { state: 'failed', note: why.slice(0, 300) }; await kit.saveSetup(setup); return false; }
  }
  async function makeKit(setup: kit.ClinicSetup) {
    const tools = await deps.tools(); if (!tools.ffmpegBin || !tools.chromeBin) throw new Error('FFmpeg or Chrome was not found.'); const { ffmpegBin, chromeBin } = tools; const dir = kit.setupDirOf(setup.key); const people = setup.doctors.map((d) => d.name).join(', ');
    if (!await step(setup, 'account', async () => {
      const data = await loadWorkspaces(); const instagram = setup.clinic.instagram || undefined;
      if (!setup.workspaceId) setup.workspaceId = createWorkspace(data, { name: setup.clinic.clinicName, profile: 'in-house', niche: setup.clinic.niche }).id;
      updateWorkspace(data, setup.workspaceId, { reelsPerMonth: setup.clinic.reelsPerMonth, stickReels: true, redoSteps: true, videoEditor: true, facePictures: true, cutaways: { pixar: { on: true, share: 0.4 }, stick: { on: true, maxScenes: 2 } }, ...(instagram ? { instagram } : {}) });
      await saveWorkspaces(data); const rules = path.join(brandDir(setup.workspaceId), 'mentor-rules.json'); await fs.mkdir(brandDir(setup.workspaceId), { recursive: true });
      if (!await exists(rules)) await fs.copyFile(path.join(deps.configDir, 'setup-defaults', 'mentor-rules.json'), rules).catch(() => undefined);
      return `${setup.clinic.reelsPerMonth} reels a month`;
    })) return;
    const workspaceId = setup.workspaceId!; const videosOf = async (doctor: kit.SetupDoctor) => Promise.all(doctor.videos.map(async (video) => { const file = await deps.uploads.video(video.uploadId); return { file, seconds: await deps.uploads.seconds(file) }; }));
    const poseDir = (doctor: kit.SetupDoctor) => personaPoseDir({ id: clinicPersonaId(workspaceId, setup.doctors.length > 1 ? doctor : undefined) } as ThumbPersona);
    // Pictures and voice do not wait for each other; a full voice plan must not stop the rest.
    const pictures = step(setup, 'faces', async (note) => {
      for (const doctor of setup.doctors) {
        if (doctor.faces?.length && doctor.poses?.length) continue; note(`Choosing pictures of ${doctor.name}`);
        const work = path.join(dir, 'work', `frames-${doctor.id}`); const { frames, sheets } = await kit.sampleFrames({ ffmpegBin, videos: await videosOf(doctor), dir: work }); if (!frames.length) throw new Error(`The videos of ${doctor.name} could not be read.`);
        const chosen = kit.cleanFrames(await deps.ask({ workDir: work, prompt: kit.framesPrompt(doctor, frames.length), schema: kit.FRAMES_SCHEMA, images: sheets, name: 'setup-frames' }), frames.length);
        if (!chosen.faces.length || !chosen.poses.length) throw new Error(`No clear picture of ${doctor.name} without captions or pictures over it was found. Add a plain video, not an edited reel.`);
        const who = doctor.pronoun === 'he' ? 'man' : doctor.pronoun === 'she' ? 'woman' : 'person'; doctor.look = chosen.wearing; const faces: kit.SetupFace[] = [];
        for (const [i, frame] of chosen.faces.entries()) { const id = `${workspaceId}-${doctor.id}-${i + 1}`; await kit.cleanPicture(ffmpegBin, frames[frame - 1], path.join(looksDir(), `${id}.png`)); await fs.writeFile(path.join(looksDir(), `${id}.prompt.txt`), `A Malayali ${who} doctor, wearing ${chosen.wearing}, is talking to the camera.`); faces.push({ id, file: `${id}.png`, keep: true }); }
        const poses: kit.SetupPose[] = []; await fs.mkdir(poseDir(doctor), { recursive: true });
        for (const [i, pose] of chosen.poses.entries()) { const id = `p${i + 1}`; const file = path.join(poseDir(doctor), `pose-${id}.png`); await Promise.all(['bg', 'cut', 'head'].map(async (part) => fs.rm(path.join(poseDir(doctor), `${part}-${id}.${part === 'bg' ? 'jpg' : part === 'cut' ? 'png' : 'json'}`), { force: true }))); await kit.cleanPicture(ffmpegBin, frames[pose.frame - 1], file); poses.push({ id, label: pose.label, file: `pose-${id}.png`, keep: true }); }
        Object.assign(doctor, { faces, poses }); await kit.saveSetup(setup); await fs.rm(work, { recursive: true, force: true });
      }
      return `${setup.doctors.reduce((n, d) => n + (d.faces?.length ?? 0), 0)} real pictures, faces not changed`;
    }).then((ok) => ok && step(setup, 'thumbnails', async (note) => {
      let made = 0;
      for (const doctor of setup.doctors) for (const pose of [...doctor.poses ?? []]) {
        note(`Preparing ${doctor.name}'s pictures`); const file = path.join(poseDir(doctor), pose.file);
        try { const ready = await preparePose(pose.id, ffmpegBin, poseDir(doctor)); const add = kit.headroom(ready.headTop);
          if (add >= 20) { await kit.addHeadroom(ffmpegBin, file, add); for (const name of [`bg-${pose.id}.jpg`, `cut-${pose.id}.png`, `head-${pose.id}.json`]) await fs.rm(path.join(poseDir(doctor), name), { force: true }); await preparePose(pose.id, ffmpegBin, poseDir(doctor), true); }
          made++; } catch (error) { console.warn(`[setup] ${setup.key}: picture ${pose.id} of ${doctor.name} left out:`, error instanceof Error ? error.message : error); doctor.poses = doctor.poses!.filter((p) => p !== pose); }
      }
      if (setup.doctors.some((doctor) => !doctor.poses?.length)) throw new Error('No thumbnail picture could be prepared. Add another video.');
      return `${made} pictures to rotate`;
    }));
    const voices = step(setup, 'voices', async (note) => {
      for (const doctor of setup.doctors) {
        if (doctor.voiceId && (doctor.voices || !doctor.videos.length)) continue; if (!tools.elevenLabsApiKey) throw new Error('No ElevenLabs API key is set.');
        const files = (await videosOf(doctor)).map((video) => video.file); const out = path.join(filesOf(setup), `voice-${doctor.id}`);
        const made = await kit.makeVoice({ apiKey: tools.elevenLabsApiKey, ffmpegBin, videos: files, dir: out, name: `${doctor.name} - ${setup.clinic.clinicName}`, model: ELEVEN_TTS_MODEL, voiceId: doctor.voiceId, note: (text) => note(`${doctor.name}: ${text.toLowerCase()}`) });
        Object.assign(doctor, { voiceId: made.voiceId, voices: { line: made.line, real: made.real, samples: made.samples } }); await kit.saveSetup(setup);
        for (const name of await fs.readdir(out)) if (/^(raw|clean|piece)/.test(name)) await fs.rm(path.join(out, name), { force: true });
      }
      return `Ready for ${people}`;
    });
    const card = step(setup, 'endscreen', async () => { await drawCard(setup, ffmpegBin, chromeBin); return 'From the clinic details'; });
    const topics = step(setup, 'topics', async () => { setup.topics = await planTopics(setup, 7); return `${setup.topics.length} planned from ${new Date(`${setup.clinic.firstDay}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`; });
    await Promise.all([pictures, voices, card, topics]);
    if (!kit.STEPS.every((name) => setup.steps[name].state === 'done')) return;
    if (!setup.samples?.length && setup.stage === 'making') await makeSamples(setup, ffmpegBin, chromeBin).catch((error) => console.error(`[setup] ${setup.key}: no sample thumbnails:`, error));
    if (setup.stage === 'making') { setup.stage = 'kit'; await kit.saveSetup(setup); }
  }
  const poseDirOf = (setup: kit.ClinicSetup, doctor: kit.SetupDoctor) => personaPoseDir({ id: clinicPersonaId(setup.workspaceId!, setup.doctors.length > 1 ? doctor : undefined) } as ThumbPersona);
  const personaOf = (setup: kit.ClinicSetup, doctor: kit.SetupDoctor): ThumbPersona => {
    const poses = (doctor.poses ?? []).filter((pose) => pose.keep).map(({ id, label }): JithuPose => ({ id, label, pose: '' }));
    return { ...clinicPersona({ workspaceId: setup.workspaceId!, niche: setup.clinic.niche, clinic: setup.clinic, doctor: kit.kitDoctor(doctor, setup.clinic), poses }), id: clinicPersonaId(setup.workspaceId!, setup.doctors.length > 1 ? doctor : undefined) };
  };
  /** Draws a sample from its text; a new file name each time, so no phone shows the old picture. */
  async function drawSample(setup: kit.ClinicSetup, sample: onboard.SetupSample, ffmpegBin: string, chromeBin: string) {
    const doctor = setup.doctors.find((item) => item.id === sample.doctor)!; const dir = filesOf(setup); await fs.mkdir(dir, { recursive: true });
    const name = `sample-${sample.id}-${Date.now().toString(36)}.jpg`; const big = path.join(dir, `big-${name}`);
    try { await composeStickThumbnail({ chromeBin, ffmpegBin, text: sample.text, output: big, workDir: dir, poseDir: poseDirOf(setup, doctor), persona: personaOf(setup, doctor) }); await exec(ffmpegBin, ['-nostdin', '-v', 'error', '-y', '-i', big, '-vf', 'scale=540:-2', '-q:v', '3', path.join(dir, name)], { timeout: 60_000 }); } finally { await fs.rm(big, { force: true }); }
    sample.file = name;
  }
  async function planSample(setup: kit.ClinicSetup, sample: onboard.SetupSample, notes?: string) {
    const doctor = setup.doctors.find((item) => item.id === sample.doctor)!; const persona = personaOf(setup, doctor); const others = (setup.samples ?? []).filter((item) => item !== sample);
    const workDir = path.join(filesOf(setup), `thumb-${sample.id}`); await fs.mkdir(workDir, { recursive: true });
    // The request is about these words, so the writer has to see them.
    const request = notes && sample.text?.lines?.length ? `The headline now is "${sample.text.lines.join(' / ')}" on photo "${sample.text.pose}". The doctor asked: ${notes}. Keep what they did not mention.` : notes;
    const text = await deps.thumbText({ persona, poses: persona.poses, title: sample.title, idea: sample.idea, notes: request, recent: others.filter((item) => item.doctor === sample.doctor).map((item) => item.text.pose).reverse(), workDir });
    const look = sample.text?.look ?? nextThumbLook(others.map((item) => item.text.look).reverse(), personaLooks(persona)); sample.text = { ...text, ...(look ? { look } : {}) };
  }
  /** Finished thumbnails of the first topics, so the doctor sees what their reels will look like. */
  async function makeSamples(setup: kit.ClinicSetup, ffmpegBin: string, chromeBin: string) {
    const samples: onboard.SetupSample[] = []; setup.samples = samples;
    for (const [i, topic] of onboard.sampleTopics(setup.topics, setup.doctors.map((doctor) => doctor.id)).entries()) {
      const sample = { id: `t${i + 1}`, doctor: topic.doctor, title: topic.title, idea: topic.idea, file: '' } as onboard.SetupSample;
      try { await planSample(setup, sample); await drawSample(setup, sample, ffmpegBin, chromeBin); samples.push(sample); await kit.saveSetup(setup); } catch (error) { console.warn(`[setup] ${setup.key}: sample "${topic.title}" left out:`, error instanceof Error ? error.message : error); }
    }
  }
  async function drawCard(setup: kit.ClinicSetup, ffmpegBin: string, chromeBin: string) {
    const logo = await logoOf(setup); await drawEndCard({ chromeBin, output: path.join(filesOf(setup), 'endscreen.png'), logo, colours: await cardColours(ffmpegBin, logo), clinic: setup.clinic, doctors: setup.doctors.map((doctor) => kit.kitDoctor(doctor, setup.clinic)) }); setup.endscreen = 'endscreen.png';
  }
  async function planTopics(setup: kit.ClinicSetup, count: number, options: { keep?: string[]; ask?: string } = {}) {
    const work = path.join(kit.setupDirOf(setup.key), 'work', 'topics'); await fs.mkdir(work, { recursive: true });
    const found = kit.cleanTopics(await deps.ask({ workDir: work, prompt: kit.topicsPrompt(setup, { count, ...options }), schema: kit.TOPICS_SCHEMA, name: 'setup-topics' }), setup, count); if (!found.length) throw new Error('No topics came back. Try again.');
    return found.map((topic: { title: string; idea: string; doctor: string }, i: number): kit.SetupTopic => ({ day: kit.addDays(setup.clinic.firstDay, i), ...topic }));
  }

  router.put('/:key/kit', run(async (req) => {
    const setup = await need(req); if (running.has(setup.key)) throw bad('The kit is still being made.', 409);
    for (const pick of Array.isArray(req.body?.doctors) ? req.body.doctors : []) {
      const doctor = setup.doctors.find((d) => d.id === pick?.id); if (!doctor) continue;
      if (Array.isArray(pick.faces)) for (const face of doctor.faces ?? []) face.keep = pick.faces.includes(face.id);
      if (Array.isArray(pick.poses)) for (const pose of doctor.poses ?? []) pose.keep = pick.poses.includes(pose.id);
      if (pick.voicePick in kit.VOICE_SETTINGS) doctor.voicePick = pick.voicePick;
    }
    return { setup: await view(await kit.saveSetup(setup)) };
  }));
  /** What the doctor asked for, by voice (the recording itself) or typed ({text}): written down, applied, and drawn again. */
  router.post('/:key/change', express.raw({ type: ['audio/*', 'video/*', 'application/octet-stream'], limit: '15mb' }), run(async (req) => {
    const setup = await need(req); if (running.has(setup.key)) throw bad('We are still working on your last change.', 409); if (setup.stage !== 'kit') throw bad('This setup can no longer be changed here.', 409);
    const spoken = Buffer.isBuffer(req.body) && req.body.length ? req.body : null; const typed = spoken ? '' : String(req.body?.text ?? '').trim().slice(0, 2000); if (!spoken && !typed) throw bad('Record or write what should change.');
    const revision: onboard.SetupRevision = { at: new Date().toISOString(), said: typed, did: [], cannot: [], state: 'now' };
    setup.revisions = [...(setup.revisions ?? []), revision].slice(-30); delete setup.doctorOk;
    const work = change(setup, revision, spoken).finally(() => running.delete(setup.key)); running.set(setup.key, work); await kit.saveSetup(setup); return { setup: await view(setup) };
  }));
  async function change(setup: kit.ClinicSetup, revision: onboard.SetupRevision, spoken: Buffer | null) {
    const dir = path.join(kit.setupDirOf(setup.key), 'work', 'change'); const before = structuredClone(setup); const card = path.join(filesOf(setup), 'endscreen.png'); const cardBefore = path.join(dir, 'endscreen.png'); const hadCard = await exists(card);
    try {
      const { ffmpegBin, chromeBin } = await deps.tools(); if (!ffmpegBin || !chromeBin) throw new Error('FFmpeg or Chrome was not found.'); await fs.mkdir(dir, { recursive: true }); if (hadCard) await fs.copyFile(card, cardBefore);
      if (spoken) { const file = path.join(dir, `note-${randomUUID().slice(0, 8)}`); await fs.writeFile(file, spoken); try { revision.said = (await deps.voiceNote({ file, workDir: dir, prompt: onboard.VOICE_NOTE_PROMPT })).slice(0, 2000); } finally { await fs.rm(file, { force: true }); } await kit.saveSetup(setup); }
      const plan = onboard.applyEdits(setup, await deps.ask({ workDir: dir, prompt: onboard.changePrompt(setup, revision.said), schema: onboard.CHANGE_SCHEMA, name: 'setup-change' }));
      // An end screen somebody designed by hand is never drawn over: the team changes it.
      if (plan.card) { if (await exists(path.join(filesOf(setup), 'endscreen-owner-design.png'))) plan.cannot.push('Your end screen was designed by hand, so our team will update it.'); else { await drawCard(setup, ffmpegBin, chromeBin); setup.steps.endscreen = { state: 'done', note: 'From the clinic details' }; } }
      const again = new Set(onboard.repickPoses(setup));
      for (const { id, request } of plan.thumbnails) { const sample = setup.samples!.find((item) => item.id === id)!; await planSample(setup, sample, request); again.add(sample); }
      for (const sample of again) await drawSample(setup, sample, ffmpegBin, chromeBin);
      Object.assign(revision, { did: plan.did, cannot: plan.cannot, state: 'done', ...(plan.needsVideo ? { needsVideo: true } : {}) }); if (plan.did.length) setup.version = (setup.version ?? 1) + 1;
    } catch (error) {
      // Half a change is never shown: the details go back to what the doctor saw.
      const why = error instanceof Error ? error.message : String(error); console.error(`[setup] ${setup.key} change: ${why}`); if (hadCard && await exists(cardBefore)) await fs.copyFile(cardBefore, card).catch(() => undefined);
      Object.assign(setup, { clinic: before.clinic, doctors: before.doctors, samples: before.samples, steps: before.steps });
      Object.assign(revision, { state: 'failed', error: why.slice(0, 300) });
    }
    await kit.saveSetup(setup); const used = new Set((setup.samples ?? []).map((sample) => sample.file));
    for (const name of await fs.readdir(filesOf(setup)).catch(() => [] as string[])) if (/^sample-.*\.jpg$/.test(name) && !used.has(name)) await fs.rm(path.join(filesOf(setup), name), { force: true });
  }
  /** The doctor says everything is right: the kit goes into the account, in the background. */
  router.post('/:key/confirm', run(async (req) => {
    const setup = await need(req); if (running.has(setup.key)) throw bad('We are still working on your last change.', 409); if (setup.doctorOk) return { setup: await view(setup) };
    if (setup.stage === 'details' || setup.stage === 'making') throw bad('This is not ready yet.', 409); const problems = setup.stage === 'kit' ? kit.kitProblems(setup) : []; if (problems.length) throw bad(problems.join(' '));
    setup.doctorOk = new Date().toISOString(); await kit.saveSetup(setup);
    if (setup.stage === 'kit') running.set(setup.key, approveKit(setup).then(() => undefined, (error) => console.error(`[setup] ${setup.key} approve:`, error)).finally(() => running.delete(setup.key)));
    return { setup: await view(setup) };
  }));
  /** The doctor should look again (asked by the team). */
  router.post('/:key/reopen', run(async (req) => { const setup = await need(req); if (running.has(setup.key)) throw bad('Wait until the kit is ready.', 409); delete setup.doctorOk; if (setup.stage === 'week' && !setup.login) setup.stage = 'kit'; return { setup: await view(await kit.saveSetup(setup)) }; }));
  /** Everything for the last WhatsApp message: login (made if there is none), and the guide videos without their password. */
  router.post('/:key/handover', run(async (req) => {
    const key = kit.setupKey(req.params.key); await running.get(key); let setup = await need(req); if (setup.stage === 'details' || setup.stage === 'making') throw bad('Make the kit first.');
    if (setup.stage === 'kit') { const work = approveKit(setup); running.set(key, work.then(() => undefined, () => undefined).finally(() => running.delete(key))); setup = await work; }
    if (!setup.workspaceId) throw bad('This setup has no account.'); const data = await loadWorkspaces(); const members = data.members.filter((m) => m.workspaceId === setup.workspaceId); const member = members.find((m) => m.username === setup.login) ?? members[0];
    const login = member ? { username: member.username, password: await openPassword(member.sealedPassword) ?? '' } : await makeLogin(setup);
    if (setup.login !== login.username) { setup.login = login.username; await kit.saveSetup(setup); }
    return { ...login, guides: await openLinks(), setup: await view(setup) };
  }));

  /** The approved kit goes into the account: from now on its reels use it. */
  router.post('/:key/approve', run(async (req) => {
    const setup = await need(req); if (running.has(setup.key)) throw bad('The kit is still being made.', 409); return { setup: await view(await approveKit(setup)) };
  }));
  async function approveKit(setup: kit.ClinicSetup) {
    if (!setup.workspaceId) throw bad('Make the kit first.');
    const problems = kit.kitProblems(setup); if (problems.length) throw bad(problems.join(' '));
    const { ffmpegBin, chromeBin } = await deps.tools(); if (!ffmpegBin || !chromeBin) throw new Error('FFmpeg or Chrome was not found.'); const id = setup.workspaceId;
    if (setup.steps.endscreen.state !== 'done' || !setup.endscreen || !await exists(path.join(filesOf(setup), 'endscreen.png'))) { await drawCard(setup, ffmpegBin, chromeBin); setup.steps.endscreen = { state: 'done' }; }
    const file = path.join(brandDir(id), 'clinic.json'); const old = await loadClinic(id); if (await exists(file)) await fs.copyFile(file, `${file}.bak-setup-${Date.now()}`);
    const doctors = setup.doctors.map((doctor) => kit.kitDoctor(doctor, setup.clinic)); const { clinicName, place, address, phone, hours, instagram, about } = setup.clinic; const [first] = doctors;
    await fs.mkdir(setupDir(id), { recursive: true }); await fs.writeFile(file, `${JSON.stringify({ ...old, clinicName, place, address, phone, hours, instagram, about, doctorName: first.name, pronoun: first.pronoun, caricature: old.caricature ?? 'doctor', nameStrip: first.nameStrip, doctors }, null, 2)}\n`);
    const { faceLooks = [], cloneVoiceId = '', voiceSettings } = first; const [faceLook, ...more] = faceLooks;
    await saveStudioSettings({ niche: setup.clinic.niche as never, voiceEngine: 'elevenlabs', cloneVoiceId, cloneStability: voiceSettings?.stability, ...(first.pronoun === 'she' ? { voice: 'Sulafat' } : {}), useOpenverse: true, hybridStyle: 'photo', faceLook, faceLooks: more, faceRotate: true }, { id, niche: setup.clinic.niche });
    for (const doctor of setup.doctors) { const dir = personaPoseDir({ id: clinicPersonaId(id, setup.doctors.length > 1 ? doctor : undefined) } as ThumbPersona); await fs.mkdir(dir, { recursive: true }); await fs.writeFile(path.join(dir, 'poses.json'), JSON.stringify({ made: new Date().toISOString().slice(0, 10), from: "real frames of the doctor's own videos, cleaned only", poses: (doctor.poses ?? []).filter((pose) => pose.keep).map(({ id: pose, label }) => ({ id: pose, label })) }, null, 2)); }
    const own = path.join(filesOf(setup), 'logo.png'); if (await exists(own)) await fs.copyFile(own, path.join(setupDir(id), 'logo-setup.png'));
    await makeEndCard({ workspaceId: id, image: path.join(filesOf(setup), 'endscreen.png'), ffmpegBin });
    if (!setup.topics.length) { setup.topics = await planTopics(setup, 7); setup.steps.topics = { state: 'done' }; } if (setup.stage !== 'handover' && setup.stage !== 'writing') setup.stage = 'week';
    console.log(`[setup] ${setup.key}: kit approved for ${id}`); return kit.saveSetup(setup);
  }

  router.put('/:key/topics', run(async (req) => {
    const setup = await need(req); const next = Array.isArray(req.body?.topics) ? req.body.topics : [];
    setup.topics = setup.topics.map((topic, i) => (topic.readyId || !next[i] ? topic : { ...topic, ...kit.cleanTopics({ topics: [{ ...topic, ...(next[i].title && next[i].title.trim() !== topic.title ? { idea: '' } : {}), ...next[i] }] }, setup, 1)[0] })); return { setup: await view(await kit.saveSetup(setup)) };
  }));
  router.post('/:key/topics/:index/swap', run(async (req) => {
    const setup = await need(req); const i = Number(req.params.index); const topic = setup.topics[i]; if (!topic || topic.readyId) throw bad('This topic can no longer be swapped.');
    const [fresh] = await planTopics(setup, 1, { keep: setup.topics.map((t) => t.title), ask: typeof req.body?.ask === 'string' ? req.body.ask.slice(0, 300) : undefined });
    const now = await need(req); if (now.topics[i]?.readyId) throw bad('This topic can no longer be swapped.'); now.topics[i] = { ...fresh, day: topic.day }; return { setup: await view(await kit.saveSetup(now)) };
  }));
  /** 7 scripts by the account's own writer, one after another; each waits for approval in PractiReel. */
  router.post('/:key/scripts', run(async (req) => {
    const setup = await need(req); if (!['week', 'writing', 'handover'].includes(setup.stage) || !setup.workspaceId) throw bad('Approve the kit first.'); if (writing.has(setup.key)) return { setup: await view(setup) };
    // A week planned some days ago starts tomorrow or later, never in the past.
    const start = kit.firstDayOf(setup.topics.find((t) => !t.readyId)?.day); const left = setup.topics.filter((t) => !t.readyId); if (left[0] && left[0].day < start) left.forEach((topic, i) => { topic.day = kit.addDays(start, i); });
    setup.stage = 'handover'; await kit.saveSetup(setup);
    writing.set(setup.key, (async () => {
      for (const topic of setup.topics) { if (topic.readyId) continue; delete topic.error;
        try { topic.readyId = await deps.writeScript({ workspaceId: setup.workspaceId!, doctor: setup.doctors.length > 1 ? topic.doctor : '', day: topic.day, time: setup.clinic.postTime, title: topic.title, idea: topic.idea }); }
        catch (error) { topic.error = (error instanceof Error ? error.message : String(error)).slice(0, 200); console.error(`[setup] ${setup.key} script "${topic.title}": ${topic.error}`); }
        await kit.saveSetup(setup); }
    })().finally(() => writing.delete(setup.key)));
    return { setup: await view(setup) };
  }));
  /** The clinic's login: made the first time; asking again never changes a password already sent. */
  router.post('/:key/login', run(async (req) => {
    const setup = await need(req); if (!setup.workspaceId || !['week', 'writing', 'handover'].includes(setup.stage)) throw bad('Approve the kit first.');
    const data = await loadWorkspaces(); if (data.members.some((m) => m.workspaceId === setup.workspaceId)) throw bad('This account already has a login. See its password in the PractiReel owner console.', 409);
    return { ...await makeLogin(setup), setup: await view(setup) };
  }));
  async function makeLogin(setup: kit.ClinicSetup) {
    const data = await loadWorkspaces();
    const base = setup.clinic.clinicName.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '').slice(0, 24) || 'clinic'; const owner = (await deps.ownerUsername())?.toLowerCase(); let username = base; for (let n = 2; username.length < 3 || username === owner || data.members.some((m) => m.username === username); n += 1) username = `${base}${n}`;
    const pick = (set: string, n: number) => Array.from({ length: n }, () => set[randomInt(set.length)]).join(''); const letters = 'abcdefghjkmnpqrstuvwxyz'; const password = `${pick(letters, 5)}-${pick(letters, 5)}-${pick('23456789', 3)}`;
    await addMember(data, { username, password, workspaceId: setup.workspaceId! }, owner); await saveWorkspaces(data); setup.login = username; await kit.saveSetup(setup); return { username, password };
  }
  router.get('/:key/file/:kind/:doctor/:name', (req, res) => { void (async () => {
    const setup = await need(req); const doctor = setup.doctors.find((d) => d.id === req.params.doctor); const name = String(req.params.name); let file: string | undefined;
    if (req.params.kind === 'face' && doctor?.faces?.some((f) => f.file === name)) file = path.join(looksDir(), name);
    else if (req.params.kind === 'pose' && setup.workspaceId && doctor?.poses?.some((p) => p.file === name)) file = path.join(personaPoseDir({ id: clinicPersonaId(setup.workspaceId, setup.doctors.length > 1 ? doctor : undefined) } as ThumbPersona), name);
    else if (req.params.kind === 'voice' && doctor?.voices && [doctor.voices.real, ...Object.values(doctor.voices.samples)].includes(name)) file = path.join(filesOf(setup), `voice-${doctor.id}`, name);
    else if (req.params.kind === 'clinic' && name === 'endscreen.png') file = path.join(filesOf(setup), name); else if (req.params.kind === 'clinic' && name === 'logo.png') file = await logoOf(setup);
    else if (req.params.kind === 'sample' && setup.samples?.some((sample) => sample.file === name)) file = path.join(filesOf(setup), name);
    if (!file || !await exists(file)) return void res.status(404).json({ error: 'Not found.' });
    res.setHeader('Cache-Control', 'private, no-cache'); const { ffmpegBin } = await deps.tools(); const width = Math.min(720, Number(req.query.w) || 0);
    if (width && ffmpegBin && /\.png$/.test(file) && req.params.kind !== 'clinic') { const small = path.join(filesOf(setup), `small-${doctor!.id}-${name.replace(/\.png$/, '')}-${Math.round((await fs.stat(file)).mtimeMs)}-${width}.jpg`); if (!await exists(small)) { await fs.mkdir(filesOf(setup), { recursive: true }); await exec(ffmpegBin, ['-nostdin', '-v', 'error', '-y', '-i', file, '-vf', `scale=${width}:-2`, '-q:v', '4', small]); } file = small; }
    res.sendFile(file, { dotfiles: 'allow' });
  })().catch((error) => { if (!res.headersSent) res.status(error?.status ?? 500).json({ error: String(error?.message ?? error) }); }); });
  app.use('/api/setup', express.json({ limit: '1mb' }), router);
}
