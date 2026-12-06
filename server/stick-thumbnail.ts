/**
 * Thumbnails for Jithu's reels (owner, 2026-12-02): a separate image to share with Jithu, never added to the video.
 *
 *  1. Pose set (made once with Codex, his face pack attached): photoreal Jithu in a dark, after-hours clinic lit like a
 *     portrait, kept outside the repo in ~/.video-cleaner/stick-studio/poses/jithu/pose-<id>.png. Each pose is cropped to
 *     9:16 and cut out once (rembg) so the headline can sit behind his head.
 *  2. Per reel: two AI passes write a 2-4 word Manglish headline (a writer, then a Kerala Instagram editor who keeps only
 *     what a Malayali would really say) and pick the pose; Chrome sets it (Anton + Noto Sans Malayalam Black, the key
 *     word in blue) between the photo and the cut-out Jithu. No AI drawing per reel, so every thumbnail looks the same.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

/** The repo folder, from server/ (tsx) or dist-server/ (built). */
const REPO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Anton + Noto Sans Malayalam live with the stick-reel fonts. */
const FONTS_DIR = path.join(REPO_DIR, 'remotion', 'stick-reel', 'local', 'fonts');

export type JithuPose = { id: string; label: string; pose: string };

/**
 * The pose set (owner, 2026-12-02): Jithu in a dark, after-hours clinic, lit like a portrait. The clinic itself says
 * "this is about clinics" (labels, a neon cross and icon clusters were tried and rejected).
 */
export const JITHU_POSES: JithuPose[] = [
  { id: 'consult', label: 'across the desk from a doctor, explaining (default: tips and advice)', pose: 'OVER-THE-SHOULDER consultation: in the foreground at the lower left a doctor seen from behind, out of focus, in a white coat that catches the rim light, stethoscope around the neck (face not visible). Across the consultation desk, facing the camera, Jithu explains with one open hand, confident, a knowing half smile' },
  { id: 'consult-point', label: 'across the desk, pointing at the viewer (you are making this mistake)', pose: 'OVER-THE-SHOULDER consultation as above (doctor out of focus in the foreground lower left). Jithu leans in over the desk and points his index finger straight at the camera, eyebrows raised, a "listen to this" look' },
  { id: 'consult-thinking', label: 'at the desk, hand on chin, sceptical (myths, is it worth it?)', pose: 'seated at the consultation desk, one hand on his chin, eyes glancing up to the side, a sceptical half smile' },
  { id: 'consult-shocked', label: 'at the desk, hands on head, shocked (losses, mistakes, money wasted)', pose: 'seated at the consultation desk, both hands on his head, eyes wide and mouth open in disbelief' },
  { id: 'consult-count', label: 'at the desk, counting on fingers (3 tips, 5 mistakes)', pose: 'seated at the consultation desk, both hands up in front of his chest, counting on his fingers and showing three fingers, explaining with energy' },
  { id: 'consult-stop', label: 'at the desk, palm up saying stop (stop doing this)', pose: 'seated at the consultation desk, one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning' },
  { id: 'reception', label: 'at the reception counter, concerned (no patients, missed calls, Google listing)', pose: 'standing at the reception counter, one forearm resting on it, calm and slightly concerned; behind him in deep shadow a row of empty waiting-room chairs' },
  { id: 'waiting', label: 'sitting alone in the empty waiting area (empty clinic, no bookings)', pose: 'sitting alone on one of the empty waiting-room chairs, leaning forward with his elbows on his knees, looking into the camera with a "see?" look; the other chairs empty around him' },
  { id: 'chair-arms', label: 'arms crossed beside the dental chair, confident (secrets, case studies)', pose: 'standing beside the dental chair with his arms crossed, a confident smirk' },
];

/** The light and camera shared by every pose (low-key, after-hours clinic). */
export const POSE_LIGHT = [
  'LIGHTING (low-key, cinematic, a modern Indian dental clinic after hours; the overhead room lights are OFF):',
  '- Key: one large soft octabox camera-left at 45 degrees, slightly above eye level, a soft loop/Rembrandt pattern on his face; negative fill camera-right so the shadow side falls off (about 3:1). Catchlights in his eyes.',
  '- Rim: a cool teal strip light behind him camera-right, a crisp clean edge on his hair, ear and shoulder that separates him from the dark background.',
  '- Background 3 stops under the key: the clinic falls into deep shadow; only the practicals glow softly and out of focus: the warm dental operatory lamp, cool LED strips under the cabinets, a glowing X-ray light box on the wall. Still clearly a clinic, but dark and moody.',
  '- Colour: teal-and-amber grade, deep rich blacks, skin true and warm, no blown highlights, no haze.',
  'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI.',
  'Vertical 2:3. Jithu is centred, framed from the chest up (or the waist up when seated or standing at a counter), the top of his head at about 40% from the top of the image; the top 38% is dark, out-of-focus background, left clear for a white headline. No text, no logos, no watermark.',
].join('\n');

const IDENTITY = 'The man facing the camera is the man in the attached reference photos (Jithu, a young Malayali marketing consultant). Keep his face exactly: same face shape, thick curly black hair, full black beard and moustache, skin tone, small earring, and his black rectangular glasses with orange-tinted lenses. Do not beautify, slim, age or change him; it must be clearly the same person. He wears a plain black crew-neck t-shirt.';

export function jithuPosePrompt(pose: JithuPose, persona: ThumbPersona = JITHU) {
  return [`A photorealistic cinematic photo. Pose: ${pose.pose}.`, persona.identity, persona.light].join('\n');
}

/**
 * Whose thumbnails these are. Jithu (clinic marketing, blue key word) and Ananthu (owner's own business-AI reels,
 * 2026-12-03: "create the thumbnails feature also just like we did for Jithu"; dark-and-white brand, so the key word is
 * black on a white block).
 */
export type ThumbPersona = {
  id: string; name: string; poses: JithuPose[]; identity: string; light: string;
  /** One sentence for the AI: what the reel is and who it is for. */
  about: (duo: boolean) => string;
  /** How the thumbnail photo looks, for the headline writer. */
  scene: string;
  rules: string;
  /** Key-word look: Jithu's electric blue, or a white block with black letters. */
  hi: 'blue' | 'block';
  /** Their Instagram page (the PDF guide's last page asks readers to follow it). */
  instagram?: string;
  /** What the writer is told about the headline size (default: Jithu's huge 2-line, 2 to 4 words). */
  size?: string;
  /** How to write the small label above the headline (series "ERPNEXT · PART 2", or a topic tag). None: no label. */
  badgeRule?: string;
};

export const ANANTHU_POSES: JithuPose[] = [
  { id: 'desk-explain', label: 'at his desk with the laptop, explaining (default: tips, how-to, workflows)', pose: 'seated at a dark wooden desk with an open laptop beside him, turned to the camera, explaining with one open hand, confident, a knowing half smile' },
  { id: 'point', label: 'leaning in, pointing at the viewer (you are doing this wrong)', pose: 'leaning in toward the camera over the desk and pointing his index finger straight at the viewer, eyebrows raised, a "listen to this" look' },
  { id: 'thinking', label: 'hand on chin, sceptical (myths, is it worth it?, does AI really...)', pose: 'one hand on his chin, eyes glancing up to the side, a sceptical half smile' },
  { id: 'shocked', label: 'hands on head, shocked (mistakes, money or time wasted, viral numbers)', pose: 'both hands on his head, eyes wide and mouth open in disbelief' },
  { id: 'count', label: 'counting on fingers (3 steps, 5 tools)', pose: 'both hands up in front of his chest, counting on his fingers and showing three fingers, explaining with energy' },
  { id: 'phone', label: 'holding up his phone toward the viewer (apps, WhatsApp, Instagram, reels)', pose: 'holding his smartphone up beside his face with the screen turned toward the camera (the screen glows, its content is soft and unreadable), a "look at this" grin' },
  { id: 'stop', label: 'palm up saying stop (stop doing this, never do this)', pose: 'one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning' },
  { id: 'arms', label: 'arms crossed, confident (results, secrets, case studies)', pose: 'standing beside the desk with his arms crossed, a confident smirk' },
];

export const ANANTHU: ThumbPersona = {
  instagram: '@ananthu.automate',
  id: 'ananthu', name: 'Ananthu', poses: ANANTHU_POSES, hi: 'block',
  identity: 'The man facing the camera is the man in the attached reference photos (Ananthu, a Malayali AI engineer and founder in his early thirties). Keep his face exactly: same face shape, short thick wavy black hair, short black beard and moustache, skin tone, and his black rectangular glasses with clear lenses. Do not beautify, slim, age or change him; it must be clearly the same person. He wears a plain black crew-neck t-shirt.',
  light: [
    'LIGHTING (low-key, cinematic, a modern home tech studio in a Kerala house at night; the room lights are OFF):',
    '- Key: one large soft light camera-left at 45 degrees, slightly above eye level, a soft loop/Rembrandt pattern on his face; negative fill camera-right (about 3:1). Catchlights in his eyes.',
    '- Rim: a cool white strip light behind him camera-right, a crisp edge on his hair and shoulder that separates him from the dark background.',
    '- Background 3 stops under the key: deep shadow; only practicals glow softly and out of focus: a laptop and a monitor screen glow, a warm desk lamp, a wooden window with shutters. Clearly a real workspace, but dark and moody.',
    '- Colour: neutral-cool grade with warm skin, deep rich blacks, no blown highlights, no haze, no neon colours.',
    'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI.',
    'Vertical 2:3. He is centred, framed from the chest up (or the waist up when standing), the top of his head at about 40% from the top of the image; the top 38% is dark, out-of-focus background, left clear for a white headline. No text, no logos, no watermark.',
  ].join('\n'),
  about: () => 'this Instagram Reel. Ananthu is a Malayali AI engineer who shows small business owners (shops, clinics, startups) practical ways to use AI, in everyday Manglish',
  scene: 'a dark, cinematic photo of Ananthu at his desk in a home tech studio',
  rules: [
    'HOW THE HEADLINE MUST SOUND: like a real Malayali creator talking on camera, in the everyday Manglish people in Kerala actually speak and type. Never like a translated or AI-written title.',
    '- English for the words Malayalis normally say in English: AI, CLAUDE, CHATGPT, GEMINI, BUSINESS, RESEARCH, REEL, VIRAL, PROMPT, WHATSAPP, STAFF, SHOP, numbers. Written in ALL CAPS.',
    '- Malayalam script for the everyday spoken words that carry the feeling: question tags, verbs and small words such as മതിയോ?, പോരാ, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, ചെയ്യും, കിട്ടും, വേണ്ട, ഇനി, വെറുതെ, മാത്രം, ഇങ്ങനെ. Usually 1 or 2 Malayalam words, at most 3. Spoken forms only, spelt the way people write them.',
    '- The tone: one short spoken hook a business owner would say to himself, e.g. "AI-യോട് / ഇങ്ങനെ ചോദിക്കല്ലേ", "RESEARCH / ഇനി CLAUDE ചെയ്യും".',
    '- INFORMATIVE + CURIOUS (owner, 2026-12-06): from the thumbnail alone a business owner must know WHAT the reel is about (name the tool, app or topic, e.g. ERPNEXT, TALLY, WHATSAPP, GST) AND feel a gap only the reel fills: a question he wants answered, a surprising number or price from the script, or a "this instead of that" contrast. e.g. "TALLY-ക്ക് പകരം / FREE ERP ഉണ്ട്!", "ERPNEXT / 30 MIN-ൽ INSTALL?", "₹67,500 / വെറുതെ കളയണോ?". Never vague ("ഇത് കണ്ടോ?") and never the whole answer.',
    '- 3 to 6 words in total, on 2 lines (3 only if it really needs it). At most about 14 characters per line, so the letters stay big.',
    '- Start from what Ananthu actually says in the script: reuse or shorten his own phrase. Do not invent a new slogan.',
    '- Never stamp KERALA on it unless the script is about Kerala.',
    '- NEVER: colon formulas; English questions translated word for word; formal or written Malayalam (case endings like -ങ്ങളിൽ, -ആകുന്നു, ചെയ്യുക, താങ്കൾ); rare or literary words; a Malayalam word dropped in just to have one; puns; clickbait the script does not back up; emoji.',
    '- Only what the script says: no invented numbers or results, no income or growth guarantees.',
  ].join('\n'),
  size: 'a big 2-line headline of 3 to 6 words, with a small label above it',
  badgeRule: [
    'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
    '- If the reel is part of a series (the title or script says Part 1/2/3, episode, "last part", "next part"): "<SERIES TOPIC> · PART <N>", e.g. "ERPNEXT · PART 2", "FREE SOFTWARE · EP 3". Use the part number from the title; never guess one.',
    '- Otherwise a 1 to 3 word topic tag that adds information, e.g. "FREE TOOL", "AI TRICK", "WHATSAPP HACK". Do not repeat the headline words.',
  ].join('\n'),
};

// ---- Per reel: headline + pose (two AI passes), then the layout (Chrome).

/** Where the pose set lives (outside the repo: photos of a real person). */
export const jithuPoseDir = () => path.join(os.homedir(), '.video-cleaner', 'stick-studio', 'poses', 'jithu');
/** Poses whose photo exists, in set order. */
export async function availablePoses(dir = jithuPoseDir(), persona: ThumbPersona = JITHU) {
  const files = new Set(await fs.readdir(dir).catch(() => [] as string[]));
  return persona.poses.filter((pose) => files.has(`pose-${pose.id}.png`));
}

export type StickThumbText = { lines: string[]; highlight: string[]; pose: string; badge?: string };
/** One headline the owner can pick: 2 lines, the words shown in blue, and why it works (from the reviewer). */
export type HeadlineOption = { lines: string[]; highlight: string[]; why?: string; badge?: string };
/** The pose and the headline options, best first. */
export type ThumbPlan = { pose: string; options: HeadlineOption[] };

/**
 * How the headline must sound (owner, 2026-12-02: the first tries read like AI titles: "GOOGLE: OPEN / CLINIC: പൂട്ടി",
 * "GOOGLE ONLY? / 25 സ്ഥലങ്ങളിൽ / YOU THERE?"). The owner's approved example of the tone: "GOOGLE മാത്രം മതിയോ?".
 */
export const MANGLISH_RULES = [
  'HOW THE HEADLINE MUST SOUND: like a real Malayali creator talking on camera, in the everyday Manglish people in Kerala actually speak and type. Never like a translated or AI-written title.',
  '- English for the words Malayalis normally say in English: CLINIC, GOOGLE, ADS, PATIENTS, DOCTOR, REVIEW, BUDGET, LEAVE, OPEN, CALLS, BOOKING, POST, REEL, numbers. Written in ALL CAPS.',
  '- Malayalam script for the everyday spoken words that carry the feeling: question tags, verbs and small words such as മതിയോ?, പോരാ, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, പോയി, കിട്ടും, വേണ്ട, ഇനി, വെറുതെ, മാത്രം, ഇപ്പോഴും, കാരണം. Usually 1 or 2 Malayalam words, at most 3. Spoken forms only, spelt the way people write them.',
  '- The approved example of the tone: "GOOGLE / മാത്രം മതിയോ?": one short spoken hook a clinic owner would ask himself.',
  '- FEW WORDS (a clean thumbnail): 2 to 4 words in total, never more than 5, on 2 lines. Only the hook; the details are in the reel. Short words, so the letters can be huge. At most about 12 characters per line.',
  '- Start from what Jithu actually says in the script: reuse or shorten his own phrase. Do not invent a new slogan.',
  '- The photo already shows a clinic, so the headline does not need the word CLINIC; use CLINIC, PATIENTS or DOCTOR only when it is the natural word (e.g. "GOOGLE-ൽ OPEN / CLINIC പൂട്ടി").',
  '- NEVER: colon formulas ("GOOGLE: OPEN", "CLINIC: ..."); English questions translated word for word ("YOU THERE?", "GOOGLE ONLY?"); formal or written Malayalam (case endings like -ങ്ങളിൽ, -ആകുന്നു, ചെയ്യുക, താങ്കൾ); rare or literary words; a Malayalam word dropped in just to have one; puns; clickbait the script does not back up; emoji.',
  '- Only what the script says: no invented numbers or results, no guarantees, no medical promises.',
].join('\n');

const OPTION_ITEM = {
  type: 'object', additionalProperties: false, required: ['lines', 'highlight', 'why', 'badge'],
  properties: { lines: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'string' } }, highlight: { type: 'array', maxItems: 3, items: { type: 'string' } }, why: { type: 'string' }, badge: { type: 'string' } },
} as const;

/** Pass 1 (writer): the pose and 6 headline options. */
export const THUMB_WRITER_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['pose', 'options'],
  properties: { pose: { type: 'string' }, options: { type: 'array', minItems: 3, maxItems: 6, items: OPTION_ITEM } },
} as const;

/** Pass 2 (reviewer): the best 3 headlines, fixed where needed, best first. */
export const THUMB_REVIEW_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['options'],
  properties: { options: { type: 'array', minItems: 1, maxItems: 3, items: OPTION_ITEM } },
} as const;

const about = (duo: boolean) => `this Instagram Reel${duo ? ', a Malayalam comedy sketch where Jithu explains a marketing tip to a clinic owner and loud Vackachan (an old-school achayan) argues back' : ''}. Jithu is a young Malayali marketing consultant who helps clinic owners (doctors, dentists) get more patients`;
export const JITHU: ThumbPersona = { id: 'jithu', name: 'Jithu', poses: JITHU_POSES, identity: IDENTITY, light: POSE_LIGHT, about, scene: 'a dark, cinematic photo of Jithu in a clinic', rules: MANGLISH_RULES, hi: 'blue', instagram: 'https://www.instagram.com/jithin_the_designer' };
/** Where a persona's pose set lives (outside the repo: photos of a real person). */
export const personaPoseDir = (persona: ThumbPersona) => path.join(os.homedir(), '.video-cleaner', 'stick-studio', 'poses', persona.id);

const badgeLine = (persona: ThumbPersona) => persona.badgeRule ?? 'badge: always an empty string (no label on these thumbnails).';
const titleLine = (title?: string) => (title ? `The reel's title: "${title.slice(0, 120)}"` : '');

export function buildThumbWriterPrompt(script: string, duo: boolean, poses: JithuPose[], notes?: string, persona: ThumbPersona = JITHU, title?: string) {
  return [
    `Write the thumbnail headline for ${persona.about(duo)}. The thumbnail is ${persona.scene} with ${persona.size ?? 'a huge 2-line headline of only 2 to 4 words'} over the top.`,
    titleLine(title),
    'The reel script:',
    `"""${script.slice(0, 5000)}"""`,
    '',
    persona.rules,
    '',
    'Return:',
    '- options: 6 different headline options following the rules above. For each: lines (2 lines, top to bottom), highlight (the 1 or 2 words or numbers shown in electric blue, copied exactly from lines: usually the Malayalam word or the key number), why (the script phrase it comes from, in a few words), and:',
    badgeLine(persona),
    `- pose: the id of the photo of ${persona.name} that fits the topic best, one of:\n${poses.map((pose) => `  ${pose.id}: ${pose.label}`).join('\n')}`,
    notes ? `\nThe owner's notes for this thumbnail (follow them): ${notes}` : '',
  ].filter(Boolean).join('\n');
}

export function buildThumbReviewPrompt(script: string, duo: boolean, candidates: HeadlineOption[], notes?: string, persona: ThumbPersona = JITHU, title?: string) {
  return [
    `You are a senior Instagram editor from Kerala, a native Malayalam speaker who writes thumbnails for top Malayali creators. Review the headline options for the thumbnail of ${persona.about(duo)}.`,
    titleLine(title),
    'The reel script:',
    `"""${script.slice(0, 5000)}"""`,
    '',
    persona.rules,
    '',
    'The candidates:',
    ...candidates.map((option, i) => `${i + 1}. ${option.lines.join(' / ')}${option.badge ? `  [label: ${option.badge}]` : ''}`),
    '',
    'Read each one aloud in your head. Throw out any that a Malayali would not actually say, that sound bookish, formal, translated from English or AI-written, that have a spelling or grammar mistake, that are not clear in one second, or that the script does not back up.',
    'Fix small things in the good ones (a more natural word, correct spelling, shorter). You may write a better one from the script if none is natural enough.',
    `Return options: the best 3 (fewer only if the rest are bad), best first. For each: lines, highlight (1 or 2 words or numbers copied exactly from lines, usually the Malayalam word or the key number), why (in one short English sentence: why ${persona.id === 'jithu' ? 'a Malayali clinic owner' : 'a Malayali business owner'} would stop on it), and:`,
    badgeLine(persona),
    notes ? `\nThe owner's notes (follow them): ${notes}` : '',
  ].filter(Boolean).join('\n');
}

const MALAYALAM_RUN = /[ഀ-ൿ‌‍]+/g;
/** Tidy one headline: English in capitals, highlights only words that are in it (default: its Malayalam words). */
export const cleanBadge = (raw: unknown) => String(raw ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 26);
export function cleanHeadline(rawLines: unknown, rawHighlight?: unknown, rawBadge?: unknown): HeadlineOption | null {
  const lines = (Array.isArray(rawLines) ? rawLines : String(rawLines ?? '').split('\n')).map((line) => String(line).replace(/\s+/g, ' ').trim().toUpperCase()).filter(Boolean).slice(0, 3);
  if (lines.length < 1 || lines.join('').length > 70) return null;
  const text = lines.join(' ');
  let highlight = [...new Set((Array.isArray(rawHighlight) ? rawHighlight : []).map((word) => String(word).trim().toUpperCase()))].filter((word) => word && text.includes(word)).slice(0, 3);
  if (!highlight.length) highlight = [...new Set(text.match(MALAYALAM_RUN) ?? [])].slice(0, 2);
  const badge = cleanBadge(rawBadge);
  return { lines, highlight, ...(badge ? { badge } : {}) };
}

export function cleanHeadlineOptions(raw: unknown, max: number): HeadlineOption[] {
  const list = Array.isArray((raw as { options?: unknown })?.options) ? (raw as { options: unknown[] }).options : [];
  const seen = new Set<string>(); const out: HeadlineOption[] = [];
  for (const item of list) {
    const value = (item ?? {}) as { lines?: unknown; highlight?: unknown; why?: unknown; badge?: unknown };
    const option = cleanHeadline(value.lines, value.highlight, value.badge);
    if (!option || option.lines.length < 2 || seen.has(option.lines.join('|'))) continue;
    seen.add(option.lines.join('|'));
    const why = String(value.why ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
    out.push({ ...option, ...(why ? { why } : {}) });
  }
  return out.slice(0, max);
}

export function cleanThumbPlan(raw: unknown, poses: JithuPose[]): ThumbPlan {
  const value = (raw ?? {}) as Record<string, unknown>;
  const pose = poses.find((p) => p.id === String(value.pose ?? '').trim())?.id ?? poses[0]?.id ?? 'consult';
  const options = cleanHeadlineOptions(value, 6);
  if (!options.length) throw new Error('No thumbnail headlines came back');
  return { pose, options };
}

/** The two AI passes: the writer's 6 options, then the reviewer's best 3 (the writer's first 3 if the review fails). */
export async function planStickThumbnail(options: { script: string; duo: boolean; notes?: string; title?: string; writer: TextModelChoice; reviewer: TextModelChoice; config: TextModelConfig; workDir: string; poses?: JithuPose[]; persona?: ThumbPersona; log?: (line: string) => void }): Promise<ThumbPlan> {
  const persona = options.persona ?? JITHU;
  const poses = options.poses ?? await availablePoses(personaPoseDir(persona), persona); if (!poses.length) throw new Error(`${persona.name} has no thumbnail poses yet.`);
  const written = cleanThumbPlan(await generateStructuredText({ choice: options.writer, config: options.config, workDir: options.workDir, outputName: 'stick-thumb-write',
    prompt: buildThumbWriterPrompt(options.script, options.duo, poses, options.notes, persona, options.title), schema: THUMB_WRITER_SCHEMA as unknown as Record<string, unknown> }), poses);
  const reviewed = await generateStructuredText({ choice: options.reviewer, config: options.config, workDir: options.workDir, outputName: 'stick-thumb-review',
    prompt: buildThumbReviewPrompt(options.script, options.duo, written.options, options.notes, persona, options.title), schema: THUMB_REVIEW_SCHEMA as unknown as Record<string, unknown> })
    .then((raw) => cleanHeadlineOptions(raw, 3)).catch((error) => { options.log?.(`review pass failed, using the writer's options: ${error instanceof Error ? error.message : String(error)}`); return [] as HeadlineOption[]; });
  return { pose: written.pose, options: reviewed.length ? reviewed : written.options.slice(0, 3) };
}

const MALAYALAM = /[ഀ-ൿ‌‍]+/;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** One headline line as HTML: Malayalam runs in the Malayalam face, highlighted words in blue. */
export function headlineLineHtml(line: string, highlight: string[]) {
  return line.split(/(\s+)/).map((part) => {
    if (!part.trim()) return ' ';
    const hi = highlight.some((word) => word.split(/\s+/).includes(part) || part === word);
    const html = part.split(new RegExp(`(${MALAYALAM.source})`)).filter(Boolean)
      .map((run) => (MALAYALAM.test(run) ? `<span class="ml">${escapeHtml(run)}</span>` : escapeHtml(run))).join('');
    return hi ? `<span class="hi">${html}</span>` : html;
  }).join('');
}

/** Lines for the layout: a very long line is split at the space nearest its middle (up to 3 lines). */
export function layoutLines(lines: string[], maxChars = 20) {
  const out = [...lines];
  while (out.length < 3) {
    const i = out.reduce((best, line, j) => (line.length > out[best].length ? j : best), 0);
    const line = out[i]; if (line.length <= maxChars) break;
    const spaces = [...line.matchAll(/ /g)].map((m) => m.index!); if (!spaces.length) break;
    const cut = spaces.reduce((best, at) => (Math.abs(at - line.length / 2) < Math.abs(best - line.length / 2) ? at : best));
    out.splice(i, 1, line.slice(0, cut), line.slice(cut + 1));
  }
  return out;
}

/**
 * The finished thumbnail page (1080x1920): the pose photo, a shade under the headline, the headline (each line fitted
 * to the width, no line more than 1.45x another), then the cut-out Jithu on top so his hair covers the lower part of
 * the last line (less when that line is Malayalam). Without a cutout the headline ends just above his head.
 */
export function thumbnailHtml(options: { scene: string; person?: string; headTop: number; text: StickThumbText; fontsDir: string; hi?: 'blue' | 'block' }) {
  const url = (file: string) => `file://${encodeURI(file)}`;
  const font = (name: string) => url(path.join(options.fontsDir, name)).replace(/\[/g, '%5B').replace(/\]/g, '%5D');
  const lines = layoutLines(options.text.lines);
  const overlap = !options.person ? -0.12 : MALAYALAM.test(lines.at(-1) ?? '') ? 0.14 : 0.3;
  const headTop = Math.round(options.headTop);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Head;src:url("${font('Anton-Regular.ttf')}")}
@font-face{font-family:Mal;src:url("${font('NotoSansMalayalam[wdth,wght].ttf')}");font-weight:100 900;font-stretch:62.5% 100%}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}
.l{position:absolute;inset:0;width:1080px;height:1920px}
.bg{object-fit:cover}
.shade{background:linear-gradient(180deg,rgba(6,10,14,.78) 0%,rgba(6,10,14,.55) 22%,rgba(6,10,14,.18) 38%,rgba(6,10,14,0) 50%)}
#head{position:absolute;left:0;width:1080px;display:flex;flex-direction:column;align-items:center}
.line{font-family:Head;color:#fff;line-height:.9;white-space:nowrap;letter-spacing:-.005em;text-shadow:0 4px 0 rgba(0,0,0,.18),0 14px 36px rgba(0,0,0,.55)}
.ml{font-family:Mal;font-weight:900;font-stretch:62.5%;letter-spacing:-.01em;font-size:1.18em;line-height:.8;display:inline-block;transform:translateY(.04em)}
${options.hi === 'block' ? '.hi{color:#0B0B0C;background:#fff;text-shadow:none;display:inline-block;line-height:1;padding:.06em .14em .02em;border-radius:.06em;box-shadow:0 14px 36px rgba(0,0,0,.55)} .line+.line{margin-top:.16em}' : '.hi{color:#3B7BFF;text-shadow:0 4px 0 rgba(0,0,0,.18),0 14px 36px rgba(0,0,0,.55),0 0 34px rgba(59,123,255,.35)}'}
.person{filter:drop-shadow(0 -4px 18px rgba(0,0,0,.45))}
.badge{align-self:center;margin-bottom:26px;font-family:Head;font-size:58px;line-height:1;letter-spacing:.06em;color:#fff;padding:14px 30px 12px;border:3px solid rgba(255,255,255,.9);border-radius:999px;background:rgba(6,10,14,.55);white-space:nowrap}
</style></head><body>
<img class="l bg" src="${url(options.scene)}">
<div class="l shade"></div>
<div id="head">${options.text.badge ? `<div class="badge">${escapeHtml(options.text.badge)}</div>` : ''}${lines.map((line) => `<div class="line">${headlineLineHtml(line, options.text.highlight)}</div>`).join('')}</div>
${options.person ? `<img class="l person" src="${url(options.person)}">` : ''}
<script>
document.fonts.ready.then(() => {
  const lines = [...document.querySelectorAll('.line')];
  const fit = lines.map((el) => { el.style.fontSize = '100px'; return Math.min(230, 100 * 900 / el.scrollWidth); });
  const smallest = Math.min(...fit); // no line more than 1.45x another, so a short word does not dwarf the hook
  lines.forEach((el, i) => { el.style.fontSize = Math.min(fit[i], smallest * 1.45) + 'px'; });
  const head = document.getElementById('head'); const last = lines[lines.length - 1];
  // The block ends just behind his head; if it would rise into the top 250 px (cropped in the profile grid), the
  // letters get smaller rather than the block sliding down over his face.
  const place = () => ${headTop} + last.offsetHeight * ${overlap} - head.offsetHeight;
  for (let i = 0; i < 4 && place() < 250; i++) {
    const shrink = Math.max(0.6, (${headTop} - 250) / (head.offsetHeight - last.offsetHeight * ${overlap}));
    lines.forEach((el) => { el.style.fontSize = parseFloat(el.style.fontSize) * shrink + 'px'; });
  }
  head.style.top = Math.max(250, place()) + 'px';
});
</script></body></html>`;
}

const exec = promisify(execFile);

/** The Python with rembg for the cutout (own venv), or undefined when it is not set up on this computer. */
export async function cutoutPython() {
  const bin = process.env.THUMB_CUTOUT_PYTHON || path.join(os.homedir(), '.video-cleaner', 'rembg-venv', 'bin', 'python');
  return (await fs.stat(bin).catch(() => null)) ? bin : undefined;
}

/**
 * A pose ready for the layout, made once and kept beside the photo: bg-<id>.jpg (9:16, 1080x1920), cut-<id>.png (Jithu
 * cut out) and head-<id>.json (where his hair starts). Without rembg there is no cutout and the headline sits above him.
 */
const preparing = new Map<string, Promise<{ scene: string; person?: string; headTop: number }>>();
export function preparePose(id: string, ffmpegBin: string, dir = jithuPoseDir()) {
  const key = `${dir}/${id}`;
  if (!preparing.has(key)) {
    preparing.set(key, (async () => {
      const scene = path.join(dir, `bg-${id}.jpg`); const person = path.join(dir, `cut-${id}.png`); const head = path.join(dir, `head-${id}.json`);
      const exists = async (file: string) => Boolean(await fs.stat(file).catch(() => null));
      if (!await exists(scene)) await exec(ffmpegBin, ['-v', 'error', '-y', '-i', path.join(dir, `pose-${id}.png`), '-vf', "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920:flags=lanczos", '-q:v', '2', scene], { timeout: 60_000 });
      if (!await exists(person) || !await exists(head)) {
        const python = await cutoutPython();
        if (!python) return { scene, headTop: 700 };
        const { stdout } = await exec(python, ['-I', path.join(REPO_DIR, 'server', 'thumb_cutout.py'), scene, person], { timeout: 300_000, maxBuffer: 4 << 20 });
        await fs.writeFile(head, stdout.trim().split('\n').pop() || '{}');
      }
      const headTop = Number((JSON.parse(await fs.readFile(head, 'utf8')) as { headTop?: number }).headTop);
      return headTop > 300 && headTop < 1500 ? { scene, person, headTop } : { scene, headTop: 700 };
    })().catch((error) => { preparing.delete(key); throw error; }));
  }
  return preparing.get(key)!;
}

/** Set the headline on the pose and save a 1080x1920 JPEG at `output` (a few seconds; no AI). */
export async function composeStickThumbnail(options: { chromeBin: string; ffmpegBin: string; text: StickThumbText; output: string; workDir: string; poseDir?: string; fontsDir?: string; persona?: ThumbPersona }) {
  const persona = options.persona ?? JITHU;
  const pose = await preparePose(options.text.pose, options.ffmpegBin, options.poseDir ?? personaPoseDir(persona));
  const work = await fs.mkdtemp(path.join(options.workDir, 'thumb-'));
  try {
    const page = path.join(work, 'thumbnail.html'); const png = path.join(work, 'thumbnail.png');
    await fs.writeFile(page, thumbnailHtml({ ...pose, text: options.text, fontsDir: options.fontsDir ?? FONTS_DIR, hi: persona.hi }));
    await exec(options.chromeBin, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(work, 'chrome')}`,
      '--window-size=1080,1920', '--virtual-time-budget=4000', `--screenshot=${png}`, `file://${encodeURI(page)}`], { timeout: 120_000 });
    await exec(options.ffmpegBin, ['-v', 'error', '-y', '-i', png, '-q:v', '2', options.output], { timeout: 60_000 });
  } finally { await fs.rm(work, { recursive: true, force: true }); }
}

/** The reel's words as a script: "JITHU: …" / "VACKACHAN: …" rows for the duo, plain words for a solo reel. */
export function stickScriptText(draft: { style?: string; scenes: Array<{ at: number; speaker?: string }>; words: Array<{ start: number; text: string }> }) {
  if (draft.style !== 'vackachan-jithu') return draft.words.map((word) => word.text).join(' ');
  return draft.scenes.map((scene, i) => {
    const end = draft.scenes[i + 1]?.at ?? Infinity;
    return `${scene.speaker === 'vackachan' ? 'VACKACHAN' : 'JITHU'}: ${draft.words.filter((w) => w.start >= scene.at - 0.001 && w.start < end - 0.001).map((w) => w.text).join(' ')}`;
  }).join('\n');
}
