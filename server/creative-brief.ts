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
};
export type CreativeBrief = { version: 1; experimentId?: string; variantId?: string; /** The ONE control this reel tests. */ tests?: keyof BriefControls; controls: BriefControls; metric?: string };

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
  seconds: 'the length', shotList: 'the shot list', brollCues: 'the picture cues', pictureShare: 'how the pictures show', delivery: 'the delivery', captionStyle: 'the caption style', pacing: 'the pace', closing: 'the ending' };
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
    pictureShare: pick(c.pictureShare, ['few', 'half', 'many']), delivery: oneLine(c.delivery, 200), captionStyle: oneLine(c.captionStyle, 60), pacing: pick(c.pacing, ['slow', 'normal', 'fast']), closing: oneLine(c.closing, 240) };
  const controls = Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined)) as BriefControls;
  const tests = pick(raw.tests, CONTROLS);
  if (tests && controls[tests] === undefined) throw new Error(`The brief tests ${CONTROL_LABEL[tests]} but does not say what it should be.`);
  return { version: 1, ...(key(raw.experimentId) ? { experimentId: key(raw.experimentId) } : {}), ...(key(raw.variantId) ? { variantId: key(raw.variantId) } : {}), ...(tests ? { tests } : {}), controls, ...(oneLine(raw.metric, 80) ? { metric: oneLine(raw.metric, 80) } : {}) };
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
    case 'captionStyle': return { support: 'unsupported', how: 'Captions follow the account’s look' };
    case 'pacing': return { support: 'unsupported', how: 'Speed is set for the account, not for one reel' };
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
  if (opening && hook && opensAs(hook) !== opening) conflicts.push(`the first line is a ${opensAs(hook)}, but the brief asks for a ${opening}`);
  const tested = brief.tests && controls.find((item) => item.control === brief.tests);
  const hold = conflicts.length ? conflicts[0]
    : tested && (tested.support === 'unsupported' || tested.support === 'direction') ? `the test of ${CONTROL_LABEL[tested.control]} ${tested.support === 'direction' ? 'cannot be checked in the finished reel' : `is not possible: ${tested.how.replace(/^./, (x) => x.toLowerCase())}`}`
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

/** Instructions for the script writer. */
export function briefConcept(brief: CreativeBrief): string {
  const c = brief.controls;
  return [c.opening && `LINE 1 MUST BE ${c.opening === 'question' ? 'A QUESTION the viewer would ask' : 'A DIRECT STATEMENT, not a question'}. ${brief.tests === 'opening' ? 'This is what the reel tests: keep it in every rewrite.' : ''}`.trim(),
    c.delivery && `Delivery: ${c.delivery}`, c.brollCues && `Pictures planned: ${c.brollCues.join('; ')}`, c.closing && `Ending: ${c.closing}`].filter(Boolean).join('\n');
}

/** The written script against the brief: what was asked, what came out. A miss marks the reel as not testing anything. */
export type BriefCheck = { control: keyof BriefControls; asked: unknown; got: unknown; ok: boolean };
export function checkScript(brief: CreativeBrief, script: { lines: string[] }, wordsPerSecond = 2.2): BriefCheck[] {
  const out: BriefCheck[] = []; const c = brief.controls;
  if (c.opening) { const got = opensAs(script.lines[0] ?? ''); out.push({ control: 'opening', asked: c.opening, got, ok: got === c.opening }); }
  if (c.seconds) { const got = Math.round(script.lines.join(' ').split(/\s+/).filter(Boolean).length / wordsPerSecond); out.push({ control: 'seconds', asked: c.seconds, got, ok: Math.abs(got - c.seconds) <= Math.max(5, c.seconds * 0.25) }); }
  return out;
}
/** The tested control did not come out as asked: the reel may still go out, but it is not a result of the test. */
export const testMissed = (brief: CreativeBrief, checks: BriefCheck[]) => Boolean(brief.tests && checks.some((item) => item.control === brief.tests && !item.ok));

const CARD_SHARE = { few: 0.25, half: 0.5, many: 0.75 } as const;
/** The brief's real settings on an automatic reel request; everything else stays the account's default. */
export function applyBrief<T extends { hybrid: { broll: object; stick: object } }>(request: T, brief: CreativeBrief | undefined, mode: ReelMode): T {
  if (!brief || mode !== 'ai') return request;
  const c = brief.controls;
  return { ...request, hybrid: { ...request.hybrid,
    broll: { ...request.hybrid.broll, ...(c.pictureShare ? { cardShare: CARD_SHARE[c.pictureShare] } : {}) },
    // "visual first" means a real picture, not the account's stick-figure opening
    stick: { ...request.hybrid.stick, ...(c.openingVisual === 'visual' ? { hook: false } : {}) } } };
}
