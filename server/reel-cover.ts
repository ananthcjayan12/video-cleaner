/**
 * The reel's cover (Instagram thumbnail), designed by ChatGPT from the clinic's own posts: Claude writes the headline
 * from what the speaker says, then ChatGPT draws the cover with the clinic's post examples and logo attached as
 * references. The cover is added as the reel's last second, so it can be picked as the cover frame when posting, and
 * is also saved as the thumbnail image.
 *
 * References live per clinic, outside the repo: ~/.video-cleaner/brands/<workspaceId>/cover-refs/
 *   style.*  (example posts in the clinic's look; main style reference)
 *   posts.*  (more example posts, optional)
 *   logo.*   (the clinic's logo)
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brandDir } from './brand-theme.js';
import type { ChatGptImageRequest } from './chatgpt-images.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

/** Seconds the cover is shown at the end of the reel. */
export const COVER_SECONDS = 1;
export const coverFile = (workDir: string) => path.join(workDir, 'auto', 'cover.png');
export const coverRawFile = (workDir: string) => path.join(workDir, 'auto', 'cover.raw.png');

const IMAGE = /\.(png|jpe?g|webp)$/i;

/** The clinic's reference images in a fixed order (style, more posts, logo); empty when it has none. */
export async function coverReferences(workspaceId: string | undefined) {
  if (!workspaceId) return { style: [] as string[], logo: undefined as string | undefined };
  const dir = path.join(brandDir(workspaceId), 'cover-refs');
  const files = (await fs.readdir(dir).catch(() => [] as string[])).filter((name) => IMAGE.test(name)).sort();
  const pick = (stem: string) => files.filter((name) => name.toLowerCase().startsWith(stem)).map((name) => path.join(dir, name));
  return { style: [...pick('style'), ...pick('posts')], logo: pick('logo')[0] };
}

export type CoverText = { lines: string[]; picture: string };

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['lines', 'picture'],
  properties: {
    lines: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'string' } },
    picture: { type: 'string' },
  },
} as const;

export function buildCoverPrompt(transcript: string, field?: string, category: 'healthcare' | 'business' = 'healthcare') {
  const isBusiness = category === 'business';
  return [
    `Write the cover headline for a short vertical video (an Instagram Reel)${field ? ` by a ${field}` : ''}. The speaker's words:`,
    `"""${transcript.slice(0, 6000)}"""`,
    '',
    'Return:',
    '- lines: the headline in 2 or 3 short lines (at most about 18 characters each), read top to bottom as one hook.',
    isBusiness
      ? '  Usually the sharp business pain or AI hook the founder/shopkeeper cares about, e.g. "Missed Calls?" / "AI Receptionist" / "24/7 Malayalam".'
      : '  Usually the question the viewer has, the way the clinic posts it, e.g. "ചെറിയ ശീലങ്ങൾ" / "പല്ലിന്റെ നിരയെ" / "ബാധിക്കുമോ?".',
    isBusiness
      ? '  Write in the language the speaker uses (Malayalam/Manglish with English tech & business terms), correct spelling.'
      : '  Write in the language the speaker uses (Malayalam with the English words they say, like "Clean", "Enamel"), correct spelling.',
    isBusiness
      ? '  Only say what the speaker says. No guaranteed revenue/profit claims, no emoji.'
      : '  Only say what the speaker says. No promises ("painless", "best", "guaranteed"), no prices or offers, no emoji.',
    isBusiness
      ? '- picture: one sentence in English describing a crisp, modern dark-tech or Kerala business picture for the lower part of the cover that shows the topic (for example "a sleek smartphone showing a glowing emerald AI call waveform on a modern Kerala shop billing counter"). No people\'s faces, no text in the picture.'
      : !field || /dental/i.test(field)
        ? '- picture: one sentence in English describing a realistic dental picture for the lower part of the cover that shows the topic\n  (for example "a dental model with a pencil pressing on the front teeth"). No people\'s faces, no text in the picture.'
        : `- picture: one sentence in English describing a realistic ${field.toLowerCase()} picture for the lower part of the cover that shows the topic. No people's faces, no text in the picture, no real brand logos.`,
  ].join('\n');
}

export function cleanCoverText(raw: unknown, category: 'healthcare' | 'business' = 'healthcare'): CoverText {
  const value = (raw ?? {}) as { lines?: unknown; picture?: unknown };
  const lines = (Array.isArray(value.lines) ? value.lines : []).map((line) => String(line).replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3);
  if (lines.length < 2) throw new Error('The cover headline came back empty');
  const fallbackPicture = category === 'business'
    ? 'a sleek smartphone and dark-slate 3D workflow icon with emerald glow on a modern desk'
    : 'a clean, realistic close-up of healthy teeth';
  const picture = String(value.picture ?? '').replace(/\s+/g, ' ').trim().slice(0, 300) || fallbackPicture;
  return { lines, picture };
}

export async function planCoverText(options: { textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; transcript: string; field?: string; category?: 'healthcare' | 'business' }) {
  const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, prompt: buildCoverPrompt(options.transcript, options.field, options.category), schema: SCHEMA as unknown as Record<string, unknown>, outputName: 'reel-cover' });
  return cleanCoverText(raw, options.category);
}

/** What ChatGPT is asked to draw. */
export function coverImagePrompt(text: CoverText, options: { clinic?: string; hasStyle: boolean; hasLogo: boolean; look?: CoverLook; category?: 'healthcare' | 'business' }) {
  const [first, ...rest] = text.lines; const look = options.look?.generic ? options.look : undefined;
  const ribbon = look ? `${look.deep} rounded ribbon` : 'teal rounded ribbon';
  const isBusiness = options.category === 'business';
  return [
    `Design a vertical 9:16 Instagram Reel cover${options.clinic ? ` for ${options.clinic}` : ''}.`,
    options.hasStyle
      ? (isBusiness
        ? 'Copy the design style of the attached example posts as closely as possible: the same colours, heavy modern typography, bold slightly tilted headline with the first line in a crisp white rounded box and the next lines in an emerald-green rounded ribbon box, a softly blurred dark modern office/shop background and a realistic business/tech picture below the headline.'
        : `Copy the design style of the attached example posts (my clinic's Instagram posts) as closely as possible: the same colours, the same heavy rounded lettering, the big slightly tilted headline with the first line in a white rounded box and the next lines in a ${ribbon} box, the softly blurred clinic background and a realistic ${look ? 'topic' : 'dental'} picture below the headline.`)
      : (isBusiness
        ? 'Style: sleek modern dark-tech business creator post, deep charcoal/slate background with vibrant emerald-green (#00E5A0) accents, heavy geometric lettering, a bold slightly tilted headline with the first line in a crisp white rounded box and the next lines in an emerald-green rounded ribbon box, and a crisp business/AI visual below the headline.'
        : look ? `Style: clean modern clinic post for ${look.about}, ${look.deep} and white with ${look.glow} highlights, heavy rounded lettering, the big slightly tilted headline with the first line in a white rounded box and the next lines in a ${ribbon} box, a softly blurred clinic background and a realistic topic picture below the headline.`
        : 'Style: clean modern dental clinic post, teal and white, heavy rounded lettering, the big slightly tilted headline with the first line in a white rounded box and the next lines in a teal rounded ribbon box, a softly blurred clinic background and a realistic dental picture below the headline.'),
    options.hasLogo ? 'Put the attached logo small at the top centre, exactly as it is (do not redraw or change its text).' : '',
    'Headline, written exactly as given, letter for letter (keep every character and sign):',
    `  Line 1 (white box): ${first}`,
    ...rest.map((line, i) => `  Line ${i + 2} (${isBusiness ? 'emerald ribbon' : look ? 'ribbon' : 'teal ribbon'}): ${line}`),
    `Picture below the headline: ${text.picture.replace(/[.\s]+$/, "")}.`,
    'Keep the logo and the headline inside the middle three quarters of the height (Instagram crops the grid to 3:4), and leave the bottom eighth free of text.',
    'No other text: no phone numbers, prices, hashtags, watermarks or captions.',
  ].filter(Boolean).join('\n');
}

/**
 * Cover styles (user, 2026-11-30). 'post' = the clinic's post look with a dental picture, no face. The two face styles
 * put the doctor's real face from the reel on the cover (picked by pickCoverFace):
 *   'side'  = doctor cut out on the right, big stacked headline on the left, key line in glowing mint, arrow to her;
 *   'split' = realistic topic picture on top, doctor below breaking out of the frame line, headline where they meet.
 * The clinic's default is "coverStyle" in brands/<id>/theme.json; a reel can ask for another one.
 */
export const COVER_STYLES = ['side', 'split', 'post'] as const;
export type CoverStyle = typeof COVER_STYLES[number];
export const isCoverStyle = (value: unknown): value is CoverStyle => COVER_STYLES.includes(value as CoverStyle);
export const isFaceStyle = (style: CoverStyle) => style !== 'post';

export async function clinicCoverStyle(workspaceId: string | undefined): Promise<CoverStyle> {
  if (!workspaceId) return 'post';
  const theme = await fs.readFile(path.join(brandDir(workspaceId), 'theme.json'), 'utf8').then((text) => JSON.parse(text) as { coverStyle?: unknown }, () => null);
  return isCoverStyle(theme?.coverStyle) ? theme.coverStyle : 'post';
}

/**
 * The style a reel's cover is made in: the one asked for, unless the clinic turned it off ("coverStyles" in theme.json,
 * e.g. Rebirth has no 'split': owner, 2026-12-04, it did not look good for them); then the clinic's default.
 */
export async function allowedCoverStyle(workspaceId: string | undefined, wanted?: CoverStyle): Promise<CoverStyle> {
  const fallback = await clinicCoverStyle(workspaceId);
  if (!wanted || !workspaceId) return wanted ?? fallback;
  const theme = await fs.readFile(path.join(brandDir(workspaceId), 'theme.json'), 'utf8').then((text) => JSON.parse(text) as { coverStyles?: unknown }, () => null);
  const allowed = Array.isArray(theme?.coverStyles) ? theme.coverStyles.filter(isCoverStyle) : [];
  return !allowed.length || allowed.includes(wanted) ? wanted : fallback;
}

/**
 * How a clinic set up in Brand setup is described on covers (brands/<id>/clinic.json + theme.json). Without
 * clinic.json the wording stays SmileCraft's (her, a dentist's clinic in Kerala, teal and mint).
 */
export type CoverLook = { generic: boolean; who: 'her' | 'him' | 'them'; about: string; deep: string; glow: string };
export async function clinicCoverLook(workspaceId: string | undefined): Promise<CoverLook> {
  const base: CoverLook = { generic: false, who: 'her', about: "a real dentist's clinic in Kerala", deep: '#033E49', glow: '#6DEDF3' };
  if (!workspaceId) return base;
  const clinic = await fs.readFile(path.join(brandDir(workspaceId), 'clinic.json'), 'utf8').then((t) => JSON.parse(t) as { pronoun?: string; about?: string }, () => null);
  if (!clinic) return base;
  const theme = await fs.readFile(path.join(brandDir(workspaceId), 'theme.json'), 'utf8').then((t) => JSON.parse(t) as { deep?: string; glow?: string }, () => ({} as { deep?: string; glow?: string }));
  const hex = (v: unknown, d: string) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  return { generic: true, who: clinic.pronoun === 'he' ? 'him' : clinic.pronoun === 'she' ? 'her' : 'them', about: clinic.about || 'a real clinic in Kerala', deep: hex(theme.deep, base.deep), glow: hex(theme.glow, base.glow) };
}

/** Said to ChatGPT with every face cover: the real face, at its best (user: mouth closed, smiling). */
const FACE_RULES = [
  'The attached portrait of the doctor is the real doctor of this clinic. Use HER, cut out cleanly from the photo, and keep her real face exactly: same face shape, skin tone, bindi, hair, earrings and clothes. Do not beautify, slim, redraw or replace her with a different woman.',
  'Show her at her best: looking at the camera with a warm, natural smile with the MOUTH CLOSED (lips together, no teeth showing, not talking), eyes open, head straight. If her mouth is open or mid-word in the photo, close it into that gentle closed-mouth smile and change nothing else.',
].join(' ');
const faceRules = (look?: CoverLook) => !look?.generic ? FACE_RULES : [
  `The attached portrait of the doctor is the real doctor of this clinic. Use ${look.who.toUpperCase()}, cut out cleanly from the photo, and keep the real face exactly: same face shape, skin tone, hair, glasses, jewellery and clothes. Do not beautify, slim, redraw or replace the doctor with a different person.`,
  'Show the doctor at their best: looking at the camera with a warm, natural smile with the MOUTH CLOSED (lips together, no teeth showing, not talking), eyes open, head straight. If the mouth is open or mid-word in the photo, close it into that gentle closed-mouth smile and change nothing else.',
].join(' ');

/** What ChatGPT is asked to draw for a face style. */
export function faceCoverPrompt(text: CoverText, style: Exclude<CoverStyle, 'post'>, options: { clinic?: string; hasStyle: boolean; hasLogo: boolean; look?: CoverLook }) {
  const lines = text.lines; const last = lines.length - 1; const look = options.look; const generic = Boolean(look?.generic);
  const her = generic ? look!.who : 'her';
  const layout = style === 'side' ? [
    generic ? `STYLE "Doctor beside the question": deep ${look!.deep} clinic background (softly blurred clinic room, bokeh).` : 'STYLE "Doctor beside the question": deep teal clinic background (softly blurred dental chair and lamps, bokeh).',
    generic ? `The doctor cut out from the waist up on the RIGHT side, with a soft white/${look!.glow} glow outline around ${her}.` : 'The doctor cut out from the waist up on the RIGHT side, with a soft white/teal glow outline around her.',
    'On the LEFT and over the top, the headline stacked in huge, heavy, rounded lettering, slightly tilted:',
    ...lines.map((line, i) => `  Line ${i + 1}: ${line}  -> ${i === last ? `white text inside a ${generic ? look!.deep : 'teal'} rounded ribbon box with a white outline` : i === 1 || lines.length === 2 && i === 0 ? `GIANT, bright ${generic ? '' : 'mint '}(${generic ? look!.glow : '#6DEDF3'}) with a slight 3D shadow` : 'white'}`),
    `A small curved white arrow from the headline pointing at ${her}.`,
    options.hasStyle ? 'Match the lettering and colours of the attached example posts (my clinic\'s Instagram posts).' : '',
  ] : [
    'STYLE "Topic picture + doctor": top 55%: a realistic, bright macro photo of the topic: ' + text.picture.replace(/[.\s]+$/, '') + '. No faces in that picture.',
    `Bottom 45%: a clean white-to-${generic ? look!.glow : 'mint'} background with the doctor cut out from the chest up, ${generic ? 'head' : 'her head'} and shoulders breaking OUT of the frame line and overlapping the top picture.`,
    `Across the middle where the two parts meet, the headline in bold sticker-style lettering with a white outline: dark ${generic ? '' : 'teal '}(${generic ? look!.deep : '#033E49'}) boxes with white text, the key line biggest:`,
    ...lines.map((line, i) => `  Line ${i + 1}: ${line}`),
  ];
  return [
    `Design a vertical 9:16 Instagram Reel cover (thumbnail)${options.clinic ? ` for ${options.clinic}` : ''}, ${look?.about ?? "a real dentist's clinic in Kerala"}.`,
    faceRules(look),
    ...layout,
    'The headline is Malayalam (with some English words): write it exactly as given, letter for letter, keeping every character and sign. Line breaks as given.',
    options.hasLogo ? 'Put the attached clinic logo small at the top centre, exactly as it is (do not redraw or change its text), straight on the background: no white circle, badge or box behind it.' : '',
    'Keep the face, the logo and the headline inside the middle three quarters of the height (Instagram crops the grid to 3:4), and leave the bottom eighth free of text.',
    'No other text: no phone numbers, prices, hashtags, watermarks or captions. Bold, scroll-stopping, readable on a small phone grid.',
  ].filter(Boolean).join('\n');
}

/**
 * The clinic's ready-made portraits of the doctor (user, 2026-11-30): a few professional photos made once in ChatGPT
 * from her real frames (closed-mouth smile, eyes to camera, different poses), kept in brands/<id>/portraits/. Each
 * cover uses one at random, so ChatGPT only has to draw the cover.
 */
export async function clinicPortraits(workspaceId: string | undefined) {
  if (!workspaceId) return [] as string[];
  const dir = path.join(brandDir(workspaceId), 'portraits');
  return (await fs.readdir(dir).catch(() => [] as string[])).filter((name) => /^portrait.*\.(png|jpe?g|webp)$/i.test(name)).sort().map((name) => path.join(dir, name));
}

/** One portrait at random, avoiding the one used last time when there is a choice. */
export async function randomPortrait(workspaceId: string | undefined, random = Math.random) {
  const all = await clinicPortraits(workspaceId);
  if (!all.length) return undefined;
  const lastFile = path.join(brandDir(workspaceId!), 'portraits', '.last');
  const last = (await fs.readFile(lastFile, 'utf8').catch(() => '')).trim();
  const pool = all.length > 1 ? all.filter((file) => path.basename(file) !== last) : all;
  const pick = pool[Math.floor(random() * pool.length) % pool.length];
  await fs.writeFile(lastFile, path.basename(pick)).catch(() => undefined);
  return pick;
}

/** Where the professional portrait made from the picked frame is saved (step 1 of a face cover). */
export const coverPortraitFile = (workDir: string) => path.join(workDir, 'auto', 'cover-portrait.png');

/**
 * Step 1 of a face cover (user, 2026-11-30: eyes or mouth came out wrong when ChatGPT drew her straight onto the
 * cover): ChatGPT first turns the picked video frame into a professional portrait of the same face, smiling with the
 * mouth closed; the cover is then drawn from that portrait.
 */
export function portraitRequest(face: string, workDir: string): ChatGptImageRequest {
  return { id: 'portrait', designed: true, aspect: '9:16', outputPath: coverPortraitFile(workDir), references: [face], prompt: [
    'Turn the attached video frame into a professional portrait photograph of the SAME woman, as if taken by a professional portrait photographer with a full-frame camera and an 85 mm lens.',
    'Do NOT change her face or identity: keep exactly the same face shape, eyes, eyebrows, nose, lips, skin tone, bindi, hairstyle, earrings, necklace and navy scrubs. Same age, same weight. No beautifying filter, no makeup changes.',
    'Expression: a warm, natural, confident smile with the MOUTH CLOSED (lips gently together, no teeth showing). Both eyes open, natural and symmetrical, looking straight into the camera, sharp catchlights.',
    'Pose: sitting, head straight, shoulders relaxed, waist-up framing with her face in the upper third.',
    'Light: soft, flattering studio-quality light on her face; sharp focus on the eyes; the same dental clinic behind her, softly blurred.',
    'Photorealistic, natural skin texture. No text, no logo, no watermark.',
  ].join('\n') };
}

/** The ChatGPT request for the cover, or null when the clinic has no references yet (or a face style has no face). */
export async function coverRequest(options: { workDir: string; workspaceId?: string; text: CoverText; clinic?: string; style?: CoverStyle; face?: string; category?: 'healthcare' | 'business' }): Promise<ChatGptImageRequest | null> {
  const refs = await coverReferences(options.workspaceId);
  if (!refs.style.length && !refs.logo) return null;
  const style: CoverStyle = options.style && isFaceStyle(options.style) && !options.face ? 'post' : options.style ?? 'post';
  // Copied into the reel's folder: the browser's upload tool only takes files from the folder the session runs in.
  const local = path.join(options.workDir, 'auto', 'cover-refs');
  await fs.mkdir(local, { recursive: true });
  const references: string[] = [];
  const wanted = style === 'post' ? [...refs.style.slice(0, 2), ...(refs.logo ? [refs.logo] : [])]
    : [options.face!, ...(refs.logo ? [refs.logo] : []), ...(style === 'side' ? refs.style.slice(0, 1) : [])];
  for (const file of wanted) {
    const copy = path.join(local, path.basename(file)); if (path.resolve(copy) !== path.resolve(file)) await fs.copyFile(file, copy); references.push(copy);
  }
  const hasLogo = Boolean(refs.logo); const look = await clinicCoverLook(options.workspaceId);
  return { id: 'cover', designed: true, aspect: '9:16', outputPath: coverRawFile(options.workDir), references,
    prompt: style === 'post' ? coverImagePrompt(options.text, { clinic: options.clinic, hasStyle: refs.style.length > 0, hasLogo, look, category: options.category })
      : faceCoverPrompt(options.text, style, { clinic: options.clinic, hasStyle: style === 'side' && refs.style.length > 0, hasLogo, look }) };
}

const run = promisify(execFile);
const FONT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'remotion', 'captions', 'public', 'fonts', 'Poppins-Bold.ttf');

/** Where in the recording to look for a face: the pauses between words (mouth closed), longest first, spread out. */
export function faceMoments(words: Array<{ start: number; end: number }>, duration: number, count = 16) {
  const lo = Math.min(1, duration * 0.05), hi = Math.max(lo, duration - 1);
  const gaps: Array<{ t: number; len: number }> = [];
  let prev = 0;
  for (const word of words) { if (word.start - prev >= 0.25) gaps.push({ t: (prev + word.start) / 2, len: word.start - prev }); prev = Math.max(prev, word.end); }
  if (duration - prev >= 0.25) gaps.push({ t: Math.min((prev + duration) / 2, prev + 1), len: duration - prev });
  const picked: number[] = [];
  for (const gap of gaps.filter((g) => g.t >= lo && g.t <= hi).sort((a, b) => b.len - a.len)) {
    if (picked.length >= count) break;
    if (picked.every((t) => Math.abs(t - gap.t) > Math.max(1.5, duration / (count * 3)))) picked.push(gap.t);
  }
  // Not enough pauses: fill with evenly spaced moments.
  for (let i = 0; picked.length < count && i < count * 2; i++) {
    const t = lo + ((hi - lo) * (i + 0.5)) / (count * 2);
    if (picked.every((p) => Math.abs(p - t) > 0.8)) picked.push(t);
  }
  return picked.slice(0, count).sort((a, b) => a - b);
}

/** A file and the time inside it for a moment on the reel's timeline (multi-clip projects). */
export type FaceSource = { file: string; offset: number; until: number };

/**
 * The best photo of the doctor for the cover: 16 moments (pauses, so the mouth is more likely closed) are put on one
 * numbered sheet, the planning engine picks the one with a closed-mouth smile at the camera, and that moment is saved
 * full size to auto/cover-face.jpg. Nothing is decoded beyond the 17 single frames.
 */
export async function pickCoverFace(options: { ffmpegBin: string; workDir: string; sources: FaceSource[]; words: Array<{ start: number; end: number }>; duration: number;
  textConfig: TextModelConfig; choice: TextModelChoice; log?: (line: string) => void }) {
  const dir = path.join(options.workDir, 'auto', 'cover-face'); await fs.rm(dir, { recursive: true, force: true }); await fs.mkdir(dir, { recursive: true });
  const at = (t: number) => { const s = options.sources.find((src) => t >= src.offset && t < src.until) ?? options.sources[0]; return { file: s.file, t: Math.max(0, t - s.offset) }; };
  const grab = (t: number, out: string, vf: string) => { const p = at(t); return run(options.ffmpegBin, ['-v', 'error', '-y', '-ss', p.t.toFixed(3), '-i', p.file, '-frames:v', '1', '-vf', vf, '-q:v', '2', out]); };
  const moments = faceMoments(options.words, options.duration);
  const label = (n: number) => `drawtext=fontfile='${FONT.replace(/'/g, "\\'")}':text='${n}':x=12:y=10:fontsize=64:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=10`;
  const made: number[] = [];
  for (let i = 0; i < moments.length; i++) {
    await grab(moments[i], path.join(dir, `c${String(made.length).padStart(2, '0')}.jpg`), `crop=iw*0.8:ih*0.4:iw*0.1:ih*0.08,scale=432:-2,pad=432:ceil(ih/2)*2,${label(made.length + 1)}`)
      .then(() => made.push(moments[i]), () => undefined);
  }
  if (!made.length) throw new Error('Could not take any photo of the speaker from the video');
  const cols = 4, rows = Math.ceil(made.length / cols);
  const sheet = path.join(dir, 'sheet.jpg');
  await run(options.ffmpegBin, ['-v', 'error', '-y', '-i', path.join(dir, 'c%02d.jpg'), '-vf', `tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', '-q:v', '3', sheet]);
  const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, images: [sheet], outputName: 'cover-face',
    schema: { type: 'object', additionalProperties: false, required: ['best', 'why'], properties: { best: { type: 'integer' }, why: { type: 'string' } } },
    prompt: [
      `The image is a numbered sheet of ${made.length} head-and-shoulders photos (1-${made.length}) of the same doctor, taken from her video. Pick the ONE best photo for her face on the Instagram cover.`,
      'In order of importance: (1) her MOUTH IS CLOSED in a natural, warm smile (lips together, not talking, no half-open mouth); (2) she looks straight INTO the camera lens with both eyes fully open (check the pupils: not looking up, down or sideways, not blinking);',
      '(3) the face is sharp (no motion blur), well lit and not covered by her hands; (4) a pleasant, confident, friendly expression and a straight head.',
      'If no photo has a closed mouth, pick the one with the most closed, smiling mouth. Return best = the photo number and why = a few words.',
    ].join('\n') }) as { best?: number; why?: string };
  const index = Math.min(made.length, Math.max(1, Math.round(Number(raw?.best) || 1))) - 1;
  const face = path.join(options.workDir, 'auto', 'cover-face.jpg');
  await grab(made[index], face, "scale='min(1080,iw)':-2");
  options.log?.(`cover face: photo ${index + 1} of ${made.length} at ${made[index].toFixed(1)} s (${String(raw?.why ?? '').slice(0, 120)})`);
  return face;
}
