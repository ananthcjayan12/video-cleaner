import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Orchestration console (2026-12-04): every AI step of every reel pipeline, its engine and an optional backup engine
 * that takes over once when the main one fails on a limit, quota, sign-in or refusal (never a quality judge).
 */
export type StepKind = 'text' | 'image' | 'video' | 'voice' | 'stt' | 'local';
export type PipelineId = 'camera' | 'hybrid' | 'stick' | 'brand';
export type StepEngine = { provider: string; model: string; effort?: string; resolution?: string };
export type StepSetting = { main?: StepEngine; backup?: StepEngine | null };
export type PipelineStep = {
  id: string; pipeline: PipelineId; label: string; what: string; kind: StepKind;
  /** Providers the owner may pick for this step; empty = shown on the map but fixed in code. */
  providers: string[];
  /** Text steps: the older shared setting this step followed before it had its own. */
  legacy?: 'clean' | 'planning' | 'script';
  /** Steps that run on the same engine as this one (shown, not separately set). */
  also?: string;
  fixed?: string;
};

export const PIPELINES: Array<{ id: PipelineId; label: string; icon: string; about: string }> = [
  { id: 'camera', label: 'Camera reel', icon: '🎥', about: 'The doctor films; the app cleans, adds pictures, cartoons and a cover.' },
  { id: 'hybrid', label: 'My face + voice', icon: '🗣', about: 'An idea or link becomes a script, a cloned voice, a talking head and pictures.' },
  { id: 'stick', label: 'Stick reel', icon: '🎬', about: 'Stick-figure reels from the stick studio.' },
  { id: 'brand', label: 'Clinic setup', icon: '🏷', about: 'One-time pictures and animations for a new clinic.' },
];

const TEXT = ['claude-cli', 'codex-cli', 'agy-cli', 'anthropic', 'openai', 'gemini'];
const IMAGE = ['codex-imagegen', 'chatgpt-claude', 'chatgpt-codex'];
export const FLOW_MODELS = ['Omni 1.2 Flash', 'Omni 1.1 Flash', 'Veo 3.1 Lite', 'Veo 3.1 Fast', 'Veo 3.1'];

export const STEPS: PipelineStep[] = [
  { id: 'stt', pipeline: 'camera', label: 'Speech to text', what: 'Writes down every spoken word with its time.', kind: 'stt', providers: ['gemini', 'elevenlabs'], also: 'every reel type' },
  { id: 'voice-clean', pipeline: 'camera', label: 'Voice cleaning', what: 'Removes room noise from the voice.', kind: 'local', providers: [], fixed: 'DeepFilterNet on this computer (free). ElevenLabs isolation was rejected.' },
  { id: 'clean', pipeline: 'camera', label: 'Cut the takes', what: 'Picks the best takes and cuts mistakes and pauses.', kind: 'text', providers: TEXT, legacy: 'clean' },
  { id: 'broll-plan', pipeline: 'camera', label: 'B-roll plan', what: 'Decides which pictures go where and writes their prompts; also plans sound effects.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'broll-pictures', pipeline: 'camera', label: 'B-roll pictures', what: 'Makes the B-roll pictures (Gemini can also be picked per reel in the phone app).', kind: 'image', providers: IMAGE },
  { id: 'cutaway-plan', pipeline: 'camera', label: 'Cartoon cut-away writer', what: 'Writes the cartoon scenes and rewrites a scene on "New picture".', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'cutaway-pictures', pipeline: 'camera', label: 'Cartoon pictures', what: 'Draws each cartoon scene and checks it against the show rules.', kind: 'image', providers: IMAGE },
  { id: 'cutaway-animate', pipeline: 'camera', label: 'Cartoon animation', what: 'Claude drives Google Flow in Chrome to animate each cartoon picture.', kind: 'video', providers: ['flow'] },
  { id: 'stick-scenes', pipeline: 'camera', label: 'Stick scenes', what: 'Plans the stick-figure scenes inside a camera or hybrid reel.', kind: 'text', providers: TEXT, legacy: 'planning', also: 'hybrid reels' },
  { id: 'reel-feedback', pipeline: 'camera', label: 'Feedback fixer', what: 'Turns your comment on a finished reel into the smallest set of remakes.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'reel-guide', pipeline: 'camera', label: 'PDF guide', what: 'Writes the PDF the reel promises (complete steps, the prompt, examples), checking the app menus on the web.', kind: 'text', providers: TEXT, legacy: 'planning', also: 'hybrid reels' },
  { id: 'reel-motion', pipeline: 'camera', label: 'Motion graphics', what: 'Plans the text and number animations over the video.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'cover-text', pipeline: 'camera', label: 'Cover headline', what: 'Writes the cover headline.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'cover-face', pipeline: 'camera', label: 'Cover face pick', what: 'Looks at frames and picks the best closed-mouth smile.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'cover-picture', pipeline: 'camera', label: 'Cover picture', what: 'Designs the cover and the doctor portrait.', kind: 'image', providers: IMAGE },
  { id: 'package', pipeline: 'camera', label: 'Caption + hashtags', what: 'Writes the caption, hashtags and thumbnail choice.', kind: 'text', providers: TEXT, legacy: 'planning', also: 'every reel type' },
  { id: 'script', pipeline: 'hybrid', label: 'Script', what: 'Turns the idea or link into a spoken script.', kind: 'text', providers: TEXT, legacy: 'script', also: 'stick reels' },
  { id: 'tts', pipeline: 'hybrid', label: 'Voice', what: 'Reads the script aloud, then changes it into the cloned voice.', kind: 'voice', providers: [], fixed: 'Gemini TTS (model in the stick studio Settings), then the ElevenLabs Voice Changer with the cloned voice.' },
  { id: 'talking-head', pipeline: 'hybrid', label: 'Talking head', what: 'Animates the face to the voice.', kind: 'video', providers: [], fixed: 'InfiniteTalk on a GPU computer (looks: studio v3, v4, podcast-b).' },
  { id: 'hybrid-plan', pipeline: 'hybrid', label: 'Director', what: 'Decides face, stick, picture and card for each line.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'hybrid-pictures', pipeline: 'hybrid', label: 'Pictures', what: 'Makes the hybrid reel pictures and cards.', kind: 'image', providers: IMAGE },
  { id: 'stick-plan', pipeline: 'stick', label: 'Stick planner', what: 'Plans each stick scene (and duo reels).', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'stick-pictures', pipeline: 'stick', label: 'Stick pictures', what: 'Draws the stick-figure scenes.', kind: 'image', providers: IMAGE },
  { id: 'stick-thumb', pipeline: 'stick', label: 'Thumbnail writer', what: 'Writes and checks the thumbnail headline.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'stick-caption', pipeline: 'stick', label: 'Stick caption', what: 'Writes the stick reel caption.', kind: 'text', providers: TEXT, legacy: 'planning' },
  { id: 'brand-animate', pipeline: 'brand', label: 'End-screen animation', what: 'Animates the clinic caricature end screens in Google Flow.', kind: 'video', providers: ['flow'] },
  { id: 'brand-pictures', pipeline: 'brand', label: 'Brand pictures', what: 'Caricature, signboard and other clinic pictures.', kind: 'image', providers: IMAGE },
];
export const stepById = (id: string) => STEPS.find((step) => step.id === id);

const CLAUDE_OPUS_MEDIUM: StepEngine = { provider: 'claude-cli', model: 'claude-opus-5-5', effort: 'medium' };
/** Today's engines for steps that were fixed in code before the console, and writing steps with a default of their own. */
export const STEP_DEFAULTS: Record<string, StepSetting> = {
  'broll-pictures': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'cutaway-pictures': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'cover-picture': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'hybrid-pictures': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'stick-pictures': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'brand-pictures': { main: { provider: 'codex-imagegen', model: '' }, backup: { provider: 'chatgpt-claude', model: 'claude-sonnet-5-5', effort: 'medium' } },
  'cutaway-animate': { main: { provider: 'flow', model: 'Omni 1.2 Flash', resolution: '360p', effort: 'medium' }, backup: null },
  'brand-animate': { main: { provider: 'flow', model: 'Omni 1.2 Flash', resolution: '720p', effort: 'medium' }, backup: null },
  // Writing steps with their own default (owner, 2026-12-12): the planners stay on Opus 5.5, the PDF guide (long, many
  // tokens) runs on Sonnet 5.5. Other writing steps follow the shared planning setting. Each can be changed in the console.
  'broll-plan': { main: CLAUDE_OPUS_MEDIUM, backup: null },
  'reel-motion': { main: CLAUDE_OPUS_MEDIUM, backup: null },
  'stick-plan': { main: CLAUDE_OPUS_MEDIUM, backup: null },
  'reel-guide': { main: { provider: 'claude-cli', model: 'claude-sonnet-5-5', effort: 'medium' }, backup: null },
};

/** Errors that mean "this engine cannot run right now", so the backup may take over. Wrong answers never match. */
export function isLimitError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  return /usage limit|rate.?limit|quota|exhausted|too many requests|\b429\b|\b529\b|overloaded|credit|billing|insufficient|limit (?:reached|hit)|hit your limit|not (?:signed|logged) in|sign in|log ?in again|unauthori[sz]ed|\b401\b|\b403\b|authenticat|expired|refus|policy|not found|ENOENT|timed out|unavailable|\b50[234]\b/i.test(text);
}

/* ---------- health: what each step did last ---------- */
export type StepHealth = { lastOk?: number; lastError?: string; lastErrorAt?: number; backupAt?: number; backupEngine?: string };
const healthFile = () => path.join(process.env.VIDEO_CLEANER_CONFIG_DIR || path.join(os.homedir(), '.video-cleaner'), 'step-health.json');
let health: Record<string, StepHealth> | null = null;
let writing: Promise<void> = Promise.resolve();
export async function loadStepHealth() {
  if (!health) health = await fs.readFile(healthFile(), 'utf8').then((text) => JSON.parse(text) as Record<string, StepHealth>, () => ({}));
  return health;
}
export async function reportStep(stepId: string | undefined, outcome: { ok: true; backup?: string } | { ok: false; error: unknown }) {
  if (!stepId) return;
  const all = await loadStepHealth(); const entry = all[stepId] ?? (all[stepId] = {});
  const now = Date.now();
  if (outcome.ok) { entry.lastOk = now; if (outcome.backup) Object.assign(entry, { backupAt: now, backupEngine: outcome.backup }); }
  else Object.assign(entry, { lastError: (outcome.error instanceof Error ? outcome.error.message : String(outcome.error)).replace(/\s+/g, ' ').slice(0, 300), lastErrorAt: now });
  writing = writing.then(async () => {
    await fs.mkdir(path.dirname(healthFile()), { recursive: true }).catch(() => undefined);
    await fs.writeFile(`${healthFile()}.tmp`, JSON.stringify(all, null, 1)); await fs.rename(`${healthFile()}.tmp`, healthFile());
  }).catch(() => undefined);
  await writing;
}
/** green: fine; amber: the backup ran or the last run failed within 3 days; grey: never run. */
export function healthState(entry: StepHealth | undefined, now = Date.now()): 'good' | 'warn' | 'idle' {
  if (!entry) return 'idle';
  const recent = (at?: number) => Boolean(at && now - at < 3 * 86400_000);
  if ((recent(entry.lastErrorAt) && (entry.lastErrorAt ?? 0) > (entry.lastOk ?? 0)) || recent(entry.backupAt)) return 'warn';
  return entry.lastOk ? 'good' : 'idle';
}

/* ---------- model facts for the picker ---------- */
export type ModelFacts = { variant: string; makes: string; vision?: boolean; intelligence: number; speed: number; cost: number; context?: string; note?: string };
/** Hand-kept ratings (1-5; cost 1 = cheapest). Live lists add models we have not rated: they show as "not rated yet". */
const FACTS: Array<[RegExp, ModelFacts]> = [
  [/fable/i, { variant: 'Fable', makes: 'text', vision: true, intelligence: 5, speed: 2, cost: 5, context: '1M', note: 'Strongest Claude; slow and dear.' }],
  [/opus.*\[1m\]|opus-5.*1m/i, { variant: 'Opus 1M', makes: 'text', vision: true, intelligence: 5, speed: 2, cost: 4, context: '1M' }],
  [/opus/i, { variant: 'Opus', makes: 'text', vision: true, intelligence: 5, speed: 3, cost: 4, context: '200K–1M' }],
  [/sonnet.*\[1m\]/i, { variant: 'Sonnet 1M', makes: 'text', vision: true, intelligence: 4, speed: 4, cost: 3, context: '1M' }],
  [/sonnet/i, { variant: 'Sonnet', makes: 'text', vision: true, intelligence: 4, speed: 4, cost: 3, context: '200K–1M' }],
  [/haiku/i, { variant: 'Haiku', makes: 'text', vision: true, intelligence: 3, speed: 5, cost: 1, context: '200K' }],
  [/^best$/i, { variant: 'Auto', makes: 'text', vision: true, intelligence: 5, speed: 2, cost: 5, note: 'Fable when available, else Opus.' }],
  [/gpt-[\d.]+-astra/i, { variant: 'Astra', makes: 'text', vision: true, intelligence: 5, speed: 3, cost: 4, note: 'OpenAI\'s most capable family.' }],
  [/gpt-[\d.]+-sol/i, { variant: 'Sol', makes: 'text', vision: true, intelligence: 4, speed: 4, cost: 3, note: 'Fast everyday family.' }],
  [/gpt-[\d.]+-terra/i, { variant: 'Terra', makes: 'text', vision: true, intelligence: 4, speed: 4, cost: 2, note: 'Efficient; strong at seeing pictures and using a computer.' }],
  [/gpt-[\d.]+-luna/i, { variant: 'Luna', makes: 'text', vision: true, intelligence: 3, speed: 5, cost: 1, note: 'Fast and cheap, for easier jobs.' }],
  [/codex.*mini|gpt-[\d.]+-mini/i, { variant: 'Mini', makes: 'text', vision: true, intelligence: 3, speed: 5, cost: 1 }],
  [/codex/i, { variant: 'Codex', makes: 'text', vision: true, intelligence: 4, speed: 3, cost: 2, note: 'Tuned for code.' }],
  [/gpt-image/i, { variant: 'Image', makes: 'picture', intelligence: 4, speed: 3, cost: 3 }],
  [/gpt-[\d.]+-pro/i, { variant: 'Pro', makes: 'text', vision: true, intelligence: 5, speed: 1, cost: 5 }],
  [/gpt-[\d.]+-nano/i, { variant: 'Nano', makes: 'text', intelligence: 2, speed: 5, cost: 1 }],
  [/^gpt-[\d.]+$/i, { variant: 'GPT', makes: 'text', vision: true, intelligence: 5, speed: 3, cost: 3 }],
  [/gemini.*omni/i, { variant: 'Omni Flash', makes: 'text + video', vision: true, intelligence: 4, speed: 5, cost: 1 }],
  [/gemini.*tts/i, { variant: 'TTS', makes: 'voice', intelligence: 3, speed: 4, cost: 2 }],
  [/gemini.*(image|banana)/i, { variant: 'Image', makes: 'picture', intelligence: 4, speed: 4, cost: 2 }],
  [/gemini.*flash-lite/i, { variant: 'Flash-Lite', makes: 'text', vision: true, intelligence: 2, speed: 5, cost: 1, context: '1M' }],
  [/gemini.*flash/i, { variant: 'Flash', makes: 'text', vision: true, intelligence: 4, speed: 5, cost: 1, context: '1M' }],
  [/gemini.*pro/i, { variant: 'Pro', makes: 'text', vision: true, intelligence: 5, speed: 3, cost: 3, context: '1M' }],
  [/omni [\d.]+ flash/i, { variant: 'Omni Flash', makes: 'video', intelligence: 4, speed: 5, cost: 1, note: 'Cheapest Flow model; 1 credit/s at 360p, 2 at 720p.' }],
  [/veo [\d.]+ lite/i, { variant: 'Veo Lite', makes: 'video', intelligence: 3, speed: 5, cost: 1 }],
  [/veo [\d.]+ fast/i, { variant: 'Veo Fast', makes: 'video', intelligence: 4, speed: 4, cost: 2 }],
  [/^veo [\d.]+$/i, { variant: 'Veo Quality', makes: 'video', intelligence: 5, speed: 2, cost: 5, note: 'Best motion; many credits.' }],
];
export function modelFacts(id: string): ModelFacts | null { return FACTS.find(([re]) => re.test(id))?.[1] ?? null; }

export const PROVIDER_INFO: Record<string, { label: string; how: 'CLI' | 'API' | 'Browser' | 'Local'; about: string }> = {
  'claude-cli': { label: 'Claude CLI', how: 'CLI', about: 'Your Claude plan, on this computer.' },
  'codex-cli': { label: 'Codex CLI', how: 'CLI', about: 'Your ChatGPT plan, on this computer.' },
  'agy-cli': { label: 'Antigravity CLI', how: 'CLI', about: 'Google Antigravity, on this computer.' },
  anthropic: { label: 'Claude API', how: 'API', about: 'Pay per use with the Claude key.' },
  openai: { label: 'OpenAI API', how: 'API', about: 'Pay per use with the OpenAI key.' },
  gemini: { label: 'Gemini API', how: 'API', about: 'Pay per use with the Gemini key.' },
  elevenlabs: { label: 'ElevenLabs Scribe', how: 'API', about: 'ElevenLabs speech to text.' },
  'codex-imagegen': { label: 'Codex image gen', how: 'CLI', about: 'Codex $imagegen on your ChatGPT plan; no browser.' },
  'chatgpt-claude': { label: 'ChatGPT in Chrome (Claude drives)', how: 'Browser', about: 'Claude opens chatgpt.com in Chrome and makes the pictures.' },
  'chatgpt-codex': { label: 'ChatGPT in Chrome (Codex drives)', how: 'Browser', about: 'Codex opens chatgpt.com in Chrome and makes the pictures.' },
  flow: { label: 'Google Flow (Claude drives)', how: 'Browser', about: 'Claude opens Flow in Chrome; credits from the clinic\'s Google account.' },
};

/* ---------- "Claude is out": run every Claude step on Codex until switched back ---------- */
/**
 * When the Claude plan's limit runs out, the owner flips one switch and every step that would use Claude on this
 * computer (Claude CLI writing, Claude driving ChatGPT in Chrome) runs on Codex instead. It is an overlay on the saved
 * per-step choices, never a rewrite of them, so switching it off brings back exactly what was set before.
 * Customer accounts (Claude API) and Google Flow (only Claude can drive it) are not touched.
 */
export type ClaudeOff = { on: boolean; model: string; since?: number };
export const CODEX_STAND_IN_MODEL = 'gpt-6.2-sol';
const CLAUDE_TO_CODEX: Record<string, string> = { 'claude-cli': 'codex-cli', 'chatgpt-claude': 'chatgpt-codex' };
/** Providers that spend the Claude plan on this computer. */
export const CLAUDE_PLAN_PROVIDERS = new Set(['claude-cli', 'chatgpt-claude', 'flow']);
/** Codex has no "max" effort. */
const codexEffort = (effort?: string) => (effort === 'max' ? 'xhigh' : effort);

/** One engine with Claude swapped for Codex; unchanged when it is not a Claude engine or the step cannot take Codex. */
export function swapClaude(engine: StepEngine, off: ClaudeOff, providers: string[]): StepEngine {
  const to = CLAUDE_TO_CODEX[engine.provider];
  if (!off.on || !to || !providers.includes(to)) return engine;
  return { provider: to, model: off.model || CODEX_STAND_IN_MODEL, ...(engine.effort ? { effort: codexEffort(engine.effort) } : {}) };
}
/** A step's main + backup with the switch applied. A backup that ends up on the same engine as the main is dropped. */
export function claudeFreeSetting(setting: StepSetting, off: ClaudeOff, providers: string[]): StepSetting & { swapped: boolean } {
  if (!off.on) return { ...setting, swapped: false };
  const main = setting.main ? swapClaude(setting.main, off, providers) : setting.main;
  let backup = setting.backup ? swapClaude(setting.backup, off, providers) : setting.backup;
  if (backup && main && backup.provider === main.provider) backup = null;
  return { main, backup, swapped: main !== setting.main || backup !== setting.backup };
}
/* ---------- "Claude via API": every Claude CLI text step runs on the Claude API ---------- */
export type ClaudeApi = { on: boolean; since?: number };
const CLI_TO_API_MODEL: Record<string, string> = { '': 'claude-opus-5-5', opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' };
/** One engine moved from the Claude CLI to the Claude API (same model, same effort) when the switch is on. */
export function claudeCliToApi(engine: StepEngine, on: boolean, providers: string[]): StepEngine {
  if (!on || engine.provider !== 'claude-cli' || !providers.includes('anthropic')) return engine;
  const model = engine.model?.trim() ?? '';
  return { ...engine, provider: 'anthropic', model: CLI_TO_API_MODEL[model.toLowerCase()] ?? model };
}
/** A step's main + backup with the API switch applied; a backup that lands on the main's engine is dropped. */
export function claudeApiSetting(setting: StepSetting, on: boolean, providers: string[]): StepSetting & { swapped: boolean } {
  if (!on) return { ...setting, swapped: false };
  const main = setting.main ? claudeCliToApi(setting.main, on, providers) : setting.main;
  let backup = setting.backup ? claudeCliToApi(setting.backup, on, providers) : setting.backup;
  if (backup && main && backup.provider === main.provider && backup.model === main.model) backup = null;
  return { main, backup, swapped: main !== setting.main || backup !== setting.backup };
}

/** Whether a step still needs Claude with the switch on (Flow, or a Claude step that offers no Codex engine). */
export function stillNeedsClaude(main: StepEngine | null | undefined, providers: string[]) {
  return Boolean(main && CLAUDE_PLAN_PROVIDERS.has(main.provider) && !(CLAUDE_TO_CODEX[main.provider] && providers.includes(CLAUDE_TO_CODEX[main.provider])));
}
