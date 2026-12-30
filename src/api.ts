import type { StickDraft, StickRender, StickTheme } from '../server/stick-reel';
import type { MentorCard } from '../server/mentor-card';
import type { MentorCheck } from '../server/mentor-check';
import type { WeekItem } from '../server/mentor-week';
import type { NarrationJob, StickScript, StickStudioSettings } from '../server/stick-narration';
import type { ReelSource, SourceJob } from '../server/stick-source';
import type { ContentPlan, PlanItem, VideoType } from '../server/content-plan';
import type { ListedReel, ReelGroup, ReelPage } from '../server/reel-list';
import type { PlanGroup, PlanTopicsPage } from '../server/plan-topics';
import type { ClipTimeline } from '../server/reel-clips';
export type { ReelSource };
export type { ContentPlan, PlanItem, VideoType } from '../server/content-plan';
export type StickPlanState = { state: 'running' | 'failed'; error?: string } | null;
export type StickPicturesState = { state: 'running' | 'failed' | 'ready'; stage?: string; error?: string } | null;
export type StudioInfo = { cinemaCastReady?: boolean; settings: StickStudioSettings; faceVoiceAccounts?: Array<{ id: string; name: string; clonedVoice?: boolean }>; elevenLabsReady?: boolean; niches?: Array<{ id: Niche; label: string }>; businessStyle?: string; voices: Array<{ id: string; label: string }>; themes: StickTheme[]; facePacks: string[]; scriptEngine: { provider: string; model: string; effort: string }; geminiReady: boolean };
export type ScriptJob = { id: string; state: 'running' | 'ready' | 'failed'; script?: StickScript; error?: string };
export type Word = { id: string; text: string; start: number; end: number };
export type EditorMediaEntry = {
  id: string; name: string; kind: 'video' | 'audio' | 'image'; duration: number;
  size: number; width?: number; height?: number; hasAudio?: boolean;
};
export async function uploadEditorMedia(id: string, file: File): Promise<EditorMediaEntry> {
  const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('image/') ? 'image' : '';
  if (!kind) throw new Error('Select a supported video, audio or picture');
  const endpoint = `/api/projects/${encodeURIComponent(id)}/editor/media?kind=${kind}&name=${encodeURIComponent(file.name)}`;
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Media upload failed (${response.status})`);
  return body.media as EditorMediaEntry;
}
export type KeepRange = { startWordId: string; endWordId: string; reason?: string };
export type Edl = { keepRanges: KeepRange[]; notes?: string[]; keptSeconds?: number; sourceSeconds?: number; intensity?: CleanIntensity; targetDurationSec?: number };
export type CleanIntensity = 'light' | 'balanced' | 'aggressive';
export type ImageProvider = 'openai' | 'gemini' | 'grok-cli' | 'codex-cli' | 'chatgpt-browser';
export type TextProvider = 'codex-cli' | 'claude-cli' | 'agy-cli' | 'gemini' | 'openai' | 'anthropic';
export type ModelOption = { id: string; label: string };
export type VideoProvider = 'grok-cli' | 'google-flow' | 'magnific';
export type StillEffect = 'hold' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
export type BrollWorkflowMode = 'cleaned-video' | 'raw-video' | 'assets-only';
export type BrollAssetAspectRatio = 'auto' | '9:16' | '16:9';
export type BrollBeatType = 'hook' | 'problem' | 'cause' | 'anatomy' | 'progression' | 'solution' | 'prevention' | 'cta' | 'supporting';
export type BrollVisualMode = 'hyperreal-clinical' | 'educational-3d' | 'anatomy-cutaway' | 'procedure-closeup' | 'symbolic-medical' | 'clinic-support';
export type BrollAnimationPlan = { motionType: string; cameraMove: string; subjectMotion: string; revealSequence: string[]; highlightTargets: string[]; avoidMotion: string[] };
export type BrollCountMode = 'auto' | 'exact' | 'per-minute' | 'interval';
export type BrollDisplayTemplate = 'full-frame' | 'top-card' | 'split-top' | 'picture-in-picture' | 'top-card-presenter' | 'presenter-overlay' | 'stacked-cards-cutout' | 'stacked-talking-top' | 'stacked-broll-top';

export type ProjectState = {
  proxyReady: boolean;
  transcriptReady: boolean;
  cleaned: boolean;
  brollPlanned: boolean;
  brollScenes: number;
  brollImages: number;
  brollVideos: number;
  missingImages: number;
  missingVideos: number;
};

export type Project = {
  id: string;
  workspaceId?: string;
  postedAt?: string;
  reel?: ReelStatus | null;
  name: string;
  sourceName: string;
  clipCount?: number;
  clips?: Array<{ id: string; sourceName: string; duration: number; timelineStart: number; timelineEnd: number }>;
  createdAt: string;
  updatedAt: string;
  sourceAvailable: boolean;
  proxyUrl?: string;
  state: ProjectState;
  media: { duration: number; size: number; width?: number; height?: number; frameRate?: number; bitRate?: number; videoCodec?: string; audioCodec?: string; hdr: boolean };
};

export type SystemStatus = {
  /** Online sound effects (Openverse foley) in reels; on unless switched off. */
  onlineSounds?: boolean;
  musicDirector?: boolean;
  codex: { installed: boolean; authenticated: boolean; path: string | null };
  claude: { installed: boolean; authenticated: boolean; path: string | null };
  grok: { installed: boolean; path: string | null; model: string; videoModel?: string };
  agy: { installed: boolean; path: string | null };
  textModels: { clean: { provider: TextProvider; model: string; effort?: string }; planning: { provider: TextProvider; model: string; effort?: string }; pictures?: { provider: 'claude' | 'codex'; model: string; effort?: string }; script?: { provider: TextProvider; model: string; effort?: string }; codexModel: string };
  gflow: { installed: boolean; authenticated: boolean; path: string | null; model: string; profile: string };
  ffmpeg: { installed: boolean; path: string | null; capabilities?: { videoToolboxDecode: boolean; h264VideoToolbox: boolean; hevcVideoToolbox: boolean } };
  ffprobe: { installed: boolean; path: string | null };
  elevenLabs: { configured: boolean };
  googleMaps?: { configured: boolean };
  postpilot?: { configured: boolean; url: string | null; keySaved: boolean };
  apiEngines?: { anthropic: { configured: boolean; model: string; effort: string }; gemini: { configured: boolean; imageModel: string }; allowedProfiles: EngineProfile[] };
  transcription?: { provider: 'gemini' | 'elevenlabs'; model: string; configured: boolean };
  imageProvider: ImageProvider;
  imageProviders: {
    openai: { configured: boolean; model: string };
    gemini: { configured: boolean; model: string };
    grokCli: { configured: boolean; model: string; experimental: boolean };
    codexCli: { configured: boolean; model: string; experimental: boolean };
  };
  videoProviders: { grokCli: { configured: boolean; model: string; experimental: boolean }; googleFlow: { configured: boolean; model: string; profile: string; experimental: boolean }; magnific: { configured: boolean; model: string; endpoint: string; experimental: boolean } };
  brollVideo?: { configured: boolean; provider: string; model: string; experimental: boolean };
  motionGraphics?: { browserPath: string | null; renderer: string };
  matting?: { configured: boolean; pythonInstalled: boolean; dependenciesInstalled: boolean; pythonPath: string | null; detail: string };
  projectsDir: string;
  overrides?: { postpilotUrl?: string; codexImageModel?: string; codexImageEffort?: string; apiTextModel?: string; apiEffort?: string; cleanEffort?: string; planningEffort?: string; picturesProvider?: string; picturesModel?: string; picturesEffort?: string; sttProvider?: string; geminiSttModel?: string;
    cleanProvider?: string; cleanModel?: string; planningProvider?: string; planningModel?: string; codexModel?: string; agyBin?: string; claudeBin?: string;
    codexBin: string; grokBin: string; gflowBin: string; ffmpegBin: string; ffprobeBin: string; projectsDir: string;
    imageProvider: string; openAiImageModel: string; geminiImageModel: string; grokModel: string; grokVideoModel?: string; gflowProfile?: string; gflowVideoModel?: string; magnificVideoModel?: string; magnificVideoEndpoint?: string;
  };
};

export type PresenterMatteStatus = { ready: boolean; stale: boolean; generatedAt?: string; analysisSource?: 'proxy' | 'generated-proxy' };
export type ProjectExportOptions = {
  talkingHeadVideo: boolean;
  proxyPreview: boolean;
  analysisAudio: boolean;
  subtitles: boolean;
  transcriptText: boolean;
  wordTimestamps: boolean;
  editTimeline: boolean;
  brollImages: boolean;
  brollVideos: boolean;
  brollTiming: boolean;
};
export type ProjectZipExportResult = { downloadUrl?: string; destination: string; archiveBytes: number; clips: number; words: number; brollImages: number; brollVideos: number; files: number };
export type ThumbnailState = {
  version: 1;
  hook?: string;
  references: Array<{ id: string; name: string; bytes: number }>;
  referencesUpdatedAt?: string;
  generatedAt?: string;
  provider?: 'gemini' | 'codex-cli';
  model?: string;
  prompt?: string;
  hasImage: boolean;
};
export type ExportStatus = { state: 'idle' | 'running' | 'completed' | 'failed' | 'stopped'; progress: number; outTime: string; speed: string; frame: number; outputPath?: string; downloadUrl?: string; encoder?: string; error?: string; checkpointCompleted?: number; checkpointTotal?: number; resumable?: boolean; resumed?: boolean };
export type BrollPlanSettings = {
  workflowMode: BrollWorkflowMode; provider: ImageProvider; imageModel?: string; planningProvider?: TextProvider; planningModel?: string; videoPromptProvider?: TextProvider; videoPromptModel?: string; videoProvider: VideoProvider; countMode: BrollCountMode; targetCount: number; imagesPerMinute: number; intervalSeconds: number;
  minSceneDuration: number; maxSceneDuration: number; aspectRatio: 'auto' | '9:16' | '16:9'; displayTemplate?: BrollDisplayTemplate; returnVideoWithAudio: boolean;
};
export type BrollVideoAttempt = { id: string; source: 'google-flow' | 'grok-cli' | 'magnific' | 'manual' | 'flow-catalog' | 'still-effect'; status: 'submitted' | 'completed' | 'failed'; startedAt: string; completedAt?: string; model?: string; prompt?: string; localFile?: string; flowProjectId?: string; flowMediaId?: string; flowWorkflowId?: string; error?: string; errorLogFile?: string; sourceImageRevision?: number };
export type GoogleFlowProjectState = { projectId: string; title: string; profile: string; url: string; createdAt: string; lastSyncedAt?: string };
export type GoogleFlowCatalogVideo = { mediaId: string; projectId: string; prompt: string; aspect?: string; model?: string; duration?: number; createdAt?: string; localPath?: string };
export type BrollScene = {
  id: string; title: string; startWordId: string; endWordId: string; sourceStart: number; sourceEnd: number; narration: string; visualIntent: string; shotType: string;
  imagePrompt: string; videoPrompt?: string; enabled: boolean; beatType?: BrollBeatType; keyPoint?: string; whyThisVisualMatters?: string; viewerTakeaway?: string; visualMode?: BrollVisualMode; animationPlan?: BrollAnimationPlan; imageFile?: string; generatedAt?: string; provider?: ImageProvider | 'manual'; model?: string; imageRevision?: number; imageStatus?: 'none' | 'generating' | 'ready' | 'failed';
  videoFile?: string; videoDuration?: number; videoGeneratedAt?: string; videoModel?: string; videoProvider?: VideoProvider | 'still-effect'; videoTreatment?: 'ai' | 'still'; stillEffect?: StillEffect; displayTemplate?: BrollDisplayTemplate; assetAspectRatio?: BrollAssetAspectRatio;
  generatedAspectRatio?: Exclude<BrollAssetAspectRatio, 'auto'>; orientationChanged?: boolean; videoAttempts?: BrollVideoAttempt[]; activeVideoAttemptId?: string; videoSourceImageRevision?: number; videoStatus?: 'none' | 'stale' | 'generating' | 'ready';
};
export type BrollPlan = { version: 2; orientation: 'portrait' | 'landscape'; stylePreset: string; settings: BrollPlanSettings; scenes: BrollScene[]; notes: string[]; googleFlow?: GoogleFlowProjectState };
/** "Tell us what to change": what the AI will remake for a comment on a finished reel (server/reel-feedback.ts). */
export type FeedbackPlan = { comment: string; summary: string; scenes: Array<{ sceneId: string; action: SceneAction | 'photo'; note: string }>; from?: string; fromNote?: string; cannot?: string };
export type ProjectSnapshot = {
  project: Project;
  transcript: { text?: string; words: Word[] } | null;
  edl: Edl | null;
  broll: BrollPlan | null;
  proxyUrl: string | null;
};

export type MotionGraphicType = 'lower-third' | 'stat-callout' | 'kinetic-title' | 'animated-chart' | 'process-steps' | 'comparison' | 'checklist' | 'quote-card' | 'timeline' | 'icon-diagram';
export type MotionPlacement = 'top' | 'center' | 'bottom' | 'full';
export type MotionItem = { label: string; value: string };
export type MotionSettings = {
  planningProvider: TextProvider; planningModel: string; codeProvider?: TextProvider; codeModel?: string;
  countMode: 'auto' | 'exact' | 'per-minute'; targetCount: number; perMinute: number; minDuration: number; maxDuration: number;
  accentColor: string; secondaryColor: string; styleNotes: string; defaultTemplateId?: string;
  emotionSounds: boolean; emotionDensity: EmotionDensity;
};
export type EmotionId = 'shock' | 'suspense' | 'sadness' | 'joy' | 'insight' | 'warning' | 'emphasis' | 'transition' | 'humor' | 'relief';
export type SoundIntensity = 'soft' | 'medium' | 'strong';
export type EmotionDensity = 'subtle' | 'balanced' | 'expressive';
export type Emotion = { id: EmotionId; label: string; color: string; cue: string; mixDb: number; sounds: string[] };
/** How a cue sits on the timeline: the clip is trimmed so the sound's loudest moment lands on the word. */
export type EmotionClip = { lead: number; sourceOffset: number; duration: number; volume: number; fadeIn: number; fadeOut: number; soundDuration: number; label: string };
export type EmotionCue = {
  id: string; emotion: EmotionId; soundId: string; intensity: SoundIntensity; sourceTime: number; wordId?: string;
  narration: string; reason: string; enabled: boolean; clip: EmotionClip;
};
export type EmotionCuePatch = { emotion?: EmotionId; soundId?: string; intensity?: SoundIntensity; sourceTime?: number; enabled?: boolean; reason?: string };
export type MotionTemplate = { id: string; name: string; notes: string; file: string; createdAt: string };
export type MotionSoundCue = { soundId: string; time: number; gainDb: number };
export type MotionSound = { id: string; label: string; category: string; usage: string; duration: number };
export type MotionScene = {
  soundEffects?: MotionSoundCue[];
  id: string; title: string; startWordId: string; endWordId: string; sourceStart: number; sourceEnd: number; narration: string;
  graphicType: MotionGraphicType; placement: MotionPlacement; keyPoint: string; whyThisGraphicMatters: string; viewerTakeaway: string;
  content: { headline: string; subhead: string; items: MotionItem[] }; designBrief: string; enabled: boolean;
  templateId?: string; codeGeneratedAt?: string; codeModel?: string; videoFile?: string; renderedAt?: string; renderProgress?: number;
  status: 'none' | 'generating' | 'ready' | 'failed'; error?: string;
};
export type MotionPlan = { version: 1; orientation: 'portrait' | 'landscape'; settings: MotionSettings; scenes: MotionScene[]; notes: string[]; emotionCues?: EmotionCue[] };
export type MotionScenePatch = {
  soundEffects?: MotionSoundCue[];
  title?: string; enabled?: boolean; sourceStart?: number; sourceEnd?: number; graphicType?: MotionGraphicType; placement?: MotionPlacement; templateId?: string | null;
  headline?: string; subhead?: string; items?: MotionItem[]; designBrief?: string;
};

export type ComputerInfo = { platform: string; arch: string; cpus: number; cpuModel: string; memoryGb: number; hostname: string; encoder: string; version: string; busy?: boolean; chatgpt?: boolean; chatgptEngines?: string[] };
export type Computer = { id: string; name: string; hub: boolean; enabled: boolean; online: boolean; busy: boolean; info: ComputerInfo | null; lastSeen: number | null; createdAt?: string; tasks: Array<{ kind: string; projectId?: string; detail?: string; progress?: number }> };
/** The work queue on this computer (server/governor.ts). */
export type QueueItem = { label: string; cores?: number | 'all'; lane?: 'now' | 'reel' | 'background'; seconds: number };
export type QueueData = {
  cpu: { cores: number; usable: number; outside: number; used: number; running: QueueItem[]; waiting: QueueItem[] };
  reels: { places: number; active: QueueItem[]; waiting: QueueItem[] };
  draining: boolean; busy: { steps: number; heavy: number; exports: number; renders: number; total: number };
};
export type ComputersData = { defaultRenderOn: string; waiting: number; computers: Computer[]; publicUrl: string };
export type RenderChoices = { defaultRenderOn: string; options: Array<{ id: string; name: string; online?: boolean }> };
/** Owner only: work in another account's stick studio ("My face + my voice" uses the account with the cloned voice). */
let studioAccount = '';
export const setStudioAccount = (id: string) => { studioAccount = id; };
export type StepEngine = { provider: string; model: string; effort?: string; resolution?: string };
export type ModelFacts = { variant: string; makes: string; vision?: boolean; intelligence: number; speed: number; cost: number; context?: string; note?: string };
export type PipelineStepView = {
  id: string; pipeline: string; label: string; what: string; kind: 'text' | 'image' | 'video' | 'voice' | 'stt' | 'local'; providers: string[]; also?: string; fixed?: string;
  main: StepEngine | null; backup: StepEngine | null; own: boolean; state: 'good' | 'warn' | 'idle';
  health: { lastOk?: number; lastError?: string; lastErrorAt?: number; backupAt?: number; backupEngine?: string } | null;
  /** The engines the owner saved, when the "Claude is out" switch is running this step on Codex instead. */
  saved: { main: StepEngine | null; backup: StepEngine | null } | null;
  /** Runs on Claude whatever the switch says (Google Flow). */
  needsClaude: boolean;
};
export type ClaudeOffView = {
  on: boolean; model: string; since: number | null; swappable: string[]; stays: string[];
  lastClaudeError: { step: string; at: number; error: string; limit: boolean } | null;
};
export type ClaudeApiView = { on: boolean; since: number | null; keySet: boolean; moves: string[]; stays: string[] };
export type Orchestration = {
  pipelines: Array<{ id: string; label: string; icon: string; about: string }>; steps: PipelineStepView[];
  providers: Record<string, { label: string; how: string; about: string }>; flowModels: Array<{ id: string; label: string; facts: ModelFacts | null }>;
  ready: Record<string, boolean>; customers: StepEngine;
  /** App default for Codex image gen (Settings panel); a picture step with no model/effort of its own uses it. */
  codexImage: { model: string; effort: string };
  claudeOff: ClaudeOffView;
  claudeApi: ClaudeApiView;
};
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const asAccount: Record<string, string> = studioAccount && url.startsWith('/api/stick/') ? { 'x-studio-account': studioAccount } : {};
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...asAccount, ...(init?.headers ?? {}) } });
  const body = await response.json().catch(() => ({}));
  // Logged out (session expired) on a phone: go to the login page and come back here afterwards.
  if (response.status === 401 && body.login) { window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`; }
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}

/** True when the app is opened from another device (e.g. a phone through the Cloudflare tunnel). */
export const isRemote = () => !['localhost', '127.0.0.1', '[::1]', '::1'].includes(window.location.hostname);
export type UploadProgress = { name: string; sent: number; size: number };
// 8 MB slices: each finishes well inside Cloudflare's ~100 s request window even on slow mobile uploads,
// and a dropped slice costs little to resend.
const CHUNK = 8 * 1024 * 1024;

/** PUT one slice with XHR so the progress bar moves while the slice is still uploading. */
function putSlice(url: string, slice: Blob, onBytes: (loaded: number) => void, signal?: AbortSignal) {
  return new Promise<{ status: number; body: any }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.timeout = 95_000;
    xhr.upload.onprogress = (event) => onBytes(event.loaded);
    xhr.onload = () => { let body: any = {}; try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ } resolve({ status: xhr.status, body }); };
    xhr.onerror = () => reject(new Error('Network error while uploading'));
    xhr.ontimeout = () => reject(new Error('Upload slice timed out'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.onabort = () => reject(new Error('Upload cancelled'));
    xhr.send(slice);
  });
}

/**
 * Upload a file in slices; resumes after dropped connections by asking the server how much it already has.
 * Returns the upload id to pass as uploadIds to project/clip/image routes.
 */
/** The clip library page (GET /api/stick/clips). */
export type ClipScene = { code: string; name: string; how: string; usedFor: string; voice: boolean; hands: boolean; sample: string | null;
  clips: Array<{ id: string; status: 'ok' | 'retake'; reason?: string; seconds: number; take?: number; url: string }> };
export type ClipsPage = { account: string; packs: Array<{ id: string; name: string; filmed: number; total: number; scenes: ClipScene[] }>;
  next: Array<{ code: string; why: string }>; samplesMissing: number; usedThisWeek: number };
/** ?as=<account> for the owner working in another account's studio. */
export const asQuery = (as?: string, more = '') => (as ? `?as=${encodeURIComponent(as)}${more ? `&${more}` : ''}` : more ? `?${more}` : '');

export async function uploadFile(file: File, onProgress?: (progress: UploadProgress) => void, signal?: AbortSignal): Promise<string> {
  const created = await request<{ id: string }>('/api/uploads', { method: 'POST', body: JSON.stringify({ name: file.name, size: file.size }), signal });
  let sent = 0; let failures = 0;
  while (sent < file.size) {
    if (signal?.aborted) throw new Error('Upload cancelled');
    const slice = file.slice(sent, Math.min(file.size, sent + CHUNK));
    try {
      const base = sent;
      const { status, body } = await putSlice(`/api/uploads/${created.id}?offset=${sent}`, slice, (loaded) => onProgress?.({ name: file.name, sent: base + loaded, size: file.size }), signal);
      if (status === 409 && typeof body.expected === 'number') { sent = body.expected; continue; }
      if (status === 401 && body.login) { window.location.href = '/login'; throw new Error('Please log in again'); }
      if (status < 200 || status >= 300) throw new Error(body.error || `Upload failed (${status})`);
      sent = body.received; failures = 0;
      onProgress?.({ name: file.name, sent, size: file.size });
    } catch (error) {
      if (signal?.aborted || ++failures > 8) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.min(15000, 1000 * 2 ** failures)));
      const status = await request<{ received: number }>(`/api/uploads/${created.id}`).catch(() => null);
      if (status) sent = status.received;
    }
  }
  return created.id;
}

export type AutoStageId = 'audio' | 'transcribe' | 'clean' | 'review' | 'broll-plan' | 'broll-images' | 'edit' | 'captions' | 'compose';
export type AutoStage = { id: AutoStageId; label: string; state: 'pending' | 'running' | 'done' | 'skipped' | 'failed'; detail?: string; seconds?: number };
export type AutoOptions = { /** Two doctors in the account: who is in this video. */ doctor?: string; targetDurationSec?: number; imageProvider: 'gemini' | 'chatgpt'; broll?: boolean; captions?: boolean; review?: boolean; thumbnail?: boolean; postCaption?: boolean; renderOn?: string; cutaways?: CutawaySwitches;
  /** Her own clips & photos for a camera reel (uploads + where to use them). */
  media?: Array<{ uploadId: string; note: string }>;
  /** "Voice-over + clips": the upload is her voice-over; Gemini edits the media onto it. */
  narrated?: boolean;
  /** "Face + pictures" (camera reels): edited like a face + voice reel with her real face a few times (FaceStyle.tsx). */
  faceStyle?: { face: 'none' | 'less' | 'half' | 'more'; sticks: number; faceBg: boolean; cards: 'few' | 'half' | 'many' };
  /** Set by the server for a "face + pictures" camera reel. */
  cameraFace?: boolean;
  /** Set by the server for a voice-over + clips reel. */
  montage?: boolean;
  /** Also make the PDF guide the reel promises (field-manual design); the reel shows it scrolling where it is mentioned. */
  guide?: boolean | 'auto';
  /** "How much B-roll": percent of the reel shown as B-roll (10-80); unset = about 30%. */
  brollShare?: number };
export type ThumbnailBadge = { icon: string; label?: string };
export type ReelPackage = { state: 'running' | 'ready' | 'failed'; error?: string; frames: string[]; frame: number; lines: string[]; label: string; badges: ThumbnailBadge[]; caption: string; hashtags: string[]; thumbnailUrl?: string; thumbnailDownloadUrl?: string };
export type PackageEdit = Partial<Pick<ReelPackage, 'frame' | 'lines' | 'label' | 'badges' | 'caption' | 'hashtags'>>;
export type ReviewWord = { id: string; text: string; start: number; end: number };
export type ReviewClip = { id: string; name: string; seconds: number; firstWordId: string; lastWordId: string };
export type AutoReview = { words: ReviewWord[]; keepRanges: KeepRange[]; keptSeconds: number; sourceSeconds: number; notes?: string; redoing?: boolean; flags?: ClaimFlag[]; clips?: ReviewClip[]; orderNotes?: string[] };
export type EngineProfile = 'in-house' | 'api';
export type UsageSummary = { costUsd: number; apiUsd: number; estimated: boolean; tokens: { input: number; output: number }; images: number; renderSeconds: number; audioSeconds: number; byTask: Record<string, { costUsd: number; apiUsd: number }>; /** AI face clips on Modal (missing from older servers). */ faces?: { usd: number; clips: number; estimated: boolean; byAccount: Record<string, { usd: number; clips: number }> } };
export type Niche = 'dental' | 'physio' | 'nutrition' | 'optometry' | 'ayurveda' | 'business' | 'business-ai' | 'landscape';
export type ReelLook = { label: string; font: string; accent: string; onAccent: string; highlight: string; coverHighlight: string };
/** Cartoon cut-aways in camera reels (server/cutaway-switches.ts). */
export type CutawaySwitches = { pixar: { on: boolean; share: number }; stick: { on: boolean; maxScenes: number } };
export type SceneAction = 'animate' | 'picture' | 'still' | 'remove' | 'restore';
/** One made scene of a finished reel ("Redo scenes"). */
/** "Change pictures" on a finished AI reel: one beat, what it shows now and what it can become. */
export type BeatTo = 'ai' | 'own' | 'face';
export type ReelBeat = { id: string; shows: 'stick' | 'ai' | 'own' | 'face' | 'split'; start: number; end: number; line: string; ownId?: string; can: BeatTo[] };
export type OwnItem = { id: string; kind: 'image' | 'video'; name: string; seconds?: number };
export type BeatChange = { id: string; to: BeatTo; note?: string; ownId?: string };
/** "Edit video": one B-roll picture of the reel (at/end: where it shows in the current reel, seconds). */
/** A B-roll picture, or (AI reels, locked) a moment of the reel: face, picture, stick scene or her own clip, swapped in Change pictures. */
export type EditorPicture = { id: string; title: string; first: number; last: number; on: boolean; image: string; at?: number; end?: number; kind?: 'talking' | 'broll' | 'stick' | 'own'; locked?: boolean };
/** A picture added on a line in the editor: a new AI picture (what it should show) or one of her uploads. */
export type EditorAdd = { first: number; last: number; to: 'ai' | 'own'; note?: string; mediaId?: string };
export type EditorMediaItem = { id: string; kind: 'image' | 'video' | 'audio'; name: string; seconds?: number; hasAudio?: boolean; url?: string };
/** "Edit video" → Clips (server/reel-clips.ts): the made reel on a clip timeline. */
export type ReelClips = { editable: false; why?: string } | {
  editable: true; version: number; clipVersion: number; failed?: string; ai: boolean;
  /** preparing: the light editing copy is being made; the reel's preview plays until it is ready. */
  reel: { url?: string; preparing?: boolean; seconds: number; tail: number };
  cuts: number[]; words: Array<{ text: string; start: number; end: number }>; timeline: ClipTimeline | null;
  media: Array<EditorMediaItem & { url: string }>; lines: boolean; lineWhy?: string; slot?: { at: string; planTrial: boolean; kept: boolean };
};
export type ReelEditor = { editable: false; why?: string } | {
  editable: true; version: number; previewUrl?: string; seconds?: number; speed: number; outro: number; ai?: boolean; canAdd?: boolean; addWhy?: string;
  words: Array<{ id: string; text: string; start: number; end: number }>; keep: Array<[number, number]>;
  play: Array<{ words: [number, number]; start: number; end: number }>; pictures: EditorPicture[]; sourceFrames: boolean;
  editFailed?: string; slot?: { at: string; planTrial: boolean; kept: boolean }; clipEdits?: number;
};
export type ReelScene = { id: string; kind: 'cartoon' | 'stick' | 'picture'; start?: number; end?: number; line: string; state: 'clip' | 'still' | 'picture' | 'removed'; actions: SceneAction[] };
export type ShareSetup = {
  account: { id: string; name: string }; key: { createdAt: string; lastUsedAt?: string } | null; shortcut: string | null;
  recent: Array<{ id: string; state: 'waiting' | 'reading' | 'writing' | 'done' | 'failed'; stage?: string; title?: string; error?: string; readyId?: string; createdAt: string }>;
};
/** One of an account's doctors (server/clinic-doctors.ts). */
export type ClinicDoctorOption = { id: string; name: string; short: string };
export type Workspace = { instagram?: string; youtube?: { channelId: string; title: string; handle?: string }; limitThisMonth?: number; extraReels?: { month: string; reels: number }; look?: ReelLook; id: string; name: string; profile: EngineProfile; niche?: Niche; stickReels?: boolean; reelSpeed?: number; renderOn?: string; redoSteps?: boolean; videoEditor?: boolean; studioMic?: boolean; facePictures?: boolean; clipLibrary?: boolean; cutaways?: CutawaySwitches; effectiveProfile: EngineProfile | null; reelsPerMonth?: number; reelsThisMonth: number; createdAt: string };
export type ConsoleReel = { id: string; name: string; workspaceId: string; createdAt: string; postedAt?: string; state: AutoJob['state']; step?: string; error?: string; startedAt?: number; finishedAt?: number; seconds?: number; coverUrl?: string; previewUrl?: string; cost: UsageSummary };
export type ConsolePack = ReelLook & { id: Niche; artDirection: string; hashtags: string[] };
export type ConsoleData = { packs: ConsolePack[]; now: number; workspaces: AdminWorkspace[]; reels: ConsoleReel[]; allowedProfiles: EngineProfile[] };
export type KeyCheck = { ok: boolean; detail: string };
export type ModalAccount = {
  id: string; name: string; server: boolean; token: string; enabled: boolean; models: 'missing' | 'preparing' | 'ready' | 'failed'; modelsDetail?: string;
  usable: boolean; running: number; restingUntil?: number; restReason?: string; lastUsedAt?: number; clips: number; failures: number;
  /** This account's turn: clips go here until its bill reaches this. */ untilUsd?: number;
};
export type ModalAccounts = { accounts: ModalAccount[]; serverLogin: string };
export type ModalSpend = { id: string; name: string; meteredUsd?: number; billedUsd?: number; creditsUsd?: number; error?: string };
export type AdminWorkspace = Workspace & { members: Array<{ username: string; createdAt: string; /** The password an admin last set (none for older logins). */ password?: string }>; costThisMonth: UsageSummary };
export type Me = { username: string; role: 'admin' | 'member'; workspace?: Workspace; workspaces?: Workspace[]; allowedProfiles: EngineProfile[] };
export type Idea = { id: string; kind: string; title: string; hook: string; points: string[]; seconds: number };
export type ClaimFlag = { from: number; to: number; match: string; title: string; fix: string };
/** kind 'stick': a stick-figure reel (opens in Stick Studio; state is missing while it is still a draft). */
export type ReelStatus = { kind?: 'stick'; state?: AutoJob['state']; step?: string; queuePosition?: number; finishedAt?: number; coverUrl?: string; previewUrl?: string };
/** Instagram post caption of a stick reel (credits: Openverse sound credits to paste under it). */
/** One headline option for a Jithu thumbnail. */
export type ThumbHeadline = { lines: string[]; highlight: string[]; why?: string; badge?: string };
/** A Jithu reel's thumbnail: a separate image to share with Jithu (never added to the video). Made with the render; another headline re-sets it in seconds. */
export type StickThumb = { state: 'none' | 'writing' | 'ready' | 'failed'; plan?: { options: ThumbHeadline[]; pose: string }; text?: { lines: string[]; highlight: string[]; pose: string; badge?: string }; url?: string; error?: string; notes?: string; iconError?: string;
  /** Camera reels: the reel's cover frames, the one the photo was made from, and step 'photo' while it is made. */
  frames?: string[]; frame?: number; step?: 'photo' };
export type StickCaption = { state: 'running' | 'ready' | 'failed'; caption: string; hashtags: string[]; credits?: string; error?: string };
/** "Tell the director" (optional step after the voice is approved): how to plan the scenes + screenshots with a "where". */
export type FreeGuide = {
  id: string; createdAt: number; updatedAt: number; kind: 'pdf' | 'idea'; idea?: string; notes?: string; pdfName?: string;
  state: 'working' | 'ready' | 'failed' | 'publishing' | 'published'; stage?: string; error?: string; running: boolean;
  title?: string; slug?: string; url?: string; pdfUrl?: string; publishedAt?: number; revisions?: string[]; previewUrl?: string; pdfPreviewUrl?: string;
};
export type DirectorBody = { notes: string; pictures: Array<{ uploadId: string; note: string }> };
/** A reel's free PDF and its page on catalogue.srshti.co.in (server/catalogue.ts). */
export type ReelGuide = { hasPdf: boolean; commonKeyword?: string; status?: 'making' | 'ready' | 'failed'; hasOriginal?: boolean; title?: string; keyword?: string; uploaded?: boolean; pdfUrl?: string; link?: string; pdfLink?: string; hubUrl?: string; stale?: boolean; error?: string };
export type AutoJob = { editing?: { at: number; by?: string }; editFailed?: string; clipping?: { at: number }; clipFailed?: string; clipEdit?: { at: number; clips: number }; /** Went wrong without stopping the reel: someone looks before it posts. */ warnings?: string[]; stopRequested?: boolean; look?: ReelLook; guideUrl?: string; guideLink?: string; guidePdfLink?: string; queuePosition?: number; resumed?: boolean; profile?: EngineProfile; cost?: UsageSummary; state: 'idle' | 'running' | 'review' | 'completed' | 'failed' | 'stopped'; review?: AutoReview; stages?: AutoStage[]; startedAt?: number; finishedAt?: number; error?: string; previewUrl?: string; downloadUrl?: string; sourceSeconds?: number; finalSeconds?: number; speed?: number; speeding?: number; builtSpeed?: number; options?: AutoOptions; package?: ReelPackage };

export type YouTubePrivacy = 'public' | 'unlisted' | 'private';
export type YouTubePost = { postId?: string; channelId: string; channelTitle: string; status: InstagramPost['status']; scheduledFor?: string; url?: string; error?: string; videoId?: string; title: string; privacy: YouTubePrivacy; waitingForQuota?: boolean; updatedAt: string };
/** The Google project's YouTube uploads for today (shared by every channel; resets at midnight Pacific = 1:30 PM India). */
export type YouTubeQuota = { day: string; usedUnits: number; dailyUnits: number; uploadUnits: number; uploadsPerDay: number; uploadsLeft: number; resetsAt: string };
export type YouTubeState = { channel: { channelId: string; title: string; handle?: string } | null; configured: boolean; post: YouTubePost | null; quota: YouTubeQuota | null; defaultTitle: string };
export type PlatformState = { status: InstagramPost['status']; scheduledFor?: string; url?: string; error?: string; postedAt?: string; views?: number; likes?: number; comments?: number; shares?: number; reach?: number; saves?: number };
export type SocialReel = { id: string; name: string; coverUrl?: string; instagram?: PlatformState & { trial?: InstagramTrial }; youtube?: PlatformState & { waitingForQuota?: boolean; privacy?: YouTubePrivacy; title?: string } };
/** The Posts tab: one account's reels on Instagram and YouTube, with numbers. */
export type SocialDashboard = {
  workspace: { id: string; name: string }; configured: boolean; errors: string[];
  instagram: { handle: string; followers?: number; followersWeekAgo?: number; needsReconnect?: boolean } | null;
  youtube: { channelId: string; title: string; handle?: string; subscribers?: number | null; subscribersWeekAgo?: number | null } | null;
  quota: YouTubeQuota | null;
  days: Array<{ day: string; instagram: number | null; youtube: number | null }>;
  reels: SocialReel[];
};
export type InstagramPost = { postId?: string; account: string; status: 'uploading' | 'draft' | 'scheduled' | 'publishing' | 'published' | 'partial' | 'failed' | 'cancelled'; scheduledFor?: string; url?: string; error?: string; trial?: InstagramTrial; ai?: boolean; updatedAt: string };
/** A trial reel is shown to non-followers first: 'manual' you share it later from the app, 'performance' Instagram does when it does well. */
export type InstagramTrial = 'manual' | 'performance';
export type InstagramState = { channel: string | null; configured: boolean; post: InstagramPost | null;
  /** The reel was made with AI, so it gets Instagram's AI label unless changed on the post screen. */
  aiDefault?: boolean };

const here = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;
/** Open Instagram Login (run by PostPilot) for an account; it comes back to this page linked. */
export async function connectInstagram(target: { workspaceId?: string; projectId?: string }) { window.location.assign((await api.connectInstagramLink(target)).url); }
/** Open Google sign-in (run by PostPilot) for an account's YouTube channel; it comes back to this page linked. */
export async function connectYouTube(target: { workspaceId?: string; projectId?: string }) { window.location.assign((await api.connectYouTubeLink(target)).url); }
/** The result of a Connect PostPilot / Instagram / YouTube round trip, read once from the address bar. */
export function takeConnectResult() {
  const params = new URLSearchParams(window.location.search); const keys = ['instagram', 'instagram_error', 'youtube', 'youtube_error', 'postpilot', 'postpilot_error'];
  if (!keys.some((key) => params.has(key))) return '';
  const text = params.get('instagram_error') || params.get('youtube_error') || params.get('postpilot_error') || (params.get('instagram') ? `Instagram ${params.get('instagram')} connected` : params.get('youtube') ? `YouTube channel ${params.get('youtube')} connected` : 'PostPilot connected. Reels can now be scheduled on Instagram.');
  for (const key of keys) params.delete(key);
  const query = params.toString(); window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  return text;
}

/** The mentor's week for one account (GET /api/mentor-queue): its reels in order, the next posting slots, and (owner) the auto posting switch. */
export type MentorWeek = { items: WeekItem[]; slots: Array<{ day: string; time: string }>; autopost?: { on: boolean; changedAt?: string };
  /** The account has its AI face + cloned voice: a reel to film can be made with them instead. */ aiFace?: boolean };
export type Autopost = { on: boolean; changedAt?: string; queue: Array<{ id: string; account: string; title: string; day: string; time: string; held: boolean }> };
export const api = {
  me: () => request<Me>('/api/me'),
  ideas: () => request<{ niche: Niche; label: string; week: Idea[]; all: Idea[] }>('/api/ideas'),
  setReelSpeed: (id: string, speed: number) => request<AutoJob>(`/api/projects/${id}/auto/speed`, { method: 'POST', body: JSON.stringify({ speed }) }),
  instagram: (id: string) => request<InstagramState>(`/api/projects/${id}/instagram`),
  postToInstagram: (id: string, body: ({ when: string } | { now: true }) & { trial?: InstagramTrial; ai?: boolean }) => request<{ channel: string; post: InstagramPost }>(`/api/projects/${id}/instagram`, { method: 'POST', body: JSON.stringify(body) }),
  pairPostPilot: (url: string) => request<{ url: string }>('/api/postpilot/pair', { method: 'POST', body: JSON.stringify({ url, origin: window.location.origin, back: here() }) }),
  connectInstagramLink: (target: { workspaceId?: string; projectId?: string }) => request<{ url: string }>('/api/instagram/connect', { method: 'POST', body: JSON.stringify({ ...target, origin: window.location.origin, back: here() }) }),
  youtube: (id: string) => request<YouTubeState>(`/api/projects/${id}/youtube`),
  postToYouTube: (id: string, body: ({ when: string } | { now: true }) & { title?: string; privacy?: YouTubePrivacy }) => request<{ post: YouTubePost }>(`/api/projects/${id}/youtube`, { method: 'POST', body: JSON.stringify(body) }),
  cancelYouTube: (id: string) => request<{ post: YouTubePost }>(`/api/projects/${id}/youtube/cancel`, { method: 'POST' }),
  connectYouTubeLink: (target: { workspaceId?: string; projectId?: string }) => request<{ url: string }>('/api/youtube/connect', { method: 'POST', body: JSON.stringify({ ...target, origin: window.location.origin, back: here() }) }),
  /** Owner: the auto posting switch and the reels waiting to go out by themselves (oldest slot first). */
  autopost: () => request<Autopost>('/api/autopost'),
  setAutopost: (on: boolean) => request<{ on: boolean }>('/api/autopost', { method: 'PUT', body: JSON.stringify({ on }) }),
  /** The mentor's week of one account (server/mentor-week.ts). */
  mentorWeek: (account: string) => request<MentorWeek>(`/api/mentor-queue?as=${encodeURIComponent(account)}`),
  /** Her video for a reel to film is this reel: it takes the script's title and slot. */
  mentorFilmed: (account: string, id: string, projectId: string) => request<{ ok: true; day: string; time: string }>(`/api/mentor-queue/${encodeURIComponent(id)}/filmed?as=${encodeURIComponent(account)}`, { method: 'POST', body: JSON.stringify({ projectId }) }),
  /** Owner: post a made mentor reel now, move it to another slot, or keep it from posting by itself. */
  /** "Make it": start the reel of an approved mentor script whose reel never started (server: startApprovedReel). */
  mentorMake: (id: string) => request<{ ok: true; projectId?: string }>(`/api/mentor-queue/${encodeURIComponent(id)}/make`, { method: 'POST' }),
  mentorPostNow: (id: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/post-now`, { method: 'POST' }),
  mentorMove: (id: string, day: string, time: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/move`, { method: 'POST', body: JSON.stringify({ day, time }) }),
  /** Owner: a reel made with old rules is written and made again with the current rules (the earlier one stays if it fails). */
  mentorSkip: (id: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/skip`, { method: 'POST' }),
  /** Write a planned reel's script again with the account's rules (in the background, ~2 min). */
  mentorWrite: (id: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/write`, { method: 'POST' }),
  /** Make a reel she was going to film with her AI face + cloned voice instead; opens its script check. */
  mentorAi: (id: string) => request<{ ok: true; url: string }>(`/api/mentor-queue/${encodeURIComponent(id)}/ai`, { method: 'POST' }),
  /** "Film it myself instead": a reel switched to her AI face goes back to one she films (same slot). */
  mentorFilm: (id: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/film`, { method: 'POST' }),
  mentorRemake: (id: string) => request<{ ok: true }>(`/api/mentor-queue/${encodeURIComponent(id)}/remake`, { method: 'POST' }),
  mentorKeep: (id: string, keep: boolean) => request<{ ok: true; kept: boolean }>(`/api/mentor-queue/${encodeURIComponent(id)}/keep`, { method: 'POST', body: JSON.stringify({ keep }) }),
  social: (workspace?: string) => request<SocialDashboard>(`/api/social${workspace ? `?${new URLSearchParams({ workspace })}` : ''}`),
  cancelInstagram: (id: string) => request<{ post: InstagramPost }>(`/api/projects/${id}/instagram/cancel`, { method: 'POST' }),
  markPosted: (id: string, posted: boolean) => request<{ postedAt: string | null }>(`/api/projects/${id}/posted`, { method: 'POST', body: JSON.stringify({ posted }) }),
  pushKey: () => request<{ publicKey: string }>('/api/push/key'),
  pushSubscribe: (subscription: PushSubscriptionJSON) => request<{ ok: true }>('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ subscription }) }),
  pushUnsubscribe: (endpoint: string) => request<{ ok: true }>('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint }) }),
  console: () => request<ConsoleData>('/api/admin/console'),
  codexUsage: () => request<CodexUsage>('/api/admin/codex-usage'),
  computers: () => request<ComputersData>('/api/admin/computers'),
  queue: () => request<QueueData>('/api/admin/queue'),
  guides: () => request<{ guides: FreeGuide[] }>('/api/admin/guides'),
  createGuideIdea: (idea: string, notes: string) => request<FreeGuide>('/api/admin/guides', { method: 'POST', body: JSON.stringify({ idea, notes }) }),
  createGuidePdf: (file: File, notes: string) => request<FreeGuide>(`/api/admin/guides?name=${encodeURIComponent(file.name)}&notes=${encodeURIComponent(notes)}`, { method: 'POST', body: file, headers: { 'Content-Type': 'application/pdf' } }),
  reviseGuide: (id: string, feedback: string) => request<FreeGuide>(`/api/admin/guides/${id}/revise`, { method: 'POST', body: JSON.stringify({ feedback }) }),
  stopGuide: (id: string) => request<{ ok: boolean }>(`/api/admin/guides/${id}/stop`, { method: 'POST' }),
  reelGuide: (id: string) => request<ReelGuide>(`/api/projects/${id}/guide`),
  publishReelGuide: (id: string, keyword?: string) => request<ReelGuide>(`/api/projects/${id}/guide/publish`, { method: 'POST', body: JSON.stringify({ keyword }) }),
  redesignReelGuide: (id: string) => request<ReelGuide>(`/api/projects/${id}/guide/redesign`, { method: 'POST', body: '{}' }),
  uploadReelGuide: (id: string, file: File, keyword: string) => request<ReelGuide>(`/api/projects/${id}/guide/upload?keyword=${encodeURIComponent(keyword)}`, { method: 'POST', body: file, headers: { 'Content-Type': 'application/pdf' } }),
  publishGuide: (id: string) => request<FreeGuide>(`/api/admin/guides/${id}/publish`, { method: 'POST' }),
  deleteGuide: (id: string) => request<{ ok: boolean }>(`/api/admin/guides/${id}`, { method: 'DELETE' }),
  addComputer: (name: string) => request<{ node: { id: string; name: string }; token: string }>('/api/admin/computers', { method: 'POST', body: JSON.stringify({ name }) }),
  updateComputer: (id: string, change: { enabled?: boolean; name?: string; remove?: boolean }) => request<{ ok: true }>(`/api/admin/computers/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(change) }),
  setRenderDefault: (renderOn: string) => request<{ ok: true }>('/api/admin/render-default', { method: 'PUT', body: JSON.stringify({ renderOn }) }),
  renderChoices: () => request<RenderChoices>('/api/render-choices'),
  addExtraReels: (id: string, reels = 5) => request<Workspace>(`/api/admin/workspaces/${encodeURIComponent(id)}/extra-reels`, { method: 'POST', body: JSON.stringify({ reels }) }),
  nudge: (id: string) => request<{ sent: number }>(`/api/admin/workspaces/${encodeURIComponent(id)}/nudge`, { method: 'POST' }),
  orchestration: () => request<Orchestration>('/api/orchestration'),
  orchestrationModels: (provider: string, kind: string, refresh = false) => request<{ models: Array<{ id: string; label: string; facts: ModelFacts | null; about?: string; contextText?: string }>; source: string; note?: string }>(`/api/orchestration/models?provider=${encodeURIComponent(provider)}&kind=${kind}${refresh ? '&refresh=1' : ''}`),
  resetSteps: (pipeline?: string) => request<{ reset: number }>('/api/orchestration/reset', { method: 'POST', body: JSON.stringify(pipeline ? { pipeline } : {}) }),
  setClaudeApi: (on: boolean) => request<{ claudeApi: ClaudeApiView; claudeOff: ClaudeOffView; steps: PipelineStepView[] }>('/api/orchestration/claude-api', { method: 'PUT', body: JSON.stringify({ on }) }),
  setClaudeOff: (on: boolean, model?: string) => request<{ claudeOff: ClaudeOffView; steps: PipelineStepView[] }>('/api/orchestration/claude-off', { method: 'PUT', body: JSON.stringify({ on, model }) }),
  saveStep: (id: string, body: { main?: StepEngine | null; backup?: StepEngine | null; reset?: boolean }) => request<PipelineStepView>(`/api/orchestration/steps/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  modalAccounts: () => request<ModalAccounts>('/api/admin/modal-accounts'),
  modalSpend: (refresh = false) => request<{ spend: ModalSpend[] }>(`/api/admin/modal-accounts/spend${refresh ? '?refresh=1' : ''}`),
  addModalAccount: (body: { name: string; tokenId: string; tokenSecret: string }) => request<ModalAccounts>('/api/admin/modal-accounts', { method: 'POST', body: JSON.stringify(body) }),
  updateModalAccount: (id: string, change: { enabled?: boolean; name?: string }) => request<ModalAccounts>(`/api/admin/modal-accounts/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(change) }),
  prepareModalAccount: (id: string) => request<ModalAccounts>(`/api/admin/modal-accounts/${encodeURIComponent(id)}/prepare`, { method: 'POST' }),
  removeModalAccount: (id: string) => request<ModalAccounts>(`/api/admin/modal-accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  testEngines: () => request<{ anthropic: KeyCheck; gemini: KeyCheck }>('/api/admin/engines/test', { method: 'POST' }),
  adminWorkspaces: () => request<{ allowedProfiles: EngineProfile[]; workspaces: AdminWorkspace[] }>('/api/admin/workspaces'),
  createWorkspace: (body: { name: string; profile: EngineProfile; niche?: Niche; reelsPerMonth?: number }) => request<Workspace>('/api/admin/workspaces', { method: 'POST', body: JSON.stringify(body) }),
  updateWorkspace: (id: string, body: { name?: string; profile?: EngineProfile; niche?: Niche; reelsPerMonth?: number; stickReels?: boolean; reelSpeed?: number; renderOn?: string; redoSteps?: boolean; videoEditor?: boolean; studioMic?: boolean; facePictures?: boolean; clipLibrary?: boolean; cutaways?: CutawaySwitches | null; instagram?: string }) => request<Workspace>(`/api/admin/workspaces/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  addMember: (workspaceId: string, username: string, password: string) => request<{ username: string }>(`/api/admin/workspaces/${encodeURIComponent(workspaceId)}/members`, { method: 'POST', body: JSON.stringify({ username, password }) }),
  removeMember: (username: string) => request<{ ok: true }>(`/api/admin/members/${encodeURIComponent(username)}`, { method: 'DELETE' }),
  createStick: (uploadId: string) => request<Project>('/api/projects/select', { method: 'POST', body: JSON.stringify({ uploadIds: [uploadId], stick: true }) }),
  stick: (id: string) => request<{ draft: StickDraft; render: StickRender | null; duration: number; audioUrl: string; customMusic: boolean; facePacks: string[]; themes: StickTheme[]; planned?: boolean; chain?: boolean; plan: StickPlanState; pictures: StickPicturesState; assetBase: string; caption: StickCaption | null; thumbnail: StickThumb | null; postedAt: string | null }>(`/api/projects/${id}/stick`),
  stickCaption: (id: string, notes?: string) => request<{ caption: StickCaption }>(`/api/projects/${id}/stick/caption`, { method: 'POST', body: JSON.stringify({ notes }) }),
  stickThumbnailState: (id: string) => request<{ thumbnail: StickThumb | null }>(`/api/projects/${id}/stick/thumbnail`),
  stickThumbnail: (id: string, notes?: string) => request<{ thumbnail: StickThumb }>(`/api/projects/${id}/stick/thumbnail`, { method: 'POST', body: JSON.stringify({ notes }) }),
  stickThumbnailFrame: (id: string, frame: number) => request<{ thumbnail: StickThumb }>(`/api/projects/${id}/stick/thumbnail/frame`, { method: 'POST', body: JSON.stringify({ frame }) }),
  drawStickThumbnail: (id: string, headline: { lines: string[]; highlight: string[]; badge?: string }) => request<{ thumbnail: StickThumb }>(`/api/projects/${id}/stick/thumbnail/draw`, { method: 'POST', body: JSON.stringify(headline) }),
  editStickCaption: (id: string, edit: { caption: string; hashtags: string[] }) => request<{ caption: StickCaption }>(`/api/projects/${id}/stick/caption`, { method: 'PUT', body: JSON.stringify(edit) }),
  makeStickPictures: (id: string) => request<{ pictures: StickPicturesState }>(`/api/projects/${id}/stick/pictures`, { method: 'POST' }),
  stickMusic: (id: string, uploadId?: string) => request<{ customMusic: boolean }>(`/api/projects/${id}/stick/music`, uploadId
    ? { method: 'PUT', body: JSON.stringify({ uploadId }) } : { method: 'DELETE' }),
  saveStick: (id: string, draft: StickDraft) => request<{ draft: StickDraft }>(`/api/projects/${id}/stick`, { method: 'PUT', body: JSON.stringify(draft) }),
  transcribeStick: (id: string) => request<{ draft: StickDraft }>(`/api/projects/${id}/stick/transcribe`, { method: 'POST' }),
  planStick: (id: string, body?: { brief?: string; themeId?: string; auto?: boolean; director?: DirectorBody }) => request<{ plan: StickPlanState }>(`/api/projects/${id}/stick/plan`, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  studio: () => request<StudioInfo>('/api/stick/studio'),
  /** Content plan (owner: account = the account to open; a member always gets their own). */
  contentPlan: (account?: string) => request<{ plan: ContentPlan | null; account: string; videoTypes: VideoType[]; seconds: number[] }>(`/api/content-plan${account ? `?as=${encodeURIComponent(account)}` : ''}`),
  updatePlanItem: (account: string | undefined, id: string, edit: { notes?: string; videoType?: string; seconds?: number; status?: PlanItem['status']; projectId?: string | null; script?: { title: string; lines: string[] } }) =>
    request<{ item: PlanItem }>(`/api/content-plan/items/${encodeURIComponent(id)}${account ? `?as=${encodeURIComponent(account)}` : ''}`, { method: 'PUT', body: JSON.stringify(edit) }),
  planBrief: (account: string, id: string, type?: string, seconds?: number) => request<{ concept: string; title: string; seconds: number; myFace: boolean; account: string; videoType: string; mix: { faces: number; sticks: number; pictures: boolean } }>(
    `/api/content-plan/items/${encodeURIComponent(id)}/brief?as=${encodeURIComponent(account)}${type ? `&type=${encodeURIComponent(type)}` : ''}${seconds ? `&seconds=${seconds}` : ''}`),
  /** "Your plan" a page at a time (no script text); `plan: null` when the account has none. */
  planTopics: (query: { account: string; group: PlanGroup; cursor?: string; limit?: number }) => request<PlanTopicsPage & { plan: { title: string; labels: NonNullable<ContentPlan['labels']> } | null; account: string; videoTypes: VideoType[]; seconds: number[] }>(
    `/api/content-plan/topics?${new URLSearchParams({ as: query.account, group: query.group, ...(query.cursor ? { cursor: query.cursor } : {}), ...(query.limit ? { limit: String(query.limit) } : {}) })}`),
  planAbout: (account: string) => request<Pick<ContentPlan, 'title' | 'goal' | 'sections' | 'scriptRules' | 'series'> & { labels: NonNullable<ContentPlan['labels']> }>(`/api/content-plan/about?as=${encodeURIComponent(account)}`),
  planItem: (account: string, id: string) => request<{ item: PlanItem }>(`/api/content-plan/items/${encodeURIComponent(id)}?as=${encodeURIComponent(account)}`),
  /** Me → Share from Instagram: this login's share key for the account (the owner passes the account it is working in). */
  shareSetup: (account?: string) => request<ShareSetup>(`/api/share/setup${account ? `?as=${encodeURIComponent(account)}` : ''}`),
  makeShareKey: (account?: string) => request<{ key: string; createdAt: string }>(`/api/share/setup${account ? `?as=${encodeURIComponent(account)}` : ''}`, { method: 'POST' }),
  readyScripts: () => request<{ scripts: Array<{ id: string; title: string; lines: string[]; myFace?: string; createdAt: string; account?: string; mentor?: MentorCard }>; film?: string[] }>('/api/stick/ready-scripts'),
  /** The same, plus shared reels still being written or that did not work (new design). */
  readyScriptsWithShares: () => request<{ scripts: Array<{ id: string; title: string; lines: string[]; myFace?: string; createdAt: string; account?: string; mentor?: MentorCard; pending?: { state: 'waiting' | 'reading' | 'writing' | 'failed'; stage?: string; error?: string; retryAt?: string; from: 'reel' | 'idea'; retryUrl: string; notes?: string } }> }>('/api/stick/ready-scripts?shares=1'),
  /** "Ask your mentor" about a reel link (server/mentor-check.ts): available = the mentor follows this account. */
  mentorChecks: (account: string) => request<{ available: boolean; unavailable?: string; checks: MentorCheck[] }>(`/api/mentor-checks?as=${encodeURIComponent(account)}`),
  askMentor: (account: string, link: string, notes: string) => request<{ check: MentorCheck }>(`/api/mentor-checks?as=${encodeURIComponent(account)}`, { method: 'POST', body: JSON.stringify({ link, notes }) }),
  makeFromCheck: (account: string, id: string, note: string) => request<{ check: MentorCheck }>(`/api/mentor-checks/${encodeURIComponent(id)}/make?as=${encodeURIComponent(account)}`, { method: 'POST', body: JSON.stringify({ note }) }),
  skipCheck: (account: string, id: string) => request<{ check: MentorCheck }>(`/api/mentor-checks/${encodeURIComponent(id)}/skip?as=${encodeURIComponent(account)}`, { method: 'POST' }),
  removeCheck: (account: string, id: string) => request<{ removed: boolean }>(`/api/mentor-checks/${encodeURIComponent(id)}?as=${encodeURIComponent(account)}`, { method: 'DELETE' }),
  removeShare: (id: string) => request<{ removed: boolean }>(`/api/stick/shares/${encodeURIComponent(id)}/remove`, { method: 'POST' }),
  miniature: (account: string) => request<{ available: boolean; doctors?: string[]; friends?: string[] }>(`/api/miniature?account=${encodeURIComponent(account)}`),
  writeMiniature: (account: string, topic: string) => request<{ title: string; script: string }>('/api/miniature/script', { method: 'POST', body: JSON.stringify({ account, topic }) }),
  makeMiniature: (body: { account: string; title: string; script: string }) => request<{ id: string }>('/api/miniature', { method: 'POST', body: JSON.stringify(body) }),
  removeReadyScript: (id: string) => request<{ removed: boolean }>(`/api/stick/ready-scripts/${id}`, { method: 'DELETE' }),
  saveStudio: (settings: Partial<StickStudioSettings>) => request<{ settings: StickStudioSettings }>('/api/stick/studio', { method: 'PUT', body: JSON.stringify(settings) }),
  cancelStudioJob: (kind: 'source' | 'script' | 'narrate', jobId: string) => request<{ stopped: boolean }>(`/api/stick/${kind}/${jobId}/cancel`, { method: 'POST' }),
  continueStick: (projectId: string) => request<{ continuing: boolean }>(`/api/projects/${projectId}/stick/continue`, { method: 'POST' }),
  cancelStick: (projectId: string) => request<{ stopped: boolean }>(`/api/projects/${projectId}/stick/cancel`, { method: 'POST' }),
  // "My clips" (server/clip-library.ts): the doctor's clip library; `as` = the account (owner only; a member gets their own).
  clipsPage: (as?: string) => request<ClipsPage>(`/api/stick/clips${asQuery(as)}`),
  addClip: (code: string, uploadId: string, as?: string) => request<{ added: Array<{ id: string; status: 'ok' | 'retake'; reason?: string; take?: number }>; page: ClipsPage }>(`/api/stick/clips/${encodeURIComponent(code)}${asQuery(as)}`, { method: 'POST', body: JSON.stringify({ uploadId }) }),
  removeClip: (id: string, as?: string) => request<ClipsPage>(`/api/stick/clip-remove/${encodeURIComponent(id)}${asQuery(as)}`, { method: 'POST' }),
  makeClipSamples: (as?: string, redo?: string[]) => request<{ started: boolean; missing?: number; running?: boolean }>(`/api/stick/clip-samples${asQuery(as)}`, { method: 'POST', body: JSON.stringify(redo ? { redo } : {}) }),
  stickReels: () => request<{ reels: Array<{ id: string; name: string; updatedAt: string; duration: number; state: 'planning' | 'pictures' | 'rendering' | 'ready' | 'failed' | 'draft'; url?: string; kind?: 'stick' | 'hybrid'; postedAt?: string }> }>('/api/stick/reels'),
  /** Read a reference reel from its link, or from an uploaded copy of it (uploadId) when the link can't be read. */
  fetchSource: (url: string, uploadId?: string) => request<{ job: SourceJob }>('/api/stick/source', { method: 'POST', body: JSON.stringify(uploadId ? { uploadId } : { url }) }),
  sourceJob: (jobId: string) => request<{ job: SourceJob }>(`/api/stick/source/${jobId}`),
  writeScript: (body: { concept: string; seconds?: number; feedback?: string; previous?: StickScript; source?: ReelSource; cinema?: boolean; duo?: boolean }) => request<{ job: ScriptJob }>('/api/stick/script', { method: 'POST', body: JSON.stringify(body) }),
  scriptJob: (jobId: string) => request<{ job: ScriptJob }>(`/api/stick/script/${jobId}`),
  previewVoice: (body: { voice?: string; voiceStyle?: string; line?: string }) => request<{ url: string }>('/api/stick/voice-preview', { method: 'POST', body: JSON.stringify(body) }),
  duoDraft: (projectId: string, narrationId: string) => request<{ draft: unknown }>('/api/stick/duo-draft', { method: 'POST', body: JSON.stringify({ projectId, narrationId }) }),
  /** then: "Approve & make the reel" — the same body as startHybrid (without narrationId); the server starts the reel when the voice is ready. */
  /** instruction: what the creator typed with the idea or link; the server keeps it for the reel's director (2026-12-11). */
  /** then: start the reel as soon as the voice is ready. reel: the same choices, only kept (voice checked first), so a
   *  mentor reel can still be made with them if nobody presses make (server: approved reels keep their slot). */
  narrate: (script: StickScript, myVoice = false, then?: Record<string, unknown>, readyId?: string, instruction?: string, reel?: Record<string, unknown>, doctor?: string) => request<{ job: NarrationJob }>('/api/stick/narrate', { method: 'POST', body: JSON.stringify({ script, ...(doctor ? { doctor } : {}), ...(myVoice ? { myVoice: true } : {}), ...(then ? { then } : reel ? { reel } : {}), ...(readyId ? { readyId } : {}), ...(instruction?.trim() ? { instruction: instruction.trim() } : {}) }) }),
  startHybrid: (body: { narrationId: string; title?: string; instruction?: string; hybrid: { talking: { on?: boolean; count: number; minSec?: number; maxSec?: number }; broll: { on: boolean; faceBg?: boolean; cardShare?: number }; stick: { on?: boolean; hook?: boolean; maxScenes: number } }; media?: Array<{ uploadId: string; note: string }>; director?: DirectorBody; guide?: boolean | 'auto' }) =>
    request<{ projectId: string }>('/api/stick/hybrid', { method: 'POST', body: JSON.stringify(body) }),
  clinicDoctors: (account?: string) => request<{ doctors: ClinicDoctorOption[] }>(`/api/stick/doctors${account ? `?as=${encodeURIComponent(account)}` : ''}`),
  doctorForScript: (script: { title: string; lines: string[] }) => request<{ doctor: string | null }>('/api/stick/doctor', { method: 'POST', body: JSON.stringify(script) }),
  stickVoices: () => request<{ voices: Array<{ id: string; script: StickScript; at: number }> }>('/api/stick/voices'),
  narration: (jobId: string) => request<{ job: NarrationJob; url?: string }>(`/api/stick/narrate/${jobId}`),
  renderStick: (id: string, draft: StickDraft) => request<{ render: StickRender }>(`/api/projects/${id}/stick/render`, { method: 'POST', body: JSON.stringify(draft) }),
  talkingHeadLooks: () => request<{ dir: string; defaultPrompt: string; looks: Array<{ name: string }> }>('/api/talking-head/looks'),
  generateTalkingHead: (body: { look: string; audioUploadId?: string; narrationJobId?: string; prompt?: string; audioScale?: number; workspaceId?: string; projectName?: string }) => request<{ job: { id: string; state: 'running' | 'ready' | 'failed'; stage: string; projectId?: string; error?: string } }>('/api/talking-head/generate', { method: 'POST', body: JSON.stringify(body) }),
  talkingHeadJob: (jobId: string) => request<{ job: { id: string; state: 'running' | 'ready' | 'failed'; stage: string; projectId?: string; error?: string } }>(`/api/talking-head/${jobId}`),
  /** Re-edit a finished camera reel as "face + pictures" (her checked talk is kept). */
  faceStyleReel: (id: string, body: { face: 'none' | 'less' | 'half' | 'more'; sticks: number; faceBg: boolean; cards: 'few' | 'half' | 'many' }) => request<AutoJob>(`/api/projects/${id}/auto/face-style`, { method: 'POST', body: JSON.stringify(body) }),
  startAuto: (id: string, options: AutoOptions) => request<AutoJob>(`/api/projects/${id}/auto`, { method: 'POST', body: JSON.stringify(options) }),
  autoStatus: (id: string) => request<AutoJob>(`/api/projects/${id}/auto`),
  /** "Tell the director": a spoken note written down as directions. */
  directorVoiceNote: (uploadId: string) => request<{ text: string }>('/api/director/voice-note', { method: 'POST', body: JSON.stringify({ uploadId }) }),
  reviewAuto: (id: string, body: { action: 'continue' | 'redo' | 'reorder'; keepRanges?: KeepRange[]; notes?: string; clipIds?: string[]; director?: DirectorBody }) => request<{ ok: boolean }>(`/api/projects/${id}/auto/review`, { method: 'POST', body: JSON.stringify(body) }),
  remakePackage: (id: string, notes?: string) => request<AutoJob>(`/api/projects/${id}/auto/package`, { method: 'POST', body: JSON.stringify({ notes }) }),
  editPackage: (id: string, edit: PackageEdit) => request<AutoJob>(`/api/projects/${id}/auto/package`, { method: 'PUT', body: JSON.stringify(edit) }),
  addCover: (id: string, coverStyle: 'side' | 'split' | 'post') => request<{ started: boolean }>(`/api/projects/${id}/auto/add-cover`, { method: 'POST', body: JSON.stringify({ remake: true, coverStyle, background: true, thumbnailOnly: true }) }),
  stopAuto: (id: string) => request<AutoJob>(`/api/projects/${id}/auto/stop`, { method: 'POST' }),
  reelScenes: (id: string) => request<{ scenes: ReelScene[] }>(`/api/projects/${id}/auto/scenes`),
  /** "Edit video" (server/reel-edit.ts): the reel's talk, keep decision and pictures; editable false says why not. */
  reelEditor: (id: string) => request<ReelEditor>(`/api/projects/${encodeURIComponent(id)}/auto/editor`),
  saveReelEdit: (id: string, body: { version: number; keep: Array<[number, number]>; pictures: Record<string, boolean>; normal?: boolean; texts?: Record<number, string>; adds?: EditorAdd[] }) =>
    request<AutoJob>(`/api/projects/${encodeURIComponent(id)}/auto/editor`, { method: 'POST', body: JSON.stringify(body) }),
  addEditorMedia: (id: string, uploadId: string) => request<{ item: EditorMediaItem }>(`/api/projects/${encodeURIComponent(id)}/auto/editor/media`, { method: 'POST', body: JSON.stringify({ uploadId }) }),
  editorFrameUrl: (id: string, from: 'reel' | 'source', at: number) => `/api/projects/${encodeURIComponent(id)}/auto/editor/frame?from=${from}&at=${Math.max(0, Math.round(at * 10) / 10)}`,
  mediaFrameUrl: (id: string, mediaId: string, at: number) => `/api/projects/${encodeURIComponent(id)}/auto/editor/frame?from=media&media=${encodeURIComponent(mediaId)}&at=${Math.max(0, Math.round(at * 10) / 10)}`,
  reelClips: (id: string) => request<ReelClips>(`/api/projects/${encodeURIComponent(id)}/auto/clips`),
  saveReelClips: (id: string, body: { version: number; clipVersion: number; timeline?: ClipTimeline; reset?: boolean; normal?: boolean }) =>
    request<AutoJob>(`/api/projects/${encodeURIComponent(id)}/auto/clips`, { method: 'POST', body: JSON.stringify(body) }),
  reelFeedback: (id: string, comment: string) => request<FeedbackPlan>(`/api/projects/${id}/auto/feedback`, { method: 'POST', body: JSON.stringify({ comment }) }),
  applyFeedback: (id: string) => request<AutoJob>(`/api/projects/${id}/auto/feedback/apply`, { method: 'POST', body: '{}' }),
  reelBeats: (id: string) => request<{ beats: ReelBeat[]; own: OwnItem[] }>(`/api/projects/${id}/auto/beats`),
  addReelMedia: (id: string, uploadId: string) => request<{ item: OwnItem }>(`/api/projects/${id}/auto/own`, { method: 'POST', body: JSON.stringify({ uploadId }) }),
  redoBeats: (id: string, changes: BeatChange[]) => request<AutoJob>(`/api/projects/${id}/auto/beats/redo`, { method: 'POST', body: JSON.stringify({ changes }) }),
  stickThumbnailPhoto: (id: string, uploadId: string, restyle: boolean, note?: string) => request<{ thumbnail: StickThumb }>(`/api/projects/${id}/stick/thumbnail/photo`, { method: 'POST', body: JSON.stringify({ uploadId, restyle, note }) }),
  redoScenes: (id: string, changes: Array<{ id: string; action: SceneAction; note?: string }>) => request<AutoJob>(`/api/projects/${id}/auto/scenes/redo`, { method: 'POST', body: JSON.stringify({ changes }) }),
  /** brollShare (with "broll-plan"): percent of the reel as B-roll; 0 = the usual amount. */
  /** A miniature story: change its plan by the owner's note; only what the note asks for is made again. */
  fixMiniature: (id: string, note: string) => request<AutoJob>(`/api/projects/${id}/auto/redo`, { method: 'POST', body: JSON.stringify({ from: 'hybrid-plan', note }) }),
  redoAuto: (id: string, from: string, brollShare?: number, freshPictures?: boolean) => request<AutoJob>(`/api/projects/${id}/auto/redo`, { method: 'POST', body: JSON.stringify({ from, ...(brollShare !== undefined ? { brollShare } : {}), ...(freshPictures ? { freshPictures: true } : {}) }) }),
  status: () => request<SystemStatus>('/api/system/status'),
  settings: () => request<SystemStatus>('/api/settings'),
  agyModels: () => request<{ models: ModelOption[] }>('/api/models/agy'),
  codexModels: () => request<{ models: ModelOption[] }>('/api/models/codex'),
  saveSettings: (body: Record<string, string>) => request<SystemStatus>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),

  listProjects: () => request<Project[]>('/api/projects'),
  /** The phone's reel list in pages: one account (the owner picks it), one group, 20 at a time, with counts (server/reel-list.ts). */
  /** One reel's row, as in the reel list: name, account and posted state. */
  reelRow: (id: string) => request<ListedReel>(`/api/projects/${encodeURIComponent(id)}/row`),
  keepMedia: (id: string, keep: boolean) => request<{ keepMedia: boolean }>(`/api/projects/${encodeURIComponent(id)}/keep-media`, { method: 'POST', body: JSON.stringify({ keep }) }),
  reels: (query: { account?: string; group: ReelGroup; cursor?: string; limit?: number }) => request<ReelPage>(`/api/reels?${new URLSearchParams({
    group: query.group, ...(query.account ? { account: query.account } : {}), ...(query.cursor ? { cursor: query.cursor } : {}), ...(query.limit ? { limit: String(query.limit) } : {}) })}`),
  /** Owner: how many reels each account has and how many need the owner (the account switch). */
  reelAccounts: () => request<{ accounts: Record<string, { reels: number; needs: number; turn: number; problem: number }> }>('/api/reels/accounts'),
  selectProject: (uploadIds?: string[], auto?: boolean, workspaceId?: string, narrated?: boolean) => request<Project>('/api/projects/select', { method: 'POST', body: JSON.stringify({ uploadIds, auto, workspaceId, ...(narrated ? { narrated } : {}) }) }),
  openProject: (id: string) => request<ProjectSnapshot>(`/api/projects/${id}/open`, { method: 'POST' }),
  renameProject: (id: string, name: string) => request<Project>(`/api/projects/${id}/meta`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteProject: (id: string) => request<{ deleted: boolean; id: string }>(`/api/projects/${id}`, { method: 'DELETE' }),
  relinkProject: (id: string, uploadIds?: string[]) => request<Project>(`/api/projects/${id}/relink`, { method: 'POST', body: JSON.stringify({ uploadIds }) }),
  addProjectClips: (id: string, uploadIds?: string[]) => request<Project>(`/api/projects/${id}/clips`, { method: 'POST', body: JSON.stringify({ uploadIds }) }),
  reorderProjectClips: (id: string, clipIds: string[]) => request<Project>(`/api/projects/${id}/clips/order`, { method: 'PUT', body: JSON.stringify({ clipIds }) }),
  removeProjectClip: (id: string, clipId: string) => request<Project>(`/api/projects/${id}/clips/${clipId}`, { method: 'DELETE' }),

  prepare: (id: string) => request<{ proxyUrl: string; proxy: { width: number; height: number; fps: number; hardware: boolean } }>(`/api/projects/${id}/prepare`, { method: 'POST' }),
  transcribe: (id: string) => request<{ transcript: { text?: string; words: Word[] }; edl: Edl }>(`/api/projects/${id}/transcribe`, { method: 'POST' }),
  clean: (id: string, intensity: CleanIntensity, targetDurationSec?: number) => request<Edl>(`/api/projects/${id}/clean`, { method: 'POST', body: JSON.stringify({ intensity, targetDurationSec }) }),
  setEdl: (id: string, keepRanges: KeepRange[]) => request<Edl>(`/api/projects/${id}/edl`, { method: 'PUT', body: JSON.stringify({ keepRanges }) }),
  planBroll: (id: string, settings: Partial<BrollPlanSettings>) => request<{ plan: BrollPlan; transcript: { text?: string; words: Word[] }; edl: Edl }>(`/api/projects/${id}/broll/plan`, { method: 'POST', body: JSON.stringify({ settings: { ...settings, displayTemplate: undefined } }) }),
  getBroll: (id: string) => request<BrollPlan>(`/api/projects/${id}/broll`),
  motionSounds: () => request<{ sounds: MotionSound[]; emotions: Emotion[] }>('/api/motion-sounds'),
  motionSoundUrl: (id: string) => `/api/motion-sounds/${encodeURIComponent(id)}/audio`,
  motionTemplates: () => request<{ templates: MotionTemplate[] }>('/api/motion-templates'),
  uploadMotionTemplate: async (file: File, name: string, notes: string): Promise<MotionTemplate> => {
    const response = await fetch(`/api/motion-templates?fileName=${encodeURIComponent(file.name)}&name=${encodeURIComponent(name)}&notes=${encodeURIComponent(notes)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Template upload failed (${response.status})`);
    return body as MotionTemplate;
  },
  updateMotionTemplate: (id: string, patch: { name?: string; notes?: string }) => request<MotionTemplate>(`/api/motion-templates/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteMotionTemplate: (id: string) => request<{ deleted: boolean }>(`/api/motion-templates/${id}`, { method: 'DELETE' }),
  motionTemplateImageUrl: (id: string) => `/api/motion-templates/${id}/image`,
  getMotion: async (id: string): Promise<MotionPlan | null> => {
    const response = await fetch(`/api/projects/${id}/motion`);
    if (response.status === 404) return null;
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
    return body as MotionPlan;
  },
  planMotion: (id: string, settings: Partial<MotionSettings>) => request<MotionPlan>(`/api/projects/${id}/motion/plan`, { method: 'POST', body: JSON.stringify({ settings }) }),
  planEmotionSounds: (id: string, settings: Partial<MotionSettings>) => request<MotionPlan>(`/api/projects/${id}/motion/sfx/plan`, { method: 'POST', body: JSON.stringify({ settings }) }),
  addEmotionCue: (id: string, cue: { emotion: EmotionId; soundId?: string; intensity?: SoundIntensity; sourceTime: number }) => request<EmotionCue>(`/api/projects/${id}/motion/sfx`, { method: 'POST', body: JSON.stringify(cue) }),
  updateEmotionCue: (id: string, cueId: string, patch: EmotionCuePatch) => request<EmotionCue>(`/api/projects/${id}/motion/sfx/${cueId}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteEmotionCue: (id: string, cueId: string) => request<MotionPlan>(`/api/projects/${id}/motion/sfx/${cueId}`, { method: 'DELETE' }),
  updateMotionSettings: (id: string, patch: Partial<MotionSettings>) => request<MotionPlan>(`/api/projects/${id}/motion/settings`, { method: 'PUT', body: JSON.stringify(patch) }),
  updateMotionScene: (id: string, sceneId: string, patch: MotionScenePatch) => request<MotionScene>(`/api/projects/${id}/motion/scenes/${sceneId}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteMotionScene: (id: string, sceneId: string) => request<MotionPlan>(`/api/projects/${id}/motion/scenes/${sceneId}`, { method: 'DELETE' }),
  generateMotionScene: (id: string, sceneId: string, options: { regenerateCode?: boolean; comment?: string } = {}) => request<MotionScene>(`/api/projects/${id}/motion/scenes/${sceneId}/generate`, { method: 'POST', body: JSON.stringify(options) }),
  stopMotionRender: (id: string, sceneId?: string) => request<{ stopped: number }>(`/api/projects/${id}/motion/stop`, { method: 'POST', body: JSON.stringify({ sceneId }) }),
  motionVideoUrl: (id: string, sceneId: string, version?: string) => `/api/projects/${id}/motion/scenes/${sceneId}/video${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  getEditorProject: <T = unknown>(id: string) => request<{ project: T | null }>(`/api/projects/${id}/editor-project`),
  editorMedia: (id: string) => request<{ media: EditorMediaEntry[] }>(`/api/projects/${id}/editor/media`),
  editorMediaUrl: (id: string, mediaId: string) => `/api/projects/${encodeURIComponent(id)}/editor/media/${encodeURIComponent(mediaId)}`,
  saveEditorProject: <T = unknown>(id: string, project: T) => request<{ project: T; savedAt: string }>(`/api/projects/${id}/editor-project`, { method: 'PUT', body: JSON.stringify({ project }) }),
  editorBaseVideoUrl: (id: string, version?: string) => `/api/projects/${id}/editor/base-video${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  editorBaseClipUrl: (id: string, clipId: string, version?: string) => `/api/projects/${id}/editor/base-clips/${encodeURIComponent(clipId)}${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  getThumbnail: (id: string) => request<ThumbnailState>(`/api/projects/${id}/thumbnail`),
  selectThumbnailReferences: (id: string, uploadIds?: string[]) => request<ThumbnailState>(`/api/projects/${id}/thumbnail/references`, { method: 'POST', body: JSON.stringify({ uploadIds }) }),
  generateThumbnail: (id: string, hook?: string) => request<ThumbnailState>(`/api/projects/${id}/thumbnail/generate`, { method: 'POST', body: JSON.stringify({ hook }) }),
  thumbnailImageUrl: (id: string, version?: string) => `/api/projects/${id}/thumbnail/image${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  thumbnailReferenceUrl: (id: string, referenceId: string, version?: string) => `/api/projects/${id}/thumbnail/references/${encodeURIComponent(referenceId)}${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  updateBrollSettings: (id: string, patch: { provider?: ImageProvider; imageModel?: string; planningProvider?: TextProvider; planningModel?: string; videoPromptProvider?: TextProvider | ''; videoPromptModel?: string; videoProvider?: VideoProvider; returnVideoWithAudio?: boolean }) => request<BrollPlan>(`/api/projects/${id}/broll/settings`, { method: 'PUT', body: JSON.stringify(patch) }),
  updateBrollScene: (id: string, sceneId: string, patch: { title?: string; imagePrompt?: string; videoPrompt?: string; sourceStart?: number; sourceEnd?: number; enabled?: boolean; displayTemplate?: BrollDisplayTemplate | 'default'; assetAspectRatio?: BrollAssetAspectRatio }) => request<BrollScene>(`/api/projects/${id}/broll/scenes/${sceneId}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteBrollScene: (id: string, sceneId: string) => request<BrollPlan>(`/api/projects/${id}/broll/scenes/${sceneId}`, { method: 'DELETE' }),
  generateBrollScene: (id: string, sceneId: string, regenerationComment?: string) => request<{ scene: BrollScene; imageUrl: string }>(`/api/projects/${id}/broll/scenes/${sceneId}/generate`, { method: 'POST', body: JSON.stringify({ regenerationComment }) }),
  importBrollImage: (id: string, sceneId: string, uploadIds?: string[]) => request<{ scene: BrollScene; imageUrl: string }>(`/api/projects/${id}/broll/scenes/${sceneId}/manual-image`, { method: 'POST', body: JSON.stringify({ uploadIds }) }),
  importBrollVideo: (id: string, sceneId: string, uploadIds?: string[]) => request<{ scene: BrollScene; videoUrl: string }>(`/api/projects/${id}/broll/scenes/${sceneId}/manual-video`, { method: 'POST', body: JSON.stringify({ uploadIds }) }),
  fixBrollSceneForMeta: (id: string, sceneId: string) => request<BrollScene>(`/api/projects/${id}/broll/scenes/${sceneId}/fix-meta`, { method: 'POST' }),
  createBrollVideoPrompt: (id: string, sceneId: string) => request<BrollScene>(`/api/projects/${id}/broll/scenes/${sceneId}/video-prompt`, { method: 'POST' }),
  setBrollStillEffect: (id: string, sceneId: string, effect: StillEffect | 'ai') => request<BrollScene>(`/api/projects/${id}/broll/scenes/${sceneId}/still-effect`, { method: 'POST', body: JSON.stringify({ effect }) }),
  createBrollVideo: (id: string, sceneId: string, regenerationComment?: string) => request<{ scene: BrollScene; videoUrl: string }>(`/api/projects/${id}/broll/scenes/${sceneId}/video`, { method: 'POST', body: JSON.stringify({ regenerationComment }) }),
  syncGoogleFlow: (id: string) => request<{ plan: BrollPlan; unmatched: GoogleFlowCatalogVideo[] }>(`/api/projects/${id}/broll/google-flow/sync`, { method: 'POST' }),
  assignGoogleFlowVideo: (id: string, sceneId: string, mediaId: string) => request<{ scene: BrollScene; videoUrl: string }>(`/api/projects/${id}/broll/google-flow/assign`, { method: 'POST', body: JSON.stringify({ sceneId, mediaId }) }),
  previewBrollScene: (id: string, sceneId: string) => request<{ previewUrl: string; duration: number; cached: boolean }>(`/api/projects/${id}/broll/scenes/${sceneId}/preview`, { method: 'POST' }),
  brollImageUrl: (id: string, sceneId: string, version?: string) => `/api/projects/${id}/broll/scenes/${sceneId}/image${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  brollVideoUrl: (id: string, sceneId: string, version?: string) => `/api/projects/${id}/broll/scenes/${sceneId}/video${version ? `?v=${encodeURIComponent(version)}` : ''}`,
  presenterMatteStatus: (id: string) => request<PresenterMatteStatus>(`/api/projects/${id}/presenter-matte`),
  preparePresenterMatte: (id: string) => request<PresenterMatteStatus>(`/api/projects/${id}/presenter-matte`, { method: 'POST' }),
  exportBrollAssets: (id: string) => request<{ destination: string; sceneCount: number }>(`/api/projects/${id}/broll/export-assets`, { method: 'POST' }),
  exportProjectZip: (id: string, options: ProjectExportOptions) => request<ProjectZipExportResult>(`/api/projects/${id}/export-project-zip`, { method: 'POST', body: JSON.stringify({ options }) }),
  exportEditorVideo: (id: string, mode: 'fast' | 'quality') => request<{ started: boolean; outputPath: string; encoder: string; hardware: boolean; editorTimeline: boolean }>(`/api/projects/${id}/editor/export-video`, { method: 'POST', body: JSON.stringify({ mode }) }),
  exportBrollVideo: (id: string, mode: 'fast' | 'quality') => request<{ started: boolean; outputPath: string; encoder: string; hardware: boolean; targetBitRate: number; brollScenes: number; presenterMatte?: boolean; checkpoints?: number }>(`/api/projects/${id}/broll/export-video`, { method: 'POST', body: JSON.stringify({ mode }) }),
  exportVideo: (id: string, mode: 'fast' | 'quality') => request<{ started: boolean; outputPath: string; encoder: string; hardware: boolean; targetBitRate: number }>(`/api/projects/${id}/export`, { method: 'POST', body: JSON.stringify({ mode }) }),
  exportStatus: (id: string) => request<ExportStatus>(`/api/projects/${id}/export-status`),
  stopExport: (id: string) => request<{ stopping: boolean; resumable: boolean }>(`/api/projects/${id}/export-stop`, { method: 'POST' }),
};

export type CodexUsage = {
  now: { usedPercent: number; windowMins: number; resetsAt: number; plan?: string } | null; planUsd: number; apiImageUsd: number;
  allTime: { images: number; failed: number; batches: number }; thisWeek: { images: number };
  measured: { images: number; percent: number; perImage?: number; perWeek?: number; perMonth?: number; planUsdPerImage?: number; apiUsdPerMonthSame?: number };
  byTask: Record<string, number>; byAccount: Record<string, number>;
};
