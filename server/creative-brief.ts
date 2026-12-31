import {parseDirector, templates, type Director} from './creative-director.js';
/**
 * The creative brief of one planned reel (owner's handoff, 2026-12-30): what Customers asks for, control by control, and
 * what PractiReel can really do with each one. A test only counts when the reel was made the way it was asked, so an
 * option the renderer cannot do is said out loud and held, never quietly swapped for the default.
 *
 * Pure: no files, no Node APIs.
 */
export type ReelMode = 'film' | 'ai' | 'stick';
export type BriefControls = {
  /** How line 1 opens: as a question or as a direct statement. Checked in the written script. */
  opening?: 'question' | 'statement';
  hook?: string;
  /** Who or what is on screen in the first second. */
  openingVisual?: 'speaker' | 'visual';
  firstVisual?: string; onScreenHook?: string;
  seconds?: number; shotList?: string[]; brollCues?: string[];
  pictureShare?: 'few' | 'half' | 'many';
  delivery?: string; captionStyle?: string; pacing?: 'slow' | 'normal' | 'fast'; closing?: string;
  /** Filmed by the doctor, or made by the app with the AI face. */
  format?: 'film' | 'ai';
  /** How the talk is built: one story, a counted list, or the answer first. */
  structure?: 'story' | 'list' | 'answer';
  /** What the last line asks for. */
  ending?: 'question' | 'save' | 'send' | 'follow';
  /** The text posted under the reel. */
  postCaption?: 'short' | 'long';
};
export type CreativeBrief = { version: 1; director?: Director; experimentId?: string; variantId?: string; /** The ONE control this reel tests. */ tests?: keyof BriefControls; /** A person looks at the script or reel and says whether the test was kept (for what no machine can check). */ personChecks?: boolean; controls: BriefControls; metric?: string };

/** setting: the renderer does exactly this. checked: asked of the writer, then checked in the result.
 *  direction: passed on as an instruction, not checked. unsupported: PractiReel cannot do it for this kind of reel. */
export type Support = 'setting' | 'checked' | 'direction' | 'unsupported';
export type BriefAnswer = {
  version: 1; mode: ReelMode;
  controls: Array<{ control: keyof BriefControls; asked: unknown; support: Support; how: string }>;
  unsupported: Array<keyof BriefControls>; conflicts: string[];
  /** Set when the reel may not be made until someone decides. */
  hold?: string;
};

const CONTROL_LABEL: Record<keyof BriefControls, string> = { opening: 'how line 1 opens', hook: 'the first line', openingVisual: 'who is on screen first', firstVisual: 'the first picture', onScreenHook: 'the words on screen',
  seconds: 'the length', shotList: 'the shot list', brollCues: 'the picture cues', pictureShare: 'how the pictures show', delivery: 'the delivery', captionStyle: 'the caption style', pacing: 'the pace', closing: 'the ending',
  format: 'filmed or AI', structure: 'how the talk is built', ending: 'what the last line asks for', postCaption: 'the length of the post caption' };
const CONTROLS = Object.keys(CONTROL_LABEL) as Array<keyof BriefControls>;

const oneLine = (value: unknown, max: number) => { const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''; return clean || undefined; };
const lines = (value: unknown) => { const list = (Array.isArray(value) ? value : []).map((v) => oneLine(v, 200)).filter((v): v is string => Boolean(v)).slice(0, 10); return list.length ? list : undefined; };
const pick = <T extends string>(value: unknown, allowed: readonly T[]) => (allowed.includes(value as T) ? value as T : undefined);
const key = (value: unknown) => (typeof value === 'string' && /^[\w:.-]{1,80}$/.test(value) ? value : undefined);

/** A brief as sent by Customers; null when there is none (older requests carry none and work as before). */
export function readBrief(input: unknown): CreativeBrief | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>; if (raw.version !== 1) throw new Error('This brief version is not known here. Send version 1.');
  const c = (raw.controls && typeof raw.controls === 'object' ? raw.controls : {}) as Record<string, unknown>;
  const seconds = Number(c.seconds);
  const all: BriefControls = { opening: pick(c.opening, ['question', 'statement']), hook: oneLine(c.hook, 240), openingVisual: pick(c.openingVisual, ['speaker', 'visual']), firstVisual: oneLine(c.firstVisual, 240),
    onScreenHook: oneLine(c.onScreenHook, 160), seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : undefined, shotList: lines(c.shotList), brollCues: lines(c.brollCues),
    pictureShare: pick(c.pictureShare, ['few', 'half', 'many']), delivery: oneLine(c.delivery, 200), captionStyle: oneLine(c.captionStyle, 60), pacing: pick(c.pacing, ['slow', 'normal', 'fast']), closing: oneLine(c.closing, 240),
    format: pick(c.format, ['film', 'ai']), structure: pick(c.structure, ['story', 'list', 'answer']), ending: pick(c.ending, ['question', 'save', 'send', 'follow']), postCaption: pick(c.postCaption, ['short', 'long']) };
  const controls = Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined)) as BriefControls;
  const tests = pick(raw.tests, CONTROLS);
  if (tests && controls[tests] === undefined) throw new Error(`The brief tests ${CONTROL_LABEL[tests]} but does not say what it should be.`);
  return { version: 1, ...(raw.director?{director:parseDirector(raw.director)}:{}), ...(key(raw.experimentId) ? { experimentId: key(raw.experimentId) } : {}), ...(key(raw.variantId) ? { variantId: key(raw.variantId) } : {}), ...(tests ? { tests } : {}), ...(raw.personChecks === true ? { personChecks: true } : {}), controls, ...(oneLine(raw.metric, 80) ? { metric: oneLine(raw.metric, 80) } : {}) };
}

/** What this kind of reel can do with one control. */
function support(control: keyof BriefControls, value: unknown, mode: ReelMode): { support: Support; how: string } {
  switch (control) {
    case 'opening': return { support: 'checked', how: 'Asked of the script writer and checked in line 1 after every rewrite' };
    case 'seconds': return { support: 'checked', how: 'The script is written to this length and checked; the finished video may differ a little' };
    case 'openingVisual':
      if (mode === 'film') return value === 'speaker' ? { support: 'checked', how: 'Her video opens the reel; check the finished reel' } : { support: 'unsupported', how: 'A filmed reel keeps the doctor on screen for the first 1.5 seconds' };
      if (mode === 'stick') return value === 'visual' ? { support: 'setting', how: 'A stick reel has no speaker on screen' } : { support: 'unsupported', how: 'A stick reel has no speaker on screen' };
      return value === 'visual' ? { support: 'setting', how: 'An AI reel always opens on a picture; the face never comes before 3 seconds' } : { support: 'unsupported', how: 'The AI face is never shown in the first 3 seconds (owner rule)' };
    case 'pictureShare': return mode === 'ai' ? { support: 'setting', how: 'Share of pictures shown as cards' } : { support: 'unsupported', how: mode === 'film' ? 'Set for the account, not for one reel' : 'Stick reels have no picture cards' };
    case 'captionStyle': if(mode==='ai' && (value==='plain'||value==='keywords')) return {support:'setting',how:'Highlight keywords or keep a plain caption layer'}; return { support: 'unsupported', how: 'Captions follow the account’s look' };
    case 'pacing':
      if (mode !== 'ai') return { support: 'unsupported', how: mode === 'film' ? 'A filmed reel keeps the account’s speed' : 'A stick reel keeps the studio’s speed' };
      return value === 'slow' ? { support: 'unsupported', how: 'Reels are not made slower than the account’s own speed' } : { support: 'setting', how: value === 'fast' ? `The voice is about ${Math.round(FASTER * 100)}% faster than this account’s usual` : 'The account’s own speed' };
    case 'format': return value === 'film' ? (mode === 'film' ? { support: 'setting', how: 'The doctor films it' } : { support: 'unsupported', how: 'This reel is planned as an AI reel' }) : mode === 'film' ? { support: 'unsupported', how: 'This reel is planned as a filmed reel' } : { support: 'setting', how: 'Made by the app' };
    case 'structure': return value === 'list' ? { support: 'checked', how: 'Asked of the writer; the script must count its points' } : { support: 'direction', how: 'Asked of the writer; a person says whether it came out so' };
    case 'ending': return { support: 'checked', how: 'Asked of the writer and checked in the last lines' };
    case 'postCaption': return mode === 'ai' ? { support: 'checked', how: 'Asked of the caption writer and checked when the reel is ready' } : { support: 'unsupported', how: 'Only for reels the app makes by itself' };
    case 'hook': return { support: 'direction', how: 'The writer keeps its idea and says it in the speaker’s own words' };
    case 'shotList': case 'delivery': return mode === 'film' ? { support: 'direction', how: 'Shown to the doctor as filming directions' } : { support: 'unsupported', how: 'Nobody films this reel' };
    default: return { support: 'direction', how: 'Passed on to the writer and the reel’s director' };
  }
}

/** Claims a doctor's reel may not make (NMC and dental council rules), in the words of the brief itself. */
const CLAIMS = /\b(best|no\.?\s?1|number one|guaranteed?|100\s?%|painless|cure[sd]?|permanent(ly)?|before\s?(and|&|\/)\s?after|testimonial|offer|discount|free (check|consult))\b/i;
export function answerBrief(brief: CreativeBrief, mode: ReelMode, options: { doctor?: boolean } = {}): BriefAnswer {
  const controls = CONTROLS.filter((control) => brief.controls[control] !== undefined).map((control) => ({ control, asked: brief.controls[control], ...support(control, brief.controls[control], mode) }));
  const unsupported = controls.filter((item) => item.support === 'unsupported').map((item) => item.control);
  const conflicts: string[] = [];
  if (options.doctor) for (const control of ['hook', 'onScreenHook', 'closing'] as const) {
    const found = brief.controls[control]?.match(CLAIMS); if (found) conflicts.push(`${CONTROL_LABEL[control]} says "${found[0]}", which a doctor's reel may not claim`);
  }
  const s = brief.controls.seconds; if (s !== undefined && (s < 15 || s > 90)) conflicts.push(`the length is ${s} seconds; reels here are 15 to 90`);
  const { opening, hook } = brief.controls;
  if (brief.director && !hook) conflicts.push('Write the spoken opening before production.');
  if (opening && hook && opensAs(hook) !== opening) conflicts.push(`the first line is a ${opensAs(hook)}, but the brief asks for a ${opening}`);
  const tested = brief.tests && controls.find((item) => item.control === brief.tests);
  const hold = conflicts.length ? conflicts[0]
    : tested && (tested.support === 'unsupported' || (tested.support === 'direction' && !brief.personChecks)) ? `the test of ${CONTROL_LABEL[tested.control]} ${tested.support === 'direction' ? 'cannot be checked in the finished reel' : `is not possible: ${tested.how.replace(/^./, (x) => x.toLowerCase())}`}`
    : unsupported.length ? `it asks for ${unsupported.map((item) => CONTROL_LABEL[item]).join(' and ')}, which this kind of reel cannot do` : undefined;
  return { version: 1, mode, controls, unsupported, conflicts, ...(hold ? { hold } : {}) };
}

/** Is this line a question or a statement? Malayalam questions often end in ‑ഓ / ‑ണോ or carry a question word, with or without "?". */
export function opensAs(line: string): 'question' | 'statement' {
  const first = line.trim().split(/(?<=[?!.।])\s+/)[0] ?? '';
  if (/\?/.test(first)) return 'question';
  if (/^(why|what|how|when|where|which|who|is|are|do|does|did|can|should|will|have|has)\b/i.test(first)) return 'question';
  return /(ണോ|യോ|ടോ|ല്ലേ|എന്തുകൊണ്ട്|എന്താണ്|എങ്ങനെ|എപ്പോൾ|ഏതാണ്)[\s"'.!]*$/u.test(first) ? 'question' : 'statement';
}

/**
 * The brief of a reel that was to be filmed and is made with the AI face after all (owner, 2026-12-31): what only a
 * person with a camera can do is left out, and it is no longer a reel of its test. The review before posting stays.
 */
export function briefWithoutFilming(brief: CreativeBrief): CreativeBrief {
  const { experimentId: _x, variantId: _v, tests: _t, personChecks: _p, controls, ...rest } = brief;
  const { format: _f, ...left } = controls;
  return { ...rest, controls: Object.fromEntries(Object.entries(left).filter(([control, value]) => support(control as keyof BriefControls, value, 'ai').support !== 'unsupported')) as BriefControls };
}

/** Instructions for the script writer. */
export function briefConcept(brief: CreativeBrief): string {
  const c = brief.controls;
  return [brief.director && templates[brief.director.template], c.opening && `LINE 1 MUST BE ${c.opening === 'question' ? 'A QUESTION the viewer would ask' : 'A DIRECT STATEMENT, not a question'}. ${brief.tests === 'opening' ? 'This is what the reel tests: keep it in every rewrite.' : ''}`.trim(),
    c.structure && { story: 'BUILD: tell it as one short story of an ordinary situation (no real patient, no claimed result), then the answer.', list: 'BUILD: a counted list. Say each point’s number (one, two, three, in the reel’s language).', answer: 'BUILD: give the answer in the first two lines, then explain why. No story and no counted list.' }[c.structure],
    c.ending && `LAST LINE: ${{ question: 'ask the viewer one easy question they can answer in a comment', save: 'ask them to save the reel for later', send: 'ask them to send it to someone who needs it', follow: 'ask them to follow for more' }[c.ending]}. Nothing else is asked for.`,
    c.delivery && `Delivery: ${c.delivery}`, c.brollCues && `Pictures planned: ${c.brollCues.join('; ')}`, c.closing && `Ending: ${c.closing}`].filter(Boolean).join('\n');
}

const COUNTED = /^["'“(\s]*(\d{1,2}[.):\s]|(number|no\.?)\s?\d|first(ly)?\b|second(ly)?\b|third(ly)?\b|one\b|two\b|three\b|ഒന്ന|രണ്ട|മൂന്ന|നാല|ആദ്യ|पहल|दूसर|तीसर)/iu;
/** Points counted out loud; two or more make it a list. */
export const countedPoints = (lines: string[]) => lines.filter((line) => COUNTED.test(line)).length;
/** What the end of the script asks the viewer to do; the last two lines, the later one first. */
export function endingOf(lines: string[]): BriefControls['ending'] | null {
  for (const line of lines.slice(-2).reverse()) {
    if (/\bsave\b|സേവ്/iu.test(line)) return 'save'; if (/\b(send|share|forward)\b|ഷെയർ|അയച്ച|അയക്ക/iu.test(line)) return 'send'; if (/\bfollow\b|ഫോളോ/iu.test(line)) return 'follow';
    if (/\?\s*$/.test(line) || opensAs(line) === 'question') return 'question';
  }
  return null;
}
/** The caption under the post, without its hashtags. */
export const CAPTION_LENGTH = { short: 160, long: 350 } as const;
export const captionNote = (size: unknown) => (size === 'short' ? `The caption is at most two short lines, under ${CAPTION_LENGTH.short} characters in all.` : size === 'long' ? `The caption is longer than usual: at least ${CAPTION_LENGTH.long} characters in 6 to 9 short lines that explain the point fully, so it can be read by itself.` : '');
export function checkCaption(brief: CreativeBrief, caption: string | undefined): BriefCheck[] {
  const want = brief.controls.postCaption; if (!want || !caption) return [];
  const got = caption.replace(/#[^\s#]+/gu, '').trim().length; return [{ control: 'postCaption', asked: want, got, ok: want === 'short' ? got <= CAPTION_LENGTH.short + 30 : got >= CAPTION_LENGTH.long - 40 }];
}

/** The written script against the brief: what was asked, what came out. A miss marks the reel as not testing anything. */
export type BriefCheck = { control: keyof BriefControls; asked: unknown; got: unknown; ok: boolean };
export function checkScript(brief: CreativeBrief, script: { lines: string[] }, wordsPerSecond = 2.2): BriefCheck[] {
  const out: BriefCheck[] = []; const c = brief.controls;
  if (c.opening) { const got = opensAs(script.lines[0] ?? ''); out.push({ control: 'opening', asked: c.opening, got, ok: got === c.opening }); }
  if (c.seconds) { const got = Math.round(script.lines.join(' ').split(/\s+/).filter(Boolean).length / wordsPerSecond); out.push({ control: 'seconds', asked: c.seconds, got, ok: Math.abs(got - c.seconds) <= Math.max(5, c.seconds * 0.25) }); }
  if (c.structure) { const got = countedPoints(script.lines); out.push({ control: 'structure', asked: c.structure, got: got >= 2 ? 'list' : 'not a list', ok: (c.structure === 'list') === (got >= 2) }); }
  if (c.ending) { const got = endingOf(script.lines); out.push({ control: 'ending', asked: c.ending, got, ok: got === c.ending }); }
  return out;
}
/** The tested control did not come out as asked: the reel may still go out, but it is not a result of the test. */
export const testMissed = (brief: CreativeBrief, checks: BriefCheck[]) => Boolean(brief.tests && checks.some((item) => item.control === brief.tests && !item.ok));

/** How much faster than the account's own speed a "fast" reel is; speeds are fixed steps up to 1.2 (workspaces.ts). */
export const FASTER = 0.1;
export const pacedSpeed = (usual: number, pace: unknown, steps: readonly number[]) => (pace === 'fast' ? [...steps].reverse().find((s) => s <= usual + FASTER + 0.001) ?? usual : usual);
const CARD_SHARE = { few: 0.25, half: 0.5, many: 0.75 } as const;
/** The brief's real settings on an automatic reel request; everything else stays the account's default. */
export function applyBrief<T extends { hybrid: { broll: object; stick: object } }>(request: T, brief: CreativeBrief | undefined, mode: ReelMode): T {
  if (!brief || mode !== 'ai') return request;
  const c = brief.controls;
  return { ...request, ...(c.pacing && c.pacing !== 'normal' ? { pace: c.pacing } : {}), ...(c.postCaption ? { captionSize: c.postCaption } : {}), hybrid: { ...request.hybrid,
    broll: { ...request.hybrid.broll, ...(c.pictureShare ? { cardShare: CARD_SHARE[c.pictureShare] } : {}) },
    // "visual first" means a real picture, not the account's stick-figure opening
    stick: { ...request.hybrid.stick, ...(c.openingVisual === 'visual' ? { hook: false } : {}) } } };
}
