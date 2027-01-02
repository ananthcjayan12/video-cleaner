import { fingerprint, inspectExport, notes as briefNotes, overlayTimeline, renderKey, stylePhrases } from './creative-director.js';
import { playableKey, reviewAnswer } from './review-video.js';
import { stoppable } from './child-stop.js'; // first: ties the programs a reel starts to its Stop button
import { makeHybridPictures } from './hybrid-pictures.js';
import { listThumb, thumbWidth } from './list-thumb.js';
import { checkTimeline, clipLength, isUntouched, joinArgs, layoutClips, mergeRuns, scaleTimeline, segmentArgs, textsAss, transitionSeconds, type ClipTimeline, type MediaInfo as ClipMediaInfo, type TimelineClip } from './reel-clips.js';
import { checkAdds, checkKeep, checkPictures, checkTexts, splitMoment, type EditAdd, cutPlayRanges, cutWords, flagsToIndexRanges, cutPieces, keepSpans, keptFlags, remapMoment, remapTime, spansSeconds, type CutPiece } from './reel-edit.js';
import { LONG_CLIP, askGemini, prepareOwnMedia } from './own-media-prep.js';
import { cleanupStep, getFile, hasObject, linkFor, loadR2, nightlyBackup, putFile, reelMediaToKeep, removeReelMedia, UNPOSTED_DAYS, NOTICE_DAYS, LOW_FREE_BYTES, TARGET_FREE_BYTES, ALERT_FREE_BYTES } from './media-store.js';
import { freeBytes, sweepLeftovers, sweepReelScratch } from './disk-upkeep.js';
import { PACK_NAMES, SCENES, addClip, asOwnMedia, checkPrompt, cleanCheck, faceCountWithClips, filmNext, loadIndex, packsFor, pickCandidates, recordUses, referenceFile, referencePrompt, removeClip, sampleFile, samplePrompt, saveIndex, sceneByCode, type Scene } from './clip-library.js';
import { needsYou, reelBucket, reelPage, REEL_GROUPS, type ListedReel, type ReelGroup } from './reel-list.js';
import { PLAN_GROUPS, planTopicsPage, planVideoTypes, type PlanGroup } from './plan-topics.js';
import { ensureTalkPhoto, talkPhotoPath, talkPhotoPersona } from './talk-photo.js';
import { ANANTHU, ATHIRA, POOJA, availablePoses, CAMERA_POSE, cameraPoseChoice, cameraPosePrompt, ownPhotoPosePrompt, cleanHeadline, composeStickThumbnail, JITHU, makeThumbIcons, nextThumbLook, personaLooks, personaPoseDir, planStickThumbnail, stickScriptText, THUMB_LOOKS, type StickThumbText, type ThumbIcon, type ThumbLook, type ThumbPersona, type ThumbPlan } from './stick-thumbnail.js';
import { listStickFacePacks, loadStickDraft, makeStickDraft, stickBeatCues, renderStickRanges, renderStickReel, saveStickDraft, STICK_THEMES, stickAssetsDir, stickMusicPath, validateStickDraft, type StickDraft, type StickRender } from './stick-reel.js';
import { CLAUDE_PLAN_PROVIDERS, CODEX_STAND_IN_MODEL, FLOW_MODELS, PIPELINES, PROVIDER_INFO, STEPS, STEP_DEFAULTS, claudeFreeSetting, claudeApiSetting, claudeCliToApi, type ClaudeApi, healthState, isLimitError, stillNeedsClaude, swapClaude, type ClaudeOff, loadStepHealth, modelFacts, reportStep, stepById, type StepEngine, type StepSetting } from './pipelines.js';
import { addToCast, beatSourceSpans, keptWords, castDir, castReferencePrompt, cutawayFlowPrompt, cutawaySwitchesFrom, BREAKS_WORLD, KEYFRAME_CHECK, REWRITE_SCHEMA, rewriteBeatPrompt, fitClip, fitFilter, flowMotion, flowSeconds, keyframePrompt, loadCast, loadCutawayPlan, placeCutaways, planCutaways, saveCutawayPlan, type CutawayBeat, type CutawayPlan } from './cutaways.js';
import { planDuoReelWithAi, planStickReelWithAi } from './stick-planner.js';
import { makeStickPictures } from './stick-pictures.js';
import { chooseDoctor, clinicDoctors, readDoctor, saveDoctor, studioAs, type ClinicDoctor } from './clinic-doctors.js';
import { clinicSetupRoutes } from './clinic-setup-routes.js';
import { isClinicPersona, loadClinicPersona } from './clinic-thumbs.js';
import { cleanDuoLines, loadCinemaCast, makeDuoDialogue, writeDuoScript } from './stick-duo.js';
import { cleanReelUrl, fetchReelSource, newSourceJob, sourceBrief, sourceFromBody, sourceJobs, type ReelSource } from './stick-source.js';
import { createShareKey, findShareKey, firstLink, isUsageLimit, loadShares, retryTime, saveShare, shareFile, shareKeyFor, shareProblem, shareReply, sharedText, SHARES_PER_DAY, sharesToday, sweepShares, ThinkingLane, type Share } from './share.js';
import { buildBrief, loadContentPlan, PLAN_SECONDS, updatePlanItem, VIDEO_TYPES } from './content-plan.js';
import { ensureMentorToken, loadMentorRuleList, loadMentorRules, mentorConcept, mentorTokenMatches } from './mentor-rules.js';
import { mentorCard, type MentorCard } from './mentor-card.js';
import { APPROVED_GRACE_MS, APPROVED_TRIES, approvedStartAt, CLARITY_REPAIR_TRIES, clarityRepairDue, clarityRepairNote, filmAiDue, isNight, NIGHT_PARALLEL, NIGHT_SUMMARY_AT, nightBatchUntil, nightCandidate, nightSummary, approvedStep, autoReelRequest, canRemake, isStickSkit, lateAlertDue, limitWait, mentorWriteDecision, stickSkitRequest, clockLabel, DEFAULT_POST_TIME, indiaSlot, nextSlot, nextStep, oldRules, postMoment, postsAsTrial, queueOrder, requeue, rewriteWait, type AutopilotRecord, type QueueItem } from './mentor-autopilot.js';
import { askedCard, checkConcept, verdictFrom, type MentorCheck } from './mentor-check.js';
import { filmAlert, filmAlertText, filmOverdue, filmsIt, quietHours, sortWeek, type WeekItem, type WeekStage } from './mentor-week.js';
import { accountFacePack, BUSINESS_AI_STYLE, checkScriptPromise, CLARITY_HOLD_LINES, dropLeadingLabels, lengthRange, plannedNumbers, speakerRate, recentVoiceLines, writeCheckedScript, type ScriptVoice, isJithuStudio, type ScriptReelKind, DEFAULT_SCRIPT_ENGINE, loadStudioSettings, type StudioAccount, STUDIO_VOICES, speaksWithEleven, narrateScript, narrationJobs, newNarrationJob, previewVoice, saveStudioSettings, SPEAKER, writeStickScript, type NarrationJob, type StickScript } from './stick-narration.js';
import { loadCodexBatches, readCodexUsage, summarizeCodexUsage } from './codex-usage.js';
import { DEFAULT_TALKING_HEAD_PROMPT, findModalBin, generateTalkingHead, listTalkingHeadLooks, looksDir, moodLook, newTalkingHeadJob, renderTalkingSlices, resolveTalkingHeadLook, talkingHeadJobs } from './talking-head.js';
import { FaceBatch, FACE_LEAD_MS, facesAhead } from './face-batch.js';
import { configureModalPool, ModalPool, type ModalAccountRecord } from './modal-accounts.js';
import { convertToClone, FIRM_VOICE_FILTER } from './voice-clone.js';
import { sharedMediaRoutes } from './shared-media.js';
import { pickOwnClipStarts } from './own-clip-timing.js';
import { applyBeatChanges, beatRows, type BeatChange, type BeatTo } from './hybrid-beat-edit.js';
import { protectedNames } from './real-people.js';
import { hybridSwitchesFrom, loadHybridPlan, missingPictures, PICTURE_RETRY_WAITS, reelNeedsLook, planHybridReel, saveHybridPlan, stickOffset, stickRenderRanges, type HybridPlan, type HybridSegment, type HybridSwitches, type OwnMedia, type StickRange } from './hybrid-reel.js';
import { EMOTIONS } from './emotion-sfx.js';
import { MOTION_SOUNDS, motionSoundPath } from './motion-sfx.js';
import { colorVideoFilter } from './color.js';
import { anchorLibrary, archivePlanPictures, libraryForDirector, pictureLibrary, reuseLibraryPictures } from './picture-library.js';
import { addNode, computersView, configureHub, loadRegistry, machineInfo, NodeLostError, nodeInfo, nodeName, nodeRoutes, pool as renderPool, remadeBy, renderChoices, runOnNode, toReal, toVirtual, updateRegistry, type Roots } from './nodes.js';
import { startNodeAgent, type TaskHandler } from './node-agent.js';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { constants as fsConstants, promises as fs, readFileSync } from 'node:fs';
import { loadEditorMedia, importEditorMedia, resolveEditorMedia, type EditorMediaKind } from './editor-media.js';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import express from 'express';
import dotenv from 'dotenv';
import {
  BROLL_DISPLAY_TEMPLATES,
  buildBrollOverlayFilter,
  createBrollPlan,
  createVideoPrompt,
  deleteBrollScene,
  displayTemplateNeedsPresenterMatte,
  generateBrollImage,
  generateBrollImagesWithChatGpt,
  fixSceneForMetaPolicy,
  generateBrollVideoWithGoogleFlow,
  generateBrollVideoWithGrokCli,
  generateBrollVideoWithMagnific,
  importBrollImage,
  importBrollVideo,
  listGoogleFlowProjectVideos,
  loadBrollPlan,
  saveBrollPlan,
  planNeedsPresenterMatte,
  resolveMagnificVideoConfig,
  normalizeImage,
  setStillEffect,
  updateBrollScene,
  updateBrollSettings,
  type BrollDisplayTemplate,
  type BrollPlan,
  type BrollScene,
  type BrollPlanSettings,
  type ImageProvider,
  type VideoProvider,
  CODEX_IMAGE_EFFORT, CODEX_IMAGE_MODEL, setCodexImageDefaults, brollShareSettings, generateWithAgentCli, type ImageProviderConfig,
} from './broll.js';
import {
  addEmotionCue,
  createMotionPlan,
  deleteEmotionCue,
  deleteMotionScene,
  emptyMotionPlan,
  generateMotionScene,
  loadMotionPlan,
  normalizeMotionSettings,
  planEmotionSounds,
  saveMotionPlan,
  updateEmotionCue,
  updateMotionScene,
  updateMotionSettings,
  type MotionPlan,
  type MotionScenePatch,
  type MotionSettings,
} from './motion.js';
import { addMotionTemplate, deleteMotionTemplate, listMotionTemplates, motionTemplatePath, MOTION_TEMPLATE_MIME, updateMotionTemplate } from './motion-templates.js';
import { ensurePresenterMatte, mattingSystemStatus, presenterMatteStatus, resolvePythonBin, type PresenterMatteSpecInput } from './presenter.js';
import { exportProjectZip, normalizeProjectExportOptions } from './project-export.js';
import { buildEditorRender } from './editor-render.js';
import { formatMetaFinding, metaTextGuidelinesPrompt, scanMetaText } from './meta-guidelines.js';
import { availableAgyModels, availableCodexModels, DEFAULT_ANTHROPIC_MODEL, generateStructuredText, listProviderModels, setClaudeViaApi, type ModelKind, TEXT_PROVIDERS, type TextModelChoice, type TextProvider } from './text-models.js';
import { findClaims } from './claims.js';
import { REEL_MUSIC, addReelSound, mixReelSound, reelSoundPlan, scaleSoundPlan, soundPlanPath, type ReelSoundCue, type ReelSoundInputs, type ReelSoundPlan } from './reel-sound.js';
import { defaultMusic, directMusic, drawMusicBed, musicDir, rememberTracks, timeMusic, type MusicBed } from './music-director.js';
import { loadReelMotion, pdfWindow, planReelMotion, timeTheMotion, type HybridVisual } from './reel-motion.js';
import { loadBrandTheme, loadFreebies, loadMascots } from './brand-theme.js';
import { clipSections, clipSectionsPrompt, keepEveryClip, reorderWords } from './clip-order.js';
import { loadBrandOutro, makeBrandOutro } from './brand-outro.js';
import { brandFile, brandStatus, CARICATURE_CLIPS, caricatureDir, caricatureKeyframePrompt, caricatureReferencePrompt, defaultFlowAccount, flowPrompt, flowUpload, loadClinic, logoColours, markInterruptedJob, plateAccent, portraitPoses, portraitPrompt, removeFile, STICK_FACE_EXPRESSIONS, stickFacePrompt, sampleCoverText, saveDetails, saveUpload, setupDir, startBrandJob, themeFromColour, writeMascotLibrary, type UploadKind as BrandUploadKind } from './brand-setup.js';
import { brandDir } from './brand-theme.js';
import { accountHashtags, fitCaption, keywordNote, postRules } from './account-hashtags.js';
import { isolateReelVoice, restorePlainVoice } from './voice-isolation.js';
import { appendOutroAt, extendSpeakerVideo, patchReelEnd, rebuildRawVoice, truncateWav, voiceEndAt } from './reel-ending.js';
import { COVER_SECONDS, allowedCoverStyle, clinicCoverStyle, coverFile, coverRequest, isCoverStyle, isFaceStyle, pickCoverFace, planCoverText, portraitRequest, randomPortrait, type CoverStyle } from './reel-cover.js';
/** Where the speaker sits in a split screen; must match SPLIT_BOX in remotion/captions/src/Graphics.tsx. */
const SPLIT_BOX = { x: 40, y: 942, w: 1000, h: 828 };
import { NICHE_PACKS, nichePack, packLook, packPreview, packWriterNotes } from './niche-packs.js';
import { isExpertNiche, nicheValue, weeklyIdeas, IDEAS, NICHES } from './ideas.js';
import { addSubscriber, loadSubscribers, notify, notifyShare, removeSubscriber, vapidKeys } from './push.js';
import { confirmAiLabel, confirmTrial, hashtagLine, reelMadeWithAi, instagramTrialValue, normalizeInstagramHandle, postPilotOrigin, PostPilotClient, postView, reelTitle, scheduleTimeValue, youtubeDescription, youtubePostView, youtubePrivacyValue, youtubeTitle, type InstagramPost, type InstagramStats, type PostInput, type YouTubePost, type YouTubePostInput, type YouTubeQuota, type YouTubeStats, type InstagramTrial, canSendAgain, resendAt, RESEND_TRIES, type PostPilotPost } from './postpilot.js';
import { socialDashboard } from './social-dashboard.js';
import { currentProfile, moveUsage, readUsage, recordUsage, runWithUsage, sidecarUsageFile, summarizeUsage, usageContext, usageFile, withTask, type EngineProfile } from './usage.js';
import { buildGuide, contentFile, createGuide, guideDir, listGuides, loadGuide, markInterruptedGuides, pageFile, pdfFile, publishGuide, runGuideSession, saveGuide, SITE_URL as GUIDE_SITE_URL, type Guide } from './free-guides.js';
import { openPassword } from './member-passwords.js';
import { addExtraReels, limitThisMonth, addMember, allowedProfiles, createWorkspace, effectiveProfile, loadWorkspaces, memberAuth, memberRoute, normalizeUsername, PERSONAL_WORKSPACE, reelsThisMonth, removeMember, REEL_SPEEDS, reelSpeedValue, workspaceReelSpeed, saveWorkspaces, sessionUsername, updateWorkspace, type SessionUser, type Workspace } from './workspaces.js';
import { verifyAccessJwt } from './access.js';
import { deployHookRoute } from './deploy-hook.js';
import { cpuWork, draining, governor, reelLine, setDrain, startRenicer, waitWhileDraining, workLane } from './governor.js';
import { generateImagesCodexFirst } from './codex-first-images.js';
import { loadCast as loadMiniCast, makeMiniature, miniatureCaptionPrompt, miniScriptPrompt, miniScriptText, MINI_SCRIPT_SCHEMA, parseMiniScript, speakersOf, tidyMiniature, type MiniatureTools, type MiniPlan, type MiniScript, type MiniStep } from './miniature.js';
import { DEFAULT_PICTURES_ENGINE, generateChatGptImages, generateChatGptImagesHere, HOST_KIND, runBrowserSession, setChatGptRouter, type BrowserEngine, type ChatGptImageRequest } from './chatgpt-images.js';
import { checkCredentials, issueSession, loadAuth, LOGIN_PAGE, LoginLimiter, readCookie, SESSION_COOKIE, SESSION_DAYS, verifySession } from './auth.js';
import { cutOwnVideoPart, planOwnVideos, type OwnVideoPart } from './own-videos.js';
import { narrationPlaceholder, placeShots, planMontage, renderMontage, type MontageItem, type PlacedShot } from './montage.js';
import { guideDir as reelGuideDir, guideFileName, guidePdf, makeReelGuide, promisesFreebie, reelGuideFreebie } from './reel-guide.js';
import { FREEBIE_KEYWORD, pdfCommentAsk, pdfCommentScript } from './freebie.js';
import { guideContent, originalGuidePdf, publishReelGuide, publishedGuide, readOriginalGuide, saveOriginalGuide, useOriginalAsGuide, whoSlug } from './catalogue.js';
import { FEEDBACK_STEPS, feedbackFile, loadFeedbackPlan, planFeedback, withFeedbackNote } from './reel-feedback.js';
import { cleanDirectorText, directorImages, directorVideos, directorNotesPrompt, hasDirectorNotes, loadDirectorNotes, saveDirectorNotes, storeDirectorPictures, transcribeVoiceNote, MAX_DIRECTOR_PICTURES, type DirectorNotes } from './director-notes.js';
import { appendChunk, completedUploadPath, createUpload, readUpload, type UploadKind } from './uploads.js';
import { accountPaused, growthProfile, mentorAddress, reelFacts, setAccountPause, spokenLanguages, type AccountPauses } from './growth-profile.js';
import { answerBrief, applyBrief, briefConcept, briefWithoutFilming, captionNote, checkCaption, checkScript, pacedSpeed, readBrief, testMissed, type BriefCheck, type CreativeBrief, type ReelMode } from './creative-brief.js';
import { RequestLedger, requestIdFrom } from './mentor-requests.js';
import { loadYouTubeKit, makeYouTubeVersion, youtubeAutoDue, youtubeCaptionText, YouTubeVersionProblem } from './youtube-version.js';
import { editedTime, CAPTIONS_PUBLIC, AUTO_COMPOSITE_SCRIPT, AUTO_EDIT_SCRIPT, closingFollowAsk, keepIndexRanges, followAskLast, makePreviewVideo, warmCaptionRenderer, newAutoJob, placeBroll, REDO_FROM, renderTrip, resetStages, resetStagesFrom, renderCaptionLayer, renderMotionLayer, renderPdfScroll, AUTO_STAGES, renderThumbnail, runPython, type AutoJob, type AutoOptions, type AutoStageId, type EditRange, type ReelPackage, captionsReady } from './auto-reel.js';
import { buildPackagePrompt, buildStickCaptionPrompt, cleanPackage, cleanStickCaption, englishOnly, extractCandidateFrames, FRAME_COUNT, framePaths, hasMalayalam, PACKAGE_SCHEMA, STICK_CAPTION_SCHEMA } from './reel-package.js';
import { buildCaptionPhrases, type CaptionWordIn } from './captions.js';
import { buildCleanPrompt, cleanIntensityValue, keptDuration, targetDurationValue, targetFeedback, type CleanNotes } from './clean.js';
import { alignKnownScript, DEFAULT_GEMINI_STT_MODEL, sttProviderValue, transcribeAudio, type SttProvider } from './stt.js';
import { generateProjectThumbnail, loadThumbnailState, replaceThumbnailReferences, thumbnailImageFile, thumbnailReferenceFile, thumbnailStateView } from './thumbnail.js';
import {
  atomicWriteJson,
  clipAtTimelineTime,
  loadProjectDirectory,
  loadProjectSnapshot,
  projectClips,
  configureVideoDurationProbe,
  reconcileBrollFiles,
  resolveBrollAssetPath,
  saveProject,
  scanProjects,
  splitTimelineRange,
  summarizeProject,
  syncProjectTimeline,
  type KeepRange,
  type MediaProfile,
  type Project,
  type ProjectClip,
  type Word,
} from './project-store.js';

dotenv.config({ path: path.resolve('.env.local') });
dotenv.config({ path: path.resolve('.env') });

type LocalSettings = {
  /** Orchestration console: per-step engine + backup (server/pipelines.ts). */
  steps?: Record<string, StepSetting>;
  /** "Claude is out" switch: every Claude step on this computer runs on Codex until it is switched off (server/pipelines.ts). */
  claudeOff?: ClaudeOff;
  /** "Claude via API" switch: every Claude CLI text call runs on the Claude API key instead (server/text-models.ts). */
  claudeApi?: ClaudeApi;
  /** Clean every auto reel's voice with DeepFilterNet (free, local). On unless set to false. */
  voiceIsolation?: boolean;
  /** Online sound effects (Openverse foley like "cash register bell", cached in assets/sfx-cache) in every reel's mix. On unless set to false. */
  onlineSounds?: boolean;
  /** The music director scores every new reel from the library of recordings (music-director.ts). On unless set to false: then the old quiet loop. */
  musicDirector?: boolean;
  elevenLabsApiKey?: string; openAiApiKey?: string; geminiApiKey?: string; imageProvider?: ImageProvider;
  /** Google Maps (Routes + Places) for travel reels: real train, bus and walking times and opening hours. */
  googleMapsApiKey?: string;
  // PostPilot (our scheduler) for posting finished reels to each account's Instagram channel.
  postpilotUrl?: string; postpilotApiKey?: string;
  // API engines for customer ("api") accounts.
  anthropicApiKey?: string; apiTextModel?: string; apiEffort?: string;
  sttProvider?: SttProvider; geminiSttModel?: string;
  // Per-task AI engine like story-reels: provider + model + effort. Pictures = ChatGPT in Chrome.
  cleanEffort?: string; planningEffort?: string; picturesProvider?: 'claude' | 'codex'; picturesModel?: string; picturesEffort?: string;
  // Stick-figure narration script writer (own engine so it can differ from Planning).
  scriptProvider?: TextProvider; scriptModel?: string; scriptEffort?: string;
  accessTeamDomain?: string; accessAud?: string; accessAllowedEmails?: string;
  openAiImageModel?: string; geminiImageModel?: string; grokModel?: string; grokVideoModel?: string; gflowProfile?: string; gflowVideoModel?: string;
  magnificApiKey?: string; magnificVideoModel?: string; magnificVideoEndpoint?: string;
  // Extra Modal accounts that share the AI-face renders (owner console → AI engines); modalServerOff leaves out this server's own login.
  modalAccounts?: ModalAccountRecord[]; modalServerOff?: boolean;
  // Legacy names from the initial Magnific integration; retained for automatic migration.
  freepikApiKey?: string; freepikVideoModel?: string; freepikVideoEndpoint?: string;
  cleanProvider?: TextProvider; cleanModel?: string; planningProvider?: TextProvider; planningModel?: string; codexModel?: string; codexImageModel?: string; codexImageEffort?: string; agyBin?: string;
  codexBin?: string; claudeBin?: string; grokBin?: string; gflowBin?: string; ffmpegBin?: string; ffprobeBin?: string; projectsDir?: string;
};
type FfmpegCapabilities = { videoToolboxDecode: boolean; h264VideoToolbox: boolean; hevcVideoToolbox: boolean };
type ExportJob = {
  state: 'idle' | 'running' | 'completed' | 'failed' | 'stopped'; progress: number; outTime: string; speed: string; frame: number;
  outputPath?: string; encoder?: string; error?: string; startedAt?: number; checkpointCompleted?: number; checkpointTotal?: number; resumable?: boolean; resumed?: boolean; stopRequested?: boolean;
};

const CONFIG_DIR = path.join(os.homedir(), '.video-cleaner');
const CONFIG_PATH = path.join(CONFIG_DIR, 'config.json');
const REPO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Node mode: this computer renders for a PractiReel hub (server/node-agent.ts) instead of being one. */
const HUB_URL = process.env.PRACTIREEL_HUB_URL || ''; const NODE_TOKEN = process.env.PRACTIREEL_NODE_TOKEN || '';
const IS_NODE = Boolean(HUB_URL && NODE_TOKEN);
/** This computer's folders, as render computers map paths between each other (server/nodes.ts). */
const localRoots = (): Roots => ({ data: path.dirname(localSettings.projectsDir || process.env.PROJECTS_DIR || path.join(os.homedir(), 'VideoCleaner', 'projects')), config: CONFIG_DIR, repo: REPO_DIR, home: os.homedir() });
const app = express();
const projects = new Map<string, Project>();
const brollPlans = new Map<string, BrollPlan>();
const motionPlans = new Map<string, MotionPlan>();
const exportJobs = new Map<string, ExportJob>();
const exportProcesses = new Map<string, ReturnType<typeof spawn>>();
const capabilityCache = new Map<string, FfmpegCapabilities>();
let localSettings: LocalSettings = {};
// Requests from outside this computer (the Cloudflare tunnel) need a login: the app's own username + password session,
// or (optional) a valid Cloudflare Access token. Local requests are not affected.
const loginLimiter = new LoginLimiter();
/**
 * Who is calling. Requests on this computer are the owner. Remote requests need a session: the owner's login
 * (auth.json), a customer login (workspaces.json, limited to their own reels), or an optional Cloudflare Access token.
 */
async function sessionUser(req: express.Request): Promise<SessionUser | null> {
  if (!isRemoteRequest(req)) return { username: 'local', role: 'admin' };
  const token = readCookie(req.headers.cookie, SESSION_COOKIE); const name = sessionUsername(token);
  const auth = await loadAuth();
  if (auth && name === auth.username && verifySession(auth, token)) return { username: auth.username, role: 'admin' };
  if (name) {
    const member = (await loadWorkspaces()).members.find((candidate) => candidate.username === name);
    if (member && verifySession(memberAuth(member), token)) return member.admin ? { username: member.username, role: 'admin', workspaceId: member.workspaceId } : { username: member.username, role: 'member', workspaceId: member.workspaceId };
  }
  const teamDomain = localSettings.accessTeamDomain || process.env.CF_ACCESS_TEAM_DOMAIN || '';
  const aud = localSettings.accessAud || process.env.CF_ACCESS_AUD || '';
  const jwt = req.header('Cf-Access-Jwt-Assertion');
  if (jwt && teamDomain && aud) {
    const allowedEmails = (localSettings.accessAllowedEmails || process.env.CF_ACCESS_ALLOWED_EMAILS || '').split(',').map((e) => e.trim()).filter(Boolean);
    if (await verifyAccessJwt(jwt, { teamDomain, aud, allowedEmails }).then(() => true, () => false)) return { username: 'cloudflare-access', role: 'admin' };
  }
  return null;
}
// Render computers (server/nodes.ts): they authenticate with their own token, not a login.
configureHub({ roots: localRoots });
app.use('/api/node', express.json({ limit: '32mb' })); // batches of small files (server/nodes.ts)
// GitHub push webhook: checked by its signature, not the login (server/deploy-hook.ts).
deployHookRoute(app, express);
nodeRoutes(app, express);
// Videos shared with clients: a public link with its own password, not the login (server/shared-media.ts).
sharedMediaRoutes(app, express);
const setupChannels: { at: number; names: string[] } = { at: 0, names: [] };
// "Set up PractiReel" from the audits app: its own key, or the owner signed in here (server/clinic-setup-routes.ts).
clinicSetupRoutes(app, {
  configDir: CONFIG_DIR, isAdmin: async (req) => { const user = await sessionUser(req); return user?.role === 'admin' && !user.workspaceId; }, ownerUsername: async () => (await loadAuth())?.username,
  tools: async () => { const settings = await resolvedSettings(); return { ffmpegBin: settings.ffmpegBin, chromeBin: await detectChromeBin() || undefined, elevenLabsApiKey: settings.elevenLabsApiKey }; },
  uploads: {
    create: async (input) => { const meta = await createUpload(await uploadsDir(), input); return { id: meta.id, received: 0, size: meta.size, kind: meta.kind }; },
    append: async (id, offset, req) => { const meta = await appendChunk(await uploadsDir(), id, offset, req); return { id: meta.id, received: meta.received, size: meta.size, complete: meta.complete }; },
    video: async (id) => completedUploadPath(await uploadsDir(), id, 'video'), seconds: async (file) => (await probe(file)).duration || 0,
  },
  ask: async ({ workDir, prompt, schema, images, name }) => { const settings = await resolvedSettings(); return generateStructuredText({ choice: stepText(settings, images ? 'stick-thumb' : 'script', 'in-house'), config: settings, workDir, prompt, schema, images, outputName: name }); },
  voiceNote: async ({ file, workDir, prompt }) => { const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.'); return transcribeVoiceNote({ file, ffmpegBin: settings.ffmpegBin, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', workDir, prompt }); },
  // A sample thumbnail's headline, photo and icons, planned the way a reel's own thumbnail is (writeStickThumb).
  thumbText: async ({ persona, poses, title, idea, notes, recent, workDir }) => {
    const settings = await resolvedSettings(); const plan = await planStickThumbnail({ script: `${title}\n${idea}`, duo: false, title, notes, persona, poses, recent, writer: { ...stepText(settings, 'script'), step: 'stick-thumb' }, reviewer: stepText(settings, 'stick-thumb'), config: settings, workDir });
    const route = imageRoute(settings, 'hybrid-pictures');
    const icons = persona.icons && plan.icons && settings.codexBin ? await makeThumbIcons({ icons: plan.icons, ffmpegBin: settings.ffmpegBin!, outDir: path.join(workDir, 'icons'), draw: async (prompt, outPng) => {
      await generateWithAgentCli('codex-cli', prompt, { codexBin: settings.codexBin, codexModel: settings.codexModel, codexImageModel: route.codexModel, codexImageEffort: route.codexEffort } as ImageProviderConfig, workDir, outPng);
      await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'thumbnail icons' }).catch(() => undefined);
    } }).catch((error) => { console.warn('[setup] sample thumbnail without icons:', error instanceof Error ? error.message : error); return undefined; }) : undefined;
    const [best] = plan.options; return { pose: plan.pose, lines: best.lines, highlight: best.highlight, ...(best.badge ? { badge: best.badge } : {}), ...(icons ? { icons } : {}) };
  },
  // Written by the account's own writer with its rules; askFirst: it is never made until somebody approves it.
  writeScript: async ({ workspaceId, doctor, day, time, title, idea }) => {
    const ctx = await shareStudio(workspaceId, 'admin'); if (!ctx) throw new Error('The account is gone.'); const reel = { topic: title, hook: idea, format: 'AI face + cloned voice', seconds: 45, time };
    const ready = await runWithUsage({ profile: effectiveProfile(ctx.workspace) }, () => writeMentorReady(ctx, { concept: mentorConcept(reel), seconds: 45, card: mentorCard(reel, day, day) })); if (!ready) throw new Error('The script was not written.');
    await writeMentorScript({ ...ready, askFirst: true, ...(doctor ? { doctor } : {}) }); return ready.id;
  },
  scripts: async (_workspaceId, ids) => { const [waiting, records] = await Promise.all([loadReadyMentorScripts(), loadAutopilotRecords()]); const out: Record<string, 'waiting' | 'approved'> = {}; for (const id of ids) { if (waiting.some((item) => item.id === id)) out[id] = 'waiting'; else if (records.has(id)) out[id] = 'approved'; } return out; },
  connected: async (workspaceId) => {
    const handle = (await workspaceFor(workspaceId)).instagram?.toLowerCase(); if (!handle) return false;
    if (Date.now() - setupChannels.at > 60_000) { setupChannels.at = Date.now(); setupChannels.names = await postPilot().then((client) => client.channels()).then((all) => all.instagram.map((channel) => (channel.username ?? channel.displayName).replace(/^@/, '').toLowerCase()), () => setupChannels.names); }
    return setupChannels.names.includes(handle);
  },
});
/** Home-screen app files (icon, manifest, service worker) must load before login. */
const PUBLIC_FILES = /^\/(manifest\.webmanifest|sw\.js|icons\/[a-z0-9._-]+\.png|apple-touch-icon\.png|shortcuts\/[A-Za-z0-9._-]+\.shortcut)$/; // the shortcut file holds no key
// The shortcut may send the link as plain text instead of JSON.
app.use('/api/share', express.text({ type: 'text/*', limit: '64kb' }));
const userOf = (res: express.Response) => res.locals.user as SessionUser;
const isAdmin = (res: express.Response) => userOf(res)?.role === 'admin';
const CONNECT_RETURNS = new Set(['/api/postpilot/paired', '/api/instagram/connected', '/api/youtube/connected']);
// The Reels Mentor app on this server writes planned scripts here (POST /api/mentor/*): checked by its token, not the login.
let mentorToken = ''; void ensureMentorToken(CONFIG_DIR).then((token) => { mentorToken = token; }, () => undefined);
// A staging or test copy of Customers says so on every call; the live app never acts for it, even with a valid key.
app.use((req, res, next) => (req.get('x-srshti-env') === 'staging' && process.env.PRACTIREEL_ENV !== 'staging' ? void res.status(403).json({ error: 'This is the live PractiReel. A staging copy may not use it.' }) : next()));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/mentor/') && mentorTokenMatches(mentorToken, req.get('x-mentor-token'))) return next();
  if (req.path === '/login' || req.path === '/api/login' || PUBLIC_FILES.test(req.path) || req.path.startsWith('/api/node/')) return next();
  // The iPhone shortcut: checked by its share key (POST /api/share), not the login.
  if (req.method === 'POST' && req.path === '/api/share') return next();
  // Returns from PostPilot / Instagram: checked by their one-time state, not the login (the phone may come back in another browser).
  if (req.method === 'GET' && CONNECT_RETURNS.has(req.path)) return next();
  void (async () => {
    const user = await sessionUser(req);
    if (!user) {
      if (!await loadAuth()) return void res.status(403).json({ error: 'Remote login is not set up yet. On the computer, run: node scripts/set-login.mjs' });
      if (req.path.startsWith('/api/')) return void res.status(401).json({ error: 'Please log in again.', login: true });
      return void res.redirect(302, `/login?next=${encodeURIComponent(req.originalUrl)}`);
    }
    res.locals.user = user;
    if (user.role === 'member' && req.path.startsWith('/api/')) {
      const access = memberRoute(req.method, req.path);
      if (!access.allowed) return void res.status(403).json({ error: 'This is not available for your account.' });
      if (access.projectId) {
        const project = projects.get(access.projectId);
        if (!project || projectWorkspaceId(project) !== user.workspaceId) return void res.status(404).json({ error: 'Reel not found.' });
      }
    }
    next();
  })().catch((error) => res.status(500).json({ error: String(error) }));
});
const projectWorkspaceId = (project: Project) => project.workspaceId || PERSONAL_WORKSPACE.id;
/** On a render computer: the accounts of the reels it is rendering, as the hub sent them (it has no accounts file). */
const nodeWorkspaces = new Map<string, Workspace>();
async function workspaceFor(id: string | undefined): Promise<Workspace> {
  const sent = nodeWorkspaces.get(id || PERSONAL_WORKSPACE.id); if (sent) return sent;
  const data = await loadWorkspaces(); return data.workspaces.find((w) => w.id === (id || PERSONAL_WORKSPACE.id)) ?? { ...PERSONAL_WORKSPACE };
}
/** Usage file + engine profile for everything that runs for this project (AI calls check the profile themselves). */
/** The account's field look (fonts, colours, picture style, wording) for this reel. */
async function projectPack(project: Project) { return nichePack((await workspaceFor(projectWorkspaceId(project))).niche); }
async function projectUsageContext(project: Project) {
  const settings = await resolvedSettings();
  return { file: usageFile(project.workDir), profile: effectiveProfile(await workspaceFor(project.workspaceId)), apiTextModel: settings.apiTextModel };
}
app.use(express.json({ limit: '1mb' }));
// Everything that runs for a project (AI calls, pictures, renders) is metered into that project and runs with its account's engines.
app.use('/api/projects/:id', (req, res, next) => {
  const project = projects.get(String(req.params.id)); if (!project) return next();
  projectUsageContext(project).then((context) => runWithUsage(context, next), (error) => res.status(500).json({ error: error instanceof Error ? error.message : String(error) }));
});
app.get('/login', (_req, res) => { res.set('Cache-Control', 'no-store').type('html').send(LOGIN_PAGE); });
app.post('/api/login', (req, res) => {
  void (async () => {
    const client = req.header('cf-connecting-ip') || req.ip || 'unknown';
    if (loginLimiter.blocked(client)) return void res.status(429).json({ error: 'Too many attempts. Wait 15 minutes and try again.' });
    const auth = await loadAuth();
    if (!auth) return void res.status(403).json({ error: 'Login is not set up yet. On the computer, run: node scripts/set-login.mjs' });
    const username = String(req.body?.username ?? ''); const password = String(req.body?.password ?? '');
    // The owner first; otherwise a customer login with that username.
    const member = (await loadWorkspaces()).members.find((candidate) => candidate.username === normalizeUsername(username));
    const signer = await checkCredentials(auth, username, password) ? auth : member && await checkCredentials(memberAuth(member), username, password) ? memberAuth(member) : null;
    if (!signer) { loginLimiter.fail(client); return void res.status(401).json({ error: 'Wrong username or password.' }); }
    loginLimiter.clear(client);
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${issueSession(signer)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`);
    res.json({ ok: true });
  })().catch((error) => res.status(500).json({ error: String(error) }));
});
app.post('/api/logout', (_req, res) => { res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`); res.json({ ok: true }); });

const EDL_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['keepRanges', 'notes'],
  properties: {
    keepRanges: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['startWordId', 'endWordId', 'reason'], properties: { startWordId: { type: 'string' }, endWordId: { type: 'string' }, reason: { type: 'string' } } } },
    notes: { type: 'array', items: { type: 'string' } },
  },
};

async function run(command: string, args: string[], stdin?: string, timeoutMs = 0) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true });
    let stdout = ''; let stderr = ''; let timer: NodeJS.Timeout | undefined;
    if (timeoutMs > 0) timer = setTimeout(() => { child.kill('SIGTERM'); reject(new Error(`${command} timed out`)); }, timeoutMs);
    child.stdout.on('data', (chunk) => (stdout += chunk.toString())); child.stderr.on('data', (chunk) => (stderr += chunk.toString()));
    child.on('error', (error) => { if (timer) clearTimeout(timer); reject(error); });
    child.on('close', (code) => { if (timer) clearTimeout(timer); if (code === 0) resolve({ stdout, stderr }); else reject(new Error(`${command} failed (${code})\n${stderr || stdout}`)); });
    child.stdin.on('error', (error: NodeJS.ErrnoException) => { if (error.code !== 'EPIPE') reject(error); });
    if (stdin) child.stdin.end(stdin); else child.stdin.end();
  });
}

async function loadSettings() {
  try {
    localSettings = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8')) as LocalSettings;
    const hasLegacyNames = Boolean(localSettings.freepikApiKey || localSettings.freepikVideoModel || localSettings.freepikVideoEndpoint);
    const magnific = resolveMagnificVideoConfig(localSettings.magnificVideoModel || localSettings.freepikVideoModel, localSettings.magnificVideoEndpoint || localSettings.freepikVideoEndpoint);
    if (hasLegacyNames || magnific.migratedLegacyEndpoint) {
      localSettings.magnificApiKey ||= localSettings.freepikApiKey;
      localSettings.magnificVideoModel = magnific.model;
      localSettings.magnificVideoEndpoint = magnific.migratedLegacyEndpoint ? undefined : magnific.endpoint;
      delete localSettings.freepikApiKey; delete localSettings.freepikVideoModel; delete localSettings.freepikVideoEndpoint;
      await saveSettings();
    }
  } catch { localSettings = {}; }
  setClaudeViaApi(localSettings.claudeApi?.on === true);
  setCodexImageDefaults({ model: localSettings.codexImageModel, effort: localSettings.codexImageEffort });
  configureModalPool(modalAccounts);
  await modalAccounts.recover().catch((error) => console.error('[modal] recover:', error));
}
const modalAccounts = new ModalPool({
  load: () => ({ accounts: localSettings.modalAccounts ?? [], serverOff: localSettings.modalServerOff === true }),
  save: async (accounts, serverOff) => { localSettings.modalAccounts = accounts.length ? accounts : undefined; localSettings.modalServerOff = serverOff || undefined; await saveSettings(); },
}, { modalBin: findModalBin });
// Face clips get their billed cost from Modal once its hourly bill shows them (estimates until then).
setTimeout(() => {
  const settle = () => void modalAccounts.settle().then((n) => { if (n) console.log(`[modal] ${n} face clip${n === 1 ? '' : 's'} now carry the billed cost`); }, (error) => console.error('[modal] settle:', error));
  settle(); setInterval(settle, 30 * 60_000).unref();
}, 2 * 60_000).unref();
async function saveSettings() { await fs.mkdir(CONFIG_DIR, { recursive: true }); await fs.writeFile(CONFIG_PATH, JSON.stringify(localSettings, null, 2), { mode: 0o600 }); }
/**
 * Where a tool is installed, looked up at most every 10 minutes (a minute while missing). Settings are read on almost
 * every request, and seven `which` runs each time cost ~80 ms and held up every page and picture (2026-12-11).
 */
const binaryLookups = new Map<string, { found: Promise<string>; at: number }>();
function detectBinary(name: string): Promise<string> {
  const now = Date.now(); const known = binaryLookups.get(name);
  if (known && now - known.at < 60_000) return known.found;
  const entry = { found: lookUpBinary(name), at: now };
  binaryLookups.set(name, entry);
  // A tool that was found is kept for 10 minutes; one that is missing is looked for again after a minute.
  void entry.found.then((found) => { if (found && binaryLookups.get(name) === entry) entry.at = now + 9 * 60_000; });
  return entry.found;
}
async function lookUpBinary(name: string) {
  try {
    const { stdout } = await run(process.platform === 'win32' ? 'where' : 'which', [name], undefined, 3000);
    const detected = stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
    if (detected) return detected;
  } catch { /* Try common user-local install locations below. */ }
  if (process.platform !== 'win32') {
    const userLocalBinary = path.join(os.homedir(), '.local', 'bin', name);
    try { await fs.access(userLocalBinary); return userLocalBinary; } catch { /* Not installed here. */ }
  }
  return '';
}
/** Default: Codex image gen first, ChatGPT in Chrome only if it fails (owner, 2026-12-04: "codex image everywhere instead of chatgpt"). */
function providerValue(value: unknown): ImageProvider { return ['openai', 'gemini', 'grok-cli', 'codex-cli', 'chatgpt-browser'].includes(String(value)) ? value as ImageProvider : 'chatgpt-browser'; }
function textProviderValue(value: unknown): TextProvider { return TEXT_PROVIDERS.includes(value as TextProvider) ? value as TextProvider : 'claude-cli'; }
function videoProviderValue(value: unknown): VideoProvider { return ['grok-cli', 'google-flow', 'magnific'].includes(String(value)) ? value as VideoProvider : 'grok-cli'; }
function displayTemplateValue(value: unknown): BrollDisplayTemplate {
  const candidate = String(value || 'full-frame') as BrollDisplayTemplate;
  return BROLL_DISPLAY_TEMPLATES.some((template) => template.id === candidate) ? candidate : 'full-frame';
}

// Remotion renders motion graphics in headless Chromium. Prefer a browser that is already installed
// so nothing has to be downloaded; returning '' lets Remotion fetch its own headless shell instead.
async function detectChromeBin() {
  const configured = process.env.CHROME_BIN || '';
  const candidates = process.platform === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    : process.platform === 'win32'
      ? ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const candidate of [configured, ...candidates].filter(Boolean)) if (await fs.stat(candidate).then((stat) => stat.isFile()).catch(() => false)) return candidate;
  return '';
}
async function resolvedSettings() {
  const codexOverride = localSettings.codexBin || process.env.CODEX_BIN || '';
  const claudeOverride = localSettings.claudeBin || process.env.CLAUDE_BIN || '';
  const agyOverride = localSettings.agyBin || process.env.AGY_BIN || '';
  const grokOverride = localSettings.grokBin || process.env.GROK_BIN || '';
  const gflowOverride = localSettings.gflowBin || process.env.GFLOW_BIN || '';
  const ffmpegOverride = localSettings.ffmpegBin || process.env.FFMPEG_BIN || '';
  const ffprobeOverride = localSettings.ffprobeBin || process.env.FFPROBE_BIN || '';
  const magnific = resolveMagnificVideoConfig(
    localSettings.magnificVideoModel || localSettings.freepikVideoModel || process.env.MAGNIFIC_VIDEO_MODEL || process.env.FREEPIK_VIDEO_MODEL,
    localSettings.magnificVideoEndpoint || localSettings.freepikVideoEndpoint || process.env.MAGNIFIC_VIDEO_ENDPOINT || process.env.FREEPIK_VIDEO_ENDPOINT,
  );
  return {
    elevenLabsApiKey: localSettings.elevenLabsApiKey || process.env.ELEVENLABS_API_KEY || '',
    voiceIsolation: localSettings.voiceIsolation !== false,
    onlineSounds: localSettings.onlineSounds !== false,
    musicDirector: localSettings.musicDirector !== false,
    postpilotUrl: localSettings.postpilotUrl || process.env.POSTPILOT_URL || '',
    postpilotApiKey: localSettings.postpilotApiKey || process.env.POSTPILOT_API_KEY || '',
    googleMapsApiKey: localSettings.googleMapsApiKey || process.env.GOOGLE_MAPS_API_KEY || '',
    openAiApiKey: localSettings.openAiApiKey || process.env.OPENAI_API_KEY || '',
    geminiApiKey: localSettings.geminiApiKey || process.env.GEMINI_API_KEY || '',
    anthropicApiKey: localSettings.anthropicApiKey || process.env.ANTHROPIC_API_KEY || '',
    apiTextModel: localSettings.apiTextModel || process.env.API_TEXT_MODEL || DEFAULT_ANTHROPIC_MODEL,
    apiEffort: localSettings.apiEffort || 'medium',
    // Gemini is the default transcriber when a Gemini key exists; ElevenLabs Scribe stays available.
    sttProvider: sttProviderValue(localSettings.sttProvider || process.env.STT_PROVIDER, (localSettings.geminiApiKey || process.env.GEMINI_API_KEY) ? 'gemini' : 'elevenlabs'),
    geminiSttModel: localSettings.geminiSttModel || process.env.GEMINI_STT_MODEL || DEFAULT_GEMINI_STT_MODEL,
    magnificApiKey: localSettings.magnificApiKey || localSettings.freepikApiKey || process.env.MAGNIFIC_API_KEY || process.env.FREEPIK_API_KEY || '',
    imageProvider: providerValue(localSettings.imageProvider || process.env.IMAGE_PROVIDER),
    cleanProvider: textProviderValue(localSettings.cleanProvider || process.env.CLEAN_PROVIDER), cleanModel: localSettings.cleanModel || process.env.CLEAN_MODEL || '',
    cleanEffort: localSettings.cleanEffort || 'medium', planningEffort: localSettings.planningEffort || 'medium',
    scriptProvider: textProviderValue(localSettings.scriptProvider || 'claude-cli'), scriptModel: localSettings.scriptModel ?? DEFAULT_SCRIPT_ENGINE.model, scriptEffort: localSettings.scriptEffort || DEFAULT_SCRIPT_ENGINE.effort,
    picturesProvider: (localSettings.picturesProvider === 'codex' ? 'codex' : 'claude') as 'claude' | 'codex',
    picturesModel: localSettings.picturesModel ?? (localSettings.picturesProvider === 'codex' ? '' : DEFAULT_PICTURES_ENGINE.model), picturesEffort: localSettings.picturesEffort || DEFAULT_PICTURES_ENGINE.effort,
    planningProvider: textProviderValue(localSettings.planningProvider || process.env.BROLL_PLANNING_PROVIDER), planningModel: localSettings.planningModel || process.env.BROLL_PLANNING_MODEL || '',
    codexModel: localSettings.codexModel || process.env.CODEX_MODEL || '',
    codexImageModel: localSettings.codexImageModel || CODEX_IMAGE_MODEL, codexImageEffort: localSettings.codexImageEffort || CODEX_IMAGE_EFFORT,
    openAiImageModel: localSettings.openAiImageModel || process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2',
    geminiImageModel: localSettings.geminiImageModel || process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
    grokModel: localSettings.grokModel || process.env.GROK_IMAGE_MODEL || '',
    grokVideoModel: localSettings.grokVideoModel || process.env.GROK_VIDEO_MODEL || 'grok-imagine-video-1.5',
    gflowProfile: localSettings.gflowProfile || process.env.GFLOW_PROFILE || '',
    gflowVideoModel: localSettings.gflowVideoModel || process.env.GFLOW_VIDEO_MODEL || 'veo-fast',
    magnificVideoModel: magnific.model,
    magnificVideoEndpoint: magnific.endpoint,
    codexBin: codexOverride || await detectBinary('codex'), claudeBin: claudeOverride || await detectBinary('claude'), agyBin: agyOverride || await detectBinary('agy'), grokBin: grokOverride || await detectBinary('grok'), gflowBin: gflowOverride || await detectBinary('gflow'),
    ffmpegBin: ffmpegOverride || await detectBinary('ffmpeg'), ffprobeBin: ffprobeOverride || await detectBinary('ffprobe'),
    projectsDir: localSettings.projectsDir || process.env.PROJECTS_DIR || path.join(os.homedir(), 'VideoCleaner', 'projects'),
  };
}

type Settings = Awaited<ReturnType<typeof resolvedSettings>>;
/**
 * Text engines for the current account. In-house accounts use the engines chosen in Settings (CLIs on this
 * computer's subscriptions); API accounts always use the Claude API, whatever Settings say.
 */
function textEngines(settings: Settings, profile: EngineProfile = currentProfile()): { clean: TextModelChoice; planning: TextModelChoice; script: TextModelChoice } {
  if (profile === 'api') { const api: TextModelChoice = { provider: 'anthropic', model: settings.apiTextModel, effort: settings.apiEffort }; return { clean: api, planning: api, script: api }; }
  return { clean: { provider: settings.cleanProvider, model: settings.cleanModel, effort: settings.cleanEffort }, planning: { provider: settings.planningProvider, model: settings.planningModel, effort: settings.planningEffort }, script: { provider: settings.scriptProvider, model: settings.scriptModel, effort: settings.scriptEffort } };
}
function picturesEngine(settings: Awaited<ReturnType<typeof resolvedSettings>>) {
  const off = claudeOff(); // the older shared picture driver follows the "Claude is out" switch too
  if (off.on && settings.picturesProvider === 'claude') return { provider: 'codex' as const, model: off.model, effort: settings.picturesEffort === 'max' ? 'xhigh' : settings.picturesEffort || undefined, claudeBin: settings.claudeBin, codexBin: settings.codexBin };
  return { provider: settings.picturesProvider, model: settings.picturesModel || undefined, effort: settings.picturesEffort || undefined, claudeBin: settings.claudeBin, codexBin: settings.codexBin };
}
/** The "Claude via API" switch; it only counts once a Claude API key is set. */
function claudeApiOn(settings?: { anthropicApiKey?: string }) { return localSettings.claudeApi?.on === true && Boolean(settings ? settings.anthropicApiKey : (localSettings.anthropicApiKey || process.env.ANTHROPIC_API_KEY)); }
/** Saved engines with both switches applied: Claude CLI → Claude API first, then "Claude is out" on what still uses the Claude plan. */
function liveSetting(saved: StepSetting, providers: string[]) {
  const api = claudeApiSetting(saved, claudeApiOn(), providers);
  const off = claudeFreeSetting(api, claudeOff(), providers);
  return { main: off.main, backup: off.backup, swapped: api.swapped || off.swapped };
}
/** The "Claude is out" switch as it stands now. */
function claudeOff(): ClaudeOff { const off = localSettings.claudeOff; return off?.on ? { on: true, model: off.model || CODEX_STAND_IN_MODEL, since: off.since } : { on: false, model: '' }; }
const TEXT_STEP_PROVIDERS = [...TEXT_PROVIDERS] as string[];
const asEngine = (c: TextModelChoice): StepEngine => ({ provider: c.provider, model: c.model, ...(c.effort ? { effort: c.effort } : {}) });
/** A text step as saved: its own console setting, else its default (STEP_DEFAULTS), else the older shared setting it followed. No "Claude is out" switch. */
function savedStepText(settings: Settings, id: string): StepSetting {
  const step = stepById(id); const legacy = textEngines(settings, 'in-house')[step?.legacy ?? 'planning'];
  const own = localSettings.steps?.[id]; const def = STEP_DEFAULTS[id];
  return { main: own?.main?.provider ? own.main : def?.main ?? asEngine(legacy), backup: own?.backup?.provider ? own.backup : own?.main?.provider ? null : def?.backup ?? null };
}
/** One step's text engine, with the "Claude is out" switch applied. API profile (customers) is unchanged. */
function stepText(settings: Settings, id: string, profile: EngineProfile = currentProfile()): TextModelChoice {
  if (profile === 'api') return { ...textEngines(settings, profile)[stepById(id)?.legacy ?? 'planning'], step: id };
  const set = liveSetting(savedStepText(settings, id), stepById(id)?.providers ?? TEXT_STEP_PROVIDERS);
  const pick = (e?: StepEngine | null): TextModelChoice | undefined => e?.provider ? { provider: textProviderValue(e.provider), model: e.model ?? '', effort: e.effort || undefined } : undefined;
  return { ...pick(set.main)!, step: id, backup: pick(set.backup) };
}
/** A text engine picked outside the console (the desktop editor's own planner choice), with the switch applied. */
function claudeFreeText(provider: TextProvider, model: string): { planningProvider: TextProvider; planningModel: string } {
  const swapped = swapClaude(claudeCliToApi({ provider, model }, claudeApiOn(), TEXT_STEP_PROVIDERS), claudeOff(), TEXT_STEP_PROVIDERS);
  return { planningProvider: textProviderValue(swapped.provider), planningModel: swapped.model };
}
/** A picture or video step as saved (own setting, else today's default). No "Claude is out" switch. */
function savedStepSetting(id: string): StepSetting { const own = localSettings.steps?.[id]; const def = STEP_DEFAULTS[id] ?? {}; return { main: own?.main?.provider ? own.main : def.main, backup: own && 'backup' in own ? own.backup : def.backup }; }
/** A picture or video step as it runs now: saved setting with the "Claude is out" switch applied. */
function stepSetting(id: string): StepSetting { const { main, backup } = liveSetting(savedStepSetting(id), stepById(id)?.providers ?? []); return { main, backup }; }
/** A picture step: which maker goes first, the Codex model, and who drives ChatGPT in Chrome. Spread into generateImagesCodexFirst. */
function imageRoute(settings: Settings, id: string) {
  const { main, backup } = stepSetting(id);
  const kind = (e?: StepEngine | null) => !e ? null : e.provider === 'codex-imagegen' ? 'codex' as const : 'chatgpt' as const;
  const order = [kind(main), kind(backup)].filter((k, i, all): k is 'codex' | 'chatgpt' => Boolean(k) && all.indexOf(k) === i);
  const driver = [main, backup].find((e) => e && e.provider !== 'codex-imagegen');
  const codex = [main, backup].find((e) => e?.provider === 'codex-imagegen');
  const engine = driver ? { provider: driver.provider === 'chatgpt-codex' ? 'codex' as const : 'claude' as const, model: driver.model || undefined, effort: driver.effort || undefined, claudeBin: settings.claudeBin, codexBin: settings.codexBin } : picturesEngine(settings);
  return { engine: engine as BrowserEngine, order: order.length ? order : ['codex', 'chatgpt'] as Array<'codex' | 'chatgpt'>, codexEffort: codex?.effort || undefined, codexModel: codex?.model || undefined, step: id };
}
/** Stick pictures: the console step wins once the owner sets it; until then the stick studio's own choice. */
function stickPicturesEngine<T extends string>(studioChoice: T): T | 'codex' | 'chatgpt' {
  const main = localSettings.steps?.['stick-pictures']?.main; if (!main?.provider) return studioChoice;
  return main.provider === 'codex-imagegen' ? 'codex' : 'chatgpt';
}
/** A Google Flow step: model, resolution and the Claude model that drives the browser. */
function flowStep(settings: Settings, id: string) {
  const main = stepSetting(id).main ?? STEP_DEFAULTS[id]!.main!;
  return { model: main.model || 'Omni 1.2 Flash', resolution: (main.resolution === '720p' ? '720p' : '360p') as '360p' | '720p', engine: { ...DEFAULT_PICTURES_ENGINE, model: DEFAULT_PICTURES_ENGINE.model, effort: main.effort || DEFAULT_PICTURES_ENGINE.effort, claudeBin: settings.claudeBin } as BrowserEngine };
}
async function hydrateProjects(clear = false) {
  const settings = await resolvedSettings();
  const loaded = await scanProjects(settings.projectsDir);
  const forget = (id: string) => { projects.delete(id); brollPlans.delete(id); motionPlans.delete(id); };
  if (clear) { const onDisk = new Set(loaded.map((project) => project.id)); for (const id of [...projects.keys()]) if (!onDisk.has(id)) forget(id); }
  // Keep the copy already in memory: a running reel holds that object, and a fresh read from disk can be missing
  // what the run has not written yet (a reel listed mid-transcription lost its transcript and could not be approved).
  for (const project of loaded) {
    const live = projects.get(project.id);
    if (live && live.workDir === project.workDir) continue;
    if (live) forget(project.id);
    projects.set(project.id, project);
  }
  return [...projects.values()];
}

async function canRun(binary: string, args: string[]) { if (!binary) return false; try { await run(binary, args, undefined, 5000); return true; } catch { return false; } }
async function claudeSignedIn(binary: string) {
  try { const { stdout } = await run(binary, ['auth', 'status', '--json'], undefined, 5000); return JSON.parse(stdout).loggedIn === true; }
  catch { return false; }
}
async function hasGflowSession(binary: string, profile?: string) {
  if (!binary) return false;
  try {
    const { stdout } = await run(binary, ['auth', 'list', '--json'], undefined, 5000);
    const profiles = JSON.parse(stdout) as Array<{ name?: string; is_default?: boolean; cookies_present?: boolean }>;
    if (!Array.isArray(profiles)) return false;
    const selected = profile ? profiles.find((candidate) => candidate.name === profile) : profiles.find((candidate) => candidate.is_default) ?? profiles[0];
    return Boolean(selected?.cookies_present);
  } catch { return false; }
}
async function ffmpegCapabilities(ffmpegBin: string): Promise<FfmpegCapabilities> {
  if (!ffmpegBin) return { videoToolboxDecode: false, h264VideoToolbox: false, hevcVideoToolbox: false };
  const cached = capabilityCache.get(ffmpegBin); if (cached) return cached;
  try {
    const [encoders, hwaccels] = await Promise.all([run(ffmpegBin, ['-hide_banner', '-encoders'], undefined, 10000), run(ffmpegBin, ['-hide_banner', '-hwaccels'], undefined, 10000)]);
    const result = { videoToolboxDecode: process.platform === 'darwin' && hwaccels.stdout.includes('videotoolbox'), h264VideoToolbox: process.platform === 'darwin' && encoders.stdout.includes('h264_videotoolbox'), hevcVideoToolbox: process.platform === 'darwin' && encoders.stdout.includes('hevc_videotoolbox') };
    capabilityCache.set(ffmpegBin, result); return result;
  } catch { return { videoToolboxDecode: false, h264VideoToolbox: false, hevcVideoToolbox: false }; }
}

async function systemStatus() {
  const settings = await resolvedSettings();
  const [codexInstalled, claudeInstalled, grokInstalled, gflowInstalled, ffmpegInstalled, ffprobeInstalled] = await Promise.all([canRun(settings.codexBin, ['--version']), canRun(settings.claudeBin, ['--version']), canRun(settings.grokBin, ['version']), canRun(settings.gflowBin, ['--version']), canRun(settings.ffmpegBin, ['-version']), canRun(settings.ffprobeBin, ['-version'])]);
  const [codexAuthenticated, claudeAuthenticated, gflowAuthenticated, capabilities, matting] = await Promise.all([
    codexInstalled ? canRun(settings.codexBin, ['login', 'status']) : Promise.resolve(false),
    claudeInstalled ? claudeSignedIn(settings.claudeBin) : Promise.resolve(false),
    gflowInstalled ? hasGflowSession(settings.gflowBin, settings.gflowProfile) : Promise.resolve(false),
    ffmpegInstalled ? ffmpegCapabilities(settings.ffmpegBin) : Promise.resolve({ videoToolboxDecode: false, h264VideoToolbox: false, hevcVideoToolbox: false }),
    mattingSystemStatus(ffmpegInstalled ? settings.ffmpegBin : ''),
  ]);
  return {
    codex: { installed: codexInstalled, authenticated: codexAuthenticated, path: settings.codexBin || null },
    claude: { installed: claudeInstalled, authenticated: claudeAuthenticated, path: settings.claudeBin || null },
    agy: { installed: Boolean(settings.agyBin) && await canRun(settings.agyBin, ['--version']), path: settings.agyBin || null },
    textModels: { clean: { provider: settings.cleanProvider, model: settings.cleanModel, effort: settings.cleanEffort }, planning: { provider: settings.planningProvider, model: settings.planningModel, effort: settings.planningEffort }, pictures: { provider: settings.picturesProvider, model: settings.picturesModel, effort: settings.picturesEffort }, script: { provider: settings.scriptProvider, model: settings.scriptModel, effort: settings.scriptEffort }, codexModel: settings.codexModel },
    grok: { installed: grokInstalled, path: settings.grokBin || null, model: settings.grokModel || 'CLI default', videoModel: settings.grokVideoModel },
    gflow: { installed: gflowInstalled, authenticated: gflowAuthenticated, path: settings.gflowBin || null, model: settings.gflowVideoModel, profile: settings.gflowProfile || 'default' },
    ffmpeg: { installed: ffmpegInstalled, path: settings.ffmpegBin || null, capabilities }, ffprobe: { installed: ffprobeInstalled, path: settings.ffprobeBin || null },
    elevenLabs: { configured: Boolean(settings.elevenLabsApiKey) }, googleMaps: { configured: Boolean(settings.googleMapsApiKey) }, imageProvider: settings.imageProvider, onlineSounds: settings.onlineSounds, musicDirector: settings.musicDirector,
    postpilot: { configured: Boolean(settings.postpilotUrl && settings.postpilotApiKey), url: settings.postpilotUrl || null, keySaved: Boolean(settings.postpilotApiKey) },
    apiEngines: { anthropic: { configured: Boolean(settings.anthropicApiKey), model: settings.apiTextModel, effort: settings.apiEffort }, gemini: { configured: Boolean(settings.geminiApiKey), imageModel: settings.geminiImageModel }, allowedProfiles: allowedProfiles() },
    transcription: { provider: settings.sttProvider, model: settings.sttProvider === 'gemini' ? settings.geminiSttModel : 'scribe_v2', configured: Boolean(settings.sttProvider === 'gemini' ? settings.geminiApiKey : settings.elevenLabsApiKey) },
    imageProviders: {
      openai: { configured: Boolean(settings.openAiApiKey), model: settings.openAiImageModel }, gemini: { configured: Boolean(settings.geminiApiKey), model: settings.geminiImageModel },
      grokCli: { configured: grokInstalled, model: settings.grokModel || 'CLI default', experimental: true }, codexCli: { configured: codexInstalled && codexAuthenticated, model: 'Codex CLI', experimental: true },
    },
    videoProviders: {
      grokCli: { configured: grokInstalled, model: settings.grokVideoModel, experimental: true },
      googleFlow: { configured: gflowInstalled && gflowAuthenticated, model: settings.gflowVideoModel, profile: settings.gflowProfile || 'default', experimental: true },
      magnific: { configured: Boolean(settings.magnificApiKey), model: settings.magnificVideoModel, endpoint: settings.magnificVideoEndpoint, experimental: false },
    },
    brollVideo: { configured: grokInstalled || (gflowInstalled && gflowAuthenticated) || Boolean(settings.magnificApiKey), provider: 'Grok CLI / Google Flow / Magnific', model: `${settings.grokVideoModel} / ${settings.gflowVideoModel} / ${settings.magnificVideoModel}`, experimental: true },
    matting,
    motionGraphics: { browserPath: await detectChromeBin() || null, renderer: 'Remotion' },
    projectsDir: settings.projectsDir,
  };
}

async function pickNativeFile(prompt = 'Choose a talking-head video') {
  if (process.platform === 'darwin') { const { stdout } = await run('osascript', ['-e', `POSIX path of (choose file with prompt ${JSON.stringify(prompt)})`]); return stdout.trim(); }
  if (process.platform === 'win32') { const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.OpenFileDialog;', '$d.Filter = "Video files|*.mov;*.mp4;*.m4v;*.webm|All files|*.*";', 'if ($d.ShowDialog() -eq "OK") { Write-Output $d.FileName }'].join(' '); const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.trim(); }
  const { stdout } = await run('zenity', ['--file-selection', `--title=${prompt}`, '--file-filter=Video | *.mov *.mp4 *.m4v *.webm']); return stdout.trim();
}

async function pickNativeFiles(prompt = 'Choose one or more talking-head clips') {
  if (process.platform === 'darwin') {
    const script = `set chosenFiles to choose file with prompt ${JSON.stringify(prompt)} with multiple selections allowed\nset output to ""\nrepeat with chosenFile in chosenFiles\nset output to output & POSIX path of chosenFile & linefeed\nend repeat\nreturn output`;
    const { stdout } = await run('osascript', ['-e', script]); return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  }
  if (process.platform === 'win32') {
    const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.OpenFileDialog;', '$d.Filter = "Video files|*.mov;*.mp4;*.m4v;*.webm|All files|*.*";', '$d.Multiselect = $true;', 'if ($d.ShowDialog() -eq "OK") { $d.FileNames | ForEach-Object { Write-Output $_ } }'].join(' ');
    const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  }
  const { stdout } = await run('zenity', ['--file-selection', '--multiple', '--separator=\n', `--title=${prompt}`, '--file-filter=Video | *.mov *.mp4 *.m4v *.webm']); return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
}

async function pickNativeImageFile() {
  if (process.platform === 'darwin') { const { stdout } = await run('osascript', ['-e', 'POSIX path of (choose file with prompt "Choose a B-roll image")']); return stdout.trim(); }
  if (process.platform === 'win32') { const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.OpenFileDialog;', '$d.Filter = "Image files|*.png;*.jpg;*.jpeg;*.webp;*.heic;*.heif|All files|*.*";', 'if ($d.ShowDialog() -eq "OK") { Write-Output $d.FileName }'].join(' '); const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.trim(); }
  const { stdout } = await run('zenity', ['--file-selection', '--title=Choose a B-roll image', '--file-filter=Images | *.png *.jpg *.jpeg *.webp *.heic *.heif']); return stdout.trim();
}

async function pickNativeImageFiles(prompt = 'Choose thumbnail style / brand references') {
  if (process.platform === 'darwin') {
    const script = `set chosenFiles to choose file with prompt ${JSON.stringify(prompt)} with multiple selections allowed
set output to ""
repeat with chosenFile in chosenFiles
set output to output & POSIX path of chosenFile & linefeed
end repeat
return output`;
    const { stdout } = await run('osascript', ['-e', script]);
    return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  }
  if (process.platform === 'win32') {
    const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.OpenFileDialog;', '$d.Filter = "Image files|*.png;*.jpg;*.jpeg;*.webp;*.heic;*.heif|All files|*.*";', '$d.Multiselect = $true;', 'if ($d.ShowDialog() -eq "OK") { $d.FileNames | ForEach-Object { Write-Output $_ } }'].join(' ');
    const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]);
    return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  }
  const { stdout } = await run('zenity', ['--file-selection', '--multiple', '--separator=\n', `--title=${prompt}`, '--file-filter=Images | *.png *.jpg *.jpeg *.webp *.heic *.heif']);
  return stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
}

async function pickExportPath(defaultName = 'cleaned-video.mp4', prompt = 'Export video') {
  if (process.platform === 'darwin') { const script = `POSIX path of (choose file name with prompt ${JSON.stringify(prompt)} default name ${JSON.stringify(defaultName)})`; const { stdout } = await run('osascript', ['-e', script]); return stdout.trim(); }
  if (process.platform === 'win32') { const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.SaveFileDialog;', '$d.Filter = "MP4 video|*.mp4";', `$d.FileName = ${JSON.stringify(defaultName)};`, 'if ($d.ShowDialog() -eq "OK") { Write-Output $d.FileName }'].join(' '); const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.trim(); }
  const { stdout } = await run('zenity', ['--file-selection', '--save', '--confirm-overwrite', `--filename=${defaultName}`]); return stdout.trim();
}
async function pickFolderPath() {
  if (process.platform === 'darwin') { const { stdout } = await run('osascript', ['-e', 'POSIX path of (choose folder with prompt "Choose folder for B-roll assets")']); return stdout.trim(); }
  if (process.platform === 'win32') { const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.FolderBrowserDialog;', 'if ($d.ShowDialog() -eq "OK") { Write-Output $d.SelectedPath }'].join(' '); const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.trim(); }
  const { stdout } = await run('zenity', ['--file-selection', '--directory', '--title=Choose folder for B-roll assets']); return stdout.trim();
}
async function pickZipPath(defaultName = 'video-cleaner-project.zip') {
  if (process.platform === 'darwin') { const script = `POSIX path of (choose file name with prompt "Export editable project ZIP" default name ${JSON.stringify(defaultName)})`; const { stdout } = await run('osascript', ['-e', script]); return stdout.trim(); }
  if (process.platform === 'win32') { const script = ['Add-Type -AssemblyName System.Windows.Forms;', '$d = New-Object System.Windows.Forms.SaveFileDialog;', '$d.Filter = "ZIP archive|*.zip";', `$d.FileName = ${JSON.stringify(defaultName)};`, 'if ($d.ShowDialog() -eq "OK") { Write-Output $d.FileName }'].join(' '); const { stdout } = await run('powershell', ['-NoProfile', '-Command', script]); return stdout.trim(); }
  const { stdout } = await run('zenity', ['--file-selection', '--save', '--confirm-overwrite', `--filename=${defaultName}`]); return stdout.trim();
}

function parseRate(value: unknown) { if (typeof value !== 'string' || !value) return 0; if (!value.includes('/')) return Number(value) || 0; const [n, d] = value.split('/').map(Number); return d ? n / d : 0; }
async function probe(sourcePath: string): Promise<MediaProfile> {
  const settings = await resolvedSettings(); if (!settings.ffprobeBin) throw new Error('ffprobe was not found.');
  const { stdout } = await run(settings.ffprobeBin, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', sourcePath]); const data = JSON.parse(stdout);
  const video = data.streams?.find((stream: any) => stream.codec_type === 'video') ?? {}; const audio = data.streams?.find((stream: any) => stream.codec_type === 'audio') ?? {};
  const rotation = Number(video.side_data_list?.find((item: any) => item.side_data_type === 'Display Matrix')?.rotation ?? video.tags?.rotate ?? 0); const swap = Math.abs(rotation) % 180 === 90;
  const width = Number(video.width) || undefined; const height = Number(video.height) || undefined; const transfer = String(video.color_transfer ?? '').toLowerCase(); const primaries = String(video.color_primaries ?? '').toLowerCase();
  return { duration: Number(data.format?.duration ?? video.duration ?? 0), size: Number(data.format?.size ?? 0), width: swap ? height : width, height: swap ? width : height, frameRate: parseRate(video.avg_frame_rate || video.r_frame_rate), bitRate: Number(video.bit_rate ?? 0) || undefined, videoCodec: video.codec_name, audioCodec: audio.codec_name, pixelFormat: video.pix_fmt, colorTransfer: video.color_transfer, colorPrimaries: video.color_primaries, colorSpace: video.color_space, colorRange: video.color_range, rotation, hdr: ['smpte2084', 'arib-std-b67'].includes(transfer) || primaries === 'bt2020' };
}
configureVideoDurationProbe(async (file) => (await probe(file)).duration);
/** Browser recordings (Chrome's WebM) carry no length; a lossless remux writes it so every later step knows the duration. */
async function withDuration(sourcePath: string, media: MediaProfile) {
  if (media.duration > 0) return { sourcePath, media };
  const settings = await resolvedSettings(); const fixed = sourcePath.replace(/(\.[a-z0-9]+)?$/i, '.timed.mkv');
  await run(settings.ffmpegBin, ['-v', 'error', '-y', '-i', sourcePath, '-c', 'copy', fixed]);
  return { sourcePath: fixed, media: await probe(fixed) };
}

function rotationFilter(rotation?: number) {
  const degrees = ((Math.round(rotation || 0) % 360) + 360) % 360;
  // Display-matrix rotation uses the opposite sign from the transpose filter.
  // For example, an iPhone rotation of -90 (normalized to 270) matches clock.
  if (degrees === 90) return 'transpose=cclock';
  if (degrees === 270) return 'transpose=clock';
  if (degrees === 180) return 'hflip,vflip';
  return '';
}

function assertCompatibleClips(items: Array<{ sourcePath: string; media: MediaProfile }>) {
  const first = items[0]; if (!first) throw new Error('Choose at least one clip');
  if (!first.media.audioCodec) throw new Error(`${path.basename(first.sourcePath)} has no audio track. Multi-clip talking-head projects currently require audio in every clip.`);
  for (const item of items.slice(1)) {
    const a = first.media; const b = item.media; const name = path.basename(item.sourcePath);
    if (!b.audioCodec) throw new Error(`${name} has no audio track. Multi-clip talking-head projects currently require audio in every clip.`);
    if (a.width !== b.width || a.height !== b.height) throw new Error(`${name} is ${b.width || '?'}×${b.height || '?'}. Multi-clip projects currently require the same frame dimensions as the first clip (${a.width || '?'}×${a.height || '?'}).`);
    if (Math.abs((a.frameRate || 30) - (b.frameRate || 30)) > 0.75) throw new Error(`${name} uses ${(b.frameRate || 0).toFixed(2)} fps. Multi-clip projects currently require matching frame rates.`);
    if (Boolean(a.hdr) !== Boolean(b.hdr)) throw new Error(`${name} does not match the first clip's HDR/SDR format. Keep all clips HDR or all clips SDR in one project.`);
  }
}

function routeParam(value: string | string[]) { return Array.isArray(value) ? value[0] : value; }
function getProject(id: string) { const project = projects.get(id); if (!project) throw new Error('Project not found in the local project library.'); return project; }
async function sourceAvailable(project: Project) { const results = await Promise.all(projectClips(project).map((clip) => fs.stat(clip.sourcePath).then((stat) => stat.isFile()).catch(() => false))); return results.every(Boolean); }
async function requireSource(project: Project) { if (await sourceAvailable(project)) return; const missing: string[] = []; for (const clip of projectClips(project)) if (!await fs.stat(clip.sourcePath).then((stat) => stat.isFile()).catch(() => false)) missing.push(clip.sourceName); throw new Error(`Original source clip${missing.length === 1 ? '' : 's'} missing: ${missing.join(', ')}. Relink before this operation.`); }
async function touchProject(project: Project) { await saveProject(project); }
async function invalidateMotion(project: Project) { motionPlans.delete(project.id); await Promise.all([fs.rm(path.join(project.workDir, 'motion-plan.json'), { force: true }), fs.rm(path.join(project.workDir, 'motion'), { recursive: true, force: true })]); }
async function invalidateBroll(project: Project) { brollPlans.delete(project.id); await Promise.all([fs.rm(path.join(project.workDir, 'broll-plan.json'), { force: true }), invalidateMotion(project)]); await touchProject(project); }
async function invalidateSourceDerivedState(project: Project) {
  brollPlans.delete(project.id); await invalidateMotion(project); project.proxyPath = undefined; project.audioPath = undefined; project.transcript = undefined; project.edl = undefined;
  await Promise.all([
    fs.rm(path.join(project.workDir, 'proxy.mp4'), { force: true }),
    fs.rm(path.join(project.workDir, 'analysis.m4a'), { force: true }),
    fs.rm(path.join(project.workDir, 'transcript.json'), { force: true }),
    fs.rm(path.join(project.workDir, 'edl.json'), { force: true }),
    fs.rm(path.join(project.workDir, 'broll-plan.json'), { force: true }),
  ]);
  await touchProject(project);
}

function validateEdl(words: Word[], raw: any) {
  const index = new Map(words.map((word, i) => [word.id, i])); let previousEnd = -1; const ranges: KeepRange[] = [];
  for (const range of raw.keepRanges ?? []) { const start = index.get(range.startWordId); const end = index.get(range.endWordId); if (start === undefined || end === undefined || start > end) throw new Error('Invalid EDL word range'); if (start <= previousEnd) throw new Error('EDL ranges overlap or are out of order'); previousEnd = end; ranges.push({ startWordId: range.startWordId, endWordId: range.endWordId, reason: range.reason ?? '' }); }
  if (!ranges.length) throw new Error('The edit removed the entire video'); return { keepRanges: ranges, notes: Array.isArray(raw.notes) ? raw.notes : [] };
}
function rangesToSeconds(project: Project) {
  const words = project.transcript!.words; const index = new Map(words.map((word, i) => [word.id, i]));
  return project.edl!.keepRanges.map((range) => {
    const startIndex = index.get(range.startWordId)!; const endIndex = index.get(range.endWordId)!; const startWord = words[startIndex]; const endWord = words[endIndex];
    const previousRemovedWord = startIndex > 0 ? words[startIndex - 1] : undefined; const nextRemovedWord = endIndex < words.length - 1 ? words[endIndex + 1] : undefined;
    const paddedStart = Math.max(0, startWord.start - 0.08); const paddedEnd = Math.min(project.media.duration || Number.POSITIVE_INFINITY, endWord.end + 0.12);
    const start = previousRemovedWord ? Math.max(paddedStart, Math.min(startWord.start, previousRemovedWord.end + 0.01)) : paddedStart;
    const end = nextRemovedWord ? Math.min(paddedEnd, Math.max(endWord.end, nextRemovedWord.start - 0.01)) : paddedEnd;
    return { start, end };
  }).filter((range) => range.end > range.start);
}
function proxySize(media: MediaProfile, maxEdge = 720) { const width = media.width || 1280; const height = media.height || 720; const even = (v: number) => Math.max(2, Math.round(v / 2) * 2); if (width >= height) { const w = Math.min(maxEdge, width); return { width: even(w), height: even(height * w / width) }; } const h = Math.min(maxEdge, height); return { width: even(width * h / height), height: even(h) }; }
function sdrBt709VideoFilter(media: MediaProfile, leadingFilters: string[] = []) { return [...leadingFilters, colorVideoFilter(media)].join(','); }
function bt709ColorArgs() { return ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']; }
function splitSegmentsAtClipBoundaries(project: Project, segments: Array<{ start: number; end: number }>) { return segments.flatMap((segment) => splitTimelineRange(project, segment.start, segment.end).map((piece) => ({ start: piece.start, end: piece.end }))); }

function concatEntry(filePath: string) { return `file '${filePath.replaceAll("'", "'\\''")}'`; }
async function concatPreparedFiles(ffmpegBin: string, inputs: string[], outputPath: string) {
  if (inputs.length === 1) return inputs[0];
  const listPath = `${outputPath}.concat.txt`; await fs.writeFile(listPath, `${inputs.map(concatEntry).join('\n')}\n`); await fs.rm(outputPath, { force: true });
  try { await run(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', '-movflags', '+faststart', outputPath], undefined, 600_000); }
  finally { await fs.rm(listPath, { force: true }); }
  return outputPath;
}

const PROXY_COLOR_PIPELINE_VERSION = 2;

async function prepareProjectMedia(project: Project, includeProxy: boolean) {
  await requireSource(project); const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.'); const capabilities = await ffmpegCapabilities(settings.ffmpegBin); const clips = syncProjectTimeline(project); const dimensions = proxySize(project.media); const inputAcceleration = capabilities.videoToolboxDecode ? ['-hwaccel', 'videotoolbox'] : []; const proxyEncoder = capabilities.h264VideoToolbox ? ['-c:v', 'h264_videotoolbox', '-realtime', '1', '-prio_speed', '1', '-allow_sw', '1', '-b:v', '1500k', '-maxrate', '2500k', '-bufsize', '4M'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28'];
  for (const clip of clips) {
    const clipDir = path.join(project.workDir, 'clips', clip.id); await fs.mkdir(clipDir, { recursive: true }); const audioPath = path.join(clipDir, 'analysis.m4a'); const proxyPath = path.join(clipDir, 'proxy.mp4'); const proxyMetaPath = path.join(clipDir, 'proxy.meta.json');
    const audioReady = await fs.stat(audioPath).then((stat) => stat.isFile() && stat.size > 1000).catch(() => false); let proxyReady = await fs.stat(proxyPath).then((stat) => stat.isFile() && stat.size > 10_000).catch(() => false);
    if (proxyReady && clip.media.hdr) {
      const [existingProxy, proxyMeta] = await Promise.all([probe(proxyPath).catch(() => null), fs.readFile(proxyMetaPath, 'utf8').then((value) => JSON.parse(value)).catch(() => null)]);
      proxyReady = proxyMeta?.colorPipeline === PROXY_COLOR_PIPELINE_VERSION && existingProxy?.colorPrimaries === 'bt709' && existingProxy?.colorTransfer === 'bt709' && existingProxy?.colorSpace === 'bt709';
    }
    if (includeProxy && (!audioReady || !proxyReady)) {
      const rotation = rotationFilter(clip.media.rotation); const proxyFilter = [rotation, colorVideoFilter(clip.media), `scale=${dimensions.width}:${dimensions.height}:flags=fast_bilinear`, 'fps=30', 'format=yuv420p'].filter(Boolean).join(',');
      await run(settings.ffmpegBin, ['-hide_banner', '-y', '-noautorotate', '-display_rotation:v', '0', ...inputAcceleration, '-i', clip.sourcePath, '-map', '0:v:0', '-map', '0:a:0', '-vf', proxyFilter, ...proxyEncoder, ...bt709ColorArgs(), '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', proxyPath, '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'aac', '-b:a', '48k', audioPath], undefined, 7_200_000);
      await atomicWriteJson(proxyMetaPath, { colorPipeline: PROXY_COLOR_PIPELINE_VERSION, generatedAt: new Date().toISOString() });
    } else if (!audioReady) {
      await run(settings.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', clip.sourcePath, '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'aac', '-b:a', '48k', audioPath], undefined, 1_800_000);
    }
    clip.audioPath = audioPath; if (includeProxy) clip.proxyPath = proxyPath;
  }
  const combinedAudio = await concatPreparedFiles(settings.ffmpegBin, clips.map((clip) => clip.audioPath!), path.join(project.workDir, 'analysis.m4a')); project.audioPath = combinedAudio;
  if (includeProxy) { const combinedProxy = await concatPreparedFiles(settings.ffmpegBin, clips.map((clip) => clip.proxyPath!), path.join(project.workDir, 'proxy.mp4')); project.proxyPath = combinedProxy; }
  await touchProject(project); return { dimensions, hardware: capabilities.h264VideoToolbox };
}

async function renderBrollScenePreview(project: Project, plan: BrollPlan, sceneId: string, ffmpegBin: string) {
  const scene = plan.scenes.find((candidate) => candidate.id === sceneId); if (!scene) throw new Error('B-roll scene not found');
  const assetPath = scene.videoFile || scene.imageFile; if (!assetPath) throw new Error('Add or generate a B-roll image or video before previewing');
  let sourcePath = project.proxyPath && await fs.stat(project.proxyPath).then((stat) => stat.isFile()).catch(() => false) ? project.proxyPath : '';
  let sourceStart = scene.sourceStart;
  if (!sourcePath) { const clip = clipAtTimelineTime(project, scene.sourceStart); if (!clip) throw new Error('No source clip covers this B-roll scene'); if (scene.sourceEnd > clip.timelineEnd + 0.001) throw new Error('This B-roll scene crosses a clip boundary. Create the combined proxy before previewing it.'); sourcePath = clip.sourcePath; sourceStart = scene.sourceStart - clip.timelineStart; }
  const [sourceStat, assetStat] = await Promise.all([fs.stat(sourcePath), fs.stat(assetPath)]); const dimensions = proxySize(project.media, 720); const fps = Math.min(30, Math.max(15, project.media.frameRate || 30)); const duration = Math.max(0.5, Math.min(12, scene.sourceEnd - scene.sourceStart)); const template = scene.displayTemplate || plan.settings.displayTemplate || 'full-frame';
  const cacheKey = createHash('sha256').update(JSON.stringify({ previewPipeline: 6, sourcePath, sourceSize: sourceStat.size, sourceMtime: sourceStat.mtimeMs, start: sourceStart, assetPath, assetSize: assetStat.size, assetMtime: assetStat.mtimeMs, duration, template, width: dimensions.width, height: dimensions.height, fps })).digest('hex').slice(0, 16);
  const previewDir = path.join(project.workDir, 'previews', scene.id); const previewPath = path.join(previewDir, 'preview.mp4'); const segmentPath = path.join(previewDir, 'source-segment.mp4'); const metaPath = path.join(previewDir, 'preview.json'); await fs.mkdir(previewDir, { recursive: true });
  const [previewStat, cachedMeta] = await Promise.all([fs.stat(previewPath).catch(() => null), fs.readFile(metaPath, 'utf8').then((value) => JSON.parse(value)).catch(() => null)]);
  if (previewStat?.isFile() && previewStat.size > 10_000 && cachedMeta?.cacheKey === cacheKey) return { previewPath, cacheKey, duration, cached: true };

  const sourceMedia = await probe(sourcePath); const previewSourceFilter = sdrBt709VideoFilter(sourceMedia, [rotationFilter(sourceMedia.rotation), `scale=${dimensions.width}:${dimensions.height}:flags=fast_bilinear`, `fps=${fps.toFixed(6)}`].filter(Boolean));
  await run(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', sourceStart.toFixed(6), '-t', duration.toFixed(6), '-noautorotate', '-display_rotation:v', '0', '-i', sourcePath, '-map', '0:v:0', '-map', '0:a:0?', '-vf', previewSourceFilter, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '27', ...bt709ColorArgs(), '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', segmentPath], undefined, 300_000);
  const previewScene = { ...scene, sourceStart: 0, sourceEnd: duration, enabled: true }; const previewPlan: BrollPlan = { ...plan, orientation: dimensions.height >= dimensions.width ? 'portrait' : 'landscape', settings: { ...plan.settings, workflowMode: 'raw-video' }, scenes: [previewScene] };
  let mattePath: string | undefined;
  if (planNeedsPresenterMatte(previewPlan)) {
    const matte = await ensurePresenterMatte({ workDir: previewDir, sourcePath: segmentPath, proxyPath: segmentPath, width: dimensions.width, height: dimensions.height, ffmpegBin }); mattePath = matte.maskPath;
    if (!mattePath) throw new Error('Presenter cutout preview could not prepare its alpha mask');
  }
  const { filter, activeScenes } = buildBrollOverlayFilter({ plan: previewPlan, width: dimensions.width, height: dimensions.height, fps, presenterInputIndex: mattePath ? 2 : undefined, assetColors: { [scene.id]: await probe(assetPath) } });
  const brollInputs = activeScenes[0].videoFile ? ['-stream_loop', '-1', '-i', activeScenes[0].videoFile] : ['-loop', '1', '-framerate', String(fps), '-i', activeScenes[0].imageFile!]; const presenterInput = mattePath ? ['-i', mattePath] : [];
  await run(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', segmentPath, ...brollInputs, ...presenterInput, '-filter_complex', filter, '-map', '[vout]', '-map', '[aout]', '-t', duration.toFixed(6), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', ...bt709ColorArgs(), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', previewPath], undefined, 600_000);
  const resultStat = await fs.stat(previewPath).catch(() => null); if (!resultStat?.isFile() || resultStat.size < 10_000) throw new Error('Scene preview finished without creating a playable video');
  await atomicWriteJson(metaPath, { cacheKey, generatedAt: new Date().toISOString(), duration, template }); return { previewPath, cacheKey, duration, cached: false };
}

async function renderBrollProjectPreview(project: Project, plan: BrollPlan, ffmpegBin: string) {
  const proxyCandidate = project.proxyPath ? (path.isAbsolute(project.proxyPath) ? project.proxyPath : path.resolve(project.workDir, project.proxyPath)) : '';
  const proxyStat = await fs.stat(proxyCandidate).catch(() => null);
  if (!proxyCandidate || !proxyStat?.isFile() || proxyStat.size < 10_000) throw new Error('Create or restore the proxy video before previewing the complete B-roll video.');

  const resolvedScenes = await Promise.all(plan.scenes.map(async (scene) => {
    const [imageFile, videoFile] = await Promise.all([
      resolveBrollAssetPath(project.workDir, scene, 'image'),
      resolveBrollAssetPath(project.workDir, scene, 'video'),
    ]);
    return { ...scene, imageFile, videoFile };
  }));
  const activeScenes = resolvedScenes.filter((scene) => scene.enabled && (scene.videoFile || scene.imageFile));
  if (!activeScenes.length) throw new Error('Add at least one enabled B-roll image or video before previewing');

  const proxyMedia = await probe(proxyCandidate);
  const dimensions = proxySize(proxyMedia, 720);
  const fps = Math.min(30, Math.max(15, proxyMedia.frameRate || project.media.frameRate || 30));
  const cleanedSegments = plan.settings.workflowMode === 'cleaned-video' && project.transcript?.words.length && project.edl?.keepRanges.length ? rangesToSeconds(project) : undefined;
  const previewDuration = cleanedSegments?.length
    ? cleanedSegments.reduce((total, segment) => total + Math.max(0, segment.end - segment.start), 0)
    : proxyMedia.duration;
  if (!Number.isFinite(previewDuration) || previewDuration <= 0) throw new Error('The proxy video has no usable duration for previewing.');

  const assetStats = await Promise.all(activeScenes.map(async (scene) => {
    const assetPath = scene.videoFile || scene.imageFile!;
    const stat = await fs.stat(assetPath);
    return { id: scene.id, path: assetPath, size: stat.size, mtime: stat.mtimeMs };
  }));
  const cacheKey = createHash('sha256').update(JSON.stringify({
    previewPipeline: 1,
    proxyPath: proxyCandidate,
    proxySize: proxyStat.size,
    proxyMtime: proxyStat.mtimeMs,
    duration: proxyMedia.duration,
    width: dimensions.width,
    height: dimensions.height,
    fps,
    cleanedSegments,
    workflowMode: plan.settings.workflowMode,
    displayTemplate: plan.settings.displayTemplate,
    scenes: activeScenes.map((scene) => ({
      id: scene.id,
      sourceStart: scene.sourceStart,
      sourceEnd: scene.sourceEnd,
      displayTemplate: scene.displayTemplate,
      imageFile: scene.imageFile,
      videoFile: scene.videoFile,
      generatedAt: scene.generatedAt,
      videoGeneratedAt: scene.videoGeneratedAt,
    })),
    assetStats,
  })).digest('hex').slice(0, 16);
  const previewDir = path.join(project.workDir, 'previews', 'project');
  const previewPath = path.join(previewDir, 'preview.mp4');
  const metaPath = path.join(previewDir, 'preview.json');
  await fs.mkdir(previewDir, { recursive: true });
  const [previewOutputStat, cachedMeta] = await Promise.all([
    fs.stat(previewPath).catch(() => null),
    fs.readFile(metaPath, 'utf8').then((value) => JSON.parse(value)).catch(() => null),
  ]);
  if (previewOutputStat?.isFile() && previewOutputStat.size > 10_000 && cachedMeta?.cacheKey === cacheKey) {
    return { previewPath, cacheKey, duration: Number(cachedMeta.duration) || previewDuration, cached: true, sceneCount: activeScenes.length };
  }

  const previewPlan: BrollPlan = {
    ...plan,
    settings: { ...plan.settings, workflowMode: 'raw-video' },
    scenes: resolvedScenes,
  };
  let mattePath: string | undefined;
  if (planNeedsPresenterMatte(previewPlan)) {
    const matte = await ensurePresenterMatte({ workDir: previewDir, sourcePath: proxyCandidate, proxyPath: proxyCandidate, width: dimensions.width, height: dimensions.height, ffmpegBin });
    mattePath = matte.maskPath;
    if (!mattePath) throw new Error('Presenter cutout preview could not prepare its alpha mask');
  }
  const assetColors: Record<string, MediaProfile> = {};
  for (const scene of activeScenes) assetColors[scene.id] = await probe((scene.videoFile || scene.imageFile)!);
  const includeAudio = Boolean(proxyMedia.audioCodec);
  const baseVideoFilter = sdrBt709VideoFilter(proxyMedia, [rotationFilter(proxyMedia.rotation), `scale=${dimensions.width}:${dimensions.height}:flags=fast_bilinear`, `fps=${fps.toFixed(6)}`].filter(Boolean));
  const { filter, activeScenes: filterScenes } = buildBrollOverlayFilter({
    plan: previewPlan,
    width: dimensions.width,
    height: dimensions.height,
    fps,
    cleanedSegments: cleanedSegments?.length ? cleanedSegments : undefined,
    presenterInputIndex: mattePath ? activeScenes.length + 1 : undefined,
    includeAudio,
    baseVideoFilter,
    assetColors,
  });
  const brollInputs = filterScenes.flatMap((scene) => scene.videoFile
    ? ['-stream_loop', '-1', '-i', scene.videoFile]
    : ['-loop', '1', '-framerate', String(fps), '-i', scene.imageFile!]);
  const presenterInput = mattePath ? ['-i', mattePath] : [];
  const audioOutput = includeAudio ? ['-map', '[aout]', '-c:a', 'aac', '-b:a', '96k'] : ['-an'];
  await run(ffmpegBin, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-noautorotate', '-display_rotation:v', '0', '-i', proxyCandidate,
    ...brollInputs, ...presenterInput,
    '-filter_complex', filter,
    '-map', '[vout]', ...audioOutput,
    '-t', previewDuration.toFixed(6),
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p',
    ...bt709ColorArgs(), '-movflags', '+faststart', previewPath,
  ], undefined, 900_000);
  const resultStat = await fs.stat(previewPath).catch(() => null);
  if (!resultStat?.isFile() || resultStat.size < 10_000) throw new Error('Complete B-roll preview finished without creating a playable video');
  await atomicWriteJson(metaPath, { cacheKey, generatedAt: new Date().toISOString(), duration: previewDuration, sceneCount: activeScenes.length });
  return { previewPath, cacheKey, duration: previewDuration, cached: false, sceneCount: activeScenes.length };
}

async function ensureAnalysisAudio(project: Project) {
  if (project.audioPath) { const exists = await fs.stat(project.audioPath).catch(() => null); if (exists?.isFile()) return project.audioPath; }
  await prepareProjectMedia(project, false); if (!project.audioPath) throw new Error('Analysis audio was not created'); return project.audioPath;
}
const TIMING_WARNING = 'The exact word timing could not be made for this talk.';
/** An account whose reels are in English (studio scriptLanguage; Jithu English, owner 2026-12-19). */
const englishAccount = async (project: Project) => (await loadStudioSettings(await projectStudioAccount(project)).catch(() => null))?.scriptLanguage === 'english';
/** The approved script behind a reel's AI voice, when the account writes in English: found by the voice's upload
 *  (narration/<id>/job.json). Malayalam accounts keep the transcriber (Manglish spellings). */
async function knownEnglishScript(project: Project): Promise<string | undefined> {
  if (!await englishAccount(project)) return undefined;
  const account = await projectStudioAccount(project);
  const uploadId = path.basename(path.dirname(project.sourcePath ?? ''));
  const dir = path.join(account ? path.join(studioDir(), 'accounts', account.id.replace(/[^a-zA-Z0-9_-]/g, '')) : studioDir(), 'narration');
  for (const id of await fs.readdir(dir).catch(() => [] as string[])) {
    const job = await fs.readFile(path.join(dir, id, 'job.json'), 'utf8').then((text) => JSON.parse(text) as { uploadId?: string }, () => null);
    if (!uploadId || job?.uploadId !== uploadId) continue;
    const script = await fs.readFile(path.join(dir, id, 'script.json'), 'utf8').then((text) => JSON.parse(text) as StickScript, () => null);
    if (!script || script.duo?.length) return undefined;
    return script.lines.join(' ').trim() || undefined;
  }
  return undefined;
}
async function transcribeProject(project: Project) {
  if (project.transcript?.words.length) return project.transcript;
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const audioPath = await ensureAnalysisAudio(project);
  // An English AI voice: its approved script is the transcript, timed to the voice (no transcriber; see alignKnownScript).
  const script = settings.elevenLabsApiKey ? await knownEnglishScript(project).catch(() => undefined) : undefined;
  const known = script ? await alignKnownScript(audioPath, script, { apiKey: settings.elevenLabsApiKey!, ffmpegBin: settings.ffmpegBin, workDir: project.workDir })
    .then((transcript) => { console.log(`[reel ${project.id}] captions from the script (${transcript.words.length} words timed)`); return transcript; },
      (error) => { console.error(`[reel ${project.id}] script timing failed, transcribing instead:`, error instanceof Error ? error.message : error); return undefined; }) : undefined;
  const result = known ?? await transcribeAudio(audioPath, {
    provider: settings.sttProvider, ffmpegBin: settings.ffmpegBin, workDir: project.workDir,
    geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiSttModel, elevenLabsApiKey: settings.elevenLabsApiKey,
    onNote: (line) => console.log(`[reel ${project.id}] ${line}`),
  });
  const words = result.words;
  project.transcript = { text: result.text, words };
  project.edl = { keepRanges: [{ startWordId: words[0].id, endWordId: words.at(-1)!.id, reason: 'Original recording' }], notes: [] }; await invalidateBroll(project);
  // alignFailed: the exact word timing could not be made, so cuts and pictures sit on Gemini's rougher times (the reel says so).
  const alignFailed = 'alignFailed' in result ? result.alignFailed : undefined;
  await Promise.all([atomicWriteJson(path.join(project.workDir, 'transcript.json'), { ...project.transcript, language: result.language, provider: result.provider, model: result.model, aligned: result.aligned, ...(alignFailed ? { alignFailed } : {}) }), touchProject(project)]);
  return project.transcript;
}

function defaultBitRate(media: MediaProfile, hevc: boolean) { const pixels = (media.width || 1920) * (media.height || 1080); const highFps = (media.frameRate || 30) > 35; if (pixels >= 3840 * 2000) return hevc ? (highFps ? 70_000_000 : 45_000_000) : (highFps ? 95_000_000 : 65_000_000); if (pixels >= 1920 * 1000) return hevc ? (highFps ? 25_000_000 : 16_000_000) : (highFps ? 35_000_000 : 22_000_000); return hevc ? 10_000_000 : 14_000_000; }
function exportBitRate(media: MediaProfile, hevc: boolean, mode: 'fast' | 'quality') { const baseline = media.bitRate || defaultBitRate(media, hevc); const floor = defaultBitRate(media, hevc); const desired = mode === 'quality' ? Math.max(floor, baseline * 1.05) : Math.max(floor * 0.75, baseline * 0.78); return Math.min(140_000_000, Math.round(desired)); }
function formatBitRate(value: number) { return `${Math.max(1, Math.round(value / 1000))}k`; }
function sourceBitDepth(pixelFormat?: string) { const match = String(pixelFormat ?? '').toLowerCase().match(/(9|10|12|14|16)(?:le|be)?$/); return match ? Number(match[1]) : 8; }
function hevcOutputPixelFormat(media: MediaProfile) { return media.hdr || sourceBitDepth(media.pixelFormat) > 8 ? 'yuv420p10le' : 'yuv420p'; }
function encodingArgs(project: Project, capabilities: FfmpegCapabilities, mode: 'fast' | 'quality', forceSdr = false) {
  const sourceCodec = String(project.media.videoCodec || '').toLowerCase(); const useHevc = !forceSdr && (project.media.hdr || sourceCodec === 'hevc' || sourceCodec === 'h265'); const hardware = useHevc ? capabilities.hevcVideoToolbox : capabilities.h264VideoToolbox; const targetBitRate = exportBitRate(project.media, useHevc, mode); const pixelFormat = forceSdr ? 'yuv420p' : hevcOutputPixelFormat(project.media); const main10 = pixelFormat === 'yuv420p10le';
  if (hardware) { const encoder = useHevc ? 'hevc_videotoolbox' : 'h264_videotoolbox'; return { encoder, hardware, targetBitRate, args: ['-c:v', encoder, '-allow_sw', '1', ...(mode === 'fast' ? ['-realtime', '1', '-prio_speed', '1'] : []), '-b:v', formatBitRate(targetBitRate), '-maxrate', formatBitRate(Math.round(targetBitRate * 1.2)), '-bufsize', formatBitRate(Math.round(targetBitRate * 2)), ...(useHevc ? ['-pix_fmt', main10 ? 'p010le' : pixelFormat, '-tag:v', 'hvc1', ...(main10 ? ['-profile:v', 'main10'] : [])] : forceSdr ? ['-pix_fmt', 'yuv420p'] : [])] }; }
  if (useHevc) return { encoder: 'libx265', hardware: false, targetBitRate, args: ['-c:v', 'libx265', '-preset', mode === 'fast' ? 'veryfast' : 'fast', '-crf', mode === 'fast' ? '19' : '16', '-pix_fmt', pixelFormat, '-tag:v', 'hvc1'] };
  return { encoder: 'libx264', hardware: false, targetBitRate, args: ['-c:v', 'libx264', '-preset', mode === 'fast' ? 'superfast' : 'veryfast', '-crf', mode === 'fast' ? '19' : '17', ...(forceSdr ? ['-pix_fmt', 'yuv420p'] : [])] };
}
function colorArgs(project: Project) { const args: string[] = []; if (project.media.colorPrimaries) args.push('-color_primaries', project.media.colorPrimaries); if (project.media.colorTransfer) args.push('-color_trc', project.media.colorTransfer); if (project.media.colorSpace) args.push('-colorspace', project.media.colorSpace); return args; }
function parseFfmpegTime(value: string) { const parts = value.split(':').map(Number); if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return 0; return parts[0] * 3600 + parts[1] * 60 + parts[2]; }
type CheckpointRange = { start: number; end: number; duration: number };
function checkpointRanges(segments: Array<{ start: number; end: number }>, scenes: BrollPlan['scenes'], targetDuration = 12) {
  const ranges: CheckpointRange[] = [];
  for (const segment of segments) {
    let cursor = Math.max(0, segment.start); const segmentEnd = Math.max(cursor, segment.end);
    while (segmentEnd - cursor > 0.01) {
      let boundary = Math.min(segmentEnd, cursor + targetDuration);
      if (boundary < segmentEnd) {
        const crossing = scenes.filter((scene) => scene.enabled && (scene.videoFile || scene.imageFile) && scene.sourceStart < boundary && scene.sourceEnd > boundary);
        if (crossing.length) boundary = Math.min(segmentEnd, Math.max(...crossing.map((scene) => scene.sourceEnd)));
        if (segmentEnd - boundary < 2) boundary = segmentEnd;
      }
      if (boundary <= cursor + 0.01) boundary = segmentEnd;
      ranges.push({ start: cursor, end: boundary, duration: boundary - cursor }); cursor = boundary;
    }
  }
  return ranges;
}
async function checkpointSignature(filePath: string) { const stat = await fs.stat(filePath); return { path: filePath, size: stat.size, mtimeMs: Math.round(stat.mtimeMs) }; }
async function checkpointFingerprint(options: { project: Project; plan?: BrollPlan; mattePaths?: string[]; mode: 'fast' | 'quality'; segments: Array<{ start: number; end: number }>; encodingArgs: string[]; fps: number }) {
  const activeScenes = options.plan?.scenes.filter((scene) => scene.enabled && (scene.videoFile || scene.imageFile)) ?? []; const files = [...projectClips(options.project).map((clip) => clip.sourcePath), ...(options.mattePaths ?? []), ...activeScenes.map((scene) => scene.videoFile || scene.imageFile)].filter((value): value is string => Boolean(value)); const signatures = await Promise.all(files.map(checkpointSignature));
  const payload = { pipeline: 7, signatures, mode: options.mode, segments: options.segments, encodingArgs: options.encodingArgs, fps: options.fps, width: options.project.media.width, height: options.project.media.height, color: [options.project.media.colorPrimaries, options.project.media.colorTransfer, options.project.media.colorSpace], scenes: activeScenes.map((scene) => ({ id: scene.id, start: scene.sourceStart, end: scene.sourceEnd, template: scene.displayTemplate || options.plan?.settings.displayTemplate, file: scene.videoFile || scene.imageFile })) };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 24);
}
/** Exports are encodes someone is waiting for: the 'now' lane of the shared queue, with the whole computer (server/governor.ts). */
function runTrackedExportProcess(projectId: string, command: string, args: string[], onProgress?: (seconds: number, speed: string, frame: number) => void) {
  return cpuWork('export', 'all', () => runTrackedExportProcessNow(projectId, command, args, onProgress), { lane: 'now', stopped: () => Boolean(exportJobs.get(projectId)?.stopRequested) });
}
function runTrackedExportProcessNow(projectId: string, command: string, args: string[], onProgress?: (seconds: number, speed: string, frame: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, ['-hide_banner', '-y', '-nostats', '-progress', 'pipe:1', ...args], { shell: false, windowsHide: true }); exportProcesses.set(projectId, child); let stdoutBuffer = ''; let stderr = ''; let speed = ''; let frame = 0; let seconds = 0; let settled = false;
    const finish = (error?: Error) => { if (settled) return; settled = true; if (exportProcesses.get(projectId) === child) exportProcesses.delete(projectId); error ? reject(error) : resolve(); };
    const handleLine = (line: string) => { const equals = line.indexOf('='); if (equals < 0) return; const key = line.slice(0, equals); const value = line.slice(equals + 1); if (key === 'out_time') seconds = parseFfmpegTime(value); else if (key === 'out_time_us' || key === 'out_time_ms') seconds = Number(value) / 1_000_000; else if (key === 'speed') speed = value; else if (key === 'frame') frame = Number(value) || frame; onProgress?.(seconds, speed, frame); };
    child.stdout.on('data', (chunk) => { stdoutBuffer += chunk.toString(); let newline = stdoutBuffer.indexOf('\n'); while (newline >= 0) { handleLine(stdoutBuffer.slice(0, newline).trim()); stdoutBuffer = stdoutBuffer.slice(newline + 1); newline = stdoutBuffer.indexOf('\n'); } }); child.stderr.on('data', (chunk) => { stderr = `${stderr}${chunk.toString()}`.slice(-12000); }); child.on('error', (error) => finish(error)); child.on('close', (code, signal) => code === 0 ? finish() : finish(new Error(stderr || `FFmpeg exited with ${signal || `code ${code}`}`)));
  });
}
function launchCheckpointExport(options: { projectId: string; command: string; sessionDir: string; fingerprint: string; outputPath: string; encoder: string; ranges: CheckpointRange[]; buildPartArgs: (range: CheckpointRange, outputPath: string) => string[]; audioArgs: (outputPath: string) => string[] }) {
  const { projectId, command, sessionDir, fingerprint, outputPath, encoder, ranges } = options; const totalDuration = ranges.reduce((sum, range) => sum + range.duration, 0); const partPath = (index: number) => path.join(sessionDir, `part-${String(index).padStart(4, '0')}.mp4`); const manifestPath = path.join(sessionDir, 'manifest.json');
  const job: ExportJob = { state: 'running', progress: 0, outTime: '00:00:00.000000', speed: 'Checking saved checkpoints…', frame: 0, outputPath, encoder, checkpointCompleted: 0, checkpointTotal: ranges.length, resumable: true, resumed: false, startedAt: Date.now() }; exportJobs.set(projectId, job);
  void (async () => {
    const completed = new Set<number>();
    for (let index = 0; index < ranges.length; index += 1) { const stat = await fs.stat(partPath(index)).catch(() => null); if (stat?.isFile() && stat.size > 10_000) completed.add(index); }
    const resumed = completed.size > 0; const completedDuration = () => [...completed].reduce((sum, index) => sum + ranges[index].duration, 0); Object.assign(job, { progress: totalDuration ? completedDuration() / totalDuration * 92 : 0, speed: resumed ? `Resuming · ${completed.size}/${ranges.length} checkpoints ready` : 'Starting checkpoint 1', checkpointCompleted: completed.size, resumed });
    const saveManifest = () => atomicWriteJson(manifestPath, { version: 1, fingerprint, updatedAt: new Date().toISOString(), completed: [...completed].sort((a, b) => a - b), ranges });
    try {
      await saveManifest();
      for (let index = 0; index < ranges.length; index += 1) {
        if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped · checkpoints saved'; return; }
        if (completed.has(index)) continue; const range = ranges[index]; const partialPath = `${partPath(index)}.partial.mp4`; await fs.rm(partialPath, { force: true }); job.speed = `Checkpoint ${index + 1}/${ranges.length}`;
        try { await runTrackedExportProcess(projectId, command, options.buildPartArgs(range, partialPath), (seconds, speed, frame) => { job.progress = totalDuration ? Math.min(92, (completedDuration() + Math.min(range.duration, Math.max(0, seconds))) / totalDuration * 92) : 0; job.speed = `Checkpoint ${index + 1}/${ranges.length}${speed ? ` · ${speed}` : ''}`; job.frame = frame; }); }
        catch (error) { await fs.rm(partialPath, { force: true }); if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped · checkpoints saved'; job.checkpointCompleted = completed.size; return; } throw error; }
        await fs.rename(partialPath, partPath(index)); completed.add(index); job.checkpointCompleted = completed.size; await saveManifest();
      }
      if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped · checkpoints saved'; return; }
      const concatPath = path.join(sessionDir, 'parts.txt'); const joinedVideo = path.join(sessionDir, 'joined-video.mp4'); const audioPath = path.join(sessionDir, 'audio.m4a'); await fs.writeFile(concatPath, `${ranges.map((_range, index) => `file '${partPath(index).replaceAll("'", "'\\''")}'`).join('\n')}\n`);
      job.progress = 94; job.speed = 'Joining checkpoint video'; await runTrackedExportProcess(projectId, command, ['-f', 'concat', '-safe', '0', '-i', concatPath, '-map', '0:v:0', '-c', 'copy', joinedVideo]);
      job.progress = 96; job.speed = 'Rendering final audio'; await runTrackedExportProcess(projectId, command, options.audioArgs(audioPath));
      job.progress = 98; job.speed = 'Muxing final video'; await runTrackedExportProcess(projectId, command, ['-i', joinedVideo, '-i', audioPath, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-shortest', '-movflags', '+faststart', outputPath]);
      job.state = 'completed'; job.progress = 100; job.speed = 'Checkpoint render complete'; job.resumable = false; await fs.rm(sessionDir, { recursive: true, force: true });
    } catch (error) {
      if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped · checkpoints saved'; }
      else { job.state = 'failed'; job.speed = ''; job.error = error instanceof Error ? error.message : String(error); }
      job.checkpointCompleted = completed.size; await fs.rm(outputPath, { force: true }).catch(() => undefined); await saveManifest().catch(() => undefined);
    }
  })();
}
function route(handler: (req: express.Request, res: express.Response) => Promise<void>) { return (req: express.Request, res: express.Response) => { handler(req, res).catch((error) => res.status(Number(error?.status) || 500).json({ error: error instanceof Error ? error.message : String(error) })); }; }

function clipForRange(project: Project, range: { start: number; end: number }) { const clip = clipAtTimelineTime(project, Math.min(range.end - 0.0001, range.start + 0.0001)); if (!clip || range.end > clip.timelineEnd + 0.001) throw new Error('Render range crosses a source clip boundary'); return clip; }
function timelineAudioArgs(project: Project, segments: Array<{ start: number; end: number }>, outputPath: string) {
  const pieces = segments.flatMap((segment) => splitTimelineRange(project, segment.start, segment.end)); if (!pieces.length) throw new Error('The audio timeline is empty');
  const inputs = pieces.flatMap((piece) => ['-ss', piece.localStart.toFixed(6), '-t', (piece.localEnd - piece.localStart).toFixed(6), '-i', piece.clip.sourcePath]);
  if (pieces.length === 1) return [...inputs, '-map', '0:a:0', '-vn', '-c:a', 'aac', '-b:a', '256k', outputPath];
  const prepared = pieces.map((_piece, index) => `[${index}:a]asetpts=PTS-STARTPTS[a${index}]`).join(';'); const labels = pieces.map((_piece, index) => `[a${index}]`).join(''); const filter = `${prepared};${labels}concat=n=${pieces.length}:v=0:a=1[aout]`;
  return [...inputs, '-filter_complex', filter, '-map', '[aout]', '-vn', '-c:a', 'aac', '-b:a', '256k', outputPath];
}

function localPlanForClip(plan: BrollPlan, clip: ProjectClip) {
  const scenes = plan.scenes.filter((scene) => scene.enabled && scene.sourceEnd > clip.timelineStart && scene.sourceStart < clip.timelineEnd).map((scene) => ({ ...scene, sourceStart: Math.max(scene.sourceStart, clip.timelineStart) - clip.timelineStart, sourceEnd: Math.min(scene.sourceEnd, clip.timelineEnd) - clip.timelineStart }));
  return { ...plan, settings: { ...plan.settings, workflowMode: 'raw-video' as const }, scenes };
}
function presenterMatteSpecForClip(plan: BrollPlan, clip: ProjectClip): PresenterMatteSpecInput {
  const localPlan = localPlanForClip(plan, clip);
  const defaultTemplate = localPlan.settings.displayTemplate || 'full-frame';
  const windows = localPlan.scenes
    .filter((scene) => scene.enabled && (scene.imageFile || scene.videoFile) && displayTemplateNeedsPresenterMatte(scene.displayTemplate || defaultTemplate))
    .map((scene) => ({ start: scene.sourceStart, end: scene.sourceEnd }));
  return {
    fps: clip.media.frameRate || 30,
    sourceDuration: clip.media.duration,
    width: clip.media.width || 1080,
    height: clip.media.height || 1920,
    windows,
  };
}
async function ensureProjectPresenterMattes(project: Project, plan: BrollPlan, ffmpegBin: string, onProgress?: (completed: number, total: number, clip: ProjectClip) => void) {
  const result = new Map<string, string>();
  const clips = projectClips(project).filter((clip) => planNeedsPresenterMatte(localPlanForClip(plan, clip)));
  for (let index = 0; index < clips.length; index += 1) {
    const clip = clips[index]; onProgress?.(index, clips.length, clip); const clipDir = path.join(project.workDir, 'clips', clip.id); const matte = await ensurePresenterMatte({ workDir: clipDir, sourcePath: clip.sourcePath, proxyPath: clip.proxyPath, width: clip.media.width, height: clip.media.height, ffmpegBin, spec: presenterMatteSpecForClip(plan, clip) }); if (!matte.maskPath) throw new Error(`Presenter matte was not created for ${clip.sourceName}`); result.set(clip.id, matte.maskPath); onProgress?.(index + 1, clips.length, clip);
  }
  return result;
}

// ---- Phone/remote support: uploads replace native file pickers, exports land in the project for download.
async function uploadsDir() { return path.join(path.dirname((await resolvedSettings()).projectsDir), 'uploads'); }
/** Requests from anything but this computer (e.g. through the Cloudflare tunnel) cannot use desktop file dialogs. */
function isRemoteRequest(req: express.Request) { return !['localhost', '127.0.0.1', '::1', '[::1]'].includes(req.hostname); }
/** Files the browser uploaded (body.uploadIds), or the desktop file picker when the request is local. */
async function uploadedOr(req: express.Request, kind: UploadKind, pick: () => Promise<string[]>) {
  const ids = Array.isArray(req.body?.uploadIds) ? req.body.uploadIds.map(String) : [];
  if (ids.length) { const dir = await uploadsDir(); return Promise.all(ids.map((id: string) => completedUploadPath(dir, id, kind))); }
  if (isRemoteRequest(req)) throw new Error('Upload the file from this device first.');
  return (await pick()).filter(Boolean);
}
const exportsDir = (project: Project) => path.join(project.workDir, 'exports');
/** Remote requests (or delivery: "download") render into the project's exports folder; local ones keep the save dialog. */
async function outputFor(req: express.Request, project: Project, defaultName: string, pick: () => Promise<string>) {
  if (req.body?.delivery === 'download' || isRemoteRequest(req)) {
    await fs.mkdir(exportsDir(project), { recursive: true });
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    return path.join(exportsDir(project), `${stamp}-${defaultName}`);
  }
  return pick();
}
/** A new export file name (timestamped; never one that exists, so two outputs in the same second do not collide). */
async function freshExportPath(project: Project, suffix: string) {
  await fs.mkdir(exportsDir(project), { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  for (let n = 0; ; n++) {
    const file = path.join(exportsDir(project), `${stamp}${n ? `-${n}` : ''}-${suffix}`);
    if (!(await fs.stat(file).catch(() => null))) return file;
  }
}
function downloadUrlFor(project: Project, outputPath?: string) {
  if (!outputPath || path.dirname(outputPath) !== exportsDir(project)) return undefined;
  return `/api/projects/${project.id}/exports/${encodeURIComponent(path.basename(outputPath))}`;
}

app.post('/api/uploads', route(async (req, res) => { const meta = await createUpload(await uploadsDir(), { name: req.body?.name, size: req.body?.size }); res.json({ id: meta.id, received: 0, size: meta.size, kind: meta.kind }); }));
app.get('/api/uploads/:uploadId', route(async (req, res) => { const meta = await readUpload(await uploadsDir(), routeParam(req.params.uploadId)); res.json({ id: meta.id, received: meta.received, size: meta.size, complete: meta.complete, kind: meta.kind }); }));
app.put('/api/uploads/:uploadId', (req, res) => {
  void (async () => {
    try {
      const meta = await appendChunk(await uploadsDir(), routeParam(req.params.uploadId), Number(req.query.offset), req);
      res.json({ id: meta.id, received: meta.received, size: meta.size, complete: meta.complete });
    } catch (error: any) {
      res.status(error?.status ?? 500).json({ error: error instanceof Error ? error.message : String(error), expected: error?.expected });
    }
  })();
});
app.get('/api/projects/:id/exports/:file', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const name = path.basename(routeParam(req.params.file));
  const file = path.join(exportsDir(project), name); const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) { // cleaned up here: the copy kept for good in R2 (work/…), else the posted reel's 14-day copy
    const key = project.r2Work?.[file] ?? project.r2Videos?.[name]; const r2 = key ? await loadR2(CONFIG_DIR) : null;
    if (key && r2) return void res.redirect(302, linkFor(r2, key, 3600));
    return void res.status(404).json({ error: project.mediaCleanedAt ? 'This reel was posted more than 14 days ago; its video is no longer kept.' : 'Export not found' });
  }
  // Always check with the server (ETag/Last-Modified make that a cheap 304). It was cached for 7 days, but some steps
  // remake a file under the same name, and a stale or half-cached copy came out as a corrupted save (owner, 2026-12-06).
  res.setHeader('Cache-Control', 'private, no-cache');
  // The size, for the phone to check the whole file arrived (the tunnel may drop Content-Length): src/verifiedFile.ts.
  res.setHeader('X-File-Size', String(stat.size));
  // ?w=120: a small copy of a cover for the phone's lists (server/list-thumb.ts), not the 1080 px original.
  const width = req.query.inline ? thumbWidth(req.query.w, name) : 0;
  if (width) return void res.sendFile(await listThumb(file, stat, width, (await resolvedSettings()).ffmpegBin));
  if (req.query.inline) return void res.sendFile(file); // plays in the page's video player
  res.download(file, name.replace(/^\d{8}-\d{6}-/, ''));
}));

// The reel's own PDF guide (server/reel-guide.ts): ?inline=1 opens it in the browser, else it downloads under its title.
app.get('/api/projects/:id/guide.pdf', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const file = guidePdf(project.workDir);
  if (!(await fs.stat(file).catch(() => null))?.isFile()) return void res.status(404).json({ error: 'This reel has no PDF guide.' });
  const title = await fs.readFile(path.join(path.dirname(file), 'content.json'), 'utf8').then((t) => String(JSON.parse(t).title ?? ''), () => '');
  res.setHeader('Cache-Control', 'private, no-cache'); // it can be made again under the same name
  if (req.query.inline) { res.setHeader('Content-Type', 'application/pdf'); return void res.sendFile(file); }
  res.download(file, guideFileName(title || project.name));
}));

/**
 * Who a reel's PDF belongs to: its signer, the Instagram it asks to follow, and whose freebie page it goes on
 * (catalogue.srshti.co.in/jithu for Jithu's reels, /ananthu for the owner's own account, else the clinic's account).
 */
async function guideSigner(project: Project) {
  const workspaceId = projectWorkspaceId(project);
  const [clinic, workspace, persona] = await Promise.all([loadClinic(workspaceId).catch(() => ({} as Awaited<ReturnType<typeof loadClinic>>)), workspaceFor(workspaceId), guidePersonaFor(project)]);
  return { who: whoSlug(persona?.id || workspaceId), author: persona?.name || clinic.doctorName || clinic.clinicName || workspace.name || 'PractiReel', instagram: persona?.instagram || clinic.instagram, whatsapp: persona?.whatsapp };
}
/** The reel's Instagram cover, so people on the PDF page see which reel it is: the pose thumbnail, else the cover. */
async function reelCoverFile(project: Project) {
  const thumb = await loadStickThumb(project).catch(() => null);
  const job = await loadAutoJob(project).catch(() => null);
  const candidates = [thumb?.state === 'ready' && thumb.file ? path.join(exportsDir(project), thumb.file) : '', job?.package?.thumbnailPath ?? '', path.join(exportsDir(project), 'stick-cover.jpg')];
  for (const file of candidates) if (file && (await fs.stat(file).catch(() => null))?.isFile()) return file;
  return null;
}
async function publishGuideFor(project: Project, log: (line: string) => void, keyword?: string, cover?: string) {
  const signer = await guideSigner(project); const content = await guideContent(project.workDir);
  const link = await publishReelGuide({ workDir: project.workDir, owner: project.id, ...signer, log,
    reel: { keyword: keyword ?? (await publishedGuide(project.workDir))?.keyword ?? String(content.keyword ?? ''), title: project.name, cover: cover ?? await reelCoverFile(project) } });
  const job = await loadAutoJob(project).catch(() => null);
  if (job) { job.guideLink = link.url; job.guidePdfLink = link.pdfUrl; await persistAutoJob(project, job); }
  return link;
}
/** The reel's words: the edited talk (Auto/hybrid reels), else the stick script, else the transcript. */
async function reelTalk(project: Project) {
  const read = (file: string) => fs.readFile(path.join(project.workDir, file), 'utf8').then((t) => JSON.parse(t) as { words?: Array<{ text: string }>; caption?: string }, () => null);
  for (const file of ['auto/edited-words.json', 'stick-draft.json', 'transcript.json']) { const words = (await read(file))?.words; if (words?.length) return words.map((w) => w.text).join(' '); }
  return project.transcript?.words?.map((w) => w.text).join(' ') ?? '';
}
/** The talk and the post caption: where a reel says "comment X for the PDF". */
async function reelAskText(project: Project) {
  const caption = await fs.readFile(path.join(project.workDir, 'stick-caption.json'), 'utf8').then((t) => String((JSON.parse(t) as { caption?: string }).caption ?? ''), () => '');
  return `${await reelTalk(project)}\n${caption}`;
}

/**
 * The whole PDF pipeline for a reel, in our carousel design (server/reel-guide.ts): write it (from the talk, or from
 * your own PDF in guide/original.pdf), print it, put it on catalogue.srshti.co.in/<who> with the reel's cover. Its
 * state is in guide/state.json so the PDF card can show "being made". With your own PDF, a failed redesign still
 * leaves your original on the page.
 */
const guideRuns = new Set<string>();
type GuideRunState = { state: 'making' | 'ready' | 'failed'; error?: string; startedAt?: number; plain?: boolean };
const guideStateFile = (project: Project) => path.join(reelGuideDir(project.workDir), 'state.json');
async function makeAndPublishGuide(project: Project, options: { fromOriginal?: boolean; keyword?: string } = {}) {
  if (guideRuns.has(project.id)) throw Object.assign(new Error('This reel\'s PDF is already being made.'), { status: 409 });
  guideRuns.add(project.id); const log = (line: string) => console.log(`[guide ${project.id}] ${line}`);
  await fs.mkdir(reelGuideDir(project.workDir), { recursive: true });
  const setState = (state: GuideRunState) => atomicWriteJson(guideStateFile(project), state).catch(() => undefined);
  await setState({ state: 'making', startedAt: Date.now() });
  try {
    const settings = await resolvedSettings(); const chromeBin = await detectChromeBin(); if (!chromeBin) throw new Error('Chrome was not found, so the PDF could not be made.');
    const { author, instagram, whatsapp } = await guideSigner(project);
    const source = options.fromOriginal ? (await readOriginalGuide(project.workDir)).text : undefined;
    const directorNotes = directorNotesPrompt(await loadDirectorNotes(project.workDir)) || undefined;
    try {
      const made = await runWithUsage({ ...(await projectUsageContext(project)), task: 'pdf guide' }, async () => makeReelGuide({ textConfig: settings, choice: stepText(settings, 'reel-guide'), workDir: project.workDir, chromeBin,
        talk: await reelTalk(project), title: project.name, author, directorNotes, instagram, whatsapp, keyword: options.keyword, source, english: await englishAccount(project) }));
      log(`"${made.guide.title}" · ${made.guide.steps.length} steps · ${made.guide.sections.length} sections · comment "${made.guide.keyword}"`);
    } catch (error) {
      if (!options.fromOriginal) throw error;
      await useOriginalAsGuide(project.workDir, options.keyword ?? ''); // your own PDF, as it is
      await publishGuideFor(project, log, options.keyword);
      await setState({ state: 'ready', plain: true, error: `The redesign failed, so your original PDF is on the page: ${error instanceof Error ? error.message : String(error)}`.slice(0, 400) });
      return;
    }
    const job = await loadAutoJob(project).catch(() => null);
    if (job) { job.guideUrl = `/api/projects/${encodeURIComponent(project.id)}/guide.pdf?v=${Date.now()}`; await persistAutoJob(project, job); }
    // A thumbnail still being made: wait for it (up to 5 minutes), so the page shows the reel's real cover.
    for (let i = 0; i < 30 && (await loadStickThumb(project).catch(() => null))?.state === 'writing'; i++) await new Promise((resolve) => setTimeout(resolve, 10_000));
    await publishGuideFor(project, log, options.keyword);
    await setState({ state: 'ready' });
  } catch (error) {
    await setState({ state: 'failed', error: (error instanceof Error ? error.message : String(error)).slice(0, 400) });
    throw error;
  } finally { guideRuns.delete(project.id); }
}
/** Start it in the background (the reel never waits for its PDF). */
function startGuide(project: Project, options: { fromOriginal?: boolean; keyword?: string } = {}) {
  void makeAndPublishGuide(project, options).catch((error) => console.log(`[guide ${project.id}] could not make the PDF: ${error instanceof Error ? error.message : String(error)}`));
}

/** The reel's PDF and its catalogue link, for the reel screen (Auto reels) and the stick studio. */
async function guideState(project: Project) {
  const run = await fs.readFile(guideStateFile(project), 'utf8').then((t) => JSON.parse(t) as GuideRunState, () => null);
  const making = guideRuns.has(project.id);
  const status = making ? 'making' : run?.state === 'failed' || (run?.state === 'making' && !making) ? 'failed' : 'ready';
  const error = status === 'failed' ? (run?.state === 'making' ? 'Interrupted by a restart of the app.' : run?.error) : run?.plain ? run.error : undefined;
  const hasOriginal = Boolean(await fs.stat(originalGuidePdf(project.workDir)).catch(() => null));
  const has = Boolean((await fs.stat(guidePdf(project.workDir)).catch(() => null))?.isFile());
  if (!has) return { hasPdf: false as const, status: run || making ? status : undefined, error, hasOriginal, commonKeyword: FREEBIE_KEYWORD };
  const content = await guideContent(project.workDir); const published = await publishedGuide(project.workDir);
  return { hasPdf: true as const, commonKeyword: FREEBIE_KEYWORD, status, error, hasOriginal, title: String(content.title ?? ''), keyword: String(published?.keyword ?? content.keyword ?? ''), uploaded: content.source === 'upload',
    pdfUrl: `/api/projects/${encodeURIComponent(project.id)}/guide.pdf?v=${Math.round((await fs.stat(guidePdf(project.workDir))).mtimeMs)}`,
    link: published?.url, pdfLink: published?.pdfUrl, hubUrl: published?.hubUrl, stale: published?.stale ?? false };
}
app.get('/api/projects/:id/guide', route(async (req, res) => { res.json(await guideState(getProject(routeParam(req.params.id)))); }));
// Put the reel's PDF on the catalogue (again: same link) and give the link to paste in Meta's comment auto-DM.
app.post('/api/projects/:id/guide/publish', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const keyword = typeof req.body?.keyword === 'string' && req.body.keyword.trim() ? req.body.keyword.trim().slice(0, 24) : undefined;
  await publishGuideFor(project, (line) => console.log(`[guide ${project.id}] ${line}`), keyword);
  res.json(await guideState(project));
}));
// Your own PDF for a reel (body: the PDF, ?keyword=PLAN): kept as the original, laid out again in our carousel design
// and put on the catalogue (in the background, a few minutes; the card shows it being made).
app.post('/api/projects/:id/guide/upload', express.raw({ type: 'application/pdf', limit: '40mb' }), route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (guideRuns.has(project.id)) return void res.status(409).json({ error: 'This reel\'s PDF is already being made.' });
  if (!Buffer.isBuffer(req.body) || !req.body.length) return void res.status(400).json({ error: 'Choose a PDF.' });
  const keyword = String(req.query.keyword ?? '').trim().replace(/^["“']|["”']$/g, '').slice(0, 24) || FREEBIE_KEYWORD; // the one comment word unless the reel said another
  await saveOriginalGuide(project.workDir, req.body);
  startGuide(project, { fromOriginal: true, keyword });
  res.json(await guideState(project));
}));
// Make the reel's PDF again in our design: from your own PDF when it has one, else from the talk.
app.post('/api/projects/:id/guide/redesign', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (guideRuns.has(project.id)) return void res.status(409).json({ error: 'This reel\'s PDF is already being made.' });
  const content = await guideContent(project.workDir);
  // A PDF you added before the redesign existed: it is your original.
  if (content.source === 'upload' && !(await fs.stat(originalGuidePdf(project.workDir)).catch(() => null))) await fs.copyFile(guidePdf(project.workDir), originalGuidePdf(project.workDir));
  const fromOriginal = Boolean(await fs.stat(originalGuidePdf(project.workDir)).catch(() => null));
  const keyword = (typeof req.body?.keyword === 'string' && req.body.keyword.trim()) || (await publishedGuide(project.workDir))?.keyword || String(content.keyword ?? '') || undefined;
  startGuide(project, { fromOriginal, keyword });
  res.json(await guideState(project));
}));

app.get('/api/system/status', route(async (_req, res) => { res.json(await systemStatus()); }));
app.get('/api/models/agy', route(async (_req, res) => { const settings = await resolvedSettings(); res.json({ models: await availableAgyModels(settings.agyBin) }); }));
app.get('/api/models/list', route(async (req, res) => {
  if (!isAdmin(res)) return void res.status(403).json({ error: 'Owner only.' });
  const provider = String(req.query.provider ?? ''); const kindParam = String(req.query.kind ?? 'text');
  const kind = (['text', 'tts', 'image', 'stt'].includes(kindParam) ? kindParam : 'text') as ModelKind;
  try { res.json(await listProviderModels(provider, kind, await resolvedSettings())); }
  catch (error) { res.json({ models: [], source: 'live', note: error instanceof Error ? error.message : String(error) }); }
}));
/* ---------- Orchestration console: every AI step, its engine, backup and health ---------- */
function stepView(settings: Settings, step: (typeof STEPS)[number], health: Record<string, import('./pipelines.js').StepHealth>) {
  let saved: StepSetting = {};
  const own = Boolean(localSettings.steps?.[step.id]?.main?.provider);
  if (step.kind === 'text') saved = savedStepText(settings, step.id);
  else if (step.id === 'stt') saved = { main: { provider: settings.sttProvider, model: settings.sttProvider === 'gemini' ? settings.geminiSttModel : 'scribe_v2' } };
  else if (step.providers.length) saved = savedStepSetting(step.id);
  const live = liveSetting(saved, step.providers);
  return {
    ...step, main: live.main ?? null, backup: live.backup ?? null, own, health: health[step.id] ?? null, state: healthState(health[step.id]),
    /** What the owner saved, when the "Claude is out" switch changed it. */
    saved: live.swapped ? { main: saved.main ?? null, backup: saved.backup ?? null } : null,
    /** Runs on Claude whatever the switch says (Flow). */
    needsClaude: stillNeedsClaude(live.main, step.providers),
  };
}
/** The switch plus what it touches: how many steps move to Codex, which stay on Claude, and Claude's last limit-like failure. */
function claudeOffView(settings: Settings, health: Record<string, import('./pipelines.js').StepHealth>) {
  const off = claudeOff(); const standIn = localSettings.claudeOff?.model || CODEX_STAND_IN_MODEL; const probe: ClaudeOff = { on: true, model: standIn };
  const swappable: string[] = []; const stays: string[] = []; let lastClaudeError: { step: string; at: number; error: string; limit: boolean } | null = null;
  for (const step of STEPS) {
    const saved = step.kind === 'text' ? savedStepText(settings, step.id) : step.providers.length && step.id !== 'stt' ? savedStepSetting(step.id) : null;
    const usesClaude = (e?: StepEngine | null) => Boolean(e && CLAUDE_PLAN_PROVIDERS.has(e.provider));
    if (!saved || (!usesClaude(saved.main) && !usesClaude(saved.backup))) continue;
    if (claudeFreeSetting(saved, probe, step.providers).swapped) swappable.push(step.id);
    if (stillNeedsClaude(saved.main, step.providers)) stays.push(step.id);
    if (!usesClaude(saved.main)) continue; // a failure there was not Claude's
    const h = health[step.id];
    if (h?.lastErrorAt && h.lastErrorAt > (h.lastOk ?? 0) && Date.now() - h.lastErrorAt < 86400_000 && (!lastClaudeError || h.lastErrorAt > lastClaudeError.at))
      lastClaudeError = { step: step.id, at: h.lastErrorAt, error: h.lastError ?? '', limit: isLimitError(h.lastError ?? '') };
  }
  return { on: off.on, model: standIn, since: off.since ?? null, swappable, stays, lastClaudeError };
}
/** The API switch plus what it touches: text steps that move from the Claude CLI to the API, and Claude steps that cannot (browser driving). */
function claudeApiView(settings: Settings) {
  const moves: string[] = []; const stays: string[] = [];
  for (const step of STEPS) {
    const saved = step.kind === 'text' ? savedStepText(settings, step.id) : step.providers.length && step.id !== 'stt' ? savedStepSetting(step.id) : null;
    if (!saved) continue;
    if (claudeApiSetting(saved, true, step.providers).swapped) moves.push(step.id);
    else if (saved.main && CLAUDE_PLAN_PROVIDERS.has(saved.main.provider)) stays.push(step.id);
  }
  return { on: localSettings.claudeApi?.on === true, since: localSettings.claudeApi?.since ?? null, keySet: Boolean(settings.anthropicApiKey), moves, stays };
}
app.get('/api/orchestration', route(async (_req, res) => {
  requireAdmin(res);
  const [settings, health, status] = await Promise.all([resolvedSettings(), loadStepHealth(), systemStatus()]);
  res.json({
    pipelines: PIPELINES, steps: STEPS.map((step) => stepView(settings, step, health)), claudeOff: claudeOffView(settings, health), claudeApi: claudeApiView(settings), providers: PROVIDER_INFO, flowModels: FLOW_MODELS.map((id) => ({ id, label: id, facts: modelFacts(id) })),
    ready: { 'claude-cli': status.claude.authenticated, 'codex-cli': status.codex.authenticated, 'agy-cli': status.agy?.installed ?? false, anthropic: Boolean(settings.anthropicApiKey), openai: Boolean(settings.openAiApiKey), gemini: Boolean(settings.geminiApiKey), elevenlabs: Boolean(settings.elevenLabsApiKey), 'codex-imagegen': status.codex.authenticated, 'chatgpt-claude': status.claude.authenticated, 'chatgpt-codex': status.codex.authenticated, flow: status.claude.authenticated },
    customers: { provider: 'anthropic', model: settings.apiTextModel, effort: settings.apiEffort },
    codexImage: { model: settings.codexImageModel, effort: settings.codexImageEffort },
  });
}));
/** Every model a provider offers for a kind of job, with our ratings. */
app.get('/api/orchestration/models', route(async (req, res) => {
  requireAdmin(res);
  const provider = String(req.query.provider ?? ''); const kindParam = String(req.query.kind ?? 'text');
  const kind = (['text', 'tts', 'image', 'stt'].includes(kindParam) ? kindParam : 'text') as ModelKind;
  const lookup = provider === 'codex-imagegen' ? 'codex-cli' : provider === 'chatgpt-claude' || provider === 'flow' ? 'claude-cli' : provider === 'chatgpt-codex' ? 'codex-cli' : provider;
  if (provider === 'elevenlabs') return void res.json({ models: [{ id: 'scribe_v2', label: 'Scribe v2', facts: { variant: 'Scribe', makes: 'speech to text', intelligence: 4, speed: 4, cost: 3 } }], source: 'built-in' });
  const list = await listProviderModels(lookup, kind, await resolvedSettings(), { all: true, force: req.query.refresh === '1' }).catch((error) => ({ models: [], source: 'live' as const, note: error instanceof Error ? error.message : String(error) }));
  res.json({ ...list, models: list.models.map((m) => { const facts = modelFacts(m.id); const k = m.context ? (m.context >= 1_000_000 ? `${Math.round(m.context / 100_000) / 10}M` : `${Math.round(m.context / 1000)}K`) : undefined; return { ...m, facts: facts && k ? { ...facts, context: k } : facts, contextText: k }; }) });
}));
/** Save one step: main and/or backup engine (null backup = none). Empty body resets the step to today's default. */
app.put('/api/orchestration/steps/:id', route(async (req, res) => {
  requireAdmin(res);
  const step = stepById(routeParam(req.params.id)); if (!step || !step.providers.length) return void res.status(404).json({ error: 'This step cannot be changed here.' });
  const clean = (value: unknown): StepEngine | null => {
    if (!value || typeof value !== 'object') return null;
    const v = value as Record<string, unknown>; const provider = String(v.provider ?? '');
    if (!step.providers.includes(provider)) throw Object.assign(new Error(`${provider || 'That engine'} cannot run ${step.label}.`), { status: 400 });
    return { provider, model: String(v.model ?? '').slice(0, 120), ...(v.effort ? { effort: String(v.effort).slice(0, 12) } : {}), ...(v.resolution ? { resolution: v.resolution === '720p' ? '720p' : '360p' } : {}) };
  };
  if (step.id === 'stt') {
    const main = clean(req.body?.main); if (!main) return void res.status(400).json({ error: 'Pick an engine.' });
    localSettings.sttProvider = sttProviderValue(main.provider, 'gemini'); if (main.provider === 'gemini' && main.model) localSettings.geminiSttModel = main.model;
  } else if (req.body?.reset) { if (localSettings.steps) delete localSettings.steps[step.id]; }
  else {
    const steps = localSettings.steps ?? (localSettings.steps = {}); const prev = steps[step.id] ?? {};
    const next: StepSetting = { ...prev };
    if ('main' in (req.body ?? {})) next.main = clean(req.body.main) ?? undefined;
    if ('backup' in (req.body ?? {})) next.backup = clean(req.body.backup);
    if (!next.main && step.kind === 'text') next.main = savedStepText(await resolvedSettings(), step.id).main;
    if (!next.main) next.main = savedStepSetting(step.id).main;
    steps[step.id] = next;
  }
  await saveSettings();
  const [settings, health] = await Promise.all([resolvedSettings(), loadStepHealth()]);
  res.json(stepView(settings, step, health));
}));
/** Every step back to its default engine (optionally one pipeline only). Speech to text and the "Claude is out" switch are kept. */
app.post('/api/orchestration/reset', route(async (req, res) => {
  requireAdmin(res);
  const pipeline = typeof req.body?.pipeline === 'string' ? req.body.pipeline : '';
  const ids = Object.keys(localSettings.steps ?? {}).filter((id) => !pipeline || stepById(id)?.pipeline === pipeline);
  for (const id of ids) delete localSettings.steps![id];
  if (localSettings.steps && !Object.keys(localSettings.steps).length) delete localSettings.steps;
  await saveSettings();
  res.json({ reset: ids.length });
}));
/** "Claude is out": on runs every Claude step on Codex (model optional, default gpt-6.2-sol); off brings back the saved engines. */
app.put('/api/orchestration/claude-off', route(async (req, res) => {
  requireAdmin(res);
  const on = req.body?.on === true; const model = typeof req.body?.model === 'string' ? req.body.model.trim().slice(0, 80) : '';
  const prev = localSettings.claudeOff;
  localSettings.claudeOff = on ? { on: true, model: model || prev?.model || CODEX_STAND_IN_MODEL, since: prev?.on ? prev.since : Date.now() } : { on: false, model: model || prev?.model || CODEX_STAND_IN_MODEL };
  await saveSettings();
  const [settings, health] = await Promise.all([resolvedSettings(), loadStepHealth()]);
  res.json({ claudeOff: claudeOffView(settings, health), steps: STEPS.map((step) => stepView(settings, step, health)) });
}));
/** "Claude via API": on runs every Claude CLI text call on the Claude API key; off goes back to the CLI. */
app.put('/api/orchestration/claude-api', route(async (req, res) => {
  requireAdmin(res);
  const on = req.body?.on === true; const settings = await resolvedSettings();
  if (on && !settings.anthropicApiKey) return void res.status(400).json({ error: 'Add a Claude API key first (AI engines → Claude API key).' });
  localSettings.claudeApi = on ? { on: true, since: localSettings.claudeApi?.on ? localSettings.claudeApi.since : Date.now() } : { on: false };
  setClaudeViaApi(on);
  await saveSettings();
  const health = await loadStepHealth();
  res.json({ claudeApi: claudeApiView(settings), claudeOff: claudeOffView(settings, health), steps: STEPS.map((step) => stepView(settings, step, health)) });
}));
app.get('/api/models/codex', route(async (_req, res) => { const settings = await resolvedSettings(); res.json({ models: await availableCodexModels(settings.codexBin) }); }));
app.get('/api/settings', route(async (_req, res) => { const status = await systemStatus(); res.json({ ...status, overrides: { postpilotUrl: localSettings.postpilotUrl ?? '', codexImageModel: localSettings.codexImageModel ?? '', codexImageEffort: localSettings.codexImageEffort ?? '', apiTextModel: localSettings.apiTextModel ?? '', apiEffort: localSettings.apiEffort ?? '', codexBin: localSettings.codexBin ?? '', claudeBin: localSettings.claudeBin ?? '', agyBin: localSettings.agyBin ?? '', sttProvider: localSettings.sttProvider ?? '', geminiSttModel: localSettings.geminiSttModel ?? '', cleanEffort: localSettings.cleanEffort ?? '', planningEffort: localSettings.planningEffort ?? '', picturesProvider: localSettings.picturesProvider ?? '', picturesModel: localSettings.picturesModel ?? '', picturesEffort: localSettings.picturesEffort ?? '', scriptProvider: localSettings.scriptProvider ?? '', scriptModel: localSettings.scriptModel ?? '', scriptEffort: localSettings.scriptEffort ?? '', cleanProvider: localSettings.cleanProvider ?? '', cleanModel: localSettings.cleanModel ?? '', planningProvider: localSettings.planningProvider ?? '', planningModel: localSettings.planningModel ?? '', codexModel: localSettings.codexModel ?? '', grokBin: localSettings.grokBin ?? '', gflowBin: localSettings.gflowBin ?? '', ffmpegBin: localSettings.ffmpegBin ?? '', ffprobeBin: localSettings.ffprobeBin ?? '', projectsDir: localSettings.projectsDir ?? '', imageProvider: localSettings.imageProvider ?? '', openAiImageModel: localSettings.openAiImageModel ?? '', geminiImageModel: localSettings.geminiImageModel ?? '', grokModel: localSettings.grokModel ?? '', grokVideoModel: localSettings.grokVideoModel ?? '', gflowProfile: localSettings.gflowProfile ?? '', gflowVideoModel: localSettings.gflowVideoModel ?? '', magnificVideoModel: localSettings.magnificVideoModel ?? '', magnificVideoEndpoint: localSettings.magnificVideoEndpoint ?? '' } }); }));
app.put('/api/settings', route(async (req, res) => {
  const body = req.body ?? {}; const previousProjectsDir = (await resolvedSettings()).projectsDir;
  if (typeof body.elevenLabsApiKey === 'string' && body.elevenLabsApiKey.trim()) localSettings.elevenLabsApiKey = body.elevenLabsApiKey.trim(); if (typeof body.openAiApiKey === 'string' && body.openAiApiKey.trim()) localSettings.openAiApiKey = body.openAiApiKey.trim(); if (typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim()) localSettings.geminiApiKey = body.geminiApiKey.trim(); if (typeof body.magnificApiKey === 'string' && body.magnificApiKey.trim()) localSettings.magnificApiKey = body.magnificApiKey.trim(); if (typeof body.anthropicApiKey === 'string' && body.anthropicApiKey.trim()) localSettings.anthropicApiKey = body.anthropicApiKey.trim();
  if (body.onlineSounds !== undefined) localSettings.onlineSounds = body.onlineSounds === false || body.onlineSounds === 'off' ? false : undefined; // on is the default
  if (body.musicDirector !== undefined) localSettings.musicDirector = body.musicDirector === false || body.musicDirector === 'off' ? false : undefined;
  if (typeof body.postpilotUrl === 'string') localSettings.postpilotUrl = postPilotOrigin(body.postpilotUrl) || undefined;
  if (typeof body.postpilotApiKey === 'string' && body.postpilotApiKey.trim()) localSettings.postpilotApiKey = body.postpilotApiKey.trim();
  if (typeof body.googleMapsApiKey === 'string' && body.googleMapsApiKey.trim()) localSettings.googleMapsApiKey = body.googleMapsApiKey.trim();
  if (typeof body.apiEffort === 'string') localSettings.apiEffort = ['low', 'medium', 'high', 'xhigh', 'max'].includes(body.apiEffort) ? body.apiEffort : undefined; if (typeof body.imageProvider === 'string') localSettings.imageProvider = providerValue(body.imageProvider);
  if (typeof body.codexImageModel === 'string') localSettings.codexImageModel = body.codexImageModel.trim().slice(0, 80) || undefined;
  if (typeof body.codexImageEffort === 'string') localSettings.codexImageEffort = ['low', 'medium', 'high', 'xhigh'].includes(body.codexImageEffort) ? body.codexImageEffort : undefined;
  setCodexImageDefaults({ model: localSettings.codexImageModel, effort: localSettings.codexImageEffort });
  if (typeof body.sttProvider === 'string') localSettings.sttProvider = body.sttProvider ? sttProviderValue(body.sttProvider, 'gemini') : undefined;
  if (typeof body.picturesProvider === 'string') localSettings.picturesProvider = body.picturesProvider === 'codex' ? 'codex' : body.picturesProvider === 'claude' ? 'claude' : undefined;
  if (typeof body.picturesModel === 'string') localSettings.picturesModel = body.picturesModel.trim();
  for (const key of ['cleanEffort', 'planningEffort', 'picturesEffort', 'scriptEffort'] as const) if (typeof body[key] === 'string') localSettings[key] = ['low', 'medium', 'high', 'xhigh', 'max'].includes(body[key]) ? body[key] : undefined;
  if (typeof body.cleanProvider === 'string') localSettings.cleanProvider = textProviderValue(body.cleanProvider);
  if (typeof body.planningProvider === 'string') localSettings.planningProvider = textProviderValue(body.planningProvider);
  if (typeof body.scriptProvider === 'string') localSettings.scriptProvider = body.scriptProvider ? textProviderValue(body.scriptProvider) : undefined;
  if (typeof body.scriptModel === 'string') localSettings.scriptModel = body.scriptModel.trim();
  for (const key of ['apiTextModel', 'geminiSttModel', 'cleanModel', 'planningModel', 'codexModel', 'agyBin', 'codexBin', 'claudeBin', 'grokBin', 'gflowBin', 'ffmpegBin', 'ffprobeBin', 'projectsDir', 'openAiImageModel', 'geminiImageModel', 'grokModel', 'grokVideoModel', 'gflowProfile', 'gflowVideoModel', 'magnificVideoModel', 'magnificVideoEndpoint'] as const) if (typeof body[key] === 'string') localSettings[key] = body[key].trim() || undefined;
  capabilityCache.clear(); await saveSettings(); const nextProjectsDir = (await resolvedSettings()).projectsDir; if (nextProjectsDir !== previousProjectsDir) await hydrateProjects(true); res.json(await systemStatus());
}));

app.get('/api/projects', route(async (_req, res) => {
  await hydrateProjects(true); const user = userOf(res);
  // An admin login tied to an account (e.g. "ananthu") sees only that account's reels (owner, 2026-12-04); the owner sees all.
  const visible = [...projects.values()].filter((project) => (user.role === 'admin' && !user.workspaceId) || projectWorkspaceId(project) === user.workspaceId);
  const summaries = await Promise.all(visible.map(async (project) => ({ ...await summarizeProject(project, brollPlans.get(project.id)), workspaceId: projectWorkspaceId(project), postedAt: project.postedAt, reel: await reelStatus(project) })));
  summaries.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  res.json(summaries);
}));
/**
 * The phone's reel list in pages (redesign v2, 2026-12-10): one account, slim rows, 20 at a time, with the count of
 * each group. Lighter than /api/projects (no clips, media or picture-plan checks per reel), so long lists stay quick.
 * Customers and account-bound admin logins always get their own account; the owner picks one with ?account=.
 */
const listedReel = async (project: Project): Promise<ListedReel> => {
  const reel = await reelStatus(project);
  return { id: project.id, name: project.name, workspaceId: projectWorkspaceId(project), createdAt: project.createdAt, updatedAt: project.updatedAt, postedAt: project.postedAt,
    cleanupNoticeAt: project.cleanupNoticeAt, keepMedia: project.keepMedia, mediaCleanedAt: project.mediaCleanedAt,
    reel: reel ? { kind: 'kind' in reel ? reel.kind : undefined, state: reel.state, step: reel.step, queuePosition: 'queuePosition' in reel ? reel.queuePosition : undefined, finishedAt: 'finishedAt' in reel ? reel.finishedAt : undefined, coverUrl: reel.coverUrl } : null };
};
app.get('/api/reels', route(async (req, res) => {
  await hydrateProjects(true); const user = userOf(res);
  const everyAccount = user.role === 'admin' && !user.workspaceId;
  const account = everyAccount ? (typeof req.query.account === 'string' && req.query.account ? req.query.account : PERSONAL_WORKSPACE.id) : user.workspaceId!;
  const group = (REEL_GROUPS as readonly string[]).includes(String(req.query.group)) ? String(req.query.group) as ReelGroup : 'all';
  const rows = await Promise.all([...projects.values()].filter((project) => projectWorkspaceId(project) === account).map(listedReel));
  res.json(reelPage(rows, group, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, Number(req.query.limit) || 20, Date.now()));
}));
/** One reel's row (the same as in /api/reels): the phone's reel page reads its name and posted state without the whole list. */
app.get('/api/projects/:id/row', route(async (req, res) => {
  await hydrateProjects(true);
  const project = projects.get(String(req.params.id));
  if (!project) return void res.status(404).json({ error: 'This reel was not found. It may have been deleted.' });
  res.json(await listedReel(project));
}));
/** The owner's account switch: how many reels each account has and how many need the owner. */
app.get('/api/reels/accounts', route(async (_req, res) => {
  const user = userOf(res);
  if (user.role !== 'admin' || user.workspaceId) return void res.status(403).json({ error: 'Only the owner can see every account.' });
  await hydrateProjects(true); const now = Date.now();
  const rows = await Promise.all([...projects.values()].map(listedReel));
  const accounts: Record<string, { reels: number; needs: number; turn: number; problem: number }> = {};
  for (const row of rows) {
    const entry = accounts[row.workspaceId] ??= { reels: 0, needs: 0, turn: 0, problem: 0 };
    entry.reels += 1; if (needsYou(row, now)) entry.needs += 1;
    const bucket = reelBucket(row); if (bucket === 'turn') entry.turn += 1; if (bucket === 'problem') entry.problem += 1;
  }
  res.json({ accounts });
}));

app.post('/api/projects/select', route(async (req, res) => {
  // Auto reels re-render every clip to 1080x1920 with its own colour handling, so clips only need audio there.
  const stick = req.body?.stick === true && (isAdmin(res) || Boolean((await workspaceFor(userOf(res).workspaceId)).stickReels));
  const relaxed = req.body?.auto === true || stick;
  const stickUpload = stick && Array.isArray(req.body?.uploadIds) && req.body.uploadIds.length === 1
    ? await readUpload(await uploadsDir(), String(req.body.uploadIds[0])) : undefined;
  if (stick && (!stickUpload || !['audio', 'video'].includes(stickUpload.kind))) throw new Error('Upload one voiceover or video with sound.');
  // The same voice already has a stick reel (e.g. "Make the video" pressed again after the app was closed): open that one, don't start a duplicate.
  if (stick && stickUpload) {
    await hydrateProjects();
    const same = [...projects.values()].filter((p) => p.sourcePath === stickUpload.file);
    const score = async (p: Project) => (await fs.readFile(path.join(p.workDir, 'stick-render.json'), 'utf8').then((t) => (JSON.parse(t) as StickRender).state === 'ready', () => false) ? 2 : 0)
      + (await fs.access(path.join(p.workDir, 'stick-reel-plan.json')).then(() => 1, () => 0));
    const ranked = await Promise.all(same.map(async (p) => ({ p, s: await score(p) })));
    const best = ranked.sort((a, b) => b.s - a.s || Date.parse(b.p.updatedAt) - Date.parse(a.p.updatedAt))[0]?.p;
    if (best) return void res.json(await summarizeProject(best, null));
  }
  // "Narration + clips" (2026-12-04): the voice-over (a voice note or a video with her voice) starts the reel as a black video with that sound; the clips come with the reel.
  const narratedUpload = req.body?.narrated === true && Array.isArray(req.body?.uploadIds) && req.body.uploadIds.length === 1 ? await readUpload(await uploadsDir(), String(req.body.uploadIds[0])) : undefined;
  if (req.body?.narrated === true && (!narratedUpload || !['audio', 'video'].includes(narratedUpload.kind))) throw new Error('Upload one voice-over (a voice recording or a video with your voice).');
  const sourcePaths = narratedUpload
    ? [await narrationPlaceholder((await resolvedSettings()).ffmpegBin!, await completedUploadPath(await uploadsDir(), narratedUpload.id, narratedUpload.kind), `${await completedUploadPath(await uploadsDir(), narratedUpload.id, narratedUpload.kind)}.narration.mp4`)]
    : await uploadedOr(req, stickUpload?.kind ?? 'video', () => pickNativeFiles()); if (!sourcePaths.length) return void res.status(400).json({ error: 'No video clips selected' }); const probed = await Promise.all(sourcePaths.map(async (sourcePath) => withDuration(sourcePath, await probe(sourcePath)))); if (relaxed) { const silent = probed.find((item) => !item.media.audioCodec); if (silent) throw new Error(`${path.basename(silent.sourcePath)} has no audio track.`); } else assertCompatibleClips(probed);
  // A customer's reels always go to their own account; the owner can make one for any account (default: Personal).
  const user = userOf(res); const requestedWorkspace = typeof req.body?.workspaceId === 'string' ? req.body.workspaceId : '';
  const workspaceId = user.role === 'member' ? user.workspaceId! : (await loadWorkspaces()).workspaces.some((w) => w.id === requestedWorkspace) ? requestedWorkspace : user.workspaceId ?? PERSONAL_WORKSPACE.id;
  const project = await newProjectFrom(probed, workspaceId);
  res.json(await summarizeProject(project, null));
}));
async function newProjectFrom(probed: Array<{ sourcePath: string; media: Project['media'] }>, workspaceId: string, name?: string) {
  const settings = await resolvedSettings(); const id = randomUUID(); const workDir = path.join(settings.projectsDir, id); await fs.mkdir(workDir, { recursive: true }); const now = new Date().toISOString(); const firstName = path.basename(probed[0].sourcePath);
  const clips: ProjectClip[] = probed.map((item, index) => ({ id: `clip-${String(index + 1).padStart(3, '0')}`, sourcePath: item.sourcePath, sourceName: path.basename(item.sourcePath), media: item.media, timelineStart: 0, timelineEnd: 0 }));
  const project: Project = { id, name: name || firstName.replace(/\.[^.]+$/, ''), createdAt: now, updatedAt: now, sourcePath: probed[0].sourcePath, sourceName: firstName, clips, workDir, media: { ...probed[0].media }, workspaceId }; syncProjectTimeline(project);
  projects.set(id, project); await saveProject(project, false);
  // Script, voice and Voice Changer metered before the reel existed (usage.ts sidecarUsageFile) join the reel's cost.
  for (const item of probed) await moveUsage(sidecarUsageFile(item.sourcePath), usageFile(workDir));
  return project;
}

app.post('/api/projects/:id/open', route(async (req, res) => {
  const id = routeParam(req.params.id); let project = projects.get(id);
  if (!project) { const settings = await resolvedSettings(); project = await loadProjectDirectory(path.join(settings.projectsDir, id)) ?? undefined; if (project) projects.set(id, project); }
  if (!project) return void res.status(404).json({ error: 'Project not found on this computer' });
  const snapshot = await loadProjectSnapshot(project); if (snapshot.broll) brollPlans.set(project.id, snapshot.broll); res.json(snapshot);
}));

app.put('/api/projects/:id/meta', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
  if (name) project.name = name; await touchProject(project); res.json(await summarizeProject(project, brollPlans.get(project.id)));
}));

app.delete('/api/projects/:id', route(async (req, res) => {
  const id = routeParam(req.params.id); const project = getProject(id);
  if (['running', 'review'].includes(autoJobs.get(id)?.state ?? '')) return void res.status(409).json({ error: 'This reel is still being made. Stop it first, then delete it.' });
  autoJobs.delete(id); console.log(`[project ${id}] deleted (${project.name})`);
  stopStickWork(id); projects.delete(id); brollPlans.delete(id); motionPlans.delete(id); exportJobs.delete(id); await fs.rm(project.workDir, { recursive: true, force: true }); res.json({ deleted: true, id });
}));

app.post('/api/projects/:id/relink', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const clips = projectClips(project); let target = clips[0];
  for (const clip of clips) { const available = await fs.stat(clip.sourcePath).then((stat) => stat.isFile()).catch(() => false); if (!available) { target = clip; break; } }
  const sourcePath = (await uploadedOr(req, 'video', async () => [await pickNativeFile(`Relink ${target.sourceName}`)]))[0]; if (!sourcePath) return void res.status(400).json({ error: 'Relink cancelled' }); const media = await probe(sourcePath); const durationTolerance = Math.max(1.5, (target.media.duration || 0) * 0.02); const durationMismatch = Math.abs((media.duration || 0) - (target.media.duration || 0)) > durationTolerance; const dimensionsMismatch = Boolean(target.media.width && target.media.height && media.width && media.height && (target.media.width !== media.width || target.media.height !== media.height));
  if (durationMismatch || dimensionsMismatch) return void res.status(409).json({ error: `Selected video does not match ${target.sourceName}. Expected roughly ${target.media.width || '?'}×${target.media.height || '?'} and ${target.media.duration.toFixed(1)}s.` });
  target.sourcePath = sourcePath; target.sourceName = path.basename(sourcePath); target.media = { ...target.media, ...media }; syncProjectTimeline(project); await touchProject(project); res.json(await summarizeProject(project, brollPlans.get(project.id)));
}));

app.post('/api/projects/:id/clips', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const sourcePaths = await uploadedOr(req, 'video', () => pickNativeFiles('Add one or more base clips in playback order'));
  if (!sourcePaths.length) return void res.status(400).json({ error: 'No additional video clips selected' });
  const existing = projectClips(project); const existingPaths = new Set(existing.map((clip) => path.resolve(clip.sourcePath)));
  const uniquePaths = sourcePaths.filter((sourcePath) => !existingPaths.has(path.resolve(sourcePath)));
  if (!uniquePaths.length) return void res.status(409).json({ error: 'Those clips are already in this project' });
  const added = await Promise.all(uniquePaths.map(async (sourcePath) => ({ sourcePath, media: await probe(sourcePath) })));
  assertCompatibleClips([...existing.map((clip) => ({ sourcePath: clip.sourcePath, media: clip.media })), ...added]);
  let nextNumber = existing.reduce((highest, clip) => Math.max(highest, Number(clip.id.match(/(\d+)$/)?.[1]) || 0), 0) + 1;
  project.clips = [...existing, ...added.map((item) => ({ id: `clip-${String(nextNumber++).padStart(3, '0')}`, sourcePath: item.sourcePath, sourceName: path.basename(item.sourcePath), media: item.media, timelineStart: 0, timelineEnd: 0 }))];
  syncProjectTimeline(project); await invalidateSourceDerivedState(project); res.json(await summarizeProject(project, null));
}));

app.put('/api/projects/:id/clips/order', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const clips = projectClips(project); const clipIds: string[] = Array.isArray(req.body?.clipIds) ? req.body.clipIds.map(String) : [];
  if (clipIds.length !== clips.length || new Set(clipIds).size !== clips.length || clips.some((clip) => !clipIds.includes(clip.id))) throw new Error('The clip order must contain every project clip exactly once');
  await reorderClipsKeepingTranscript(project, clipIds); res.json(await summarizeProject(project, null));
}));
/** New clip order; the transcript moves with its clips (no new transcription), the cut starts again from all words. */
async function reorderClipsKeepingTranscript(project: Project, clipIds: string[]) {
  const before = syncProjectTimeline(project).map((clip) => ({ ...clip })); const byId = new Map(before.map((clip) => [clip.id, clip]));
  if (clipIds.length !== before.length || clipIds.some((id) => !byId.has(id))) throw new Error('The clip order must contain every project clip exactly once');
  const transcript = project.transcript; const saved = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((text) => JSON.parse(text)).catch(() => ({}));
  project.clips = clipIds.map((id) => byId.get(id)!); const after = syncProjectTimeline(project);
  await invalidateSourceDerivedState(project);
  if (!transcript?.words.length) return;
  const words = reorderWords(transcript.words, before, after);
  project.transcript = { text: words.map((word) => word.text).join(' '), words };
  project.edl = { keepRanges: [{ startWordId: words[0].id, endWordId: words.at(-1)!.id, reason: 'Original recording' }], notes: [] };
  await atomicWriteJson(path.join(project.workDir, 'transcript.json'), { ...saved, ...project.transcript, reorderedFrom: before.map((clip) => clip.id) });
}

app.delete('/api/projects/:id/clips/:clipId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const clips = projectClips(project);
  if (clips.length <= 1) throw new Error('A project must keep at least one base clip');
  const clipId = routeParam(req.params.clipId); const clip = clips.find((candidate) => candidate.id === clipId);
  if (!clip) throw new Error('Base clip not found');
  project.clips = clips.filter((candidate) => candidate.id !== clipId); syncProjectTimeline(project);
  await fs.rm(path.join(project.workDir, 'clips', clip.id), { recursive: true, force: true });
  await invalidateSourceDerivedState(project); res.json(await summarizeProject(project, null));
}));

app.post('/api/projects/:id/prepare', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const result = await prepareProjectMedia(project, true); res.json({ proxyUrl: `/api/projects/${project.id}/proxy`, proxy: { width: result.dimensions.width, height: result.dimensions.height, fps: 30, hardware: result.hardware } });
}));
app.get('/api/projects/:id/proxy', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); if (!project.proxyPath) throw new Error('Proxy has not been generated yet'); res.sendFile(project.proxyPath); }));
app.get('/api/projects/:id/editor/base-video', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const proxy = project.proxyPath ? await fs.stat(project.proxyPath).catch(() => null) : null;
  if (proxy?.isFile()) return void res.sendFile(project.proxyPath!);
  const clips = projectClips(project);
  if (clips.length !== 1) throw new Error('Create the project proxy before using the live editor with multiple base clips.');
  const source = await fs.stat(clips[0].sourcePath).catch(() => null);
  if (!source?.isFile()) throw new Error('Base video is not available. Relink the source clip first.');
  res.sendFile(clips[0].sourcePath);
}));
app.get('/api/projects/:id/editor/base-clips/:clipId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const clipId = routeParam(req.params.clipId);
  const clip = projectClips(project).find((candidate) => candidate.id === clipId);
  if (!clip) throw new Error('Base clip not found');
  const source = await fs.stat(clip.sourcePath).catch(() => null);
  if (!source?.isFile()) throw new Error('Base clip is not available. Relink the source media first.');
  res.sendFile(clip.sourcePath);
}));
app.get('/api/projects/:id/editor/media', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  res.json({ media: await loadEditorMedia(project.workDir) });
}));
app.post('/api/projects/:id/editor/media', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (req.headers['content-type'] !== 'application/octet-stream') return void res.status(415).json({ error: 'Expected raw media upload' });
  const kind = String(req.query.kind || '') as EditorMediaKind;
  const name = String(req.query.name || '');
  if (!['video', 'audio', 'image'].includes(kind) || !name) return void res.status(400).json({ error: 'Choose a supported video, audio or picture file' });
  const entry = await importEditorMedia({ workDir: project.workDir, fileName: name, kind, stream: req, probe });
  res.status(201).json({ media: entry });
}));
app.get('/api/projects/:id/editor/media/:mediaId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const match = await resolveEditorMedia(project.workDir, routeParam(req.params.mediaId));
  if (!match) return void res.status(404).json({ error: 'Imported media was not found' });
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('Accept-Ranges', 'bytes');
  res.sendFile(match.file);
}));
app.get('/api/projects/:id/editor-project', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const file = path.join(project.workDir, 'editor-project.json');
  const saved = await fs.readFile(file, 'utf8').then((value) => JSON.parse(value)).catch(() => null);
  res.json({ project: saved });
}));
app.put('/api/projects/:id/editor-project', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const editorProject = req.body?.project;
  if (!editorProject || typeof editorProject !== 'object' || !Array.isArray(editorProject.tracks)) throw new Error('Invalid CJCut editor project');
  const safe = JSON.parse(JSON.stringify(editorProject));
  await atomicWriteJson(path.join(project.workDir, 'editor-project.json'), safe);
  res.json({ project: safe, savedAt: new Date().toISOString() });
}));
app.post('/api/projects/:id/transcribe', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const transcript = await transcribeProject(project); res.json({ transcript, edl: project.edl }); }));
/** Delete-only clean with the selected text model (aggressive by default); one retry when a length target is missed. */
async function cleanProject(project: Project, intensity: ReturnType<typeof cleanIntensityValue>, target: number | undefined, owner?: CleanNotes) {
  const settings = await resolvedSettings();
  if (!project.transcript) await transcribeProject(project);
  const words = project.transcript!.words;
  const choice = stepText(settings, 'clean');
  await atomicWriteJson(path.join(project.workDir, 'edl.schema.json'), EDL_SCHEMA);
  // Several clips: planned sections in the owner's order; the AI trims inside them but never drops one.
  const sections = clipSections(words, syncProjectTimeline(project)); const clipsNote = clipSectionsPrompt(words, sections);
  const everyClip = (edl: ReturnType<typeof validateEdl>) => { const { ranges, restored } = keepEveryClip(words, sections, edl.keepRanges); return { keepRanges: ranges, notes: [...edl.notes, ...restored.map((section) => `Clip ${section.name} was put back: the AI had removed all of it, and every clip stays in your order.`)] }; };
  let edl = everyClip(validateEdl(words, await generateStructuredText({ choice, config: settings, workDir: project.workDir, prompt: buildCleanPrompt(words, intensity, target, undefined, owner, clipsNote), schema: EDL_SCHEMA, outputName: 'clean-edl' })));
  const feedback = targetFeedback(keptDuration(words, edl.keepRanges), target);
  if (feedback) {
    const retry = everyClip(validateEdl(words, await generateStructuredText({ choice, config: settings, workDir: project.workDir, prompt: buildCleanPrompt(words, intensity, target, feedback, owner, clipsNote), schema: EDL_SCHEMA, outputName: 'clean-edl-retry' })));
    if (!targetFeedback(keptDuration(words, retry.keepRanges), target) || Math.abs(keptDuration(words, retry.keepRanges) - target!) < Math.abs(keptDuration(words, edl.keepRanges) - target!)) edl = retry;
  }
  project.edl = edl;
  const wordIndex = new Map(words.map((word, i) => [word.id, i]));
  const keptText = project.edl.keepRanges.map((range: KeepRange) => words.slice(wordIndex.get(range.startWordId), wordIndex.get(range.endWordId)! + 1).map((word) => word.text).join(' ')).join(' ');
  project.edl.notes = [...(project.edl.notes ?? []), ...scanMetaText(keptText).map((finding) => formatMetaFinding(finding, 'the cleaned narration'))];
  await invalidateBroll(project); await Promise.all([atomicWriteJson(path.join(project.workDir, 'edl.json'), project.edl), touchProject(project)]);
  return { ...project.edl, keptSeconds: Math.round(keptDuration(words, project.edl.keepRanges) * 10) / 10, sourceSeconds: Math.round((words.at(-1)!.end - words[0].start) * 10) / 10, intensity, targetDurationSec: target };
}
app.post('/api/projects/:id/clean', route(async (req, res) => {
  res.json(await cleanProject(getProject(routeParam(req.params.id)), cleanIntensityValue(req.body?.intensity), targetDurationValue(req.body?.targetDurationSec)));
}));


app.put('/api/projects/:id/edl', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); if (!project.transcript) throw new Error('Missing transcript'); project.edl = validateEdl(project.transcript.words, { keepRanges: req.body?.keepRanges, notes: ['Manually adjusted'] }); await invalidateBroll(project); await atomicWriteJson(path.join(project.workDir, 'edl.json'), project.edl); res.json(project.edl); }));

app.post('/api/projects/:id/broll/plan', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const pack = await projectPack(project); const transcript = await transcribeProject(project); const requested = (req.body?.settings ?? {}) as Partial<BrollPlanSettings>; const workflowMode = ['cleaned-video', 'raw-video', 'assets-only'].includes(String(requested.workflowMode)) ? requested.workflowMode : 'cleaned-video'; const keepRanges = workflowMode === 'cleaned-video' ? project.edl?.keepRanges : undefined; const orientation = (project.media.height || 0) > (project.media.width || 0) ? 'portrait' : 'landscape'; const plan = await createBrollPlan({ textConfig: settings, workDir: project.workDir, words: transcript.words, keepRanges, orientation, settings: { ...requested, artDirection: requested.artDirection ?? pack.artDirection, nicheCategory: pack.category, provider: requested.provider || settings.imageProvider, ...claudeFreeText(requested.planningProvider || settings.planningProvider, requested.planningModel ?? settings.planningModel), planningEffort: requested.planningEffort ?? settings.planningEffort } }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ plan, transcript, edl: project.edl }); }));
app.get('/api/projects/:id/broll', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const cached = brollPlans.get(project.id); const plan = await reconcileBrollFiles(project, cached ?? await loadBrollPlan(project.workDir)); if (!plan) return void res.status(404).json({ error: 'B-roll plan has not been created yet' }); brollPlans.set(project.id, plan); res.json(plan); }));
app.put('/api/projects/:id/broll/settings', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const patch: Partial<Pick<BrollPlanSettings, 'provider' | 'imageModel' | 'planningProvider' | 'planningModel' | 'videoPromptProvider' | 'videoPromptModel' | 'videoProvider' | 'returnVideoWithAudio'>> = {}; if (typeof req.body?.provider === 'string') patch.provider = providerValue(req.body.provider); if (typeof req.body?.imageModel === 'string') patch.imageModel = req.body.imageModel.trim().slice(0, 120); if (typeof req.body?.planningProvider === 'string') patch.planningProvider = textProviderValue(req.body.planningProvider); if (typeof req.body?.planningModel === 'string') patch.planningModel = req.body.planningModel.trim().slice(0, 120); if (typeof req.body?.videoPromptProvider === 'string') patch.videoPromptProvider = req.body.videoPromptProvider ? textProviderValue(req.body.videoPromptProvider) : undefined; if (typeof req.body?.videoPromptModel === 'string') patch.videoPromptModel = req.body.videoPromptModel.trim().slice(0, 120); if (typeof req.body?.videoProvider === 'string') patch.videoProvider = videoProviderValue(req.body.videoProvider); if (typeof req.body?.returnVideoWithAudio === 'boolean') patch.returnVideoWithAudio = req.body.returnVideoWithAudio; const updated = await updateBrollSettings(project.workDir, plan, patch); brollPlans.set(project.id, updated); await touchProject(project); res.json(updated); }));
app.put('/api/projects/:id/broll/scenes/:sceneId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const sceneId = routeParam(req.params.sceneId); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet');
  const displayTemplate = req.body?.displayTemplate === 'default' ? 'default' : typeof req.body?.displayTemplate === 'string' ? displayTemplateValue(req.body.displayTemplate) : undefined;
  const assetAspectRatio = ['auto', '9:16', '16:9'].includes(String(req.body?.assetAspectRatio)) ? req.body.assetAspectRatio as 'auto' | '9:16' | '16:9' : undefined;
  const scene = await updateBrollScene(project.workDir, plan, sceneId, { title: typeof req.body?.title === 'string' ? req.body.title : undefined, imagePrompt: typeof req.body?.imagePrompt === 'string' ? req.body.imagePrompt : undefined, videoPrompt: typeof req.body?.videoPrompt === 'string' ? req.body.videoPrompt : undefined, sourceStart: Number.isFinite(Number(req.body?.sourceStart)) ? Number(req.body.sourceStart) : undefined, sourceEnd: Number.isFinite(Number(req.body?.sourceEnd)) ? Number(req.body.sourceEnd) : undefined, enabled: typeof req.body?.enabled === 'boolean' ? req.body.enabled : undefined, displayTemplate, assetAspectRatio }); brollPlans.set(project.id, plan); await touchProject(project); res.json(scene);
}));
app.delete('/api/projects/:id/broll/scenes/:sceneId', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const updated = await deleteBrollScene(project.workDir, plan, routeParam(req.params.sceneId)); brollPlans.set(project.id, updated); await touchProject(project); res.json(updated); }));


async function loadProjectMotion(project: Project) {
  const cached = motionPlans.get(project.id); if (cached) return cached;
  const plan = await loadMotionPlan(project.workDir); if (plan) motionPlans.set(project.id, plan);
  return plan;
}
async function requireMotionPlan(project: Project) { const plan = await loadProjectMotion(project); if (!plan) throw new Error('Motion-graphics plan has not been created yet'); return plan; }

app.post('/api/projects/:id/motion/plan', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const transcript = await transcribeProject(project);
  const requested = (req.body?.settings ?? {}) as Partial<MotionSettings>;
  const keepRanges = req.body?.workflowMode === 'raw-video' ? undefined : project.edl?.keepRanges;
  const orientation = (project.media.height || 0) > (project.media.width || 0) ? 'portrait' : 'landscape';
  const broll = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const previous = await loadProjectMotion(project);
  const plan = await createMotionPlan({
    textConfig: settings, workDir: project.workDir, words: transcript.words, keepRanges, orientation, broll, emotionCues: previous?.emotionCues,
    settings: { ...requested, ...claudeFreeText(requested.planningProvider || settings.planningProvider, requested.planningModel ?? settings.planningModel) },
  });
  motionPlans.set(project.id, plan);
  // Emotion sounds are planned once; re-planning the graphics keeps whatever sound beats already exist. A failure here must not lose the graphics plan.
  if (plan.settings.emotionSounds && !plan.emotionCues?.length) {
    try { await planEmotionSounds({ textConfig: settings, workDir: project.workDir, plan, words: transcript.words, keepRanges }); }
    catch (error) { plan.notes.push(`Sound plan: emotion sounds could not be planned (${error instanceof Error ? error.message.split('\n')[0] : String(error)}). Use “Plan emotion sounds” to retry.`); await saveMotionPlan(project.workDir, plan); }
  }
  await touchProject(project); res.json(plan);
}));
app.post('/api/projects/:id/motion/sfx/plan', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const transcript = await transcribeProject(project);
  const requested = (req.body?.settings ?? {}) as Partial<MotionSettings>;
  const keepRanges = req.body?.workflowMode === 'raw-video' ? undefined : project.edl?.keepRanges;
  const orientation = (project.media.height || 0) > (project.media.width || 0) ? 'portrait' : 'landscape';
  const chosen = claudeFreeText(requested.planningProvider || settings.planningProvider, requested.planningModel ?? settings.planningModel);
  const existing = await loadProjectMotion(project);
  // Sounds can be planned before any graphic exists, so start from an empty plan when there is none.
  const plan = existing ?? emptyMotionPlan(orientation, { ...requested, ...chosen });
  if (existing) plan.settings = normalizeMotionSettings({ ...plan.settings, ...requested, ...chosen });
  motionPlans.set(project.id, plan);
  await planEmotionSounds({ textConfig: settings, workDir: project.workDir, plan, words: transcript.words, keepRanges });
  await touchProject(project); res.json(plan);
}));
app.post('/api/projects/:id/motion/sfx', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project); const body = req.body ?? {};
  const cue = await addEmotionCue(project.workDir, plan, { emotion: typeof body.emotion === 'string' ? body.emotion : undefined, soundId: typeof body.soundId === 'string' ? body.soundId : undefined, intensity: typeof body.intensity === 'string' ? body.intensity : undefined, sourceTime: Number(body.sourceTime) }, project.transcript?.words ?? []);
  await touchProject(project); res.status(201).json(cue);
}));
app.put('/api/projects/:id/motion/sfx/:cueId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project); const body = req.body ?? {};
  const cue = await updateEmotionCue(project.workDir, plan, routeParam(req.params.cueId), {
    emotion: typeof body.emotion === 'string' ? body.emotion : undefined, soundId: typeof body.soundId === 'string' ? body.soundId : undefined, intensity: typeof body.intensity === 'string' ? body.intensity : undefined,
    sourceTime: body.sourceTime !== undefined && Number.isFinite(Number(body.sourceTime)) ? Number(body.sourceTime) : undefined, enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined, reason: typeof body.reason === 'string' ? body.reason : undefined,
  }, project.transcript?.words ?? []);
  await touchProject(project); res.json(cue);
}));
app.delete('/api/projects/:id/motion/sfx/:cueId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project);
  await deleteEmotionCue(project.workDir, plan, routeParam(req.params.cueId)); await touchProject(project); res.json(plan);
}));
app.get('/api/motion-sounds', (_req, res) => { res.json({ sounds: MOTION_SOUNDS, emotions: EMOTIONS }); });
app.get('/api/motion-sounds/:soundId/audio', route(async (req, res) => { res.sendFile(motionSoundPath(routeParam(req.params.soundId))); }));
app.get('/api/motion-templates', route(async (_req, res) => { res.json({ templates: await listMotionTemplates() }); }));
app.post('/api/motion-templates', route(async (req, res) => {
  if (req.headers['content-type'] !== 'application/octet-stream') return void res.status(415).json({ error: 'Expected raw image upload' });
  const fileName = String(req.query.fileName || ''); if (!fileName) return void res.status(400).json({ error: 'Choose a template image' });
  res.status(201).json(await addMotionTemplate({ fileName, name: String(req.query.name || ''), notes: String(req.query.notes || ''), stream: req }));
}));
app.put('/api/motion-templates/:templateId', route(async (req, res) => { res.json(await updateMotionTemplate(routeParam(req.params.templateId), { name: req.body?.name, notes: req.body?.notes })); }));
app.delete('/api/motion-templates/:templateId', route(async (req, res) => { await deleteMotionTemplate(routeParam(req.params.templateId)); res.json({ deleted: true }); }));
app.get('/api/motion-templates/:templateId/image', route(async (req, res) => {
  const found = await motionTemplatePath(routeParam(req.params.templateId)); if (!found) return void res.status(404).json({ error: 'Template not found' });
  res.type(MOTION_TEMPLATE_MIME[found.entry.file.split('.').pop()!] || 'image/png'); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable'); res.sendFile(found.file);
}));
app.get('/api/projects/:id/motion', route(async (req, res) => { const plan = await loadProjectMotion(getProject(routeParam(req.params.id))); if (!plan) return void res.status(404).json({ error: 'Motion-graphics plan has not been created yet' }); res.json(plan); }));
app.put('/api/projects/:id/motion/settings', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project);
  const patch = normalizeMotionSettings({ ...plan.settings, ...(req.body ?? {}) });
  const updated = await updateMotionSettings(project.workDir, plan, patch); motionPlans.set(project.id, updated); await touchProject(project); res.json(updated);
}));
app.put('/api/projects/:id/motion/scenes/:sceneId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project); const body = req.body ?? {};
  if (plan.scenes.find((scene) => scene.id === routeParam(req.params.sceneId))?.status === 'generating') throw new Error('Wait for this graphic to finish rendering before editing it.');
  const patch: MotionScenePatch = {
    title: typeof body.title === 'string' ? body.title : undefined, enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    sourceStart: Number.isFinite(Number(body.sourceStart)) && body.sourceStart !== undefined ? Number(body.sourceStart) : undefined,
    sourceEnd: Number.isFinite(Number(body.sourceEnd)) && body.sourceEnd !== undefined ? Number(body.sourceEnd) : undefined,
    templateId: typeof body.templateId === 'string' ? body.templateId : body.templateId === null ? null : undefined,
    graphicType: typeof body.graphicType === 'string' ? body.graphicType : undefined, placement: typeof body.placement === 'string' ? body.placement : undefined,
    headline: typeof body.headline === 'string' ? body.headline : undefined, subhead: typeof body.subhead === 'string' ? body.subhead : undefined,
    items: Array.isArray(body.items) ? body.items.map((item: any) => ({ label: String(item?.label ?? ''), value: String(item?.value ?? '') })) : undefined,
    designBrief: typeof body.designBrief === 'string' ? body.designBrief : undefined,
    soundEffects: Array.isArray(body.soundEffects) ? body.soundEffects : undefined,
  };
  const broll = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const scene = await updateMotionScene(project.workDir, plan, routeParam(req.params.sceneId), patch, broll); await touchProject(project); res.json(scene);
}));
app.delete('/api/projects/:id/motion/scenes/:sceneId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project);
  if (plan.scenes.find((scene) => scene.id === routeParam(req.params.sceneId))?.status === 'generating') throw new Error('Wait for this graphic to finish rendering before deleting it.');
  res.json(await deleteMotionScene(project.workDir, plan, routeParam(req.params.sceneId)));
}));
const motionRenderControllers = new Map<string, AbortController>();
app.post('/api/projects/:id/motion/stop', route(async (req, res) => {
  const projectId = routeParam(req.params.id); const only = typeof req.body?.sceneId === 'string' ? req.body.sceneId : '';
  let stopped = 0; for (const [key, controller] of motionRenderControllers) if (key.startsWith(`${projectId}:`) && (!only || key === `${projectId}:${only}`)) { controller.abort(); stopped += 1; }
  res.json({ stopped });
}));
app.post('/api/projects/:id/motion/scenes/:sceneId/generate', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project); const sceneId = routeParam(req.params.sceneId); const settings = await resolvedSettings();
  const scene = plan.scenes.find((candidate) => candidate.id === sceneId); if (!scene) throw new Error('Motion graphic not found');
  if (scene.status === 'generating') return void res.status(409).json({ error: 'This graphic is already rendering' });
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.slice(0, 1200) : undefined;
  const controller = new AbortController(); const key = `${project.id}:${sceneId}`; motionRenderControllers.set(key, controller);
  try {
    const generated = await generateMotionScene({ textConfig: settings, workDir: project.workDir, plan, sceneId, chromeBin: await detectChromeBin(), ffmpegBin: settings.ffmpegBin, regenerateCode: req.body?.regenerateCode === true, comment, signal: controller.signal });
    await touchProject(project); res.json(generated);
  } finally { motionRenderControllers.delete(key); }
}));
app.get('/api/projects/:id/motion/scenes/:sceneId/video', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = await requireMotionPlan(project);
  const scene = plan.scenes.find((candidate) => candidate.id === routeParam(req.params.sceneId));
  if (!scene?.videoFile) return void res.status(404).json({ error: 'Motion graphic has not been rendered yet' });
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable'); res.type('video/webm'); res.sendFile(scene.videoFile);
}));

app.get('/api/projects/:id/thumbnail', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  res.json(thumbnailStateView(await loadThumbnailState(project.workDir)));
}));
app.post('/api/projects/:id/thumbnail/references', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const settings = await resolvedSettings();
  const sourcePaths = await uploadedOr(req, 'image', () => pickNativeImageFiles());
  if (!sourcePaths.length) return void res.status(400).json({ error: 'No thumbnail references selected' });
  const state = await replaceThumbnailReferences({ workDir: project.workDir, sourcePaths, ffmpegBin: settings.ffmpegBin });
  await touchProject(project);
  res.json(thumbnailStateView(state));
}));
app.post('/api/projects/:id/thumbnail/generate', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const settings = await resolvedSettings();
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const chosen = plan?.settings.provider || settings.imageProvider;
  // Reference covers run on Codex (Gemini only for API accounts or when picked by hand).
  const provider: ImageProvider = currentProfile() === 'api' || chosen === 'gemini' ? 'gemini' : 'codex-cli';
  const hook = typeof req.body?.hook === 'string' ? req.body.hook.trim().slice(0, 200) : undefined;
  const transcript = project.transcript?.text || project.transcript?.words?.map((word) => word.text).join(' ') || project.name;
  const state = await generateProjectThumbnail({
    workDir: project.workDir,
    projectName: project.name,
    transcript,
    hook,
    provider,
    config: {
      geminiApiKey: settings.geminiApiKey,
      geminiModel: (provider === 'gemini' && plan?.settings.imageModel?.trim()) || settings.geminiImageModel,
      codexBin: settings.codexBin,
      codexModel: settings.codexModel, codexImageModel: (plan?.settings.provider === 'codex-cli' && plan?.settings.imageModel?.trim()) || undefined,
      ffmpegBin: settings.ffmpegBin,
    },
  });
  await touchProject(project);
  res.json(thumbnailStateView(state));
}));
app.get('/api/projects/:id/thumbnail/image', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const file = await thumbnailImageFile(project.workDir);
  if (!file) return void res.status(404).json({ error: 'Thumbnail has not been generated yet' });
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  res.sendFile(file);
}));
app.get('/api/projects/:id/thumbnail/references/:referenceId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const file = await thumbnailReferenceFile(project.workDir, routeParam(req.params.referenceId));
  if (!file) return void res.status(404).json({ error: 'Thumbnail reference not found' });
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  res.sendFile(file);
}));

app.get('/api/projects/:id/presenter-matte', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan || !planNeedsPresenterMatte(plan)) return void res.json({ ready: false, stale: false }); const statuses = [];
  for (const clip of projectClips(project)) { const clipPlan = localPlanForClip(plan, clip); if (planNeedsPresenterMatte(clipPlan)) statuses.push(await presenterMatteStatus(path.join(project.workDir, 'clips', clip.id), clip.sourcePath, presenterMatteSpecForClip(plan, clip))); }
  res.json({ ready: statuses.length > 0 && statuses.every((status) => status.ready), stale: statuses.some((status) => status.stale), generatedAt: statuses.map((status) => status.generatedAt).filter(Boolean).sort().at(-1) });
}));
app.post('/api/projects/:id/presenter-matte', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); await requireSource(project); const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.'); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan || !planNeedsPresenterMatte(plan)) return void res.json({ ready: false, stale: false }); const mattes = await ensureProjectPresenterMattes(project, plan, settings.ffmpegBin); await touchProject(project); res.json({ ready: mattes.size > 0, stale: false, generatedAt: new Date().toISOString(), clips: mattes.size });
}));

app.post('/api/projects/:id/broll/scenes/:sceneId/generate', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const sceneId = routeParam(req.params.sceneId); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet');
  const regenerationComment = typeof req.body?.regenerationComment === 'string' ? req.body.regenerationComment.trim().slice(0, 2000) : undefined;
  const scene = await generateBrollImage({ workDir: project.workDir, plan, sceneId, regenerationComment, config: { openAiApiKey: settings.openAiApiKey, openAiModel: settings.openAiImageModel, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiImageModel, grokBin: settings.grokBin, grokModel: settings.grokModel, grokVideoModel: settings.grokVideoModel, codexBin: settings.codexBin, codexModel: settings.codexModel, ffmpegBin: settings.ffmpegBin, claudeBin: settings.claudeBin, picturesEngine: imageRoute(settings, 'broll-pictures').engine, pictureRoute: imageRoute(settings, 'broll-pictures') } }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ scene, imageUrl: `/api/projects/${project.id}/broll/scenes/${scene.id}/image?v=${encodeURIComponent(scene.generatedAt ?? '')}` });
}));
app.post('/api/projects/:id/broll/scenes/:sceneId/manual-image', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const sourcePath = (await uploadedOr(req, 'image', async () => [await pickNativeImageFile()]))[0]; if (!sourcePath) return void res.status(400).json({ error: 'No image selected' }); const scene = await importBrollImage({ workDir: project.workDir, plan, sceneId: routeParam(req.params.sceneId), sourcePath, ffmpegBin: settings.ffmpegBin }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ scene, imageUrl: `/api/projects/${project.id}/broll/scenes/${scene.id}/image?v=${encodeURIComponent(scene.generatedAt ?? '')}` }); }));
app.post('/api/projects/:id/broll/scenes/:sceneId/manual-video', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const sourcePath = (await uploadedOr(req, 'video', async () => [await pickNativeFile('Choose a completed B-roll video')]))[0]; if (!sourcePath) return void res.status(400).json({ error: 'No video selected' }); const media = await probe(sourcePath); if (!media.videoCodec) throw new Error('The selected file does not contain a video stream.'); const scene = await importBrollVideo({ workDir: project.workDir, plan, sceneId: routeParam(req.params.sceneId), sourcePath, ffmpegBin: settings.ffmpegBin }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ scene, videoUrl: `/api/projects/${project.id}/broll/scenes/${scene.id}/video?v=${encodeURIComponent(scene.videoGeneratedAt ?? '')}` }); }));
app.get('/api/projects/:id/broll/scenes/:sceneId/image', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const loaded = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); const plan = await reconcileBrollFiles(project, loaded); const scene = plan?.scenes.find((candidate) => candidate.id === routeParam(req.params.sceneId)); const imagePath = scene ? await resolveBrollAssetPath(project.workDir, scene, 'image') : undefined; if (!plan || !scene || !imagePath) return void res.status(404).json({ error: 'B-roll image has not been generated yet' }); brollPlans.set(project.id, plan); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable'); res.sendFile(imagePath); }));

app.post('/api/projects/:id/broll/scenes/:sceneId/fix-meta', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings();
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet');
  const scene = await fixSceneForMetaPolicy({ textConfig: settings, workDir: project.workDir, plan, sceneId: routeParam(req.params.sceneId), config: { openAiApiKey: settings.openAiApiKey, openAiModel: settings.openAiImageModel, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiImageModel, grokBin: settings.grokBin, grokModel: settings.grokModel, grokVideoModel: settings.grokVideoModel, codexBin: settings.codexBin, codexModel: settings.codexModel, ffmpegBin: settings.ffmpegBin, claudeBin: settings.claudeBin, picturesEngine: imageRoute(settings, 'broll-pictures').engine, pictureRoute: imageRoute(settings, 'broll-pictures') } });
  brollPlans.set(project.id, plan); await touchProject(project); res.json(scene);
}));
app.post('/api/projects/:id/broll/scenes/:sceneId/video-prompt', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const sceneId = routeParam(req.params.sceneId); if (plan.scenes.find(candidate => candidate.id === sceneId)?.videoTreatment === 'still') throw new Error('This scene uses a still motion effect and does not need a video prompt.'); const scene = await createVideoPrompt({ textConfig: settings, workDir: project.workDir, plan, sceneId }); brollPlans.set(project.id, plan); await touchProject(project); res.json(scene); }));
app.post('/api/projects/:id/broll/scenes/:sceneId/still-effect', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings();
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet');
  const effect = String(req.body?.effect);
  if (!['ai', 'hold', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right'].includes(effect)) throw new Error('Choose a supported still motion effect.');
  const scene = await setStillEffect({ workDir: project.workDir, plan, sceneId: routeParam(req.params.sceneId), effect: effect as import('./broll.js').StillEffect | 'ai', ffmpegBin: settings.ffmpegBin });
  brollPlans.set(project.id, plan); await touchProject(project); res.json(scene);
}));
app.post('/api/projects/:id/broll/scenes/:sceneId/video', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const sceneId = routeParam(req.params.sceneId); let scene = plan.scenes.find((candidate) => candidate.id === sceneId); if (!scene) throw new Error('B-roll scene not found'); if (scene.videoTreatment === 'still') throw new Error('This scene uses a still motion effect. Switch it to AI video before generating.'); if (!scene.videoPrompt) { scene = await createVideoPrompt({ textConfig: settings, workDir: project.workDir, plan, sceneId }); }
  const regenerationComment = typeof req.body?.regenerationComment === 'string' ? req.body.regenerationComment.trim().slice(0, 2000) : undefined;
  const videoProvider = plan.settings.videoProvider || 'grok-cli';
  scene = videoProvider === 'google-flow'
    ? await generateBrollVideoWithGoogleFlow({ workDir: project.workDir, projectName: project.name, plan, sceneId, regenerationComment, config: { gflowBin: settings.gflowBin, gflowProfile: settings.gflowProfile, gflowVideoModel: settings.gflowVideoModel, codexBin: settings.codexBin, ffmpegBin: settings.ffmpegBin } })
    : videoProvider === 'magnific'
      ? await generateBrollVideoWithMagnific({ workDir: project.workDir, plan, sceneId, regenerationComment, config: { magnificApiKey: settings.magnificApiKey, magnificVideoModel: settings.magnificVideoModel, magnificVideoEndpoint: settings.magnificVideoEndpoint, ffmpegBin: settings.ffmpegBin } })
      : await generateBrollVideoWithGrokCli({ workDir: project.workDir, plan, sceneId, regenerationComment, config: { grokBin: settings.grokBin, grokModel: settings.grokModel, grokVideoModel: settings.grokVideoModel, codexBin: settings.codexBin, ffmpegBin: settings.ffmpegBin } }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ scene, videoUrl: `/api/projects/${project.id}/broll/scenes/${scene.id}/video?v=${encodeURIComponent(scene.videoGeneratedAt ?? '')}` });
}));
app.post('/api/projects/:id/broll/google-flow/sync', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const unmatched = await listGoogleFlowProjectVideos({ workDir: project.workDir, plan, config: { gflowBin: settings.gflowBin, gflowProfile: settings.gflowProfile, ffmpegBin: settings.ffmpegBin } }); brollPlans.set(project.id, plan); res.json({ plan, unmatched }); }));
app.post('/api/projects/:id/broll/google-flow/assign', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet'); const mediaId = String(req.body?.mediaId ?? ''); const sceneId = String(req.body?.sceneId ?? ''); const videos = await listGoogleFlowProjectVideos({ workDir: project.workDir, plan, config: { gflowBin: settings.gflowBin, gflowProfile: settings.gflowProfile, ffmpegBin: settings.ffmpegBin } }); const video = videos.find((candidate) => candidate.mediaId === mediaId); if (!video) throw new Error('That Flow video is already assigned or was not found in this project. Sync and try again.'); if (!video.localPath || !(await fs.stat(video.localPath).catch(() => null))?.isFile()) throw new Error('This Flow video is not downloaded locally. Download it from Flow, then use “Add video manually” on the scene.'); const scene = await importBrollVideo({ workDir: project.workDir, plan, sceneId, sourcePath: video.localPath, ffmpegBin: settings.ffmpegBin, source: 'flow-catalog', flowMediaId: video.mediaId }); brollPlans.set(project.id, plan); await touchProject(project); res.json({ scene, videoUrl: `/api/projects/${project.id}/broll/scenes/${scene.id}/video?v=${encodeURIComponent(scene.videoGeneratedAt ?? '')}` }); }));
app.get('/api/projects/:id/broll/scenes/:sceneId/video', route(async (req, res) => { const project = getProject(routeParam(req.params.id)); const loaded = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); const plan = await reconcileBrollFiles(project, loaded); const scene = plan?.scenes.find((candidate) => candidate.id === routeParam(req.params.sceneId)); const videoPath = scene ? await resolveBrollAssetPath(project.workDir, scene, 'video') : undefined; if (!plan || !scene || !videoPath) return void res.status(404).json({ error: 'B-roll video has not been created yet' }); brollPlans.set(project.id, plan); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable'); res.sendFile(videoPath); }));
app.post('/api/projects/:id/broll/scenes/:sceneId/preview', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); await requireSource(project); const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found'); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!plan) throw new Error('B-roll plan has not been created yet');
  const sceneId = routeParam(req.params.sceneId); const result = await renderBrollScenePreview(project, plan, sceneId, settings.ffmpegBin); res.json({ previewUrl: `/api/projects/${project.id}/broll/scenes/${sceneId}/preview?v=${result.cacheKey}`, duration: result.duration, cached: result.cached });
}));
app.get('/api/projects/:id/broll/scenes/:sceneId/preview', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const previewPath = path.join(project.workDir, 'previews', routeParam(req.params.sceneId), 'preview.mp4'); const stat = await fs.stat(previewPath).catch(() => null); if (!stat?.isFile() || stat.size < 10_000) return void res.status(404).json({ error: 'B-roll scene preview has not been rendered yet' }); res.setHeader('Cache-Control', 'private, no-cache'); res.sendFile(previewPath);
}));
app.post('/api/projects/:id/broll/preview', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const loaded = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); const plan = await reconcileBrollFiles(project, loaded); if (!plan) throw new Error('B-roll plan has not been created yet');
  brollPlans.set(project.id, plan); const result = await renderBrollProjectPreview(project, plan, settings.ffmpegBin);
  res.json({ previewUrl: `/api/projects/${project.id}/broll/preview?v=${result.cacheKey}`, duration: result.duration, cached: result.cached, sceneCount: result.sceneCount });
}));
app.get('/api/projects/:id/broll/preview', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const previewPath = path.join(project.workDir, 'previews', 'project', 'preview.mp4'); const stat = await fs.stat(previewPath).catch(() => null);
  if (!stat?.isFile() || stat.size < 10_000) return void res.status(404).json({ error: 'Complete B-roll preview has not been rendered yet' });
  res.setHeader('Cache-Control', 'private, no-cache'); res.sendFile(previewPath);
}));

app.post('/api/projects/:id/broll/export-assets', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const loaded = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); const plan = await reconcileBrollFiles(project, loaded); if (!plan) throw new Error('B-roll plan has not been created yet'); brollPlans.set(project.id, plan); const selectedFolder = await pickFolderPath(); if (!selectedFolder) return void res.status(400).json({ error: 'Export cancelled' }); const destination = path.join(selectedFolder, `video-cleaner-broll-${project.id.slice(0, 8)}`); await fs.mkdir(destination, { recursive: true }); const scenes = [];
  for (const scene of plan.scenes) { let imageFile: string | null = null; let videoFile: string | null = null; const imagePath = await resolveBrollAssetPath(project.workDir, scene, 'image'); const videoPath = await resolveBrollAssetPath(project.workDir, scene, 'video'); if (imagePath) { imageFile = `${scene.id}${path.extname(imagePath).toLowerCase() || '.png'}`; await fs.copyFile(imagePath, path.join(destination, imageFile)); } if (videoPath) { videoFile = `${scene.id}${path.extname(videoPath).toLowerCase() || '.mp4'}`; await fs.copyFile(videoPath, path.join(destination, videoFile)); } scenes.push({ id: scene.id, title: scene.title, enabled: scene.enabled, sourceStart: scene.sourceStart, sourceEnd: scene.sourceEnd, startWordId: scene.startWordId, endWordId: scene.endWordId, narration: scene.narration, visualIntent: scene.visualIntent, shotType: scene.shotType, imagePrompt: scene.imagePrompt, videoPrompt: scene.videoPrompt || null, displayTemplate: scene.displayTemplate || plan.settings.displayTemplate || 'full-frame', assetAspectRatio: scene.assetAspectRatio || 'auto', generatedAspectRatio: scene.generatedAspectRatio || null, orientationChanged: Boolean(scene.orientationChanged), provider: scene.provider || plan.settings.provider, model: scene.model || null, imageFile, videoFile, videoModel: scene.videoModel || null }); }
  const timing = { version: 2, sourceName: project.sourceName, clips: projectClips(project).map((clip) => ({ id: clip.id, sourceName: clip.sourceName, timelineStart: clip.timelineStart, timelineEnd: clip.timelineEnd })), workflowMode: plan.settings.workflowMode, orientation: plan.orientation, settings: plan.settings, scenes }; await atomicWriteJson(path.join(destination, 'broll-timing.json'), timing); await fs.writeFile(path.join(destination, 'README.txt'), 'B-roll images/videos and editable timing data exported by Video Cleaner. Edit broll-timing.json or import the files into any editor.\n'); res.json({ destination, sceneCount: scenes.length });
}));

app.post('/api/projects/:id/export-project-zip', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const exportOptions = normalizeProjectExportOptions(req.body?.options);
  if (!Object.values(exportOptions).some(Boolean)) throw new Error('Select at least one item to export.');
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const baseName = project.name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() || 'video-cleaner-project';
  const selectedPath = await outputFor(req, project, `${baseName}.zip`, () => pickZipPath(`${baseName}.zip`)); if (!selectedPath) return void res.status(400).json({ error: 'Export cancelled' });
  const destination = selectedPath.toLowerCase().endsWith('.zip') ? selectedPath : `${selectedPath}.zip`;
  const result = await exportProjectZip({ project, plan: plan ?? null, destination, exportOptions });
  res.json({ ...result, downloadUrl: downloadUrlFor(project, destination) });
}));

app.post('/api/projects/:id/editor/export-video', route(async (req, res) => {
  const projectId = routeParam(req.params.id);
  const project = getProject(projectId);
  await requireSource(project);
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  if (exportJobs.get(projectId)?.state === 'running') return void res.status(409).json({ error: 'A render is already running for this project' });
  const savedPath = path.join(project.workDir, 'editor-project.json');
  const timeline = await fs.readFile(savedPath, 'utf8').then(value => JSON.parse(value)).catch(() => null);
  if (!timeline?.tracks?.length) throw new Error('No saved CJCut timeline. Save it in Live Editor first.');
  const outputPath = await outputFor(req, project, 'video-cjcut-edited.mp4', () => pickExportPath('video-cjcut-edited.mp4', 'Export edited timeline from CJCut'));
  if (!outputPath) return void res.status(400).json({ error: 'Export cancelled' });
  const mode: 'fast' | 'quality' = req.body?.mode === 'fast' ? 'fast' : 'quality';
  const capabilities = await ffmpegCapabilities(settings.ffmpegBin);
  // The editor compositor produces an SDR yuv420p canvas. Use the same
  // VideoToolbox-aware encoder selection as the original Video Cleaner exports.
  const encoding = encodingArgs(project, capabilities, mode, true);
  const inputVideoArgs = capabilities.videoToolboxDecode ? ['-hwaccel', 'videotoolbox'] : [];
  const job: ExportJob = {
    state: 'running', progress: 0, outTime: '00:00:00.000000', speed: 'Preparing CJCut layers…',
    frame: 0, outputPath, encoder: encoding.encoder, resumable: false, startedAt: Date.now(),
  };
  exportJobs.set(projectId, job);
  void (async () => {
    try {
      const broll = brollPlans.get(projectId) ?? await loadBrollPlan(project.workDir);
      const motion = motionPlans.get(projectId) ?? await loadMotionPlan(project.workDir);
      const renderWorkDir = path.join(project.workDir, 'editor-render');
      const render = await buildEditorRender({
        project, timeline, broll, motion, ffmpegBin: settings.ffmpegBin!, outputPath, workDir: renderWorkDir, mode,
        inputVideoArgs, outputVideoArgs: encoding.args, outputColorArgs: bt709ColorArgs(),
        probe: async file => probe(file),
      });
      if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped before encoding'; return; }
      job.speed = `Rendering ${render.visualClips} visual / ${render.audioClips} audio clips…`;
      await runTrackedExportProcess(projectId, settings.ffmpegBin!, render.args, (elapsed, speed, frame) => {
        job.progress = Math.min(99, elapsed / render.duration * 100);
        job.outTime = new Date(Math.max(0, Math.round(elapsed * 1000))).toISOString().slice(11, 23);
        job.speed = speed || 'Rendering CJCut timeline…';
        job.frame = frame;
      });
      if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped'; await fs.rm(outputPath, { force: true }); return; }
      const output = await fs.stat(outputPath).catch(() => null);
      if (!output?.isFile() || output.size < 1000) throw new Error('CJCut render finished without a usable MP4');
      job.state = 'completed'; job.progress = 100; job.speed = 'Completed';
    } catch (error) {
      if (job.stopRequested) { job.state = 'stopped'; job.speed = 'Stopped'; }
      else { job.state = 'failed'; job.error = error instanceof Error ? error.message : String(error); job.speed = ''; }
      await fs.rm(outputPath, { force: true }).catch(() => undefined);
    }
  })();
  res.status(202).json({ started: true, outputPath, encoder: encoding.encoder, hardware: encoding.hardware, targetBitRate: encoding.targetBitRate, editorTimeline: true });
}));

app.post('/api/projects/:id/broll/export-video', route(async (req, res) => {
  const projectId = routeParam(req.params.id); const project = getProject(projectId); await requireSource(project); const settings = await resolvedSettings(); const storedPlan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); if (!storedPlan) throw new Error('B-roll plan has not been created yet'); if (storedPlan.settings.workflowMode === 'assets-only') throw new Error('Assets-only projects export files and timing JSON, not a rendered video'); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const active = exportJobs.get(projectId); if (active?.state === 'running') return void res.status(409).json({ error: 'An export is already running for this project' }); const outputPath = await outputFor(req, project, 'video-with-broll.mp4', () => pickExportPath('video-with-broll.mp4', 'Export video with B-roll')); if (!outputPath) return void res.status(400).json({ error: 'Export cancelled' }); const plan = storedPlan;
  const mode: 'fast' | 'quality' = req.body?.mode === 'fast' ? 'fast' : 'quality'; const fps = project.media.frameRate && project.media.frameRate > 0 ? project.media.frameRate : 30; const cleanedSegments = plan.settings.workflowMode === 'cleaned-video' ? rangesToSeconds(project) : undefined; const rawSegments = cleanedSegments?.length ? cleanedSegments : [{ start: 0, end: project.media.duration }]; const sourceSegments = splitSegmentsAtClipBoundaries(project, rawSegments);
  const activeScenes = plan.scenes.filter((scene) => scene.enabled && (scene.videoFile || scene.imageFile)); const needsPresenterMatte = planNeedsPresenterMatte(plan);
  const capabilities = await ffmpegCapabilities(settings.ffmpegBin); const outputHdr = project.media.hdr; const encoding = encodingArgs(project, capabilities, mode, !outputHdr); const inputAcceleration = capabilities.videoToolboxDecode ? ['-hwaccel', 'videotoolbox'] : []; const ranges = checkpointRanges(sourceSegments, activeScenes); if (!ranges.length) throw new Error('The export timeline is empty');
  const preparingJob: ExportJob = { state: 'running', progress: 0, outTime: '00:00:00.000000', speed: needsPresenterMatte ? 'Preparing presenter cutouts…' : 'Preparing render checkpoints…', frame: 0, outputPath, encoder: encoding.encoder, checkpointCompleted: 0, checkpointTotal: ranges.length, resumable: false, startedAt: Date.now() }; exportJobs.set(projectId, preparingJob);

  void (async () => {
    try {
      const mattePaths = needsPresenterMatte ? await ensureProjectPresenterMattes(project, plan, settings.ffmpegBin!, (completed, total, clip) => {
        preparingJob.speed = `Preparing presenter cutouts ${Math.min(completed + 1, total)}/${total} · ${clip.sourceName}`;
      }) : new Map<string, string>();
      const assetColors: Record<string, MediaProfile> = {};
      for (const scene of activeScenes) assetColors[scene.id] = await probe((scene.videoFile || scene.imageFile)!);
      const sourceMedia = new Map<string, MediaProfile>();
      for (const clip of projectClips(project)) sourceMedia.set(clip.id, await probe(clip.sourcePath));
      preparingJob.speed = 'Preparing render checkpoints…';
      const fingerprint = await checkpointFingerprint({ project, plan, mattePaths: [...mattePaths.values()], mode, segments: sourceSegments, encodingArgs: encoding.args, fps }); const checkpointRoot = path.join(project.workDir, 'render-checkpoints'); const sessionDir = path.join(checkpointRoot, fingerprint); await fs.mkdir(checkpointRoot, { recursive: true });
      for (const entry of await fs.readdir(checkpointRoot, { withFileTypes: true })) if (entry.isDirectory() && entry.name !== fingerprint) await fs.rm(path.join(checkpointRoot, entry.name), { recursive: true, force: true }); await fs.mkdir(sessionDir, { recursive: true });
      const buildPartArgs = (range: CheckpointRange, partOutputPath: string) => {
        const clip = clipForRange(project, range); const localStart = range.start - clip.timelineStart; const prepared = activeScenes.filter((scene) => scene.sourceEnd > range.start && scene.sourceStart < range.end).map((scene) => ({ original: scene, local: { ...scene, sourceStart: Math.max(scene.sourceStart, range.start) - range.start, sourceEnd: Math.min(scene.sourceEnd, range.end) - range.start } })); const chunkPlan: BrollPlan = { ...plan, settings: { ...plan.settings, workflowMode: 'raw-video' }, scenes: prepared.map((item) => item.local) }; const needsPresenter = planNeedsPresenterMatte(chunkPlan); const currentMedia = sourceMedia.get(clip.id) ?? clip.media; const baseVideoFilter = [rotationFilter(currentMedia.rotation), colorVideoFilter(currentMedia, outputHdr)].filter(Boolean).join(','); const filter = prepared.length ? buildBrollOverlayFilter({ plan: chunkPlan, width: project.media.width || 1920, height: project.media.height || 1080, fps, presenterInputIndex: needsPresenter ? prepared.length + 1 : undefined, includeAudio: false, baseVideoFilter, outputHdr, assetColors }).filter : `[0:v]${baseVideoFilter},setpts=PTS-STARTPTS[vout]`;
        const brollInputs = prepared.flatMap(({ original }) => { const offset = Math.max(0, range.start - original.sourceStart); return original.videoFile ? ['-stream_loop', '-1', ...(offset > 0.001 ? ['-ss', offset.toFixed(6)] : []), ...inputAcceleration, '-i', original.videoFile] : ['-loop', '1', '-framerate', String(Math.min(30, fps)), '-i', original.imageFile!]; }); const mattePath = mattePaths.get(clip.id); const presenterInput = needsPresenter && mattePath ? ['-ss', localStart.toFixed(6), '-t', range.duration.toFixed(6), ...inputAcceleration, '-i', mattePath] : [];
        return ['-ss', localStart.toFixed(6), '-t', range.duration.toFixed(6), '-noautorotate', '-display_rotation:v', '0', ...inputAcceleration, '-i', clip.sourcePath, ...brollInputs, ...presenterInput, '-filter_complex', filter, '-map', '[vout]', '-an', '-t', range.duration.toFixed(6), '-fps_mode', 'passthrough', ...encoding.args, ...(outputHdr ? ['-color_primaries', 'bt2020', '-color_trc', 'arib-std-b67', '-colorspace', 'bt2020nc'] : bt709ColorArgs()), '-movflags', '+faststart', partOutputPath];
      };
      const audioArgs = (audioOutputPath: string) => timelineAudioArgs(project, sourceSegments, audioOutputPath);
      launchCheckpointExport({ projectId, command: settings.ffmpegBin!, sessionDir, fingerprint, outputPath, encoder: encoding.encoder, ranges, buildPartArgs, audioArgs });
    } catch (error) {
      preparingJob.state = 'failed'; preparingJob.speed = ''; preparingJob.error = error instanceof Error ? error.message : String(error);
    }
  })();
  res.status(202).json({ started: true, outputPath, encoder: encoding.encoder, hardware: encoding.hardware, targetBitRate: encoding.targetBitRate, brollScenes: activeScenes.length, presenterMatte: needsPresenterMatte, checkpoints: ranges.length, clips: projectClips(project).length });
}));

app.post('/api/projects/:id/export', route(async (req, res) => {
  const projectId = routeParam(req.params.id); const project = getProject(projectId); await requireSource(project); const settings = await resolvedSettings(); if (!project.transcript || !project.edl) throw new Error('Missing transcript or edit decision list'); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found'); const active = exportJobs.get(projectId); if (active?.state === 'running') return void res.status(409).json({ error: 'An export is already running for this project' }); const outputPath = await outputFor(req, project, 'cleaned-video.mp4', () => pickExportPath()); if (!outputPath) return void res.status(400).json({ error: 'Export cancelled' });
  const mode: 'fast' | 'quality' = req.body?.mode === 'fast' ? 'fast' : 'quality'; const fps = project.media.frameRate && project.media.frameRate > 0 ? project.media.frameRate : 30; const sourceSegments = splitSegmentsAtClipBoundaries(project, rangesToSeconds(project)); const capabilities = await ffmpegCapabilities(settings.ffmpegBin); const encoding = encodingArgs(project, capabilities, mode); const inputAcceleration = capabilities.videoToolboxDecode ? ['-hwaccel', 'videotoolbox'] : []; const ranges = checkpointRanges(sourceSegments, []); if (!ranges.length) throw new Error('The export timeline is empty'); const fingerprint = await checkpointFingerprint({ project, mode, segments: sourceSegments, encodingArgs: encoding.args, fps }); const checkpointRoot = path.join(project.workDir, 'render-checkpoints'); const sessionDir = path.join(checkpointRoot, fingerprint); await fs.mkdir(checkpointRoot, { recursive: true });
  const sourceMedia = new Map<string, MediaProfile>(); for (const clip of projectClips(project)) sourceMedia.set(clip.id, await probe(clip.sourcePath));
  for (const entry of await fs.readdir(checkpointRoot, { withFileTypes: true })) if (entry.isDirectory() && entry.name !== fingerprint) await fs.rm(path.join(checkpointRoot, entry.name), { recursive: true, force: true }); await fs.mkdir(sessionDir, { recursive: true });
  const buildPartArgs = (range: CheckpointRange, partOutputPath: string) => { const clip = clipForRange(project, range); const localStart = range.start - clip.timelineStart; const media = sourceMedia.get(clip.id) ?? clip.media; const filter = rotationFilter(media.rotation); return ['-ss', localStart.toFixed(6), '-t', range.duration.toFixed(6), '-noautorotate', '-display_rotation:v', '0', ...inputAcceleration, '-i', clip.sourcePath, '-map', '0:v:0', '-an', '-t', range.duration.toFixed(6), ...(filter ? ['-vf', filter] : []), '-fps_mode', 'passthrough', ...encoding.args, ...colorArgs(project), '-movflags', '+faststart', partOutputPath]; };
  launchCheckpointExport({ projectId, command: settings.ffmpegBin, sessionDir, fingerprint, outputPath, encoder: encoding.encoder, ranges, buildPartArgs, audioArgs: (audioOutputPath) => timelineAudioArgs(project, sourceSegments, audioOutputPath) });
  res.status(202).json({ started: true, outputPath, encoder: encoding.encoder, hardware: encoding.hardware, targetBitRate: encoding.targetBitRate, checkpoints: ranges.length, clips: projectClips(project).length });
}));
// ---- One-tap Auto reel: upload -> preview with no further taps (server/auto-reel.ts has the pieces).
const autoJobs = new Map<string, AutoJob>();
type ReviewDecision = { action: 'continue' | 'redo' | 'stop' | 'reorder'; keepRanges?: KeepRange[]; notes?: string; clipIds?: string[] };
const reviewWaiters = new Map<string, (decision: ReviewDecision) => void>();
const autoJobFile = (project: Project) => path.join(project.workDir, 'auto', 'job.json');
async function persistAutoJob(project: Project, job: AutoJob) {
  const { review, ...rest } = job; // the transcript is large and rebuilt from the project when needed
  await fs.mkdir(path.dirname(autoJobFile(project)), { recursive: true });
  await atomicWriteJson(autoJobFile(project), { ...rest, hadReview: Boolean(review) }).catch(() => undefined);
}
/** What the reel list shows for each reel: state, the step it is on, and the cover once it exists. */
async function reelStatus(project: Project) {
  const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  if (!job) return stickReelStatus(project);
  const current = job.stages?.find((item) => item.state === 'running');
  const interrupted = !autoJobs.has(project.id) && (job.state === 'running' || job.state === 'review');
  // The owner's own AI reels show their pose thumbnail in the list once it is made.
  const own = await ownThumbReel(project) ? await loadStickThumb(project) : null;
  return { state: interrupted ? 'failed' : job.state, step: current?.label, queuePosition: job.queuePosition, finishedAt: job.finishedAt, coverUrl: own?.url ? `${own.url}?inline=1` : job.package?.thumbnailUrl, previewUrl: job.previewUrl };
}
/**
 * Stick reels in the phone "My reels" list (2026-12-02: they showed as "Not started" with no cover): their render
 * state, the video, and a cover still cut once from the finished video.
 */
async function stickReelStatus(project: Project) {
  if (!await fs.access(path.join(project.workDir, 'stick-draft.json')).then(() => true, () => false)) return null;
  const saved = stickJobs.get(project.id) ?? await fs.readFile(path.join(project.workDir, 'stick-render.json'), 'utf8').then((text) => JSON.parse(text) as StickRender).catch(() => null);
  const working = stickPlans.get(project.id)?.state === 'running' || stickPictureJobs.get(project.id)?.state === 'running' || stickPlanAborts.has(project.id) || saved?.state === 'running';
  const state = working ? 'running' as const : saved?.state === 'ready' ? 'completed' as const : saved?.state === 'failed' ? 'failed' as const : undefined;
  const step = working ? (saved?.state === 'running' ? saved.stage : stickPictureJobs.get(project.id)?.state === 'running' ? 'Making the pictures' : 'Planning') : undefined;
  let coverUrl: string | undefined;
  const videoName = saved?.state === 'ready' && saved.url ? decodeURIComponent(saved.url.split('/').pop()!.split('?')[0]) : '';
  if (videoName) {
    const cover = path.join(exportsDir(project), 'stick-cover.jpg');
    const video = path.join(exportsDir(project), path.basename(videoName));
    const ffmpegBin = (await resolvedSettings()).ffmpegBin;
    if (ffmpegBin && !await fs.access(cover).then(() => true, () => false) && await fs.access(video).then(() => true, () => false)) {
      await run(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '2', '-i', video, '-frames:v', '1', '-vf', 'scale=360:-2', cover], undefined, 30_000).catch(() => undefined);
    }
    if (await fs.access(cover).then(() => true, () => false)) coverUrl = `/api/projects/${project.id}/exports/stick-cover.jpg?inline=1`;
    const thumb = await loadStickThumb(project); if (thumb?.url) coverUrl = `${thumb.url}?inline=1`;
  }
  return { kind: 'stick' as const, state, step, coverUrl, previewUrl: saved?.state === 'ready' ? saved.url : undefined };
}
/** Customers do not see costs. */
function jobView(res: express.Response, job: AutoJob): AutoJob { if (isAdmin(res)) return job; const { cost: _cost, ...rest } = job; return rest; }
async function finishedAtFor(project: Project) {
  const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  return job?.state === 'completed' ? job.finishedAt : undefined;
}
async function workspaceReelsThisMonth(workspaceId: string) {
  const owned = [...projects.values()].filter((project) => projectWorkspaceId(project) === workspaceId);
  return reelsThisMonth(await Promise.all(owned.map(finishedAtFor)));
}
async function workspaceCostThisMonth(workspaceId: string) {
  const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
  const owned = [...projects.values()].filter((project) => projectWorkspaceId(project) === workspaceId);
  const entries = (await Promise.all(owned.map((project) => readUsage(usageFile(project.workDir))))).flat().filter((entry) => Date.parse(entry.at) >= start.getTime());
  return summarizeUsage(entries);
}
const workspaceView = async (workspace: Workspace) => ({ ...workspace, effectiveProfile: (() => { try { return effectiveProfile(workspace); } catch { return null; } })(), reelsThisMonth: await workspaceReelsThisMonth(workspace.id), limitThisMonth: limitThisMonth(workspace), look: packPreview(nichePack(workspace.niche)) });

// ---- Accounts: who am I, and (owner only) the accounts, their engines, logins and monthly use.
app.get('/api/me', route(async (_req, res) => {
  const user = userOf(res); const data = await loadWorkspaces();
  const workspace = user.role === 'member' ? data.workspaces.find((w) => w.id === user.workspaceId) : undefined;
  res.json({ username: user.username, role: user.role, workspace: workspace ? await workspaceView(workspace) : undefined,
    workspaces: user.role === 'admin' ? await Promise.all(data.workspaces.map(workspaceView)) : undefined, allowedProfiles: allowedProfiles() });
}));
const requireAdmin = (res: express.Response) => { if (!isAdmin(res)) throw Object.assign(new Error('Only the owner can do this.'), { status: 403 }); };
// ---- Owner console: everything for the overview, customer pages and reels list in one read.
/** Codex plan usage by the pictures (owner, 2026-12-04): weekly % now, % per picture, plan vs image API. All accounts. */
app.get('/api/admin/codex-usage', route(async (_req, res) => {
  requireAdmin(res); await hydrateProjects();
  const settings = await resolvedSettings();
  const summary = summarizeCodexUsage(await loadCodexBatches(), await readCodexUsage(settings.codexBin || 'codex'));
  const names = new Map((await loadWorkspaces()).workspaces.map((w) => [w.id, w.id === PERSONAL_WORKSPACE.id ? 'Jithu / owner' : w.name]));
  const byAccount: Record<string, number> = {};
  for (const [id, n] of Object.entries(summary.byProject)) { const project = projects.get(id); const name = project ? names.get(projectWorkspaceId(project)) ?? projectWorkspaceId(project) : 'Other / scripts'; byAccount[name] = (byAccount[name] ?? 0) + n; }
  const withProject = Object.values(summary.byProject).reduce((a, b) => a + b, 0);
  if (summary.allTime.images > withProject) byAccount['Other / scripts'] = (byAccount['Other / scripts'] ?? 0) + summary.allTime.images - withProject;
  res.json({ ...summary, byProject: undefined, byAccount });
}));
app.get('/api/admin/console', route(async (_req, res) => {
  requireAdmin(res); await hydrateProjects(); const data = await loadWorkspaces();
  const reels = await Promise.all([...projects.values()].map(async (project) => {
    const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
    const status = await reelStatus(project);
    const cost = summarizeUsage(await readUsage(usageFile(project.workDir)));
    return { id: project.id, name: project.name, workspaceId: projectWorkspaceId(project), createdAt: project.createdAt, postedAt: project.postedAt,
      state: status?.state ?? 'idle', step: status?.step, error: job?.error, startedAt: job?.startedAt, finishedAt: job?.finishedAt, seconds: job?.finalSeconds,
      coverUrl: status?.coverUrl, previewUrl: status?.previewUrl, cost };
  }));
  const workspaces = await Promise.all(data.workspaces.map(async (workspace) => ({
    ...await workspaceView(workspace), members: await consoleMembers(data.members, workspace.id),
    costThisMonth: await workspaceCostThisMonth(workspace.id),
  })));
  const packs = Object.values(NICHE_PACKS).map((pack) => ({ id: pack.id, ...packPreview(pack), artDirection: pack.artDirection, hashtags: pack.hashtagHints }));
  res.json({ now: Date.now(), packs, workspaces, reels: reels.sort((a, b) => (b.finishedAt ?? b.startedAt ?? 0) - (a.finishedAt ?? a.startedAt ?? 0)), allowedProfiles: allowedProfiles() });
}));
app.post('/api/admin/workspaces/:id/extra-reels', route(async (req, res) => {
  requireAdmin(res); const data = await loadWorkspaces(); const workspace = addExtraReels(data, routeParam(req.params.id), req.body?.reels ?? 5); await saveWorkspaces(data);
  void notify(workspace.id, { title: 'More reels added', body: `You can make ${req.body?.reels ?? 5} more reels this month.`, url: '/#home', tag: `credits-${workspace.id}` });
  res.json(await workspaceView(workspace));
}));
// A gentle phone reminder with this week's first idea (only to that account's logins).
app.post('/api/admin/workspaces/:id/nudge', route(async (req, res) => {
  requireAdmin(res); const workspace = await workspaceFor(routeParam(req.params.id));
  if (workspace.id !== routeParam(req.params.id)) return void res.status(404).json({ error: 'Account not found.' });
  const idea = weeklyIdeas(nichePack(workspace.niche).id, workspace.id)[0];
  const sent = await notify(workspace.id, { title: 'Time for this week\'s reel', body: idea ? `Idea: ${idea.title} · 3 talking points ready` : 'Record a short tip for your patients.', url: idea ? `/#record-${encodeURIComponent(idea.id)}` : '/#home', tag: `nudge-${workspace.id}` });
  res.json({ sent });
}));
// Check the API keys without spending anything: both providers list models for free.
/* Modal accounts that share the AI-face renders (owner, 2026-12-11). Tokens never leave the server: the list shows ak-…1234. */
app.get('/api/admin/modal-accounts', route(async (_req, res) => { requireAdmin(res); res.json(await modalAccounts.view()); }));
/** This month on each Modal account's bill (Modal's own numbers; cached 10 minutes, ?refresh=1 to read again). */
app.get('/api/admin/modal-accounts/spend', route(async (req, res) => { requireAdmin(res); res.json({ spend: await modalAccounts.spend(req.query.refresh === '1') }); }));
app.post('/api/admin/modal-accounts', route(async (req, res) => {
  requireAdmin(res);
  const body = req.body ?? {};
  const record = await modalAccounts.add({ name: String(body.name ?? ''), tokenId: String(body.tokenId ?? ''), tokenSecret: String(body.tokenSecret ?? '') });
  await modalAccounts.prepare(record.id); // the new workspace needs the models before it can render
  res.json(await modalAccounts.view());
}));
app.put('/api/admin/modal-accounts/:id', route(async (req, res) => {
  requireAdmin(res);
  await modalAccounts.update(String(req.params.id), { enabled: typeof req.body?.enabled === 'boolean' ? req.body.enabled : undefined, name: typeof req.body?.name === 'string' ? req.body.name : undefined });
  res.json(await modalAccounts.view());
}));
app.post('/api/admin/modal-accounts/:id/prepare', route(async (req, res) => { requireAdmin(res); await modalAccounts.prepare(String(req.params.id)); res.json(await modalAccounts.view()); }));
app.delete('/api/admin/modal-accounts/:id', route(async (req, res) => { requireAdmin(res); await modalAccounts.remove(String(req.params.id)); res.json(await modalAccounts.view()); }));
app.post('/api/admin/engines/test', route(async (_req, res) => {
  requireAdmin(res); const settings = await resolvedSettings();
  const check = async (configured: boolean, work: () => Promise<string>) => {
    if (!configured) return { ok: false, detail: 'No key saved' };
    try { return { ok: true, detail: await work() }; } catch (error) { return { ok: false, detail: (error instanceof Error ? error.message : String(error)).replace(/key=[^&\s]+/g, 'key=…').slice(0, 200) }; }
  };
  const [anthropic, gemini] = await Promise.all([
    check(Boolean(settings.anthropicApiKey), async () => {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      const model = await new Anthropic({ apiKey: settings.anthropicApiKey }).models.retrieve(settings.apiTextModel);
      return `${model.display_name ?? model.id} is available`;
    }),
    check(Boolean(settings.geminiApiKey), async () => {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.geminiImageModel)}`, { headers: { 'x-goog-api-key': settings.geminiApiKey! } });
      if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
      return `${settings.geminiImageModel} is available`;
    }),
  ]);
  res.json({ anthropic, gemini });
}));
/** A workspace's logins for the admin console, with the password an admin last set (member-passwords.ts) when there is one. */
async function consoleMembers(members: Array<{ username: string; createdAt: string; workspaceId: string; sealedPassword?: string }>, workspaceId: string) {
  return Promise.all(members.filter((m) => m.workspaceId === workspaceId).map(async (m) => ({ username: m.username, createdAt: m.createdAt, password: await openPassword(m.sealedPassword) })));
}
app.get('/api/admin/workspaces', route(async (_req, res) => {
  requireAdmin(res); await hydrateProjects(); const data = await loadWorkspaces();
  res.json({ allowedProfiles: allowedProfiles(), workspaces: await Promise.all(data.workspaces.map(async (workspace) => ({
    ...await workspaceView(workspace), members: await consoleMembers(data.members, workspace.id),
    costThisMonth: await workspaceCostThisMonth(workspace.id),
  }))) });
}));
app.post('/api/admin/workspaces', route(async (req, res) => {
  requireAdmin(res); const data = await loadWorkspaces(); const workspace = createWorkspace(data, req.body ?? {}); await saveWorkspaces(data); res.status(201).json(await workspaceView(workspace));
}));
app.put('/api/admin/workspaces/:workspaceId', route(async (req, res) => {
  requireAdmin(res); const data = await loadWorkspaces(); const workspace = updateWorkspace(data, routeParam(req.params.workspaceId), req.body ?? {}); await saveWorkspaces(data); res.json(await workspaceView(workspace));
}));
app.post('/api/admin/workspaces/:workspaceId/members', route(async (req, res) => {
  requireAdmin(res); const data = await loadWorkspaces();
  const member = await addMember(data, { username: req.body?.username, password: req.body?.password, workspaceId: routeParam(req.params.workspaceId) }, (await loadAuth())?.username);
  await saveWorkspaces(data); res.status(201).json({ username: member.username, workspaceId: member.workspaceId });
}));
app.delete('/api/admin/members/:username', route(async (req, res) => {
  requireAdmin(res); const data = await loadWorkspaces(); removeMember(data, routeParam(req.params.username)); await saveWorkspaces(data); res.json({ ok: true });
}));
// ---- Free guides (owner console → Free guides): PDF or idea → Claude researches in Gemini (Chrome) → FlossPost /free/ page + PDF.
const guideJobs = new Map<string, AbortController>();
let guidesChecked = false;
function guideEngine(settings: Awaited<ReturnType<typeof resolvedSettings>>): BrowserEngine {
  // Writing quality matters more than speed here: Claude CLI's default model; Codex only when Claude is missing.
  if (settings.claudeBin) return { provider: 'claude', effort: 'medium', claudeBin: settings.claudeBin, codexBin: settings.codexBin };
  return { ...(picturesEngine(settings) as BrowserEngine), provider: 'codex' };
}
async function guideView(guide: Guide) {
  const ready = await fs.stat(pageFile(guide.id)).then(() => true, () => false);
  return { ...guide, running: guideJobs.has(guide.id), previewUrl: ready ? `/api/admin/guides/${guide.id}/preview?v=${guide.updatedAt}` : undefined, pdfPreviewUrl: ready ? `/api/admin/guides/${guide.id}/pdf?v=${guide.updatedAt}` : undefined };
}
function startGuideJob(guide: Guide, feedback?: string) {
  if (guideJobs.size) throw Object.assign(new Error('Another guide is being made. Wait for it to finish.'), { status: 409 });
  const abort = new AbortController(); guideJobs.set(guide.id, abort);
  void (async () => {
    try {
      const settings = await resolvedSettings();
      guide.state = 'working'; guide.error = undefined; guide.stage = feedback ? 'Claude is making your changes' : guide.kind === 'idea' ? 'Researching in Gemini and writing' : 'Reading the PDF and writing'; await saveGuide(guide);
      const content = await runGuideSession({ guide, engine: guideEngine(settings), feedback, signal: abort.signal,
        onLine: (line) => { if (/gemini/i.test(line)) { guide.stage = 'Researching in Gemini'; void saveGuide(guide); } } });
      guide.stage = 'Building the page and PDF'; await saveGuide(guide);
      // A published guide keeps its address; changes go live with the next Publish.
      if (guide.publishedAt && guide.slug) content.slug = guide.slug; else guide.slug = content.slug;
      await buildGuide(guide, content, await detectChromeBin());
      Object.assign(guide, { state: 'ready', stage: undefined, title: content.title }); await saveGuide(guide);
    } catch (error) {
      Object.assign(guide, { state: 'failed', stage: undefined, error: (error instanceof Error ? error.message : String(error)).slice(0, 500) }); await saveGuide(guide);
    } finally { guideJobs.delete(guide.id); }
  })();
}
app.get('/api/admin/guides', route(async (_req, res) => {
  requireAdmin(res); if (!guidesChecked) { guidesChecked = true; await markInterruptedGuides(new Set(guideJobs.keys())); }
  res.json({ guides: await Promise.all((await listGuides()).map(guideView)) });
}));
// Body: the PDF itself (Content-Type application/pdf, ?name=&notes=), or JSON { idea, notes }.
app.post('/api/admin/guides', express.raw({ type: 'application/pdf', limit: '40mb' }), route(async (req, res) => {
  requireAdmin(res);
  const pdf = Buffer.isBuffer(req.body) ? req.body : undefined;
  const guide = await createGuide(pdf ? { pdf, pdfName: String(req.query.name ?? ''), notes: String(req.query.notes ?? '') } : { idea: req.body?.idea, notes: req.body?.notes });
  startGuideJob(guide); res.status(201).json(await guideView(guide));
}));
app.post('/api/admin/guides/:id/revise', route(async (req, res) => {
  requireAdmin(res); const guide = await loadGuide(routeParam(req.params.id)); const feedback = String(req.body?.feedback ?? '').trim().slice(0, 2000);
  const retry = guide.state === 'failed' && !(await fs.stat(contentFile(guide.id)).catch(() => null));
  if (!retry && !feedback) return void res.status(400).json({ error: 'Write what to change.' });
  startGuideJob(guide, retry ? undefined : feedback);
  if (!retry) { guide.revisions = [...(guide.revisions ?? []), feedback]; await saveGuide(guide); }
  res.json(await guideView(guide));
}));
app.post('/api/admin/guides/:id/stop', route(async (req, res) => {
  requireAdmin(res); const id = routeParam(req.params.id); guideJobs.get(id)?.abort(); res.json({ ok: true });
}));
app.post('/api/admin/guides/:id/publish', route(async (req, res) => {
  requireAdmin(res); const guide = await loadGuide(routeParam(req.params.id));
  if (guideJobs.size) return void res.status(409).json({ error: 'Wait for the guide that is being made or published.' });
  if (!(await fs.stat(pageFile(guide.id)).catch(() => null))) return void res.status(409).json({ error: 'The guide is not ready yet.' });
  const abort = new AbortController(); guideJobs.set(guide.id, abort);
  guide.state = 'publishing'; guide.error = undefined; guide.stage = 'Publishing'; await saveGuide(guide);
  void (async () => {
    try {
      const done = await publishGuide(guide, (stage) => { guide.stage = stage; void saveGuide(guide); });
      Object.assign(guide, { state: 'published', stage: undefined, ...done, publishedAt: Date.now() });
    } catch (error) { Object.assign(guide, { state: guide.publishedAt ? 'published' : 'ready', stage: undefined, error: (error instanceof Error ? error.message : String(error)).slice(0, 500) }); }
    finally { await saveGuide(guide); guideJobs.delete(guide.id); }
  })();
  res.json(await guideView(guide));
}));
app.delete('/api/admin/guides/:id', route(async (req, res) => {
  requireAdmin(res); const guide = await loadGuide(routeParam(req.params.id));
  if (guideJobs.has(guide.id)) return void res.status(409).json({ error: 'Stop it first.' });
  // Only the draft is removed; a published page stays on the site.
  await fs.rm(guideDir(guide.id), { recursive: true, force: true }); res.json({ ok: true });
}));
// The draft page as it will look, with FlossPost's styles loaded from the live site and the PDF from here.
app.get('/api/admin/guides/:id/preview', route(async (req, res) => {
  requireAdmin(res); const id = routeParam(req.params.id);
  const html = await fs.readFile(pageFile(id), 'utf8').catch(() => null); if (!html) return void res.status(404).json({ error: 'Not ready.' });
  res.setHeader('Cache-Control', 'no-store');
  res.type('html').send(html.replace(/(href|src)="\/(?!\/)(?!free\/[^"]*\.pdf)/g, `$1="${GUIDE_SITE_URL}/`).replace(/href="\/free\/[^"]*\.pdf"/g, `href="/api/admin/guides/${id}/pdf"`).replace(/<head>/, '<head><base target="_blank">'));
}));
app.get('/api/admin/guides/:id/pdf', route(async (req, res) => {
  requireAdmin(res); const file = pdfFile(routeParam(req.params.id));
  if (!(await fs.stat(file).catch(() => null))) return void res.status(404).json({ error: 'Not ready.' });
  res.setHeader('Cache-Control', 'no-store'); res.type('application/pdf').sendFile(file);
}));
// ---- Brand setup (owner console → customer → Brand setup): onboarding a new clinic's look, see server/brand-setup.ts.

const STICK_LOCAL_DIR = path.join(REPO_DIR, 'remotion', 'stick-reel', 'local');
const brandWorkspace = async (req: express.Request, res: express.Response) => {
  requireAdmin(res); const id = routeParam(req.params.id); const data = await loadWorkspaces();
  const workspace = data.workspaces.find((w) => w.id === id); if (!workspace) throw Object.assign(new Error('Customer not found.'), { status: 404 });
  return workspace;
};
async function brandReelsWithCaricature(workspaceId: string) {
  await hydrateProjects();
  const list = [];
  for (const project of projects.values()) {
    if (projectWorkspaceId(project) !== workspaceId) continue;
    const motion = await fs.readFile(path.join(project.workDir, 'auto', 'motion.json'), 'utf8').then((t) => JSON.parse(t), () => null);
    if (motion?.mascot) list.push({ id: project.id, name: project.name, createdAt: project.createdAt, seconds: Math.round((motion.mascot.end - motion.mascot.start) * 10) / 10 });
  }
  return list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}
app.get('/api/admin/brands/:id', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); await markInterruptedJob(workspace.id);
  res.json({ ...await brandStatus(workspace.id), niche: workspace.niche ?? 'dental', name: workspace.name, endingReels: await brandReelsWithCaricature(workspace.id), clips: CARICATURE_CLIPS.map(({ id, useWhen }) => ({ id, useWhen })) });
}));
app.get('/api/admin/brands/:id/file', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); const file = brandFile(workspace.id, String(req.query.path ?? ''));
  if (!(await fs.stat(file).catch(() => null))) return void res.status(404).json({ error: 'Not found.' });
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file, { dotfiles: 'allow' }); // the brands folder is under ~/.video-cleaner; brandFile() already refuses dot names inside it
}));
app.put('/api/admin/brands/:id/details', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); res.json(await saveDetails(workspace.id, req.body ?? {}));
}));
app.put('/api/admin/brands/:id/upload', express.raw({ type: () => true, limit: '80mb' }), route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); const q = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, String(v ?? '')]));
  const saved = await saveUpload(workspace.id, q.kind as BrandUploadKind, q.name ?? '', Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), q);
  res.json({ path: saved });
}));
app.delete('/api/admin/brands/:id/file', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); await removeFile(workspace.id, String(req.query.path ?? '')); res.json({ ok: true });
}));
// The logo's colours, and a full reel theme from one of them (nothing is saved until the owner saves the details).
app.post('/api/admin/brands/:id/colours', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const status = await brandStatus(workspace.id);
  const colours = status.logo ? await logoColours(settings.ffmpegBin, path.join(brandDir(workspace.id), status.logo.path)) : [];
  const base = /^#[0-9a-f]{6}$/i.test(String(req.body?.colour ?? '')) ? String(req.body.colour) : colours[0];
  if (!base) return void res.status(409).json({ error: status.logo ? 'No clear brand colour in the logo: pick one by hand.' : 'Upload the logo first.' });
  res.json({ colours, base, theme: themeFromColour(base) });
}));
// Background steps (ChatGPT in Chrome, Google Flow, the saved ending).
app.post('/api/admin/brands/:id/run/:step', route(async (req, res) => {
  const workspace = await brandWorkspace(req, res); const step = routeParam(req.params.step); const id = workspace.id;
  const settings = await resolvedSettings(); const ffmpegBin = settings.ffmpegBin; if (!ffmpegBin) throw new Error('FFmpeg was not found');
  const dir = brandDir(id); const status = await brandStatus(id); const clinic = await loadClinic(id);
  const engine = picturesEngine(settings) as BrowserEngine;
  const photos = status.photos.map((f) => path.join(dir, f.path)); const logo = status.logo ? path.join(dir, status.logo.path) : undefined;
  const fail = (message: string) => { throw Object.assign(new Error(message), { status: 409 }); };
  const keep = async (files: string[], work: () => Promise<void>) => {
    // Old pictures are set aside while ChatGPT works and put back for anything it did not make.
    for (const file of files) await fs.rename(file, `${file}.old`).catch(() => undefined);
    try { await work(); } finally { for (const file of files) { if (await fs.stat(file).catch(() => null)) await fs.rm(`${file}.old`, { force: true }); else await fs.rename(`${file}.old`, file).catch(() => undefined); } }
  };
  const pictures = async (requests: ChatGptImageRequest[], log: (line: string) => void) => {
    const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'brand-pictures'), workDir: dir, requests, onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
    if (!made.length) throw new Error(`Codex and ChatGPT made no pictures: ${made.lastMessage.slice(0, 300)}`);
    return `${made.length} of ${requests.length} pictures made${made.length < requests.length ? ` (${requests.filter((r) => !made.includes(r)).map((r) => r.id).join(', ')} missing: ${made.lastMessage.slice(0, 200)})` : ''}.`;
  };
  let job;
  if (step === 'portraits') {
    if (!photos.length) fail('Upload a few photos of the doctor first.');
    const wanted = Array.isArray(req.body?.slots) ? req.body.slots.map(Number).filter((n: number) => n >= 1 && n <= 5) : [1, 2, 3, 4, 5].filter((n) => !status.portraits.some((p) => p.path.startsWith(`portraits/portrait-${n}.`)));
    if (!wanted.length) fail('All 5 portraits are there. Remove one to make it again.');
    const poses = portraitPoses();
    const requests: ChatGptImageRequest[] = wanted.map((n: number) => ({ id: `portrait-${n}`, designed: true, aspect: '9:16' as const, outputPath: path.join(dir, 'portraits', `portrait-${n}.png`), references: photos.slice(0, 3), prompt: portraitPrompt(clinic, poses[n - 1]) }));
    job = startBrandJob(id, 'Portraits', (log) => pictures(requests, log));
  } else if (step === 'caricature-reference') {
    if (clinic.caricature !== 'mascot' && !photos.length) fail('Upload photos of the doctor first (or choose "Logo mascot only").');
    const output = path.join(caricatureDir(id), 'reference.png');
    const request: ChatGptImageRequest = { id: 'reference', designed: true, aspect: '9:16', outputPath: output, references: [...(clinic.caricature === 'mascot' ? [] : photos.slice(0, 2)), ...(logo ? [logo] : [])], prompt: caricatureReferencePrompt(clinic, photos.length > 0, Boolean(logo)) };
    job = startBrandJob(id, 'Caricature character', async (log) => { let done = ''; await keep([output], async () => { done = await pictures([request], log); }); return done; });
  } else if (step === 'caricature-keyframes') {
    const reference = status.caricature.reference; if (!reference) fail('Make and approve the character first.');
    const theme = status.theme; const colours = { dark: theme.dark ?? '#0B0D0C', deep: theme.deep ?? '#14181A', glow: theme.glow ?? '#6DEDF3' };
    const ids: string[] = Array.isArray(req.body?.clips) && req.body.clips.length ? req.body.clips : CARICATURE_CLIPS.map((c) => c.id);
    const requests: ChatGptImageRequest[] = CARICATURE_CLIPS.filter((c) => ids.includes(c.id)).map((clip) => ({ id: clip.id, designed: true, aspect: '9:16' as const,
      outputPath: path.join(caricatureDir(id), 'keyframes', `${clip.id}.png`), references: [path.join(dir, reference!.path)], prompt: caricatureKeyframePrompt(clip, clinic, colours, clinic.caricature === 'mascot') }));
    job = startBrandJob(id, 'End-screen pictures', async (log) => { let done = ''; await keep(requests.map((r) => r.outputPath), async () => { done = await pictures(requests, log); }); return done; });
  } else if (step === 'caricature-animate') {
    const ids: string[] = Array.isArray(req.body?.clips) && req.body.clips.length ? req.body.clips : CARICATURE_CLIPS.map((c) => c.id);
    const clips = CARICATURE_CLIPS.filter((c) => ids.includes(c.id) && status.caricature.keyframes.some((k) => k.path.endsWith(`/${c.id}.png`)));
    if (!clips.length) fail('Make the end-screen pictures first.');
    job = startBrandJob(id, 'Animating in Google Flow', async (log) => {
      const list: Array<{ id: string; motion: string; output: string; upload: string }> = [];
      for (const clip of clips) list.push({ id: clip.id, motion: clip.motion, output: path.join(dir, 'mascots', `${clip.id}.mp4`),
        upload: await flowUpload(ffmpegBin, path.join(caricatureDir(id), 'keyframes', `${clip.id}.png`), path.join(setupDir(id), 'flowup', `flow_${clip.id}.jpg`)) });
      await fs.mkdir(path.join(dir, 'mascots'), { recursive: true });
      let last = '';
      await keep(list.map((c) => c.output), async () => {
        last = await runBrowserSession({ engine: flowStep(settings, 'brand-animate').engine, workDir: dir, prompt: flowPrompt({ clips: list, account: clinic.flowAccount || await defaultFlowAccount(), downloads: path.join(os.homedir(), 'Downloads'), model: flowStep(settings, 'brand-animate').model, resolution: flowStep(settings, 'brand-animate').resolution }),
          logPath: path.join(setupDir(id), `flow-${new Date().toISOString().replace(/[:.]/g, '-')}.log`), timeoutMs: 45 * 60_000, onLine: log, label: 'Google Flow' });
        for (const clip of list) {
          const stat = await fs.stat(clip.output).catch(() => null);
          if (stat && stat.size < 100_000) await fs.rm(clip.output); // a broken download
          else if (stat) for (const old of await fs.readdir(path.join(dir, 'mascots'))) if (old.startsWith(`${clip.id}.noplate`)) await fs.rm(path.join(dir, 'mascots', old), { force: true });
        }
      });
      await writeMascotLibrary(id);
      const made = []; for (const clip of list) if (await fs.stat(clip.output).catch(() => null)) made.push(clip.id);
      if (!made.length) throw new Error(`Flow made no clips: ${last.slice(0, 300)}`);
      return `${made.length} of ${list.length} clips saved (${made.join(', ')}).`;
    });
  } else if (step === 'stick-faces') {
    // The account's own stick-reel head (user, 2026-11-30): 5 expressions from the doctor's photos, cut out of the
    // white background and copied to the face pack the renderer reads (remotion/stick-reel/local/<pack>/).
    if (!photos.length) fail('Upload photos of the doctor first (step 3).');
    const ids: string[] = Array.isArray(req.body?.faces) && req.body.faces.length ? req.body.faces : STICK_FACE_EXPRESSIONS.map(([name]) => name);
    const raw = path.join(setupDir(id), 'stick-faces-raw');
    const requests: ChatGptImageRequest[] = STICK_FACE_EXPRESSIONS.filter(([name]) => ids.includes(name)).map(([name, expression]) => ({ id: name, designed: true, aspect: '9:16' as const,
      outputPath: path.join(raw, `${name}.png`), references: photos.slice(0, 3), prompt: stickFacePrompt(clinic, expression) }));
    job = startBrandJob(id, 'Stick-reel faces', async (log) => {
      let done = ''; await keep(requests.map((r) => r.outputPath), async () => { done = await pictures(requests, log); });
      const pack = path.join(STICK_LOCAL_DIR, accountFacePack(id)); await fs.mkdir(pack, { recursive: true }); await fs.mkdir(path.join(dir, 'stick-faces'), { recursive: true });
      for (const request of requests) {
        if (!(await fs.stat(request.outputPath).catch(() => null))) continue;
        const cut = path.join(dir, 'stick-faces', `${request.id}.png`);
        await run('python3', ['-I', path.join(REPO_DIR, 'server', 'face_cutout.py'), request.outputPath, cut], undefined, 120_000);
        await fs.copyFile(cut, path.join(pack, `${request.id}.png`));
      }
      return `${done} Cut out and saved to the stick face pack.`;
    });
  } else if (step === 'cover-samples') {
    const hasFace = status.portraits.length > 0;
    const styles: CoverStyle[] = (Array.isArray(req.body?.styles) ? req.body.styles : hasFace ? ['side', 'split'] : ['post']).filter(isCoverStyle).filter((s: CoverStyle) => hasFace || !isFaceStyle(s));
    if (!styles.length) fail('Face covers need the portraits first.');
    if (!logo && !status.styleRefs.length) fail('Upload the logo or a few of their posts first.');
    job = startBrandJob(id, 'Cover samples', async (log) => {
      const requests: ChatGptImageRequest[] = [];
      for (const style of styles) {
        const request = await coverRequest({ workDir: path.join(setupDir(id), 'samples-work', style), workspaceId: id, text: sampleCoverText(workspace.niche ?? 'dental'), clinic: clinic.clinicName ?? workspace.name, style, face: isFaceStyle(style) ? await randomPortrait(id) : undefined });
        if (request) requests.push({ ...request, id: style });
      }
      const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'brand-pictures'), workDir: setupDir(id), requests, onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
      await fs.mkdir(path.join(setupDir(id), 'samples'), { recursive: true });
      for (const request of made) await fs.copyFile(request.outputPath, path.join(setupDir(id), 'samples', `${request.id}.png`));
      if (!made.length) throw new Error(`Codex and ChatGPT made no covers: ${made.lastMessage.slice(0, 300)}`);
      return `${made.length} sample cover${made.length === 1 ? '' : 's'} made.`;
    });
  } else if (step === 'outro') {
    const project = getProject(String(req.body?.projectId ?? '')); if (projectWorkspaceId(project) !== id) fail('That reel belongs to another customer.');
    const logoText = status.theme.logo as { above?: string; name?: string; below?: string } | undefined;
    if (!logoText?.name) fail('Fill in the clinic name lines in Details first.');
    const plate = { above: logoText!.above ?? '', name: logoText!.name!, below: logoText!.below ?? '', place: clinic.place?.toUpperCase(), phone: clinic.phone };
    job = startBrandJob(id, 'Saved ending', async () => {
      const made = await makeBrandOutro({ workspaceId: id, projectDir: project.workDir, plate, chromeBin: await detectChromeBin(), ffmpegBin, accent: plateAccent(String(status.theme.ribbon ?? '#2A8C8A')) });
      return `Saved ending made (${made.seconds.toFixed(1)} s). New reels of ${workspace.name} end with it.`;
    });
  } else fail('Unknown step.');
  res.status(202).json(job);
}));
// ---- Ideas for the account's field, phone notifications, "posted" marks.
app.get('/api/ideas', route(async (_req, res) => {
  const user = userOf(res); const workspace = await workspaceFor(user.role === 'member' ? user.workspaceId : PERSONAL_WORKSPACE.id);
  const niche = nicheValue(workspace.niche);
  // An account with reels to film from its own plan sees only those (owner, 2026-12-18: Dr Athira, Dr Abhisha, Dr Jyothish
  // and Dr Thasneem got one script a day from the studies, "remove all the other planned content"): no general ideas.
  const planned = (await loadReadyMentorScripts()).some((item) => (item.account ?? PERSONAL_WORKSPACE.id) === workspace.id && filmsIt(item.mentor));
  res.json({ niche, label: NICHES.find((n) => n.id === niche)!.label, week: planned ? [] : weeklyIdeas(niche, workspace.id), all: planned ? [] : IDEAS[niche] });
}));
app.get('/api/push/key', route(async (_req, res) => { res.json({ publicKey: (await vapidKeys()).publicKey }); }));
app.post('/api/push/subscribe', route(async (req, res) => {
  const user = userOf(res); await addSubscriber({ username: user.username, role: user.role, workspaceId: user.workspaceId, subscription: req.body?.subscription }); res.json({ ok: true });
}));
app.post('/api/push/unsubscribe', route(async (req, res) => { await removeSubscriber(String(req.body?.endpoint ?? '')); res.json({ ok: true }); }));
// "Keep" on the not-posted notice: this reel's videos are never deleted by the cleanup (body { keep: false } undoes it).
app.post('/api/projects/:id/keep-media', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); project.keepMedia = req.body?.keep === false ? undefined : true;
  await saveProject(project, false); res.json({ keepMedia: Boolean(project.keepMedia) });
}));
app.post('/api/projects/:id/posted', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); project.postedAt = req.body?.posted === false ? undefined : new Date().toISOString();
  await saveProject(project, false); res.json({ postedAt: project.postedAt ?? null });
}));
// ---- Instagram through PostPilot: each account posts to its own channel (Workspace.instagram).
async function postPilot() {
  const settings = await resolvedSettings();
  if (!settings.postpilotUrl || !settings.postpilotApiKey) throw Object.assign(new Error('Instagram posting is not set up yet. Add the PostPilot address and API key in Settings.'), { status: 409 });
  return new PostPilotClient({ url: settings.postpilotUrl, apiKey: settings.postpilotApiKey });
}
async function readAutoJob(project: Project) {
  return autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
}
/** Reels whose upload to PostPilot is running now (one at a time per reel). */
const instagramUploads = new Set<string>();
async function setInstagramPost(project: Project, post: InstagramPost) {
  const wasPublished = project.instagramPost?.status === 'published';
  project.instagramPost = post;
  if (post.status === 'published' && !project.postedAt) project.postedAt = new Date().toISOString();
  await saveProject(project, false);
  // a mentor reel the autopilot posted says so itself ("Posted as a trial reel" / "Your reel is on Instagram"): one push, not two
  if (post.status === 'published' && !wasPublished && !(await anyAutopilotRecordFor(project))) void notify(projectWorkspaceId(project), { title: 'Your reel is on Instagram', body: `${project.name} was posted to @${post.account}.`, url: `/#reel-${encodeURIComponent(project.id)}`, tag: `instagram-${project.id}` });
}
/** PostPilot has this post going out, out, or booked for the time we asked. */
const wentOut = (remote: PostPilotPost, post: InstagramPost) => ['publishing', 'published', 'partial'].includes(remote.status)
  || (remote.status === 'scheduled' && Boolean(post.scheduledFor) && Date.parse(remote.scheduledFor ?? '') === Date.parse(post.scheduledFor!));
/** Ask PostPilot how the post is doing (skipped when nothing can change). */
async function refreshInstagramPost(project: Project) {
  const current = project.instagramPost;
  if (current?.status === 'uploading' && !instagramUploads.has(project.id)) { // the app restarted while sending
    await setInstagramPost(project, { ...current, status: 'failed', error: 'Sending was interrupted. Try again.', again: true, updatedAt: new Date().toISOString() });
  }
  const interrupted = project.instagramPost;
  if (interrupted?.status === 'failed' && interrupted.again && interrupted.postId) { // the answer was lost: did it go out after all?
    const remote = await postPilot().then((client) => client.getPost(interrupted.postId!)).catch(() => undefined);
    if (remote && wentOut(remote, interrupted)) await setInstagramPost(project, postView(remote, interrupted));
    return project.instagramPost;
  }
  if (!current?.postId || !['scheduled', 'publishing'].includes(current.status)) return current;
  try { await setInstagramPost(project, postView(await (await postPilot()).getPost(current.postId), current)); }
  catch (error) { return { ...current, error: error instanceof Error ? error.message : String(error) }; }
  return project.instagramPost;
}
app.get('/api/projects/:id/instagram', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const workspace = await workspaceFor(projectWorkspaceId(project)); const settings = await resolvedSettings();
  res.json({ channel: workspace.instagram ?? null, configured: Boolean(settings.postpilotUrl && settings.postpilotApiKey), post: await refreshInstagramPost(project) ?? null, aiDefault: await aiLabelDefault(project, await readAutoJob(project)) });
}));
// ---- Connecting without opening PostPilot: pair PractiReel with PostPilot (one Allow click), and
// "Connect Instagram" for an account (PostPilot runs the Instagram login and sends the person back here).
const connectStates = new Map<string, { kind: 'pair' | 'instagram' | 'youtube'; expires: number; back: string; url?: string; redirectUri?: string; workspaceId?: string }>();
function newConnectState(entry: Omit<(typeof connectStates extends Map<string, infer V> ? V : never), 'expires'>) {
  for (const [key, value] of connectStates) if (value.expires < Date.now()) connectStates.delete(key);
  const state = randomBytes(24).toString('base64url'); connectStates.set(state, { ...entry, expires: Date.now() + 30 * 60_000 }); return state;
}
function takeConnectState(state: unknown, kind: 'pair' | 'instagram' | 'youtube') {
  const entry = connectStates.get(String(state ?? '')); connectStates.delete(String(state ?? ''));
  return entry && entry.kind === kind && entry.expires > Date.now() ? entry : undefined;
}
/** The browser's own origin (behind the Cloudflare tunnel the server cannot see it reliably). */
function browserOrigin(value: unknown) {
  const origin = String(value ?? ''); let url: URL;
  try { url = new URL(origin); } catch { throw Object.assign(new Error('Missing page address.'), { status: 400 }); }
  if (!['http:', 'https:'].includes(url.protocol)) throw Object.assign(new Error('Missing page address.'), { status: 400 });
  return url.origin;
}
/** A path on this app to return to ("/#engines", "/?phone=1#reel-x"), never another site. */
const backPath = (value: unknown) => { const text = String(value ?? '/'); return text.startsWith('/') && !text.startsWith('//') ? text : '/'; };
const withParam = (back: string, key: string, value: string) => { const url = new URL(back, 'http://app'); url.searchParams.set(key, value); return `${url.pathname}${url.search}${url.hash}`; };

app.post('/api/postpilot/pair', route(async (req, res) => {
  requireAdmin(res);
  const url = postPilotOrigin(req.body?.url || (await resolvedSettings()).postpilotUrl);
  if (!url) return void res.status(400).json({ error: 'Enter the PostPilot address.' });
  const redirectUri = `${browserOrigin(req.body?.origin)}/api/postpilot/paired`;
  const state = newConnectState({ kind: 'pair', url, redirectUri, back: backPath(req.body?.back) });
  res.json({ url: `${url}/api/connect/app?${new URLSearchParams({ name: 'PractiReel', redirect_uri: redirectUri, state })}` });
}));
app.get('/api/postpilot/paired', route(async (req, res) => {
  const entry = takeConnectState(req.query.state, 'pair');
  if (!entry) return void res.redirect(302, withParam('/', 'postpilot_error', 'The connection expired. Try again.'));
  if (req.query.error || !req.query.code) return void res.redirect(302, withParam(entry.back, 'postpilot_error', 'PostPilot was not connected.'));
  try {
    const response = await fetch(`${entry.url}/api/connect/app/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: String(req.query.code), redirect_uri: entry.redirectUri }), signal: AbortSignal.timeout(30_000) });
    const body = await response.json().catch(() => ({})) as { token?: string; error?: string };
    if (!response.ok || !body.token) throw new Error(body.error || `PostPilot answered ${response.status}`);
    localSettings.postpilotUrl = entry.url; localSettings.postpilotApiKey = body.token; await saveSettings();
    res.redirect(302, withParam(entry.back, 'postpilot', 'connected'));
  } catch (error) { res.redirect(302, withParam(entry.back, 'postpilot_error', error instanceof Error ? error.message : String(error))); }
}));
// Body: { workspaceId } (owner) or { projectId } (the reel's account), plus { origin, back }. Customers connect their own account.
app.post('/api/instagram/connect', route(async (req, res) => {
  const user = userOf(res); let workspaceId: string;
  if (user.role === 'member') workspaceId = user.workspaceId!;
  else if (typeof req.body?.projectId === 'string') workspaceId = projectWorkspaceId(getProject(req.body.projectId));
  else workspaceId = String(req.body?.workspaceId || PERSONAL_WORKSPACE.id);
  const data = await loadWorkspaces(); if (!data.workspaces.some((w) => w.id === workspaceId)) return void res.status(404).json({ error: 'Account not found.' });
  const state = newConnectState({ kind: 'instagram', workspaceId, back: backPath(req.body?.back) });
  const link = await (await postPilot()).connectInstagramLink(`${browserOrigin(req.body?.origin)}/api/instagram/connected?${new URLSearchParams({ s: state })}`);
  res.json({ url: link });
}));
app.get('/api/instagram/connected', route(async (req, res) => {
  const entry = takeConnectState(req.query.s, 'instagram');
  if (!entry) return void res.redirect(302, withParam('/', 'instagram_error', 'The Instagram connection expired. Try again.'));
  const handle = normalizeInstagramHandle(req.query.handle);
  if (req.query.instagram !== 'connected' || !handle) return void res.redirect(302, withParam(entry.back, 'instagram_error', String(req.query.message || 'Instagram was not connected.').slice(0, 300)));
  const data = await loadWorkspaces(); const workspace = updateWorkspace(data, entry.workspaceId!, { instagram: handle }); await saveWorkspaces(data);
  res.redirect(302, withParam(entry.back, 'instagram', `@${workspace.instagram}`));
}));
/** A refusal of sendToInstagram that the person can fix (shown as a 409). */
const refuse = (message: string) => Object.assign(new Error(message), { status: 409 });
/**
 * Sends a finished reel to Instagram through PostPilot: `now` posts right away, else at `scheduledFor`; `trial` posts
 * it as a trial reel. Returns once the upload has started (it carries on in the background; GET .../instagram polls).
 * Used by POST /api/projects/:id/instagram and by the mentor autopilot.
 */
/** Whether the reel gets Instagram's AI label unless someone changes it on the post screen. */
async function aiLabelDefault(project: Project, job?: AutoJob | null) {
  const stick = await fs.access(path.join(project.workDir, 'stick-draft.json')).then(() => true, () => false);
  return Boolean(job?.options.miniature) || reelMadeWithAi(job?.options, stick);
}
async function inspectDirected(project:Project,job:AutoJob) {
  if(!job.outputPath || !job.directorBrief) return;
  try {
    const settings=await resolvedSettings();
    job.audit=await inspectExport(job.outputPath,path.join(project.workDir,'auto'),job.directorBrief,
      job.trace??{beats:[],captions:false,corrections:[]},job.package?.caption,settings.ffprobeBin,settings.ffmpegBin);
    job.inspectionError=undefined;
  } catch {
    job.audit=undefined; job.inspectionError='Could not verify the export. Check audio, video and render again.';
  }
}
async function currentExport(project:Project,job:AutoJob) {
  if(!job.outputPath || job.state!=='completed' || !job.finishedAt || !job.audit || clipRuns.has(project.id) || job.speeding) return null;
  if(await fingerprint(job.outputPath)!==job.audit.hash) return null;
  return renderKey(project.id,job.finishedAt,job.audit);
}
async function sendToInstagram(project: Project, options: { now: boolean; scheduledFor?: string; trial?: InstagramTrial; ai?: boolean; admin: boolean }) {
  const workspace = await workspaceFor(projectWorkspaceId(project));
  if (!workspace.instagram) throw refuse(options.admin ? `Set the Instagram handle for ${workspace.name} in Accounts first.` : 'Your Instagram account is not linked yet. Ask us to link it.');
  const client = (await postPilot()).patient({ log: (line) => console.warn(`[instagram] ${project.id} (${workspace.instagram}): ${line}`) });
  const { now, trial } = options; const scheduledFor = now ? undefined : options.scheduledFor;
  if (instagramUploads.has(project.id)) throw refuse('The reel is still being sent. Wait a moment.');
  const previous = await refreshInstagramPost(project);
  if (previous && ['publishing', 'published', 'partial'].includes(previous.status)) throw refuse(previous.status === 'published' ? 'This reel is already on Instagram.' : 'This reel is being posted now.');
  const job = await readAutoJob(project);
  if (job?.state !== 'completed' || !job.outputPath) throw refuse('The reel is not finished yet.');
  if (clipRuns.has(project.id)) throw refuse('Your edit is still being saved. Post it in a minute or two.');
  if (!await finishedReelHere(project, job.outputPath)) throw refuse('The finished video file is missing. Make the reel again.');
  const directed=await autopilotRecordFor(project.id);
  if(directed?.brief?.director || job.directorBrief?.director) {
    if(!directed?.approvedExport || directed.account!==projectWorkspaceId(project) || await currentExport(project,job)!==directed.approvedExport) throw refuse('Approve this exact export in Customers first.');
  }
  const ai = options.ai ?? previous?.ai ?? await aiLabelDefault(project, job);
  const account = workspace.instagram; const reuse = previous?.postId && previous.account === account && (['draft', 'scheduled', 'cancelled'].includes(previous.status) || (previous.status === 'failed' && previous.again)) ? previous : undefined;
  const post: InstagramPost = { ...(reuse ?? {}), account, status: 'uploading', scheduledFor, trial, ai, error: undefined, again: undefined, url: undefined, updatedAt: new Date().toISOString() };
  instagramUploads.add(project.id); await setInstagramPost(project, post);
  // The upload can take minutes, so it runs after the reply; the phone polls GET .../instagram.
  void (async () => {
    try {
      // The video and cover are sent once and reused when the post is moved or tried again.
      const videoMediaId = post.videoMediaId ?? await client.uploadFile(job.outputPath!);
      // The pose thumbnail when the reel has one (Ananthu, Jithu, Pooja), else the package's cover.
      const cover = await reelCoverFile(project);
      const coverMediaId = post.coverMediaId ?? (cover ? await client.uploadFile(cover).catch(() => undefined) : undefined);
      Object.assign(post, { videoMediaId, coverMediaId }); await setInstagramPost(project, { ...post });
      const tags = hashtagLine(await accountHashtags(projectWorkspaceId(project), job.package?.hashtags));
      const input: PostInput = { title: reelTitle(project.name), caption: fitCaption(job.package?.caption ?? '', tags), hashtags: tags, mediaId: videoMediaId, thumbnailMediaId: coverMediaId ?? null, platforms: ['instagram'], instagramAccount: account, action: now ? 'draft' : 'schedule', scheduledFor, instagramTrial: trial ?? null, aiGenerated: ai };
      // Always a draft first, then scheduled or published once: a lost answer can never make two posts. A trial reel or
      // an AI-labelled reel is only scheduled or published once PostPilot has kept the choice.
      const first: PostInput = { ...input, action: 'draft', scheduledFor: undefined };
      let remote = post.postId ? await client.updatePost(post.postId, first) : await client.createPost(first);
      post.postId = remote.id; await setInstagramPost(project, { ...post }); // kept, so an interrupted sending can be checked
      confirmTrial(remote, trial); confirmAiLabel(remote, ai);
      if (!now) { remote = await client.updatePost(remote.id, input); confirmTrial(remote, trial); confirmAiLabel(remote, ai); }
      if (now) remote = await client.publish(remote.id);
      instagramUploads.delete(project.id); await setInstagramPost(project, postView(remote, post));
    } catch (error) {
      const remote = post.postId ? await client.getPost(post.postId).catch(() => undefined) : undefined;
      instagramUploads.delete(project.id);
      if (remote && wentOut(remote, post)) return void await setInstagramPost(project, postView(remote, post)).catch(() => undefined);
      await setInstagramPost(project, { ...post, status: 'failed', error: error instanceof Error ? error.message : String(error), again: canSendAgain(error) || undefined, updatedAt: new Date().toISOString() }).catch(() => undefined);
    }
  })();
  return { channel: account, post };
}
// Body: { when: ISO time } to schedule, or { now: true } to post right away. Again on a scheduled post: move it.
// Body { trial: 'manual' | 'performance' } posts it as a trial reel (non-followers first); anything else is a normal post.
app.post('/api/projects/:id/instagram', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const now = req.body?.now === true;
  const ai = typeof req.body?.ai === 'boolean' ? req.body.ai as boolean : undefined; // unset: the reel's own choice (AI made → labelled)
  res.status(202).json(await sendToInstagram(project, { now, scheduledFor: now ? undefined : scheduleTimeValue(req.body?.when), trial: instagramTrialValue(req.body?.trial), ai, admin: isAdmin(res) }));
}));
app.post('/api/projects/:id/instagram/cancel', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const current = await refreshInstagramPost(project);
  if (!current?.postId || current.status !== 'scheduled') return void res.status(409).json({ error: 'There is no scheduled post to cancel.' });
  const client = await postPilot(); const job = await readAutoJob(project);
  const tags = hashtagLine(await accountHashtags(projectWorkspaceId(project), job?.package?.hashtags));
  await client.updatePost(current.postId, { title: reelTitle(project.name), caption: fitCaption(job?.package?.caption ?? '', tags), hashtags: tags, mediaId: current.videoMediaId!, thumbnailMediaId: current.coverMediaId ?? null, platforms: ['instagram'], instagramAccount: current.account, action: 'draft', instagramTrial: current.trial ?? null });
  await setInstagramPost(project, { ...current, status: 'cancelled', scheduledFor: undefined, updatedAt: new Date().toISOString() });
  res.json({ post: project.instagramPost });
}));
// ---- YouTube Shorts through PostPilot: each account posts to its own channel (Workspace.youtube). Its own PostPilot
// post (not the Instagram one), so a trial reel, the YouTube daily limit or a failure on one never holds up the other.
const youtubeUploads = new Set<string>();
async function setYouTubePost(project: Project, post: YouTubePost) {
  const wasPublished = project.youtubePost?.status === 'published';
  project.youtubePost = post;
  await saveProject(project, false);
  if (post.status === 'published' && post.ownVideo && post.videoMediaId) { // YouTube has it: its stored copy goes, the normal reel stays
    void postPilot().then((client) => client.freeMedia(post.videoMediaId!)).then(() => setYouTubePost(project, { ...project.youtubePost!, ownVideo: undefined })).catch((error) => console.warn(`[youtube] ${project.id}: its stored copy is kept (${error instanceof Error ? error.message : error})`));
  }
  if (post.status === 'published' && !wasPublished) void notify(projectWorkspaceId(project), { title: 'Your Short is on YouTube', body: `${project.name} was posted to ${post.channelTitle}.`, url: `/#reel-${encodeURIComponent(project.id)}`, tag: `youtube-${project.id}` });
}
async function refreshYouTubePost(project: Project) {
  const current = project.youtubePost;
  if (current?.status === 'uploading' && !youtubeUploads.has(project.id)) {
    await setYouTubePost(project, { ...current, status: 'failed', error: 'Sending was interrupted. Try again.', updatedAt: new Date().toISOString() });
    return project.youtubePost;
  }
  if (!current?.postId || !['scheduled', 'publishing'].includes(current.status)) return current;
  try { await setYouTubePost(project, youtubePostView(await (await postPilot()).getPost(current.postId), current)); }
  catch (error) { return { ...current, error: error instanceof Error ? error.message : String(error) }; }
  return project.youtubePost;
}
/** Today's YouTube uploads left (the Google project's daily quota, shared by every channel); asked at most once a minute. */
let quotaCache: { at: number; quota: YouTubeQuota | null } = { at: 0, quota: null };
async function youtubeQuotaNow(fresh = false) {
  if (!fresh && Date.now() - quotaCache.at < 60_000) return quotaCache.quota;
  const quota = await (await postPilot()).youtubeQuota().catch(() => null);
  quotaCache = { at: Date.now(), quota }; return quota;
}
app.get('/api/projects/:id/youtube', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const workspace = await workspaceFor(projectWorkspaceId(project)); const settings = await resolvedSettings();
  const configured = Boolean(settings.postpilotUrl && settings.postpilotApiKey);
  res.json({ channel: workspace.youtube ?? null, configured, post: configured ? await refreshYouTubePost(project) ?? null : project.youtubePost ?? null, quota: configured && workspace.youtube ? await youtubeQuotaNow() : null, defaultTitle: youtubeTitle('', project.name) });
}));
// Body: { workspaceId } (owner) or { projectId }, plus { origin, back }. Customers connect their own channel.
app.post('/api/youtube/connect', route(async (req, res) => {
  const user = userOf(res); let workspaceId: string;
  if (user.role === 'member') workspaceId = user.workspaceId!;
  else if (typeof req.body?.projectId === 'string') workspaceId = projectWorkspaceId(getProject(req.body.projectId));
  else workspaceId = String(req.body?.workspaceId || user.workspaceId || PERSONAL_WORKSPACE.id);
  const data = await loadWorkspaces(); if (!data.workspaces.some((w) => w.id === workspaceId)) return void res.status(404).json({ error: 'Account not found.' });
  const state = newConnectState({ kind: 'youtube', workspaceId, back: backPath(req.body?.back) });
  res.json({ url: await (await postPilot()).connectYouTubeLink(`${browserOrigin(req.body?.origin)}/api/youtube/connected?${new URLSearchParams({ s: state })}`) });
}));
app.get('/api/youtube/connected', route(async (req, res) => {
  const entry = takeConnectState(req.query.s, 'youtube');
  if (!entry) return void res.redirect(302, withParam('/', 'youtube_error', 'The YouTube connection expired. Try again.'));
  const channelId = String(req.query.channel ?? '');
  if (req.query.youtube !== 'connected' || !/^[A-Za-z0-9_-]{10,40}$/.test(channelId)) return void res.redirect(302, withParam(entry.back, 'youtube_error', String(req.query.message || 'YouTube was not connected.').slice(0, 300)));
  const title = String(req.query.title || 'YouTube').slice(0, 100);
  const data = await loadWorkspaces(); updateWorkspace(data, entry.workspaceId!, { youtube: { channelId, title } }); await saveWorkspaces(data);
  res.redirect(302, withParam(entry.back, 'youtube', title));
}));
/** What a Short says under the video. An account with a YouTube kit: the comment ask becomes "link on my channel page". */
async function shortDescription(project: Project, job: AutoJob | null | undefined) {
  const account = projectWorkspaceId(project); const kit = await loadYouTubeKit(account); const caption = job?.package?.caption ?? '';
  return youtubeDescription(kit ? youtubeCaptionText(caption, kit) : caption, await accountHashtags(account, job?.package?.hashtags));
}
/** One YouTube version at a time: each is a full encode of the reel. */
let youtubeVersions: Promise<unknown> = Promise.resolve();
/** The YouTube version of a reel whose account has a kit, in its own folder (the caller deletes it); null = the reel goes as it is. */
function youtubeVersionOf(project: Project, video: string, outDir: string) {
  const work = youtubeVersions.then(async () => {
    const kit = await loadYouTubeKit(projectWorkspaceId(project)); if (!kit) return null;
    const settings = await resolvedSettings(); const chromeBin = await detectChromeBin();
    if (!settings.ffmpegBin || !settings.ffprobeBin || !chromeBin) throw new Error('FFmpeg or Chrome was not found');
    return makeYouTubeVersion({ video, autoDir: path.join(project.workDir, 'auto'), outDir, kit, ffmpegBin: settings.ffmpegBin, ffprobeBin: settings.ffprobeBin, chromeBin, fontDir: path.join(CAPTIONS_PUBLIC, 'fonts') });
  });
  youtubeVersions = work.catch(() => undefined); return work;
}
/** Sends a finished reel to the account's YouTube channel as a Short; returns once it has started (GET .../youtube polls). */
async function sendToYouTube(project: Project, options: { now: boolean; scheduledFor?: string; title?: unknown; privacy?: unknown; auto?: boolean }) {
  const workspace = await workspaceFor(projectWorkspaceId(project)); const channel = workspace.youtube; const { now } = options;
  if (!channel) throw refuse('Connect the YouTube channel first.');
  const client = (await postPilot()).patient({ log: (line) => console.warn(`[youtube] ${project.id}: ${line}`) }); const scheduledFor = now ? undefined : options.scheduledFor;
  if (youtubeUploads.has(project.id)) throw refuse('The Short is still being sent. Wait a moment.');
  const previous = await refreshYouTubePost(project);
  if (previous && ['publishing', 'published', 'partial'].includes(previous.status)) throw refuse(previous.status === 'published' ? 'This reel is already on YouTube.' : 'This Short is being posted now.');
  const job = await readAutoJob(project);
  if (job?.state !== 'completed' || !job.outputPath) throw refuse('The reel is not finished yet.');
  if (!await finishedReelHere(project, job.outputPath)) throw refuse('The finished video file is missing. Make the reel again.');
  const media = await probe(job.outputPath);
  const videoMetadata = { width: media.width ?? 0, height: media.height ?? 0, duration: Math.ceil(media.duration || 0) };
  if (!videoMetadata.width || videoMetadata.width > videoMetadata.height || videoMetadata.duration > 180) throw refuse('A YouTube Short must be vertical and at most 3 minutes long.');
  const reuse = previous?.postId && previous.channelId === channel.channelId && ['draft', 'scheduled', 'cancelled'].includes(previous.status) ? previous : undefined;
  const post: YouTubePost = { ...(reuse ?? {}), channelId: channel.channelId, channelTitle: channel.title, status: 'uploading', scheduledFor, title: youtubeTitle(options.title, project.name), privacy: youtubePrivacyValue(options.privacy), auto: options.auto || undefined, held: undefined, coverError: undefined, error: undefined, url: undefined, videoId: undefined, waitingForQuota: undefined, updatedAt: new Date().toISOString() };
  if (youtubeUploads.has(project.id)) throw refuse('The Short is still being sent. Wait a moment.'); // asked twice while the above ran
  youtubeUploads.add(project.id); await setYouTubePost(project, post);
  void (async () => {
    const scratch = path.join(project.workDir, 'youtube-version');
    try {
      const caption = await shortDescription(project, job);
      // The same cover as on Instagram (PostPilot sets it once YouTube has processed the Short).
      const cover = post.coverMediaId ? null : project.instagramPost?.coverMediaId ? null : await reelCoverFile(project);
      post.coverMediaId ??= project.instagramPost?.coverMediaId ?? (cover ? await client.uploadFile(cover).catch(() => undefined) : undefined);
      const input = (mediaId: string): YouTubePostInput => ({ title: post.title, caption, hashtags: '', mediaId, thumbnailMediaId: post.coverMediaId ?? null, platforms: ['youtube'], youtubeChannel: channel.channelId, youtubeFormat: 'short', videoMetadata, youtubePrivacy: post.privacy, action: now ? 'draft' : 'schedule', scheduledFor });
      // An account with a YouTube kit sends its own version, made now and deleted below. A version made and checked before
      // (youtube-version/ready.mp4) is used as it is. Otherwise the video already sent for Instagram is used again.
      let mediaId = post.videoMediaId;
      if (!mediaId) {
        const ready = path.join(scratch, 'ready.mp4'); const own = await fs.stat(ready).then(() => ready, () => null) ?? (await youtubeVersionOf(project, job.outputPath!, scratch))?.file;
        if (own) { mediaId = await client.uploadFile(own); post.ownVideo = true; } else mediaId = project.instagramPost?.videoMediaId ?? await client.uploadFile(job.outputPath!);
      }
      // A new Short is saved as a draft first (safe to repeat), then scheduled once.
      const save = async (id: string) => {
        if (post.postId) return client.updatePost(post.postId, input(id));
        const draft = await client.createPost({ ...input(id), action: 'draft', scheduledFor: undefined }); post.postId = draft.id;
        return now ? draft : client.updatePost(draft.id, input(id));
      };
      let remote = await save(mediaId).catch(async (error) => {
        if (!/media/i.test(error instanceof Error ? error.message : String(error)) || mediaId === post.videoMediaId || post.ownVideo) throw error;
        mediaId = await client.uploadFile(job.outputPath!); return save(mediaId);
      });
      Object.assign(post, { videoMediaId: mediaId, postId: remote.id });
      if (now) remote = await client.publish(remote.id);
      quotaCache.at = 0;
      await fs.rm(scratch, { recursive: true, force: true });
      youtubeUploads.delete(project.id); await setYouTubePost(project, youtubePostView(remote, post));
    } catch (error) {
      const held = error instanceof YouTubeVersionProblem; const message = error instanceof Error ? error.message : String(error);
      await fs.rm(path.join(scratch, 'youtube.mp4'), { force: true }).catch(() => undefined);
      youtubeUploads.delete(project.id);
      await setYouTubePost(project, { ...post, status: 'failed', held: held || undefined, error: held ? `The YouTube version needs a look: ${message}. It was not posted.` : message, updatedAt: new Date().toISOString() }).catch(() => undefined);
      if (options.auto || held) void notify(projectWorkspaceId(project), { title: 'Not on YouTube yet', body: `${project.name}: ${held ? `the YouTube version needs a look (${message})` : message}.`.slice(0, 180), url: `/#reel-${encodeURIComponent(project.id)}`, tag: `youtube-${project.id}` }, 'owner');
    }
  })();
  return { channel, post };
}
// Body: { when: ISO time } or { now: true }, plus { title, privacy: 'public' | 'unlisted' }. Again on a scheduled Short: move it.
app.post('/api/projects/:id/youtube', route(async (req, res) => {
  const now = req.body?.now === true;
  res.status(202).json(await sendToYouTube(getProject(routeParam(req.params.id)), { now, scheduledFor: now ? undefined : scheduleTimeValue(req.body?.when), title: req.body?.title, privacy: req.body?.privacy }));
}));
/**
 * Accounts with youtubeAuto (owner, 2027-01-02: Jithu): a reel that went out on Instagram goes to YouTube too, once.
 * Checked every few minutes; a Short that failed or was cancelled is left for a person, except one cut off by a restart
 * before PostPilot had it.
 */
let youtubeAutoRunning = false;
async function youtubeAutoTick() {
  if (youtubeAutoRunning) return; youtubeAutoRunning = true;
  try {
    const accounts = (await loadWorkspaces()).workspaces.filter((w) => w.youtubeAuto && w.youtube && w.instagram); if (!accounts.length) return;
    await hydrateProjects();
    for (const account of accounts) {
      if (!(await postingOn(account.id))) continue;
      for (const project of [...projects.values()].filter((p) => projectWorkspaceId(p) === account.id && p.instagramPost)) {
        const instagram = project.instagramPost!;
        if (instagram.status === 'scheduled' && Date.parse(instagram.scheduledFor ?? '') < Date.now() - 60_000 || instagram.status === 'publishing') await refreshInstagramPost(project);
        if (['scheduled', 'publishing', 'uploading'].includes(project.youtubePost?.status ?? '')) await refreshYouTubePost(project);
        if (!youtubeAutoDue(project, account.youtubeAuto!)) continue;
        try { await sendToYouTube(project, { now: true, auto: true }); console.log(`[youtube] ${project.id}: on Instagram, now going to YouTube`); }
        catch (error) { await setYouTubePost(project, { channelId: account.youtube!.channelId, channelTitle: account.youtube!.title, title: youtubeTitle('', project.name), privacy: 'public', auto: true, status: 'failed', error: error instanceof Error ? error.message : String(error), updatedAt: new Date().toISOString() }); }
      }
    }
  } catch (error) { console.error('[youtube] auto', error); } finally { youtubeAutoRunning = false; }
}
setTimeout(() => { void youtubeAutoTick(); setInterval(() => void youtubeAutoTick(), 3 * 60_000).unref(); }, 90_000).unref();
app.post('/api/projects/:id/youtube/cancel', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const current = await refreshYouTubePost(project);
  if (!current?.postId || current.status !== 'scheduled' || !current.videoMediaId) return void res.status(409).json({ error: 'There is no scheduled Short to cancel.' });
  const job = await readAutoJob(project); const client = await postPilot();
  const media = job?.outputPath ? await probe(job.outputPath).catch(() => null) : null;
  await client.updatePost(current.postId, { title: current.title, caption: await shortDescription(project, job), hashtags: '', mediaId: current.videoMediaId, thumbnailMediaId: current.coverMediaId ?? null, platforms: ['youtube'], youtubeChannel: current.channelId, youtubeFormat: 'short', videoMetadata: { width: media?.width ?? 1080, height: media?.height ?? 1920, duration: Math.ceil(media?.duration || 60) }, youtubePrivacy: current.privacy, action: 'draft' });
  await setYouTubePost(project, { ...current, status: 'cancelled', scheduledFor: undefined, waitingForQuota: undefined, updatedAt: new Date().toISOString() });
  res.json({ post: project.youtubePost });
}));

// ---- Posts tab: everything scheduled, posted or failed on Instagram and YouTube for one account, with the numbers.
// ?workspace= (owner only; a customer always gets their own account).
app.get('/api/social', route(async (req, res) => {
  await hydrateProjects(true); const user = userOf(res);
  const workspaceId = user.workspaceId || (user.role === 'admin' && typeof req.query.workspace === 'string' ? req.query.workspace : PERSONAL_WORKSPACE.id);
  const data = await loadWorkspaces();
  const workspace = data.workspaces.find((w) => w.id === workspaceId) ?? (workspaceId === PERSONAL_WORKSPACE.id ? { ...PERSONAL_WORKSPACE } : undefined);
  if (!workspace) return void res.status(404).json({ error: 'Account not found.' });
  const settings = await resolvedSettings(); const configured = Boolean(settings.postpilotUrl && settings.postpilotApiKey);
  const mine = [...projects.values()].filter((project) => projectWorkspaceId(project) === workspace.id && (project.instagramPost || project.youtubePost));
  let instagramStats: InstagramStats | null = null; let youtubeStats: YouTubeStats | null = null; let quota: YouTubeQuota | null = null; const errors: string[] = [];
  if (configured) {
    const client = await postPilot();
    // Bring moving posts up to date; fill in the Instagram id of older posted reels once, for their numbers.
    await Promise.all(mine.map(async (project) => { await refreshInstagramPost(project).catch(() => undefined); await refreshYouTubePost(project).catch(() => undefined); }));
    for (const project of mine.filter((p) => p.instagramPost?.status === 'published' && p.instagramPost.postId && !p.instagramPost.mediaId).slice(0, 8)) {
      const remote = await client.getPost(project.instagramPost!.postId!).catch(() => null);
      if (remote?.results?.instagram?.id) await setInstagramPost(project, { ...project.instagramPost!, mediaId: remote.results.instagram.id });
    }
    const videoIds = mine.map((p) => p.youtubePost?.videoId).filter((id): id is string => Boolean(id));
    [instagramStats, youtubeStats, quota] = await Promise.all([
      workspace.instagram ? client.instagramStats(`@${workspace.instagram}`).catch((error) => { errors.push(`Instagram numbers: ${error instanceof Error ? error.message : error}`); return null; }) : null,
      workspace.youtube ? client.youtubeStats(workspace.youtube.channelId, videoIds).catch((error) => { errors.push(`YouTube numbers: ${error instanceof Error ? error.message : error}`); return null; }) : null,
      workspace.youtube ? youtubeQuotaNow() : null,
    ]);
    if (youtubeStats?.error) errors.push(`YouTube numbers: ${youtubeStats.error}`);
    if (instagramStats?.state?.error && !/reconnect|permission/i.test(instagramStats.state.error)) errors.push(`Instagram numbers: ${instagramStats.state.error}`);
  }
  const covers = new Map(await Promise.all(mine.map(async (project) => [project.id, (await reelStatus(project).catch(() => null))?.coverUrl] as const)));
  res.json({
    workspace: { id: workspace.id, name: workspace.name }, configured, errors,
    ...socialDashboard({ workspace, projects: mine, covers, instagramStats, youtubeStats, quota }),
  });
}));
app.get('/api/projects/:id/usage', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const entries = await readUsage(usageFile(project.workDir));
  res.json({ summary: summarizeUsage(entries), entries });
}));


/** The running reels' stop switches (startAutoRun), by project id. */
const reelAborts = new Map<string, AbortController>();
/** Run (or resume) a reel in its account's context, and tell the phone how it ended. */
/**
 * A reel step that shows no progress for STALL_MINUTES (owner, 2026-12-17: Athira's IMG_1598 sat 2 hours after its
 * pictures with nothing in the log or on the phone, and was stopped and started again as a plain talking video): the
 * log and the reel screen say which step, since when and what it last said. Waiting for her check is not a stall.
 */
const STALL_MINUTES = 30; const STALL_WARNING = 'No progress on';
function watchForStall(project: Project, job: AutoJob) {
  const look = () => JSON.stringify([job.state, job.queuePosition, job.stages.filter((s) => s.state === 'running').map((s) => [s.id, s.detail])]);
  if (job.warnings?.some((w) => w.startsWith(STALL_WARNING))) job.warnings = job.warnings.filter((w) => !w.startsWith(STALL_WARNING)); // a new run
  let last = look(); let since = Date.now(); let told = false;
  const timer = setInterval(() => {
    const now = look();
    // Waiting its turn in the queue (overnight reels wait for a free slot) is not a stall: only a running step is watched.
    if (now !== last || job.state !== 'running' || !job.stages.some((s) => s.state === 'running')) {
      last = now; since = Date.now();
      if (told) { told = false; job.warnings = (job.warnings ?? []).filter((w) => !w.startsWith(STALL_WARNING)); void persistAutoJob(project, job); }
      return;
    }
    const minutes = Math.round((Date.now() - since) / 60_000); if (minutes < STALL_MINUTES) return;
    const step = job.stages.find((s) => s.state === 'running');
    const warning = `${STALL_WARNING} "${step!.label}" for ${minutes} min${step?.detail ? ` (last: ${step.detail.slice(0, 120)})` : ''}. It may be stuck; tell the owner before stopping it.`;
    job.warnings = [...(job.warnings ?? []).filter((w) => !w.startsWith(STALL_WARNING)), warning];
    if (!told || minutes % 30 === 0) console.warn(`[reel ${project.id}] ${warning}`);
    told = true; void persistAutoJob(project, job);
  }, 60_000);
  timer.unref();
  return timer;
}
function startAutoRun(project: Project, job: AutoJob, context: Awaited<ReturnType<typeof projectUsageContext>>) {
  autoJobs.set(project.id, job);
  // Stop really stops: the programs this run starts end when it is stopped (server/child-stop.ts).
  const abort = new AbortController(); reelAborts.get(project.id)?.abort(); reelAborts.set(project.id, abort);
  // The reel lane of the shared CPU queue, oldest reel first (server/governor.ts).
  // Made overnight: its Claude API calls go through the Batch API until job.options.batchUntil (half price).
  // A phone edit that fails or is stopped puts the reel from before it back (finished), so its posting time is kept.
  let restored = false;
  const putBack = async (why: string) => {
    if (!job.editing) return false;
    restored = await restoreReelEdit(project, job, why).then(() => true, (error) => { console.error(`[edit ${project.id}] could not put the reel back:`, error); return false; });
    return restored;
  };
  const watchdog = watchForStall(project, job);
  void runWithUsage({ ...context, ...(job.options.batchUntil ? { batchUntil: job.options.batchUntil } : {}) }, () => stoppable(abort.signal, () => workLane('reel', async () => { await bringBackReelMedia(project);
    const record=await autopilotRecordFor(project.id);
    if(record?.brief?.director && record.account===projectWorkspaceId(project)) job.directorBrief=record.brief;
    if(job.directorBrief) {job.audit=undefined;job.inspectionError=undefined;}
    return runAutoReel(project, job); }, { rank: job.startedAt || Date.now(), label: project.name })))
    .then(async () => {
      if (job.stopRequested && await putBack('Stopped')) return;
      if(!job.stopRequested && job.directorBrief) await inspectDirected(project,job);
      job.state = job.stopRequested ? 'stopped' : 'completed'; if (job.stopRequested) job.error = 'Stopped';
      if (job.state === 'completed' && job.editing) { job.editing = undefined; await trimReelEditBackup(project); }
    })
    .catch(async (error) => {
      const why = job.stopRequested ? 'Stopped' : error instanceof Error ? error.message : String(error);
      if (await putBack(why)) return;
      job.state = job.stopRequested ? 'stopped' : 'failed'; job.error = why;
    })
    .finally(async () => {
      clearInterval(watchdog);
      if (reelAborts.get(project.id) === abort) reelAborts.delete(project.id);
      reelLine.release(project.id);
      job.finishedAt = Date.now(); job.queuePosition = undefined; job.cost = await reelCost(project).catch(() => undefined); void persistAutoJob(project, job);
      const workspaceId = projectWorkspaceId(project); const url = `/#reel-${project.id}`;
      if (restored) void notify(workspaceId, { title: 'Your edit could not be made', body: `${project.name}: the reel is as it was before your edit${job.editFailed === 'Stopped' ? '' : ' and still goes out as planned'}.`, url, tag: `reel-${project.id}` });
      // A reel the autopilot made (overnight or at its slot) posts by itself: no "save it and post" push, and none at 1-4 am;
      // the 7 am summary says what is ready. A reel someone is making themselves still gets it.
      else if (job.state === 'completed' && !(await anyAutopilotRecordFor(project))) void notify(workspaceId, { title: 'Your reel is ready', body: `${project.name}: save it and post.`, url, tag: `reel-${project.id}` });
      // Its PDF on the catalogue (catalogue.srshti.co.in/<who>/<slug>) with the reel's cover: the link for the comment DM.
      // Automatic for the owner's and Jithu's reels; a clinic's goes on with its "Get a link" button.
      if (job.state === 'completed' && (await fs.stat(guidePdf(project.workDir)).catch(() => null)) && await guidePersonaFor(project)) {
        const log = (line: string) => console.log(`[guide ${project.id}] ${line}`);
        void publishGuideFor(project, log).catch((error) => log(`could not go on the catalogue: ${error instanceof Error ? error.message : String(error)}`));
      }
      // Stopped at the usage limit: the autopilot carries on with it after the reset (limitWait), nothing to do yet.
      else if (job.state === 'failed' && !(isUsageLimit(job.error ?? '') && await anyAutopilotRecordFor(project))) void notify(workspaceId, { title: 'Your reel stopped', body: `${project.name}: tap to see what happened. No reel was used.`, url, tag: `reel-${project.id}` }, true);
    });
}
const previewPathFor = (output: string) => output.replace(/-auto-reel\.mp4$/, '-preview.mp4');
/** Small 720p copy for watching on the phone; the full file stays for saving. */
async function addPhonePreview(project: Project, job: AutoJob, ffmpegBin: string) {
  if (!job.outputPath || !/-auto-reel\.mp4$/.test(job.outputPath)) return;
  const preview = previewPathFor(job.outputPath);
  if (!(await fs.stat(preview).catch(() => null))?.size) await makePreviewVideo(ffmpegBin, job.outputPath, `${preview}.part.mp4`).then(() => fs.rename(`${preview}.part.mp4`, preview));
  const url = downloadUrlFor(project, preview); if (url) job.previewUrl = `${url}?inline=1`;
}
/** Older finished reels: make their phone previews one at a time in the background. */
async function backfillPhonePreviews() {
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) return;
  for (const project of projects.values()) {
    const job = await loadAutoJob(project).catch(() => null);
    if (!job || job.state !== 'completed' || !job.outputPath || job.previewUrl?.includes('-preview.mp4')) continue;
    if (!(await fs.stat(job.outputPath).catch(() => null))) continue;
    try { await workLane('background', () => addPhonePreview(project, job, settings.ffmpegBin!)); await persistAutoJob(project, job); console.log(`Phone preview made for ${project.id}`); }
    catch (error) { console.error(`Preview for ${project.id} failed:`, error); }
  }
}
/** After a restart: carry on with reels that were mid-way (finished steps are not redone). */
async function resumeAutoJobs() {
  for (const project of projects.values()) {
    const saved = await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob & { hadReview?: boolean }).catch(() => null);
    if (!saved || (saved.state !== 'running' && saved.state !== 'review') || saved.stopRequested) continue;
    for (const item of saved.stages) if (item.state === 'running' || item.state === 'failed') { item.state = 'pending'; item.detail = undefined; }
    saved.state = 'running'; saved.resumed = true; saved.error = undefined;
    try { startAutoRun(project, saved, await projectUsageContext(project)); console.log(`Resumed reel ${project.id} (${project.name})`); }
    catch (error) { console.error(`Could not resume ${project.id}:`, error); }
  }
}

const RENDER_STAGES = new Set<AutoStageId>(['edit', 'captions', 'compose']);
/**
 * Before each reel step (server/governor.ts): wait while an app update is pending, and hold one of the reel line's
 * places (a few reels in progress at once, the others wait, oldest first). A reel waiting for your review gives its
 * place up until you answer.
 */
async function reelTurn(project: Project, job: AutoJob, item: AutoJob['stages'][number]) {
  if (item.id === 'review') { reelLine.release(project.id); return; }
  if (draining()) {
    item.detail = 'Waiting for an app update (a few minutes)…'; void persistAutoJob(project, job);
    await waitWhileDraining(() => Boolean(job.stopRequested)); item.detail = undefined;
  }
  if (reelLine.holds(project.id)) return;
  await reelLine.acquire(project.id, { label: project.name, rank: job.startedAt || Date.now(), stopped: () => Boolean(job.stopRequested), onWait: (ahead) => {
    job.queuePosition = ahead; item.detail = `In line: ${ahead} reel${ahead === 1 ? '' : 's'} ahead (${reelLine.capacity} are made at a time)…`; void persistAutoJob(project, job);
  } });
  job.queuePosition = undefined; item.detail = undefined;
}
/** Work in progress that an app restart would interrupt: reel steps (not reviews), queued or running heavy work, exports. */
function busyWork() {
  let steps = 0;
  for (const job of autoJobs.values()) if (job.state === 'running' && job.stages.some((item) => item.state === 'running' && item.id !== 'review')) steps += 1;
  const cpu = governor.snapshot(); const exports = [...exportJobs.values()].filter((job) => job.state === 'running').length;
  if (faceBatch.busy()) steps += 1; // the night's faces, rendered between two reel steps
  const posting = instagramUploads.size + youtubeUploads.size; // an update never cuts off a reel being sent
  return { steps, heavy: cpu.running.length + cpu.waiting.length, exports, renders: renderPool.busyCount(), posting, total: steps + cpu.running.length + cpu.waiting.length + exports + renderPool.busyCount() + posting };
}
/** Music bed + sound effects on a finished auto reel and its phone preview (sound only; the picture is copied). */
type AutoStageRunner = <T>(id: AutoStageId, work: (note: (detail: string) => void) => Promise<T>, restore?: () => Promise<T>) => Promise<T | undefined>;
const HYBRID_BASE_SCRIPT = path.join(path.dirname(AUTO_EDIT_SCRIPT), 'hybrid_base.py');

/** A camera reel's cleaned talk for the "face + pictures" edit: her cut recording, its voice and the words on it. */
type CameraTalk = { words: Word[]; duration: number; video: string; speech: string; ranges: Array<{ words: [number, number]; start: number; end: number }> };
/**
 * "Face + pictures" for camera reels (owner, 2026-12-10): the kept talk cut once with the normal cutter (no punch-in
 * zoom) into auto/camera-cut/: video.mp4 (her graded recording), speech-master.wav, and the words re-timed onto it.
 * Made again only when the kept talk changed. The face moments are cut from it and the cards' blurred face plays it.
 */
async function cameraTalk(project: Project, python: string, W: number, H: number, studioMic: boolean, note?: (line: string) => void): Promise<CameraTalk> {
  const dir = path.join(project.workDir, 'auto', 'camera-cut'); await fs.mkdir(dir, { recursive: true });
  const words = project.transcript!.words; const keepFile = path.join(dir, 'keep.json');
  const savedEnding = await loadBrandOutro(projectWorkspaceId(project));
  const keep = JSON.stringify({ keep: followAskLast(words, keepIndexRanges(words, project.edl!.keepRanges), savedEnding && !savedEnding.voiceless ? 'drop' : 'last') });
  const done = await Promise.all(['video.mp4', 'speech-master.wav', 'edit.json'].map((name) => fs.stat(path.join(dir, name)).then(() => true, () => false)));
  if (!done.every(Boolean) || await fs.readFile(keepFile, 'utf8').catch(() => '') !== keep) {
    note?.('Cutting your recording (cleaned talk, no zoom)…');
    const aligned = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((text) => JSON.parse(text).aligned === 'elevenlabs', () => false);
    await fs.writeFile(path.join(dir, 'words.json'), JSON.stringify({ words, aligned }));
    await fs.writeFile(path.join(dir, 'clips.json'), JSON.stringify(syncProjectTimeline(project).map((clip) => ({ path: clip.sourcePath, start: clip.timelineStart, end: clip.timelineEnd, audio: clip.audioPath ?? '', color: colorVideoFilter(clip.media, false) }))));
    await fs.writeFile(path.join(dir, 'keep.tmp.json'), keep);
    await runPython(python, AUTO_EDIT_SCRIPT, [path.join(dir, 'clips.json'), path.join(dir, 'words.json'), path.join(dir, 'keep.tmp.json'), dir, String(W), String(H), '-', '1.0', studioMic ? 'studio' : 'full']);
    await fs.rename(path.join(dir, 'keep.tmp.json'), keepFile);
  }
  const ranges = (JSON.parse(await fs.readFile(path.join(dir, 'edit.json'), 'utf8')) as { ranges: CameraTalk['ranges'] }).ranges;
  // The same re-timing as the cutter's edited-words.json, keeping each word's id (the director cites word ids).
  const timed: Word[] = []; let offset = 0;
  for (const range of ranges) {
    for (let i = range.words[0]; i <= range.words[1]; i++) { const w = words[i]; timed.push({ ...w, start: Math.round((offset + Math.max(0, w.start - range.start)) * 1000) / 1000, end: Math.round((offset + Math.min(range.end, w.end) - range.start) * 1000) / 1000 }); }
    offset += range.end - range.start;
  }
  return { words: timed, duration: offset, video: path.join(dir, 'video.mp4'), speech: path.join(dir, 'speech-master.wav'), ranges };
}

/** Her face moments, cut from the camera recording (silent; the voice comes from the whole talk). Returns how many. */
async function cutCameraFaces(video: string, talking: HybridSegment[], outDir: string, ffmpegBin: string) {
  await fs.mkdir(outDir, { recursive: true }); let made = 0;
  for (const seg of talking) {
    const file = path.join(outDir, `${seg.id}.mp4`);
    // A little longer than the beat (the stitcher trims; a short clip would hold its last frame).
    await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-ss', seg.start.toFixed(3), '-i', video, '-t', (seg.end - seg.start + 0.3).toFixed(3), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', file], undefined, 300_000)
      .then(() => { seg.file = file; made += 1; }, (error) => console.error(`[camera face] ${seg.id}:`, error));
  }
  return made;
}

/** The clip library of the reel's account, when the owner switched it on: the clips the director may use in this reel. */
async function clipLibraryFor(project: Project): Promise<Array<{ clipId: string; media: OwnMedia }>> {
  const id = projectWorkspaceId(project); if (id === PERSONAL_WORKSPACE.id) return [];
  const workspace = await workspaceFor(id).catch(() => undefined); if (!workspace?.clipLibrary) return [];
  const index = await loadIndex(clipDir(id));
  // This reel's own earlier uses (a redo) do not count against it.
  const others = { ...index, uses: index.uses.filter((use) => use.projectId !== project.id) };
  return pickCandidates(others, Date.now(), packsFor(workspace.niche)).map((clip) => ({ clipId: clip.id, media: asOwnMedia(clip) }));
}
/** Remembers which library clips the plan used (a clip is used at most once a week, never in two reels in a row). */
async function noteClipUses(project: Project, plan: HybridPlan, library: Array<{ clipId: string; media: OwnMedia }>) {
  const byOwn = new Map(library.map((item) => [item.media.id, item.clipId]));
  const used = plan.segments.filter((seg) => seg.kind === 'own' && byOwn.has(seg.ownId ?? '')).map((seg) => byOwn.get(seg.ownId!)!);
  const dir = clipDir(projectWorkspaceId(project)); const index = await loadIndex(dir);
  await saveIndex(dir, recordUses(index, project.id, used));
  console.log(`[clip-library] ${project.id}: ${used.length} of ${library.length} real clips used`);
}
const clipDir = (accountId: string) => path.join(brandDir(accountId), 'clip-library');

/**
 * Hybrid AI reel (owner, 2026-12-02): the director decides which visual shows when (AI face, B-roll, stick scenes),
 * then only the visuals it used are made: talking-head slices on Modal (all at once), B-roll pictures in ChatGPT,
 * stick scenes from one bare stick render. The edit step stitches them (buildHybridBase).
 */
const PICTURES_WARNING = 'Pictures missing.';
async function hybridStages(project: Project, job: AutoJob, stage: AutoStageRunner, dir: string, talk?: CameraTalk) {
  const settings = await resolvedSettings(); const pack = await projectPack(project); const switches = job.options.hybrid!;
  // Camera reels ("face + pictures"): the cleaned talk on her cut recording; voice reels: the narration as it is.
  const words = talk?.words ?? project.transcript!.words; const duration = talk?.duration ?? project.media.duration;
  let plan: HybridPlan | null = null;
  await stage('hybrid-plan', async (note) => {
    // Your photos and clips, read against the voice-over first (owner, 2026-12-12): Gemini says what each photo shows
    // and cuts long clips into short pieces, so the director can put them on the lines they show (server/own-media-prep.ts).
    const geminiModel = settings.geminiSttModel || 'gemini-3.8-flash';
    if (switches.own?.length) note('Gemini is reading the script and watching your photos and clips…');
    const own = switches.own?.length ? await prepareOwnMedia({ own: switches.own, words, ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: geminiModel, dir, onLine: note }) : undefined;
    // Her clip library (owner, 2026-12-14): real clips of the doctor the director may use in place of AI; with enough
    // of them the AI face moments drop to the call to action. No clips yet: the reel is made by AI as before.
    const library = await clipLibraryFor(project);
    if (library.length) note(`${library.length} of her real clips offered to the director`);
    const fewerFaces = library.length && switches.talking.on && !switches.talking.real ? faceCountWithClips(switches.talking.count, library.length) : switches.talking.count;
    const planned: HybridSwitches = { ...switches, ...(own || library.length ? { own: [...(own ?? switches.own ?? []), ...library.map((item) => item.media)] } : {}),
      ...(fewerFaces !== switches.talking.count ? { talking: { ...switches.talking, count: fewerFaces } } : {}) };
    // Pictures already made for this reel (its B-roll, earlier plans' pictures) are reused, not drawn again
    // (owner, 2026-12-12; server/picture-library.ts). The old plan's pictures go into the library first.
    // Each library picture is placed by the words it shows, found again in the transcript as it is now (word ids change
    // when the talk is transcribed again). "All-new pictures" (a redo for pictures she did not like): none are reused.
    const archived = await archivePlanPictures(project.workDir, dir, words);
    const fresh = Boolean(job.freshPictures);
    const pictures = switches.broll.on && !fresh ? anchorLibrary(await pictureLibrary(project.workDir), project.transcript!.words) : [];
    if (fresh) note('Making all-new pictures (none of the earlier ones are reused)');
    else if (archived || pictures.length) note(`${pictures.length} picture${pictures.length === 1 ? '' : 's'} already made for this reel fit its lines${archived ? ` (${archived} from the last plan)` : ''}`);
    note('The director is choosing face, pictures and stick scenes…');
    plan = await planHybridReel({ textConfig: settings, choice: stepText(settings, 'hybrid-plan'), workDir: dir, words, duration, switches: planned, artDirection: pack.artDirection, field: pack.label, onLine: note,
      notes: [briefNotes(job.directorBrief),directorNotesPrompt(await loadDirectorNotes(project.workDir))].filter(Boolean).join('\n') || undefined, ready: libraryForDirector(pictures, words, project.transcript!.words) || undefined });
    const reused = reuseLibraryPictures(plan.segments, words, pictures, project.transcript!.words);
    if (fresh) { job.freshPictures = undefined; void persistAutoJob(project, job); }
    await saveHybridPlan(dir, plan);
    if (library.length) await noteClipUses(project, plan, library).catch((error) => console.error(`[clip-library] ${project.id}:`, error));
    if (reused) console.log(`[reel ${project.id}] ${reused} pictures reused from the reel's library`);
    const longClips = (own ?? []).filter((m) => m.kind === 'video' && (m.seconds ?? 0) > LONG_CLIP);
    if (longClips.length) {
      // A clip Gemini could not cut: it picks the seconds of it that show what is said (owner, 2026-12-03).
      note('Gemini is watching your clips for the right moments…');
      await pickOwnClipStarts({ segments: plan.segments, own: longClips, words, ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: geminiModel, workDir: dir, onLine: note });
      await saveHybridPlan(dir, plan);
    }
    const count = (kind: string) => plan!.segments.filter((seg) => seg.kind === kind).length;
    note(`${plan.segments.length} beats · ${count('talking')} face · ${count('broll')} pictures${reused ? ` (${reused} reused)` : ''} · ${count('stick')} stick${switches.own?.length ? ` · ${count('own')} your own` : ''}`);
  }, async () => { plan = await loadHybridPlan(dir); });
  // 0. The pose thumbnail (owner, 2026-12-06: made automatically with the pictures): Ananthu's and Jithu's face+voice reels.
  // Before the faces: their face photo follows its pose.
  let thumbAsked = false;
  const askThumb = async () => {
    if (thumbAsked) return; thumbAsked = true;
    if (await ownThumbReel(project) && !await cameraCoverReel(project) && !(await loadStickThumb(project))?.url) void withTask('stick-thumb', () => writeStickThumb(project)).catch((error) => console.error(`[thumb] ${project.id}:`, error));
  };
  let faceLook: string | undefined;
  const renderFaces = async (talking: HybridSegment[], say: (line: string) => void, finishing?: Promise<unknown>[]) => renderTalkingSlices({ finishing, ffmpegBin: settings.ffmpegBin!, lookPath: (faceLook = faceLook ?? await reelFaceLook(project, switches.talking.look, settings, say)), narration: project.sourcePath, outDir: path.join(dir, 'hybrid-talking'),
    slices: talking.map((seg) => ({ id: seg.id, start: seg.start, end: seg.end, mood: seg.mood })), size: switches.talking.size, onLine: say, signal: reelAborts.get(project.id)?.signal });
  // Made overnight: its faces are rendered together with those of the night's other reels, on one GPU start (face-batch.ts).
  const make = job.stages.find((item) => item.id === 'hybrid-make');
  const facesBy = job.options.facesBy ?? (job.options.batchUntil ? job.options.batchUntil - FACE_LEAD_MS : 0);
  if (!talk && facesBy && make?.state === 'pending') {
    plan = plan ?? await loadHybridPlan(dir); const talking = plan?.remake?.length ? [] : plan?.segments.filter((seg) => seg.kind === 'talking') ?? [];
    if (talking.length && !job.stopRequested) {
      await askThumb(); reelLine.release(project.id); // its place goes to the next reel while it waits
      make.detail = "Waiting: tonight's faces are made together"; void persistAutoJob(project, job);
      faceLook = await reelFaceLook(project, switches.talking.look, settings, (line) => { make.detail = line; }).catch(() => undefined); // before its turn: the GPU never waits for a photo (failed: its own step tries again)
      const finishing: Promise<unknown>[] = []; // our own CPU work on the clips: the next reel's faces do not wait for it
      await faceBatch.join(project.id, project.name, facesBy, async () => { make.detail = 'Making the AI face'; await renderFaces(talking, (line) => { make.detail = line; }, finishing); }, reelAborts.get(project.id)?.signal);
      await Promise.allSettled(finishing);
      make.detail = undefined;
    }
  }
  await stage('hybrid-make', async (note) => {
    plan = plan ?? await loadHybridPlan(dir); if (!plan) throw new Error('No director plan.');
    const p = plan; const lines: string[] = []; const say = (line: string) => { lines.push(line); note(lines.slice(-3).join(' · ')); };
    await askThumb();
    // 1. The AI face, slice after slice on one warm Modal GPU (runs while the pictures are made).
    // "Change pictures": only the beats she changed are made (a face or picture that failed before is not tried again on its own).
    const only = p.remake?.length ? new Set(p.remake) : null; const mine = (seg: HybridSegment) => !only || only.has(seg.id);
    const talking = p.segments.filter((seg) => seg.kind === 'talking' && mine(seg));
    const faces = talking.length && talk ? cutCameraFaces(talk.video, talking, path.join(dir, 'hybrid-talking'), settings.ffmpegBin!).then((n) => say(`${n}/${talking.length} face moments from your video`))
      : talking.length ? renderFaces(talking, say) // those made in the night's batch are kept
      .then((made) => { for (const clip of made) { const seg = p.segments.find((item) => item.id === clip.id); if (seg) seg.file = clip.file; } say(`${made.filter((clip) => clip.file).length}/${talking.length} face clips`); }) : Promise.resolve();
    // 2. B-roll pictures: Codex image gen first (full/split one by one in high resolution, card/blur 4 to a sheet), ChatGPT only as backup.
    const pictures = (async () => { if (p.segments.some((seg) => (seg.kind === 'broll' || seg.mode === 'split') && seg.prompt)) {
      const makeOnce = async () => { const made = await makeHybridPictures({ segments: p.segments.filter(mine), dir, workDir: project.workDir, browser: imageRoute(settings, 'hybrid-pictures').engine, order: imageRoute(settings, 'hybrid-pictures').order, codexModel: imageRoute(settings, 'hybrid-pictures').codexModel, codexEffort: imageRoute(settings, 'hybrid-pictures').codexEffort, step: 'hybrid-pictures',
        config: { codexBin: settings.codexBin, codexModel: settings.codexModel, claudeBin: settings.claudeBin, ffmpegBin: settings.ffmpegBin },
        ffmpeg: settings.ffmpegBin!, ffprobe: settings.ffprobeBin!, say, note: (line) => note(line.slice(0, 160)) })
        .catch((error) => { say(`pictures failed: ${error instanceof Error ? error.message.slice(0, 160) : error}`); return new Map<string, string>(); });
      for (const seg of p.segments) { const file = made.get(seg.id); if (file) { if (seg.kind === 'talking') seg.picture = file; else seg.file = file; } } };
      await makeOnce();
      // Pictures that did not come (owner, 2026-12-21: OpenAI refused image making for a few minutes, Codex and ChatGPT
      // both, and Dr Athira's reel was made with 19 of 21 moments on the plain background): tried again after 5 and
      // 10 minutes, only the missing ones. Still missing: the reel is marked and the autopilot does not post it.
      for (const wait of PICTURE_RETRY_WAITS) {
        const left = missingPictures(p.segments).length; if (!left || job.stopRequested) break;
        say(`${left} picture${left === 1 ? '' : 's'} did not come; trying again in ${Math.round(wait / 60_000)} min`);
        const until = Date.now() + wait; while (Date.now() < until && !job.stopRequested) await new Promise((resolve) => setTimeout(resolve, 2000));
        if (!job.stopRequested) await makeOnce();
      }
    } })();
    // 3. Stick scenes, at the same time as the pictures: plan them, make only the set (no photo sheet), draw only the stick seconds.
    const stick = p.segments.filter((seg) => seg.kind === 'stick');
    const sticks = (async () => { if (stick.length) {
      const output = path.join(dir, 'hybrid-stick.mp4');
      // Reuse the drawn stick video only if it was drawn for these exact stick moments: a re-plan moves them, and the
      // old drawing then has no picture for the new ones (ERPNext part 2, 2026-12-06: 3 empty beats, picture froze at 1:14).
      const ranges = stickRenderRanges(p.segments);
      const drawnFor = await fs.readFile(path.join(dir, 'hybrid-stick.json'), 'utf8').then((text) => JSON.stringify((JSON.parse(text) as { ranges?: StickRange[] }).ranges ?? null), () => 'null');
      if (drawnFor !== JSON.stringify(ranges) || !(await fs.stat(output).then((stat) => stat.size > 50_000, () => false))) {
        say('Planning the stick scenes…');
        const account = await projectStudioAccount(project); const studio = await loadStudioSettings(account);
        const existing = await loadStickDraft(project);
        const brief = [p.stickBrief, `Make the strongest stick scenes for these moments: ${stick.map((seg) => `${seg.start.toFixed(1)}-${seg.end.toFixed(1)} s`).join(', ')}.`,
          p.segments[0]?.kind === 'stick' ? `The first moment (0-${p.segments[0].end.toFixed(1)} s) is the reel's hook: make it the most eye-catching scene, big reaction and a punch word.` : ''].filter(Boolean).join(' ');
        // A redo keeps the stick scenes already planned for this narration (only the drawing is done again).
        let draft = existing?.scenes?.length && existing.style === 'cinematic' ? existing
          : await withTask('stick-scenes', () => planStickReelWithAi({ textConfig: settings, choice: stepText(settings, 'stick-scenes'), workDir: project.workDir, words, duration, existing, brief, themeId: pack.id === 'business-ai' ? 'business-ai' : undefined, niche: studio.niche }));
        if (draft === existing) say('Re-drawing the planned stick scenes…');
        draft = await saveStickDraft(project, { ...draft, ...(account ? { faces: accountFacePack(account.id) } : {}) });
        if ((draft.style ?? 'classic') === 'cinematic' && !draft.set) {
          say('Stick set picture (Codex image gen)…');
          const setJob = await startStickPictures(project, { setOnly: true }); const tick = setInterval(() => note(`Stick scenes · ${setJob.stage}`), 3000);
          try { await setJob.done; } finally { clearInterval(tick); }
          draft = await loadStickDraft(project);
        }
        say(`Drawing ${ranges.length} stick moment${ranges.length === 1 ? '' : 's'} (${stick.reduce((n, seg) => n + seg.end - seg.start, 0).toFixed(0)} s)…`);
        const accent = (await loadBrandTheme(projectWorkspaceId(project), pack)).ribbon;
        const drawn = await onChosenComputer(project, 'stick scenes', { kind: 'hybrid-stick', payload: { accent, ranges, workspace: await workspaceFor(projectWorkspaceId(project)) } }, (detail) => note(`Stick scenes · ${detail}`));
        if (!drawn) await drawHybridStick(project, draft, accent, settings.ffmpegBin!, (value, detail) => note(`Stick scenes ${Math.round(value * 100)}%${detail ? ` · ${detail}` : ''}`), undefined, ranges);
        await fs.writeFile(path.join(dir, 'hybrid-stick.json'), JSON.stringify({ ranges }));
      }
      for (const seg of stick) { seg.file = output; }
    } })();
    await Promise.all([pictures, sticks]);
    await faces;
    // A face moment Modal could not make (owner, 2026-12-14: a 2.5 s black gap with no captions went into a reel): it
    // shows the director's picture for that moment as a card, else the face photo itself, never black. The reel is
    // marked, so the autopilot leaves it for the owner to look at.
    const failedFaces = talking.filter((seg) => !seg.file && !talk);
    for (const seg of failedFaces) {
      const still = seg.picture ?? (faceLook ? await moodLook(faceLook, seg.mood) : undefined);
      if (still) Object.assign(seg, { kind: 'broll', mode: seg.picture ? 'card' : 'full', file: still, picture: undefined, label: undefined });
    }
    if (failedFaces.length) { p.faceFailed = [...new Set([...(p.faceFailed ?? []), ...failedFaces.map((seg) => seg.id)])]; say(`${failedFaces.length} face moment${failedFaces.length === 1 ? '' : 's'} could not be made: shown as a picture`); }
    p.remake = undefined;
    const noPicture = missingPictures(p.segments).map((seg) => seg.id);
    p.picturesMissing = noPicture.length ? noPicture : undefined;
    if (noPicture.length) say(`${noPicture.length} picture${noPicture.length === 1 ? '' : 's'} could not be made: check the reel before it goes out`);
    job.warnings = (job.warnings ?? []).filter((w) => !w.startsWith(PICTURES_WARNING));
    if (noPicture.length) job.warnings.push(`${PICTURES_WARNING} ${noPicture.length} of the reel's pictures could not be made, so the plain background shows there. It is not posted by itself: redo "Remake face, pictures and stick scenes", or post it as it is.`);
    await saveHybridPlan(dir, p);
    const missing = p.segments.filter((seg) => !seg.file).length;
    note(`${p.segments.length - missing}/${p.segments.length} visuals ready${failedFaces.length ? ` · ${failedFaces.length} AI face${failedFaces.length === 1 ? '' : 's'} failed, shown as a picture: check the reel` : ''}${missing ? ` (${missing} on the plain background)` : ''}`);
  }, async () => { plan = await loadHybridPlan(dir); });
}

/** Hybrid reels: draw the planned stick scenes bare (no chapter tracker) on this computer, to auto/hybrid-stick.mp4. */
async function drawHybridStick(project: Project, draft: StickDraft, accent: string | undefined, ffmpegBin: string, progress: (value: number, detail?: string) => void, signal?: AbortSignal, ranges?: StickRange[]) {
  const dir = path.join(project.workDir, 'auto');
  if (ranges?.length) { // only the seconds the stick beats use
    await renderStickRanges({ project, draft, ranges, output: path.join(dir, 'hybrid-stick.mp4'), chromeBin: await detectChromeBin(), assetBase: stickAssetBase(project.id), accent, signal,
      ffmpeg: (args) => run(ffmpegBin, args, undefined, 600_000), progress });
    return;
  }
  await renderStickReel({ project, draft: { ...draft, useOpenverse: draft.useOpenverse && (await resolvedSettings()).onlineSounds }, visual: path.join(dir, 'hybrid-stick-visual.mp4'), output: path.join(dir, 'hybrid-stick.mp4'), chromeBin: await detectChromeBin(), assetBase: stickAssetBase(project.id), bare: true, accent, signal,
    ffmpeg: (args) => run(ffmpegBin, args, undefined, 600_000), progress });
}

// ---- Heavy steps on the computer the owner picked
// When a reel's "Render on" (or the Computers page default) names a render computer, that computer also makes the
// reel's ChatGPT pictures (in its own Chrome) and draws its stick scenes; the hub keeps the light work (director, Modal,
// transcription). "Any free computer" and "This laptop" keep everything except the render steps on the hub, as before.
/** A stick render's "Render on" while it runs, so its ChatGPT pictures follow it. */
const stickRenderOn = new Map<string, string>();
/** The account's render computer (owner console → customer → Render computer); 'hub' unless the owner picked another. */
async function accountRenderOn(project: Project) {
  const workspace = (await loadWorkspaces()).workspaces.find((w) => w.id === projectWorkspaceId(project));
  // No choice for the account: the console's "Default render" (Any free computer), not always this laptop. With 'hub'
  // here the HP render computer was never used and reels queued behind each other on the hub (2026-12-12).
  const own = workspace?.renderOn && workspace.renderOn !== 'default' ? workspace.renderOn : undefined;
  return own || (await loadRegistry()).defaultRenderOn || 'auto';
}
/** The render computer the owner picked for this reel, or undefined (any free computer / the hub / switched off). */
async function chosenComputer(project: Project, needs?: { chatgpt: BrowserEngine['provider'] }) {
  if (IS_NODE) return undefined;
  const choices = await renderChoices();
  let want = autoJobs.get(project.id)?.options.renderOn || stickRenderOn.get(project.id) || await accountRenderOn(project);
  if (want === 'default') want = await accountRenderOn(project);
  if (!want || want === 'auto' || want === 'hub') return undefined;
  if (!choices.options.some((option) => option.id === want)) return undefined; // removed or switched off
  if (needs) { // no Chrome, or not the CLI the hub drives ChatGPT with: make the pictures here
    const info = nodeInfo(want);
    if (info?.chatgpt === false || (info?.chatgptEngines && !info.chatgptEngines.includes(needs.chatgpt))) return undefined;
  }
  return want;
}
/** Runs one heavy step on the chosen computer and waits for its files; false = no computer chosen (or it went away): do it here. */
async function onChosenComputer(project: Project, label: string, spec: { kind: string; payload: unknown; include?: string[] }, onUpdate: (detail: string) => void, options: { needs?: { chatgpt: BrowserEngine['provider'] }; signal?: AbortSignal } = {}) {
  const nodeId = await chosenComputer(project, options.needs); if (!nodeId) return false as const;
  const name = await nodeName(nodeId);
  const lease = await renderPool.acquire(nodeId, { label: `${project.name} · ${label}`, stopped: () => Boolean(options.signal?.aborted), onPosition: (ahead) => { if (ahead) onUpdate(`Waiting for ${name} (online and free)…`); } });
  if (lease.slot !== nodeId) { lease.release(); return false as const; }
  try {
    onUpdate(`On ${name}…`);
    const include = [...new Set([...await nodeFilesFor(project), ...(spec.include ?? [])])];
    const { result } = await runOnNode(nodeId, { kind: spec.kind, projectId: project.id, payload: spec.payload, include, writable: [projectVirtual(project)] },
      { signal: options.signal, onUpdate: (detail) => { if (detail) onUpdate(`${name}: ${detail}`); } });
    return { result, name };
  } catch (error) {
    if (error instanceof NodeLostError && !options.signal?.aborted) { console.error(`Reel ${project.id}: ${error.message} Doing ${label} on the hub.`); onUpdate(`${name} stopped answering: doing it here`); return false as const; }
    throw error;
  } finally { lease.release(); }
}
type RemotePictureRequest = Omit<ChatGptImageRequest, 'outputPath' | 'references'> & { outputPath: string; references?: string[] };
/** Every ChatGPT picture job for a reel goes through here: sent to the chosen computer, or made on this one. */
setChatGptRouter(async (options) => {
  if (IS_NODE) return undefined;
  const inside = (dir: string, file: string) => { const rel = path.relative(dir, file); return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel); };
  const project = [...projects.values()].find((candidate) => options.requests.every((request) => inside(candidate.workDir, request.outputPath)));
  if (!project) return undefined; // not a reel's pictures (brand setup, a customer's faces): stay on the hub
  const roots = localRoots(); const virtual = (file: string) => toVirtual(roots, file);
  const requests = options.requests.map((request) => ({ ...request, outputPath: virtual(request.outputPath), references: request.references?.map(virtual) }));
  if (requests.some((request) => !request.outputPath || request.references?.some((file) => !file))) return undefined;
  const sent = await onChosenComputer(project, 'ChatGPT pictures', {
    kind: 'chatgpt-images', include: requests.flatMap((request) => (request.references ?? []) as string[]),
    payload: { engine: { provider: options.engine.provider, model: options.engine.model, effort: options.engine.effort }, requests, batch: options.batch, timeoutMs: options.timeoutMs, workDir: virtual(options.workDir) },
  }, (detail) => options.onLine?.(detail), { needs: { chatgpt: options.engine.provider }, signal: options.signal });
  if (!sent) return undefined;
  const back = sent.result as { made: string[]; lastMessage: string; logPath?: string };
  const made: ChatGptImageRequest[] = [];
  for (const request of options.requests) if (back.made.includes(request.id) && await fs.stat(request.outputPath).then((stat) => stat.size > 50_000, () => false)) made.push(request);
  return Object.assign(made, { lastMessage: back.lastMessage ?? '', logPath: back.logPath ? toReal(roots, back.logPath) : '' });
});

/** For the B-roll planner: the lines cartoon clips already cover (never a picture there) and how many pictures to plan for the rest. */
/** Her own videos (added on the new-reel screen or for the director): Gemini picks the parts and their words (cached). */
async function ownVideoParts(project: Project, words: Word[], keepRanges: KeepRange[] | undefined, note?: (line: string) => void, share?: number) {
  const director = await loadDirectorNotes(project.workDir); const videos = directorVideos(director);
  if (!videos.length) return [];
  const settings = await resolvedSettings(); const { list } = keptWords(words, keepRanges);
  return planOwnVideos({ videos: videos.map((v) => ({ id: v.id, file: v.file, name: v.name, note: v.note, seconds: v.seconds ?? 0 })), words: list.map(({ id, text, start, end }) => ({ id, text, start, end })),
    directions: director?.notes ?? '', share, ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', autoDir: path.join(project.workDir, 'auto'), onLine: note });
}
/** Lines no picture or cartoon may cover: her own video parts (camera reels), or the clip shots that show exactly what she says ("Narration + clips"). */
async function guardedParts(project: Project, job: AutoJob, words: Word[], keepRanges: KeepRange[] | undefined, note?: (line: string) => void): Promise<OwnVideoPart[]> {
  if (!job.options.montage) return ownVideoParts(project, words, keepRanges, note, job.options.brollShare);
  const montage = await fs.readFile(path.join(project.workDir, 'auto', 'montage.json'), 'utf8').then((t) => JSON.parse(t) as { shots: PlacedShot[] }).catch(() => null);
  return (montage?.shots ?? []).filter((shot) => shot.strength === 'match').map((shot) => ({ videoId: shot.itemId, clipStart: shot.clipStart, clipEnd: shot.clipStart, startWordId: shot.startWordId, endWordId: shot.endWordId, shows: shot.shows }));
}
const partLines = (parts: OwnVideoPart[], words: Word[]) => { const index = new Map(words.map((w, i) => [w.id, i]));
  return parts.map((p) => `- ${p.startWordId} to ${p.endWordId}: "${words.slice(index.get(p.startWordId) ?? 0, (index.get(p.endWordId) ?? 0) + 1).map((w) => w.text).join(' ').slice(0, 100)}" (her video ${p.videoId}: ${p.shows})`); };
/** Source-time span of a part (the B-roll plan works on the recording's clock). */
const partSpan = (p: { startWordId: string; endWordId: string }, words: Word[]) => { const index = new Map(words.map((w, i) => [w.id, i]));
  return { start: words[index.get(p.startWordId) ?? 0]?.start ?? 0, end: words[index.get(p.endWordId) ?? 0]?.end ?? 0 }; };
function cartoonBrollNotes(plan: CutawayPlan, words: Word[]) {
  const index = new Map(words.map((w, i) => [w.id, i]));
  const taken = plan.beats.map((beat) => {
    const a = index.get(beat.startWordId) ?? 0; const b = index.get(beat.endWordId) ?? a;
    const text = words.slice(a, b + 1).map((w) => w.text).join(' ');
    return `- ${beat.startWordId} to ${beat.endWordId}: "${text.length > 90 ? `${text.slice(0, 90)}…` : text}"`;
  });
  const cartoonSeconds = plan.beats.reduce((n, beat) => n + beat.end - beat.start, 0);
  const faceSeconds = Math.max(0, plan.keptSeconds - cartoonSeconds);
  // Lines the creator kept clear of animation and wants a real picture on: each gets its own B-roll beat.
  const asked = (plan.clear ?? []).filter((span) => span.picture).map((span) => {
    const a = index.get(span.startWordId) ?? 0; const b = index.get(span.endWordId) ?? a;
    return `- ${span.startWordId} to ${span.endWordId}: "${words.slice(a, b + 1).map((w) => w.text).join(' ')}"${span.why ? ` (${span.why})` : ''}`;
  });
  const count = Math.max(3, Math.min(12, Math.round((faceSeconds / 60) * 6))) + asked.length;
  return { count, notes: [
    ...(asked.length ? ['THE CREATOR ASKED FOR A REAL PICTURE (NOT ANIMATION) ON THESE LINES. Put one B-roll beat on each, on exactly these words, showing accurately what she says there (the exact condition, as it really looks):', ...asked, ''] : []),
    'ANIMATED CARTOON CLIPS ALREADY COVER THESE LINES. Never put a B-roll beat on any of these words, not even partly; pick other moments, where the doctor is on camera (clinic, real-life and explanatory pictures that support those lines). Also leave the last 4 seconds (her closing ask) on her face:',
    ...taken,
  ].join('\n') };
}

/* ---------- Cartoon cut-aways in camera reels (owner, 2026-12-03; server/cutaways.ts) ---------- */
const cutawayDir = (project: Project) => path.join(project.workDir, 'auto', 'cutaways');
/** Pixar clips being made in the background for a reel (keyframes, then Google Flow), and the last thing they said. */
const pixarJobs = new Map<string, { done: Promise<void>; status: string }>();
let flowQueue: Promise<void> = Promise.resolve();
function startPixarClips(project: Project, job: AutoJob) {
  const running = pixarJobs.get(project.id); if (running) return running.done;
  const entry = { status: 'Starting the Pixar clips…', done: Promise.resolve() };
  entry.done = makePixarClips(project, job, (line) => { entry.status = line; })
    .catch((error) => { entry.status = `Pixar clips failed: ${error instanceof Error ? error.message.slice(0, 200) : error}`; console.error(`[cutaways] ${project.id}:`, error); })
    .finally(() => { setTimeout(() => { if (pixarJobs.get(project.id) === entry) pixarJobs.delete(project.id); }, 60_000); });
  pixarJobs.set(project.id, entry);
  return entry.done;
}
/** Keyframes (Codex image gen first, ChatGPT backup; the account's cast as references), then Google Flow animates them. Files already made are kept. */
async function makePixarClips(project: Project, job: AutoJob, say: (line: string) => void) {
  const settings = await resolvedSettings(); const autoDir = path.join(project.workDir, 'auto'); const dir = cutawayDir(project);
  const plan = await loadCutawayPlan(autoDir); if (!plan) return;
  const beats = plan.beats.filter((beat) => beat.kind === 'pixar' && !beat.removed); if (!beats.length) return;
  const workspaceId = projectWorkspaceId(project); let cast = await loadCast(workspaceId);
  const engine0 = picturesEngine(settings) as BrowserEngine;
  // 0. Characters the story needed that the cast lacks: one reference picture each, kept in the account's cast for later reels.
  const missing = (plan.newCast ?? []).filter((member) => !cast.some((c) => c.id === member.id));
  if (missing.length) {
    say(`New characters for the cast: ${missing.map((m) => m.name).join(', ')}…`);
    const castFolder = castDir(workspaceId); await fs.mkdir(castFolder, { recursive: true });
    const requests: ChatGptImageRequest[] = missing.map((member) => ({ id: member.id, aspect: '9:16', designed: true, outputPath: path.join(castFolder, `${member.id}.png`), prompt: castReferencePrompt(member) }));
    const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cutaway-pictures'), workDir: dir, requests, onLine: say, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } }).catch(() => [] as ChatGptImageRequest[]);
    await addToCast(workspaceId, missing.filter((m) => made.some((r) => r.id === m.id)).map((m) => ({ ...m, file: path.join(castFolder, `${m.id}.png`) })), `${new Date().toISOString().slice(0, 10)} · ${project.name}`);
    cast = await loadCast(workspaceId);
  }
  await fs.mkdir(path.join(dir, 'keyframes'), { recursive: true }); await fs.mkdir(path.join(dir, 'flow'), { recursive: true }); await fs.mkdir(path.join(dir, 'flowup'), { recursive: true });
  const has = async (file: string, min: number) => ((await fs.stat(file).catch(() => null))?.size ?? 0) > min;
  const engine = picturesEngine(settings) as BrowserEngine;
  // 1. Keyframes. Without a cast, the first picture is made alone and becomes the style reference for the others.
  const keyframe = (beat: CutawayBeat) => path.join(dir, 'keyframes', `${beat.id}.png`);
  const want = []; for (const beat of beats) if (!(await has(keyframe(beat), 20_000))) want.push(beat);
  // "New picture" from Redo scenes: the beat's frame and motion are written again under the show's rules first.
  const said = (beat: CutawayBeat) => (project.transcript?.words ?? []).slice((project.transcript?.words ?? []).findIndex((w) => w.id === beat.startWordId), (project.transcript?.words ?? []).findIndex((w) => w.id === beat.endWordId) + 1).map((w) => w.text).join(' ');
  for (const beat of want) {
    if (!beat.change) continue;
    say(`Rewriting ${beat.id} for the new picture…`);
    const raw = await generateStructuredText({ choice: stepText(settings, 'cutaway-plan'), config: settings, workDir: dir, prompt: rewriteBeatPrompt(beat, said(beat), cast), schema: REWRITE_SCHEMA, outputName: `rewrite-${beat.id}` })
      .catch((error) => { console.error(`[cutaways] rewrite ${beat.id}:`, error); return null; }) as { frame?: string; motion?: string; cast?: string[] } | null;
    if (raw?.frame && raw.motion) Object.assign(beat, { frame: raw.frame.trim(), motion: raw.motion.trim(), cast: (raw.cast ?? []).filter((id) => cast.some((c) => c.id === id)), change: undefined });
  }
  if (want.some((beat) => !beat.change)) await saveCutawayPlan(autoDir, plan);
  const request = (beat: CutawayBeat, extra: string[] = []): ChatGptImageRequest => ({ id: beat.id, aspect: '9:16', designed: true, check: KEYFRAME_CHECK, outputPath: keyframe(beat), prompt: keyframePrompt(beat, cast),
    references: [...cast.filter((c) => beat.cast?.includes(c.id)).map((c) => c.file), ...extra].slice(0, 4) });
  if (want.length) {
    say(`Pixar keyframes: ${want.length} (Codex image gen)…`);
    const first = !cast.length ? want.shift() : undefined;
    if (first) await generateImagesCodexFirst({ ...imageRoute(settings, 'cutaway-pictures'), workDir: dir, requests: [request(first)], onLine: say, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
    const style = first && await has(keyframe(first), 20_000) ? [keyframe(first)] : [];
    if (want.length) await generateImagesCodexFirst({ ...imageRoute(settings, 'cutaway-pictures'), workDir: dir, requests: want.map((beat) => request(beat, style)), onLine: say, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
  }
  for (const beat of beats) if (await has(keyframe(beat), 20_000)) beat.keyframe = keyframe(beat);
  await saveCutawayPlan(autoDir, plan);
  // 2. Google Flow, in the owner's Chrome (Claude in Chrome). A clip Flow could not make stays a still with a slow push-in.
  const clip = (beat: CutawayBeat) => path.join(dir, 'flow', `${beat.id}.mp4`);
  const toAnimate = []; for (const beat of beats) if (beat.keyframe && !beat.still && !(await has(clip(beat), 100_000))) toAnimate.push(beat);
  if (toAnimate.length && !job.stopRequested) {
    const clips = []; for (const beat of toAnimate) clips.push({ id: beat.id, motion: flowMotion(beat), seconds: flowSeconds(beat), output: clip(beat),
      upload: await flowUpload(settings.ffmpegBin!, beat.keyframe!, path.join(dir, 'flowup', `flow_${beat.id}.jpg`)) });
    const account = (await loadClinic(workspaceId)).flowAccount || await defaultFlowAccount();
    say(`Google Flow: animating ${clips.length} clip${clips.length === 1 ? '' : 's'} (${clips.reduce((n, c) => n + c.seconds, 0)} s)…`);
    const abort = new AbortController(); const watch = setInterval(() => { if (job.stopRequested) abort.abort(); }, 2000);
    // One Flow session at a time across reels: downloads are matched by order, two sessions would mix them up.
    const turn = flowQueue; let free = () => {}; flowQueue = new Promise<void>((resolve) => { free = resolve; });
    if (await Promise.race([turn.then(() => false), new Promise((resolve) => setTimeout(() => resolve(true), 500))])) say('Waiting for another reel\'s Flow clips to finish…');
    await turn;
    try {
      await runBrowserSession({ engine: flowStep(settings, 'cutaway-animate').engine, workDir: dir, prompt: cutawayFlowPrompt({ clips, account, downloads: path.join(os.homedir(), 'Downloads'), resolution: flowStep(settings, 'cutaway-animate').resolution, model: flowStep(settings, 'cutaway-animate').model, host: HOST_KIND }),
        logPath: path.join(dir, `flow-${new Date().toISOString().replace(/[:.]/g, '-')}.log`), timeoutMs: 60 * 60_000, onLine: (line) => say(`Flow: ${line.slice(0, 140)}`), label: 'Google Flow', signal: abort.signal })
        .catch((error) => say(`Flow stopped: ${error instanceof Error ? error.message.slice(0, 200) : error}`));
    } finally { clearInterval(watch); free(); }
    for (const item of clips) if ((await fs.stat(item.output).catch(() => null))?.size ?? 0) { if (!(await has(item.output, 100_000))) await fs.rm(item.output, { force: true }); }
    { let ok = 0; for (const item of clips) if (await has(item.output, 100_000)) ok++;
      await reportStep('cutaway-animate', ok ? { ok: true } : { ok: false, error: `Flow made 0 of ${clips.length} clips` }); }
  }
  for (const beat of beats) if (!beat.still && await has(clip(beat), 100_000)) beat.clip = clip(beat);
  await saveCutawayPlan(autoDir, plan);
  const moving = beats.filter((beat) => beat.clip).length; const stills = beats.filter((beat) => !beat.clip && beat.keyframe).length;
  say(`${moving} Pixar clip${moving === 1 ? '' : 's'}${stills ? `, ${stills} as stills` : ''}${beats.length - moving - stills ? `, ${beats.length - moving - stills} left on her face` : ''}`);
}

/**
 * After the cut: each cut-away's window on the edited timeline; stick scenes planned and drawn for exactly those
 * seconds; Pixar clips (or their stills) fitted to their windows. Writes auto/cutaways-placed.json for compose.
 */
async function finishCutaways(project: Project, job: AutoJob, duration: number, W: number, H: number, note: (detail: string) => void) {
  const settings = await resolvedSettings(); const autoDir = path.join(project.workDir, 'auto'); const dir = cutawayDir(project); await fs.mkdir(dir, { recursive: true });
  const plan = await loadCutawayPlan(autoDir); if (!plan?.beats.length) { await fs.writeFile(path.join(autoDir, 'cutaways-placed.json'), JSON.stringify({ scenes: [] })); return 'No cut-aways planned'; }
  const words = project.transcript!.words; const { ranges } = await editedRanges(project);
  const placed = placeCutaways(plan, words, ranges, duration);
  const scenes: Array<{ id: string; kind: 'pixar' | 'stick'; start: number; end: number; video?: string; image?: string; transition: string }> = [];
  // Stick scenes (they need the edited timeline, so they are drawn now): planned on the edited words, set picture, drawn bare.
  const sticks = placed.filter((item) => item.beat.kind === 'stick');
  const sticksWork = (async () => { if (!sticks.length) return;
    const account = await projectStudioAccount(project); const studio = await loadStudioSettings(account);
    const faces = account ? accountFacePack(account.id) : studio.faces || 'stick-demo';
    if (!(await listStickFacePacks()).includes(faces)) { note(`No stick-reel faces for this account yet (Brand setup → Stick-reel faces): ${sticks.length} stick scene${sticks.length === 1 ? '' : 's'} left on her face`); return; }
    const output = path.join(dir, 'stick.mp4');
    const segs = sticks.map((item) => ({ id: item.beat.id, kind: 'stick' as const, start: item.start, end: item.end }));
    const stickRanges = stickRenderRanges(segs);
    const rangesFile = path.join(dir, 'stick.json');
    const same = await fs.readFile(rangesFile, 'utf8').then((text) => JSON.stringify(JSON.parse(text).ranges) === JSON.stringify(stickRanges), () => false);
    if (!same || !(await fs.stat(output).then((stat) => stat.size > 50_000, () => false))) {
      const edited = (JSON.parse(await fs.readFile(path.join(autoDir, 'edited-words.json'), 'utf8')).words as Array<{ text: string; start: number; end: number }>).map((w, i) => ({ id: `e${i}`, text: w.text, start: w.start, end: w.end }));
      note('Planning the stick scenes…');
      const brief = [plan.stickBrief, `Make the strongest stick scenes for exactly these moments: ${sticks.map((item) => `${item.start.toFixed(1)}-${item.end.toFixed(1)} s`).join(', ')}. Everything outside them is never shown.`].filter(Boolean).join(' ');
      let draft = await planStickReelWithAi({ textConfig: settings, choice: stepText(settings, 'stick-scenes'), workDir: project.workDir, words: edited, duration, existing: makeStickDraft(edited), brief, niche: studio.niche });
      draft = validateStickDraft({ ...draft, faces }, project.media.duration);
      if ((draft.style ?? 'classic') === 'cinematic' && draft.setPrompt) {
        note('Stick set picture…');
        const apiAccount = effectiveProfile(await workspaceFor(projectWorkspaceId(project))) === 'api';
        const made = await makeStickPictures({ engine: apiAccount ? 'gemini' : stickPicturesEngine(studio.picturesEngine === 'none' ? 'codex' : studio.picturesEngine), assetsDir: stickAssetsDir(project), workDir: project.workDir, setPrompt: draft.setPrompt, photoPrompts: [], photoKinds: [],
          config: { claudeBin: settings.claudeBin, codexBin: settings.codexBin, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiImageModel, picturesEngine: imageRoute(settings, 'stick-pictures').engine, codexImageModel: imageRoute(settings, 'stick-pictures').codexModel, codexImageEffort: imageRoute(settings, 'stick-pictures').codexEffort } as never,
          browser: imageRoute(settings, 'stick-pictures').engine, ffmpeg: settings.ffmpegBin!, ffprobe: settings.ffprobeBin!, progress: (stage) => note(`Stick set · ${stage}`) }).catch(() => null);
        if (made?.set) draft = { ...draft, set: made.set };
      }
      await fs.writeFile(path.join(dir, 'stick-draft.json'), JSON.stringify(draft, null, 2));
      const accent = (await loadBrandTheme(projectWorkspaceId(project), await projectPack(project))).ribbon;
      await renderStickRanges({ project, draft, ranges: stickRanges, output, chromeBin: await detectChromeBin(), assetBase: stickAssetBase(project.id), accent,
        ffmpeg: (args) => run(settings.ffmpegBin!, args, undefined, 600_000), progress: (value, detail) => note(`Stick scenes ${Math.round(value * 100)}%${detail ? ` · ${detail}` : ''}`) });
      await fs.writeFile(rangesFile, JSON.stringify({ ranges: stickRanges }));
    }
    for (const seg of segs) {
      const fitted = path.join(dir, `${seg.id}-fit.mp4`); const len = seg.end - seg.start;
      await run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', '-ss', stickOffset(stickRanges, seg as never).toFixed(3), '-i', output, '-vf', fitFilter(len, len, W, H), '-frames:v', String(Math.max(2, Math.round(len * 30))), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', fitted], undefined, 300_000);
      scenes.push({ id: seg.id, kind: 'stick', start: seg.start, end: seg.end, video: fitted, transition: 'flash' });
    }
  })().catch((error) => { if (job.stopRequested) throw error; note(`Stick scenes failed (left on her face): ${error instanceof Error ? error.message.slice(0, 160) : error}`); console.error(`[cutaways] stick ${project.id}:`, error); });
  // Pixar clips: wait for the background maker (started after the review), then fit each to its window.
  const pixars = placed.filter((item) => item.beat.kind === 'pixar');
  const pixarWork = (async () => { if (!pixars.length) return;
    const waiting = startPixarClips(project, job); const tick = setInterval(() => { const status = pixarJobs.get(project.id)?.status; if (status) note(status); }, 3000);
    try { await waiting; } finally { clearInterval(tick); }
    const fresh = await loadCutawayPlan(autoDir); const byId = new Map((fresh?.beats ?? []).map((beat) => [beat.id, beat]));
    for (const item of pixars) {
      const beat = byId.get(item.beat.id); const len = item.end - item.start;
      if (beat?.clip && !beat.still) {
        const fitted = path.join(dir, `${beat.id}-fit.mp4`); const have = (await probe(beat.clip).catch(() => null))?.duration ?? len;
        const ok = await fitClip({ ffmpegBin: settings.ffmpegBin!, input: beat.clip, have, seconds: len, output: fitted, w: W, h: H }).then(() => true, (error) => { console.error(`[cutaways] fit ${beat.id}:`, error); return false; });
        if (ok) { scenes.push({ id: beat.id, kind: 'pixar', start: item.start, end: item.end, video: fitted, transition: item.start < 0.05 ? 'cut' : 'zoom' }); continue; }
      }
      if (beat?.keyframe) scenes.push({ id: beat.id, kind: 'pixar', start: item.start, end: item.end, image: beat.keyframe, transition: item.start < 0.05 ? 'cut' : 'zoom' });
    }
  })();
  await Promise.all([sticksWork, pixarWork]);
  scenes.sort((a, b) => a.start - b.start);
  await fs.writeFile(path.join(autoDir, 'cutaways-placed.json'), JSON.stringify({ scenes }, null, 1));
  const seconds = scenes.reduce((n, s) => n + s.end - s.start, 0);
  const count = (kind: string, field: 'video' | 'image') => scenes.filter((s) => s.kind === kind && s[field]).length;
  return `${count('pixar', 'video')} Pixar clips${count('pixar', 'image') ? ` + ${count('pixar', 'image')} stills` : ''} · ${count('stick', 'video')} stick · ${Math.round((seconds / Math.max(1, duration)) * 100)}% of the reel`;
}
async function loadPlacedCutaways(project: Project) {
  return JSON.parse(await fs.readFile(path.join(project.workDir, 'auto', 'cutaways-placed.json'), 'utf8').catch(() => '{"scenes":[]}')).scenes as Array<{ id: string; kind: 'pixar' | 'stick'; start: number; end: number; video?: string; image?: string; transition: string }>;
}

/** The hybrid reel's edit step: segments -> auto/video.mp4, the narration mastered once, and the files the finish reads. */
/**
 * A face clip to loop (blurred) behind picture cards when a reel has no face moments (owner, 2026-12-10: "use any old
 * cached loop video"): the longest face clip of the account's latest reel that has one, kept as
 * ~/.video-cleaner/face-loops/<workspace>.mp4 so it survives that reel being deleted.
 */
async function cachedFaceLoop(project: Project) {
  const workspace = projectWorkspaceId(project);
  const cache = path.join(os.homedir(), '.video-cleaner', 'face-loops', `${workspace.replace(/[^\w.-]/g, '_')}.mp4`);
  if (await fs.stat(cache).then((stat) => stat.size > 20_000, () => false)) return cache;
  await hydrateProjects();
  const others = await Promise.all([...projects.values()].filter((other) => other.id !== project.id && projectWorkspaceId(other) === workspace).map(async (other) => {
    const dir = path.join(other.workDir, 'auto', 'hybrid-talking');
    const clips = await Promise.all((await fs.readdir(dir).catch(() => [] as string[])).filter((name) => name.endsWith('.mp4')).map(async (name) => {
      const file = path.join(dir, name); const stat = await fs.stat(file).catch(() => null); return stat ? { file, size: stat.size, at: stat.mtimeMs } : null; }));
    const found = clips.filter((clip): clip is { file: string; size: number; at: number } => Boolean(clip && clip.size > 20_000));
    return found.length ? { at: Math.max(...found.map((clip) => clip.at)), file: found.sort((a, b) => b.size - a.size)[0].file } : null;
  }));
  const latest = others.filter((item): item is { at: number; file: string } => Boolean(item)).sort((a, b) => b.at - a.at)[0];
  if (!latest) return undefined;
  await fs.mkdir(path.dirname(cache), { recursive: true });
  await fs.copyFile(latest.file, cache);
  return cache;
}

async function buildHybridBase(project: Project, dir: string, python: string, ffmpegBin: string, W: number, H: number, note: (detail: string) => void, switches?: HybridSwitches, talk?: CameraTalk) {
  const plan = await loadHybridPlan(dir); if (!plan) throw new Error('No director plan.');
  const words = talk?.words ?? project.transcript!.words; const duration = talk?.duration ?? project.media.duration;
  const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  note(`Stitching ${plan.segments.length} visuals…`);
  const segFile = path.join(dir, 'hybrid-segments.json');
  // Stick video drawn only for the stick seconds (hybrid-stick.json): each stick beat sits at its own offset in it.
  const compact = await fs.readFile(path.join(dir, 'hybrid-stick.json'), 'utf8').then((text) => (JSON.parse(text) as { ranges?: StickRange[] }).ranges ?? null, () => null);
  // The owner's own videos (iPhone HDR, any rotation): converted to standard BT.709 like camera reels.
  const clips = new Map<string, { color: string; wide: boolean }>();
  for (const seg of plan.segments) if (seg.kind === 'own' && seg.ownVideo && seg.file && !clips.has(seg.file)) {
    clips.set(seg.file, await probe(seg.file).then((media) => ({ color: colorVideoFilter(media), wide: (media.height ?? 1) < (media.width ?? 1) * 1.2 }), () => ({ color: 'format=yuv420p', wide: false })));
  }
  // Picture cards: over a blurred face video (this reel's face clips, else a saved one), unless switched off.
  const faceBg = switches?.broll.faceBg !== false;
  const cards = plan.segments.some((seg) => (seg.kind === 'broll' || seg.kind === 'own') && (seg.mode === 'card' || seg.mode === 'blur'));
  // Camera reels: her own recording, at the same moment, behind every card (no saved loop needed).
  const faceLoop = faceBg && cards && !talk && !plan.segments.some((seg) => seg.kind === 'talking' && seg.file) ? await cachedFaceLoop(project).catch(() => undefined) : undefined;
  await fs.writeFile(segFile, JSON.stringify({ faceBg, ...(faceLoop ? { faceLoop } : {}), ...(talk ? { faceVideo: talk.video } : {}), segments: plan.segments.map((seg) => ({ ...seg, offset: seg.kind === 'stick' && compact ? stickOffset(compact, seg) : seg.start, ...(seg.kind === 'own' && seg.ownVideo && seg.file ? clips.get(seg.file) : {}) })) }));
  await runPython(python, HYBRID_BASE_SCRIPT, [segFile, dir, String(W), String(H), theme.dark || '#0B0D0C']);
  // The voice: camera reels use the cutter's mastered voice of the kept talk; voice reels master the narration.
  if (talk) {
    await fs.copyFile(talk.speech, path.join(dir, 'speech-master.wav'));
    // Her uncleaned cut voice too, so voice cleaning (isolateReelVoice reads auto/speech-raw.wav) works on these reels.
    await fs.copyFile(path.join(path.dirname(talk.speech), 'speech-raw.wav'), path.join(dir, 'speech-raw.wav')).catch(() => undefined);
  }
  else await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', project.sourcePath, '-af', 'highpass=f=70,loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', path.join(dir, 'speech-master.wav')], undefined, 300_000);
  // Lines cut in the phone editor (auto/hybrid-cut.json): the made picture and voice are cut at the same word gaps,
  // so the face moments keep their lip sync; everything after this step reads the cut timeline.
  const cut = talk ? null : await hybridCutSpans(project);
  if (cut) { note(`Cutting out ${cut.flags.filter((kept) => !kept).length} words…`); await cutHybridFiles(ffmpegBin, dir, cut.spans, cut.pieces); }
  const length = cut ? spansSeconds(cut.spans) : duration;
  const shots = plan.segments.flatMap((seg) => (cut ? remapMoment(seg.start, seg.end, cut.pieces) : [[seg.start, seg.end] as [number, number]]).map(([start, end]) => ({ start, end })));
  // edit.json ranges map the source words onto the reel (motion plan): the kept passages for camera reels.
  await fs.writeFile(path.join(dir, 'edit.json'), JSON.stringify({ ranges: talk ? talk.ranges : cut ? cutPlayRanges(words, cut.flags, cut.spans) : [{ words: [0, words.length - 1], start: 0, end: duration }], shots }));
  const shown = cut ? cutWords(words, cut.flags, cut.spans) : words;
  await fs.writeFile(path.join(dir, 'edited-words.json'), JSON.stringify({ words: shown.map(({ id, text, start, end }) => ({ id, text, start, end })), duration: length })); // duration: the package step picks cover frames with it
  await muxBase(ffmpegBin, dir, true);
  note(`${plan.segments.length} visuals · ${Math.round(length)} s${cut ? ' · cut on the phone' : ''}`);
  return { duration: length };
}
/** auto/hybrid-cut.json: the words an AI reel keeps after lines were cut in the phone editor (server/reel-edit.ts). */
const HYBRID_CUT = 'hybrid-cut.json';
/** The kept words of a cut AI reel; null when it plays its whole narration, or the cut no longer matches its words (a new voice). */
/** Which narration a cut belongs to: a new voice or script (same word ids, other words) never gets an old cut. */
// Times only, so a spelling fix in the editor keeps the cut; cuts saved with the first mark (word text too) still count.
const narrationMark = (words: Word[]) => createHash('sha1').update(words.map((word) => `${word.id}@${word.start.toFixed(2)}-${word.end.toFixed(2)}`).join(' ')).digest('hex').slice(0, 16);
const firstNarrationMark = (words: Word[]) => createHash('sha1').update(words.map((word) => `${word.text}@${word.start.toFixed(2)}`).join(' ')).digest('hex').slice(0, 16);
async function hybridCutFlags(dir: string, words: Word[]) {
  const raw = await fs.readFile(path.join(dir, HYBRID_CUT), 'utf8').then((text) => JSON.parse(text) as { keep?: KeepRange[]; narration?: string }, () => null);
  if (!raw?.keep?.length || (raw.narration !== narrationMark(words) && raw.narration !== firstNarrationMark(words))) return null;
  const ids = new Set(words.map((word) => word.id));
  if (raw.keep.some((range) => !ids.has(range.startWordId) || !ids.has(range.endWordId))) return null;
  const flags = keptFlags(words, raw.keep);
  return flags.every(Boolean) ? null : flags;
}
/** The narration seconds a cut AI reel keeps, its kept words, and the picture shown for each span; or null. */
async function hybridCutSpans(project: Project) {
  const words = project.transcript?.words; if (!words?.length) return null;
  const dir = path.join(project.workDir, 'auto');
  const flags = await hybridCutFlags(dir, words); if (!flags) return null;
  const spans = keepSpans(words, flags, project.media.duration);
  const plan = await loadHybridPlan(dir).catch(() => null);
  return { flags, spans, pieces: cutPieces(spans, (plan?.segments ?? []).map((seg) => seg.start).filter((t) => t > 0)) };
}
/** Cut auto/video.mp4 (silent picture) and auto/speech-master.wav to the kept spans (whole frames, so they stay in sync). */
async function cutHybridFiles(ffmpegBin: string, dir: string, spans: Array<[number, number]>, pieces: CutPiece[]) {
  const video = path.join(dir, 'video.mp4'); const voice = path.join(dir, 'speech-master.wav');
  // Each span's picture, with the neighbouring moment's frame held over a sliver of a cut moment (server/reel-edit.ts).
  const v = pieces.map((p, i) => `[0:v]trim=start=${p.from.toFixed(4)}:end=${p.to.toFixed(4)},setpts=PTS-STARTPTS`
    + (p.lead > 0.001 || p.tail > 0.001 ? `,tpad=start_mode=clone:start_duration=${p.lead.toFixed(4)}:stop_mode=clone:stop_duration=${p.tail.toFixed(4)}` : '') + `[v${i}]`).join(';');
  await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', video, '-filter_complex', `${v};${spans.map((_, i) => `[v${i}]`).join('')}concat=n=${spans.length}:v=1:a=0[v]`, '-map', '[v]',
    '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', `${video}.cut.mp4`], undefined, 600_000);
  // A 10 ms fade at each join, so the voice never clicks where it was cut; 0.1 s of quiet at the end so the picture,
  // not the voice, decides where the reel ends (base.mp4 is joined with -shortest: 2 frames went missing without it).
  const a = spans.map(([s, e], i) => `[0:a]atrim=start=${s.toFixed(4)}:end=${e.toFixed(4)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, e - s - 0.01).toFixed(4)}:d=0.01[a${i}]`).join(';');
  await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', voice, '-filter_complex', `${a};${spans.map((_, i) => `[a${i}]`).join('')}concat=n=${spans.length}:v=0:a=1,apad=pad_dur=0.1[a]`, '-map', '[a]', '-ar', '48000', '-ac', '1', `${voice}.cut.wav`], undefined, 300_000);
  await fs.rename(`${video}.cut.mp4`, video); await fs.rename(`${voice}.cut.wav`, voice);
}
/**
 * The reel's score (music-director.ts): moods from the motion plan on the edited talk. A reel finished before the music
 * director keeps its old loop when only its ending, cover or speed changes (`fresh` false); one made or mixed anew gets it.
 */
async function musicForReel(project: Project, duration: number, talkEnd: number, spoken: Array<{ start: number; end: number }>, fresh: boolean): Promise<MusicBed | null> {
  const dir = path.join(project.workDir, 'auto');
  const saved = JSON.parse(await fs.readFile(soundPlanPath(dir), 'utf8').catch(() => 'null')) as ReelSoundPlan | null;
  if (!fresh && saved && !saved.bed) return null;
  if (!(await resolvedSettings()).musicDirector) return fresh ? null : saved?.bed ?? null;
  const plan = (await loadReelMotion(project.workDir))?.music; const words = project.transcript?.words ?? [];
  const ranges = (await editedRanges(project).catch(() => null))?.ranges ?? []; const index = new Map(words.map((word, i) => [word.id, i]));
  const timed = plan && timeMusic(plan, (id) => (index.has(id) ? editedTime(words, ranges, index.get(id)!) : undefined));
  return directMusic({ music: timed ?? defaultMusic(talkEnd, spoken), duration, project: project.id, account: projectWorkspaceId(project), before: saved?.bed });
}
/** A reel mixed on a render computer: its tracks go into this computer's record (what the next reels avoid). */
async function rememberReelMusic(project: Project) {
  const bed = (JSON.parse(await fs.readFile(soundPlanPath(path.join(project.workDir, 'auto')), 'utf8').catch(() => 'null')) as ReelSoundPlan | null)?.bed;
  if (bed) await rememberTracks(projectWorkspaceId(project), project.id, bed.segments.map((segment) => segment.track)).catch((error) => console.error(`[music] ${project.id}:`, error));
}
/** A stick reel's score, kept with the reel so a second render plays the same tracks. */
async function musicForStick(project: Project, draft: StickDraft): Promise<MusicBed | null> {
  if (!(await resolvedSettings()).musicDirector) return null;
  const file = path.join(project.workDir, 'stick-music-bed.json'); const at = new Map(draft.words.map((word) => [word.id, word.start])); const duration = project.media.duration;
  const timed = draft.score && timeMusic(draft.score, (id) => at.get(id));
  const bed = await directMusic({ music: timed ?? defaultMusic(duration, draft.words), duration, project: project.id, account: projectWorkspaceId(project), before: JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null')) as MusicBed | null });
  if (bed) await atomicWriteJson(file, bed); return bed;
}
async function soundForReel(project: Project, ffmpegBin: string, duration: number, output: string, cues?: ReelSoundCue[], outro?: { start: number; end: number } | null, freshMusic = false) {
  return addReelSound({ ffmpegBin, ...await soundInputsForReel(project, duration, cues, outro, freshMusic), videos: [output, previewPathFor(output)], onlineSounds: (await resolvedSettings()).onlineSounds });
}
async function soundInputsForReel(project: Project, duration: number, cues?: ReelSoundCue[], outro?: { start: number; end: number } | null, freshMusic = false): Promise<ReelSoundInputs> {
  const dir = path.join(project.workDir, 'auto');
  const editedWords = JSON.parse(await fs.readFile(path.join(dir, 'edited-words.json'), 'utf8')).words as CaptionWordIn[];
  // outro: the caricature over her closing follow line (louder voice, music up); taken from motion.json when not given.
  // A saved clinic ending (motion.json "outro") also brings its voice, played from its start.
  const saved = JSON.parse(await fs.readFile(path.join(dir, 'motion.json'), 'utf8').catch(() => '{}')) as { mascot?: { start: number; end: number } | null; outro?: { voice: string; start: number; seconds: number } | null };
  const ending = saved.outro ? { start: saved.outro.start, end: saved.outro.start + saved.outro.seconds } : outro !== undefined ? outro : saved.mascot ?? null;
  const extraVoice = saved.outro ? { file: saved.outro.voice, at: saved.outro.start } : undefined;
  const bed = await musicForReel(project, duration, Math.min(duration, saved.outro?.start ?? duration), editedWords, freshMusic);
  return { autoDir: dir, phrases: buildCaptionPhrases(editedWords, Math.min(duration, saved.outro?.start ?? duration)), duration, cues, extraCues: await hybridStickSounds(project), outro: ending, extraVoice, bed };
}
/** A hybrid reel's stick scenes keep their own planned sounds (foley like "cash register bell", hits, chimes) in the mix. */
async function hybridStickSounds(project: Project): Promise<ReelSoundCue[]> {
  const plan = await loadHybridPlan(path.join(project.workDir, 'auto')).catch(() => null);
  const windows = (plan?.segments ?? []).filter((seg) => seg.kind === 'stick').map(({ start, end }) => ({ start, end }));
  if (!windows.length) return [];
  const draft = await loadStickDraft(project).catch(() => null);
  const cues = draft ? stickBeatCues(draft, windows) : [];
  // Lines cut in the phone editor: each sound moves with its moment, and goes when its moment was cut.
  const cut = cues.length ? await hybridCutSpans(project) : null;
  return cut ? cues.flatMap((cue) => { const at = remapTime(cue.at, cut.spans); return at === null ? [] : [{ ...cue, at }]; }) : cues;
}
const reelSize = (project: Project) => ((project.media.height || 1920) >= (project.media.width || 1080) ? [1080, 1920] : [1920, 1080]) as [number, number];
type BrollSceneIn = { id: string; startWordId: string; endWordId?: string; sourceStart: number; sourceEnd: number; image?: string; title?: string; video?: string; seconds?: number };
const brollScenesIn = (plan: BrollPlan | null | undefined): BrollSceneIn[] => (plan?.scenes ?? []).filter((scene) => scene.enabled !== false).map((scene) => ({ id: scene.id, startWordId: scene.startWordId, sourceStart: scene.sourceStart, sourceEnd: scene.sourceEnd, image: scene.imageStatus === 'ready' ? scene.imageFile : undefined, title: scene.title, endWordId: scene.endWordId, ...(scene.own ? { video: scene.own.video, seconds: scene.own.seconds } : {}) }));
async function editedRanges(project: Project) { return JSON.parse(await fs.readFile(path.join(project.workDir, 'auto', 'edit.json'), 'utf8')) as { ranges: EditRange[]; shots: Array<{ start: number; end: number; tail?: number }> }; }

/** A real viewer comment the reel answers (owner, 2026-12-15): shown as an Instagram-style reply card at the start. */
const VIEWER_COMMENT_FILE = 'viewer-comment.txt';
const viewerCommentOf = (project: Project) => fs.readFile(path.join(project.workDir, VIEWER_COMMENT_FILE), 'utf8').then((text) => text.trim() || undefined, () => undefined);
/** A hybrid reel's visual timeline (face / picture / stick beats) for the motion planner and its timing. */
async function hybridVisuals(project: Project): Promise<HybridVisual[] | undefined> {
  const plan = await loadHybridPlan(path.join(project.workDir, 'auto'));
  // The owner's own clips/photos ('own') get no graphics or punch boxes on top (reel-motion.ts).
  // Lines cut in the phone editor: each moment where it plays in the cut reel (a moment wholly cut is gone).
  const cut = plan ? await hybridCutSpans(project) : null;
  return plan?.segments.flatMap(({ id, kind, mode, start, end }) => (cut ? remapMoment(start, end, cut.pieces) : [[start, end] as [number, number]])
    .map(([from, to], n) => ({ id: n ? `${id}-${n + 1}` : id, kind, mode, start: from, end: to })));
}

/** AI motion & sound plan for an edited reel (hook, punch boxes, camera kicks, CTA, B-roll transitions, sounds). */
async function planMotionForReel(project: Project, job: AutoJob, scenes: BrollSceneIn[], duration: number) {
  const settings = await resolvedSettings(); const { ranges } = await editedRanges(project); const words = project.transcript!.words;
  const broll = (job.options.broll ? placeBroll(words, ranges, scenes, duration) : []).map((placed) => ({ ...placed, title: scenes.find((scene) => scene.id === placed.id)?.title }));
  const pack = await projectPack(project); const theme = await loadBrandTheme(projectWorkspaceId(project), pack);
  const clinic = theme.logo ? [theme.logo.above, theme.logo.name, theme.logo.below].filter(Boolean).join(' ') : undefined;
  const [freebies, mascots] = await Promise.all([projectFreebies(project), loadMascots(projectWorkspaceId(project))]);
  // An English account (Roniya, 2026-12-18) gets English on-screen text only; an expert account (landscape) is named as itself,
  // not as "a healthcare practitioner".
  const account = await projectStudioAccount(project);
  const studio = await loadStudioSettings(account).catch(() => null);
  const niche = account?.niche ?? studio?.niche;
  const extras = { freebies: freebies.map(({ keyword, title, about }) => ({ keyword, title, about })), mascots: (mascots?.clips ?? []).map(({ id, useWhen }) => ({ id, useWhen })),
    ...(studio?.scriptLanguage === 'english' ? { english: true } : {}), ...(niche && isExpertNiche(niche) ? { speaker: `a ${SPEAKER[niche]}` } : {}) };
  const hybrid = job.options.hybrid ? await hybridVisuals(project) : undefined;
  return planReelMotion({ textConfig: settings, choice: stepText(settings, 'reel-motion'), workDir: project.workDir, words, ranges, broll, duration, field: pack.label, clinic, category: pack.id === 'business-ai' ? pack.category : undefined, extras, hybrid,
    notes: directorNotesPrompt(await loadDirectorNotes(project.workDir)) || undefined });
}

/** Claude writes the cover headline from the narration; the request ChatGPT draws the cover from (null: no brand references). */
async function coverRequestForReel(project: Project, wantStyle?: CoverStyle, log: (line: string) => void = () => undefined) {
  const settings = await resolvedSettings(); const pack = await projectPack(project); const workspaceId = projectWorkspaceId(project);
  const style = await allowedCoverStyle(workspaceId, wantStyle);
  if (wantStyle && style !== wantStyle) log(`this clinic does not use the ${wantStyle} cover; making the ${style} one`);
  const theme = await loadBrandTheme(workspaceId, pack);
  const clinic = theme.logo ? [theme.logo.above, theme.logo.name, theme.logo.below].filter(Boolean).join(' ') : undefined;
  const words = project.transcript?.words ?? [];
  const text = await planCoverText({ textConfig: settings, choice: stepText(settings, 'cover-text'), workDir: project.workDir, transcript: words.map((word) => word.text).join(' '), field: pack.label, category: pack.id === 'business-ai' ? pack.category : undefined });
  await fs.writeFile(path.join(project.workDir, 'auto', 'cover-text.json'), JSON.stringify(text, null, 2));
  // Face styles: the best photo of the doctor from her own video (closed-mouth smile at the camera).
  let face: string | undefined;
  // The clinic's ready-made portraits (brands/<id>/portraits): one at random, no frame picking or portrait step.
  if (isFaceStyle(style)) { face = await randomPortrait(workspaceId); if (face) log(`cover portrait: ${path.basename(face)}`); }
  if (isFaceStyle(style) && !face && settings.ffmpegBin) {
    const sources = project.clips?.length ? project.clips.map((clip) => ({ file: clip.sourcePath, offset: clip.timelineStart, until: clip.timelineEnd })) : [{ file: project.sourcePath, offset: 0, until: Infinity }];
    face = await pickCoverFace({ ffmpegBin: settings.ffmpegBin, workDir: project.workDir, sources, words, duration: project.media.duration, textConfig: settings, choice: stepText(settings, 'cover-face'), log })
      .catch((error) => { log(`cover face failed, using the clinic post look: ${error instanceof Error ? error.message : error}`); return undefined; });
    // Step 1 in ChatGPT: a professional portrait of the same face, smiling with the mouth closed; the cover uses it.
    if (face) {
      const portrait = portraitRequest(face, project.workDir);
      const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cover-picture'), workDir: project.workDir, requests: [portrait], onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } })
        .catch((error) => { log(`portrait failed: ${error instanceof Error ? error.message : error}`); return []; });
      if (made.length) face = portrait.outputPath; else log('portrait not made; the cover uses the video frame');
    }
  }
  log(`cover style: ${face ? style : 'post'}`);
  return coverRequest({ workDir: project.workDir, workspaceId, text, clinic, style, face, category: pack.id === 'business-ai' ? pack.category : undefined });
}

/** Covers being made in the background, per reel (see the broll-images stage). */
const reelCovers = new Map<string, Promise<void>>();
function startReelCover(project: Project, job: AutoJob) {
  if (job.options.thumbnail === false || job.options.imageProvider !== 'chatgpt' || job.options.hybrid || !job.options.broll) return;
  if (reelCovers.has(project.id)) return;
  const log = (line: string) => console.log(`[reel ${project.id}] ${line}`);
  const work = (async () => {
    if (await fs.stat(coverFile(project.workDir)).then((stat) => stat.size > 0, () => false)) return;
    if (await ownThumbReel(project)) return; // pose-thumbnail accounts (Pooja, 2026-12-08) get that instead of the ChatGPT cover
    const settings = await resolvedSettings();
    const request = await coverRequestForReel(project, undefined, log);
    if (!request) return;
    const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cover-picture'), workDir: project.workDir, requests: [request], onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
    if (!made.length) throw new Error(`no cover made: ${made.lastMessage.slice(0, 200)}`);
    await normalizeImage(request.outputPath, coverFile(project.workDir), '9:16', settings.ffmpegBin, true);
    log('cover ready');
  })().catch((error) => console.error(`Cover for ${project.id} failed:`, error)).finally(() => reelCovers.delete(project.id));
  reelCovers.set(project.id, work);
}
/** Waits for the background cover; after a restart (or if it never started) it is made now. */
async function reelCoverReady(project: Project, job: AutoJob, note?: (line: string) => void) {
  if (!reelCovers.has(project.id) && !job.finishedAt) startReelCover(project, job); // never a surprise cover on "redo the effects"
  const pending = reelCovers.get(project.id);
  if (pending) { note?.('Waiting for the cover…'); await pending; }
}

/**
 * The final step of an auto reel: B-roll (with its planned transitions), captions, the motion layer and camera moves,
 * then music and sound effects. Used by the pipeline and by "redo the effects" on a finished reel.
 */
/** As soon as the reel's own PDF exists, draw its phone-scroll clip in the background; compose finds it ready (or joins it). */
async function prewarmGuideCarousel(project: Project) {
  const own = await reelGuideFreebie(project.workDir).catch(() => null); if (!own) return;
  const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  void renderPdfScroll({ freebie: own, theme, chromeBin: await detectChromeBin(), workDir: path.join(project.workDir, 'auto') })
    .catch((error) => console.error(`PDF scroll for ${project.id} (early) failed; compose tries again:`, error));
}
/** The PDFs a reel can show: its own PDF guide first (when it made one), then the clinic's saved freebies. */
async function projectFreebies(project: Project) {
  const [own, saved] = await Promise.all([reelGuideFreebie(project.workDir), loadFreebies(projectWorkspaceId(project))]);
  return own ? [own, ...saved.filter((f) => f.keyword !== own.keyword)] : saved;
}
async function composeReel(project: Project, job: AutoJob, options: { python: string; ffmpegBin: string; scenes: BrollSceneIn[]; duration: number; captioned: boolean; note: (detail: string) => void }) {
  const { python, ffmpegBin, duration, note } = options;
  const dir = path.join(project.workDir, 'auto'); const [W, H] = reelSize(project); const words = project.transcript!.words;
  const { ranges, shots } = await editedRanges(project);
  let broll: Array<{ id: string; start: number; end: number; image?: string; video?: string; transition?: string }> = job.options.broll ? placeBroll(words, ranges, options.scenes, duration) : [];
  const motionPlan = await loadReelMotion(project.workDir);
  const workspaceId = projectWorkspaceId(project);
  const theme = await loadBrandTheme(workspaceId, await projectPack(project));
  // The clinic's free PDF scrolling on a phone while she talks about it; it replaces (or shortens) pictures there.
  const pdfAt = motionPlan ? pdfWindow(motionPlan, words, ranges, duration) : undefined;
  const freebie = pdfAt && (await projectFreebies(project)).find((item) => item.keyword === pdfAt.keyword);
  if (pdfAt && freebie) {
    note(`Showing the ${freebie.title} PDF…`);
    const video = await renderPdfScroll({ freebie, theme, chromeBin: await detectChromeBin(), workDir: dir })
      .catch((error) => { console.error(`PDF scroll for ${project.id} failed (reel made without it):`, error); return null; });
    if (video) {
      broll = broll.flatMap((scene) => {
        if (scene.end <= pdfAt.start || scene.start >= pdfAt.end) return [scene];
        if (scene.start < pdfAt.start - 1.2) return [{ ...scene, end: pdfAt.start }]; // keep the part before the PDF
        return [];
      });
      broll = [...broll, { id: 'pdf', start: pdfAt.start, end: pdfAt.end, video }].sort((a, b) => a.start - b.start);
    }
  }
  // Cartoon cut-aways (Pixar clips / stills and stick scenes): they replace any B-roll picture in their window.
  const cutaways = job.options.cutaways && !job.options.hybrid ? await loadPlacedCutaways(project) : [];
  if (cutaways.length) {
    // A picture that touches a cartoon clip moves to just after it (shortened to fit, at least 1.5 s) instead of being lost.
    broll = broll.flatMap((scene) => {
      const hit = cutaways.find((cut) => scene.start < cut.end + 0.3 && scene.end > cut.start - 0.3);
      if (!hit) return [scene];
      const start = hit.end + 0.3; const next = cutaways.find((cut) => cut.start > hit.end);
      const end = Math.min(start + (scene.end - scene.start), (next?.start ?? Infinity) - 0.3, duration - 1.5);
      return end - start >= 1.5 && !broll.some((other) => other !== scene && other.start < end && other.end > start) ? [{ ...scene, start, end }] : [];
    });
    broll = [...broll, ...cutaways.map(({ id, start, end, video, image, transition }) => ({ id, start, end, ...(video ? { video } : { image }), transition }))].sort((a, b) => a.start - b.start);
  }
  const hybrid = job.options.hybrid ? await hybridVisuals(project) : undefined;
  if(job.directorBrief) job.trace={
    beats: hybrid?.length?hybrid:overlayTimeline(broll,duration,cutaways.map(x=>x.id)),
    captions:options.captioned,captionStyle:job.captionTreatment,corrections:job.trace?.corrections||[]
  };
  // The doctor's name strip (2026-12-19). Two doctors in the account: the one in this reel, and none while that is not known (an upload nobody was picked for).
  const doctors = workspaceId ? await clinicDoctors(workspaceId) : [];
  const nameStrip = doctors.length ? (await readDoctor(project.workDir, doctors))?.nameStrip : workspaceId ? (await loadClinic(workspaceId)).nameStrip : undefined;
  const timed = motionPlan ? timeTheMotion(motionPlan, words, ranges, broll, duration, { hybrid, viewerComment: await viewerCommentOf(project), ...(nameStrip?.name && nameStrip.enabled !== false ? { doctor: nameStrip } : {}) }) : undefined;
  // The clinic's caricature end screen over her closing follow/subscribe line (nothing drawn over it; user, 2026-11-29).
  // The clinic's saved ending (caricature + name plate + her follow line) plays after the talk instead, when it has one.
  const savedEnding = await loadBrandOutro(workspaceId);
  if (savedEnding && timed) timed.mascot = undefined;
  const mascots = timed?.mascot ? await loadMascots(workspaceId) : null;
  let mascotClip = mascots ? mascots.clips.find((clip) => clip.id === timed!.mascot!.id) ?? mascots.clips.find((clip) => clip.id === mascots.fallback) : undefined;
  if (mascotClip && !mascotClip.loop && timed!.mascot!.end - timed!.mascot!.start > 5.9) mascotClip = mascots!.clips.find((clip) => clip.loop) ?? mascotClip;
  const mascot = mascotClip ? { file: mascotClip.file, start: timed!.mascot!.start, end: timed!.mascot!.end, plateFrom: mascots!.plateFrom } : null;
  let overlay: string | null = null;
  const shown = timed?.graphics.length ?? 0;
  if (timed?.graphics.length) {
    note(`Drawing ${shown} graphics…`);
    overlay = await renderMotionLayer({ theme, graphics: timed.graphics, duration, outputPath: path.join(dir, 'motion-layer.txt'), chromeBin: await detectChromeBin(), workDir: dir, ffmpegBin, onProgress: (f) => note(`Drawing graphics ${Math.round(f * 100)}%`) })
      .catch((error) => { console.error(`Motion layer for ${project.id} failed (reel made without it):`, error); return null; });
  }
  // Shots on the edited timeline (for the slow push-in); a dissolve joins two shots into one camera move.
  const shotTimes: Array<[number, number]> = []; let at = 0;
  for (const shot of shots ?? []) { const end = at + (shot.end - shot.start); const last = shotTimes.at(-1); if (shot.tail !== undefined && last) last[1] = end; else shotTimes.push([at, end]); at = end; }
  const motionFile = path.join(dir, 'motion.json');
  // Split screens need the motion layer (it draws the frame around the speaker); without it they stay plain cutaways.
  const splits = overlay ? (timed?.graphics ?? []).filter((g) => g.kind === 'split').map((g) => [g.start, g.end]) : [];
  if (!overlay) for (const scene of broll) if (timed?.transitions[scene.id] === 'split') timed.transitions[scene.id] = 'slide';
  await fs.writeFile(path.join(dir, 'broll-placed.json'), JSON.stringify({ scenes: broll.map((scene) => ({ ...scene, transition: (scene as { transition?: string }).transition ?? timed?.transitions[scene.id] ?? 'dissolve' })) }));
  const outro = savedEnding ? { video: savedEnding.video, voice: savedEnding.voice, start: duration, seconds: savedEnding.seconds } : null;
  await fs.writeFile(motionFile, JSON.stringify({ overlay, kicks: timed?.kicks ?? [], shots: shotTimes, splits, mascot, outro, noCaptions: [...(overlay ? timed?.noCaptions ?? [] : (timed?.noCaptions ?? []).filter(([a, b]) => hybrid?.some((v) => (v.kind === 'stick' || (v.kind === 'talking' && v.mode === 'split')) && v.start === a && v.end === b))),
    ...cutaways.filter((cut) => cut.kind === 'stick').map((cut) => [cut.start, cut.end])] })); // stick scenes keep their own words
  await fs.mkdir(exportsDir(project), { recursive: true });
  const output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-auto-reel.mp4`);
  // The cover (made in the background since the B-roll step) is the reel's last second, to pick as the cover frame when posting.
  await reelCoverReady(project, job, note);
  const cover = (job.options.thumbnail !== false && await fs.stat(coverFile(project.workDir)).then((stat) => stat.size > 0, () => false)) ? coverFile(project.workDir) : null;
  const total = duration + (outro?.seconds ?? 0) + (cover ? COVER_SECONDS : 0);
  note(`${broll.length} B-roll cutaways${pdfAt && broll.some((scene) => scene.video) ? ' (one is the PDF)' : ''}, camera moves${timed ? `, ${timed.kicks.length} punch-ins` : ''}${mascot ? ', caricature on the follow line' : ''}${outro ? ', the clinic ending' : ''}${cover ? ', cover at the end' : ''}…`);
  await runPython(python, AUTO_COMPOSITE_SCRIPT, [path.join(dir, 'base.mp4'), path.join(dir, 'broll-placed.json'), path.join(dir, 'broll-clips'), options.captioned ? path.join(dir, 'captions-glass.txt') : '-', String(Math.round(H * 0.651)), '-', output, String(W), String(H), previewPathFor(output), motionFile, cover ?? '-', String(COVER_SECONDS)]) // phone preview made in the same pass
    .catch(async (error) => { await Promise.all([output, previewPathFor(output)].map((file) => fs.rm(file, { force: true }))); throw error; }); // no half-written files left behind
  note('Adding music and sound effects…');
  await withTask('compose', () => soundForReel(project, ffmpegBin, total, output, timed?.sounds, mascot, true)) // music runs on under the cover
    .catch((error) => console.error(`Music and effects for ${project.id} failed (the reel keeps its voice only):`, error));
  job.coverSeconds = cover ? COVER_SECONDS : 0; job.outroSeconds = outro?.seconds ?? 0;
  job.outputPath = output; job.downloadUrl = downloadUrlFor(project, output); job.previewUrl = job.downloadUrl ? `${job.downloadUrl}?inline=1` : undefined;
  note('Making a phone preview…');
  await addPhonePreview(project, job, ffmpegBin).catch((error) => console.error(`Preview for ${project.id} failed:`, error));
  note(`${broll.length} B-roll · captions ${options.captioned ? 'on' : 'off'}${timed ? ` · ${shown} graphics · ${timed.sounds.length} sounds` : ''}`);
  return output;
}
/** The edited picture with the mastered voice (auto/base.mp4); skipped when it is newer than both inputs. */
async function muxBase(ffmpegBin: string, dir: string, force = false) {
  const [video, voice, base] = await Promise.all(['video.mp4', 'speech-master.wav', 'base.mp4'].map((name) => fs.stat(path.join(dir, name)).catch(() => null)));
  if (!force && base && video && voice && base.mtimeMs >= video.mtimeMs && base.mtimeMs >= voice.mtimeMs) return;
  if (!force && (!video || !voice)) return; // a render computer keeps them (job.heldOn) and made base.mp4 there
  await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', path.join(dir, 'video.mp4'), '-i', path.join(dir, 'speech-master.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', path.join(dir, 'base.mp4')]);
}
/**
 * The big working files a render computer kept for a reel (shots, voice tracks, frames) are sent here: after the reel
 * is made (in the background), or first when the hub or another computer needs them (a music change, trimming, a redo).
 * One send at a time per reel. Fails when that computer is off; the files stay there until it is back.
 */
const heldSends = new Map<string, Promise<void>>();
function heldFilesBack(project: Project, job: AutoJob): Promise<void> {
  const nodeId = job.heldOn; if (!nodeId) return Promise.resolve();
  const running = heldSends.get(project.id); if (running) return running;
  const send = (async () => {
    try {
      const { result } = await runOnNode(nodeId, { kind: 'send-held', projectId: project.id, payload: { folders: [projectVirtual(project)] }, include: [], writable: [projectVirtual(project)] });
      if (job.heldOn === nodeId) job.heldOn = undefined;
      const saved = await readAutoJob(project); if (saved?.heldOn === nodeId) await persistAutoJob(project, { ...saved, heldOn: undefined });
      const sent = result as { sent?: number; mb?: number } | undefined;
      console.log(`Reel ${project.id}: ${sent?.sent ?? 0} kept working files (${sent?.mb ?? 0} MB) back from ${await nodeName(nodeId)}`);
    } catch (error) {
      if (error instanceof NodeLostError) throw new Error(`${await nodeName(nodeId)} made this reel and still has its working files, but it is not answering. Turn it on and try again, or redo the reel from "Cutting".`);
      throw error;
    } finally { heldSends.delete(project.id); }
  })();
  heldSends.set(project.id, send); return send;
}
/** Thrown on a render computer after the step(s) the hub asked for (carries the results back). */
class StageHandoff { constructor(public result: unknown, public detail?: string) {} }
const projectVirtual = (project: Project) => `data/projects/${project.id}`;
/** What a render computer needs for a reel: its folder, its source clips, the account's brand files, stick faces/fonts. */
async function nodeFilesFor(project: Project) {
  const roots = localRoots(); const files = new Set<string>([projectVirtual(project)]);
  for (const source of [project.sourcePath, ...(project.clips ?? []).map((clip) => clip.sourcePath)]) {
    if (!source || path.dirname(source) === project.workDir) continue;
    const rel = path.relative(roots.data, source);
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) files.add(`data/${rel.split(path.sep).join('/')}`);
    else { const home = path.relative(roots.home, source); if (!home.startsWith('..') && !path.isAbsolute(home)) files.add(`home/${home.split(path.sep).join('/')}`); }
  }
  files.add(`config/brands/${projectWorkspaceId(project)}`);
  if ((await resolvedSettings()).musicDirector && await fs.stat(musicDir()).then(() => true, () => false)) files.add('config/music'); // copied once, then only what changed
  if (await fs.stat(path.join(project.workDir, 'stick-draft.json')).then(() => true, () => false)) files.add('repo/remotion/stick-reel/local');
  return [...files];
}
async function reelCost(project: Project) { return summarizeUsage(await readUsage(usageFile(project.workDir))); }
async function runAutoReel(project: Project, job: AutoJob) {
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const python = await resolvePythonBin(); if (!python) throw new Error('Python 3 was not found');
  const dir = path.join(project.workDir, 'auto'); await fs.mkdir(dir, { recursive: true });
  const [W, H] = reelSize(project); const portrait = H >= W;
  const pack = await projectPack(project);
  const studioMic = Boolean((await workspaceFor(projectWorkspaceId(project))).studioMic); // good mic: only level the voice
  // restore: how to get a finished stage's result back when a reel resumes after a restart.
  const tripResults = new Map<AutoStageId, { result: unknown; detail?: string; seconds?: number }>();
  const stage = async <T>(id: AutoStageId, work: (note: (detail: string) => void) => Promise<T>, restore?: () => Promise<T>): Promise<T | undefined> => {
    let item = job.stages.find((s) => s.id === id);
    if (!item) { // a reel saved before this step existed: add it before the next step
      item = { id, label: AUTO_STAGES.find(([stageId]) => stageId === id)?.[1] ?? id, state: 'pending' };
      const order = AUTO_STAGES.map(([stageId]) => stageId); const after = job.stages.findIndex((s) => order.indexOf(s.id) > order.indexOf(id));
      job.stages.splice(after < 0 ? job.stages.length : after, 0, item);
    }
    if (item.state === 'skipped') return undefined;
    if (item.state === 'done') return restore ? restore() : undefined;
    if (job.stopRequested) throw new Error('Stopped');
    const runHere = async (release: () => void): Promise<T> => {
      item.state = 'running'; const started = Date.now(); void persistAutoJob(project, job);
      try {
        const result = await withTask(id, () => work((detail) => { item.detail = detail; })).finally(release);
        item.state = 'done'; item.seconds = Math.round((Date.now() - started) / 1000);
        if (RENDER_STAGES.has(id)) await withTask(id, () => recordUsage({ kind: 'render', provider: IS_NODE ? (process.env.PRACTIREEL_NODE_NAME || os.hostname()) : 'this computer', renderSeconds: (Date.now() - started) / 1000 }));
        void persistAutoJob(project, job); return result;
      }
      catch (error) { item.state = 'failed'; item.detail = error instanceof Error ? error.message : String(error); void persistAutoJob(project, job); throw error; }
    };
    // On a render computer: run only the steps the hub sent, then hand their results back (StageHandoff) after the last.
    if (IS_NODE && job.only) {
      const only = Array.isArray(job.only) ? job.only : [job.only]; if (!only.includes(id)) return undefined;
      const result = await runHere(() => undefined);
      tripResults.set(id, { result, detail: item.detail, seconds: item.seconds });
      if (id === only[only.length - 1]) throw new StageHandoff({ trip: Object.fromEntries(tripResults) }, item.detail);
      return result;
    }
    if (!IS_NODE) await reelTurn(project, job, item);
    if (!RENDER_STAGES.has(id)) return runHere(() => undefined);
    // Render steps: one at a time per computer, on this laptop or a render computer (owner console → Computers).
    const want = job.options.miniature ? 'hub' : job.options.renderOn && job.options.renderOn !== 'default' ? job.options.renderOn : await accountRenderOn(project);
    const waitingFor = want === 'auto' || want === 'hub' ? '' : await nodeName(want);
    const lease = await renderPool.acquire(want, { prefer: job.renderNode, rank: job.startedAt, label: `${project.name} · ${item.label}`, stopped: () => Boolean(job.stopRequested), onPosition: (ahead) => {
      job.queuePosition = ahead || undefined;
      item.detail = !ahead ? undefined : waitingFor ? `Waiting for ${waitingFor} (online and free)…` : `Waiting for ${ahead} reel${ahead === 1 ? '' : 's'} ahead to finish…`;
      void persistAutoJob(project, job);
    } });
    job.queuePosition = undefined;
    // One trip for captions + the final step, and big files kept there, only on a render computer that knows how
    // (an older app there, during an update, gets one step and sends everything back as before).
    const newNode = lease.slot !== 'hub' && Boolean(nodeInfo(lease.slot)?.oneTrip);
    const trip = newNode ? renderTrip(job, id) : [id];
    // Working files another computer still holds must be here first (not for the cutting step: it makes them again).
    if (job.heldOn && lease.slot !== job.heldOn) {
      if (trip.includes('edit')) job.heldOn = undefined;
      else await heldFilesBack(project, job).catch((error) => { lease.release(); throw error; });
    }
    if (lease.slot === 'hub') { job.renderNode = 'hub'; return runHere(lease.release); }
    const name = await nodeName(lease.slot); job.renderNode = lease.slot;
    item.state = 'running'; item.detail = `On ${name}…`; const started = Date.now(); void persistAutoJob(project, job);
    const abort = new AbortController(); const stopWatch = setInterval(() => { if (job.stopRequested) abort.abort(); }, 1000);
    try {
      const sent = { ...job, review: undefined, cost: undefined, only: newNode ? trip : id }; // an older app reads one step id
      for (const other of trip) { const step = job.stages.find((s) => s.id === other); if (step && step !== item) { step.state = 'running'; step.detail = `On ${name}…`; } }
      const { result, timing } = await runOnNode(lease.slot, { kind: 'auto-stage', projectId: project.id, payload: { job: sent, workspace: await workspaceFor(projectWorkspaceId(project)) }, include: await nodeFilesFor(project), writable: [projectVirtual(project)], skipDown: newNode ? remadeBy(trip, job.heldOn === lease.slot) : undefined, holdUp: newNode },
        { signal: abort.signal, onUpdate: (detail) => { if (detail) item.detail = `${name}: ${detail}`; } }).finally(() => { clearInterval(stopWatch); lease.release(); });
      const back = result as { result: unknown; patch: Partial<AutoJob>; detail?: string };
      Object.assign(job, back.patch ?? {});
      await rememberReelMusic(project);
      // Several steps in one trip: each gets its own result, time and note; the copying shows on the first one.
      const parts = (back.result as { trip?: Record<string, { result: unknown; detail?: string; seconds?: number }> } | undefined)?.trip;
      const files = timing ? ` · files ${timing.copy + timing.send} s${timing.held ? ', rest sent later' : ''}` : '';
      if (parts) for (const other of trip) {
        const step = job.stages.find((s) => s.id === other); const part = parts[other]; if (!step || !part) continue;
        step.state = 'done'; step.seconds = part.seconds; step.detail = `${part.detail ? `${part.detail} · ` : ''}on ${name}`;
      }
      item.state = 'done'; item.seconds = Math.round((Date.now() - started) / 1000);
      item.detail = `${parts?.[id]?.detail ?? back.detail ?? 'Made'} · on ${name}${files}`;
      if (timing?.held) job.heldOn = lease.slot;
      if (timing) console.log(`Reel ${project.id}: ${trip.join('+')} on ${name}: copy ${timing.copy} s (${timing.copiedMb} MB), work ${timing.work} s, send ${timing.send} s (${timing.sentMb} MB), ${timing.held} files kept there`);
      void persistAutoJob(project, job);
      // The reel is made: the kept working files come here in the background (music changes, trimming, redo need them).
      if (trip.includes('compose') && job.heldOn) void heldFilesBack(project, job).catch((error) => console.error(`Reel ${project.id}: working files not back yet:`, error instanceof Error ? error.message : error));
      return (parts ? parts[id]?.result : back.result) as T;
    } catch (error) {
      for (const other of trip) { const step = job.stages.find((s) => s.id === other); if (step && step !== item && step.state === 'running') { step.state = 'pending'; step.detail = undefined; } }
      if (error instanceof NodeLostError && !job.stopRequested && (want === 'auto')) { // the render computer went away: do it here instead
        console.error(`Reel ${project.id}: ${error.message} Rendering ${id} on this laptop.`); job.renderNode = 'hub';
        const local = await renderPool.acquire('hub', { label: `${project.name} · ${item.label}`, stopped: () => Boolean(job.stopRequested) });
        return runHere(local.release);
      }
      item.state = 'failed'; item.detail = job.stopRequested ? 'Stopped' : error instanceof Error ? error.message : String(error); void persistAutoJob(project, job); throw error;
    }
  };
  if (job.options.miniature) return runMiniatureReel(project, job, stage);
  await stage('audio', async (note) => { await ensureAnalysisAudio(project); note(`${Math.round(project.media.duration)} s of audio`); });
  await stage('transcribe', async (note) => {
    const t = await transcribeProject(project);
    // Exact word timing failed (owner, 2026-12-17: it only went to the log): the reel screen asks for a look at the cuts and pictures.
    const failed = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((text) => (JSON.parse(text) as { alignFailed?: string }).alignFailed, () => undefined);
    job.warnings = (job.warnings ?? []).filter((w) => !w.startsWith(TIMING_WARNING));
    if (failed) job.warnings.push(`${TIMING_WARNING} Watch it before it posts: cuts and pictures may be a little early or late.`);
    note(`${t.words.length} words${failed ? ' · exact word timing failed' : ''}`);
  });
  await stage('clean', async (note) => { const r = await cleanProject(project, 'aggressive', job.options.targetDurationSec); job.sourceSeconds = r.sourceSeconds; note(`${r.sourceSeconds} s → ${r.keptSeconds} s`); });
  // "Also make a PDF guide": the PDF the reel promises, written from the kept talk and laid out as a field manual
  // (server/reel-guide.ts). Saved as the reel's freebie: the motion plan finds where she talks about it and the reel
  // shows it scrolling on a phone there; the app offers it to download and share.
  // Only the motion plan and compose read it, so it is made in the background (hybrid reels: from the transcript, while
  // the director, pictures and cut run; camera reels: after the review, while B-roll and the cut run) and waited for
  // before the motion plan. 2026-12-07: run in line it held every reel up ~3 min.
  let guideRun: Promise<unknown> = Promise.resolve();
  const startReelGuide = (talkWords: Word[]) => {
    if (!job.options.guide) return;
    guideRun = stage('guide', async (note) => {
    const kept = project.edl?.keepRanges ? keptWords(talkWords, project.edl.keepRanges).list : talkWords;
    // "auto": only when the talk asks for a comment to get something (owner's and Jithu's reels).
    if (job.options.guide === 'auto' && !promisesFreebie(kept.map((w) => w.text).join(' '))) { note('The talk does not promise a PDF for a comment, so none was made.'); return; }
    note('Writing the complete steps for your PDF (checking the app menus on the web)…');
    const chromeBin = await detectChromeBin(); if (!chromeBin) throw new Error('Chrome was not found, so the PDF could not be made.');
    const { author, instagram } = await guideSigner(project);
    const directorNotes = directorNotesPrompt(await loadDirectorNotes(project.workDir)) || undefined; const english = await englishAccount(project);
    const made = await withTask('pdf guide', () => makeReelGuide({ textConfig: settings, choice: stepText(settings, 'reel-guide'), workDir: project.workDir, chromeBin,
      talk: kept.map((w) => w.text).join(' '), title: project.name, author, directorNotes, instagram, english }));
    job.guideUrl = `/api/projects/${encodeURIComponent(project.id)}/guide.pdf?v=${Date.now()}`;
    note(`"${made.guide.title}" · ${made.guide.steps.length} steps${made.guide.prompt.text ? ' + prompt' : ''} · comment "${made.guide.keyword}"`);
  }).then(() => prewarmGuideCarousel(project));
    guideRun.catch(() => undefined); // a failure is thrown where the run waits for it (before the motion plan)
  };
  const voiceHybrid = Boolean(job.options.hybrid && !job.options.cameraFace);
  if (voiceHybrid) startReelGuide(project.transcript!.words);
  if (voiceHybrid) await hybridStages(project, job, stage, dir);
  let words = project.transcript!.words;
  await stage('review', async (note) => {
    // Pause: show the cleaned transcript; the owner keeps/removes sentences, writes notes for the AI or reorders clips.
    for (;;) {
      const keepRanges = project.edl!.keepRanges;
      const clips = clipSections(words, syncProjectTimeline(project)).map((section) => ({ id: section.id, name: section.name, seconds: section.seconds, firstWordId: words[section.first].id, lastWordId: words[section.last].id }));
      job.review = { words: words.map(({ id, text, start, end }) => ({ id, text, start, end })), keepRanges, keptSeconds: Math.round(keptDuration(words, keepRanges) * 10) / 10, sourceSeconds: Math.round((words.at(-1)!.end - words[0].start) * 10) / 10, clips: clips.length > 1 ? clips : undefined,
        orderNotes: clips.length > 1 ? (project.edl!.notes ?? []).filter((n) => /^Order:|was put back/.test(n)) : undefined };
      job.review.flags = findClaims(job.review.words, pack.risky, pack.category);
      job.state = 'review'; note('Waiting for you to check the transcript'); void persistAutoJob(project, job);
      void notify(projectWorkspaceId(project), { title: 'Your turn: check the talk', body: `${project.name}: see what stays before the reel is made.`, url: `/#reel-${project.id}`, tag: `reel-${project.id}` });
      const decision = await new Promise<ReviewDecision>((resolve) => reviewWaiters.set(project.id, resolve));
      reviewWaiters.delete(project.id); job.state = 'running';
      if (decision.action === 'stop') { job.review = undefined; throw new Error('Stopped'); }
      if (decision.action === 'reorder' && decision.clipIds) {
        job.review = { ...job.review, redoing: true }; note('New clip order: cutting the talk again…');
        await reorderClipsKeepingTranscript(project, decision.clipIds); await ensureAnalysisAudio(project);
        words = project.transcript!.words;
        await cleanProject(project, 'aggressive', job.options.targetDurationSec);
        job.sourceSeconds = Math.round((words.at(-1)!.end - words[0].start) * 10) / 10;
        continue;
      }
      if (decision.action === 'redo') {
        job.review = { ...job.review, notes: decision.notes, redoing: true }; note('Re-cleaning with your notes…');
        await cleanProject(project, 'aggressive', job.options.targetDurationSec, { notes: decision.notes ?? '', previous: keepRanges });
        continue;
      }
      if (decision.keepRanges) {
        project.edl = { ...validateEdl(words, { keepRanges: decision.keepRanges, notes: project.edl!.notes }) };
        await invalidateBroll(project); await Promise.all([atomicWriteJson(path.join(project.workDir, 'edl.json'), project.edl), touchProject(project)]);
      }
      note(`Approved · ${Math.round(keptDuration(words, project.edl!.keepRanges))} s kept`); job.review = undefined; return;
    }
  });
  // "Narration + clips": Gemini edits her clips over the kept voice-over; the result becomes the reel's base video (server/montage.ts).
  if (job.options.montage) await stage('montage', async (note) => {
    note('Gemini is watching your clips and editing them to your voice…');
    const director = await loadDirectorNotes(project.workDir);
    const items: MontageItem[] = (director?.pictures ?? []).filter((p) => p.kind === 'video' || p.fromStart).map((p) => ({ id: p.id, kind: p.kind === 'video' ? 'video' : 'image', file: p.file, name: p.name, note: p.note, seconds: p.seconds }));
    if (!items.length) throw new Error('No clips or photos for this voice-over. Start it again and add some.');
    const montageFile = path.join(dir, 'montage.json');
    const before = await fs.readFile(montageFile, 'utf8').then((t) => JSON.parse(t) as { narration: string }).catch(() => null);
    const narration = before?.narration ?? projectClips(project)[0].sourcePath; // the black narration video; kept for redos
    const { list: kept } = keptWords(words, project.edl?.keepRanges);
    const shots = await planMontage({ items, kept: kept.map(({ id, text, start, end }) => ({ id, text, start, end })), directions: director?.notes ?? '', ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', workDir: dir, onLine: note });
    const narrationSeconds = (await probe(narration)).duration;
    const placed = placeShots(shots, kept, words, narrationSeconds);
    if (!placed.length) throw new Error('The clips could not be put on your voice-over.');
    await fs.writeFile(montageFile, JSON.stringify({ narration, shots: placed }, null, 2));
    const source = await renderMontage({ shots: placed, items, narration, ffmpegBin: settings.ffmpegBin!, outDir: path.join(project.workDir, 'montage'), onLine: note });
    const media = await probe(source); const clip = projectClips(project)[0];
    clip.sourcePath = source; clip.sourceName = 'your clips + voice-over'; clip.media = { ...clip.media, ...media };
    project.clips = [clip]; project.sourcePath = source; syncProjectTimeline(project); await touchProject(project);
    const matches = placed.filter((s) => s.strength === 'match').length;
    note(`${placed.length} shots from ${new Set(placed.map((s) => s.itemId)).size} clips · ${matches} show exactly what you say`);
  });
  if (!voiceHybrid) startReelGuide(words);
  // "Face + pictures" camera reels: after her check, the face + voice director on her cut recording (no Pixar, no B-roll plan).
  let talk: CameraTalk | undefined;
  if (job.options.cameraFace && job.options.hybrid) {
    const directing = job.stages.find((item) => item.id === 'hybrid-plan');
    const say = (line: string) => { if (directing && directing.state !== 'done') { directing.state = 'running'; directing.detail = line; void persistAutoJob(project, job); } };
    talk = await cameraTalk(project, python, W, H, studioMic, say);
    await hybridStages(project, job, stage, dir, talk);
  }
  // Cartoon cut-aways (camera reels, accounts with the switch on): the director picks the moments on the kept talk,
  // then the Pixar clips are made in the background while B-roll and the cut happen (server/cutaways.ts).
  let cutPlan: CutawayPlan | null = null;
  if (job.options.cutaways && !job.options.hybrid) {
    await stage('cutaway-plan', async (note) => {
      note('Choosing the Pixar and stick moments…');
      await fs.rm(cutawayDir(project), { recursive: true, force: true }); // a new plan: never reuse an old plan's pictures (ids repeat)
      const clinic = await loadClinic(projectWorkspaceId(project)).catch(() => null);
      const own = await guardedParts(project, job, words, project.edl?.keepRanges, note);
      const ownNote = own.length ? `HER OWN VIDEOS PLAY ON THESE LINES: put no cartoon there (these lines are clear, picture false):\n${partLines(own, words).join('\n')}` : '';
      const directed = [directorNotesPrompt(await loadDirectorNotes(project.workDir)), ownNote].filter(Boolean).join('\n\n');
      cutPlan = await planCutaways({ textConfig: settings, choice: stepText(settings, 'cutaway-plan'), workDir: dir, words, keepRanges: project.edl?.keepRanges, switches: job.options.cutaways!,
        cast: await loadCast(projectWorkspaceId(project)), field: pack.label, doctor: clinic?.doctorName, onLine: note, notes: directed || undefined });
      if (own.length) { // her videos win over cartoons, whatever the director wrote
        const spans = own.map((p) => partSpan(p, words)); const sources = beatSourceSpans(cutPlan, words);
        const before = cutPlan.beats.length; cutPlan.beats = cutPlan.beats.filter((_, i) => !spans.some((s) => sources[i].start < s.end - 0.05 && sources[i].end > s.start + 0.05));
        if (cutPlan.beats.length !== before) await saveCutawayPlan(dir, cutPlan);
      }
      const pixar = cutPlan.beats.filter((b) => b.kind === 'pixar'); const seconds = pixar.reduce((n, b) => n + b.end - b.start, 0);
      note(`${pixar.length} Pixar moments (${Math.round((seconds / Math.max(1, cutPlan.keptSeconds)) * 100)}%) · ${cutPlan.beats.length - pixar.length} stick`);
    }, async () => { cutPlan = await loadCutawayPlan(dir); });
    if (cutPlan) void startPixarClips(project, job); // runs alongside the next steps; the "cutaways" step waits for it
  }
  let plan: BrollPlan | undefined;
  await stage('broll-plan', async (note) => {
    const director = await loadDirectorNotes(project.workDir);
    const pictureNotes = director && job.options.montage ? { ...director, pictures: director.pictures.filter((p) => !p.fromStart) } : director; // a voice-over reel's photos are in its base video
    const creatorNotes = directorNotesPrompt(pictureNotes, 'The creator\'s OWN pictures: make one story beat for EACH of them, placed on the words its WHERE names, and start that beat\'s title with the picture id and a colon (e.g. "P1: …"). The picture itself is used as is; still write the beat fields.');
    if (director) note('Following your notes for the director…');
    // Cartoon clips already cover some lines: plan the clinic pictures only where she is on camera, at the usual rate
    // over that time, at least 3 (owner, 2026-12-04: a reel with Pixar clips lost all its B-roll to the overlap).
    const cartoon = cutPlan ? cartoonBrollNotes(cutPlan, words) : null;
    const own = await guardedParts(project, job, words, project.edl?.keepRanges, note);
    const ownNotes = own.length ? ['HER OWN VIDEOS ALREADY COVER THESE LINES. Never put a B-roll beat on any of these words; plan pictures for the other lines:', ...partLines(own, words)].join('\n') : '';
    const brollNotes = [creatorNotes, cartoon?.notes, ownNotes].filter(Boolean).join('\n\n') || undefined;
    const share = brollShareSettings(job.options.brollShare); // "How much B-roll" (unset: about 30%)
    if (job.options.brollShare) note(`B-roll on about ${Math.round(job.options.brollShare)}% of the reel`);
    plan = await createBrollPlan({ creatorNotes: brollNotes, textConfig: settings, workDir: project.workDir, words, keepRanges: project.edl?.keepRanges, orientation: portrait ? 'portrait' : 'landscape',
      settings: { workflowMode: 'cleaned-video', provider: job.options.imageProvider === 'chatgpt' ? 'chatgpt-browser' : 'gemini', planningProvider: stepText(settings, 'broll-plan').provider, planningModel: stepText(settings, 'broll-plan').model, planningEffort: stepText(settings, 'broll-plan').effort,
        artDirection: pack.artDirection, nicheCategory: pack.category, minSceneDuration: share.minSceneDuration, maxSceneDuration: share.maxSceneDuration, aspectRatio: portrait ? '9:16' : '16:9',
        ...(cartoon ? { countMode: 'exact' as const, targetCount: Math.max(1, Math.round(cartoon.count * share.imagesPerMinute / 6)) } : { countMode: 'per-minute' as const, imagesPerMinute: share.imagesPerMinute }) } });
    if (directorImages(pictureNotes).length) await useDirectorPictures(project, plan, pictureNotes!, settings.ffmpegBin);
    if (cutPlan) { // no pictures that would land under a Pixar or stick cut-away
      const spans = beatSourceSpans(cutPlan, words); const before = plan.scenes.length;
      plan.scenes = plan.scenes.filter((scene) => /^P\d+:/.test(scene.title ?? '') || !spans.some((span) => scene.sourceStart < span.end && scene.sourceEnd > span.start));
      if (plan.scenes.length !== before) await saveBrollPlan(project.workDir, plan);
    }
    if (own.length) { // her video parts: cut to 1080x1920 and put on their words; AI pictures there make way
      const spans = own.map((p) => partSpan(p, words));
      plan.scenes = plan.scenes.filter((scene) => !spans.some((span) => scene.sourceStart < span.end - 0.05 && scene.sourceEnd > span.start + 0.05));
      const videos = new Map(job.options.montage ? [] : directorVideos(await loadDirectorNotes(project.workDir)).map((v) => [v.id, v])); // a voice-over reel's clips are already the base video
      for (const [i, part] of own.entries()) {
        const video = videos.get(part.videoId); if (!video) continue;
        try {
          const cut = await cutOwnVideoPart(settings.ffmpegBin!, { id: video.id, file: video.file, name: video.name, note: video.note, seconds: video.seconds ?? 0 }, part, path.join(dir, 'own-videos'));
          plan.scenes.push({ id: `own-${part.videoId.toLowerCase()}-${i + 1}`, title: `${part.videoId}: ${part.shows || video.name}`, startWordId: part.startWordId, endWordId: part.endWordId,
            sourceStart: spans[i].start, sourceEnd: spans[i].end, narration: '', visualIntent: part.shows, shotType: 'own video', imagePrompt: '', enabled: true,
            imageFile: cut.still, imageStatus: 'ready', provider: 'manual', own: { video: cut.clip, seconds: cut.seconds, from: part.videoId } });
        } catch (error) { note(`${part.videoId}: could not cut that part (${error instanceof Error ? error.message.slice(0, 100) : error})`); }
      }
      plan.scenes.sort((a, b) => a.sourceStart - b.sourceStart); await saveBrollPlan(project.workDir, plan);
      if (!job.options.montage) note(`${own.length} part${own.length === 1 ? '' : 's'} of your videos placed`);
    }
    brollPlans.set(project.id, plan); note(`${plan.scenes.length} moments`);
  }, async () => { plan = await loadBrollPlan(project.workDir) ?? undefined; if (plan) brollPlans.set(project.id, plan); });
  await stage('broll-images', async (note) => {
    if (!plan) return;
    if (!plan.scenes.length) return void note('No pictures needed');
    const config = { openAiApiKey: settings.openAiApiKey, openAiModel: settings.openAiImageModel, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiImageModel, grokBin: settings.grokBin, grokModel: settings.grokModel, grokVideoModel: settings.grokVideoModel, codexBin: settings.codexBin, codexModel: settings.codexModel, claudeBin: settings.claudeBin, ffmpegBin: settings.ffmpegBin, picturesEngine: imageRoute(settings, 'broll-pictures').engine, pictureRoute: imageRoute(settings, 'broll-pictures') };
    if (job.options.imageProvider === 'chatgpt') {
      // The cover is made on its own, in the background (owner, 2026-12-03): the reel goes on as soon as the scene
      // pictures are ready, and the cover only has to be there when the final video is put together.
      startReelCover(project, job);
      note(`Codex image gen · ${plan.scenes.length} pictures (cover in the background)…`);
      // A failed picture step should not throw away the whole reel: keep going without B-roll and say why.
      const made = await generateBrollImagesWithChatGpt({ config, workDir: project.workDir, plan, sceneIds: plan.scenes.filter((scene) => scene.imageStatus !== 'ready').map((scene) => scene.id), onLine: (text) => note(text) })
        .catch((error) => { note(`Pictures failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 400)); return null; });
      if (!made) { brollPlans.set(project.id, plan); return; }
      brollPlans.set(project.id, plan); note(`${made.length} / ${plan.scenes.length} pictures`); return;
    }
    // After a restart, pictures that were already made are kept.
    let done = plan.scenes.filter((scene) => scene.imageStatus === 'ready').length; let failed = 0; const queue = plan.scenes.filter((scene) => scene.imageStatus !== 'ready');
    const workers = 3; // Gemini images in parallel (ChatGPT returned above)
    note(`0 / ${queue.length}`);
    await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, async () => {
      for (let scene = queue.shift(); scene; scene = queue.shift()) {
        if (job.stopRequested) return;
        try { await generateBrollImage({ workDir: project.workDir, plan: plan!, sceneId: scene.id, config }); done += 1; } catch { failed += 1; }
        note(`${done} / ${plan!.scenes.length}${failed ? ` · ${failed} failed (skipped)` : ''}`);
      }
    }));
    brollPlans.set(project.id, plan);
  });
  // Cleaner, louder voice (DeepFilterNet, local) for a real recording only (owner, 2026-12-14: part of the cutting step,
  // so a render computer does it in the same trip instead of the hub's slow processor after the files came back): camera talking videos and face + pictures.
  // AI voices (face + voice reels) are already clean and are left as they are; "Good mic" accounts only get levelled.
  // The plain voice stays if cleaning fails, and the reel's cutting step says so (it only went to the log before, 2026-12-12).
  const cleanVoice = async () => {
  if (settings.voiceIsolation && !studioMic && !voiceHybrid) {
    const editItem = job.stages.find((s) => s.id === 'edit');
    const say = (text: string) => { if (editItem) { editItem.detail = `${(editItem.detail ?? '').replace(/ · voice (cleaned|not cleaned).*$/, '')} · ${text}`; void persistAutoJob(project, job); } };
    await withTask('voice', () => isolateReelVoice({ ffmpegBin: settings.ffmpegBin!, autoDir: dir, log: (line) => console.log(`[voice ${project.id}] ${line}`) }))
      .then(() => say('voice cleaned'), (error) => {
        console.error(`Voice isolation for ${project.id} failed (reel keeps the plain voice):`, error);
        say(`voice not cleaned (${(error instanceof Error ? error.message : String(error)).slice(0, 80)})`);
      });
  }
  };
  const edited = await stage('edit', async (note) => {
    if (job.options.hybrid) { const result = await buildHybridBase(project, dir, python, settings.ffmpegBin!, W, H, note, job.options.hybrid, talk ?? (job.options.cameraFace ? await cameraTalk(project, python, W, H, studioMic, note) : undefined)); job.finalSeconds = result.duration; await cleanVoice(); await muxBase(settings.ffmpegBin!, dir); return result; }
    // ElevenLabs-timed words are exact: the cutter cuts on them instead of hunting for quiet (see server/stt.ts).
    const aligned = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((text) => JSON.parse(text).aligned === 'elevenlabs', () => false);
    await fs.writeFile(path.join(dir, 'words.json'), JSON.stringify({ words, aligned }));
    // Kept passages in play order: her follow/subscribe line goes last when she recorded it before the closing ask, or is
    // left out when the clinic has a saved ending (brand-outro.ts: the caricature + her follow line, after every reel).
    const savedEnding = await loadBrandOutro(projectWorkspaceId(project));
    await fs.writeFile(path.join(dir, 'keep.json'), JSON.stringify({ keep: followAskLast(words, keepIndexRanges(words, project.edl!.keepRanges), savedEnding && !savedEnding.voiceless ? 'drop' : 'last') }));
    // Every clip with its place on the project timeline, its own analysis audio and its own colour conversion.
    const clips = syncProjectTimeline(project).map((clip) => ({ path: clip.sourcePath, start: clip.timelineStart, end: clip.timelineEnd, audio: clip.audioPath ?? '', color: colorVideoFilter(clip.media, false) }));
    await fs.writeFile(path.join(dir, 'clips.json'), JSON.stringify(clips));
    note(clips.length > 1 ? `Cutting and grading shots from ${clips.length} clips…` : 'Cutting and grading shots…');
    const result = await runPython(python, AUTO_EDIT_SCRIPT, [path.join(dir, 'clips.json'), path.join(dir, 'words.json'), path.join(dir, 'keep.json'), dir, String(W), String(H), '-', '1.07', studioMic ? 'studio' : 'full']);
    await muxBase(settings.ffmpegBin!, dir, true); // picture + mastered voice, the input of the later steps (made here so a render computer sends it back)
    job.finalSeconds = result.duration; note(`${result.clips > 1 ? `${result.clips} clips · ` : ''}${result.cuts} cuts · ${result.shots} shots · ${Math.round(result.duration)} s`);
    await cleanVoice(); await muxBase(settings.ffmpegBin!, dir); // the cleaned voice into base.mp4
    return result as { duration: number };
  }, async () => ({ duration: job.finalSeconds! }));
  const duration = edited!.duration;
  if (!job.heldOn) await muxBase(settings.ffmpegBin, dir); // made in the edit step; again only for reels cut before that (and after voice isolation)
  if (job.options.cutaways && !job.options.hybrid) {
    await stage('cutaways', async (note) => { note(await finishCutaways(project, job, duration, W, H, note)); })
      .catch((error) => { if (job.stopRequested) throw error; console.error(`Cut-aways for ${project.id} failed (reel made without them):`, error); });
  }
  await guideRun; // the motion plan shows the PDF where she talks about it
  await stage('motion', async (note) => {
    note('Planning titles, punch boxes, camera moves and sounds…');
    const motion = await planMotionForReel(project, job, brollScenesIn(plan), duration);
    note(`${motion.punches.length} punch boxes · ${motion.kicks.length} camera kicks${motion.cta ? ' · call to action' : ''}`);
  }).catch((error) => { if (job.stopRequested) throw error; console.error(`Motion plan for ${project.id} failed (reel made without it):`, error); });
  const captionFile = path.join(dir, 'captions-glass.txt'); // timed list of caption images (see renderCaptionLayer)
  const drawCaptions = async (note: (detail: string) => void) => {
    const editedWords = JSON.parse(await fs.readFile(path.join(dir, 'edited-words.json'), 'utf8')).words as CaptionWordIn[];
    const phrases = stylePhrases(buildCaptionPhrases(editedWords, duration),job.directorBrief?.controls.captionStyle);
    job.captionTreatment=job.directorBrief?.controls.captionStyle;
    await renderCaptionLayer({ look: packLook(pack), phrases, duration, outputPath: captionFile, chromeBin: await detectChromeBin(), workDir: dir, onProgress: (f) => note(`${Math.round(f * 100)}%`) });
    note(`${phrases.length} phrases`); return true;
  };
  // Done before: the list is used as it is. A cleaned reel brought back from R2 has the list but not its images (they
  // are not kept in R2), so they are drawn again rather than making the reel without captions.
  const captioned = await stage('captions', drawCaptions, async () => {
    if (job.directorBrief?.controls.captionStyle && job.captionTreatment!==job.directorBrief.controls.captionStyle) return drawCaptions(()=>undefined);
    if (await captionsReady(captionFile)) return true;
    if (!(await fs.stat(captionFile).then(() => true, () => false))) return undefined;
    return drawCaptions(() => undefined);
  });
  await stage('compose', async (note) => {
    let withCaptions=Boolean(captioned);
    if(job.directorBrief?.controls.captionStyle && job.options.captions && (!withCaptions || !(await captionsReady(captionFile)))) {
      if(job.trace?.corrections.includes('caption layer')) throw new Error('Caption repair exhausted. Check the reel.');
      job.trace={beats:[],captions:false,corrections:['caption layer']};
      withCaptions=await drawCaptions(note);
      if(!await captionsReady(captionFile)) throw new Error('Caption assets unavailable after repair.');
    }
    await composeReel(project, job, { python, ffmpegBin: settings.ffmpegBin!, scenes: brollScenesIn(plan), duration, captioned: withCaptions, note });
  });
  // The reel is done; a failed thumbnail/caption must not throw it away (it can be remade from the reel screen).
  await stage('package', async (note) => {
    note('Picking a cover frame and writing the caption…');
    // The owner's own AI reels also get a pose thumbnail with a Manglish headline (like Jithu's), made in the background.
    const ownThumb = (job.options.thumbnail !== false || job.options.hybrid) && await ownThumbReel(project) && !(await loadStickThumb(project))?.url;
    // Camera reels make their cover photo from the package's frames, so after the package.
    const fromFrames = ownThumb && await cameraCoverReel(project);
    if (ownThumb && !fromFrames) await writeStickThumb(project).catch((error) => console.error(`[thumb] ${project.id}:`, error));
    await makeReelPackage(project, job, job.feedback ? `The creator's comment on the reel (follow it for the cover and caption): ${job.feedback}` : undefined);
    if (fromFrames) await writeStickThumb(project).catch((error) => console.error(`[thumb] ${project.id}:`, error));
    note(job.options.thumbnail === false ? 'Post caption ready' : 'Thumbnail and post caption ready');
  }).catch((error) => { if (job.stopRequested) throw error; });
  await applyDefaultSpeed(project, job, job.speed); // the speed it had before a redo, else the account's (owner console; Ananthu 1.15x, others 1x)
}

const thumbDir = (project: Project) => path.join(project.workDir, 'auto', 'thumb');
const frameUrl = (project: Project, n: number) => `/api/projects/${project.id}/auto/frames/${n}?v=${Date.now()}`;
/** The caption writer's answer. An English account: asked once more if Malayalam came back, then checked (owner, 2026-12-25). */
async function writeCaptionText<T extends { caption: string; hashtags: string[] }>(project: Project, english: boolean, notes: string | undefined, ask: (notes?: string) => Promise<unknown>, clean: (raw: unknown) => T): Promise<T> {
  // The account's own description rules (brands/<id>/hashtags.json; owner, 2026-12-31): its hashtags first, up to
  // Instagram's limit, and its search phrases worked into a long description; caption + tags within 2,200 characters.
  const account = projectWorkspaceId(project); const rules = await postRules(account);
  const seo = keywordNote(rules, rules.keywords.length ? await loadClinic(account) : {}, project.id);
  const asked = [notes, seo].filter(Boolean).join('\n\n') || undefined;
  const tagged = async (text: T) => { const hashtags = await accountHashtags(account, text.hashtags); return { ...text, hashtags, caption: fitCaption(text.caption, hashtagLine(hashtags)) }; };
  let text = clean(await ask(asked));
  if (!english || /malayalam|[\u0D00-\u0D7F]/i.test(notes ?? '')) return tagged(text); // the owner's own request wins
  if (hasMalayalam(text)) text = clean(await ask([asked, 'Your last answer had Malayalam in it. Write everything in English only.'].filter(Boolean).join('\n')));
  return tagged(englishOnly(text));
}
type StageRunner = <T>(id: AutoStageId, work: (note: (detail: string) => void) => Promise<T>, restore?: () => Promise<T>) => Promise<T | undefined>;
const miniatureDir = (project: Project) => path.join(project.workDir, 'mini');
async function miniatureTools(project: Project, note: (detail: string) => void): Promise<MiniatureTools> {
  const settings = await resolvedSettings(); const python = await cutoutPython(); const dir = miniatureDir(project); await fs.mkdir(dir, { recursive: true });
  if (!settings.elevenLabsApiKey || !settings.geminiApiKey) throw new Error('Miniature stories need the ElevenLabs and Gemini keys (Settings).');
  return { elevenLabsKey: settings.elevenLabsApiKey, geminiKey: settings.geminiApiKey, ffmpegBin: settings.ffmpegBin!, chromeBin: await detectChromeBin(), python, account: projectWorkspaceId(project), project: project.id, music: settings.musicDirector, signal: reelAborts.get(project.id)?.signal, say: note,
    ask: (task, prompt, schema) => generateStructuredText({ choice: stepText(settings, task === 'plan' ? 'hybrid-plan' : 'package'), config: settings, workDir: dir, outputName: `mini-${task}`, prompt, schema }),
    look: async (prompt, image, schema) => { const copy = path.join(dir, `look-${path.basename(image)}`); await fs.copyFile(image, copy); try { return await generateStructuredText({ choice: { provider: 'gemini', model: 'gemini-3.8-flash' }, config: settings, workDir: dir, outputName: `look-${path.basename(image, '.png')}`, prompt, schema, images: [copy] }); } finally { await fs.rm(copy, { force: true }); } },
    // Its own words go to Codex as they are: the usual wrapper asks for photorealism.
    images: async (requests) => (await generateImagesCodexFirst({ ...imageRoute(settings, 'hybrid-pictures'), workDir: dir, onLine: (line) => console.log(`[miniature ${project.id}] ${line}`), codex: { codexBin: settings.codexBin }, order: ['codex'],
      requests: requests.map((q) => ({ id: q.id, prompt: q.prompt, aspect: '9:16' as const, outputPath: q.outputPath, references: q.references })),
      makeCodex: async (q) => { await generateWithAgentCli('codex-cli', q.prompt, { codexBin: settings.codexBin } as ImageProviderConfig, dir, q.outputPath, q.references ?? []); } })).map((q) => q.id),
    align: async (audio, text) => (await alignKnownScript(audio, text, { apiKey: settings.elevenLabsApiKey!, ffmpegBin: settings.ffmpegBin!, workDir: dir })).words,
    heavy: (label, work) => cpuWork(label, 'all', work) };
}
/** rembg lives in its own Python (scripts set it up on this server); the plain one is enough where it is installed there. */
async function cutoutPython() {
  const own = path.join(os.homedir(), '.video-cleaner', 'rembg-venv', 'bin', 'python');
  if (await fs.access(own).then(() => true, () => false)) return own;
  const python = await resolvePythonBin(); if (!python) throw new Error('Python 3 was not found'); return python;
}
/** A miniature story (server/miniature.ts), step by step; its voices become the reel's recording. */
async function runMiniatureReel(project: Project, job: AutoJob, stage: StageRunner) {
  const dir = miniatureDir(project); const script = job.options.miniature!.script; const settings = await resolvedSettings();
  const make = async (note: (detail: string) => void, until?: MiniStep) => { const result = await makeMiniature(dir, project.name, script, await miniatureTools(project, note), undefined, until); if (job.stopRequested) throw new Error('Stopped'); return result; };
  await stage('audio', async (note) => {
    await make(note, 'voices'); const said = JSON.parse(await fs.readFile(path.join(dir, 'words.json'), 'utf8')) as Array<{ text: string; start: number; end: number }>;
    const words = said.map((word, i) => ({ id: `w${String(i + 1).padStart(6, '0')}`, text: word.text, start: word.start, end: word.end })); const voice = path.join(project.workDir, 'voice.m4a');
    await run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', '-i', path.join(dir, 'voice.wav'), '-c:a', 'aac', '-b:a', '160k', '-f', 'mp4', `${voice}.part`], undefined, 60_000); await fs.rename(`${voice}.part`, voice);
    const { duration } = JSON.parse(await fs.readFile(path.join(dir, 'place.json'), 'utf8')) as { duration: number };
    project.media.duration = duration; for (const clip of project.clips ?? []) { clip.media.duration = duration; clip.timelineEnd = duration; }
    project.transcript = { ...project.transcript, text: words.map((word) => word.text).join(' '), words } as Project['transcript']; project.edl = { keepRanges: [{ startWordId: words[0].id, endWordId: words.at(-1)!.id, reason: 'Made from the script' }], notes: [] } as Project['edl'];
    await fs.writeFile(path.join(project.workDir, 'transcript.json'), JSON.stringify(project.transcript)); await fs.writeFile(path.join(project.workDir, 'auto', 'edited-words.json'), JSON.stringify({ words, duration }));
    job.sourceSeconds = duration; await touchProject(project); note(`${Math.round(duration)} s`);
  });
  await stage('hybrid-plan', async (note) => { await make(note, 'plan'); const plan = JSON.parse(await fs.readFile(path.join(dir, 'plan.json'), 'utf8')) as MiniPlan; note(`${plan.shots.length} shots · ${plan.newPictures.length + plan.newPoses.length} new pictures`); });
  await stage('hybrid-make', async (note) => { await make(note, 'pictures'); note('Ready'); });
  await stage('compose', async (note) => {
    const made = (await make(note))!; await fs.mkdir(exportsDir(project), { recursive: true }); const before = job.outputPath;
    const output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-auto-reel.mp4`);
    await fs.copyFile(made.video, output); job.outputPath = output; job.downloadUrl = downloadUrlFor(project, output); job.previewUrl = undefined; job.finalSeconds = made.duration; await addPhonePreview(project, job, settings.ffmpegBin!);
    if (before && before !== output) for (const old of [before, previewPathFor(before)]) await fs.rm(old, { force: true });
    await tidyMiniature(dir); note(`${Math.round(made.duration)} s`);
  });
  await stage('package', async (note) => { note('Writing the caption…'); await makeMiniaturePackage(project, job, job.feedback); note('Cover and post caption ready'); }).catch((error) => { if (job.stopRequested) throw error; });
}
async function makeMiniaturePackage(project: Project, job: AutoJob, notes?: string) {
  const cast = await loadMiniCast(); const account = cast?.accounts[projectWorkspaceId(project)]; if (!cast || !account) throw new Error('This account has no miniature characters yet.');
  job.package = { frames: [], frame: 0, lines: [], label: '', badges: [], caption: '', hashtags: [], ...job.package, state: 'running', error: undefined }; void persistAutoJob(project, job);
  try {
    const settings = await resolvedSettings(); const english = await englishAccount(project); const field = packWriterNotes(await projectPack(project)); const lines = parseMiniScript(job.options.miniature!.script);
    const schema = { type: 'object', additionalProperties: false, required: ['caption', 'hashtags'], properties: { caption: { type: 'string' }, hashtags: { type: 'array', maxItems: 12, items: { type: 'string' } } } };
    const text = await writeCaptionText(project, english, notes, (asked) => generateStructuredText({ choice: stepText(settings, 'package'), config: settings, workDir: project.workDir, outputName: 'mini-caption', schema, prompt: miniatureCaptionPrompt({ title: project.name, lines, cast, doctors: account.doctors, notes: asked, field }) }),
      (raw) => { const value = raw as { caption?: string; hashtags?: string[] }; return { caption: String(value.caption ?? '').trim(), hashtags: (value.hashtags ?? []).map((tag) => `#${String(tag).replace(/^#+/, '').replace(/\s+/g, '')}`).filter((tag) => tag.length > 1).slice(0, 12) }; });
    if (job.keepPackageText?.caption) { Object.assign(text, { caption: job.keepPackageText.caption, hashtags: job.keepPackageText.hashtags }); job.keepPackageText = undefined; }
    await fs.mkdir(exportsDir(project), { recursive: true }); const cover = path.join(exportsDir(project), 'stick-cover.jpg'); await fs.copyFile(path.join(miniatureDir(project), 'cover.jpg'), cover);
    Object.assign(job.package, text, { state: 'ready', thumbnailPath: cover, thumbnailDownloadUrl: downloadUrlFor(project, cover), thumbnailUrl: `${downloadUrlFor(project, cover)}?inline=1&v=${Date.now()}` });
  } catch (error) { job.package.state = 'failed'; job.package.error = error instanceof Error ? error.message : String(error); throw error; }
  finally { void persistAutoJob(project, job); }
}
/** Frames + AI text (cover lines, label, badges, post caption, hashtags), then the cover image. */
async function makeReelPackage(project: Project, job: AutoJob, notes?: string) {
  if (job.options.miniature) return makeMiniaturePackage(project, job, notes);
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const dir = path.join(project.workDir, 'auto');
  const edited = JSON.parse(await fs.readFile(path.join(dir, 'edited-words.json'), 'utf8')) as { words: Array<{ text: string }>; duration: number };
  job.package = { frames: [], frame: 0, lines: ['', '', ''], label: '', badges: [], caption: '', hashtags: [], ...job.package, state: 'running', error: undefined };
  void persistAutoJob(project, job);
  try {
    const smalls = await extractCandidateFrames(settings.ffmpegBin, path.join(dir, 'video.mp4'), edited.duration, thumbDir(project));
    const choice = stepText(settings, 'package');
    const english = await englishAccount(project); const field = [packWriterNotes(await projectPack(project)), captionNote(job.options.captionSize)].filter(Boolean).join('\n\n') || undefined;
    const text = await writeCaptionText(project, english, notes, (asked) => generateStructuredText({ choice, config: settings, workDir: project.workDir, prompt: buildPackagePrompt(edited.words.map((word) => word.text).join(' '), smalls, asked, field, english), schema: PACKAGE_SCHEMA as unknown as Record<string, unknown>, outputName: 'reel-package', images: smalls }), cleanPackage);
    Object.assign(job.package, text, { frames: smalls.map((_, n) => frameUrl(project, n)) });
    // Same talk as before (face + pictures redo): keep its post caption and cover text, only the frame is new.
    if (job.keepPackageText?.caption) { Object.assign(job.package, job.keepPackageText); job.keepPackageText = undefined; }
    if (job.options.thumbnail !== false) { await reelCoverReady(project, job); await renderPackageThumbnail(project, job.package, { preferCover: true }); }
    job.package.state = 'ready';
  } catch (error) {
    job.package.state = 'failed'; job.package.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally { void persistAutoJob(project, job); }
}
/** preferCover: use the ChatGPT-designed cover (reel-cover.ts) when the reel has one, instead of drawing the template cover. */
async function renderPackageThumbnail(project: Project, pkg: ReelPackage, options: { preferCover?: boolean } = {}) {
  await fs.mkdir(exportsDir(project), { recursive: true });
  const output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-thumbnail.jpg`);
  const settings = await resolvedSettings();
  const cover = options.preferCover && settings.ffmpegBin && await fs.stat(coverFile(project.workDir)).then((stat) => stat.size > 0, () => false);
  if (cover) await run(settings.ffmpegBin!, ['-hide_banner', '-loglevel', 'error', '-y', '-i', coverFile(project.workDir), '-q:v', '2', output], undefined, 60_000);
  else await renderThumbnail({ look: packLook(await projectPack(project)), framePath: framePaths(thumbDir(project), pkg.frame).full, faceX: pkg.faces?.[pkg.frame], lines: pkg.lines, label: pkg.label, badges: pkg.badges, outputPath: output, chromeBin: await detectChromeBin(), workDir: project.workDir });
  if (pkg.thumbnailPath && pkg.thumbnailPath !== output) await fs.rm(pkg.thumbnailPath, { force: true }).catch(() => undefined);
  pkg.thumbnailPath = output; pkg.thumbnailDownloadUrl = downloadUrlFor(project, output);
  pkg.thumbnailUrl = pkg.thumbnailDownloadUrl ? `${pkg.thumbnailDownloadUrl}?inline=1` : undefined;
}
/** The live job, or the finished one saved on disk (after a restart). */
async function loadAutoJob(project: Project) {
  const live = autoJobs.get(project.id); if (live) return live;
  const saved = await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  if (!saved || saved.state === 'running' || saved.state === 'review') return null;
  if (saved.package?.state === 'running') { saved.package.state = 'failed'; saved.package.error = 'Interrupted by a restart of the app.'; }
  if (saved.clipping) { saved.clipping = undefined; saved.clipFailed = 'Stopped (the app restarted). Save your edit again.'; }
  autoJobs.set(project.id, saved); return saved;
}
// ---- Stick studio ("write it for me"): settings, AI script, AI narration. Owner login only.
/** Whose stick studio a request works in: the owner's own, or a member account the owner allowed stick reels for. */
type StudioContext = { account?: StudioAccount; workspace: Workspace; dir: string };
async function studioContext(res: express.Response, req?: express.Request): Promise<StudioContext | null> {
  const user = userOf(res);
  if (user.role === 'admin') {
    // The owner can work in another account's studio ("My face + my voice" uses the account that has the cloned voice).
    // An admin login tied to an account (e.g. "ananthu") opens that account's studio unless it asks for another (owner, 2026-12-04).
    const asId = String(req?.get('x-studio-account') || (typeof req?.query.as === 'string' ? req.query.as : '') || user.workspaceId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const as = asId && asId !== PERSONAL_WORKSPACE.id ? (await loadWorkspaces()).workspaces.find((w) => w.id === asId) : undefined;
    if (as) return { workspace: as, account: { id: as.id, niche: as.niche }, dir: path.join(studioDir(), 'accounts', as.id) };
    return { workspace: await workspaceFor(PERSONAL_WORKSPACE.id), dir: studioDir() };
  }
  const workspace = await workspaceFor(user.workspaceId);
  if (!workspace.stickReels || workspace.id !== user.workspaceId) return null;
  return { workspace, account: { id: workspace.id, niche: workspace.niche }, dir: path.join(studioDir(), 'accounts', workspace.id.replace(/[^a-zA-Z0-9_-]/g, '')) };
}
const studioRoute = (handler: (req: express.Request, res: express.Response, ctx: StudioContext) => Promise<void>) =>
  route(async (req, res) => {
    const ctx = await studioContext(res, req);
    if (!ctx) return void res.status(403).json({ error: 'Stick-figure reels are not switched on for this account.' });
    const settings = await resolvedSettings();
    await runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel }, () => handler(req, res, ctx));
  });
const studioDir = () => path.join(CONFIG_DIR, 'stick-studio');
/** The account a stick reel belongs to (undefined = the owner's own). */
const projectStudioAccount = async (project: Project): Promise<StudioAccount | undefined> => {
  const id = projectWorkspaceId(project); if (id === PERSONAL_WORKSPACE.id) return undefined;
  const workspace = await workspaceFor(id); return { id: workspace.id, niche: workspace.niche };
};
/** Saves a stick draft; another account's reel always uses that account's own face pack. */
async function saveAccountDraft(project: Project, input: unknown) {
  const account = await projectStudioAccount(project);
  return saveStickDraft(project, account && input && typeof input === 'object' ? { ...(input as object), faces: accountFacePack(account.id) } : input);
}
const scriptFromBody = (value: unknown): StickScript | undefined => {
  const input = value as { cinema?: unknown; title?: unknown; lines?: unknown } | undefined;
  if (!input || !Array.isArray(input.lines)) return undefined;
  const duo = cleanDuoLines((input as { duo?: unknown }).duo);
  if (duo.length) return { ...(input.cinema === true ? { cinema: true } : {}), title: String(input.title ?? '').slice(0, 80), lines: duo.map((l) => l.text), duo };
  const lines = input.lines.map((line) => String(line ?? '').trim()).filter(Boolean).slice(0, 30).map((line) => line.slice(0, 300));
  return lines.length ? { title: String(input.title ?? '').slice(0, 80), lines } : undefined;
};
/** Ready scripts: written outside the app (e.g. by Claude in a session) and waiting at the script step, before the voice.
 *  Files in stick-studio/ready-scripts/<id>.json = { id, title, lines, myFace?, createdAt, account?, source? } (account and source:
 *  written from a shared reel, server/share.ts). The owner/admins see all;
 *  a member sees only the ones for its own account. Opening one in the studio removes it (the draft lives on the phone). */
const readyScriptsDir = () => path.join(studioDir(), 'ready-scripts');
type ReadyScript = { id: string; title: string; lines: string[]; myFace?: string; createdAt: string; account?: string;
  /** Real screen recordings and screenshots the mentor's phone made for it (owner, 2026-12-13); used as the reel's own media. */
  media?: Array<{ uploadId: string; name: string; kind: 'video' | 'image'; note: string }>;
  /** Proof the phone could not record: the autopilot never posts such a reel by itself. */
  proofMissing?: string; sharedBy?: string; source?: { url: string; platform: string; uploader: string };
  /** The instruction sent with the share (owner, 2026-12-11): it goes on to the reel's director, not only the script writer. */
  notes?: string;
  /** The script does not deliver what its first line promises (checked when the mentor's script is written): the card
   * shows it and the autopilot never makes it by itself. */
  promiseWarning?: string;
  /** Two doctors in the account: who speaks it, chosen with its topic (clinic-setup.ts). */
  doctor?: string;
  /** Lines a first-time viewer still gets lost at after the rewrites (owner, 2026-12-15): held like promiseWarning. */
  clarityWarning?: string;
  /** The owner read the script, maybe changed its lines, and approved it (customers app, 2026-12-21): its promise and
   * clarity warnings are cleared, so the autopilot makes and posts it at its slot like any other. */
  ownerChecked?: { at: string; by: string; edited: boolean };
  /** How the written script kept to its creative brief; someone accepted what PractiReel cannot do (briefAccepted). */
  briefChecks?: BriefCheck[]; briefAccepted?: boolean;
  /** The owner's "Correct it" instruction this version was written with (customers app, 2026-12-21): it waits for the
   * owner to check and approve it (askFirst). */
  correction?: { note: string; at: string };
  /** What the script check noted but a rewrite of the words cannot fix (first frame, pictures, on-screen text, topic) or
   * timings off by under 3 s (owner, 2026-12-18): kept for a look, never a reason to hold the reel. */
  checkNotes?: string;
  /** When the owner was told (at night) that this reel cannot be made by itself; cleared when it is written again. */
  blockedToldAt?: string;
  /** Written by the Reels Mentor from its week plan (POST /api/mentor/script): shown in its own "From your mentor" list. */
  mentor?: MentorCard;
  /** The account's rules version it was written with (mentor-rules.ts); lower = written with old rules. */
  rulesVersion?: number;
  /** Being written again with new rules (the mentor app holds it, POST /api/mentor/script-hold): the autopilot waits. */
  rewriting?: string;
  /** A reel she was going to film, switched to her AI face + cloned voice (owner, 2026-12-19): never made by itself,
   *  only once she approves the script ("Approve & make the reel"). */
  askFirst?: boolean;
  /** How it was before "Make it with my AI face" (owner, 2026-12-20): "Film it myself instead" puts it back until she approves. */
  switchedToAi?: { format?: string; myFace?: string; askFirst?: boolean; brief?: CreativeBrief; doctor?: string } };
async function readyScripts(res: express.Response) {
  await hydrateProjects(); const user = userOf(res); const names = await fs.readdir(readyScriptsDir()).catch(() => [] as string[]);
  const all = (await Promise.all(names.filter((name) => /^[\w-]{1,64}\.json$/.test(name)).map((name) => fs.readFile(path.join(readyScriptsDir(), name), 'utf8').then((text) => JSON.parse(text) as ReadyScript, () => null))))
    .filter((item): item is ReadyScript => Boolean(item && typeof item.title === 'string' && Array.isArray(item.lines)))
    .map((item) => ({ ...item, lines: item.lines.map(pdfCommentAsk) })) // shown with the PDF ask the voice will say
    // Opening one no longer removes it (owner, 2026-12-07: open, go back, and it was gone from every screen); it leaves
    // the list once a reel with its title exists.
    .filter((item) => { const made = [...projects.values()].some((project) => project.name.trim() === item.title.trim()); if (made) void fs.rm(path.join(readyScriptsDir(), `${item.id}.json`), { force: true }).catch(() => undefined); return !made; });
  return all.filter((item) => user.role === 'admin' || (item.account ?? item.myFace) === user.workspaceId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
// ---- "My clips" (owner, 2026-12-14; Pooja first): the doctor films short scenes once from a shot list (server/clip-library.ts),
// each with a shared sample photo of the pose; her AI reels use them in place of AI face moments and pictures.
// A member sees only their own account, and only when the owner switched the clip library on for it.
const clipCtx = (ctx: StudioContext) => {
  if (!ctx.workspace.clipLibrary) throw Object.assign(new Error('The clip library is not switched on for this account.'), { status: 403 });
  return { dir: clipDir(ctx.workspace.id), packs: packsFor(ctx.workspace.niche) };
};
/** sampleReady: scene code → the photo's file time, put in its link (?v=) so a new or redone photo is never an old cached one. */
const sceneView = (scene: Scene, clips: Awaited<ReturnType<typeof loadIndex>>['clips'], sampleReady: Map<string, number>) => ({
  code: scene.code, name: scene.name, how: scene.how, usedFor: scene.usedFor, voice: Boolean(scene.voice), hands: scene.shot === 'hands',
  sample: sampleReady.has(scene.code) ? `/api/stick/clip-sample/${scene.code}?v=${sampleReady.get(scene.code)}` : null,
  clips: clips.filter((clip) => clip.code === scene.code).map((clip) => ({ id: clip.id, status: clip.status, reason: clip.reason, seconds: clip.seconds, take: clip.take, url: `/api/stick/clip-file/${encodeURIComponent(clip.id)}` })),
});
async function clipsPage(ctx: StudioContext) {
  const { dir, packs } = clipCtx(ctx); const index = await loadIndex(dir);
  const ready = new Map((await Promise.all(SCENES.map(async (scene) => [scene.code, (await fs.stat(sampleFile(CONFIG_DIR, scene.code)).catch(() => null))?.mtimeMs] as const)))
    .filter((entry): entry is readonly [string, number] => entry[1] !== undefined).map(([code, at]) => [code, Math.floor(at)] as [string, number]));
  const good = new Set(index.clips.filter((clip) => clip.status === 'ok').map((clip) => clip.code));
  return {
    account: ctx.workspace.id,
    packs: packs.map((pack) => { const scenes = SCENES.filter((scene) => scene.pack === pack); return { id: pack, name: PACK_NAMES[pack], filmed: scenes.filter((scene) => good.has(scene.code)).length, total: scenes.length, scenes: scenes.map((scene) => sceneView(scene, index.clips, ready)) }; }),
    next: filmNext(index, packs),
    samplesMissing: SCENES.filter((scene) => packs.includes(scene.pack) && !ready.has(scene.code)).length,
    usedThisWeek: new Set(index.uses.filter((use) => Date.now() - Date.parse(use.at) < 7 * 86_400_000).map((use) => use.clipId)).size,
  };
}
app.get('/api/stick/clips', studioRoute(async (_req, res, ctx) => { res.json(await clipsPage(ctx)); }));
app.post('/api/stick/clips/:code', studioRoute(async (req, res, ctx) => {
  const { dir } = clipCtx(ctx); const scene = sceneByCode(routeParam(req.params.code));
  if (!scene) return void res.status(400).json({ error: 'Unknown scene.' });
  const uploadId = String(req.body?.uploadId ?? ''); if (!/^[\w-]{1,80}$/.test(uploadId)) return void res.status(400).json({ error: 'No video was uploaded.' });
  const settings = await resolvedSettings(); const source = await completedUploadPath(await uploadsDir(), uploadId, 'video');
  const model = settings.geminiSttModel || 'gemini-3.8-flash';
  const added = await addClip({ dir, code: scene.code, source, uploadId, ffmpeg: settings.ffmpegBin!, ffprobe: settings.ffprobeBin!,
    check: settings.geminiApiKey ? async (sc, video, seconds) => cleanCheck(await askGemini([{ inlineData: { mimeType: 'video/mp4', data: video.toString('base64') } }, { text: checkPrompt(sc, seconds) }],
      { geminiApiKey: settings.geminiApiKey!, model, task: 'clip library check' }), seconds) : undefined });
  res.json({ added: added.map((clip) => ({ id: clip.id, status: clip.status, reason: clip.reason, take: clip.take })), page: await clipsPage(ctx) });
}));
app.post('/api/stick/clip-remove/:id', studioRoute(async (req, res, ctx) => {
  const { dir } = clipCtx(ctx);
  if (!await removeClip(dir, routeParam(req.params.id))) return void res.status(404).json({ error: 'No such clip.' });
  res.json(await clipsPage(ctx));
}));
app.get('/api/stick/clip-file/:id', studioRoute(async (req, res, ctx) => {
  const { dir } = clipCtx(ctx); const clip = (await loadIndex(dir)).clips.find((item) => item.id === routeParam(req.params.id));
  if (!clip) return void res.status(404).json({ error: 'No such clip.' });
  res.sendFile(clip.file, { dotfiles: 'allow' }); // the clip library is under ~/.video-cleaner/brands
}));
app.get('/api/stick/clip-sample/:code', studioRoute(async (req, res) => {
  const scene = sceneByCode(routeParam(req.params.code)); const file = scene && sampleFile(CONFIG_DIR, scene.code);
  if (!file || !(await fs.stat(file).catch(() => null))) return void res.status(404).json({ error: 'No sample picture yet.' });
  // ?w=120 (list) or ?w=540 (scene sheet): a small JPEG made once and kept; the 2 MB original only for making reels
  // (the phone choked on 61 originals, owner 2026-12-14).
  const asked = Number(req.query.w); const stat = await fs.stat(file);
  const sendFrom = asked > 0 ? await listThumb(file, stat, asked <= 120 ? 120 : 540, (await resolvedSettings()).ffmpegBin) : file;
  // The day-long cache only once the photo is really sent (a failed answer carried it and the phone kept the failure).
  res.sendFile(sendFrom, { dotfiles: 'allow', headers: { 'Cache-Control': 'private, max-age=86400' } }); // under ~/.video-cleaner
}));
/** Owner: makes the missing sample photos (one shared realistic doctor, every account), 2 at a time, in the background.
 *  Body { redo: ['C17', …] }: those photos are made again (a wrong or odd one). */
let samplesRunning = false;
app.post('/api/stick/clip-samples', studioRoute(async (req, res) => {
  requireAdmin(res);
  if (samplesRunning) return void res.json({ started: false, running: true });
  const redo = (Array.isArray(req.body?.redo) ? req.body.redo as unknown[] : []).map(String).filter((code) => sceneByCode(code));
  for (const code of redo) await fs.rm(sampleFile(CONFIG_DIR, code), { force: true });
  const todo: Scene[] = [];
  for (const scene of SCENES) if (!(await fs.stat(sampleFile(CONFIG_DIR, scene.code)).catch(() => null))) todo.push(scene);
  if (!todo.length) return void res.json({ started: false, missing: 0 });
  samplesRunning = true; res.json({ started: true, missing: todo.length });
  const settings = await resolvedSettings(); const work = path.join(CONFIG_DIR, 'clip-scenes', 'work'); await fs.mkdir(work, { recursive: true });
  const config = { codexBin: settings.codexBin, codexModel: settings.codexModel, claudeBin: settings.claudeBin, ffmpegBin: settings.ffmpegBin };
  let next = 0;
  const reference = referenceFile(CONFIG_DIR);
  const worker = async () => {
    while (next < todo.length) {
      const scene = todo[next++];
      try {
        await generateWithAgentCli('codex-cli', samplePrompt(scene), config, work, sampleFile(CONFIG_DIR, scene.code), [reference]);
        await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'clip library samples' });
      } catch (error) { console.error(`[clip-library] sample ${scene.code}:`, error instanceof Error ? error.message.slice(0, 200) : error); }
    }
  };
  // The shared doctor first: every sample shows the same person.
  void (async () => {
    if (!(await fs.stat(reference).catch(() => null))) await generateWithAgentCli('codex-cli', referencePrompt(), config, work, reference);
    await Promise.all([worker(), worker()]);
  })().catch((error) => console.error('[clip-library] samples:', error instanceof Error ? error.message.slice(0, 200) : error)).finally(() => { samplesRunning = false; console.log('[clip-library] sample pictures done'); });
}));
// Content plan of an account (e.g. Ananthu's 50 reels): topics with corrections, video type and "Write script".
// The owner passes ?as=<account>; a member always gets their own account (studioContext).
app.get('/api/content-plan', studioRoute(async (_req, res, ctx) => {
  res.json({ plan: await loadContentPlan(ctx.workspace.id), account: ctx.workspace.id, videoTypes: VIDEO_TYPES, seconds: PLAN_SECONDS });
}));
// "Your plan" (redesign B3) a page at a time: 20 topics without their script text, plus the counts for the chips.
app.get('/api/content-plan/topics', studioRoute(async (req, res, ctx) => {
  const plan = await loadContentPlan(ctx.workspace.id);
  if (!plan) return void res.json({ plan: null, account: ctx.workspace.id });
  const asked = String(req.query.group ?? 'todo'); const group = (PLAN_GROUPS as readonly string[]).includes(asked) ? asked as PlanGroup : 'todo';
  res.json({ plan: { title: plan.title, labels: plan.labels ?? {} }, account: ctx.workspace.id, videoTypes: planVideoTypes(plan, VIDEO_TYPES), seconds: PLAN_SECONDS,
    ...planTopicsPage(plan, group, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, Number(req.query.limit ?? 20)) });
}));
/** "About this plan": the strategy, series and script rules, only when someone opens it. */
app.get('/api/content-plan/about', studioRoute(async (_req, res, ctx) => {
  const plan = await loadContentPlan(ctx.workspace.id);
  if (!plan) return void res.status(404).json({ error: 'No content plan for this account yet.' });
  res.json({ title: plan.title, goal: plan.goal, sections: plan.sections, scriptRules: plan.scriptRules, series: plan.series, labels: plan.labels ?? {} });
}));
/** One topic in full (with its approved script), for its Adjust sheet. */
app.get('/api/content-plan/items/:id', studioRoute(async (req, res, ctx) => {
  const plan = await loadContentPlan(ctx.workspace.id); const item = plan?.items.find((entry) => entry.id === routeParam(req.params.id));
  if (!item) return void res.status(404).json({ error: 'That topic is not in the plan.' });
  res.json({ item });
}));
app.put('/api/content-plan/items/:id', studioRoute(async (req, res, ctx) => {
  const item = await updatePlanItem(ctx.workspace.id, routeParam(req.params.id), req.body ?? {});
  if (!item) return void res.status(404).json({ error: 'That topic is not in the plan.' });
  res.json({ item });
}));
/** The script brief for one topic: what Stick Studio sends to the script writer, plus the reel mix for the video type. */
app.get('/api/content-plan/items/:id/brief', studioRoute(async (req, res, ctx) => {
  const plan = await loadContentPlan(ctx.workspace.id); const item = plan?.items.find((entry) => entry.id === routeParam(req.params.id));
  if (!plan || !item) return void res.status(404).json({ error: 'That topic is not in the plan.' });
  const type = VIDEO_TYPES.find((entry) => entry.id === (req.query.type ?? item.videoType)) ?? VIDEO_TYPES[0];
  const seconds = PLAN_SECONDS.find((value) => value === Number(req.query.seconds ?? item.seconds)) ?? 60;
  const studio = await loadStudioSettings(ctx.account);
  res.json({ concept: buildBrief(plan, item, type, seconds), title: item.hook, seconds, myFace: Boolean(studio.faceLook), account: ctx.workspace.id,
    mix: { faces: type.faces, sticks: type.sticks, pictures: type.pictures }, videoType: type.id });
}));
app.get('/api/stick/ready-scripts', studioRoute(async (req, res) => {
  // A reel she films herself is never offered as an AI face + voice script (R12, 2026-12-18): it is filmed from the
  // week's film sheet. Its id is listed apart, so an old link to it (?ready=) opens the film sheet instead.
  const every = await readyScripts(res);
  const scripts = every.filter((item) => !filmsIt(item.mentor)); const film = every.filter((item) => filmsIt(item.mentor)).map((item) => item.id);
  if (req.query.shares !== '1') return void res.json({ scripts, film });
  // ?shares=1 (new design): shared reels still being written, or that did not work (a day), as rows on Home and Reels.
  const user = userOf(res); const day = Date.now() - 86_400_000;
  const pending = (await loadShares(sharesDir())).filter((share) => (user.role === 'admin' || share.account === user.workspaceId)
    && (share.state === 'waiting' || share.state === 'reading' || share.state === 'writing' || (share.state === 'failed' && Date.parse(share.finishedAt ?? share.createdAt) > day)))
    .reverse().map((share) => {
      const link = firstLink(share.input);
      return { id: `pending-${share.id}`, title: share.title ?? '', lines: [] as string[], myFace: share.account, account: share.account, createdAt: share.createdAt,
        pending: { state: share.state, stage: share.stage, error: share.error, retryAt: share.retryAt, from: link ? 'reel' : 'idea', ...(share.notes ? { notes: share.notes } : {}),
          retryUrl: link ? `/?mode=stick-reel&link=${encodeURIComponent(link)}&start=myface:${encodeURIComponent(share.account)}` : '/?mode=stick-reel' } };
    });
  res.json({ scripts: [...pending, ...scripts] });
}));
app.delete('/api/stick/ready-scripts/:id', studioRoute(async (req, res) => {
  const id = routeParam(req.params.id); if (!(await readyScripts(res)).some((item) => item.id === id)) return void res.status(404).json({ error: 'That script is gone.' });
  await fs.rm(path.join(readyScriptsDir(), `${id}.json`), { force: true }); res.json({ removed: true });
}));
app.get('/api/stick/studio', studioRoute(async (_req, res, ctx) => {
  const settings = await resolvedSettings(); const script = stepText(settings, 'script');
  res.json({
    settings: await loadStudioSettings(ctx.account), niches: NICHES, businessStyle: BUSINESS_AI_STYLE, voices: STUDIO_VOICES, themes: STICK_THEMES, facePacks: (await listStickFacePacks()).filter((pack) => !ctx.account || pack === accountFacePack(ctx.account.id)), account: ctx.account ? { id: ctx.workspace.id, name: ctx.workspace.name, niche: ctx.workspace.niche } : undefined,
    scriptEngine: { provider: script.provider, model: script.model || 'default', effort: script.effort || 'default' }, geminiReady: Boolean(settings.geminiApiKey),
    cinemaCastReady: Boolean(await loadCinemaCast(ctx.workspace.id)), faceVoiceAccounts: await faceVoiceAccounts(res), elevenLabsReady: Boolean(settings.elevenLabsApiKey),
  });
}));
/**
 * Accounts that can make "My face + my voice" (hybrid) reels: those with a cloned voice and a face look. The owner sees
 * every such account; a member only their own (owner, 2026-12-02: the Ananthu login makes them too).
 */
async function faceVoiceAccounts(res: express.Response) {
  const user = userOf(res);
  const rows = await Promise.all((await loadWorkspaces()).workspaces.filter((w) => w.id !== PERSONAL_WORKSPACE.id && ((isAdmin(res) && !user.workspaceId) || w.id === user.workspaceId)).map(async (w) => {
    const studio = await loadStudioSettings({ id: w.id, niche: w.niche });
    return studio.faceLook ? { id: w.id, name: w.name, clonedVoice: Boolean(studio.cloneVoiceId) } : null;
  }));
  // Jithu (the owner's own studio): AI avatar with his usual Gemini voice, no clone (owner, 2026-12-04).
  // Logins tied to an account ("ananthu", "jithu" = personal) see only their own card; the owner sees all.
  const own = isAdmin(res) && (!user.workspaceId || user.workspaceId === PERSONAL_WORKSPACE.id) ? await loadStudioSettings(undefined) : undefined;
  const jithu = own?.faceLook ? [{ id: PERSONAL_WORKSPACE.id, name: 'Jithu', clonedVoice: Boolean(own.cloneVoiceId) }] : [];
  return [...rows.filter((row): row is { id: string; name: string; clonedVoice: boolean } => Boolean(row)), ...jithu];
}
app.put('/api/stick/studio', studioRoute(async (req, res, ctx) => { res.json({ settings: await saveStudioSettings(req.body ?? {}, ctx.account) }); }));

// ---- AI Talking Head (Modal InfiniteTalk) -> registers a normal video-cleaner Project for Auto Reel.
app.get('/api/talking-head/looks', route(async (_req, res) => {
  requireAdmin(res);
  res.json({ dir: looksDir(), defaultPrompt: DEFAULT_TALKING_HEAD_PROMPT, looks: (await listTalkingHeadLooks()).map((look) => ({ name: look.name })) });
}));
app.post('/api/talking-head/generate', route(async (req, res) => {
  requireAdmin(res);
  const lookName = typeof req.body?.look === 'string' ? req.body.look.trim() : '';
  if (!lookName) throw new Error('Choose a talking-head portrait image from ~/.video-cleaner/looks/.');
  const lookPath = await resolveTalkingHeadLook(lookName);
  let audioPath = '';
  let baseName = typeof req.body?.projectName === 'string' ? req.body.projectName.trim().slice(0, 80) : '';
  if (typeof req.body?.audioUploadId === 'string' && req.body.audioUploadId.trim()) {
    audioPath = await completedUploadPath(await uploadsDir(), req.body.audioUploadId.trim(), 'audio');
    if (!baseName) baseName = path.basename(audioPath).replace(/\.[^.]+$/, '');
  } else if (typeof req.body?.narrationJobId === 'string' && req.body.narrationJobId.trim()) {
    const narration = await voiceFromDisk(req.body.narrationJobId.trim(), studioDir());
    if (!narration?.uploadId) throw new Error('That narration audio was not found.');
    const meta = await readUpload(await uploadsDir(), narration.uploadId);
    audioPath = meta.file;
    if (!baseName) baseName = meta.name.replace(/\.[^.]+$/, '');
  } else {
    throw new Error('Provide either audioUploadId or narrationJobId.');
  }
  const requestedWorkspace = typeof req.body?.workspaceId === 'string' ? req.body.workspaceId : '';
  const workspaceId = (await loadWorkspaces()).workspaces.some((w) => w.id === requestedWorkspace) ? requestedWorkspace : PERSONAL_WORKSPACE.id;
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1200) : undefined;
  const audioScale = Number.isFinite(Number(req.body?.audioScale)) ? Number(req.body.audioScale) : undefined;
  const settings = await resolvedSettings();
  const job = newTalkingHeadJob();
  res.status(202).json({ job: { ...job, abort: undefined } });
  void (async () => {
    try {
      const projectId = randomUUID();
      const workDir = path.join(settings.projectsDir, projectId);
      await fs.mkdir(workDir, { recursive: true });
      const slug = (baseName || 'ai-talking-head').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'ai-talking-head';
      const mp4Path = path.join(workDir, `${slug}.mp4`);
      job.stage = 'Rendering talking head on Modal InfiniteTalk…';
      await modalAccounts.run((account, seenApp) => generateTalkingHead({ lookPath, audioPath, outPath: mp4Path, prompt, audioScale, modalEnv: account.env, onApp: seenApp, signal: job.abort!.signal, onLine: (line) => { job.stage = line.slice(0, 160); } }),
        { meter: 'AI face', onSwitch: (from, to) => { job.stage = `${from.name} hit a limit, moved to ${to.name}…`; } });
      const { sourcePath, media } = await withDuration(mp4Path, await probe(mp4Path));
      const now = new Date().toISOString();
      const sourceName = path.basename(sourcePath);
      const clips: ProjectClip[] = [{ id: 'clip-001', sourcePath, sourceName, media, timelineStart: 0, timelineEnd: 0 }];
      const project: Project = { id: projectId, name: baseName || slug, createdAt: now, updatedAt: now, sourcePath, sourceName, clips, workDir, media: { ...media }, workspaceId };
      syncProjectTimeline(project);
      projects.set(projectId, project);
      await saveProject(project, false);
      Object.assign(job, { state: 'ready', stage: 'Talking head ready for Auto Reel', projectId });
    } catch (error) {
      if (job.state === 'running') Object.assign(job, { state: 'failed', stage: 'Failed', error: job.abort?.signal.aborted ? 'Stopped.' : error instanceof Error ? error.message : String(error) });
    }
  })();
}));
app.get('/api/talking-head/:jobId', route(async (req, res) => {
  requireAdmin(res);
  const job = talkingHeadJobs.get(routeParam(req.params.jobId));
  if (!job) return void res.status(404).json({ error: 'Talking-head job not found.' });
  res.json({ job: { ...job, abort: undefined } });
}));
/** Voices are made one at a time; each new one waits for the one before it. */
let voiceLine: Promise<void> = Promise.resolve();
type ScriptJob = { id: string; state: 'running' | 'ready' | 'failed'; script?: StickScript; error?: string; startedAt: number; abort?: AbortController };
const scriptJobs = new Map<string, ScriptJob>();
app.post('/api/stick/source', studioRoute(async (req, res, ctx) => {
  const input = typeof req.body?.url === 'string' ? req.body.url.slice(0, 1000) : '';
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
  // "Upload the reel video" (when Instagram will not share the link): the uploaded copy is read, then deleted.
  const upload = typeof req.body?.uploadId === 'string' ? await readUpload(await uploadsDir(), req.body.uploadId) : undefined;
  if (upload && upload.kind !== 'video') throw new Error('Upload the reel as a video file.');
  const file = upload ? await completedUploadPath(await uploadsDir(), upload.id, 'video') : undefined;
  const job = newSourceJob(); res.status(202).json({ job: { ...job, abort: undefined } });
  void fetchReelSource({ input, file, workDir: path.join(ctx.dir, 'sources', job.id), ffmpeg: settings.ffmpegBin, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', progress: (stage) => { job.stage = stage; }, signal: job.abort!.signal })
    .finally(() => { if (file) void fs.rm(path.dirname(file), { recursive: true, force: true }).catch(() => undefined); })
    .then((source) => { if (job.state === 'running') Object.assign(job, { state: 'ready', stage: 'Done', source }); }, (error) => { if (job.state === 'running') Object.assign(job, { state: 'failed', stage: 'Failed', error: error instanceof Error ? error.message : String(error) }); });
}));
app.get('/api/stick/source/:jobId', studioRoute(async (req, res, ctx) => {
  const job = sourceJobs.get(routeParam(req.params.jobId));
  if (!job) return void res.status(404).json({ error: 'That link job is gone (the app restarted). Fetch the link again.' });
  res.json({ job: { ...job, abort: undefined } });
}));
app.get('/api/stick/script/:jobId', studioRoute(async (req, res, ctx) => {
  const job = scriptJobs.get(routeParam(req.params.jobId));
  if (!job) return void res.status(404).json({ error: 'That script job is gone (the app restarted). Write it again.' });
  res.json({ job: { ...job, abort: undefined } });
}));
app.post('/api/stick/script', studioRoute(async (req, res, ctx) => {
  const settings = await resolvedSettings(); const studio = await loadStudioSettings(ctx.account);
  for (const [key, old] of scriptJobs) if (Date.now() - old.startedAt > 6 * 3600_000) scriptJobs.delete(key);
  const job: ScriptJob = { id: randomUUID(), state: 'running', startedAt: Date.now(), abort: new AbortController() }; scriptJobs.set(job.id, job);
  const concept = typeof req.body?.concept === 'string' ? req.body.concept.slice(0, 3000) : '';
  const previous = scriptFromBody(req.body?.previous);
  const sourceText = (() => { const source = sourceFromBody(req.body?.source); return source ? sourceBrief(source) : undefined; })();
  const cinema = req.body?.duo === true && req.body?.cinema === true;
  const cinemaClinic = cinema ? JSON.stringify(await loadClinic(ctx.workspace.id)) : undefined;
  const accountRules = await loadMentorRules(ctx.workspace.id);
  const script = req.body?.duo === true
    ? writeDuoScript({ concept, cinemaClinic, accountRules, seconds: Math.max(20, Math.min(90, Number(req.body?.seconds) || studio.scriptSeconds)), settings: studio, sourceText,
      previous: previous?.duo ? { title: previous.title, duo: previous.duo as never } : undefined, feedback: typeof req.body?.feedback === 'string' ? req.body.feedback.slice(0, 1500) : undefined,
      textConfig: settings, choice: stepText(settings, 'script'), workDir: path.join(ctx.dir, 'work'), signal: job.abort!.signal })
    : writeStickScript({
    concept, accountRules, seconds: Number(req.body?.seconds) || undefined, voice: await scriptVoice(ctx.workspace.id),
    // pictures + voice only, no face on screen (owner, 2026-12-14: reels under 30 s are told with pictures)
    reelKind: (['stick', 'face', 'pictures'] as const).find((kind) => kind === req.body?.reelKind),
    feedback: typeof req.body?.feedback === 'string' ? req.body.feedback.slice(0, 1500) : undefined,
    previous: scriptFromBody(req.body?.previous),
    sourceText: (() => { const source = sourceFromBody(req.body?.source); return source ? sourceBrief(source) : undefined; })(),
    jithu: isJithuStudio(ctx.account), settings: studio, textConfig: settings, choice: stepText(settings, 'script'), workDir: path.join(ctx.dir, 'work'), signal: job.abort!.signal,
  });
  res.status(202).json({ job: { ...job, abort: undefined } });
  void script.then((value) => { if (job.state === 'running') Object.assign(job, { state: 'ready', script: cinema ? { ...value, cinema: true } : value }); }, (error) => { if (job.state === 'running') Object.assign(job, { state: 'failed', error: job.abort?.signal.aborted ? 'Stopped.' : error instanceof Error ? error.message : String(error) }); });
}));
// ---- Share a reel from the phone (server/share.ts, iPhone shortcut): the script is written by itself and waits as
// "Script to check". Reading and writing only (no reel credit, no render computer); at most 2 at a time.
const SHORTCUT_FILE = 'Make-a-PractiReel.shortcut';
const shareKeysFile = () => path.join(CONFIG_DIR, 'share-keys.json');
const sharesDir = () => path.join(studioDir(), 'shares');
const thinkingLane = new ThinkingLane();
/** Shares removed from the list while still being written: their script is thrown away. */
const removedShares = new Set<string>();
/** The studio a share works in: the same folders and settings as studioContext gives that account on the phone. */
/** The "my face + my voice" account a ready script opens with: any account with a face set, the owner's own (Jithu,
 *  "personal") too. Jithu's mentor and shared-reel scripts used to open as plain stick reels with no face (2026-12-12). */
const faceAccountOf = (ctx: StudioContext, studio: { faceLook?: unknown }) => studio.faceLook ? (ctx.account?.id ?? PERSONAL_WORKSPACE.id) : undefined;
async function shareStudio(accountId: string, role: 'admin' | 'member'): Promise<StudioContext | null> {
  if (accountId === PERSONAL_WORKSPACE.id) return role === 'admin' ? { workspace: await workspaceFor(PERSONAL_WORKSPACE.id), dir: studioDir() } : null;
  const workspace = (await loadWorkspaces()).workspaces.find((w) => w.id === accountId);
  if (!workspace || (role === 'member' && !workspace.stickReels)) return null;
  return { workspace, account: { id: workspace.id, niche: workspace.niche }, dir: path.join(studioDir(), 'accounts', workspace.id.replace(/[^a-zA-Z0-9_-]/g, '')) };
}
// ---- Reels Mentor (mentor.srshti.co.in): write one reel of an approved week plan with the account's own writer and
// leave it as a ready script ("Script to check"), as a shared reel does. Token-only (see the middleware above).
/** A mentor script: written by the account's own writer with its approved rules, saved as a ready script ("Script to
 * check") with the mentor's card, so it shows under "From your mentor". Planned reels and reels the owner asked about. */
/** Where the mentor's phone recorder leaves its recordings and screenshots (~/phone-insights/proof). */
const proofDir = () => path.resolve(process.env.MENTOR_PROOF_DIR || path.join(os.homedir(), 'phone-insights', 'proof'));
/** The phone's recordings for one mentor script ([{ path, note }], files under proofDir only) as PractiReel uploads. */
async function mentorProofMedia(input: unknown): Promise<NonNullable<ReadyScript['media']>> {
  const list = (Array.isArray(input) ? input : []).slice(0, 8) as Array<{ path?: unknown; note?: unknown }>;
  const out: NonNullable<ReadyScript['media']> = []; const dir = await uploadsDir(); const root = proofDir() + path.sep;
  for (const entry of list) {
    const file = path.resolve(String(entry?.path ?? ''));
    if (!file.startsWith(root) || !/\.(mp4|png|jpe?g)$/i.test(file)) continue;
    const stat = await fs.stat(file).catch(() => null); if (!stat?.isFile() || !stat.size) continue;
    const meta = await createUpload(dir, { name: path.basename(file), size: stat.size });
    await fs.copyFile(file, meta.file);
    out.push({ uploadId: meta.id, name: meta.name, kind: /\.mp4$/i.test(file) ? 'video' : 'image', note: String(entry?.note ?? '').trim().slice(0, 200) });
  }
  return out;
}
/**
 * What the mentor planned to show (owner, 2026-12-14: the "9 bite types" chart never reached the reel): handed to the
 * reel's director with the script, so a planned chart, list or diagram is made and kept on screen.
 */
function mentorVisualNotes(card?: MentorCard) {
  if (!card) return '';
  const parts = [card.firstFrame && `First frame: ${card.firstFrame}`, card.onScreenText && `On-screen text over it: ${card.onScreenText}`, card.structure && `Planned beats: ${card.structure}`].filter(Boolean);
  if (!parts.length) return '';
  const chart = /\b(chart|diagram|list|table|grid|infographic|labels?)\b/i.test(`${card.structure ?? ''} ${card.format ?? ''}`);
  return [`The growth mentor planned these pictures for this reel. ${parts.join('. ')}.`,
    chart ? 'It names a chart, list or diagram that shows the answer: make exactly that picture (labels in Malayalam where it says so) and keep it on screen while the voice talks about it.' : ''].filter(Boolean).join(' ').slice(0, 900);
}
/**
 * How the account's speaker talks, for every script writer (owner, 2026-12-15: scripts "feel mechanical"):
 * brands/<id>/voice.md (their own words, from their real recordings) and what the account's recent scripts already said.
 */
async function scriptVoice(account: string, except?: string): Promise<ScriptVoice> {
  const speaker = await fs.readFile(path.join(brandDir(account), 'voice.md'), 'utf8').catch(() => '');
  const files = await fs.readdir(readyScriptsDir()).catch(() => [] as string[]);
  const scripts: Array<{ createdAt: string; lines: string[] }> = [];
  for (const name of files) {
    if (!name.endsWith('.json') || name === `${except}.json`) continue;
    const item = await fs.readFile(path.join(readyScriptsDir(), name), 'utf8').then((text) => JSON.parse(text) as ReadyScript).catch(() => null);
    if (item?.account === account && Array.isArray(item.lines)) scripts.push({ createdAt: item.createdAt ?? '', lines: item.lines });
  }
  scripts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // brands/<id>/voice.json {"wordsPerSecond": 1.95}: the speaker's real pace, so the planned seconds are the real seconds
  const pace = await fs.readFile(path.join(brandDir(account), 'voice.json'), 'utf8').then((text) => Number(JSON.parse(text)?.wordsPerSecond) || undefined).catch(() => undefined);
  return { speaker: speaker.trim() || undefined, recent: recentVoiceLines(scripts.map((item) => item.lines)), ...(pace ? { wordsPerSecond: pace } : {}) };
}
import {reviewedDraft} from './reviewed-draft.js';
async function writeMentorReady(ctx: StudioContext, options: { reviewed?: ReturnType<typeof reviewedDraft>; concept: string; seconds?: number; feedback?: string; previous?: ReturnType<typeof scriptFromBody>; sourceText?: string; card: MentorCard; replaces?: string; media?: ReadyScript['media']; proofMissing?: string;
  /** Written again in place (owner, 2026-12-15): the same id, so it keeps its slot, queue place and autopilot record. */
  keepId?: string; mayWrite?: () => Promise<boolean>; correction?: string; briefAccepted?: boolean }) {
  const settings = await resolvedSettings(); const studio = await loadStudioSettings(ctx.account);
  // A card planned as a stick skit stays a stick reel; every other planned reel is face + voice.
  const myFace = /\bstick\b/i.test(options.card?.format ?? '') ? undefined : faceAccountOf(ctx, studio);
  const ruleList = await loadMentorRuleList(ctx.workspace.id); const rules = ruleList.rules.map((rule) => rule.text);
  const seconds = options.seconds || studio.scriptSeconds || 45; const choice = stepText(settings, 'script'); const workDir = path.join(ctx.dir, 'work');
  const reelKind: ScriptReelKind = myFace ? 'face' : 'stick';
  // Metered next to the ready script, then carried to its voice and reel (usage.ts sidecarUsageFile).
  await fs.mkdir(readyScriptsDir(), { recursive: true }); const pendingUsage = path.join(readyScriptsDir(), `.usage-${randomUUID().slice(0, 12)}.jsonl`);
  const voice = await scriptVoice(ctx.workspace.id, options.keepId ?? options.replaces);
  const write = (feedback?: string, previous?: StickScript) => runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel, file: pendingUsage, task: 'script' }, () => writeStickScript({
    concept: options.concept, accountRules: rules, seconds, sourceText: options.sourceText, reelKind, voice,
    feedback, previous, jithu: isJithuStudio(ctx.account), settings: studio, textConfig: settings, choice, workDir,
  }));
  // Promise check (owner, 2026-12-14: "9 bite types" explained 1): the script must deliver all its first line promises.
  // The same check reads the account's approved rules (with line timings), a first-time listener's view and a native
  // Malayali ear (owner, 2026-12-15); one rewrite (2026-12-18), the best draft goes out, and a rewrite never changes the plan
  // (writeCheckedScript). If the promise still falls short, the card says so and the autopilot never makes it by itself.
  const visual = mentorVisualNotes(options.card);
  // A doctor's script never says a format or series name aloud (owner, 2026-12-18): found in code as well as by the checker.
  const doctorVoice = studio.niche !== 'business-ai' && !isJithuStudio(ctx.account);
  // Owner, 2026-12-15: understanding first; the planned length may grow by up to 10 s (3 s on a trial testing length).
  const range = lengthRange(seconds, options.concept, speakerRate(studio.scriptLanguage, voice));
  const check = (draft: StickScript) => runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel, file: pendingUsage, task: 'script-check' }, () => checkScriptPromise({ script: draft, seconds, plannedVisual: visual, settings: studio, accountRules: rules, range, ...(doctorVoice ? { labels: { series: options.card?.series } } : {}), textConfig: settings, choice, workDir }))
    .catch((error) => { console.error('[mentor] promise check failed:', error instanceof Error ? error.message : error); return null; });
  const reviewed=options.reviewed;
  if(reviewed && doctorVoice && JSON.stringify(dropLeadingLabels(reviewed.script.lines,options.card.series))!==JSON.stringify(reviewed.script.lines))throw Error('Remove speaker labels before approval.');
  const checked = reviewed ? {script:reviewed.script,verdict:await check(reviewed.script),log:[]} : await writeCheckedScript({ write, check, seconds, language: studio.scriptLanguage, planned: plannedNumbers(options.concept), range, feedback: options.feedback, previous: options.previous && !options.previous.duo ? options.previous : undefined });
  const verdict = checked.verdict;
  if(reviewed&&!verdict)throw Error('The reviewed script could not be checked. No script released.');
  // Last resort: a label still in front of a line after the rewrites ("Patient says: '…'") is cut off.
  const script = doctorVoice ? { ...checked.script, lines: dropLeadingLabels(checked.script.lines, options.card?.series) } : checked.script;
  for (const line of checked.log) console.log(`[mentor] "${script.title}": ${line}`);
  if (verdict?.notes) console.log(`[mentor] "${script.title}": noted, not rewritten: ${verdict.notes}`);
  const promiseWarning = verdict && !verdict.delivered ? `Promises ${verdict.promise}; missing ${verdict.missing}`.slice(0, 200) : undefined;
  // Still hard to follow after the rewrites (owner, 2026-12-15): it needs a look before it goes out.
  const clarityWarning = verdict && verdict.unclear.length >= CLARITY_HOLD_LINES ? `A first-time viewer gets lost at ${verdict.unclear.map((item) => `line ${item.line} (${item.why})`).join('; ')}`.slice(0, 240) : undefined;
  if (options.mayWrite && !await options.mayWrite()) { await fs.rm(pendingUsage, { force: true }); return null; } // made meanwhile: the new script is not used
  if (options.replaces && options.replaces !== options.keepId) await fs.rm(path.join(readyScriptsDir(), `${options.replaces}.json`), { force: true });
  const ready: ReadyScript = { id: options.keepId ?? `mentor-${randomUUID().slice(0, 12)}`, title: script.title, lines: script.lines, ...(myFace ? { myFace } : {}), account: ctx.workspace.id, createdAt: new Date().toISOString(), mentor: options.card,
    rulesVersion: ruleList.version, ...(visual ? { notes: visual } : {}),
    ...(reviewed ? {askFirst:true,doctor:reviewed.presenter==='both'?undefined:reviewed.presenter,notes:['Presenter: '+reviewed.presenter,reviewed.voice,visual].filter(Boolean).join('\n')} : {}), ...(promiseWarning ? { promiseWarning } : {}), ...(clarityWarning ? { clarityWarning } : {}), ...(verdict?.notes ? { checkNotes: verdict.notes } : {}),
    ...(options.card.brief ? { briefChecks: checkScript(options.card.brief, script, speakerRate(studio.scriptLanguage, voice)) } : {}), ...(options.briefAccepted ? { briefAccepted: true } : {}),
    ...(options.media?.length ? { media: options.media } : {}), ...(options.proofMissing ? { proofMissing: options.proofMissing } : {}),
    ...(options.correction ? { askFirst: true, correction: { note: options.correction, at: new Date().toISOString() } } : {}) };
  await fs.mkdir(readyScriptsDir(), { recursive: true });
  const file = path.join(readyScriptsDir(), `${ready.id}.json`); const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify(ready, null, 2)); await fs.rename(tmp, file);
  await moveUsage(pendingUsage, sidecarUsageFile(file));
  return ready;
}
const mentorRequests = new RequestLedger(() => path.join(studioDir(), 'mentor-requests'));
/** Doctors have advertising rules (NMC, dental council); a business account does not. */
const doctorAccount = async (account: string) => { const niche = (await workspaceFor(account).catch(() => undefined))?.niche; return account !== PERSONAL_WORKSPACE.id && !['business', 'business-ai', 'landscape'].includes(String(niche ?? '')); };
const mentorScriptRoute = async (req: express.Request, res: express.Response) => {
  const accountId = String(req.body?.account ?? '');
  const ctx = await shareStudio(accountId, 'admin');
  if (!ctx) return void res.status(404).json({ error: `No PractiReel account "${accountId}".` });
  const reel = (req.body?.reel ?? {}) as Parameters<typeof mentorConcept>[0];
  let asked: ReturnType<typeof readBrief>;
  try { asked = readBrief(req.body?.brief); } catch (error) { return void res.status(400).json({ error: error instanceof Error ? error.message : 'The brief could not be read.' }); }
  const mode = reelMode(mentorCard(req.body?.reel ?? {}, req.body?.day, req.body?.plan));
  let reviewed;
  try { reviewed=reviewedDraft(accountId,req.body?.reviewedDraft,asked?.controls.hook,mode==='film'); }
  catch {return void res.status(400).json({error:'Invalid reviewed draft. Check the opening, presenter and script.'});}
  const answer = asked ? answerBrief(asked, mode, { doctor: await doctorAccount(accountId) }) : undefined;
  // It cannot be made as asked: nothing is written until someone decides (a rule for doctors is never waved through).
  if (answer?.hold && (req.body?.acceptBrief !== true || answer.conflicts.length)) return void res.status(409).json({ error: `Not written: ${answer.hold}.`, brief: answer });
  const media = await mentorProofMedia(req.body?.media);
  const proofMissing = typeof req.body?.proofMissing === 'string' ? req.body.proofMissing.trim().slice(0, 300) : '';
  const proofLine = media.length ? `\nReal screen recordings and screenshots are attached and will be shown on the lines about them; write those lines so they point at what is on screen: ${media.map((item, i) => `${i + 1}) ${item.note}`).join('; ')}.` : '';
  // Written again (owner, 2026-12-15): a script not made yet is rewritten IN PLACE (same id: its slot, queue place and
  // autopilot record stay); a reel the autopilot made that waits for a slot more than 3 hours away is made again
  // (force: the owner's "Make again", any time). Anything else already made is left as it is: rulesOnly answers made.
  await hydrateProjects();
  const replaces = mentorId(req.body?.replaces) || undefined;
  const rulesOnly = req.body?.rulesOnly === true; const force = req.body?.force === true;
  const old = replaces ? await readMentorScript(replaces) : null;
  const record = replaces ? await loadAutopilot(replaces) : undefined;
  const inPlace = Boolean(old && scriptUnmade(ctx.workspace.id, old, record));
  const remake = !inPlace && !old && req.body?.remake === true && canRemake(record, new Date(), force);
  const decision = mentorWriteDecision({ replaces: Boolean(replaces), old: Boolean(old), inPlace, remake, rulesOnly, newTopic: req.body?.newTopic === true, record });
  if ('made' in decision) return void res.json({ made: true, reason: decision.made });
  const newTopic = decision.write === 'new-topic';
  if (newTopic) await dropRecord(record, 'Replaced by a new version in the Mentor');
  let card = mentorCard(req.body?.reel ?? {}, req.body?.day, req.body?.plan);
  if (old && req.body?.keepMedia === true) card = old.mentor; // a script from an older week plan: its own card
  else if (old && inPlace && (rulesOnly || old.mentor.movedFrom || old.mentor.placedAt)) card = { ...card, ...slotOf(old.mentor) };
  // a rewrite without a brief of its own keeps the one it had, so the test survives it
  const brief = asked ?? old?.mentor.brief ?? record?.brief; if (brief) card = { ...card, brief };
  const requestId = requestIdFrom(req.body?.requestId); if (requestId) card = { ...card, requestId };
  if (remake && record) card = { ...card, day: record.day, time: record.time, ...(record.movedFrom ? { movedFrom: record.movedFrom } : {}), ...(record.placedAt ? { placedAt: record.placedAt } : {}) };
  const mediaKept = old && req.body?.keepMedia === true && !media.length ? old.media ?? [] : media;
  // R6 (2026-12-18): written at night for the day after tomorrow: its AI calls go through the Batch API until 6:30 am
  // (half price where the account pays per call; a call not done in time runs the normal way).
  const now_ = new Date(); const nightUntil = req.body?.night === true && isNight(now_) ? nightBatchUntil(new Date(now_.getTime() + 2 * 86400_000), now_) : 0;
  const ready = await runWithUsage(nightUntil ? { batchUntil: nightUntil } : {}, () => writeMentorReady(ctx, {
    reviewed, media: mediaKept, proofMissing: proofMissing || (req.body?.keepMedia === true ? old?.proofMissing : undefined) || undefined,
    concept: [mentorConcept(reel) + proofLine, brief ? briefConcept(brief) : ''].filter(Boolean).join('\n'), seconds: brief?.controls.seconds ?? (Number(reel.seconds) || undefined), briefAccepted: Boolean(answer?.hold) || old?.briefAccepted, previous: scriptFromBody(req.body?.previous),
    feedback: typeof req.body?.feedback === 'string' ? req.body.feedback.slice(0, 1500) : undefined,
    replaces, keepId: inPlace || remake ? replaces : undefined,
    correction: inPlace && typeof req.body?.correction === 'string' && req.body.correction.trim() ? req.body.correction.trim().slice(0, 1000) : undefined,
    // the script is written over minutes: still not made (or still fine to make again) when it is ready?
    mayWrite: inPlace ? async () => { await hydrateProjects(); const now = await readMentorScript(replaces!); return Boolean(now && scriptUnmade(ctx.workspace.id, now, await loadAutopilot(replaces!))); }
      : remake ? async () => canRemake(await loadAutopilot(replaces!), new Date(), force) : undefined,
    // what the mentor planned (day, format, why, the reel it adapts): shown with the script, apart from other scripts
    card,
  }));
  if (!ready) return void res.json({ made: true, reason: 'It was made while the new script was being written.' });
  if (remake && record) await startRemake(ready as ReadyScript & { mentor: MentorCard }, record);
  res.json({ id: ready.id, title: ready.title, lines: ready.lines, rulesVersion: ready.rulesVersion, ...(remake ? { remade: true } : {}), ...(answer ? { brief: answer } : {}), ...(brief ? { briefChecks: ready.briefChecks ?? [], testMissed: testMissed(brief, ready.briefChecks ?? []) } : {}), url: `/?mode=stick-reel&ready=${encodeURIComponent(ready.id)}` });
};
/** The script a request already wrote, when PractiReel stopped before it could keep the answer. */
async function scriptOfRequest(requestId: string, account: string) {
  const item = (await loadReadyMentorScripts()).find((script) => script.mentor.requestId === requestId && (script.account ?? PERSONAL_WORKSPACE.id) === account);
  return item ? { id: item.id, title: item.title, lines: item.lines, rulesVersion: item.rulesVersion, ...(item.mentor.brief ? { briefChecks: item.briefChecks ?? [], testMissed: testMissed(item.mentor.brief, item.briefChecks ?? []) } : {}) } : null;
}
app.post('/api/mentor/script', route(async (req, res) => {
  const requestId = requestIdFrom(req.body?.requestId); if (!requestId) return mentorScriptRoute(req, res);
  const account = String(req.body?.account ?? '');
  const begun = await mentorRequests.begin(requestId, account);
  if (begun.start) { const written = await scriptOfRequest(requestId, account).catch(() => null); if (written) { await mentorRequests.finish(requestId, account, 200, written); return void res.json({ ...written, repeated: true, state: 'done' }); } }
  if (!begun.start) return void res.status(begun.record.state === 'done' ? begun.record.status ?? 200 : 202).json({ ...(begun.record.answer as object | undefined ?? {}), repeated: true, state: begun.record.state });
  // the answer is kept before it is sent: the caller may be gone by the time the script is written
  let status = 500; let answer: unknown = { error: 'It stopped before an answer.' };
  const send = res.json.bind(res); res.json = ((body: unknown) => { status = res.statusCode; answer = body; return res; }) as typeof res.json;
  try { await mentorScriptRoute(req, res); }
  catch (error) { status = 500; answer = { error: error instanceof Error ? error.message : String(error) }; }
  await mentorRequests.finish(requestId, account, status, answer); res.json = send;
  res.status(status).json(answer);
}));
/** What became of a request: asked before it is sent again, so an uncertain one is never done twice. */
app.post('/api/mentor/request', route(async (req, res) => {
  const requestId = requestIdFrom(req.body?.requestId); if (!requestId) return void res.status(400).json({ error: 'Send a requestId.' });
  const record = await mentorRequests.get(requestId);
  if (!record || record.account !== String(req.body?.account ?? '')) return void res.json({ state: 'unknown' });
  if (record.state === 'failed') { const written = await scriptOfRequest(requestId, record.account); if (written) return void res.json({ ...record, state: 'done', status: 200, answer: written }); }
  res.json(record);
}));
/** Which parts of a brief this clinic's reel can do, before anything is written or paid for. */
app.post('/api/mentor/brief-check', route(async (req, res) => {
  const account = String(req.body?.account ?? ''); if (!(await loadWorkspaces()).workspaces.some((w) => w.id === account)) return void res.status(404).json({ error: `No PractiReel account "${account}".` });
  try {
    const brief = readBrief(req.body?.brief); if (!brief) return void res.status(400).json({ error: 'Send a brief.' });
    res.json({ reviewedDraftVersion:account==="roots-co-dentistry"?1:undefined, brief: answerBrief(brief, reelMode({ film: req.body?.film === true, format: typeof req.body?.format === 'string' ? req.body.format : undefined }), { doctor: await doctorAccount(account) }) });
  } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : String(error) }); }
}));
/** The slot fields a script keeps when it is written again (where the queue moved it, or where the owner put it). */
const slotOf = (card: MentorCard) => ({ day: card.day, ...(card.time ? { time: card.time } : {}), ...(card.movedFrom ? { movedFrom: card.movedFrom } : {}), ...(card.placedAt ? { placedAt: card.placedAt } : {}) });
/** A mentor script nobody made yet: no reel with its title, and its autopilot record (if any) is not making or made. */
function scriptUnmade(account: string, item: ReadyScript, record?: AutopilotRecord) {
  if (reelTitled(account, item.title)) return false;
  return !record || ['notified', 'filming', 'skipped'].includes(record.state) || (record.state === 'failed' && !record.projectId);
}
/** Hold (on) or release a script while the mentor app writes it again; a made reel waiting for its slot holds on its record. */
app.post('/api/mentor/script-hold', route(async (req, res) => {
  const id = mentorId(req.body?.id); if (!id) return void res.status(400).json({ error: 'Not a mentor script.' });
  const rewriting = req.body?.on === true ? new Date().toISOString() : undefined;
  const item = await readMentorScript(id);
  if (item) { await writeMentorScript({ ...item, rewriting }); return void res.json({ held: Boolean(rewriting) }); }
  const record = await loadAutopilot(id);
  if (record) { await saveAutopilot({ ...record, rewriting }); return void res.json({ held: Boolean(rewriting) }); }
  res.json({ held: false });
}));
/** For the mentor app after a rules change: every mentor script and made reel of an account still to go out, with the
 *  rules version each was written with and its slot. Scripts made by hand (no record) are not listed. */
app.post('/api/mentor/scripts-state', route(async (req, res) => {
  const account = String(req.body?.account ?? ''); await hydrateProjects();
  const { version } = await loadMentorRuleList(account);
  const records = await loadAutopilotRecords(); const scripts: Record<string, unknown> = {};
  for (const item of await loadReadyMentorScripts()) {
    if ((item.account ?? PERSONAL_WORKSPACE.id) !== account || item.mentor.asked || !scriptUnmade(account, item, records.get(item.id))) continue;
    scripts[item.id] = { state: 'script', title: item.title, lines: item.lines, rulesVersion: item.rulesVersion ?? 0, at: postMoment(item.mentor)?.getTime() ?? 0,
      ...(filmsIt(item.mentor) ? { film: true } : {}), card: item.mentor };
  }
  for (const record of records.values()) {
    if (record.account !== account || scripts[record.id] || record.state !== 'held') continue;
    scripts[record.id] = { state: 'held', title: record.title, rulesVersion: record.rulesVersion ?? 0, at: postMoment(record)?.getTime() ?? 0,
      ...(record.film ? { film: true } : {}), ...(record.kept ? { kept: true } : {}), ...(record.narrationId && !record.approved ? { auto: true } : {}), ...(record.approved ? { approved: true } : {}) };
  }
  res.json({ version, scripts });
}));
/** Write a mentor script file whole (a temp file, then renamed: a reader never sees half a file). */
async function writeMentorScript(item: ReadyScript) {
  const file = scriptFile(item.id); const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify(item, null, 2)); await fs.rename(tmp, file);
}
/** Option b (owner, 2026-12-15): a made reel is made again with the new script now. The old reel is renamed "· old
 *  rules" and kept as the fallback: if making it again fails, it goes back in the queue at the same slot. */
async function startRemake(item: ReadyScript & { mentor: MentorCard }, record: AutopilotRecord) {
  const old = record.projectId ? projects.get(record.projectId) : undefined;
  if (old) { old.name = `${record.title} · old rules`; await touchProject(old); }
  console.log(`[autopilot] ${record.id} (${record.account}): making "${item.title}" again with new rules (was "${record.title}")`);
  await autopilotMake(item, { ...record, title: item.title, early: true, rewriting: undefined, error: undefined, projectId: undefined, narrationId: undefined,
    previous: { projectId: record.projectId!, title: record.title, narrationId: record.narrationId, rulesVersion: record.rulesVersion } });
}
/** Making it again failed: the earlier reel goes back to its slot (its name back too); the new script is dropped. */
async function restorePrevious(record: AutopilotRecord, why: string) {
  const prev = record.previous!; const project = projects.get(prev.projectId);
  if (project) { project.name = prev.title; await touchProject(project); }
  await fs.rm(scriptFile(record.id), { force: true });
  await saveAutopilot({ ...record, state: 'held', title: prev.title, projectId: prev.projectId, narrationId: prev.narrationId, rulesVersion: prev.rulesVersion,
    previous: undefined, early: undefined, startedAt: undefined, error: undefined, rewriting: undefined });
  console.log(`[autopilot] ${record.id}: making it again failed (${why}); the earlier reel stays at ${record.day} ${record.time}`);
  void notify(record.account, { title: 'Kept the earlier version', body: `${prev.title}: it could not be made again with the new rules (${why}). The earlier reel still goes out ${clockLabel(record.time)}.`.slice(0, 180), url: '/?mode=stick-reel', tag: `autopilot-${record.id}` }, 'owner');
}
/** A reel dropped or replaced in the Mentor stops here too (R3, 2026-12-18): its autopilot record, made or not, is marked
 *  dropped so it is never made or posted by itself. Too late once it is posting or posted. */
async function dropRecord(record: AutopilotRecord | undefined, why: string) {
  if (!record) return 'none' as const;
  if (record.state === 'posting' || record.state === 'posted') return 'posted' as const;
  await saveAutopilot({ ...record, state: 'skipped', dropped: new Date().toISOString(), error: why, rewriting: undefined });
  console.log(`[mentor] ${record.id}: ${why} (was ${record.state}); it will not be posted`);
  return 'stopped' as const;
}
app.post('/api/mentor/ready-remove', route(async (req, res) => {
  const id = String(req.body?.id ?? ''); if (!/^mentor-[\w-]{1,56}$/.test(id)) return void res.status(400).json({ error: 'Not a mentor script.' });
  await fs.rm(path.join(readyScriptsDir(), `${id}.json`), { force: true });
  const reel = await dropRecord(await loadAutopilot(id), 'Dropped in the Mentor');
  res.json({ removed: true, reel });
}));
/** Every clinic for the growth plans in Customers: only the fields of growth-profile.ts, never a login, phone or cost. */
app.get('/api/mentor/growth-profiles', route(async (req, res) => {
  if (!mentorTokenMatches(mentorToken, req.get('x-mentor-token'))) return void res.status(403).json({ error: 'Not allowed.' });
  const { paused } = await loadAutopost(); const { workspaces } = await loadWorkspaces();
  const read = async (file: string) => { const stat = await fs.stat(file).catch(() => null); return { at: stat?.mtimeMs ?? 0, value: stat ? await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as unknown) : undefined }; };
  const base = (await fs.stat(path.join(CONFIG_DIR, 'workspaces.json')).catch(() => null))?.mtimeMs ?? 0;
  const skipped: Array<{ id: string; error: string }> = [];
  const profiles = await Promise.all(workspaces.map(async (workspace) => {
    try {
      const [clinic, studio] = await Promise.all([read(path.join(brandDir(workspace.id), 'clinic.json')), read(path.join(brandDir(workspace.id), 'stick-studio.json'))]);
      const at = Math.max(base, clinic.at, studio.at, Date.parse(paused?.[workspace.id]?.at ?? '') || 0);
      return growthProfile({ workspace, clinic: clinic.value, studio: studio.value, paused: accountPaused({ paused }, workspace.id), changedAt: new Date(at) });
    } catch (error) { skipped.push({ id: workspace.id, error: error instanceof SyntaxError ? 'its file could not be read' : 'could not be read' }); return null; }
  }));
  // complete: false tells Customers that a clinic missing here was not removed
  res.json({ at: new Date().toISOString(), complete: !skipped.length, skipped, profiles: profiles.filter(Boolean) });
}));
/** What each published reel of a clinic was like (length, opening, ending, pace, language): facts only, no transcript. */
app.post('/api/mentor/growth-reels', route(async (req, res) => {
  const account = String(req.body?.account ?? ''); if (!(await loadWorkspaces()).workspaces.some((w) => w.id === account)) return void res.status(404).json({ error: `No PractiReel account "${account}".` });
  await hydrateProjects();
  const mine = [...projects.values()].filter((project) => projectWorkspaceId(project) === account && project.instagramPost?.status === 'published' && project.instagramPost.mediaId);
  const reels = (await Promise.all(mine.map(async (project) => { try { return reelFacts(project, await readAutoJob(project)); } catch { return null; } }))).filter((reel) => reel !== null);
  res.json({ at: new Date().toISOString(), reels, languages: spokenLanguages(reels) });
}));
/** Pause or start one clinic: nothing of it is made or posted while it is paused; its queue moves along. */
app.post('/api/mentor/account-pause', route(async (req, res) => {
  const account = String(req.body?.account ?? ''); if (typeof req.body?.paused !== 'boolean') return void res.status(400).json({ error: 'Send { account, paused: true | false }.' });
  if (!(await loadWorkspaces()).workspaces.some((w) => w.id === account)) return void res.status(404).json({ error: `No PractiReel account "${account}".` });
  const autopost = await loadAutopost(); const paused = setAccountPause(autopost.paused, account, req.body.paused, req.body?.reason);
  await fs.mkdir(studioDir(), { recursive: true }); await fs.writeFile(autopostFile(), JSON.stringify({ ...autopost, paused }, null, 1));
  console.log(`[autopilot] ${account} ${req.body.paused ? 'paused' : 'started again'} from Customers`);
  res.json({ account, paused: Boolean(paused[account]) });
}));
// The insights morning run (Oracle ~/phone-insights/daily.py) tells the owner when it could not read an account
// (phone off, Instagram not answering, bad data) and when a retry fixed it. Owner only; the mentor token is the check.
app.post('/api/mentor/notify', route(async (req, res) => {
  const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const title = text(req.body?.title, 80); const body = text(req.body?.body, 300);
  if (!title || !body) return void res.status(400).json({ error: 'A title and a body are needed.' });
  const tag = text(req.body?.tag, 60).replace(/[^\w-]/g, '') || 'insights-run';
  const sent = await notify(PERSONAL_WORKSPACE.id, { title, body, url: 'https://mentor.srshti.co.in/', tag }, true);
  res.json({ sent });
}));// ---- Mentor autopilot (server/mentor-autopilot.ts, owner 2026-12-13): a planned mentor script nobody made by its
// posting time gets a notification, and 10 minutes later is made (voice + reel) and posted to Instagram as a trial
// reel. Since 2026-12-14 (owner) it is an auto-share trial: Instagram shares it with followers by itself if it does well. One record per script in stick-studio/autopilot/.
const autopilotDir = () => path.join(studioDir(), 'autopilot');
const autopilotFile = (id: string) => path.join(autopilotDir(), `${id.replace(/[^\w-]/g, '')}.json`);
const loadAutopilot = (id: string) => fs.readFile(autopilotFile(id), 'utf8').then((text) => JSON.parse(text) as AutopilotRecord, () => undefined);
async function saveAutopilot(record: AutopilotRecord) {
  await fs.mkdir(autopilotDir(), { recursive: true });
  await fs.writeFile(autopilotFile(record.id), JSON.stringify({ ...record, updatedAt: new Date().toISOString() }, null, 1));
}
/** The newest reel of an account with this title (an automatic reel is named after its script). */
const reelTitled = (account: string, title: string) => [...projects.values()]
  .filter((project) => projectWorkspaceId(project) === account && project.name.trim() === title.trim())
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
/** The reel of an autopilot record: its project, else the reel made from its voice, else the newest with its title. */
async function reelForRecord(record: AutopilotRecord) {
  if (record.projectId) return projects.get(record.projectId);
  if (record.narrationId) {
    const ctx = await shareStudio(record.account, 'admin').catch(() => null);
    const voice = ctx ? narrationJobs.get(record.narrationId) ?? await voiceFromDisk(record.narrationId, ctx.dir).catch(() => undefined) : undefined;
    const file = voice?.uploadId ? await readUpload(await uploadsDir(), voice.uploadId).then((upload) => upload.file, () => '') : '';
    const made = file ? [...projects.values()].find((project) => project.sourcePath === file) : undefined;
    if (made) return made;
  }
  return reelTitled(record.account, record.title);
}
/** An approved reel whose reel did not start goes back to "approved" (started again before its slot); after
 *  APPROVED_TRIES it waits in "Needs you" with a notification. */
async function approvedBack(record: AutopilotRecord, why: string) {
  const tries = (record.tries ?? 0) + 1;
  console.error(`[autopilot] ${record.id} (${record.account}): approved reel did not start (${why}), try ${tries}`);
  if (tries >= APPROVED_TRIES) {
    await saveAutopilot({ ...record, state: 'failed', tries, error: why });
    void notify(record.account, { title: "Your reel didn't start", body: `${record.title}: ${why} Open it and press Make it.`.slice(0, 180), url: '/#home', tag: `autopilot-${record.id}` }, true);
    return;
  }
  await saveAutopilot({ ...record, state: 'approved', tries, error: why });
}
/**
 * Start the reel of an approved mentor script: from its saved voice (with the choices the phone sent when it was
 * approved, else the account's automatic ones), or, if the voice is gone or failed, voice and reel from the saved
 * script. `by`: the autopilot (before its slot) or a person's "Make it". Returns the reel, or null while the voice is
 * still being made.
 */
async function startApprovedReel(record: AutopilotRecord, by: 'autopilot' | 'person', batchUntil?: number): Promise<string | null> {
  const ctx = await shareStudio(record.account, 'admin'); if (!ctx) throw new Error(`No PractiReel account "${record.account}".`);
  const studio = await loadStudioSettings(ctx.account); const settings = await resolvedSettings();
  const request = { ...(record.reelRequest ?? { ...applyBrief(autoReelRequest(record.title, studio.hybridStyle === 'photo'), record.brief, 'ai'), media: record.script?.media ?? [] }), ...(batchUntil ? { batchUntil } : {}) };
  const voice = record.narrationId ? narrationJobs.get(record.narrationId) ?? await voiceFromDisk(record.narrationId, ctx.dir) : undefined;
  if (voice?.state === 'running' && Date.now() - voice.startedAt < 20 * 60_000) return null; // the voice is still being made
  const started = new Date().toISOString();
  return runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel }, async () => {
    if (voice?.state === 'ready' && voice.uploadId) {
      const projectId = await startHybridReel(ctx, { ...request, narrationId: voice.id, title: record.title }, true);
      await saveAutopilot({ ...record, state: 'making', projectId, startedAt: started, error: undefined, ...(batchUntil ? { night: true } : {}) });
      console.log(`[autopilot] ${record.id} (${record.account}): ${by === 'person' ? 'Make it' : batchUntil ? 'made overnight' : 'approved reel not started, making it'} from its voice: "${record.title}" (${projectId})`);
      return projectId;
    }
    if (!record.script?.lines.length) throw new Error('Its voice is gone and its script was not kept.');
    const job = await startNarration(ctx, { script: { title: record.title, lines: record.script.lines }, myVoice: true, then: { ...request, title: record.title }, instruction: record.script.instruction, doctor: record.script.doctor }, true);
    await saveAutopilot({ ...record, state: 'making', narrationId: job.id, projectId: undefined, startedAt: started, error: undefined, ...(batchUntil ? { night: true } : {}) });
    console.log(`[autopilot] ${record.id} (${record.account}): ${by === 'person' ? 'Make it' : batchUntil ? 'made overnight' : 'approved reel not started'}: voice and reel again from its script`);
    return job.id;
  });
}
async function autopilotMake(item: ReadyScript & { mentor: MentorCard }, record: AutopilotRecord, batchUntil?: number, facesBy?: number) {
  const account = item.account ?? PERSONAL_WORKSPACE.id;
  try {
    const ctx = await shareStudio(account, 'admin'); if (!ctx) throw new Error(`No PractiReel account "${account}".`);
    const studio = await loadStudioSettings(ctx.account); const settings = await resolvedSettings();
    const job = await runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel },
      () => startNarration(ctx, { script: { title: item.title, lines: item.lines }, myVoice: true,
        then: { ...(isStickSkit(item.mentor) ? stickSkitRequest(item.title) : applyBrief(autoReelRequest(item.title, studio.hybridStyle === 'photo'), item.mentor.brief, 'ai')), media: (item.media ?? []).map(({ uploadId, note }) => ({ uploadId, note })), ...(batchUntil ? { batchUntil } : {}), ...(facesBy ? { facesBy } : {}) } }, true, item));
    await saveAutopilot({ ...record, state: 'making', startedAt: new Date().toISOString(), narrationId: job.id, rulesVersion: item.rulesVersion ?? 0, rewriting: undefined, ...(item.mentor.brief ? { brief: item.mentor.brief, briefChecks: item.briefChecks } : {}) });
    console.log(`[autopilot] ${item.id} (${account}): ${record.night ? 'making overnight' : 'making'} "${item.title}"`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (record.previous) return void await restorePrevious(record, message);
    if (record.night) return void await nightBack(record, message);
    await saveAutopilot({ ...record, state: 'failed', error: message });
    void notify(account, { title: 'The automatic reel did not start', body: `${item.title}: ${message}`.slice(0, 180), url: '/?mode=stick-reel', tag: `autopilot-${item.id}` }, 'owner');
  }
}
/** The usage limit is over: the steps that stopped run again; finished steps (voice, pictures) are kept. */
async function carryOnAfterLimit(record: AutopilotRecord, project: Project, job: AutoJob) {
  const stopped = job.stages.filter((s) => s.state === 'failed' || s.state === 'running').map((s) => s.id);
  if (!resetStages(job, stopped)) { // nothing to run again: a real failure, told like one
    await saveAutopilot({ ...record, state: 'failed', error: job.error || 'The reel could not be made.' }); return;
  }
  await persistAutoJob(project, job);
  await saveAutopilot({ ...record, startedAt: new Date().toISOString() });
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[autopilot] ${record.id} (${record.account}): usage limit over, carrying on with "${record.title}" from ${stopped.join(', ')}`);
}
/** 2 hours before its slot (or as soon as it is known, if later): a reel waiting for the limit, or one that failed
 *  overnight, is told to the owner once, while there is still time to do something. */
async function lateAlerts() {
  for (const record of (await loadAutopilotRecords()).values()) {
    if (!lateAlertDue(record, new Date()) || !(await postingOn(record.account))) continue;
    await saveAutopilot({ ...record, lateToldAt: new Date().toISOString() });
    const waiting = record.state === 'making' && record.limit;
    void notify(record.account, { title: `Your ${clockLabel(record.time)} reel is not ready`,
      body: `${record.title}: ${waiting ? `it stopped at the Claude usage limit. It carries on by itself after ${clockLabel(indiaSlot(new Date(record.limit!.until)).time)} and may post late.` : 'it failed while being made overnight. Open it and make it again.'}`.slice(0, 180),
      url: record.projectId ? `/#reel-${encodeURIComponent(record.projectId)}` : '/#home', tag: `autopilot-${record.id}` }, 'owner');
    console.log(`[autopilot] ${record.id} (${record.account}): not ready for ${record.day} ${record.time}, owner told`);
  }
}
/** A reel being made by the autopilot: post it as a trial once it is finished; tell the owner when it is out or fails. */
async function autopilotFollow(record: AutopilotRecord) {
  const fail = async (error: string) => {
    if (record.previous) return restorePrevious(record, error); // made again with new rules: the earlier reel keeps the slot
    if (record.night && record.early) return nightBack(record, error); // still being made overnight: quietly in "Needs you" (7 am summary)
    await saveAutopilot({ ...record, state: 'failed', error });
    void notify(record.account, { title: record.approved ? 'Your reel failed' : 'The automatic reel failed', body: `${record.title}: ${error}`.slice(0, 180), url: '/?mode=stick-reel', tag: `autopilot-${record.id}` }, record.approved ? true : 'owner');
  };
  const project = await reelForRecord(record);
  const age = Date.now() - Date.parse(record.startedAt ?? record.updatedAt);
  if (!project) {
    const voice = record.narrationId ? narrationJobs.get(record.narrationId) : undefined;
    // Approved by a person: the reel did not start (or the voice failed); it goes back to "approved", so the reel is
    // started again from the saved voice or script before its slot, instead of being lost.
    if (record.approved && (voice?.state === 'failed' || voice?.error || (!voice && age > 30 * 60_000))) return approvedBack(record, voice?.error || (voice ? 'The voice could not be made.' : 'It stopped (the app restarted).'));
    if (voice?.state === 'failed' || voice?.error) return fail(voice.error || 'The voice could not be made.');
    if (!voice && age > 2 * 3600_000) return fail('It stopped (the app restarted). Make it from the script.');
    return;
  }
  if (!record.projectId) { record.projectId = project.id; await saveAutopilot(record); }
  if (record.state === 'making') {
    const job = autoJobs.get(project.id) ?? await readAutoJob(project);
    if (job?.state === 'failed') {
      // Claude's usage limit: it waits for the reset, then carries on from the step that stopped (2026-12-22, Jithu's
      // 7 pm reel). A reel made again with new rules keeps its earlier version instead (fail puts it back).
      if (record.limit && Date.now() < Date.parse(record.limit.until)) return;
      if (record.limit && Date.parse(record.limit.until) > (job.finishedAt ?? 0)) return carryOnAfterLimit(record, project, job);
      const until = record.previous ? null : limitWait({ error: job.error, failedAt: job.finishedAt ?? Date.now(), tries: record.limit?.tries ?? 0, slot: postMoment(record) });
      if (!until) return fail(job.error || 'The reel could not be made.');
      await saveAutopilot({ ...record, limit: { until: until.toISOString(), tries: (record.limit?.tries ?? 0) + 1 } });
      console.warn(`[autopilot] ${record.id} (${record.account}): "${record.title}" stopped at the Claude usage limit; carries on by itself at ${until.toISOString()}`);
      return;
    }
    if (job?.state !== 'completed') { if (age > 12 * 3600_000) await fail('It took too long.'); return; }
    if (clipRuns.has(project.id)) return; // a clip edit is being saved: it goes out once that is done
    if(record.brief?.director && !job.audit && !job.inspectionError) {
      job.directorBrief=record.brief;
      await inspectDirected(project,job); await persistAutoJob(project,job);
    }
    if(record.brief?.director && (!record.approvedExport || record.approvedExport!==await currentExport(project,job))) {
      await saveAutopilot({...record,state:'held',kept:true,early:undefined,approvedExport:undefined,error:job.inspectionError});
      return;
    }
    const needsLook = reelNeedsLook(await loadHybridPlan(path.join(project.workDir, 'auto')));
    if (record.previous && needsLook) return fail(needsLook.short);
    const slotAt = postMoment(record);
    // Made overnight with a face moment that became a picture (or pictures missing): it waits in "Needs you" (7 am summary).
    if (record.night && record.early && needsLook) {
      await saveAutopilot({ ...record, state: 'skipped', early: undefined, error: needsLook.error });
      return;
    }
    // made again with new rules, or approved and made, before its slot: it waits for its slot like any made reel
    if (record.early || (record.approved && slotAt && slotAt.getTime() > Date.now())) {
      await saveAutopilot({ ...record, state: 'held', early: undefined, previous: undefined, startedAt: undefined, error: undefined });
      console.log(`[autopilot] ${record.id}: ${record.night ? 'made overnight' : 'made again with new rules'}; waits for ${record.day} ${record.time}`);
      return;
    }
    if (needsLook) { // a face moment became a picture, or pictures are missing: the owner looks first
      await saveAutopilot({ ...record, state: 'skipped', error: needsLook.error });
      void notify(record.account, { title: 'Made, but check it before posting', body: `${record.title}: ${needsLook.error}. It was not posted.`.slice(0, 180), url: `/#reel-${encodeURIComponent(project.id)}`, tag: `autopilot-${record.id}` }, 'owner');
      return;
    }
    if (!(await postingOn(record.account))) { // paused while it was being made: it waits in the queue for its slot
      await saveAutopilot({ ...record, state: 'held' });
      void notify(record.account, { title: 'Made, not posted', body: `${record.title}: auto posting is paused, so it waits in the queue for the next slot.`.slice(0, 180), url: `/#reel-${encodeURIComponent(project.id)}`, tag: `autopilot-${record.id}` }, 'owner');
      return;
    }
    if ((await loadAutopilot(record.id))?.dropped) return; // dropped in the Mentor while it was being made: never posted
    // Her own video and an approved reel go out as the plan says (a main reel is a normal post); every unchecked AI reel is a trial.
    if (project.instagramPost && !['failed', 'draft', 'cancelled'].includes(project.instagramPost.status)) { await saveAutopilot({ ...record, state: 'posting' }); return; } // someone posted or scheduled it already
    try { await sendToInstagram(project, { now: true, trial: postsAsTrial(record), admin: true }); await saveAutopilot({ ...record, state: 'posting' }); }
    catch (error) { await fail(error instanceof Error ? error.message : String(error)); }
    return;
  }
  const post = await refreshInstagramPost(project);
  if (post?.status === 'published') {
    await saveAutopilot({ ...record, state: 'posted' });
    void notify(record.account, post.trial
      ? { title: 'Posted as a trial reel', body: `${record.title}: non-followers see it first; Instagram shares it with your followers if it does well.`, url: `/#reel-${encodeURIComponent(project.id)}`, tag: `autopilot-${record.id}` }
      : { title: 'Your reel is on Instagram', body: `${record.title}: posted at its planned time.`, url: `/#reel-${encodeURIComponent(project.id)}`, tag: `autopilot-${record.id}` });
  } else if (post?.status === 'failed') {
    // PostPilot was down for longer than one sending waits: the slot is not lost, the reel is sent again later.
    const tries = record.resend?.tries ?? 0;
    if (record.resend?.at) {
      if (Date.now() < Date.parse(record.resend.at) || (await loadAutopilot(record.id))?.dropped) return;
      if (!(await postingOn(record.account))) return void await saveAutopilot({ ...record, state: 'held', resend: undefined });
      await saveAutopilot({ ...record, resend: { tries } });
      try { await sendToInstagram(project, { now: true, trial: postsAsTrial(record), admin: true }); }
      catch (error) { if ((await refreshInstagramPost(project))?.status === 'failed') await fail(error instanceof Error ? error.message : String(error)); }
      return;
    }
    const at = post.again ? resendAt(tries, new Date()) : null;
    if (!at) return fail(post.error || 'Instagram did not take it.');
    await saveAutopilot({ ...record, resend: { at: at.toISOString(), tries: tries + 1 } });
    if (!tries) void notify(record.account, { title: 'Your reel is delayed', body: `${record.title}: the posting service is not answering. It is sent again by itself at ${clockLabel(indiaSlot(at).time)}.`.slice(0, 180), url: `/#reel-${encodeURIComponent(project.id)}`, tag: `autopilot-${record.id}` }, 'owner');
    console.warn(`[autopilot] ${record.id} (${record.account}): PostPilot is down (${post.error}); sending again at ${at.toISOString()} (try ${tries + 1} of ${RESEND_TRIES})`);
  }
}
// ---- Auto posting switch (owner, 2026-12-14, while Meta's Instagram publishing was failing): off = nothing is made or
// posted by itself, and a planned reel that misses its time moves to the account's next posting slot, pushing the
// later ones on (server/mentor-autopilot.ts requeue). Kept in stick-studio/autopost.json; no file = on.
type Autopost = { on: boolean; changedAt?: string; /** One clinic paused while the others go on (Customers → Operations). */ paused?: AccountPauses };
const autopostFile = () => path.join(studioDir(), 'autopost.json');
const loadAutopost = () => fs.readFile(autopostFile(), 'utf8').then((text) => ({ on: JSON.parse(text).on !== false, changedAt: JSON.parse(text).changedAt, ...(JSON.parse(text).paused ? { paused: JSON.parse(text).paused } : {}) }) as Autopost, () => ({ on: true }) as Autopost);
/** May this clinic's reels be made and posted by themselves right now? */
const postingOn = async (account: string) => { const autopost = await loadAutopost(); return autopost.on && !accountPaused(autopost, account); };
/** An account's posting times (India HH:MM) from the Reels Mentor's cadence for its Instagram handle; none = 7 pm. */
async function postingTimes(account: string): Promise<string[]> {
  const handle = (await workspaceFor(account).catch(() => undefined))?.instagram; if (!handle) return [];
  const file = process.env.MENTOR_PROFILES || path.join(os.homedir(), 'phone-insights', 'mentor', 'profiles.json');
  const profiles = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as Record<string, { cadence?: { times?: unknown } }>, () => ({} as Record<string, never>));
  const times = profiles[handle]?.cadence?.times;
  return Array.isArray(times) ? times.filter((t): t is string => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t)) : [];
}
type QueueEntry = QueueItem & { account: string; title: string; held: boolean };
/** Why a mentor script is never made and posted by itself ('' = it is): not a face or stick reel, its real proof is
 *  missing, or its script fails the promise or clarity check. The week list says this instead of "Auto at 7 pm". */
/** Filmed by the doctor, a stick skit, or an AI face reel: decides which parts of a creative brief can be done. */
const reelMode = (card: Pick<MentorCard, 'film' | 'format'>): ReelMode => filmsIt(card) ? 'film' : isStickSkit(card as MentorCard) ? 'stick' : 'ai';
/** Its brief asks for something this kind of reel cannot do (also after a switch from filming to the AI face): it waits. */
const briefHold = (item: ReadyScript & { mentor: MentorCard }) => {
  const brief = item.mentor.brief; if (!brief || item.briefAccepted) return '';
  const hold = answerBrief(brief, reelMode(item.mentor)).hold; return hold ? `its creative brief needs a decision: ${hold}` : '';
};
const autoHold = (item: ReadyScript & { mentor: MentorCard }) => item.askFirst ? 'it waits for the doctor to approve the script' : !item.myFace && !isStickSkit(item.mentor) ? 'it is not a face or stick reel'
  : item.proofMissing ? `it needs ${item.proofMissing}` : item.promiseWarning ? 'its script does not deliver what its first line promises'
  : item.clarityWarning ? 'its script needs a look: a first-time viewer would get lost in it' : briefHold(item);
/** A reel she films herself that is still waiting for her video (a "filming" record, or none yet). */
const waitingForFilm = (item: ReadyScript & { mentor: MentorCard }, record?: AutopilotRecord) => filmsIt(item.mentor) && (!record || record.state === 'filming');
async function loadReadyMentorScripts() {
  const names = (await fs.readdir(readyScriptsDir()).catch(() => [] as string[])).filter((name) => /^mentor-[\w-]{1,56}\.json$/.test(name));
  const items = await Promise.all(names.map((name) => fs.readFile(path.join(readyScriptsDir(), name), 'utf8').then((text) => JSON.parse(text) as ReadyScript, () => null)));
  return items.filter((item): item is ReadyScript & { mentor: MentorCard } => Boolean(item?.mentor && Array.isArray(item.lines)));
}
async function loadAutopilotRecords() {
  const names = (await fs.readdir(autopilotDir()).catch(() => [] as string[])).filter((name) => name.endsWith('.json'));
  const records = await Promise.all(names.map((name) => fs.readFile(path.join(autopilotDir(), name), 'utf8').then((text) => JSON.parse(text) as AutopilotRecord, () => null)));
  return new Map(records.filter((r): r is AutopilotRecord => Boolean(r?.id && r.state)).map((r) => [r.id, r]));
}
/** Everything waiting to go out by itself: planned mentor scripts nobody made, and reels made while auto posting was paused. */
async function postingQueue(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>) {
  const queue: QueueEntry[] = [];
  for (const item of scripts) {
    const account = item.account ?? PERSONAL_WORKSPACE.id; const record = records.get(item.id);
    if (item.mentor.asked || reelTitled(account, item.title)) continue;
    const film = waitingForFilm(item, record);
    if (record && record.state !== 'notified' && !film) continue;
    if (film && filmOverdue(item.mentor, new Date())) continue; // not filmed 2 days after its time: waits in "Needs you"
    if (item.mentor.missedAt) continue; // missed its time twice: waits in "Needs you" (R7)
    queue.push({ id: item.id, account, title: item.title, day: item.mentor.day, time: item.mentor.time, held: false, ...(film ? { film } : {}), placedAt: item.mentor.placedAt, movedFrom: item.mentor.movedFrom, ...(item.mentor.missedOnce ? { missedOnce: true } : {}) });
  }
  for (const record of records.values()) {
    // approved by a person (voice only, or being made): it keeps its slot in the queue like a made reel
    const approved = Boolean(record.approved) && (record.state === 'approved' || record.state === 'making');
    if ((record.state !== 'held' && !approved) || record.kept || record.missedAt) continue; // kept: "Don't post it by itself", it does not move; missed twice: Needs you
    const post = record.projectId ? projects.get(record.projectId)?.instagramPost : undefined;
    if (post && !['failed', 'draft', 'cancelled'].includes(post.status)) { await saveAutopilot({ ...record, state: 'posted' }); records.set(record.id, { ...record, state: 'posted' }); continue; } // the owner posted it
    queue.push({ id: record.id, account: record.account, title: record.title, day: record.day, time: record.time, held: true, placedAt: record.placedAt, movedFrom: record.movedFrom, ...(record.missedOnce ? { missedOnce: true } : {}) });
  }
  return queue.sort((a, b) => (postMoment(a)?.getTime() ?? 0) - (postMoment(b)?.getTime() ?? 0) || queueOrder(a, b));
}
/** Move queued reels to their slots; tell the account which missed reel went where. */
async function requeueAll(queue: QueueEntry[], scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>, paused: boolean) {
  const now = new Date();
  for (const account of new Set(queue.map((entry) => entry.account))) {
    const entries = queue.filter((entry) => entry.account === account);
    const moves = requeue(entries, await postingTimes(account), now, paused); if (!moves.length) continue;
    for (const move of moves) {
      const entry = entries.find((e) => e.id === move.id)!;
      // R7: missed a second time: it stays, waits in Needs you, and the owner hears once
      const mark = move.needs ? { missedAt: now.toISOString() } : move.missed && !entry.film ? { missedOnce: true } : {};
      if (move.needs) {
        if (entry.held) { const record = records.get(move.id)!; const next = { ...record, ...mark }; await saveAutopilot(next); records.set(move.id, next); }
        else { const item = await readMentorScript(move.id); if (!item) continue; item.mentor = { ...item.mentor, ...mark }; await writeMentorScript(item); const listed = scripts.find((x) => x.id === move.id); if (listed) listed.mentor = item.mentor; }
        console.log(`[autopilot] queue ${account}: "${entry.title}" missed its time again; waits in Needs you`);
        void notify(account, { title: 'A reel missed its time twice', body: `${entry.title}: auto posting is paused. Pick a time for it or skip it.`.slice(0, 180), url: '/#home', tag: `autopilot-${move.id}` }, 'owner');
        continue;
      }
      if (entry.held) { const record = records.get(move.id)!; const next = { ...record, ...mark, movedFrom: record.movedFrom ?? `${record.day} ${record.time}`, day: move.day, time: move.time }; await saveAutopilot(next); records.set(move.id, next); }
      else {
        const item = await readMentorScript(move.id); // read again: a rewrite may have landed since this tick read it
        if (!item) continue; // the mentor replaced it meanwhile
        item.mentor = { ...item.mentor, ...mark, movedFrom: item.mentor.movedFrom ?? `${item.mentor.day} ${item.mentor.time ?? DEFAULT_POST_TIME}`, day: move.day, time: move.time };
        await writeMentorScript(item); const listed = scripts.find((s) => s.id === move.id); if (listed) listed.mentor = item.mentor;
        if (records.get(move.id)?.state === 'notified') { await fs.rm(autopilotFile(move.id), { force: true }); records.delete(move.id); } // notified again at the new slot
      }
      Object.assign(entry, { day: move.day, time: move.time });
      console.log(`[autopilot] queue ${account}: "${entry.title}" -> ${move.day} ${move.time}${move.missed ? ' (missed)' : ''}`);
    }
    // A reel she films herself that missed its time: tell her where it went.
    for (const move of moves.filter((m) => m.missed && !m.needs && entries.find((e) => e.id === m.id)?.film)) {
      const entry = entries.find((e) => e.id === move.id)!; const at = postMoment(move)!;
      void notify(account, { ...filmAlertText('missed', entry.title, at, now), url: `/?film=${encodeURIComponent(move.id)}#home`, tag: `film-${move.id}` });
    }
    const missed = moves.filter((m) => m.missed && !m.needs && !entries.find((e) => e.id === m.id)?.film);
    if (missed.length) {
      const first = entries.find((e) => e.id === missed[0].id)!; const today = indiaSlot(now).day;
      const tomorrow = indiaSlot(new Date(now.getTime() + 86400_000)).day;
      const when = `${clockLabel(missed[0].time)} ${missed[0].day === today ? 'today' : missed[0].day === tomorrow ? 'tomorrow' : `on ${new Date(`${missed[0].day}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })}`}`;
      const others = moves.filter((m) => !m.needs && !entries.find((e) => e.id === m.id)?.film).length - 1;
      void notify(account, { title: 'Auto posting is paused', body: `${first.title}: moved to ${when}${others ? `; ${others} more reel${others === 1 ? '' : 's'} moved one slot on` : ''}.`.slice(0, 180), url: '/?mode=stick-reel', tag: `autopost-queue-${account}` }, 'owner');
    }
  }
}
app.get('/api/autopost', route(async (_req, res) => {
  requireAdmin(res); await hydrateProjects();
  const autopost = await loadAutopost(); const scripts = await loadReadyMentorScripts(); const records = await loadAutopilotRecords();
  const queue = await postingQueue(scripts, records);
  res.json({ ...autopost, queue: queue.map(({ id, account, title, day, time, held }) => ({ id, account, title, day, time: time ?? DEFAULT_POST_TIME, held })) });
}));
app.put('/api/autopost', route(async (req, res) => {
  requireAdmin(res); if (typeof req.body?.on !== 'boolean') return void res.status(400).json({ error: 'Send { on: true | false }.' });
  const { paused: clinics } = await loadAutopost();
  const value: Autopost = { on: req.body.on, changedAt: new Date().toISOString(), ...(clinics ? { paused: clinics } : {}) };
  await fs.mkdir(studioDir(), { recursive: true }); await fs.writeFile(autopostFile(), JSON.stringify(value, null, 1));
  console.log(`[autopilot] auto posting turned ${value.on ? 'on' : 'off'}`);
  void autopilotTick(); res.json(value);
}));

// ---- The mentor's week (server/mentor-week.ts, owner 2026-12-14): every reel of the mentor's plan for one account in
// one list, wherever it stands (to film, coming up, making, ready to publish, needs you, posted this week). Home shows
// "This week", Reels > Mentor the whole list. Members see their own account; moving and posting are the owner's.
const DAY_MS = 86400_000;
const scriptFile = (id: string) => path.join(readyScriptsDir(), `${id}.json`);
const mentorId = (value: unknown) => { const id = String(value ?? ''); return /^mentor-[\w-]{1,56}$/.test(id) ? id : ''; };
async function readMentorScript(id: string) {
  const item = await fs.readFile(scriptFile(id), 'utf8').then((text) => JSON.parse(text) as ReadyScript, () => null);
  return item?.mentor && Array.isArray(item.lines) ? item as ReadyScript & { mentor: MentorCard } : null;
}
/** The account's next posting slots after now (India day and time), for "Goes out" choices. */
async function nextSlots(account: string, count: number) {
  const times = await postingTimes(account); const out: Array<{ day: string; time: string }> = []; let after = new Date();
  for (let i = 0; i < count; i++) { const at = nextSlot(after, times); out.push(indiaSlot(at)); after = at; }
  return out;
}
app.get('/api/mentor-queue', studioRoute(async (_req, res, ctx) => { res.json(await mentorWeek(ctx.workspace.id, isAdmin(res))); }));
/** R2 (2026-12-18): the Mentor app reads each planned reel's real status from here (one truth: PractiReel), instead of
 *  keeping its own. Every reel of the account's mentor week, by its script id, with its stage, slot and problem. */
app.post('/api/mentor/status', route(async (req, res) => {
  const account = String(req.body?.account ?? ''); if (!(await workspaceFor(account).catch(() => undefined))) return void res.status(404).json({ error: `No PractiReel account "${account}".` });
  const week = await mentorWeek(account, true);
  const records = await loadAutopilotRecords(); const scripts = new Map((await loadReadyMentorScripts()).map((item) => [item.id, item]));
  /** What Customers needs to follow a planned reel to its post: its test, the version of the finished video, and the post. */
  const trace = async (id: string, projectId?: string) => {
    const record = records.get(id); const script = scripts.get(id); const brief = script?.mentor.brief ?? record?.brief; const written = script?.briefChecks ?? record?.briefChecks ?? [];
    const project = projects.get(projectId ?? record?.projectId ?? ''); const post = project?.instagramPost; const job = project ? autoJobs.get(project.id) ?? await readAutoJob(project) : undefined;
    if(project && record?.brief?.director && record.account===account && projectWorkspaceId(project)===account &&
      job?.state==='completed' && job.outputPath && !post?.mediaId && !job.speeding && !clipRuns.has(project.id)) {
      const st=await fs.stat(job.outputPath).catch(()=>null);
      if(st && (job.audit ? job.audit.mtime!==st.mtimeMs || job.audit.bytes!==st.size : !job.inspectionError)) {
        job.directorBrief=record.brief;
        await inspectDirected(project,job);await persistAutoJob(project,job);
      }
    }
    const audit=job?.state==='completed'?job.audit:undefined;
    const checks = brief ? [...written, ...checkCaption(brief, job?.state === 'completed' ? job.package?.caption : undefined)] : [];
    const cover = project ? (await reelStatus(project).catch(() => null))?.coverUrl : undefined;
    return { ...(project ? { projectId: project.id } : {}), ...(cover ? { cover } : {}), ...(brief ? { brief: { experimentId: brief.experimentId, variantId: brief.variantId, tests: brief.tests, checks, ...(audit?{audit}:{}), inspectionError:job?.inspectionError, testMissed: brief.director ? (audit?.testMissed ?? !!brief.tests) : testMissed(brief, checks) } } : {}),
      ...(project && job?.state === 'completed' && job.finishedAt ? { render: renderKey(project.id,job.finishedAt,audit) } : {}),
      ...(post?.status === 'published' ? { post: { mediaId: post.mediaId, url: post.url } } : {}) };
  };
  res.json({ at: new Date().toISOString(), autopost: await postingOn(account), items: await Promise.all(week.items.map(async (item) => ({ ...await trace(item.id, item.projectId), id: item.id, title: item.title, stage: item.stage, day: item.day, time: item.time,
    ...(item.problem ? { problem: item.problem } : {}), ...(item.held ? { held: item.held } : {}), ...(item.film ? { film: true } : {}), ...(item.trial ? { trial: true } : {}),
    ...(item.approved ? { approved: true } : {}), ...(item.movedFrom ? { movedFrom: item.movedFrom } : {}), ...(item.missed ? { missed: true } : {}) }))),
    dropped: [...(await loadAutopilotRecords()).values()].filter((r) => r.account === account && r.dropped).map((r) => r.id) });
}));
/** The finished video for the review in Customers: one exact export of one clinic, in pieces so the player can jump. */
app.get('/api/mentor/review-video', route(async (req, res) => {
  const account = String(req.query.account ?? ''); const id = mentorId(String(req.query.id ?? '')); const record = id ? await loadAutopilot(id) : undefined;
  await hydrateProjects(); const project = record?.projectId ? projects.get(record.projectId) : undefined;
  if (!record || record.account !== account || !project || projectWorkspaceId(project) !== account) return void res.status(404).json({ error: 'This clinic has no such video.' });
  const job = autoJobs.get(project.id) ?? await readAutoJob(project);
  const stat = job?.outputPath && path.dirname(job.outputPath) === exportsDir(project) ? await fs.stat(job.outputPath).catch(() => null) : null;
  const answer = reviewAnswer(String(req.query.render ?? ''), clipRuns.has(project.id) ? null : playableKey(project.id, job, stat));
  if (answer.status !== 200) return void res.status(answer.status).json({ error: answer.error });
  res.setHeader('Cache-Control', 'private, no-cache');
  res.sendFile(job!.outputPath!);
}));
async function mentorWeek(account: string, owner: boolean) {
  await hydrateProjects();
  const now = new Date();
  const scripts = (await loadReadyMentorScripts()).filter((item) => (item.account ?? PERSONAL_WORKSPACE.id) === account);
  const records = await loadAutopilotRecords();
  const items: WeekItem[] = []; const seen = new Set<string>();
  // written with old rules (the mentor app rewrites scripts still to come by itself; a made reel can be made again)
  const { version: rulesVersion } = await loadMentorRuleList(account);
  const holding = (since?: string) => rewriteWait(since, null, now);
  const paused = !(await postingOn(account));
  for (const item of scripts) {
    if (reelTitled(account, item.title)) continue; // made by hand: its reel is in Reels
    const record = records.get(item.id); const card = item.mentor; seen.add(item.id);
    const film = waitingForFilm(item, record);
    let stage: WeekStage = film ? 'film' : 'script'; let problem: string | undefined;
    if (film && filmOverdue(card, now)) { stage = 'needs'; problem = 'Not filmed yet. Upload your video and it is posted at the next slot.'; }
    else if (!film && card.missedAt) { stage = 'needs'; problem = 'Missed its time twice while auto posting was paused. Pick a time or skip it.'; }
    else if (!film && record?.state === 'skipped') { stage = 'needs'; problem = `Not made by itself: ${record.error ?? 'make it yourself'}.`; }
    else if (!film && record?.state === 'failed') { stage = 'needs'; problem = record.error ?? 'The automatic reel did not start.'; }
    items.push({ id: item.id, title: item.title, day: card.day, time: card.time ?? DEFAULT_POST_TIME, stage, lines: item.lines,
      ...(filmsIt(card) ? { film: true } : {}), ...(card.trial ? { trial: true } : {}), ...(card.asked ? { asked: true } : {}),
      ...(card.format ? { format: card.format } : {}), ...(card.seconds ? { seconds: card.seconds } : {}), ...(card.firstFrame ? { firstFrame: card.firstFrame } : {}),
      ...(card.movedFrom ? { movedFrom: card.movedFrom } : {}), ...(problem ? { problem } : {}), ...(record?.state === 'notified' && !film ? { autoSoon: true } : {}),
      ...(!film && !problem && autoHold(item) ? { held: autoHold(item) } : !film && paused ? { paused: true } : {}),
      ...(holding(item.rewriting) ? { rewriting: true } : oldRules(item.rulesVersion, rulesVersion) && !film ? { oldRules: true } : {}),
      ...(card.missedAt && !film ? { missed: true } : {}) });
  }
  for (const record of records.values()) {
    if (record.account !== account || seen.has(record.id)) continue;
    const age = now.getTime() - Date.parse(record.updatedAt || record.startedAt || '');
    const project = record.projectId ? projects.get(record.projectId) : reelTitled(account, record.title);
    const listed = project ? await listedReel(project) : null; const bucket = listed ? reelBucket(listed) : null;
    let stage: WeekStage | null = null; let problem: string | undefined;
    let makeIt: { autoAt?: string } | undefined; let step: string | undefined;
    if (record.state === 'posted' || bucket === 'posted') stage = age < 7 * DAY_MS ? 'posted' : null;
    else if (record.state === 'approved') { // approved, reel not started: it keeps its slot and shows until it is made
      const voice = record.narrationId ? narrationJobs.get(record.narrationId) : undefined;
      if (voice?.state === 'running') { stage = 'making'; step = 'Making the voice…'; }
      else { stage = 'needs'; const auto = approvedStartAt(record); makeIt = auto && auto.getTime() > now.getTime() ? { autoAt: auto.toISOString() } : {}; }
    }
    else if (record.state === 'failed') {
      if (age < 3 * DAY_MS) { stage = 'needs'; problem = record.error ?? 'It did not work.'; if (record.approved && !project) makeIt = {}; }
    }
    else if (['making', 'posting', 'held'].includes(record.state)) {
      if (bucket === 'turn') { stage = 'needs'; problem = 'Your turn: check what stays in your video.'; }
      else if (bucket === 'problem') { stage = 'needs'; problem = 'The reel stopped. Open it to try again.'; }
      else if (record.state === 'held' && record.missedAt) { stage = 'needs'; problem = 'Missed its time twice while auto posting was paused. Post it now, pick a time or skip it.'; }
      else stage = bucket === 'ready' && record.state === 'held' ? 'ready' : 'making';
    }
    if (!stage) continue;
    items.push({ id: record.id, title: record.title, day: record.day, time: record.time, stage,
      ...(record.approved ? { approved: true } : {}), ...(makeIt ? { makeIt: true, ...(makeIt.autoAt ? { autoAt: makeIt.autoAt } : {}) } : {}),
      ...(step && !project ? { reel: { step } } : {}),
      ...(record.film ? { film: true } : {}), ...(record.trial ? { trial: true } : {}), ...(record.kept ? { kept: true } : {}),
      ...(project ? { projectId: project.id, reel: listed?.reel ?? null } : {}), ...(problem ? { problem } : {}),
      ...(record.state === 'held' && !record.film ? (holding(record.rewriting) ? { rewriting: true } : oldRules(record.rulesVersion, rulesVersion) ? { oldRules: true, ...(canRemake(record, now, true) ? { canRemake: true } : {}) } : {}) : {}),
      ...(record.state === 'posting' && listed?.reel ? { reel: { ...listed.reel, step: 'Posting to Instagram…' } } : {}),
      ...(record.missedAt ? { missed: true } : {}) });
  }
  // Her AI face + cloned voice are set up: a reel to film can be made with them instead (owner, 2026-12-19).
  const share = await shareStudio(account, 'admin'); const studio = share ? await loadStudioSettings(share.account) : null;
  return { items: sortWeek(items), slots: await nextSlots(account, 3), ...(studio?.faceLook && studio.cloneVoiceId ? { aiFace: true } : {}), ...(owner ? { autopost: await loadAutopost() } : {}) };
}
/** She uploaded or recorded her video for a reel to film: the new reel takes the script's title and slot, and waits
 *  in "Ready to publish" once made (posted at its slot). Its time already gone: the next free slot. */
app.post('/api/mentor-queue/:id/filmed', studioRoute(async (req, res, ctx) => {
  await hydrateProjects();
  const id = mentorId(req.params.id); const item = id ? await readMentorScript(id) : null;
  if (!item) return void res.status(404).json({ error: 'That reel is no longer waiting for a video.' });
  const account = item.account ?? PERSONAL_WORKSPACE.id;
  if (account !== ctx.workspace.id) return void res.status(403).json({ error: 'That reel belongs to another account.' });
  const project = projects.get(String(req.body?.projectId ?? ''));
  if (!project || projectWorkspaceId(project) !== account) return void res.status(400).json({ error: 'That video is not in this account.' });
  project.name = item.title; await touchProject(project);
  const now = new Date(); const planned = postMoment(item.mentor);
  const slot = planned && planned.getTime() > now.getTime() + 15 * 60_000 ? { day: item.mentor.day, time: item.mentor.time ?? DEFAULT_POST_TIME } : indiaSlot(nextSlot(now, await postingTimes(account)));
  const old = await loadAutopilot(id);
  await saveAutopilot({ id, account, title: item.title, ...slot, state: 'held', projectId: project.id, film: true,
    ...(item.mentor.brief?{brief:item.mentor.brief,briefChecks:item.briefChecks,kept:item.mentor.brief.director?.review}:{}), ...(item.mentor.trial ? { trial: true } : {}), ...(old?.alerts ? { alerts: old.alerts } : {}), startedAt: now.toISOString(), updatedAt: '' });
  await fs.rm(scriptFile(id), { force: true });
  console.log(`[film] ${id} (${account}): her video is reel ${project.id}, for ${slot.day} ${slot.time}`);
  res.json({ ok: true, ...slot });
}));
/** "Make it": the reel of an approved script whose reel never started (or did not start) is made now, from its saved
 *  voice with the choices it was approved with (owner, 2026-12-15). Members: their own account's reels. */
app.post('/api/mentor-queue/:id/make', studioRoute(async (req, res, ctx) => {
  await hydrateProjects();
  const id = mentorId(req.params.id); const record = id ? await loadAutopilot(id) : undefined;
  if (!record?.approved) return void res.status(404).json({ error: 'That reel is not waiting to be made.' });
  if (!['approved', 'failed'].includes(record.state)) return void res.status(400).json({ error: 'This reel is already being made.' });
  if (!isAdmin(res) && record.account !== ctx.workspace.id) return void res.status(403).json({ error: 'That reel belongs to another account.' });
  const made = await reelForRecord(record);
  if (made) { await saveAutopilot({ ...record, state: 'making', projectId: made.id, error: undefined }); return void res.json({ ok: true, projectId: made.id }); }
  const started = await startApprovedReel({ ...record, tries: 0 }, 'person');
  if (!started) return void res.status(409).json({ error: 'The voice is still being made. Try again in a minute.' });
  const fresh = await loadAutopilot(id);
  res.json({ ok: true, ...(fresh?.projectId ? { projectId: fresh.projectId } : {}) });
}));
/** Owner: a made mentor reel goes out now (as its plan says: an automatic AI reel as a trial, her own video as planned). */
app.post('/api/mentor-queue/:id/post-now', route(async (req, res) => {
  requireAdmin(res); await hydrateProjects();
  const id = mentorId(req.params.id); const record = id ? await loadAutopilot(id) : undefined;
  const project = record?.projectId ? projects.get(record.projectId) : undefined;
  if (!record || record.state !== 'held' || !project) return void res.status(400).json({ error: 'This reel is not waiting to be posted.' });
  await sendToInstagram(project, { now: true, trial: postsAsTrial(record), admin: true });
  await saveAutopilot({ ...record, state: 'posting', kept: undefined, startedAt: new Date().toISOString() });
  res.json({ ok: true });
}));
/** Owner: another slot for a waiting mentor reel (a made one, a script, or a reel to film). The reels after it move on as usual. */
app.post('/api/mentor-queue/:id/move', route(async (req, res) => {
  requireAdmin(res);
  const id = mentorId(req.params.id); const day = String(req.body?.day ?? ''); const time = String(req.body?.time ?? '');
  const at = /^\d{4}-\d{2}-\d{2}$/.test(day) && /^\d{2}:\d{2}$/.test(time) ? postMoment({ day, time }) : null;
  if (!id || !at || at.getTime() < Date.now() + 5 * 60_000) return void res.status(400).json({ error: 'Pick a time that is still to come.' });
  const record = await loadAutopilot(id); const placedAt = new Date().toISOString(); // the owner's pick keeps the slot; a reel there moves on
  if (record?.state === 'held') await saveAutopilot({ ...record, day, time, placedAt, missedAt: undefined, missedOnce: undefined });
  else {
    const item = await readMentorScript(id); if (!item) return void res.status(404).json({ error: 'That reel is no longer waiting.' });
    item.mentor = { ...item.mentor, movedFrom: item.mentor.movedFrom ?? `${item.mentor.day} ${item.mentor.time ?? DEFAULT_POST_TIME}`, day, time, placedAt, missedAt: undefined, missedOnce: undefined };
    await writeMentorScript(item);
    if (record?.state === 'notified') await fs.rm(autopilotFile(id), { force: true }); // told again at the new time
  }
  void autopilotTick(); res.json({ ok: true, day, time });
}));
/** Owner: skip a mentor reel (R7, 2026-12-18): it missed its time twice, or she will not film it. Its script goes and its
 *  record is marked dropped, so it is never made or posted by itself; the Mentor shows it as dropped (status hand-back). */
/** The doctor's own planned reel (owner, 2026-12-19): the owner, or a login of the reel's account. */
async function ownMentorScript(res: express.Response, rawId: string) {
  const id = mentorId(rawId); const item = id ? await readMentorScript(id) : null;
  if (!id || !item) { res.status(404).json({ error: 'That reel is no longer waiting.' }); return null; }
  const user = userOf(res);
  if (user.role !== 'admin' && (item.account ?? PERSONAL_WORKSPACE.id) !== user.workspaceId) { res.status(403).json({ error: 'Not your reel.' }); return null; }
  const record = await loadAutopilot(id);
  if (record?.projectId || (record && !['filming', 'notified', 'skipped', 'failed'].includes(record.state)) || reelTitled(item.account ?? PERSONAL_WORKSPACE.id, item.title)) { res.status(409).json({ error: 'This reel is made already.' }); return null; }
  return { id, item, record };
}
const WRITE_NOTE = 'Write this reel\'s script again so it follows every rule in the rules block exactly (the rules win over this draft) and sounds like the doctor talking naturally to a patient. Keep its topic, what its first line promises, and the facts and warning signs it gives.';
/**
 * "Write the script" on a planned reel (owner, 2026-12-19: every doctor asks the app to write her script, with Pooja's
 * rules). Rewritten in place (same id and slot) by the account's writer and rules, in the background (~2 min); the week
 * shows it as being written until then.
 */
app.post('/api/mentor-queue/:id/write', route(async (req, res) => {
  const own = await ownMentorScript(res, routeParam(req.params.id)); if (!own) return;
  const { id, item } = own;
  if (rewriteWait(item.rewriting, null, new Date())) return void res.status(400).json({ error: 'Its script is being written already.' });
  // "Correct it" (owner, 2026-12-21): the owner's own words say what to change; the new version waits for their OK.
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 1000) : '';
  const feedback = note ? `The owner read this script and asks for these changes: "${note}". Make exactly these changes and keep everything else that already works. The rules block still wins over everything, and it must sound like the doctor talking naturally to a patient.` : WRITE_NOTE;
  void rewriteMentorScriptInPlace(id, item, feedback, note ? { correction: note,
    done: () => void notify(item.account ?? PERSONAL_WORKSPACE.id, { title: 'Corrected script ready to check', body: `${item.title}: written again as you asked. Check it and approve it in Srshti Customers.`.slice(0, 180), url: 'https://customers.srshti.co.in/#tomorrow', tag: `corrected-${id}` }, 'owner') } : {});
  console.log(`[write] ${id}: writing "${item.title}" again ${note ? `as the owner asked: ${note.slice(0, 120)}` : "with the account's rules"}`);
  res.json({ ok: true });
}));
/**
 * A planned script written again in place (same id, slot and proof) by the account's writer, rules and checks, in the
 * background (~2-5 min). It is marked as being written until then, so the autopilot leaves it alone.
 */
async function rewriteMentorScriptInPlace(id: string, item: ReadyScript & { mentor: MentorCard }, feedback: string, o: { correction?: string; done?: () => void } = {}) {
  await writeMentorScript({ ...item, rewriting: new Date().toISOString() });
  const c = item.mentor;
  const reel = Object.fromEntries(Object.entries({ topic: c.topic, format: c.format, structure: c.structure, seconds: c.seconds, trial: c.trial, series: c.series, why: c.why, metric: c.metric,
    first_frame: c.firstFrame, on_screen_text: c.onScreenText, time: c.time, film: c.film, ...(c.comment ? { comment: c.comment } : {}) }).filter(([, v]) => v !== undefined && v !== ''));
  return fetch(`http://127.0.0.1:${PORT}/api/mentor/script`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-mentor-token': mentorToken }, signal: AbortSignal.timeout(20 * 60_000),
    body: JSON.stringify({ account: item.account ?? PERSONAL_WORKSPACE.id, reel, day: c.day, plan: c.plan, feedback, previous: { title: item.title, lines: item.lines },
      replaces: id, keepMedia: true, rulesOnly: true, ...(o.correction ? { correction: o.correction } : {}) }) })
    .then(async (response) => { if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 200)}`); o.done?.(); })
    .catch((error) => console.error(`[write] ${id}:`, error instanceof Error ? error.message : error))
    .finally(async () => { const now = await readMentorScript(id); if (now?.rewriting) await writeMentorScript({ ...now, rewriting: undefined }); });
}
// ---- Clarity repair (2026-12-21): a script held only because a first-time viewer would get lost in it is written again
// by itself, aimed at the lines the check named (up to CLARITY_REPAIR_TRIES, while there is time to make it), instead of
// waiting for a person until its slot is skipped. Still unclear after that: held for the owner, as before.
// Tries are kept apart from the script (a rewrite writes the script anew): stick-studio/clarity-repair.json.
const clarityRepairFile = () => path.join(studioDir(), 'clarity-repair.json');
async function clarityRepair(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>) {
  const now = new Date();
  const tries = await fs.readFile(clarityRepairFile(), 'utf8').then((text) => JSON.parse(text) as Record<string, { tries: number; at: string }>, () => ({} as Record<string, { tries: number; at: string }>));
  let changed = false;
  for (const item of scripts) {
    const account = item.account ?? PERSONAL_WORKSPACE.id; const record = records.get(item.id);
    if (!item.clarityWarning || item.mentor.asked || item.mentor.missedAt || filmsIt(item.mentor) || reelTitled(account, item.title)) continue;
    if (record && record.state !== 'notified') continue; // skipped, made or being made: not this
    // held for its clarity alone: a script waiting for a person's OK, missing proof or a broken promise stays the owner's
    const clarityOnly = !item.askFirst && !item.proofMissing && !item.promiseWarning && Boolean(item.myFace || isStickSkit(item.mentor));
    const done = tries[item.id]?.tries ?? 0;
    if (!clarityRepairDue({ clarityOnly, tries: done, at: postMoment(item.mentor), now, rewriting: item.rewriting })) continue;
    tries[item.id] = { tries: done + 1, at: now.toISOString() }; changed = true;
    console.log(`[clarity] ${item.id} (${account}): "${item.title}" is hard to follow; writing it again by itself (try ${done + 1} of ${CLARITY_REPAIR_TRIES}): ${item.clarityWarning.slice(0, 160)}`);
    void rewriteMentorScriptInPlace(item.id, item, clarityRepairNote(item.clarityWarning)).then(async () => {
      const after = await readMentorScript(item.id);
      console.log(`[clarity] ${item.id}: ${!after ? 'gone' : after.clarityWarning ? `still hard to follow: ${after.clarityWarning.slice(0, 160)}` : `clear now ("${after.title}"); it is made and posted at its slot`}`);
    });
  }
  if (changed) { await fs.mkdir(studioDir(), { recursive: true }); await fs.writeFile(clarityRepairFile(), JSON.stringify(tries, null, 1)); }
}
/**
 * "Make it with my AI face" (owner, 2026-12-19): a reel she was going to film becomes an AI face + cloned voice reel of
 * her account. It then waits for her: she checks the script and "Approve & make the reel" starts it (askFirst: never
 * made by itself).
 * Customers sends adaptBrief and the doctor for a reel nobody filmed in time (owner, 2026-12-31): the brief loses its
 * filming directions, that doctor's own face and voice are used, and an OK the script already had stays. The finished
 * reel still waits for the review.
 */
app.post('/api/mentor-queue/:id/ai', route(async (req, res) => {
  const own = await ownMentorScript(res, routeParam(req.params.id)); if (!own) return;
  const { id, item, record } = own; const account = item.account ?? PERSONAL_WORKSPACE.id;
  const ctx = await shareStudio(account, 'admin'); const studio = ctx ? await loadStudioSettings(ctx.account) : null;
  const adapt = req.body?.adaptBrief === true && Boolean(item.mentor.brief?.director?.review); const doctors = adapt && req.body?.doctor ? await clinicDoctors(account) : [];
  const doctor = doctors.find((one) => one.id === req.body?.doctor);
  if (doctors.length && !doctor) return void res.status(400).json({ error: 'This account has no such doctor.' });
  const speaks = studio ? studioAs(studio, doctor) : null;
  if (!speaks?.faceLook || !speaks.cloneVoiceId) return void res.status(400).json({ error: `${doctor?.name ?? 'This account'} has no AI face and cloned voice yet.` });
  if (rewriteWait(item.rewriting, null, new Date())) return void res.status(400).json({ error: 'Its script is being written. Try again in a minute.' });
  const format = `AI face + her own cloned voice (chosen instead of filming)${item.mentor.format ? `; was: ${item.mentor.format.replace(/real[- ]?camera|phone (video|camera)|own (phone|camera)|filmed|films?/gi, '').trim()}` : ''}`;
  const brief = adapt ? briefWithoutFilming(item.mentor.brief!) : item.mentor.brief;
  await writeMentorScript({ ...item, myFace: account, askFirst: adapt ? item.askFirst : true, ...(doctor ? { doctor: doctor.id } : {}), mentor: { ...item.mentor, film: false, format, ...(brief ? { brief } : {}) },
    ...(adapt ? { briefChecks: checkScript(brief!, { lines: item.lines }) } : {}),
    switchedToAi: item.switchedToAi ?? { format: item.mentor.format, myFace: item.myFace, askFirst: item.askFirst, ...(adapt ? { brief: item.mentor.brief, doctor: item.doctor } : {}) } });
  if (record?.state === 'filming') await fs.rm(path.join(autopilotDir(), `${id}.json`), { force: true });
  console.log(`[ai] ${id}: "${item.title}" switched from filming to the AI face`);
  res.json({ ok: true, url: `/?mode=stick-reel&ready=${encodeURIComponent(id)}` });
}));
/**
 * "Film it myself instead" (owner, 2026-12-20, every account): a planned reel switched to her AI face goes back to a reel
 * she films, with its slot and its format as before, as long as its AI reel was not approved yet (ownMentorScript).
 */
app.post('/api/mentor-queue/:id/film', route(async (req, res) => {
  const own = await ownMentorScript(res, routeParam(req.params.id)); if (!own) return;
  const { id, item } = own; const before = item.switchedToAi;
  if (!before) return void res.status(400).json({ error: 'This reel was not switched to your AI face.' });
  const { switchedToAi: _was, myFace: _face, askFirst: _ask, ...rest } = item;
  await writeMentorScript({ ...rest, ...(before.myFace ? { myFace: before.myFace } : {}), ...(before.askFirst ? { askFirst: true } : {}), ...(before.brief ? { doctor: before.doctor } : {}),
    mentor: { ...item.mentor, film: true, format: before.format, ...(before.brief ? { brief: before.brief } : {}) } });
  console.log(`[film-back] ${id}: "${item.title}" switched back from the AI face to filming`);
  void autopilotTick(); res.json({ ok: true });
}));
/**
 * "Edit & approve" (owner, 2026-12-21): a planned reel held because its script is hard to follow, does not keep its first
 * line's promise, or waits for a person's OK. The owner reads it, may change its lines, and approves it: the warnings go,
 * its "won't be made" mark goes, and it is made and posted at its slot like any other. A slot that is gone or less than
 * 20 minutes away moves to the account's next slot (there is no time left to make it). Missing proof stays: editing
 * words cannot record a screen.
 */
app.post('/api/mentor-queue/:id/approve-script', route(async (req, res) => {
  const own = await ownMentorScript(res, routeParam(req.params.id)); if (!own) return;
  const { id, item, record } = own; const account = item.account ?? PERSONAL_WORKSPACE.id;
  const raw = req.body?.lines;
  const lines = Array.isArray(raw) ? raw.map((line) => String(line ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean) : null;
  if (lines && (lines.length < 2 || lines.length > 40 || lines.some((line) => line.length > 500))) return void res.status(400).json({ error: 'A script needs 2 to 40 lines of up to 500 letters each.' });
  if (rewriteWait(item.rewriting, null, new Date())) return void res.status(400).json({ error: 'Its script is being written again. Try in a few minutes.' });
  const edited = Boolean(lines && lines.join('\n') !== item.lines.join('\n'));
  const at = postMoment(item.mentor); const soon = !at || at.getTime() < Date.now() + 20 * 60_000;
  const slot = soon && !filmsIt(item.mentor) ? indiaSlot(nextSlot(new Date(Date.now() + 20 * 60_000), await postingTimes(account))) : null;
  const { promiseWarning: _p, clarityWarning: _c, askFirst: _a, blockedToldAt: _b, ...rest } = item;
  const next = { ...rest, lines: lines ?? item.lines, ...(item.mentor.brief ? { briefChecks: checkScript(item.mentor.brief, { lines: lines ?? item.lines }) } : {}), ownerChecked: { at: new Date().toISOString(), by: userOf(res)?.username ?? 'owner', edited },
    mentor: { ...item.mentor, missedAt: undefined, missedOnce: undefined,
      ...(slot ? { movedFrom: item.mentor.movedFrom ?? `${item.mentor.day} ${item.mentor.time ?? DEFAULT_POST_TIME}`, day: slot.day, time: slot.time, placedAt: new Date().toISOString() } : {}) } };
  await writeMentorScript(next);
  // its "skipped: needs a look" (or "told") mark goes, so the slot tells and makes it again; a filming record stays
  if (record && ['skipped', 'notified', 'failed'].includes(record.state) && !record.dropped) await fs.rm(autopilotFile(id), { force: true });
  const still = autoHold(next as ReadyScript & { mentor: MentorCard });
  console.log(`[approve-script] ${id} (${account}): "${item.title}" approved by the owner${edited ? ' with changed lines' : ''}${slot ? `, moved to ${slot.day} ${slot.time}` : ''}${still ? ` (still held: ${still})` : ''}`);
  void autopilotTick();
  res.json({ ok: true, day: next.mentor.day, time: next.mentor.time ?? DEFAULT_POST_TIME, moved: Boolean(slot), ...(still ? { still } : {}) });
}));
app.post('/api/mentor-queue/:id/skip', route(async (req, res) => {
  requireAdmin(res);
  const id = mentorId(req.params.id); if (!id) return void res.status(400).json({ error: 'Not a mentor reel.' });
  const item = await readMentorScript(id); const record = await loadAutopilot(id);
  if (!item && !record) return void res.status(404).json({ error: 'That reel is no longer waiting.' });
  if (record?.state === 'posting' || record?.state === 'posted') return void res.status(409).json({ error: 'It is on Instagram already.' });
  if (item && !record) await saveAutopilot({ id, account: item.account ?? PERSONAL_WORKSPACE.id, title: item.title, day: item.mentor.day, time: item.mentor.time ?? DEFAULT_POST_TIME,
    state: 'skipped', dropped: new Date().toISOString(), error: 'Skipped by the owner', ...(filmsIt(item.mentor) ? { film: true } : {}), updatedAt: '' });
  else await dropRecord(record, 'Skipped by the owner');
  await fs.rm(scriptFile(id), { force: true });
  void autopilotTick(); res.json({ ok: true });
}));
/**
 * Owner: a finished reel they made themselves joins the posting queue (owner, 2026-12-14: "add this reel to the queue
 * instead of the next reel and push all one step back"). It takes the slot asked for (default: the account's next
 * slot) and the reel already there, and the ones after it, move one slot on. It goes out like an automatic reel: as a trial.
 */
app.post('/api/mentor-queue/add-reel', route(async (req, res) => {
  requireAdmin(res); await hydrateProjects();
  const project = projects.get(String(req.body?.projectId ?? ''));
  if (!project) return void res.status(404).json({ error: 'No such reel.' });
  if (project.instagramPost && !['failed', 'draft', 'cancelled'].includes(project.instagramPost.status)) return void res.status(400).json({ error: 'This reel is already posted or scheduled.' });
  const job = autoJobs.get(project.id) ?? await readAutoJob(project);
  if (job?.state !== 'completed') return void res.status(400).json({ error: 'Wait until the reel is finished.' });
  const account = projectWorkspaceId(project); const id = `mentor-reel-${project.id.slice(0, 12)}`;
  if ((await loadAutopilot(id))?.state === 'held') return void res.status(400).json({ error: 'This reel is already in the queue.' });
  const day = String(req.body?.day ?? ''); const time = String(req.body?.time ?? '');
  const asked = /^\d{4}-\d{2}-\d{2}$/.test(day) && /^\d{2}:\d{2}$/.test(time) ? postMoment({ day, time }) : null;
  if (asked && asked.getTime() < Date.now() + 5 * 60_000) return void res.status(400).json({ error: 'Pick a time that is still to come.' });
  const slot = asked ? { day, time } : indiaSlot(nextSlot(new Date(Date.now() + 5 * 60_000), await postingTimes(account)));
  const now = new Date().toISOString();
  await saveAutopilot({ id, account, title: project.name, ...slot, state: 'held', projectId: project.id, placedAt: now, startedAt: now, updatedAt: '' });
  console.log(`[autopilot] queue ${account}: added "${project.name}" (${project.id}) at ${slot.day} ${slot.time}`);
  void autopilotTick(); res.json({ ok: true, id, ...slot });
}));
/** Owner: a reel the autopilot made with old rules is written and made again with the account's current rules (the
 *  mentor app writes the script; the earlier reel keeps the slot if making it again fails). */
app.post('/api/mentor-queue/:id/remake', route(async (req, res) => {
  requireAdmin(res); await hydrateProjects();
  const id = mentorId(req.params.id); const record = id ? await loadAutopilot(id) : undefined;
  if (!canRemake(record, new Date(), true)) return void res.status(400).json({ error: 'Only a reel PractiReel made by itself, still waiting for its slot, can be made again.' });
  if (rewriteWait(record!.rewriting, null, new Date())) return void res.status(400).json({ error: 'It is being made again already.' });
  await mentorCall('/api/practireel/rules-rewrite', { account: record!.account, id }, 60_000);
  res.json({ ok: true });
}));
/** Owner: "Don't post it by itself" (keep: true) or let it go out at its slot again (keep: false). */
app.post('/api/mentor-queue/:id/keep', route(async (req, res) => {
  requireAdmin(res);
  const id = mentorId(req.params.id); const record = id ? await loadAutopilot(id) : undefined;
  if (!record || record.state !== 'held') return void res.status(400).json({ error: 'Only a made reel waiting for its slot can be kept.' });
  const keep = req.body?.keep === true; const at = postMoment(record);
  // Back in the queue with its time already gone: the next slot, not straight out.
  const slot = !keep && (!at || at.getTime() <= Date.now()) ? indiaSlot(nextSlot(new Date(), await postingTimes(record.account))) : {};
  let approval=record.approvedExport;
  if(record.brief?.director) {
    approval=undefined;
    if(!keep) {
      const project=record.projectId?projects.get(record.projectId):undefined;
      const job=project && (autoJobs.get(project.id)??await readAutoJob(project));
      const key=project && job && projectWorkspaceId(project)===record.account?await currentExport(project,job):null;
      if(!key || key!==req.body?.render) return void res.status(409).json({error:'Recheck this finished export in Customers before release.'});
      approval=key;
    }
  }
  await saveAutopilot({ ...record, ...slot, kept: keep || undefined, approvedExport:approval });
  if (!keep) void autopilotTick();
  res.json({ ok: true, kept: keep });
}));

/**
 * Reels she films herself (server/mentor-week.ts): a reminder when the script arrives, 2 days before, at 9 am on the
 * day and 3 hours before (never 10 pm-7 am), and one more when it has waited 2 days past its first time. The
 * reminders sent live in the script's "filming" record. A tap opens the upload sheet (?film=<id>).
 */
async function filmReminders(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>) {
  const now = new Date();
  for (const item of scripts) {
    const account = item.account ?? PERSONAL_WORKSPACE.id; const record = records.get(item.id);
    if (item.mentor.asked || !waitingForFilm(item, record) || reelTitled(account, item.title)) continue;
    const at = postMoment(item.mentor); if (!at) continue;
    const base: AutopilotRecord = record ?? { id: item.id, account, title: item.title, day: item.mentor.day, time: item.mentor.time ?? DEFAULT_POST_TIME, state: 'filming', film: true, alerts: [], updatedAt: '' };
    const sent = base.alerts ?? []; const url = `/?film=${encodeURIComponent(item.id)}#home`;
    if (filmOverdue(item.mentor, now)) {
      if (sent.includes('overdue') || quietHours(now)) continue;
      void notify(account, { ...filmAlertText('overdue', item.title, at, now), url, tag: `film-${item.id}` });
      const next = { ...base, alerts: [...sent, 'overdue'] }; await saveAutopilot(next); records.set(item.id, next); continue;
    }
    const due = filmAlert(at, sent, now);
    if (!due) { if (!record) { await saveAutopilot(base); records.set(item.id, base); } continue; }
    void notify(account, { ...filmAlertText(due.kind, item.title, at, now), url, tag: `film-${item.id}` });
    console.log(`[film] ${item.id} (${account}): ${due.kind} reminder for "${item.title}"`);
    const next = { ...base, day: item.mentor.day, time: item.mentor.time ?? DEFAULT_POST_TIME, alerts: [...sent, ...due.mark] };
    await saveAutopilot(next); records.set(item.id, next);
  }
}

/** An account's cadence in the Reels Mentor's profiles (by its Instagram handle), or undefined. */
async function mentorCadence(account: string): Promise<{ unfilmed?: unknown } | undefined> {
  const handle = (await workspaceFor(account).catch(() => undefined))?.instagram; if (!handle) return undefined;
  const file = process.env.MENTOR_PROFILES || path.join(os.homedir(), 'phone-insights', 'mentor', 'profiles.json');
  const profiles = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as Record<string, { cadence?: { unfilmed?: unknown } }>, () => ({} as Record<string, never>));
  return profiles[handle]?.cadence;
}
/**
 * Not filmed in time (owner, 2026-12-19: "if she doesn't film, create it by AI and then post"): a reel she films herself
 * that still has no video 90 min before its slot is switched to her AI face + cloned voice (as "Make it with my AI face",
 * but made at once, not waiting for her approval) and goes out at its slot as a normal post (owner, 2026-12-19: her followers see her one reel of the day). Only for accounts
 * whose cadence says unfilmed: "ai_face" and that have an AI face and cloned voice. A script held for its proof, its
 * promise or its clarity stays held, as it would be for any automatic reel.
 */
async function filmToAi(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>) {
  const now = new Date();
  for (const item of scripts) {
    const account = item.account ?? PERSONAL_WORKSPACE.id; const record = records.get(item.id);
    if (item.mentor.asked || item.mentor.missedAt || !waitingForFilm(item, record) || reelTitled(account, item.title)) continue;
    const at = postMoment(item.mentor); if (!at || !filmAiDue(at, now)) continue;
    if ((await mentorCadence(account))?.unfilmed !== 'ai_face') continue;
    const ctx = await shareStudio(account, 'admin'); const studio = ctx ? await loadStudioSettings(ctx.account) : null;
    if (!studio?.faceLook || !studio.cloneVoiceId) continue;
    const held = item.proofMissing ? `it needs ${item.proofMissing}` : item.promiseWarning ? 'its script does not deliver what its first line promises'
      : item.clarityWarning ? 'its script needs a look' : briefHold({ ...item, mentor: { ...item.mentor, film: false, format: undefined } }) ? 'its creative brief was for a filmed reel' : rewriteWait(item.rewriting, at, now) ? 'its script is being written again' : '';
    if (held) { if (record?.error !== held) { console.log(`[film→ai] ${item.id} (${account}): not filmed, but not made with the AI face: ${held}`); if (record) { const next = { ...record, error: held }; await saveAutopilot(next); records.set(item.id, next); } } continue; }
    const format = `AI face + her own cloned voice (not filmed in time)${item.mentor.format ? `; was: ${item.mentor.format.replace(/real[- ]?camera|phone (video|camera)|own (phone|camera)|filmed|films?/gi, '').trim()}` : ''}`;
    const next = { ...item, myFace: account, mentor: { ...item.mentor, film: false, format } };
    await writeMentorScript(next);
    await fs.rm(path.join(autopilotDir(), `${item.id}.json`), { force: true }); records.delete(item.id);
    const time = /^\d{2}:\d{2}$/.test(item.mentor.time ?? '') ? item.mentor.time! : DEFAULT_POST_TIME;
    console.log(`[film→ai] ${item.id} (${account}): "${item.title}" not filmed by ${item.mentor.day} ${time}: making it with the AI face`);
    void notify(account, { title: 'Not filmed, so made with your AI face', body: `${item.title}: no video yet, so PractiReel is making it with your AI face and voice. It goes out ${clockLabel(time)}.`.slice(0, 180), url: '/#home', tag: `film-${item.id}` }, true);
    await autopilotMake(next, { id: item.id, account, title: item.title, day: item.mentor.day, time, state: 'notified', early: true, filmAi: true, updatedAt: '' });
    const made = await loadAutopilot(item.id); if (made) records.set(item.id, made);
  }
}

let autopilotRunning = false;
/** The AI faces of a night's reels, on one GPU start (server/face-batch.ts). */
const faceBatch = new FaceBatch({ pause: () => waitWhileDraining(() => false), log: (line) => console.log(`[night] ${line}`) });
// ---- Overnight making (server/mentor-autopilot.ts isNight, owner 2026-12-15): 10 pm-6 am India time the next day's
// mentor reels are made a few at a time (Claude on the Batch API, faces on one warm GPU) and wait "held" for their slot.
/** A reel made overnight that failed: it waits in "Needs you" quietly; the 7 am summary says so. */
async function nightBack(record: AutopilotRecord, why: string) {
  console.warn(`[night] ${record.id} (${record.account}): "${record.title}" failed overnight: ${why}`);
  await saveAutopilot({ ...record, state: 'failed', error: why, early: undefined });
}
/**
 * At the start of the night (owner, 2026-12-15: "phone was available" yet 2 reels sat blocked until their slot): every
 * reel for tomorrow that cannot be made by itself is told to the owner once, with what it needs, while there is time.
 */
async function nightBlocked(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>, now: Date) {
  const byAccount = new Map<string, string[]>();
  for (const item of scripts) {
    const at = postMoment(item.mentor);
    if (!at || !nightCandidate(at, now) || records.has(item.id) || item.mentor.asked || item.askFirst || filmsIt(item.mentor) || item.blockedToldAt) continue;
    const why = item.proofMissing ? `needs ${item.proofMissing}` : item.promiseWarning ? 'does not deliver what its first line promises'
      : item.clarityWarning ? 'is hard to follow' : !item.myFace && !isStickSkit(item.mentor) ? 'is not a face or stick reel' : '';
    if (!why) continue;
    const account = item.account ?? PERSONAL_WORKSPACE.id;
    byAccount.set(account, [...(byAccount.get(account) ?? []), `${clockLabel(item.mentor.time ?? DEFAULT_POST_TIME)} "${item.title}" ${why}`]);
    await writeMentorScript({ ...item, blockedToldAt: now.toISOString() });
  }
  for (const [account, lines] of byAccount) {
    console.log(`[night] ${account}: ${lines.length} reel(s) cannot be made by themselves: ${lines.join(' | ')}`);
    void notify(account, { title: lines.length === 1 ? "A reel for tomorrow can't be made by itself" : `${lines.length} reels for tomorrow can't be made by themselves`,
      body: lines.join('; ').slice(0, 180), url: '/?mode=stick-reel', tag: `night-blocked-${account}` }, true);
  }
}
/** Reels the owner wants made now, together (2027-01-01: "make them all at once so less modal consumption"): their ids in
 *  stick-studio/make-together.json { ids }. Made at any hour, without the slow Batch API, their faces on one GPU start. */
const TOGETHER_WAIT_MS = 2 * 3600_000; // their faces start when all are there, at the latest this long after the first
const loadTogether = () => fs.readFile(path.join(studioDir(), 'make-together.json'), 'utf8').then((text) => new Set<string>(JSON.parse(text).ids ?? []), () => new Set<string>());
async function nightMaker(scripts: Awaited<ReturnType<typeof loadReadyMentorScripts>>, records: Map<string, AutopilotRecord>) {
  const now = new Date(); const together = await loadTogether(); const night = isNight(now); if (!night && !together.size) return;
  if (night) await nightBlocked(scripts, records, now).catch((error) => console.error('[night] blocked check:', error));
  // Reels waiting for the night's face batch take no place: the next ones get their voice and plan meanwhile.
  let making = 0; let ahead = 0;
  for (const record of records.values()) {
    if (!record.night || record.state !== 'making') continue;
    const id = record.projectId ?? (await reelForRecord(record))?.id; if (id && faceBatch.waiting(id)) continue;
    const job = id ? autoJobs.get(id) : null; const coming = !(id && faceBatch.has(id)) && facesAhead(job); if (coming) ahead += 1;
    // one whose faces are done takes no place here either (reelLine holds those back): the GPU must not wait for its pictures
    if (coming || !job?.options.hybrid?.talking?.on) making += 1;
  }
  const free = Math.max(0, NIGHT_PARALLEL - making);
  const picks: Array<{ at: Date; title: string; start: () => Promise<unknown> }> = [];
  for (const item of scripts) {
    const account = item.account ?? PERSONAL_WORKSPACE.id; const at = postMoment(item.mentor);
    const pressed = together.has(item.id);
    if (!at || !(pressed ? at > now : nightCandidate(at, now)) || records.has(item.id) || item.mentor.asked || filmsIt(item.mentor) || reelTitled(account, item.title)) continue;
    // never by itself (as at its slot): a stick skit, missing proof, a script that does not keep its promise; or being rewritten
    if (item.askFirst || (!item.myFace && !isStickSkit(item.mentor)) || item.proofMissing || item.promiseWarning || item.clarityWarning || briefHold(item) || rewriteWait(item.rewriting, at, now)) continue;
    const time = /^\d{2}:\d{2}$/.test(item.mentor.time ?? '') ? item.mentor.time! : DEFAULT_POST_TIME;
    picks.push({ at, title: item.title, start: () => autopilotMake(item, { id: item.id, account, title: item.title, day: item.mentor.day, time, state: 'notified', early: true, night: true, updatedAt: '' }, pressed ? undefined : nightBatchUntil(at, now), pressed ? now.getTime() + TOGETHER_WAIT_MS : undefined) });
  }
  for (const record of records.values()) { // approved by a person, reel not started yet
    const at = postMoment(record);
    if (record.state !== 'approved' || record.tries || !at || !nightCandidate(at, now)) continue;
    if (now.getTime() - Date.parse(record.approved?.at ?? record.updatedAt ?? '') < APPROVED_GRACE_MS) continue;
    if (await reelForRecord(record)) continue; // the tick follows it
    picks.push({ at, title: record.title, start: () => startApprovedReel(record, 'autopilot', nightBatchUntil(at, now)).catch((error) => approvedBack(record, error instanceof Error ? error.message : String(error))) });
  }
  faceBatch.update(ahead + picks.length);
  for (const pick of picks.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, free)) await pick.start();
}
/** 7 am India time: one notification per account about the reels made overnight for today. */
const nightSummaryFile = () => path.join(studioDir(), 'night-summary.json');
async function morningSummary(records: Map<string, AutopilotRecord>) {
  const { day, time } = indiaSlot(new Date());
  if (time < NIGHT_SUMMARY_AT || time >= '12:00') return;
  const sent = await fs.readFile(nightSummaryFile(), 'utf8').then((text) => JSON.parse(text) as Record<string, string>, () => ({} as Record<string, string>));
  const today = [...records.values()].filter((r) => r.night && r.day === day);
  let changed = false;
  for (const account of new Set(today.map((r) => r.account))) {
    if (sent[account] === day) continue;
    const summary = nightSummary(today.filter((r) => r.account === account));
    sent[account] = day; changed = true;
    if (summary) void notify(account, { ...summary, url: '/#home', tag: `night-${day}` }, true);
  }
  if (changed) { await fs.mkdir(studioDir(), { recursive: true }); await fs.writeFile(nightSummaryFile(), JSON.stringify(sent, null, 1)); }
}
async function autopilotTick() {
  if (autopilotRunning) return; autopilotRunning = true;
  try {
    await hydrateProjects();
    const paused = !(await loadAutopost()).on;
    const allScripts = await loadReadyMentorScripts(); const allRecords = await loadAutopilotRecords();
    // A clinic that is paused by itself is like all of them paused: its queue moves along, nothing is made or posted.
    const clinics = (await loadAutopost()).paused; const off = (account?: string) => accountPaused({ paused: clinics }, account ?? PERSONAL_WORKSPACE.id);
    const queue = await postingQueue(allScripts, allRecords);
    await requeueAll(queue.filter((entry) => !off(entry.account)), allScripts, allRecords, paused);
    if (clinics) await requeueAll(queue.filter((entry) => off(entry.account)), allScripts, allRecords, true);
    const scripts = allScripts.filter((item) => !off(item.account)); const records = new Map([...allRecords].filter(([, record]) => !off(record.account)));
    await filmReminders(scripts, records); // paused or not: she is reminded to film
    if (!paused) await filmToAi(scripts, records).catch((error) => console.error('[film→ai]', error)); // not filmed in time: her AI face
    if (!paused) await clarityRepair(scripts, records).catch((error) => console.error('[clarity]', error)); // hard to follow: written again by itself
    // On: a reel made while paused (or filmed early) goes out at its (moved) slot; a kept one waits for the owner.
    if (!paused) for (const record of records.values()) {
      const at = record.state === 'held' && !record.kept && !record.missedAt ? postMoment(record) : null;
      if (at && at.getTime() <= Date.now() && !rewriteWait(record.rewriting, at, new Date())) await saveAutopilot({ ...record, state: 'making', startedAt: new Date().toISOString(), rewriting: undefined });
    }
    // Approved by a person, but the reel was never started (the voice was checked and the screen closed): started 40 min
    // before its slot so it goes out on time (owner, 2026-12-15). A reel someone made meanwhile is followed instead.
    for (const record of records.values()) {
      if (record.state !== 'approved' || record.missedAt) continue;
      const made = await reelForRecord(record);
      if (made) { await saveAutopilot({ ...record, state: 'making', projectId: made.id, error: undefined }); continue; }
      if (paused) continue; // the queue moves it along with the others
      const step = approvedStep(record, new Date());
      if (step === 'late') {
        const to = indiaSlot(nextSlot(new Date(), await postingTimes(record.account)));
        await saveAutopilot({ ...record, movedFrom: record.movedFrom ?? `${record.day} ${record.time}`, ...to });
        console.log(`[autopilot] ${record.id}: approved reel missed its time (the app was off); moved to ${to.day} ${to.time}`);
        continue;
      }
      if (step !== 'make') continue;
      try {
        const started = await startApprovedReel(record, 'autopilot');
        if (started) void notify(record.account, { title: `Your ${clockLabel(record.time)} reel is being made`, body: `${record.title}: the voice was ready but the reel had not started, so PractiReel is making it now. It goes out ${clockLabel(record.time)}.`.slice(0, 180), url: '/#home', tag: `autopilot-${record.id}` });
      } catch (error) { await approvedBack(record, error instanceof Error ? error.message : String(error)); }
    }
    if (!paused) await nightMaker(scripts, records).catch((error) => console.error('[night]', error));
    if (!paused) await lateAlerts().catch((error) => console.error('[autopilot] late alert', error));
    await morningSummary(records).catch((error) => console.error('[night] summary', error));
    for (const item of paused ? [] : scripts) { // paused: nothing is announced or made; the queue moved what was due
      const account = item.account ?? PERSONAL_WORKSPACE.id;
      if (reelTitled(account, item.title)) continue; // the owner made it
      if (filmsIt(item.mentor)) continue; // she films it herself (filmReminders)
      if (item.mentor.missedAt) continue; // missed its time twice: waits in Needs you (R7)
      // being written again with new rules: wait for it (up to 15 minutes past its slot, then the old script goes)
      if (rewriteWait(item.rewriting, postMoment(item.mentor), new Date())) continue;
      const record = await loadAutopilot(item.id);
      const step = nextStep(item.mentor, record, new Date());
      const time = /^\d{2}:\d{2}$/.test(item.mentor.time ?? '') ? item.mentor.time! : DEFAULT_POST_TIME;
      const hold = autoHold(item);
      if (step === 'notify' && hold) {
        await saveAutopilot({ id: item.id, account, title: item.title, day: item.mentor.day, time, state: 'skipped', notifiedAt: new Date().toISOString(), error: hold, updatedAt: '' });
        void notify(account, { title: `Your ${clockLabel(time)} reel is waiting`, body: `${item.title}: ${hold}, so it won't be posted automatically. Make it now.`.slice(0, 180), url: `/?mode=stick-reel&ready=${encodeURIComponent(item.id)}`, tag: `autopilot-${item.id}` }, true);
      } else if (step === 'notify') {
        await saveAutopilot({ id: item.id, account, title: item.title, day: item.mentor.day, time, state: 'notified', notifiedAt: new Date().toISOString(), updatedAt: '' });
        void notify(account, { title: `Your ${clockLabel(time)} reel is waiting`, body: `${item.title}: make it now, or PractiReel makes it and posts it as a trial reel in 10 minutes.`, url: `/?mode=stick-reel&ready=${encodeURIComponent(item.id)}`, tag: `autopilot-${item.id}` }, true);
      } else if (step === 'make' && record) await autopilotMake({ ...item, mentor: item.mentor }, record);
    }
    for (const name of await fs.readdir(autopilotDir()).catch(() => [] as string[])) {
      const record = await fs.readFile(path.join(autopilotDir(), name), 'utf8').then((text) => JSON.parse(text) as AutopilotRecord, () => null);
      if (record && (record.state === 'making' || record.state === 'posting')) await autopilotFollow(record).catch((error) => console.error(`[autopilot] ${record.id}:`, error));
    }
  } catch (error) { console.error('[autopilot]', error); }
  finally { autopilotRunning = false; }
}
setTimeout(() => { void autopilotTick(); setInterval(() => void autopilotTick(), 60_000).unref(); }, 30_000).unref();

// ---- "Ask your mentor" (server/mentor-check.ts): paste a reel link; PractiReel reads it, the Reels Mentor app on this
// server judges it for the account (its study, results, week plan and rules), and the owner makes their own version
// with the mentor's changes (a mentor script) or skips it. Checks live in stick-studio/mentor-checks/<id>.json.
type StoredCheck = MentorCheck & { source?: ReelSource; mentorId?: string; rules?: string };
const mentorChecksDir = () => path.join(studioDir(), 'mentor-checks');
/** Who answers as the mentor: the old Mentor, or Customers once it runs the week (the same switch file both read). */
const mentorUrl = () => mentorAddress(process.env, () => readFileSync(process.env.WEEKLY_OWNER_FILE || path.join(os.homedir(), '.config', 'customers-app', 'weekly-owner.json'), 'utf8'));
const checkFile = (id: string) => path.join(mentorChecksDir(), `${id.replace(/[^\w-]/g, '')}.json`);
/** Checks being read, judged or written right now (their stage changes in memory). */
const liveChecks = new Map<string, StoredCheck>();
async function saveCheck(check: StoredCheck) { await fs.mkdir(mentorChecksDir(), { recursive: true }); await fs.writeFile(checkFile(check.id), JSON.stringify(check, null, 1)); }
async function loadCheck(id: string): Promise<StoredCheck | null> {
  const live = liveChecks.get(id); if (live) return live;
  const check = await fs.readFile(checkFile(id), 'utf8').then((t) => JSON.parse(t) as StoredCheck, () => null);
  if (!check) return null;
  // the app restarted while it was working on it
  if (check.state === 'reading' || check.state === 'judging') Object.assign(check, { state: 'failed', stage: 'Failed', error: 'It stopped when the app restarted. Ask again.' });
  if (check.making) Object.assign(check, { making: false, makeError: 'Writing stopped when the app restarted. Try again.' });
  return check;
}
async function loadChecks(account: string): Promise<StoredCheck[]> {
  const names = await fs.readdir(mentorChecksDir()).catch(() => [] as string[]);
  const all = await Promise.all(names.filter((name) => /^[\w-]{1,40}\.json$/.test(name)).map((name) => loadCheck(name.slice(0, -5))));
  return all.filter((check): check is StoredCheck => Boolean(check && check.account === account)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
const publicCheck = ({ source: _source, mentorId: _mentorId, rules: _rules, ...check }: StoredCheck): MentorCheck => check;
async function mentorCall<T>(route: string, body?: unknown, timeoutMs = 30_000): Promise<T> {
  if (!mentorToken) throw new Error('PractiReel has no mentor key yet.');
  const response = await fetch(`${mentorUrl()}${route}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-mentor-token': mentorToken }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeoutMs) });
  const data = await response.json().catch(() => ({})) as T & { ok?: boolean; error?: string };
  if (!response.ok || data.ok === false) throw new Error(data.error || `The mentor app answered ${response.status}.`);
  return data;
}
/** The accounts the mentor follows (asked at most once a minute; none when there is no mentor app on this server). */
let mentorAccounts: { at: number; ids: string[] } | null = null;
/** true or false as the mentor says; null when it does not answer and never did (the screen says so, instead of the button vanishing). */
async function mentorFollows(account: string): Promise<boolean | null> {
  if (!mentorAccounts || Date.now() - mentorAccounts.at > 60_000) {
    const ids = await mentorCall<{ accounts?: string[] }>('/api/practireel/accounts', undefined, 3000).then((r) => r.accounts ?? [], () => null);
    if (!ids) return mentorAccounts ? mentorAccounts.ids.includes(account) : null; // no answer: the last list still counts
    mentorAccounts = { at: Date.now(), ids };
  }
  return mentorAccounts.ids.includes(account);
}
const indiaDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
async function runCheck(check: StoredCheck, ctx: StudioContext) {
  const settings = await resolvedSettings();
  try {
    await runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel }, async () => {
      if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
      const source = await fetchReelSource({ input: check.link, workDir: path.join(ctx.dir, 'sources', `check-${check.id}`), ffmpeg: settings.ffmpegBin, geminiApiKey: settings.geminiApiKey,
        model: settings.geminiSttModel || 'gemini-3.8-flash', progress: (stage) => { check.stage = stage; } });
      Object.assign(check, { source, reel: { url: source.url, platform: source.platform, creator: source.uploader, topic: source.topic, durationSec: source.durationSec }, state: 'judging', stage: 'Your mentor is looking at it…' });
      await saveCheck(check);
      const answer = await mentorCall<{ check?: Record<string, unknown> }>('/api/practireel/check', { account: check.account, source, notes: check.notes }, 420_000);
      const verdict = verdictFrom(answer.check);
      if (!verdict) throw new Error("The mentor's answer could not be read. Ask again.");
      Object.assign(check, { state: 'ready', stage: 'Done', verdict, mentorId: String(answer.check?.id ?? ''), rules: typeof answer.check?.compliance === 'string' ? answer.check.compliance.slice(0, 1200) : undefined, finishedAt: new Date().toISOString() });
    });
  } catch (error) {
    // the studio's "upload the reel video below" hint has no button here
    const message = (error instanceof Error ? error.message : String(error)).replace(/ Or save the reel to your phone and tap "upload the reel video" below\./, ' Try another public reel.');
    Object.assign(check, { state: 'failed', stage: 'Failed', error: message, finishedAt: new Date().toISOString() });
  } finally {
    liveChecks.delete(check.id); await saveCheck(check).catch(() => undefined);
  }
}
app.get('/api/mentor-checks', studioRoute(async (_req, res, ctx) => {
  const [available, checks] = await Promise.all([mentorFollows(ctx.workspace.id), loadChecks(ctx.workspace.id)]);
  res.json({ available: available === true, ...(available === null ? { unavailable: 'Your mentor is not answering right now. Try again in a few minutes.' } : {}), checks: checks.slice(0, 20).map(publicCheck) });
}));
app.post('/api/mentor-checks', studioRoute(async (req, res, ctx) => {
  const follows = await mentorFollows(ctx.workspace.id);
  if (follows === null) return void res.status(503).json({ error: 'Your mentor is not answering right now. Try again in a few minutes.' });
  if (!follows) return void res.status(403).json({ error: 'Your mentor does not follow this account yet.' });
  let link = ''; try { link = cleanReelUrl(String(req.body?.link ?? '')).url; } catch (error) { return void res.status(400).json({ error: error instanceof Error ? error.message : 'Paste a reel link.' }); }
  if ([...liveChecks.values()].filter((c) => c.state === 'reading' || c.state === 'judging').length >= 3) return void res.status(429).json({ error: 'Three reels are being checked. Ask again when one is done.' });
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.replace(/\s+/g, ' ').trim().slice(0, 600) : '';
  const check: StoredCheck = { id: `check-${randomUUID().slice(0, 12)}`, account: ctx.workspace.id, link, ...(notes ? { notes } : {}), createdAt: new Date().toISOString(), state: 'reading', stage: 'Reading the reel…' };
  liveChecks.set(check.id, check); await saveCheck(check);
  res.status(202).json({ check: publicCheck(check) });
  void runCheck(check, ctx);
}));
/** "Make my version": the mentor's version, written like a planned mentor reel, for the day the mentor picked. */
app.post('/api/mentor-checks/:id/make', studioRoute(async (req, res, ctx) => {
  const check = await loadCheck(routeParam(req.params.id));
  if (!check || check.account !== ctx.workspace.id) return void res.status(404).json({ error: 'That check is gone.' });
  if (check.state !== 'ready' || !check.verdict) return void res.status(400).json({ error: 'Your mentor has not answered yet.' });
  if (check.making || (check.decision === 'made' && check.readyId)) return void res.json({ check: publicCheck(check) });
  const note = typeof req.body?.note === 'string' ? req.body.note.replace(/\s+/g, ' ').trim().slice(0, 600) : '';
  const verdict = check.verdict;
  Object.assign(check, { making: true, makeError: undefined }); liveChecks.set(check.id, check); await saveCheck(check);
  res.status(202).json({ check: publicCheck(check) });
  void (async () => {
    try {
      const today = indiaDay(); const day = verdict.day && verdict.day >= today ? verdict.day : today;
      const concept = [checkConcept(verdict, note), check.rules ? `Rules this account must follow in every line (legal and ethical; never break them for impact): ${check.rules}` : ''].filter(Boolean).join('\n').slice(0, 3000);
      const ready = (await writeMentorReady(ctx, { concept, seconds: verdict.reel?.seconds, sourceText: check.source ? sourceBrief(check.source) : undefined, card: askedCard(verdict, check.reel, day) }))!; // no mayWrite: never null
      Object.assign(check, { decision: 'made', readyId: ready.id });
      if (check.mentorId) void mentorCall('/api/practireel/check-decision', { account: check.account, id: check.mentorId, decision: 'made', readyId: ready.id }).catch(() => undefined);
    } catch (error) {
      check.makeError = error instanceof Error ? error.message : String(error);
    } finally {
      check.making = false; liveChecks.delete(check.id); await saveCheck(check).catch(() => undefined);
    }
  })();
}));
app.post('/api/mentor-checks/:id/skip', studioRoute(async (req, res, ctx) => {
  const check = await loadCheck(routeParam(req.params.id));
  if (!check || check.account !== ctx.workspace.id) return void res.status(404).json({ error: 'That check is gone.' });
  if (check.state !== 'ready' || check.making || check.decision === 'made') return void res.status(400).json({ error: 'It cannot be skipped now.' });
  check.decision = 'skipped'; await saveCheck(check);
  if (check.mentorId) void mentorCall('/api/practireel/check-decision', { account: check.account, id: check.mentorId, decision: 'skipped' }).catch(() => undefined);
  res.json({ check: publicCheck(check) });
}));
app.delete('/api/mentor-checks/:id', studioRoute(async (req, res, ctx) => {
  const check = await loadCheck(routeParam(req.params.id));
  if (!check || check.account !== ctx.workspace.id) return void res.status(404).json({ error: 'That check is gone.' });
  if (liveChecks.has(check.id)) return void res.status(400).json({ error: 'Wait until it is done.' });
  await fs.rm(checkFile(check.id), { force: true }); res.json({ removed: true });
}));
async function runShare(share: Share) {
  if (removedShares.has(share.id)) return;
  const save = () => removedShares.has(share.id) ? Promise.resolve() : saveShare(sharesDir(), share).catch(() => undefined);
  const link = firstLink(share.input); const work = (dir: string) => path.join(dir, 'sources', `share-${share.id}`);
  const ctx = await shareStudio(share.account, share.role);
  if (!ctx) { Object.assign(share, { state: 'failed', stage: 'Failed', error: 'Making reels from a link is not on for this account.', finishedAt: new Date().toISOString() }); await save(); return; }
  const settings = await resolvedSettings(); const studio = await loadStudioSettings(ctx.account);
  // An account with a face + voice gets a face + voice reel, as the shortcut's ?start=myface:<account> link did.
  const myFace = faceAccountOf(ctx, studio);
  try {
    await runWithUsage({ profile: effectiveProfile(ctx.workspace), apiTextModel: settings.apiTextModel }, async () => {
      let source = share.source as ReelSource | undefined;
      if (link && !source) {
        if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
        Object.assign(share, { state: 'reading', stage: 'Reading the reel…' }); await save();
        source = await fetchReelSource({ input: link, workDir: work(ctx.dir), ffmpeg: settings.ffmpegBin, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', progress: (stage) => { share.stage = stage; } });
        share.source = source;
      }
      Object.assign(share, { state: 'writing', stage: 'Writing the script…' }); await save();
      // Same writer and settings as "Write my version" on the phone (POST /api/stick/script with the source).
      const concept = [link ? '' : share.input, share.notes ?? ''].filter(Boolean).join('\n\n').slice(0, 3000);
      const script = await writeStickScript({ concept, accountRules: await loadMentorRules(ctx.workspace.id), voice: await scriptVoice(ctx.workspace.id), seconds: studio.scriptSeconds || 45, sourceText: source ? sourceBrief(source) : undefined, jithu: isJithuStudio(ctx.account),
        settings: studio, textConfig: settings, choice: stepText(settings, 'script'), workDir: path.join(ctx.dir, 'work') });
      if (removedShares.has(share.id)) return;
      const ready = { id: `share-${share.id}`, title: script.title, lines: script.lines, ...(myFace ? { myFace } : {}), account: share.account, createdAt: new Date().toISOString(), sharedBy: share.username, ...(share.notes ? { notes: share.notes } : {}),
        ...(link ? { source: { url: source?.url || link, platform: source?.platform ?? '', uploader: source?.uploader ?? '' } } : {}) };
      await fs.mkdir(readyScriptsDir(), { recursive: true }); await fs.writeFile(path.join(readyScriptsDir(), `${ready.id}.json`), JSON.stringify(ready, null, 2));
      Object.assign(share, { state: 'done', stage: 'Ready to check', readyId: ready.id, title: script.title, finishedAt: new Date().toISOString(), source: undefined, retryAt: undefined }); await save();
      const from = source?.uploader ? `From @${source.uploader.replace(/^@/, '')}'s reel` : link ? 'From the reel you shared' : 'From your idea';
      void notifyShare(share.username, share.account, { title: 'Your script is ready to check', body: `${from}: ${script.title}`, url: `/?mode=stick-reel&ready=${encodeURIComponent(ready.id)}`, tag: `share-${share.id}` });
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[share] ${share.id}: ${reason.slice(0, 300)}`);
    if (removedShares.has(share.id)) return;
    // The writer's AI account is at its usage limit: wait for the reset and carry on (no "failed" ping).
    if (isUsageLimit(reason) && (share.attempts ?? 0) < 12) {
      const at = retryTime(reason);
      Object.assign(share, { state: 'waiting', stage: 'Waiting for the AI to be free', attempts: (share.attempts ?? 0) + 1, retryAt: new Date(at).toISOString() }); await save();
      setTimeout(() => thinkingLane.add(() => runShare(share)), at - Date.now());
      return;
    }
    Object.assign(share, { state: 'failed', stage: 'Failed', error: shareProblem(reason, Boolean(link)), finishedAt: new Date().toISOString(), source: undefined }); await save();
    // Tapping it opens the same reel in the app, where the video can be uploaded instead of the link.
    const retry = link ? `/?mode=stick-reel&link=${encodeURIComponent(link)}${myFace ? `&start=myface:${encodeURIComponent(myFace)}` : ''}` : '/#home';
    void notifyShare(share.username, share.account, { title: link ? "Couldn't read that reel" : "Couldn't write that script", body: link ? 'Tap to try it in the app, or upload the video instead.' : 'Tap to try it in the app.', url: retry, tag: `share-${share.id}` });
  } finally { if (link) void fs.rm(work(ctx.dir), { recursive: true, force: true }).catch(() => undefined); }
}
async function resumeShares() {
  await sweepShares(sharesDir()).catch(() => undefined);
  for (const share of await loadShares(sharesDir())) if (share.state !== 'done' && share.state !== 'failed') {
    share.state = 'waiting'; const wait = Math.max(0, Date.parse(share.retryAt ?? '') - Date.now() || 0);
    setTimeout(() => thinkingLane.add(() => runShare(share)), wait);
  }
}
// The shortcut: checked by its share key, not the login. It answers with one line of text ("Show Result").
app.post('/api/share', (req, res) => {
  const reply = (status: number, text: string) => void res.status(status).type('text/plain; charset=utf-8').send(text);
  void (async () => {
    const key = await findShareKey(shareKeysFile(), req.get('authorization'));
    if (!key) return reply(401, "This shortcut's key doesn't work any more. In PractiReel, open Me → Share from Instagram and make a new key.");
    const { text, notes } = sharedText(req.body);
    if (!text) return reply(400, 'Nothing was shared. Share a reel from Instagram, or copy its link and run the shortcut.');
    if (/^\s*(Bearer\s+)?prs_[\w-]{20,64}\s*$/.test(text)) return reply(400, "That's your key, not a reel. Share a reel from Instagram, or copy the reel's link and run the shortcut.");
    if (sharesToday(await loadShares(sharesDir()), key.username, key.account) >= SHARES_PER_DAY) return reply(429, `That's ${SHARES_PER_DAY} shares today. Try again tomorrow.`);
    const share: Share = { id: randomUUID(), account: key.account, username: key.username, role: key.role, input: text, ...(notes ? { notes } : {}), state: 'waiting', createdAt: new Date().toISOString() };
    await saveShare(sharesDir(), share);
    const ahead = thinkingLane.ahead(); thinkingLane.add(() => runShare(share));
    const notifications = (await loadSubscribers()).some((s) => s.username === key.username || (s.role === 'member' && s.workspaceId === key.account));
    reply(202, shareReply({ isLink: Boolean(firstLink(text)), ahead, notifications, note: Boolean(notes) }));
  })().catch((error) => reply(500, `Something went wrong: ${error instanceof Error ? error.message : String(error)}`));
});
// Reels → Edit → Delete on a shared reel (still being written, or one that did not work): it leaves the list for good.
app.post('/api/stick/shares/:id/remove', studioRoute(async (req, res) => {
  const id = routeParam(req.params.id).replace(/^pending-/, ''); const user = userOf(res);
  const share = (await loadShares(sharesDir())).find((item) => item.id === id);
  if (!share || (user.role !== 'admin' && share.account !== user.workspaceId)) return void res.status(404).json({ error: 'That share is gone.' });
  removedShares.add(share.id); await fs.rm(shareFile(sharesDir(), share.id), { force: true });
  res.json({ removed: true });
}));
/** Me → "Share from Instagram": this login's key for the account it works in, and its last shares. */
async function shareOwner(req: express.Request, res: express.Response) {
  const user = userOf(res); const ctx = await studioContext(res, req);
  if (!ctx) throw Object.assign(new Error('Making reels from a link is not on for this account.'), { status: 403 });
  return { username: user.username, role: user.role, account: ctx.workspace.id, accountName: ctx.workspace.name };
}
app.get('/api/share/setup', route(async (req, res) => {
  const owner = await shareOwner(req, res); const key = await shareKeyFor(shareKeysFile(), owner.username, owner.account);
  const shortcut = await fs.stat(path.join(REPO_DIR, 'public', 'shortcuts', SHORTCUT_FILE)).then(() => `/shortcuts/${SHORTCUT_FILE}`, () => null);
  const recent = (await loadShares(sharesDir())).filter((share) => share.username === owner.username && share.account === owner.account).slice(-5).reverse()
    .map(({ id, state, stage, title, error, readyId, createdAt, retryAt }) => ({ id, state, stage, title, error, readyId, createdAt, retryAt }));
  res.json({ account: { id: owner.account, name: owner.accountName }, key: key ? { createdAt: key.createdAt, lastUsedAt: key.lastUsedAt } : null, shortcut, recent });
}));
app.post('/api/share/setup', route(async (req, res) => {
  const owner = await shareOwner(req, res);
  const { key, record } = await createShareKey(shareKeysFile(), { username: owner.username, role: owner.role, account: owner.account });
  res.status(201).json({ key, createdAt: record.createdAt });
}));
/** The account's doctors (two or more), and who speaks a script by its topic (the phone shows it, one tap changes it). */
app.get('/api/stick/doctors', route(async (req, res) => {
  const ctx = await studioContext(res, req); const doctors = ctx ? await clinicDoctors(ctx.workspace.id) : [];
  res.json({ doctors: doctors.map(({ id, name }) => ({ id, name, short: name.replace(/^(Dr\.?\s+\S+).*/i, '$1') })) });
}));
app.post('/api/stick/doctor', studioRoute(async (req, res, ctx) => {
  const lines = (Array.isArray(req.body?.lines) ? req.body.lines : []).filter((line: unknown): line is string => typeof line === 'string').slice(0, 60).map((line: string) => line.slice(0, 600));
  const doctor = lines.length ? await doctorForScript(ctx, { title: typeof req.body?.title === 'string' ? req.body.title.slice(0, 160) : '', lines }) : undefined;
  res.json({ doctor: doctor?.id ?? null });
}));
app.post('/api/stick/voice-preview', studioRoute(async (req, res, ctx) => {
  const settings = await resolvedSettings(); const studio = { ...await loadStudioSettings(ctx.account), ...(typeof req.body?.voice === 'string' && /^[A-Za-z]{2,30}$/.test(req.body.voice) ? { voice: req.body.voice } : {}), ...(typeof req.body?.voiceStyle === 'string' && req.body.voiceStyle.trim() ? { voiceStyle: req.body.voiceStyle.trim().slice(0, 1200) } : {}) };
  const id = randomUUID(); const file = path.join(ctx.dir, 'previews', `${id}.wav`);
  await previewVoice({ settings: studio, apiKey: settings.geminiApiKey, elevenLabsApiKey: settings.elevenLabsApiKey, line: typeof req.body?.line === 'string' ? req.body.line : undefined, outWav: file });
  res.json({ url: `/api/stick/voice-preview/${id}.wav` });
}));
app.get('/api/stick/voice-preview/:file', studioRoute(async (req, res, ctx) => {
  const name = routeParam(req.params.file); if (!/^[0-9a-f-]{36}\.wav$/.test(name)) return void res.status(404).end();
  res.sendFile(path.join(ctx.dir, 'previews', name));
}));
/** What POST /api/stick/narrate takes; the mentor autopilot (server/mentor-autopilot.ts) sends the same. */
/** `reel`: the reel choices when the voice is checked first ("listen to the voice first"), kept so the reel can be made
 *  later with them (by the person, or by the autopilot before its slot). */
type NarrateBody = { doctor?: unknown; script?: unknown; myVoice?: unknown; then?: unknown; instruction?: unknown; reel?: unknown };
/** Who speaks a script in an account with two doctors (undefined for every other account). */
async function doctorForScript(ctx: StudioContext, script: { title?: string; lines: string[] }, asked?: unknown): Promise<ClinicDoctor | undefined> {
  const doctors = await clinicDoctors(ctx.workspace.id); if (!doctors.length) return undefined;
  const settings = await resolvedSettings(); const workDir = path.join(ctx.dir, 'work'); await fs.mkdir(workDir, { recursive: true });
  return chooseDoctor({ doctors, asked, script, ask: (prompt, schema) => generateStructuredText({ choice: stepText(settings, 'stick-thumb', effectiveProfile(ctx.workspace)), config: settings, workDir, outputName: `doctor-${randomUUID().slice(0, 8)}`, prompt, schema }) });
}
/**
 * Records the voice of an approved script (and, with `then`, starts the reel as soon as the voice is ready).
 * `fromReady`: the "Script to check" it was approved from; it leaves the lists now. Returns the running job.
 */
async function startNarration(ctx: StudioContext, body: NarrateBody, admin: boolean, fromReady?: ReadyScript) {
  const parsed = scriptFromBody(body.script); if (!parsed) throw new Error('Approve a script first.');
  const script = pdfCommentScript(parsed); // the comment ask is always the one word (PDF)
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
  const ffmpegBin = settings.ffmpegBin;
  const myVoice = body.myVoice === true && !script.duo?.length;
  // An account with two doctors: the topic decides who speaks (clinic-doctors.ts), unless the phone chose.
  const doctor = script.duo?.length ? undefined : await doctorForScript(ctx, script, body.doctor ?? fromReady?.doctor);
  const studio = studioAs(await loadStudioSettings(ctx.account), doctor);
  if (myVoice && !studio.faceLook) throw new Error('This account has no talking-head face set.');
  // No cloned voice (Jithu): the avatar speaks with the studio's Gemini voice, no Voice Changer, no firm filter.
  // Her own voice read straight by ElevenLabs (Pooja, 2026-12-08): no Gemini take and no Voice Changer (it has no Malayalam).
  const direct = !script.duo?.length && speaksWithEleven(studio);
  const cloned = myVoice && Boolean(studio.cloneVoiceId) && !direct;
  if ((cloned || direct) && !settings.elevenLabsApiKey) throw new Error('No ElevenLabs API key is set, so your own voice cannot be made.');
  // "Approve & make the reel" (owner, 2026-12-11): the reel starts by itself when this voice is ready, no voice check.
  const thenReel = myVoice && studio.faceLook && body.then && typeof body.then === 'object' ? body.then as Record<string, unknown> : undefined;
  // Approved from a "Script to check": it leaves Home and Reels now, not only once its reel exists.
  const job = newNarrationJob(); if (thenReel) job.thenReel = true;
  const voiceUsage = path.join(ctx.dir, 'narration', job.id, 'usage.jsonl');
  if (doctor) { await saveDoctor(path.join(ctx.dir, 'narration', job.id), doctor); console.log(`[doctor] ${ctx.workspace.id}: ${doctor.name} speaks "${script.title}"`); }
  if (fromReady) {
    await moveUsage(sidecarUsageFile(path.join(readyScriptsDir(), `${fromReady.id}.json`)), voiceUsage); // the script's cost goes with its voice
    await fs.rm(path.join(readyScriptsDir(), `${fromReady.id}.json`), { force: true });
  }
  // What the creator asked for with the link, topic or share ("no AI picture of the doctor"): kept with the voice so the
  // reel's director gets it too (owner, 2026-12-11: it reached only the script writer, and the pictures ignored it).
  const instruction = creatorInstruction(fromReady?.notes, body.instruction);
  if (instruction) { const keep = path.join(ctx.dir, 'narration', job.id); await fs.mkdir(keep, { recursive: true }); await fs.writeFile(path.join(keep, 'instruction.txt'), instruction); }
  // A real viewer comment the mentor's reel answers (owner, 2026-12-15): it goes with the voice to the reel's reply card.
  if (fromReady?.mentor?.comment) { const keep = path.join(ctx.dir, 'narration', job.id); await fs.mkdir(keep, { recursive: true }); await fs.writeFile(path.join(keep, VIEWER_COMMENT_FILE), fromReady.mentor.comment); }
  // One voice at a time (ElevenLabs / Gemini): a second one waits its turn instead of being refused.
  const turn = voiceLine; let finished!: () => void; voiceLine = new Promise<void>((resolve) => { finished = resolve; });
  if ([...narrationJobs.values()].some((other) => other !== job && other.state === 'running')) job.stage = 'Waiting for the voice before it…';
  // The voice (Gemini / ElevenLabs) and the Voice Changer are metered into the voice's folder, then go with its upload.
  void runWithUsage({ profile: effectiveProfile(ctx.workspace), file: voiceUsage, task: 'voice' }, async () => {
    await turn;
    if (job.abort?.signal.aborted) { Object.assign(job, { state: 'failed', stage: 'Failed', error: 'Stopped.' }); return; }
    const work = path.join(ctx.dir, 'narration', job.id);
    try {
      const wav = path.join(work, 'voice.wav');
      job.stage = 'Recording the voice…';
      if (script.duo?.length) {
        // Duo: Jithu on Gemini (one take, studio settings), Vackachan on ElevenLabs v3 at 1.3x. Speed is already inside.
        const voices = script.cinema ? await loadCinemaCast(ctx.workspace.id) : undefined;
        if (script.cinema && !voices) throw new Error('Configure the clinic cinema cast first.');
        const dialogue = await makeDuoDialogue({ voices, lines: cleanDuoLines(script.duo), studio, geminiApiKey: settings.geminiApiKey, elevenLabsApiKey: settings.elevenLabsApiKey ?? '',
          cacheDir: path.join(ctx.dir, 'duo-takes'), outWav: wav, progress: (stage, done) => { job.stage = stage; job.progress = Math.max(0.05, done * 0.9); },
          log: (message) => console.log(`[stick duo] ${job.id}: ${message}`) });
        await fs.writeFile(path.join(work, 'duo.json'), JSON.stringify({ scenes: dialogue.scenes, words: dialogue.words, seconds: dialogue.seconds }));
      } else await narrateScript({ lines: script.lines, settings: studio, apiKey: settings.geminiApiKey, elevenLabsApiKey: settings.elevenLabsApiKey, outWav: wav, signal: job.abort!.signal, progress: (done, total) => { job.progress = Math.max(0.1, done / total * (myVoice ? 0.6 : 0.9)); job.stage = done < total ? (total > 1 ? `Recording part ${done + 1} of ${total}…` : 'Recording the voice…') : 'Finishing the voice…'; } });
      let voiced = wav;
      if (cloned) {
        // Gemini's take -> the account's own cloned voice (ElevenLabs Voice Changer).
        job.stage = 'Turning it into your voice…'; job.progress = 0.7;
        voiced = path.join(work, 'my-voice.mp3');
        await convertToClone({ apiKey: settings.elevenLabsApiKey ?? '', voiceId: studio.cloneVoiceId, input: wav, output: voiced, signal: job.abort!.signal });
        const changed = await probe(wav).catch(() => null);
        await recordUsage({ kind: 'tts', provider: 'elevenlabs', model: 'voice-changer', audioSeconds: changed?.duration ?? 0, task: 'voice changer' });
        job.progress = 0.9;
      }
      const slug = (script.title || 'ai-voice').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ai-voice';
      const m4a = path.join(work, `${slug}.m4a`);
      // Own voice: sped to the reel speed now (owner, 2026-12-03), so talking head, effects and timing are all built at it.
      // a creative brief may ask for this one reel to be faster (server/creative-brief.ts)
      const reelSpeed = myVoice ? pacedSpeed(await defaultReelSpeed(ctx.workspace.id), thenReel?.pace, REEL_SPEEDS) : 1;
      const tempoValue = (!script.duo?.length ? studio.speed : 1) * reelSpeed;
      const filters = [...(cloned || direct ? [FIRM_VOICE_FILTER] : []), ...(Math.abs(tempoValue - 1) > 0.005 ? [`atempo=${tempoValue.toFixed(3)}`] : [])];
      const tempo = filters.length ? ['-af', filters.join(',')] : [];
      await run(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', voiced, ...tempo, '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', m4a], undefined, 120_000);
      await fs.writeFile(path.join(work, 'script.json'), JSON.stringify(myVoice ? { ...script, myVoice: true } : script, null, 2));
      const size = (await fs.stat(m4a)).size;
      const meta = await createUpload(await uploadsDir(), { name: `${slug}.m4a`, size });
      await fs.copyFile(m4a, meta.file);
      await moveUsage(voiceUsage, sidecarUsageFile(meta.file)); // goes into the reel made from this voice
      const probed = await probe(m4a).catch(() => null);
      Object.assign(job, { state: 'ready', progress: 1, stage: 'Voice ready', uploadId: meta.id, seconds: probed?.duration ?? undefined, ...(reelSpeed !== 1 ? { reelSpeed } : {}) });
      await fs.writeFile(path.join(work, 'job.json'), JSON.stringify({ uploadId: meta.id, seconds: job.seconds, ...(reelSpeed !== 1 ? { reelSpeed } : {}) }));
      await fs.rm(wav, { force: true }).catch(() => undefined);
      if (thenReel) {
        job.stage = 'Starting the reel…';
        try { job.projectId = await startHybridReel(ctx, { ...thenReel, narrationId: job.id, title: script.title }, admin); job.stage = 'The reel is being made'; }
        catch (error) {
          job.error = `The voice is ready, but the reel did not start: ${error instanceof Error ? error.message : String(error)}`;
          console.error(`[stick voice] ${job.id} "${script.title}": ${job.error}`);
          void notify(ctx.workspace.id, { title: "Your reel didn't start", body: `${script.title}: open it to start the reel.`, url: '/?mode=stick-reel', tag: `voice-${job.id}` }, true);
        }
      }
    } catch (error) {
      if (job.state === 'running') Object.assign(job, { state: 'failed', progress: 0, stage: 'Failed', error: job.abort?.signal.aborted ? 'Stopped.' : error instanceof Error ? error.message : String(error) });
      if (!job.abort?.signal.aborted) console.error(`[stick voice] ${job.id} failed (${studio.voice}, ${studio.ttsModel}, ${script.lines.length} lines):`, error instanceof Error ? error.message : error);
      if (thenReel && !job.abort?.signal.aborted) void notify(ctx.workspace.id, { title: 'The voice could not be made', body: `${script.title}: open it to try again.`, url: '/?mode=stick-reel', tag: `voice-${job.id}` }, true);
    }
  }).finally(() => finished());
  return job;
}
app.post('/api/stick/narrate', studioRoute(async (req, res, ctx) => {
  const readyId = typeof req.body?.readyId === 'string' && /^[\w-]{1,64}$/.test(req.body.readyId) ? req.body.readyId : '';
  const fromReady = readyId ? (await readyScripts(res)).find((item) => item.id === readyId) : undefined;
  if (fromReady && filmsIt(fromReady.mentor)) return void res.status(409).json({ error: 'This reel is one she films herself: upload her video from its film sheet. It is never made with the AI face.' });
  const job = await startNarration(ctx, req.body ?? {}, isAdmin(res), fromReady);
  if (fromReady) {
    const who = userOf(res)?.username ?? 'owner'; const then = Boolean(req.body?.then && typeof req.body.then === 'object');
    console.log(`[approve] ${fromReady.id} (${ctx.workspace.id}) by ${who}: ${then ? 'approve & make the reel' : 'approve, voice first'} (voice ${job.id})`);
    if (fromReady.mentor && mentorId(fromReady.id)) await recordApproval(ctx, fromReady as ReadyScript & { mentor: MentorCard }, job, req.body ?? {}, who)
      .catch((error) => console.error(`[approve] ${fromReady.id}: could not keep its slot:`, error));
  }
  res.status(202).json({ job: { ...job, abort: undefined } });
}));
/**
 * A person approved a mentor script (owner, 2026-12-15: Pooja's 1 pm reel was approved "voice first", the screen was
 * closed, and the reel vanished from every list and from the autopilot). From now on its autopilot record keeps the
 * reel and its slot until it is posted: "approved" while only the voice exists (the autopilot starts the reel 40 min
 * before the slot if nobody does), then making, held for its slot, and posted as the plan says.
 */
async function recordApproval(ctx: StudioContext, item: ReadyScript & { mentor: MentorCard }, job: NarrationJob, body: NarrateBody, who: string) {
  const parsed = scriptFromBody(body.script); const account = item.account ?? ctx.workspace.id;
  const request = [body.then, body.reel].find((value): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value)));
  const title = parsed?.title?.trim() || item.title; const card = item.mentor; const now = new Date().toISOString();
  const instruction = typeof body.instruction === 'string' && body.instruction.trim() ? body.instruction.trim().slice(0, 2000) : undefined;
  const old = await loadAutopilot(item.id);
  await saveAutopilot({ id: item.id, account, title, day: card.day, time: card.time ?? DEFAULT_POST_TIME, state: job.thenReel ? 'making' : 'approved',
    narrationId: job.id, startedAt: now, rulesVersion: item.rulesVersion ?? 0, approved: { at: now, by: who, reel: Boolean(job.thenReel) },
    script: { title, lines: parsed?.lines ?? item.lines, ...(item.media?.length ? { media: item.media.map(({ uploadId, note }) => ({ uploadId, note })) } : {}), ...(instruction ? { instruction } : {}), ...(typeof body.doctor === 'string' ? { doctor: body.doctor.slice(0, 40) } : {}) },
    ...(request ? { reelRequest: request } : {}), ...(card.brief ? { brief: card.brief, briefChecks: checkScript(card.brief, { lines: parsed?.lines ?? item.lines }) } : {}), ...(card.trial ? { trial: true } : {}), ...(card.movedFrom ? { movedFrom: card.movedFrom } : {}), ...(card.placedAt ? { placedAt: card.placedAt } : {}),
    ...(old?.alerts ? { alerts: old.alerts } : {}), updatedAt: '' });
}
/** A finished voice lives on disk (narration/<id>/): bring it back after a restart so the draft can carry on. */
async function voiceFromDisk(id: string, dir: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return undefined;
  const work = path.join(dir, 'narration', id);
  const m4a = (await fs.readdir(work).catch(() => [] as string[])).find((name) => name.endsWith('.m4a'));
  if (!m4a) return undefined;
  const stat = await fs.stat(path.join(work, m4a));
  let saved = await fs.readFile(path.join(work, 'job.json'), 'utf8').then((text) => JSON.parse(text) as { uploadId?: string; seconds?: number; reelSpeed?: number }).catch(() => ({} as { uploadId?: string; seconds?: number; reelSpeed?: number }));
  if (!saved.uploadId || !(await readUpload(await uploadsDir(), saved.uploadId).then(() => true, () => false))) {
    const meta = await createUpload(await uploadsDir(), { name: m4a, size: stat.size });
    await fs.copyFile(path.join(work, m4a), meta.file);
    saved = { uploadId: meta.id, seconds: (await probe(path.join(work, m4a)).catch(() => null))?.duration ?? undefined, ...(saved.reelSpeed ? { reelSpeed: saved.reelSpeed } : {}) };
    await fs.writeFile(path.join(work, 'job.json'), JSON.stringify(saved));
  }
  const job: NarrationJob = { id, state: 'ready', progress: 1, stage: 'Voice ready', uploadId: saved.uploadId, seconds: saved.seconds, startedAt: stat.mtimeMs, ...(saved.reelSpeed ? { reelSpeed: saved.reelSpeed } : {}) };
  narrationJobs.set(id, job);
  return job;
}
app.get('/api/stick/voices', studioRoute(async (_req, res, ctx) => {
  const dir = path.join(ctx.dir, 'narration');
  const rows = await Promise.all((await fs.readdir(dir).catch(() => [] as string[])).map(async (id) => {
    const script = await fs.readFile(path.join(dir, id, 'script.json'), 'utf8').then((text) => JSON.parse(text) as StickScript).catch(() => null);
    const m4a = (await fs.readdir(path.join(dir, id)).catch(() => [] as string[])).find((name) => name.endsWith('.m4a'));
    if (!script || !m4a) return null;
    return { id, script, at: (await fs.stat(path.join(dir, id, m4a))).mtimeMs };
  }));
  res.json({ voices: rows.filter(Boolean).sort((a, b) => b!.at - a!.at).slice(0, 12) });
}));
app.get('/api/stick/narrate/:jobId', studioRoute(async (req, res, ctx) => {
  const job = narrationJobs.get(routeParam(req.params.jobId)) ?? await voiceFromDisk(routeParam(req.params.jobId), ctx.dir);
  if (!job) return void res.status(404).json({ error: 'That voice job is gone (the app restarted). Make the voice again.' });
  res.json({ job: { ...job, abort: undefined }, url: job.uploadId ? `/api/stick/narrate/${job.id}/audio${ctx.account && isAdmin(res) ? `?as=${encodeURIComponent(ctx.account.id)}` : ''}` : undefined });
}));
app.get('/api/stick/narrate/:jobId/audio', studioRoute(async (req, res, ctx) => {
  const job = narrationJobs.get(routeParam(req.params.jobId)) ?? await voiceFromDisk(routeParam(req.params.jobId), ctx.dir);
  if (!job?.uploadId) return void res.status(404).end();
  res.setHeader('Accept-Ranges', 'bytes'); res.sendFile((await readUpload(await uploadsDir(), job.uploadId)).file);
}));

/** Duo voice → reel: put the dialogue's own scenes and word timings on the new project's draft (no transcription). */
app.post('/api/stick/duo-draft', studioRoute(async (req, res, ctx) => {
  const project = getProject(String(req.body?.projectId ?? '')); const id = String(req.body?.narrationId ?? '');
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('That duo voice was not found.');
  const duo = JSON.parse(await fs.readFile(path.join(ctx.dir, 'narration', id, 'duo.json'), 'utf8')) as { scenes: unknown[]; words: unknown[] };
  const studio = await loadStudioSettings(ctx.account); const current = await loadStickDraft(project);
  res.json({ draft: await saveStickDraft(project, { ...current, version: 2, style: 'vackachan-jithu', faces: studio.faces, scenes: duo.scenes, words: duo.words,
    music: studio.music, sfx: studio.sfx, useOpenverse: true, themeId: studio.themeId }) });
}));
/** Stop a background step: kind = source | script | narrate. Already-finished jobs are left as they are. */
app.post('/api/stick/:kind/:jobId/cancel', studioRoute(async (req, res, ctx) => {
  const kind = routeParam(req.params.kind); const id = routeParam(req.params.jobId);
  const job = (kind === 'source' ? sourceJobs : kind === 'script' ? scriptJobs : kind === 'narrate' ? narrationJobs : null)?.get(id) as { state: string; error?: string; stage?: string; abort?: AbortController } | undefined;
  if (job?.state === 'running') { job.abort?.abort(); Object.assign(job, { state: 'failed', error: 'Stopped.', stage: 'Stopped' }); }
  res.json({ stopped: Boolean(job) });
}));
/** This studio's stick and hybrid reels, newest first, for the "My stick reels" list (each studio only its own: owner, 2026-12-04). */
app.get('/api/stick/reels', studioRoute(async (_req, res, ctx) => {
  await hydrateProjects();
  const rows = await Promise.all([...projects.values()].filter((project) => projectWorkspaceId(project) === ctx.workspace.id).map(async (project) => {
    // A "My face + my voice" (hybrid) reel is a normal Auto Reel with a stick draft inside it for its stick scenes: report the
    // reel's own state, not that inner draft (owner, 2026-12-03: finished reels showed as "Draft" here).
    const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
    if (job?.options?.hybrid) {
      const interrupted = !autoJobs.has(project.id) && (job.state === 'running' || job.state === 'review');
      const state = interrupted || job.state === 'failed' || job.state === 'stopped' ? 'failed' : job.state === 'completed' ? 'ready' : 'rendering';
      return { id: project.id, name: project.name, updatedAt: project.updatedAt, duration: job.finalSeconds ?? project.media.duration, state, kind: 'hybrid' as const, postedAt: project.postedAt };
    }
    const hasDraft = await fs.access(path.join(project.workDir, 'stick-draft.json')).then(() => true, () => false);
    if (!hasDraft) return null;
    const saved = await fs.readFile(path.join(project.workDir, 'stick-render.json'), 'utf8').then((text) => JSON.parse(text) as StickRender).catch(() => null);
    const live = stickJobs.get(project.id);
    const render = live ?? saved;
    const state = stickPlans.get(project.id)?.state === 'running' ? 'planning' : stickPictureJobs.get(project.id)?.state === 'running' ? 'pictures' : render?.state === 'running' ? 'rendering' : render?.state === 'ready' ? 'ready' : render?.state === 'failed' ? 'failed' : 'draft';
    return { id: project.id, name: project.name, updatedAt: project.updatedAt, duration: project.media.duration, state, url: render?.state === 'ready' ? render.url : undefined, kind: 'stick' as const, postedAt: project.postedAt };
  }));
  res.json({ reels: rows.filter(Boolean).sort((a, b) => Date.parse(b!.updatedAt) - Date.parse(a!.updatedAt)) });
}));

const stickJobs = new Map<string, StickRender>();
const stickRenderAborts = new Map<string, AbortController>();
/** Stop planning and rendering for one stick reel (used by Stop and before Delete). */
function stopStickWork(projectId: string) {
  stickPictureJobs.get(projectId)?.abort.abort(); stickPictureJobs.delete(projectId);
  stickPlanAborts.get(projectId)?.abort(); stickPlanAborts.delete(projectId); stickPlans.delete(projectId);
  stickRenderAborts.get(projectId)?.abort(); stickRenderAborts.delete(projectId);
  const job = stickJobs.get(projectId); if (job?.state === 'running') Object.assign(job, { state: 'failed', progress: 0, error: 'Stopped.' }); // job.last (the previous video) stays
}
const stickPlanAborts = new Map<string, AbortController>();
type StickPictureJob = { state: 'running' | 'failed' | 'ready'; stage: string; error?: string; abort: AbortController; done?: Promise<void> };
const stickPictureJobs = new Map<string, StickPictureJob>();
const stickAssetBase = (projectId: string) => `http://127.0.0.1:${process.env.PORT || 3001}/api/projects/${projectId}/stick/asset`;
const stickRoute = (handler: (req: express.Request, res: express.Response, project: Project) => Promise<void>) =>
  route(async (req, res) => {
    const project = getProject(routeParam(req.params.id));
    // Members reach only their own reels (memberRoute); their account must have stick reels switched on.
    if (!isAdmin(res) && !(await workspaceFor(projectWorkspaceId(project))).stickReels) return void res.status(403).json({ error: 'Stick-figure reels are not switched on for this account.' });
    if (projectClips(project).length !== 1 || !Number.isFinite(project.media.duration) || project.media.duration <= 0 || project.media.duration > 300) {
      throw new Error('Use one recording, up to five minutes long.');
    }
    await handler(req, res, project);
  });

/**
 * Thumbnail routes: any reel that gets a pose thumbnail, whatever it was made from (owner, 2026-12-10: Pooja's camera
 * reel from 2 recordings had its thumbnail made but the reel screen never showed it, because the stick-reel rule
 * "one recording, up to five minutes" refused the request). jithuOnly still checks the reel gets a thumbnail.
 */
const thumbRoute = (handler: (req: express.Request, res: express.Response, project: Project) => Promise<void>) =>
  route(async (req, res) => { await handler(req, res, getProject(routeParam(req.params.id))); });

// ---- Stick reel post caption (like clinic reels): written after each render, editable, copied/shared with the video.
type StickCaption = { state: 'running' | 'ready' | 'failed'; caption: string; hashtags: string[]; credits?: string; error?: string };
const stickCaptions = new Map<string, StickCaption>();
const stickCaptionFile = (project: Project) => path.join(project.workDir, 'stick-caption.json');
async function loadStickCaption(project: Project): Promise<StickCaption | null> {
  const live = stickCaptions.get(project.id); if (live) return live;
  const saved = await fs.readFile(stickCaptionFile(project), 'utf8').then((text) => JSON.parse(text) as StickCaption).catch(() => null);
  if (saved?.state === 'running') Object.assign(saved, { state: 'failed', error: 'Interrupted by a restart of the app.' });
  return saved;
}
/** The Openverse sound credits of the current render, as caption lines (CC BY needs them in the post). */
async function stickRenderCredits(project: Project) {
  const render = await fs.readFile(path.join(project.workDir, 'stick-render.json'), 'utf8').then((text) => JSON.parse(text) as StickRender).catch(() => null);
  const id = render?.state === 'ready' ? render.url?.match(/stick-reel-([0-9a-f-]{36})\.mp4/)?.[1] : undefined;
  if (!id) return '';
  const text = await fs.readFile(path.join(exportsDir(project), `stick-reel-${id}-credits.txt`), 'utf8').catch(() => '');
  const lines = text.split('\n').filter((line) => line.startsWith('- ')).map((line) => line.slice(2).trim());
  return lines.length ? `Sounds: ${lines.join('; ')}` : '';
}
async function makeStickCaption(project: Project, notes?: string) {
  const previous = await loadStickCaption(project);
  if (previous?.state === 'running') return previous;
  const job: StickCaption = { caption: previous?.caption ?? '', hashtags: previous?.hashtags ?? [], state: 'running' };
  stickCaptions.set(project.id, job);
  const done = (async () => {
    try {
      const draft = await loadStickDraft(project);
      const duo = draft.style === 'vackachan-jithu';
      const script = stickScriptText(draft);
      const settings = await resolvedSettings();
      const english = !duo && await englishAccount(project); const field = packWriterNotes(await projectPack(project));
      const text = await writeCaptionText(project, english, notes, (asked) => generateStructuredText({ choice: stepText(settings, 'stick-caption'), config: settings, workDir: project.workDir, outputName: 'stick-caption',
        prompt: buildStickCaptionPrompt(script, duo, asked, field, english), schema: STICK_CAPTION_SCHEMA as unknown as Record<string, unknown> }), cleanStickCaption);
      Object.assign(job, text, { credits: await stickRenderCredits(project) || undefined, state: 'ready', error: undefined });
    } catch (error) {
      Object.assign(job, { state: 'failed', error: error instanceof Error ? error.message : String(error) });
    } finally {
      if (projects.has(project.id)) await atomicWriteJson(stickCaptionFile(project), job).catch(() => undefined);
      if (stickCaptions.get(project.id) === job) stickCaptions.delete(project.id);
    }
  })();
  void runWithUsage({ ...await projectUsageContext(project), task: 'package' }, () => done).catch(() => undefined);
  return job;
}
// ---- Jithu thumbnails (owner, 2026-12-02): a separate image the owner shares with Jithu, never added to the video.
//  writing: two AI passes (script engine writes 6 Manglish headlines and picks the pose; planning engine, as a Kerala
//           Instagram editor, keeps the best 3), then the best one is set on the pose photo. Starts with the render.
//  ready:   the image is there; picking another headline or editing it re-sets it in a few seconds (no AI).
/** notes: the owner's request the current headlines were written for (kept so the app shows it and it can be checked). */
type StickThumb = { state: 'writing' | 'ready' | 'failed'; plan?: ThumbPlan; text?: StickThumbText; url?: string; file?: string; error?: string; notes?: string; iconError?: string;
  /** Camera reels: which of the reel's cover frames the photo was made from; step = what is being made now. */
  frame?: number; step?: 'photo' };
const stickThumbs = new Map<string, StickThumb>();
const stickThumbFile = (project: Project) => path.join(project.workDir, 'stick-thumb.json');
async function loadStickThumb(project: Project): Promise<StickThumb | null> {
  const live = stickThumbs.get(project.id); if (live) return live;
  const saved = await fs.readFile(stickThumbFile(project), 'utf8').then((text) => JSON.parse(text) as StickThumb & { state: string }).catch(() => null);
  if (!saved) return null;
  // Older saves (the first flow had choosing/drawing/approve steps) and runs cut short by a restart.
  if (saved.state !== 'ready' && saved.state !== 'failed') Object.assign(saved, { state: saved.url ? 'ready' : 'failed', error: saved.url ? undefined : 'Interrupted by a restart of the app. Make it again.' });
  if (saved.state === 'ready' && !saved.url) Object.assign(saved, { state: 'failed' });
  return { state: saved.state, plan: saved.plan, text: saved.text, url: saved.url, file: saved.file, error: saved.error, notes: saved.notes, iconError: saved.iconError, ...(typeof saved.frame === "number" ? { frame: saved.frame } : {}) };
}
async function saveStickThumb(project: Project, thumb: StickThumb) { if (projects.has(project.id)) await atomicWriteJson(stickThumbFile(project), thumb).catch(() => undefined); }
/** Jithu is in the reel: every duo reel, and solo reels in the owner's own studio with his faces. */
async function isJithuReel(project: Project, draft?: StickDraft) {
  const current = draft ?? await loadStickDraft(project);
  return current.style === 'vackachan-jithu' || (isJithuStudio(await projectStudioAccount(project)) && current.faces === 'stick-demo');
}
/**
 * Whose thumbnail a reel gets: Jithu reels -> Jithu; the owner's own business-AI account (workspace "ananthu", hybrid
 * "My face + my voice" reels) -> Ananthu (owner, 2026-12-03). Other reels keep the normal cover.
 */
// Dr. Pooja's camera reels too (owner, 2026-12-08: the same thumbnails as Jithu's and Ananthu's).
const OWN_THUMB_WORKSPACES: Record<string, ThumbPersona> = { ananthu: ANANTHU, 'smile-craft-pooja': POOJA, 'nethra-sanjeevani': ATHIRA };
/** A "face + voice" (hybrid) reel: an Auto Reel with the hybrid switch. */
async function isHybridReel(project: Project) {
  const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  return Boolean(job?.options?.hybrid && !job.options.cameraFace); // a camera "face + pictures" reel is her own recording
}
/** Auto/hybrid reels that get a pose thumbnail: the owner's own account, and Jithu's AI-avatar reels (owner's studio). */
async function ownThumbReel(project: Project) {
  const id = projectWorkspaceId(project);
  return Boolean(OWN_THUMB_WORKSPACES[id]) || (id === PERSONAL_WORKSPACE.id ? await isHybridReel(project) : Boolean(await clinicThumbPersona(project)));
}
/** Accounts whose camera reels get the pose cover made from their own video (owner, 2026-12-11: Pooja). */
const CAMERA_COVER_WORKSPACES = new Set(['smile-craft-pooja', 'nethra-sanjeevani']);
/** Her uploaded or recorded video ("Talking video" or camera "Face + pictures"): not an AI face + voice reel, not a voice-over. */
async function cameraCoverReel(project: Project) {
  if (!CAMERA_COVER_WORKSPACES.has(projectWorkspaceId(project))) return false;
  const job = autoJobs.get(project.id) ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  return Boolean(job && !job.options?.montage && (!job.options?.hybrid || job.options.cameraFace));
}
const cameraPoseDir = (project: Project) => path.join(project.workDir, 'thumb-pose');
/** One cover frame of the reel re-shot by Codex image gen in the pose-set look; earlier photos are removed. Returns the pose id. */
async function makeCameraPose(project: Project, frame: number, persona: ThumbPersona, settings: Settings) {
  if (!settings.codexBin) throw new Error('Codex CLI was not found.');
  const source = framePaths(thumbDir(project), frame).full;
  if (!(await fs.stat(source).catch(() => null))) throw new Error('The cover frames of this reel are not made yet.');
  const dir = cameraPoseDir(project); await fs.mkdir(dir, { recursive: true });
  const old = await fs.readdir(dir).catch(() => [] as string[]);
  const id = `${CAMERA_POSE}${Date.now().toString(36)}`;
  const route = imageRoute(settings, 'hybrid-pictures');
  await generateWithAgentCli('codex-cli', cameraPosePrompt(persona), { codexBin: settings.codexBin, codexModel: settings.codexModel, codexImageModel: route.codexModel, codexImageEffort: route.codexEffort } as ImageProviderConfig, project.workDir, path.join(dir, `pose-${id}.png`), [source]);
  await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'thumbnail photo' }).catch(() => undefined);
  await Promise.all(old.map((name) => fs.rm(path.join(dir, name), { force: true }).catch(() => undefined)));
  return id;
}
/**
 * The first picture of a reel's AI face moments. Jithu's and Ananthu's reels (owner, 2026-12-11: "generate a natural
 * camera image for the scenes so it sticks with the thumbnail"): the phone-video photo of their thumbnail's pose, made
 * once per pose (talk-photo.ts). The thumbnail is planned while the faces start, so this waits for its pose (up to 6
 * minutes). Anything missing or failing: the reel's chosen look, as before.
 */
async function reelFaceLook(project: Project, look: string, settings: Settings, say: (line: string) => void) {
  const chosen = () => resolveTalkingHeadLook(look);
  const persona = await thumbPersonaFor(project);
  if (!persona || !talkPhotoPersona(persona) || !settings.codexBin) return chosen();
  let pose: string | undefined;
  for (let waited = 0; waited <= 360_000; waited += 5000) {
    const thumb = await loadStickThumb(project);
    pose = thumb?.state === 'writing' ? thumb.plan?.pose : thumb?.text?.pose ?? thumb?.plan?.pose;
    if (pose || (thumb && thumb.state !== 'writing') || (!thumb && waited >= 20_000)) break;
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  if (!pose || !persona.poses.some((p) => p.id === pose)) return chosen();
  try {
    if (!(await fs.stat(talkPhotoPath(persona, pose)).catch(() => null))) say(`Making ${persona.name}'s face photo for the "${pose}" thumbnail…`);
    const route = imageRoute(settings, 'hybrid-pictures');
    return await ensureTalkPhoto({ persona, poseId: pose, workDir: project.workDir,
      config: { codexBin: settings.codexBin, codexModel: settings.codexModel, codexImageModel: route.codexModel, codexImageEffort: route.codexEffort } as ImageProviderConfig,
      onMade: () => { void recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'face photo' }).catch(() => undefined); } });
  } catch (error) {
    console.error(`[talking head] ${project.id}: no face photo for pose ${pose}, using ${look}:`, error instanceof Error ? error.message : error);
    return chosen();
  }
}
/** Any other clinic with a photo set (clinic-thumbs.ts). Two doctors: the one in this reel; not known (an upload): the normal cover. */
async function clinicThumbPersona(project: Project): Promise<ThumbPersona | null> {
  const id = projectWorkspaceId(project); if (id === PERSONAL_WORKSPACE.id || OWN_THUMB_WORKSPACES[id]) return null;
  const doctors = await clinicDoctors(id); const doctor = doctors.length ? await readDoctor(project.workDir, doctors) : undefined;
  if (doctors.length && !doctor) return null;
  return loadClinicPersona({ workspaceId: id, niche: (await workspaceFor(id)).niche, clinic: await loadClinic(id), doctor, english: await englishAccount(project) });
}
async function thumbPersonaFor(project: Project): Promise<ThumbPersona | null> {
  if (projectWorkspaceId(project) === PERSONAL_WORKSPACE.id && await isHybridReel(project)) return JITHU;
  if (await isJithuReel(project)) return JITHU;
  return OWN_THUMB_WORKSPACES[projectWorkspaceId(project)] ?? clinicThumbPersona(project);
}
/** Whose PDF guide a reel makes on its own: Jithu's and Ananthu's reels (Pooja has pose thumbnails only; her PDFs stay as they were). */
async function guidePersonaFor(project: Project) { const persona = await thumbPersonaFor(project); return persona === POOJA || persona === ATHIRA || isClinicPersona(persona) ? null : persona; }
/** Set a headline on its pose photo and save it as the reel's thumbnail (a new file each time, the old one removed). */
async function setStickThumb(project: Project, thumb: StickThumb, text: StickThumbText) {
  const persona = (await thumbPersonaFor(project)) ?? JITHU;
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
  const chromeBin = await detectChromeBin(); if (!chromeBin) throw new Error('Chrome was not found (it sets the thumbnail headline).');
  await fs.mkdir(exportsDir(project), { recursive: true });
  const name = `stick-thumbnail-${Date.now().toString(36)}.jpg`; const output = path.join(exportsDir(project), name);
  await composeStickThumbnail({ chromeBin, ffmpegBin: settings.ffmpegBin, text, output, workDir: project.workDir, persona, ...(text.pose.startsWith(CAMERA_POSE) ? { poseDir: cameraPoseDir(project) } : {}) });
  if (thumb.file && thumb.file !== name) await fs.rm(path.join(exportsDir(project), thumb.file), { force: true }).catch(() => undefined);
  await run(settings.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', output, '-vf', 'scale=360:-2', path.join(exportsDir(project), 'stick-cover.jpg')], undefined, 30_000).catch(() => undefined);
  Object.assign(thumb, { text, file: name, url: downloadUrlFor(project, output), state: 'ready', error: undefined });
  // A PDF already on the catalogue shows the reel's new cover.
  if (await publishedGuide(project.workDir)) { const log = (line: string) => console.log(`[guide ${project.id}] ${line}`); void publishGuideFor(project, log, undefined, output).catch((error) => log(`cover not updated on the catalogue: ${error}`)); }
}
/** The photo and look of the account's latest 6 other thumbnails, newest first (no repeats in the grid). */
async function recentThumbs(project: Project, count = 6) {
  await hydrateProjects();
  const workspace = projectWorkspaceId(project);
  const used = await Promise.all([...projects.values()].filter((other) => other.id !== project.id && projectWorkspaceId(other) === workspace).map(async (other) => {
    const file = stickThumbFile(other); const stat = await fs.stat(file).catch(() => null); if (!stat) return null;
    const saved = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as StickThumb, () => null);
    return saved?.url && saved.text?.pose ? { pose: saved.text.pose, look: saved.text.look, at: stat.mtimeMs } : null;
  }));
  return used.filter((item): item is { pose: string; look: ThumbLook | undefined; at: number } => Boolean(item)).sort((a, b) => b.at - a.at).slice(0, count);
}
/** The story icons: Codex image gen only (owner, 2026-12-10), both on one sheet; the earlier icon files are removed. */
async function makeStickThumbIcons(project: Project, icons: ThumbIcon[], settings: Settings) {
  if (!settings.codexBin) throw new Error('Codex CLI was not found.');
  const route = imageRoute(settings, 'hybrid-pictures');
  const outDir = path.join(project.workDir, 'thumb-icons');
  const old = await fs.readdir(outDir).catch(() => [] as string[]);
  const made = await makeThumbIcons({ icons, ffmpegBin: settings.ffmpegBin!, outDir, draw: async (prompt, outPng) => {
    await generateWithAgentCli('codex-cli', prompt, { codexBin: settings.codexBin, codexModel: settings.codexModel, codexImageModel: route.codexModel, codexImageEffort: route.codexEffort } as ImageProviderConfig, project.workDir, outPng);
    await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'thumbnail icons' }).catch(() => undefined);
  } });
  await Promise.all(old.map((name) => fs.rm(path.join(outDir, name), { force: true }).catch(() => undefined)));
  return made;
}
/** The two AI passes, then the best headline set on the picked pose. Keeps the current image until a new one is made. */
async function writeStickThumb(project: Project, notes?: string) {
  const previous = await loadStickThumb(project);
  if (previous?.state === 'writing') return previous;
  const job: StickThumb = { ...(previous ?? {}), state: 'writing', error: undefined, notes };
  if (notes) console.log(`[stick-thumb] ${project.id}: request: ${notes}`);
  stickThumbs.set(project.id, job);
  const done = (async () => {
    try {
      const settings = await resolvedSettings();
      const persona = (await thumbPersonaFor(project)) ?? JITHU;
      const draft = await loadStickDraft(project);
      // Hybrid / camera reels: the spoken words; stick reels: the stick script (speaker rows for the duo).
      const script = (persona === JITHU && !await isHybridReel(project)) || !project.transcript?.words?.length ? stickScriptText(draft) : project.transcript.words.map((word) => word.text).join(' ');
      const recent = await recentThumbs(project);
      const camera = await cameraCoverReel(project);
      const plan = await planStickThumbnail({ script, duo: draft.style === 'vackachan-jithu', notes, persona, ...(camera ? { poses: [cameraPoseChoice(persona)] } : {}), title: project.name, recent: recent.map((item) => item.pose), writer: localSettings.steps?.['stick-thumb']?.main?.provider ? stepText(settings, 'stick-thumb') : { ...stepText(settings, 'script'), step: 'stick-thumb' }, reviewer: stepText(settings, 'stick-thumb'), config: settings,
        workDir: project.workDir, log: (line) => console.warn(`[stick-thumb] ${project.id}: ${line}`) });
      job.plan = plan;
      // The headline look rotates too: Ananthu block/tilt/yellow, Jithu blue/tilt/yellow.
      const look = nextThumbLook(recent.map((item) => item.look), personaLooks(persona));
      // The 2 story icons beside the head (Jithu, Ananthu): one Codex image gen sheet, cut in two. Without them the
      // thumbnail is still made, and the app says why the icons are missing.
      const icons = persona.icons && plan.icons ? await makeStickThumbIcons(project, plan.icons, settings).then((files) => { job.iconError = undefined; return files; }, (error) => {
        job.iconError = `The icons could not be drawn: ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`; console.warn(`[stick-thumb] ${project.id}: ${job.iconError}`); return undefined;
      }) : undefined;
      // Camera reels: the photo from her video, made once and kept for a new headline (another frame: /thumbnail/frame).
      let pose = plan.pose;
      if (camera) {
        const kept = previous?.text?.pose?.startsWith(CAMERA_POSE) && await fs.stat(path.join(cameraPoseDir(project), `pose-${previous.text.pose}.png`)).then(() => true, () => false);
        if (kept) pose = previous!.text!.pose;
        else { job.frame = job.frame ?? (await loadAutoJob(project).catch(() => null))?.package?.frame ?? 0; job.step = 'photo'; pose = await makeCameraPose(project, job.frame, persona, settings); }
      }
      await setStickThumb(project, job, { pose, lines: plan.options[0].lines, highlight: plan.options[0].highlight, ...(plan.options[0].badge ? { badge: plan.options[0].badge } : {}), ...(look ? { look } : {}), ...(icons ? { icons } : {}) });
    } catch (error) {
      Object.assign(job, { state: job.url ? 'ready' : 'failed', error: `The thumbnail could not be made: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      job.step = undefined;
      await saveStickThumb(project, job);
      if (stickThumbs.get(project.id) === job) stickThumbs.delete(project.id);
    }
  })();
  void runWithUsage({ ...await projectUsageContext(project), task: 'package' }, () => done).catch(() => undefined);
  return job;
}
/** Camera reels: the photo made again from another of the reel's cover frames, the headline kept (a minute or two). */
async function rephotoStickThumb(project: Project, frame: number) {
  const previous = await loadStickThumb(project);
  if (!previous?.text) return writeStickThumb(project);
  if (previous.state === 'writing') return previous;
  const job: StickThumb = { ...previous, state: 'writing', error: undefined, step: 'photo', frame };
  stickThumbs.set(project.id, job);
  const done = (async () => {
    try {
      const settings = await resolvedSettings();
      const pose = await makeCameraPose(project, frame, (await thumbPersonaFor(project)) ?? POOJA, settings);
      await setStickThumb(project, job, { ...previous.text!, pose });
    } catch (error) {
      Object.assign(job, { state: job.url ? 'ready' : 'failed', frame: previous.frame, error: `The photo could not be made: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      job.step = undefined;
      await saveStickThumb(project, job);
      if (stickThumbs.get(project.id) === job) stickThumbs.delete(project.id);
    }
  })();
  void runWithUsage({ ...await projectUsageContext(project), task: 'package' }, () => done).catch(() => undefined);
  return job;
}
/**
 * "From my photo" (owner, 2026-12-12): the thumbnail's photo made from a photo she picked: in her cover style (Codex
 * image gen, her request followed) or exactly as it is. The headline stays. A minute or two; the app checks back.
 */
async function photoStickThumb(project: Project, source: string, restyle: boolean, note?: string) {
  const previous = await loadStickThumb(project);
  if (previous?.state === 'writing') return previous;
  const job: StickThumb = { ...previous!, state: 'writing', error: undefined, step: 'photo', notes: note };
  stickThumbs.set(project.id, job);
  const done = (async () => {
    try {
      const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
      const persona = (await thumbPersonaFor(project)) ?? JITHU;
      const dir = cameraPoseDir(project); await fs.mkdir(dir, { recursive: true });
      const old = await fs.readdir(dir).catch(() => [] as string[]);
      const pose = `${CAMERA_POSE}${Date.now().toString(36)}`; const out = path.join(dir, `pose-${pose}.png`);
      if (restyle) {
        if (!settings.codexBin) throw new Error('Codex CLI was not found.');
        const reference = (await Promise.all(persona.poses.map(async (p) => { const file = path.join(personaPoseDir(persona), `pose-${p.id}.png`); return (await fs.stat(file).catch(() => null)) ? file : ''; }))).find(Boolean);
        const route = imageRoute(settings, 'hybrid-pictures');
        await generateWithAgentCli('codex-cli', ownPhotoPosePrompt(persona, note, Boolean(reference)), { codexBin: settings.codexBin, codexModel: settings.codexModel, codexImageModel: route.codexModel, codexImageEffort: route.codexEffort } as ImageProviderConfig,
          project.workDir, out, reference ? [source, reference] : [source]);
        await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'thumbnail photo' }).catch(() => undefined);
      } else await run(settings.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', source, '-frames:v', '1', out], undefined, 60_000);
      await setStickThumb(project, job, { ...previous!.text!, pose });
      await Promise.all(old.map((name) => fs.rm(path.join(dir, name), { force: true }).catch(() => undefined)));
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      Object.assign(job, { state: job.url ? 'ready' : 'failed', error: `The photo could not be used: ${/found no head/.test(text) ? 'no face was found in it. Pick a photo with you in it, or "In my cover style".' : text}` });
    } finally {
      job.step = undefined;
      await saveStickThumb(project, job);
      if (stickThumbs.get(project.id) === job) stickThumbs.delete(project.id);
    }
  })();
  void runWithUsage({ ...await projectUsageContext(project), task: 'package' }, () => done).catch(() => undefined);
  return job;
}
app.post('/api/projects/:id/stick/thumbnail/photo', thumbRoute(async (req, res, project) => {
  if (!await jithuOnly(project, res)) return;
  const thumb = await loadStickThumb(project);
  if (!thumb?.text) return void res.status(409).json({ error: 'Make the thumbnail first; then its photo can be changed.' });
  if (thumb.state === 'writing') return void res.status(409).json({ error: 'The thumbnail is still being made.' });
  const uploads = await uploadsDir(); const meta = await readUpload(uploads, String(req.body?.uploadId ?? ''));
  if (meta.kind !== 'image') return void res.status(400).json({ error: `${meta.name} is not a photo.` });
  const dir = path.join(project.workDir, 'thumb-upload'); await fs.rm(dir, { recursive: true, force: true }); await fs.mkdir(dir, { recursive: true });
  const source = path.join(dir, `photo${path.extname(meta.name).toLowerCase() || '.jpg'}`);
  await fs.copyFile(await completedUploadPath(uploads, meta.id, meta.kind), source);
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 600) : '';
  res.status(202).json({ thumbnail: await photoStickThumb(project, source, req.body?.restyle !== false, note || undefined) });
}));
const jithuOnly = async (project: Project, res: express.Response) => { if (await thumbPersonaFor(project)) return true; res.status(400).json({ error: 'Thumbnails are made for Jithu reels and your own AI reels.' }); return false; };
app.get('/api/projects/:id/stick/thumbnail', thumbRoute(async (_req, res, project) => {
  const thumbnail = await thumbPersonaFor(project) ? (await loadStickThumb(project)) ?? { state: 'none' as const } : null;
  // Camera reels: the reel's cover frames, to make the photo from another one.
  const frames = thumbnail && await cameraCoverReel(project) ? (await loadAutoJob(project).catch(() => null))?.package?.frames : undefined;
  res.json({ thumbnail: thumbnail && frames?.length ? { ...thumbnail, frames } : thumbnail });
}));
app.post('/api/projects/:id/stick/thumbnail/frame', thumbRoute(async (req, res, project) => {
  if (!await cameraCoverReel(project)) return void res.status(400).json({ error: 'Only camera reels make the photo from a frame of the video.' });
  const frame = Number(req.body?.frame);
  if (!Number.isInteger(frame) || frame < 0 || frame >= FRAME_COUNT) return void res.status(400).json({ error: 'Pick one of the frames.' });
  res.status(202).json({ thumbnail: await rephotoStickThumb(project, frame) });
}));
app.post('/api/projects/:id/stick/thumbnail', thumbRoute(async (req, res, project) => {
  if (!await jithuOnly(project, res)) return;
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 2000) : '';
  res.status(202).json({ thumbnail: await writeStickThumb(project, notes || undefined) });
}));
/** Another headline (one of the options, or edited) on the same pose: a few seconds, answered when done. */
app.post('/api/projects/:id/stick/thumbnail/draw', thumbRoute(async (req, res, project) => {
  if (!await jithuOnly(project, res)) return;
  const thumb = await loadStickThumb(project);
  if (!thumb?.plan || thumb.state === 'writing') return void res.status(409).json({ error: 'The thumbnail is still being written.' });
  const headline = cleanHeadline(req.body?.lines, req.body?.highlight, req.body?.badge);
  if (!headline) return void res.status(400).json({ error: 'Write the headline (1 to 3 short lines).' });
  // The label above it (series "ERPNEXT · PART 2"): sent, else the picked option's, else the current one.
  const badge = typeof req.body?.badge === 'string' ? headline.badge : thumb.plan.options.find((o) => o.lines.join('|') === headline.lines.join('|'))?.badge ?? thumb.text?.badge;
  // Another photo (body.pose), when that photo exists; else the current one.
  const asked = typeof req.body?.pose === 'string' ? req.body.pose.trim() : '';
  const persona = await thumbPersonaFor(project);
  const pose = asked && persona && (await availablePoses(personaPoseDir(persona), persona)).some((p) => p.id === asked) ? asked : thumb.text?.pose ?? thumb.plan.pose;
  const look = THUMB_LOOKS.find((l) => l === req.body?.look) ?? thumb.text?.look;
  // The story icons stay with another headline (they are drawn only with a new thumbnail).
  await setStickThumb(project, thumb, { pose, ...(look ? { look } : {}), lines: headline.lines, highlight: headline.highlight, ...(badge ? { badge } : {}), ...(thumb.text?.icons ? { icons: thumb.text.icons } : {}) });
  await saveStickThumb(project, thumb);
  res.json({ thumbnail: thumb });
}));
app.post('/api/projects/:id/stick/caption', stickRoute(async (req, res, project) => {
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 2000) : '';
  res.status(202).json({ caption: await makeStickCaption(project, notes || undefined) });
}));
app.put('/api/projects/:id/stick/caption', stickRoute(async (req, res, project) => {
  const current = await loadStickCaption(project);
  if (!current || current.state === 'running') return void res.status(409).json({ error: 'There is no caption to edit yet.' });
  Object.assign(current, cleanStickCaption({ caption: req.body?.caption ?? current.caption, hashtags: req.body?.hashtags ?? current.hashtags }));
  await atomicWriteJson(stickCaptionFile(project), current); res.json({ caption: current });
}));
app.get('/api/projects/:id/stick', stickRoute(async (_req, res, project) => {
  const saved = await fs.readFile(path.join(project.workDir, 'stick-render.json'), 'utf8')
    .then(text => JSON.parse(text) as StickRender).catch(() => null);
  const render = stickJobs.get(project.id) ?? (saved?.state === 'running' ? { state: 'failed' as const, progress: 0, error: 'Interrupted by a server restart.', last: saved.last } : saved);
  res.json({
    draft: await loadStickDraft(project),
    // The AI director's plan file exists once planning has finished at least once.
    planned: await fs.access(path.join(project.workDir, 'stick-reel-plan.json')).then(() => true, () => false),
    /** The server is between steps of plan → pictures → render (it carries on with the app closed). */
    chain: stickPlanAborts.has(project.id),
    render,
    duration: project.media.duration,
    audioUrl: `/api/projects/${project.id}/stick/audio`,
    customMusic: await fs.access(stickMusicPath(project)).then(() => true, () => false),
    facePacks: await (async () => { const account = await projectStudioAccount(project); const packs = await listStickFacePacks(); return account ? packs.filter((pack) => pack === accountFacePack(account.id)) : packs; })(),
    themes: STICK_THEMES,
    plan: stickPlans.get(project.id) ?? null,
    pictures: (() => { const job = stickPictureJobs.get(project.id); return job ? { state: job.state, stage: job.stage, error: job.error } : null; })(),
    assetBase: `/api/projects/${project.id}/stick/asset`,
    caption: await loadStickCaption(project),
    thumbnail: await thumbPersonaFor(project) ? (await loadStickThumb(project)) ?? { state: 'none' as const } : null,
    postedAt: project.postedAt ?? null,
  });
}));
app.get('/api/projects/:id/stick/audio', stickRoute(async (_req, res, project) => {
  await requireSource(project);
  res.setHeader('Accept-Ranges', 'bytes');
  res.sendFile(project.sourcePath);
}));
app.put('/api/projects/:id/stick', stickRoute(async (req, res, project) => {
  res.json({ draft: await saveAccountDraft(project, req.body) });
}));
app.put('/api/projects/:id/stick/music', stickRoute(async (req, res, project) => {
  const settings = await resolvedSettings();
  if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
  const source = await completedUploadPath(await uploadsDir(), String(req.body?.uploadId ?? ''), 'audio');
  const temporary = path.join(project.workDir, `music-${randomUUID()}.m4a`);
  try {
    await run(settings.ffmpegBin, ['-v', 'error', '-i', source, '-map', '0:a:0', '-t', '300', '-c:a', 'aac', '-b:a', '192k', temporary], undefined, 120_000);
    await fs.rename(temporary, stickMusicPath(project));
  } finally { await fs.rm(temporary, { force: true }); }
  res.json({ customMusic: true });
}));
app.delete('/api/projects/:id/stick/music', stickRoute(async (_req, res, project) => {
  await fs.rm(stickMusicPath(project), { force: true });
  res.json({ customMusic: false });
}));
app.post('/api/projects/:id/stick/transcribe', stickRoute(async (_req, res, project) => {
  const context = await projectUsageContext(project);
  const transcript = await runWithUsage(context, () => transcribeProject(project));
  const existing = await loadStickDraft(project);
  const next = makeStickDraft(transcript.words.filter(word => word.start < project.media.duration));
  next.themeId = existing.themeId;
  next.faces = existing.faces;
  next.music = existing.music;
  next.sfx = existing.sfx;
  next.useOpenverse = existing.useOpenverse;
  res.json({ draft: await saveStickDraft(project, next) });
}));
// Only serves a picture, so no one-recording rule here: camera reels made of several clips draw stick scenes too (2026-12-03).
app.get('/api/projects/:id/stick/asset/:file', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!isAdmin(res) && !(await workspaceFor(projectWorkspaceId(project))).stickReels) return void res.status(403).json({ error: 'Stick-figure reels are not switched on for this account.' });
  const name = routeParam(req.params.file); if (!/^[\w.-]{1,80}$/.test(name)) return void res.status(404).end();
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(path.join(stickAssetsDir(project), name));
}));
/** Make the set + photo sheet for a cinematic stick reel (ChatGPT first), then save them on the draft. Background job. */
app.post('/api/projects/:id/stick/pictures', stickRoute(async (_req, res, project) => {
  const job = await startStickPictures(project);
  res.status(202).json({ pictures: { state: job.state, stage: job.stage } });
}));
/** Starts (or joins) the set + photo sheet job; `job.done` settles when it ends (never rejects). */
async function startStickPictures(project: Project, options: { setOnly?: boolean } = {}): Promise<StickPictureJob> {
  const running = stickPictureJobs.get(project.id); if (running?.state === 'running') return running;
  const settings = await resolvedSettings(); const studio = await loadStudioSettings(await projectStudioAccount(project));
  if (!settings.ffmpegBin || !settings.ffprobeBin) throw new Error('FFmpeg was not found.');
  // API accounts never use the owner's ChatGPT/Codex subscriptions: their pictures come from the Gemini API.
  const apiAccount = effectiveProfile(await workspaceFor(projectWorkspaceId(project))) === 'api';
  const engine = apiAccount ? 'gemini' : stickPicturesEngine(studio.picturesEngine === 'none' ? 'chatgpt' : studio.picturesEngine);
  const job: StickPictureJob = { state: 'running', stage: 'Starting the pictures…', abort: new AbortController() };
  stickPictureJobs.set(project.id, job);
  job.done = (async () => {
    const draft = await loadStickDraft(project);
    const result = await makeStickPictures({
      engine, assetsDir: stickAssetsDir(project), workDir: project.workDir, setPrompt: draft.setPrompt ?? '', photoPrompts: options.setOnly ? [] : draft.photoPrompts ?? [], photoKinds: options.setOnly ? [] : draft.photoKinds ?? [],
      config: { claudeBin: settings.claudeBin, codexBin: settings.codexBin, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiImageModel, picturesEngine: imageRoute(settings, 'stick-pictures').engine, codexImageModel: imageRoute(settings, 'stick-pictures').codexModel, codexImageEffort: imageRoute(settings, 'stick-pictures').codexEffort } as never,
      browser: imageRoute(settings, 'stick-pictures').engine, ffmpeg: settings.ffmpegBin!, ffprobe: settings.ffprobeBin!, signal: job.abort.signal, progress: (stage) => { job.stage = stage; },
    });
    if (job.abort.signal.aborted) return;
    const latest = await loadStickDraft(project);
    let photos = result.photos.length ? result.photos : latest.photos;
    // The creator's own pictures ("Tell the director") take photo slots 0, 1… (the planner placed them on their lines).
    const director = await loadDirectorNotes(project.workDir);
    if (directorImages(director).length && photos?.length) {
      photos = [...photos];
      for (const [i, picture] of directorImages(director).slice(0, photos.length).entries()) {
        const name = `creator-${picture.id}.jpg`;
        await fs.copyFile(picture.file, path.join(stickAssetsDir(project), name)).then(() => { photos![i] = name; }, (error) => console.error(`[director] ${project.id}: ${picture.id}:`, error));
      }
    }
    await saveStickDraft(project, { ...latest, ...(result.set ? { set: result.set } : {}), photos });
    Object.assign(job, { state: 'ready', stage: `Pictures ready (${result.engineUsed || 'partial'})`, error: result.notes.length ? result.notes.join(' | ') : undefined });
  })().catch((error) => {
    if (job.abort.signal.aborted) return;
    Object.assign(job, { state: 'failed', stage: 'Failed', error: error instanceof Error ? error.message : String(error) });
    console.error(`[stick pictures] ${project.id}:`, job.error);
  });
  return job;
}

/** Planning can take minutes (longer than Cloudflare's ~100 s request limit), so it runs in the background; GET .../stick reports it. */
const stickPlans = new Map<string, { state: 'running' | 'failed'; error?: string }>();
app.post('/api/projects/:id/stick/plan', stickRoute(async (req, res, project) => {
  if (stickPlans.get(project.id)?.state === 'running') return void res.status(202).json({ plan: stickPlans.get(project.id) });
  const plan = { state: 'running' as 'running' | 'failed', error: undefined as string | undefined }; stickPlans.set(project.id, plan);
  const abort = new AbortController(); stickPlanAborts.set(project.id, abort);
  res.status(202).json({ plan });
  const auto = req.body?.auto === true;
  if (req.body?.director) await saveDirectorFromBody(project, req.body.director).catch((error) => console.error(`[director] ${project.id}:`, error));
  void planStickInBackground(req, project, abort.signal).then(async () => {
    if (abort.signal.aborted) return;
    stickPlans.delete(project.id);
    if (auto) await continueStickChain(project, abort.signal);
  }, (error) => { if (abort.signal.aborted) return; plan.state = 'failed'; plan.error = error instanceof Error ? error.message : String(error); })
    .catch((error) => console.error(`[stick chain] ${project.id}:`, error instanceof Error ? error.message : error))
    .finally(() => { if (stickPlanAborts.get(project.id) === abort) stickPlanAborts.delete(project.id); });
}));
/** Carry on without re-planning: pictures if needed, then the video. Runs on the server, so the phone can be closed. */
app.post('/api/projects/:id/stick/continue', stickRoute(async (_req, res, project) => {
  if (stickPlanAborts.has(project.id)) return void res.status(202).json({ continuing: true });
  const abort = new AbortController(); stickPlanAborts.set(project.id, abort);
  res.status(202).json({ continuing: true });
  void continueStickChain(project, abort.signal)
    .catch((error) => console.error(`[stick chain] ${project.id}:`, error instanceof Error ? error.message : error))
    .finally(() => { if (stickPlanAborts.get(project.id) === abort) stickPlanAborts.delete(project.id); });
}));
/** After the plan: the set + photos (cinematic, once), then the render. Stop aborts `signal`. */
async function continueStickChain(project: Project, signal: AbortSignal) {
  const studio = await loadStudioSettings(await projectStudioAccount(project));
  let draft = await loadStickDraft(project);
  if (['cinematic', 'vackachan-jithu'].includes(draft.style ?? 'classic') && !draft.set && studio.picturesEngine !== 'none') {
    await (await startStickPictures(project)).done; // a failed picture job still renders, on a plain set
    if (signal.aborted) return;
    draft = await loadStickDraft(project);
  }
  // One render at a time on this laptop: wait for another reel to finish.
  while ([...stickJobs.values()].some((job) => job.state === 'running')) {
    if (signal.aborted) return;
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
  if (signal.aborted) return;
  await startStickRender(project, studio.badge ? { ...draft, badge: studio.badge } : draft);
}
app.post('/api/projects/:id/stick/cancel', stickRoute(async (_req, res, project) => {
  stopStickWork(project.id);
  res.json({ stopped: true });
}));
/** The stick planner's brief: the topic line plus the creator's notes for the director (and their pictures as photos 0…). */
async function stickBrief(project: Project, raw: unknown) {
  const brief = typeof raw === 'string' ? raw.trim().slice(0, 1200) : '';
  const notes = directorNotesPrompt(await loadDirectorNotes(project.workDir), 'The creator\'s OWN pictures: photoPrompts[0], [1]… ARE these pictures in order (P1 = index 0, P2 = index 1…). For each, write the prompt "creator picture P1" (P2…) with kind screenshot, and show it on the line its WHERE names; the other photoPrompts are yours as usual.');
  return [brief, notes].filter(Boolean).join('\n\n') || undefined;
}
async function planStickInBackground(req: express.Request, project: Project, signal: AbortSignal) {
  const context = await projectUsageContext(project);
  const settings = await resolvedSettings();
  const studio = await loadStudioSettings(await projectStudioAccount(project));
  const existing = await loadStickDraft(project);
  if (existing.style === 'vackachan-jithu' && existing.scenes.some((scene) => scene.speaker)) {
    // Duo: the dialogue is fixed; the director adds the set, chapters and B-roll pictures around it.
    const duoBrief = await stickBrief(project, req.body?.brief);
    const planned = await runWithUsage(context, () => planDuoReelWithAi({ textConfig: settings, choice: stepText(settings, 'stick-plan'), workDir: project.workDir, existing,
      duration: project.media.duration, brief: duoBrief, niche: studio.niche, signal }));
    if (!signal.aborted) await saveStickDraft(project, planned);
    return;
  }
  let words = existing.words;
  if (!words.length) {
    const transcript = await runWithUsage(context, () => transcribeProject(project));
    words = transcript.words.filter(word => word.start < project.media.duration);
  }
  const brief = await stickBrief(project, req.body?.brief);
  const themeId = typeof req.body?.themeId === 'string' ? req.body.themeId.trim() : undefined;
  const planned = await runWithUsage(context, () => planStickReelWithAi({
    textConfig: settings,
    choice: stepText(settings, 'stick-plan'),
    workDir: project.workDir,
    words,
    duration: project.media.duration,
    existing,
    brief,
    themeId,
    niche: studio.niche,
    signal,
  }));
  if (signal.aborted) return;
  await saveStickDraft(project, planned);
}
app.post('/api/projects/:id/stick/render', stickRoute(async (req, res, project) => {
  if (stickJobs.get(project.id)?.state === 'running') return void res.status(409).json({ error: 'This stick-figure reel is already rendering.' });
  // Other reels wait for a free computer (one render per computer; owner console → Computers).
  const { job } = await startStickRender(project, req.body?.scenes ? req.body : undefined, { renderOn: typeof req.body?.renderOn === 'string' ? req.body.renderOn : undefined });
  res.status(202).json({ render: job });
}));
async function startStickRender(project: Project, input?: unknown, options: { here?: boolean; renderOn?: string } = {}): Promise<{ job: StickRender; done: Promise<void> }> {
  const before = stickJobs.get(project.id) ?? await fs.readFile(path.join(project.workDir, 'stick-render.json'), 'utf8').then((text) => JSON.parse(text) as StickRender).catch(() => null);
  const last = before?.state === 'ready' && before.url ? { url: before.url, ...(before.creditsUrl ? { creditsUrl: before.creditsUrl } : {}) } : before?.last;
  const job: StickRender = { state: 'running', progress: 0, stage: 'Preparing render…', ...(last ? { last } : {}) };
  stickJobs.set(project.id, job);
  const abort = new AbortController(); stickRenderAborts.set(project.id, abort);
  try {
    await requireSource(project);
    const account = await projectStudioAccount(project);
    let draft = input ? await saveAccountDraft(project, input) : await loadStickDraft(project);
    if (account) {
      const pack = accountFacePack(account.id);
      if (!(await listStickFacePacks()).includes(pack)) throw new Error('This account has no stick-reel faces yet. Make them in Console → customer → Brand setup → Stick-reel faces.');
      if (draft.faces !== pack) draft = await saveStickDraft(project, { ...draft, faces: pack });
    }
    const settings = await resolvedSettings();
    if (!settings.ffmpegBin) throw new Error('FFmpeg was not found.');
    const ffmpegBin = settings.ffmpegBin;
    // The thumbnail only needs the script: make it while the video renders (first render of a Jithu reel).
    if (!(await loadStickThumb(project)) && await isJithuReel(project, draft)) void writeStickThumb(project).catch(() => undefined);
    const renderId = randomUUID();
    const temporary = path.join(project.workDir, `stick-${renderId}-visual.mp4`);
    const output = path.join(exportsDir(project), `stick-reel-${renderId}.mp4`);
    const creditsPath = path.join(exportsDir(project), `stick-reel-${renderId}-credits.txt`);
    await fs.mkdir(exportsDir(project), { recursive: true });
    // A stick reel waits in the reel lane of the shared CPU queue, in the order it was asked for (server/governor.ts).
    const done = workLane('reel', async () => {
      let release = () => undefined as void;
      try {
        // One render per computer: this laptop or a render computer (owner console → Computers).
        if (!IS_NODE && !options.here) {
          const want = options.renderOn && options.renderOn !== 'default' ? options.renderOn : await accountRenderOn(project);
          if (options.renderOn) stickRenderOn.set(project.id, options.renderOn);
          const lease = await renderPool.acquire(want, { label: `${project.name} · stick reel`, stopped: () => abort.signal.aborted, onPosition: (ahead) => { if (ahead) job.stage = `Waiting for a free computer (${ahead} in line)…`; } });
          release = lease.release;
          if (lease.slot !== 'hub') {
            const name = await nodeName(lease.slot); job.stage = `On ${name}…`;
            const { result } = await runOnNode(lease.slot, { kind: 'stick-render', projectId: project.id, payload: { workspace: await workspaceFor(projectWorkspaceId(project)) }, include: await nodeFilesFor(project), writable: [projectVirtual(project)] },
              { signal: abort.signal, onUpdate: (detail, progress) => { if (detail) job.stage = `${name}: ${detail}`; if (typeof progress === 'number') job.progress = progress; } });
            const finished = result as StickRender;
            if (finished?.state !== 'ready') throw new Error(finished?.error || `The render on ${name} failed.`);
            if (abort.signal.aborted) throw new Error('Stopped.');
            await atomicWriteJson(path.join(project.workDir, 'stick-render.json'), finished); Object.assign(job, finished); return;
          }
        }
        const result = await renderStickReel({
          project, draft: { ...draft, useOpenverse: draft.useOpenverse && (await resolvedSettings()).onlineSounds }, visual: temporary, output, creditsPath, chromeBin: await detectChromeBin(), signal: abort.signal, assetBase: stickAssetBase(project.id), bed: await musicForStick(project, draft), ffmpegBin,
          ffmpeg: args => run(ffmpegBin, args, undefined, 600_000),
          progress: (value, stage) => { job.progress = value; if (stage) job.stage = stage; },
        });
        const finished: StickRender = {
          state: 'ready', progress: 1, stage: 'Ready',
          url: downloadUrlFor(project, output),
          ...(result.wroteCredits ? { creditsUrl: downloadUrlFor(project, creditsPath) } : {}),
        };
        if (abort.signal.aborted) throw new Error('Stopped.');
        await atomicWriteJson(path.join(project.workDir, 'stick-render.json'), finished);
        Object.assign(job, finished);
      } catch (error) {
        const failed: StickRender = { state: 'failed', progress: 0, error: abort.signal.aborted ? 'Stopped.' : error instanceof Error ? error.message : String(error), ...(last ? { last } : {}) };
        // A deleted reel's folder is gone: do not recreate it just to say it stopped.
        if (projects.has(project.id)) await atomicWriteJson(path.join(project.workDir, 'stick-render.json'), failed).catch(() => undefined);
        Object.assign(job, failed);
        await fs.rm(output, { force: true }).catch(() => undefined);
      } finally {
        release();
        await fs.rm(temporary, { force: true }).catch(() => undefined);
        if (stickRenderAborts.get(project.id) === abort) { stickRenderAborts.delete(project.id); stickRenderOn.delete(project.id); }
      }
    }, { rank: Date.now(), label: `${project.name} · stick reel` }).then(() => {
      // Post caption for Instagram, refreshed with every finished render (its sound credits change with the render).
      if (job.state !== 'ready' || !projects.has(project.id)) return;
      // Jithu reels get their thumbnail image (made while the video rendered, or now if that failed).
      void (async () => {
        if (!await isJithuReel(project)) return;
        const thumb = await loadStickThumb(project);
        if (!thumb || (thumb.state === 'failed' && !thumb.url)) await writeStickThumb(project);
      })().catch(() => undefined);
      // The PDF the reel promises ("comment PLAN for the plan"): made in our design and put on Jithu's page, once.
      void (async () => {
        if (!(await guidePersonaFor(project)) || await fs.stat(guidePdf(project.workDir)).catch(() => null) || guideRuns.has(project.id)) return;
        if (promisesFreebie(await reelAskText(project))) startGuide(project);
      })().catch(() => undefined);
      void (async () => {
        const current = await loadStickCaption(project);
        if (current?.state !== 'ready') return void await makeStickCaption(project);
        current.credits = await stickRenderCredits(project) || undefined; // keep the owner's edited text
        await atomicWriteJson(stickCaptionFile(project), current);
      })().catch(() => undefined);
    });
    return { job, done };
  } catch (error) {
    stickJobs.delete(project.id);
    throw error;
  }
}

/**
 * "Face + pictures" switches for a camera reel (owner, 2026-12-10): lots of pictures, no Pixar, and her REAL face full
 * screen coming back often between them ("it is the original video, no need to hide the face"): face = about how much
 * of the reel is her (none / less 30% / half 50% / more 65%); at most 1 stick scene, never the opening; picture cards
 * over her blurred recording (optional).
 */
const FACE_SHARE: Record<string, number> = { none: 0, less: 0.3, half: 0.5, more: 0.65 };
/** Pictures as cards over her blurred video vs full screen (owner, 2026-12-10: half and half by default, so she stays seen). */
const CARD_SHARE: Record<string, number> = { few: 0.25, half: 0.5, many: 0.75 };
/** The "Face + pictures" choices a camera reel was made with, read back from its switches (for "Start again"). */
function faceStyleOf(raw: unknown) {
  const sw = (raw && typeof raw === 'object' ? raw : {}) as { talking?: { on?: boolean; share?: number }; stick?: { on?: boolean; maxScenes?: number }; broll?: { faceBg?: boolean; cardShare?: number } };
  const nearest = (table: Record<string, number>, value: number) => Object.entries(table).sort((a, b) => Math.abs(a[1] - value) - Math.abs(b[1] - value))[0][0];
  return { face: sw.talking?.on === false ? 'none' : nearest(FACE_SHARE, sw.talking?.share ?? 0.5), sticks: sw.stick?.on ? sw.stick.maxScenes ?? 0 : 0,
    faceBg: sw.broll?.faceBg !== false, cards: nearest(CARD_SHARE, sw.broll?.cardShare ?? 0.5) };
}
function cameraFaceSwitches(raw: unknown) {
  const body = (raw && typeof raw === 'object' ? raw : {}) as { face?: unknown; sticks?: unknown; faceBg?: unknown; cards?: unknown };
  const share = FACE_SHARE[String(body.face ?? 'half')] ?? 0.5; const sticks = Math.max(0, Math.min(1, Math.round(Number(body.sticks ?? 0)) || 0));
  return hybridSwitchesFrom({ talking: { on: share > 0, real: true, share: share || 0.5, count: 1, minSec: 2, maxSec: 7, notBeforeSec: 0 },
    broll: { on: true, faceBg: body.faceBg !== false, cardShare: CARD_SHARE[String(body.cards ?? 'half')] ?? 0.5 }, stick: { on: sticks > 0, hook: false, maxScenes: sticks } });
}

app.post('/api/projects/:id/auto', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (['running', 'review'].includes(autoJobs.get(project.id)?.state ?? '')) return void res.status(409).json({ error: 'Auto reel is already running for this project' });
  const workspace = await workspaceFor(project.workspaceId); const context = await projectUsageContext(project);
  const limit = limitThisMonth(workspace);
  if (limit) {
    const used = await workspaceReelsThisMonth(workspace.id);
    if (used >= limit) return void res.status(409).json({ error: `You have made all ${limit} reels for this month. New reels open on the 1st.` });
  }
  const options: AutoOptions = {
    // API accounts make pictures with the Gemini API; ChatGPT in Chrome runs on this computer's subscription.
    targetDurationSec: targetDurationValue(req.body?.targetDurationSec), imageProvider: context.profile === 'in-house' ? 'chatgpt' : 'gemini', // in-house: Codex image gen first, ChatGPT in Chrome if it fails
    broll: req.body?.broll !== false, captions: req.body?.captions !== false, review: req.body?.review !== false,
    thumbnail: req.body?.thumbnail !== false, postCaption: req.body?.postCaption !== false,
    // "How much B-roll" (percent of the reel, 10-80); unset = the usual amount (about 30%).
    ...(Number(req.body?.brollShare) >= 10 && Number(req.body?.brollShare) <= 80 ? { brollShare: Math.round(Number(req.body.brollShare)) } : {}),
    // "Also make a PDF guide": the PDF the reel promises, made with the reel and shown in it (server/reel-guide.ts).
    // The owner's own accounts: made on its own when the talk promises one (unless switched off).
    guide: req.body?.guide === true ? true : req.body?.guide !== false && OWN_THUMB_WORKSPACES[projectWorkspaceId(project)] ? 'auto' : false,
    // Owner only: which computer renders it (owner console → Computers); customers' reels use the owner's default.
    renderOn: isAdmin(res) && typeof req.body?.renderOn === 'string' && req.body.renderOn !== 'default' ? req.body.renderOn.slice(0, 40) : undefined,
  };
  // Two doctors in the account: whose video this is (name strip and thumbnail follow).
  const inVideo = (await clinicDoctors(projectWorkspaceId(project))).find((doctor) => doctor.id === req.body?.doctor);
  if (inVideo) await saveDoctor(project.workDir, inVideo);
  // Hybrid AI reel (owner only for now): a narration, no camera. Modal and the director run on the hub; ChatGPT, the stick
  // drawing and the render steps run on the computer the owner picked (else the hub).
  // "Start again" on a stopped or failed reel sends the options it had (owner, 2026-12-17: a "Face + pictures" camera reel
  // started again from a doctor's login lost its hybrid switches and came out a talking video with no pictures, and from
  // the owner's it would have been made as a voice-over reel): a camera reel's face + pictures choices are read back.
  const restartFace = req.body?.cameraFace === true && req.body?.hybrid && typeof req.body.hybrid === 'object' && !req.body?.faceStyle ? faceStyleOf(req.body.hybrid) : null;
  if (restartFace && context.profile === 'in-house' && req.body?.narrated !== true) {
    const hybrid = cameraFaceSwitches(restartFace);
    // Her clips and photos from the first start stay in it (as her own media for the director), as in "face-style".
    const pictures = (await loadDirectorNotes(project.workDir))?.pictures ?? [];
    const own: OwnMedia[] = pictures.map((p) => ({ id: p.id, kind: p.kind === 'video' ? 'video' : 'image', file: p.file, name: p.name, note: p.note ?? '', ...(p.seconds ? { seconds: p.seconds } : {}) }));
    if (own.length) hybrid.own = own;
    Object.assign(options, { hybrid, cameraFace: true, broll: false, imageProvider: 'chatgpt' });
  }
  else if (req.body?.hybrid && isAdmin(res)) Object.assign(options, { hybrid: hybridSwitchesFrom(req.body.hybrid), broll: false, review: false, imageProvider: 'chatgpt', renderOn: options.renderOn ?? 'hub' });
  // "Face + pictures" (owner, 2026-12-10): her talk cleaned and checked as usual, then edited like a face + voice reel
  // with her real face a few times (Codex pictures, so in-house accounts; no Pixar).
  else if (req.body?.faceStyle && typeof req.body.faceStyle === 'object' && context.profile === 'in-house' && req.body?.narrated !== true) {
    const hybrid = cameraFaceSwitches(req.body.faceStyle);
    const own = await ownMediaFor(project, req.body?.media); if (own.length) hybrid.own = own;
    Object.assign(options, { hybrid, cameraFace: true, broll: false, imageProvider: 'chatgpt' });
  }
  // Cartoon cut-aways: the account must allow them (owner console → Reel types) and the doctor turns them on for this
  // reel, with her own Pixar share (owner, 2026-12-03: optional, off by default). Pixar clips need Codex/ChatGPT and
  // Google Flow in the owner's Chrome, so in-house accounts only.
  else if (workspace.cutaways && context.profile === 'in-house' && req.body?.cutaways && typeof req.body.cutaways === 'object') {
    const asked = cutawaySwitchesFrom(req.body.cutaways); const allow = workspace.cutaways;
    if (asked) options.cutaways = cutawaySwitchesFrom({ pixar: { on: asked.pixar.on && allow.pixar.on, share: asked.pixar.share }, stick: { on: asked.stick.on && allow.stick.on, maxScenes: Math.min(asked.stick.maxScenes, allow.stick.maxScenes) } });
  }
  // Camera reels: her own clips and photos from the new-reel screen (owner, 2026-12-04). Videos: Gemini watches them and puts
  // the right parts on the right words (server/own-videos.ts); photos go where the note says, else where they fit best.
  if (req.body?.narrated === true && !options.hybrid) {
    if (!Array.isArray(req.body?.media) || !req.body.media.length) return void res.status(400).json({ error: 'Add at least one clip or photo for your voice-over.' });
    options.montage = true;
  }
  if (!options.hybrid && Array.isArray(req.body?.media) && req.body.media.length) { // ("face + pictures" took them above)
    const dir = await uploadsDir(); const settings = await resolvedSettings();
    const sources = await Promise.all((req.body.media as Array<Record<string, unknown>>).slice(0, 12).map(async (entry) => {
      const meta = await readUpload(dir, String(entry?.uploadId ?? ''));
      if (meta.kind !== 'image' && meta.kind !== 'video') throw new Error(`${meta.name} is not a video or a photo.`);
      return { source: await completedUploadPath(dir, meta.id, meta.kind), name: meta.name, note: String(entry?.note ?? ''), kind: meta.kind as 'image' | 'video' };
    }));
    const pictures = await storeDirectorPictures({ workDir: project.workDir, ffmpegBin: settings.ffmpegBin!, pictures: sources, max: 12, fromStart: true });
    await saveDirectorNotes(project.workDir, { notes: '', pictures });
    options.broll = true; // they are shown as B-roll
  }
  const job = newAutoJob(options); job.profile = context.profile;
  startAutoRun(project, job, context);
  res.status(202).json(jobView(res, job));
}));
/**
 * The owner's own clips and photos for a hybrid reel (2026-12-03): [{uploadId, note}] -> copied into the reel's folder
 * (own/), probed, and handed to the director, which must use each one (where the note says, else where it fits).
 */
/**
 * "Tell the director" (owner, 2026-12-03): body.director = { notes, pictures: [{ uploadId, note }] } from the optional step
 * after the voice is approved. Saved in the reel's folder; every planner reads it (director-notes.ts). Nothing sent = no file.
 */
/** The creator's own instruction for a reel (share notes, the idea or "changes for our version" typed with a link). */
function creatorInstruction(...parts: unknown[]) {
  return [...new Set(parts.map((part) => (typeof part === 'string' ? part.trim() : '')).filter(Boolean))].join('\n').slice(0, 1500);
}
const INSTRUCTION_HEAD = 'What the creator asked for when making this reel:';
/** Director-step notes plus the instruction given with the link/topic (once; the director step may already hold it). */
function withInstruction(notes: string, instruction: string) {
  if (!instruction || notes.includes(instruction)) return notes;
  return [notes.trim(), `${INSTRUCTION_HEAD}\n${instruction}`].filter(Boolean).join('\n\n');
}
async function saveDirectorFromBody(project: Project, input: unknown): Promise<DirectorNotes | null> {
  if (!input || typeof input !== 'object') return null;
  const body = input as { notes?: unknown; pictures?: unknown };
  const list = (Array.isArray(body.pictures) ? body.pictures : []).slice(0, MAX_DIRECTOR_PICTURES) as Array<Record<string, unknown>>;
  const settings = await resolvedSettings(); const dir = await uploadsDir();
  const sources = await Promise.all(list.map(async (entry) => {
    const meta = await readUpload(dir, String(entry?.uploadId ?? ''));
    if (meta.kind !== 'image' && meta.kind !== 'video') throw new Error(`${meta.name} is not a picture or a video.`);
    return { source: await completedUploadPath(dir, meta.id, meta.kind), name: meta.name, note: String(entry?.note ?? ''), kind: meta.kind as 'image' | 'video' };
  }));
  // Clips and photos added on the new-reel screen stay; the ones added here come after them (P4, P5…).
  const kept = ((await loadDirectorNotes(project.workDir))?.pictures ?? []).filter((p) => p.fromStart);
  const startAt = kept.reduce((n, p) => Math.max(n, Number(p.id.slice(1)) || 0), 0);
  const notes: DirectorNotes = { notes: cleanDirectorText(body.notes), pictures: [...kept, ...(sources.length ? await storeDirectorPictures({ workDir: project.workDir, ffmpegBin: settings.ffmpegBin!, pictures: sources, startAt }) : [])] };
  await saveDirectorNotes(project.workDir, notes);
  return hasDirectorNotes(notes) ? notes : null;
}
// A spoken note for the director → written directions the creator can still edit (any login: all reel kinds have the step).
app.post('/api/director/voice-note', route(async (req, res) => {
  const dir = await uploadsDir(); const meta = await readUpload(dir, String(req.body?.uploadId ?? ''));
  if (meta.kind !== 'audio' && meta.kind !== 'video') return void res.status(400).json({ error: 'Send a voice recording.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const file = await completedUploadPath(dir, meta.id, meta.kind);
  const text = await transcribeVoiceNote({ file, ffmpegBin: settings.ffmpegBin, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', workDir: path.dirname(file) });
  await fs.rm(file, { force: true }).catch(() => undefined); // the recording is only needed for this
  res.json({ text });
}));
/** The creator's own pictures go on the beats the planner made for them ("P1: …"); any it missed take a free beat. */
async function useDirectorPictures(project: Project, plan: BrollPlan, director: DirectorNotes, ffmpegBin?: string) {
  const taken = new Set<string>();
  const byId = new Map(directorImages(director).map((p) => [p.id, plan.scenes.find((scene) => new RegExp(`^\\s*${p.id}\\b`, 'i').test(scene.title ?? ''))]));
  for (const picture of directorImages(director)) {
    let scene = byId.get(picture.id);
    if (!scene || taken.has(scene.id)) scene = plan.scenes.find((candidate) => !taken.has(candidate.id) && ![...byId.values()].includes(candidate));
    if (!scene) break;
    taken.add(scene.id);
    await importBrollImage({ workDir: project.workDir, plan, sceneId: scene.id, sourcePath: picture.file, ffmpegBin })
      .catch((error) => console.error(`[director] ${project.id}: picture ${picture.id} could not be used:`, error));
  }
}
async function ownMediaFor(project: Project, input: unknown): Promise<OwnMedia[]> {
  const list = (Array.isArray(input) ? input : []).slice(0, 12) as Array<Record<string, unknown>>;
  if (!list.length) return [];
  const dir = await uploadsDir(); const ownDir = path.join(project.workDir, 'own');
  await fs.mkdir(ownDir, { recursive: true });
  const items: OwnMedia[] = [];
  for (const [i, entry] of list.entries()) {
    const meta = await readUpload(dir, String(entry?.uploadId ?? ''));
    if (meta.kind !== 'video' && meta.kind !== 'image') throw new Error(`${meta.name} is not a video or a photo.`);
    const source = await completedUploadPath(dir, meta.id, meta.kind);
    const id = `M${i + 1}`; const file = path.join(ownDir, `${id}${path.extname(meta.name).toLowerCase() || (meta.kind === 'image' ? '.jpg' : '.mp4')}`);
    await fs.rm(file, { force: true });
    await fs.link(source, file).catch(() => fs.copyFile(source, file));
    const media = await probe(file);
    if (meta.kind === 'video' && !(media.duration > 0.5)) throw new Error(`${meta.name} could not be read as a video.`);
    items.push({ id, kind: meta.kind, file, name: meta.name.slice(0, 80), note: String(entry?.note ?? '').trim().slice(0, 300), ...(meta.kind === 'video' ? { seconds: media.duration } : {}), width: media.width, height: media.height });
  }
  return items;
}
/**
 * "My face + my voice" (owner, 2026-12-02): a cloned-voice narration from the studio becomes a hybrid AI reel
 * (stick hook, short talking-head moments, pictures, stick scenes) in the account that owns the voice.
 */
app.post('/api/stick/hybrid', studioRoute(async (req, res, ctx) => {
  res.status(202).json({ projectId: await startHybridReel(ctx, req.body ?? {}, isAdmin(res)) });
}));
/** "Sounds good, make the video" for a face + voice reel; also started by itself when a voice made with "Approve &
 *  make the reel" is ready (POST /api/stick/narrate with `then`). Returns the reel's id. */
/** The face for a new AI reel: the account's look, or with faceRotate the next of its looks in turn (the turn is kept in
 *  ~/.video-cleaner/looks/rotation.json per account; a look file that is missing is skipped). */
async function nextFaceLook(account: string, studio: { faceLook: string; faceLooks?: string[]; faceRotate?: boolean }) {
  const all = [...new Set([studio.faceLook, ...(studio.faceLooks ?? [])].filter(Boolean))];
  if (!studio.faceRotate || all.length < 2) return studio.faceLook;
  const dir = path.join(os.homedir(), '.video-cleaner', 'looks');
  const ready = (await Promise.all(all.map(async (look) => (await fs.stat(path.join(dir, look)).catch(() => null)) ? look : null))).filter((look): look is string => Boolean(look));
  if (!ready.length) return studio.faceLook;
  const file = path.join(dir, 'rotation.json');
  const turns = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as Record<string, number>, () => ({} as Record<string, number>));
  const turn = Number(turns[account] ?? 0) || 0;
  turns[account] = turn + 1; await fs.writeFile(file, JSON.stringify(turns, null, 2));
  return ready[turn % ready.length];
}
async function startHybridReel(ctx: StudioContext, body: any, admin: boolean): Promise<string> {
  const req = { body }; // the same fields the phone sends to POST /api/stick/hybrid
  const narrationId = String(req.body?.narrationId ?? '');
  const doctors = await clinicDoctors(ctx.workspace.id); // the doctor whose voice it is gives the face too
  const doctor = /^[0-9a-f-]{36}$/.test(narrationId) ? await readDoctor(path.join(ctx.dir, 'narration', narrationId), doctors) ?? doctors[0] : undefined;
  const studio = studioAs(await loadStudioSettings(ctx.account), doctor); // no account = the owner's studio (Jithu)
  if (!studio.faceLook) throw new Error('This account has no talking-head face set.');
  const voice = /^[0-9a-f-]{36}$/.test(narrationId) ? narrationJobs.get(narrationId) ?? await voiceFromDisk(narrationId, ctx.dir) : undefined;
  if (!voice?.uploadId) throw new Error('Make the voice first.');
  const upload = await readUpload(await uploadsDir(), voice.uploadId);
  // Pressed twice (or after closing the app): open the reel this voice already has.
  await hydrateProjects();
  const existing = [...projects.values()].find((p) => p.sourcePath === upload.file && p.workspaceId === ctx.workspace.id);
  const existingState = existing ? autoJobs.get(existing.id)?.state ?? await fs.readFile(autoJobFile(existing), 'utf8').then((text) => (JSON.parse(text) as AutoJob).state, () => undefined) : undefined;
  if (existing && ['running', 'review', 'completed'].includes(existingState ?? '')) return existing.id;
  const media = await probe(upload.file);
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
  const project = existing ?? await newProjectFrom([await withDuration(upload.file, media)], ctx.workspace.id, title || undefined);
  if (doctor) await saveDoctor(project.workDir, doctor);
  const context = await projectUsageContext(project);
  const raw = (req.body?.hybrid && typeof req.body.hybrid === 'object' ? req.body.hybrid : {}) as Record<string, Record<string, unknown>>;
  // Photo-first accounts (Pooja): face moments of 2-3.2 s unless the app asks for a length ("Each face moment",
  // owner 2026-12-09: shortest by default), no stick hook, at most 1 stick scene.
  const photoFirst = studio.hybridStyle === 'photo';
  const asked = raw.talking?.minSec !== undefined || raw.talking?.maxSec !== undefined;
  const hybrid = hybridSwitchesFrom({ ...raw, talking: { ...(photoFirst && !asked ? { minSec: 2, maxSec: 3.2 } : {}), ...(raw.talking ?? {}), look: existing ? studio.faceLook : await nextFaceLook(doctor ? `${ctx.workspace.id}:${doctor.id}` : ctx.workspace.id, studio) },
    ...(photoFirst ? { stick: { ...(raw.stick ?? {}), hook: false, maxScenes: Math.min(1, Number(raw.stick?.maxScenes ?? 0) || 0) } } : {}) });
  // An expert account (Roniya, owner 2026-12-18): build-up pictures and drawings like an architecture channel, and her
  // face at most 3 short times.
  if (isExpertNiche(studio.niche)) {
    hybrid.broll.buildUps = true;
    hybrid.talking.count = Math.min(3, hybrid.talking.count); hybrid.talking.maxSec = Math.min(2.5, hybrid.talking.maxSec); hybrid.talking.minSec = Math.min(hybrid.talking.minSec, hybrid.talking.maxSec);
  }
  const own = await ownMediaFor(project, req.body?.media);
  // The instruction given with the link/topic/share goes to the director with the director-step notes (real-people.ts).
  const instruction = creatorInstruction(await fs.readFile(path.join(ctx.dir, 'narration', narrationId, 'instruction.txt'), 'utf8').catch(() => ''), req.body?.instruction);
  const director = (req.body?.director && typeof req.body.director === 'object' ? req.body.director : { notes: '' }) as { notes?: unknown; pictures?: unknown };
  await saveDirectorFromBody(project, { ...director, notes: withInstruction(String(director.notes ?? ''), instruction) }); // pressing again with no notes clears old ones
  const comment = await fs.readFile(path.join(ctx.dir, 'narration', narrationId, VIEWER_COMMENT_FILE), 'utf8').catch(() => '');
  if (comment.trim()) await fs.writeFile(path.join(project.workDir, VIEWER_COMMENT_FILE), comment.trim());
  if (own.length) hybrid.own = own;
  const options: AutoOptions = {
    targetDurationSec: undefined, imageProvider: 'chatgpt', broll: false, captions: true, review: false, thumbnail: false, postCaption: true, ...(req.body?.captionSize === 'short' || req.body?.captionSize === 'long' ? { captionSize: req.body.captionSize } : {}),
    renderOn: admin && typeof req.body?.renderOn === 'string' && req.body.renderOn !== 'default' ? req.body.renderOn.slice(0, 40) : 'hub', hybrid,
    guide: req.body?.guide === true ? true : req.body?.guide === false ? false : 'auto', // "Also make a PDF guide" (server/reel-guide.ts); "auto": when the talk promises one
    ...(admin && Number(req.body?.batchUntil) > Date.now() ? { batchUntil: Number(req.body.batchUntil) } : {}), // the night maker
    ...(admin && Number(req.body?.facesBy) > 0 ? { facesBy: Number(req.body.facesBy) } : {}), // made together, at any hour
  };
  const job = newAutoJob(options); job.profile = context.profile;
  if (voice.reelSpeed) job.builtSpeed = voice.reelSpeed; // voice already at reel speed: no speed-up at the end
  startAutoRun(project, job, context);
  return project.id;
}
/** "Hear the cut" on Check what stays (owner, 2026-12-11): her whole recording, the words' times are on it; the phone skips what is cut. */
app.get('/api/projects/:id/auto/review-audio', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  const file = await ensureAnalysisAudio(project);
  res.type('audio/mp4'); res.sendFile(file, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}));
app.get('/api/projects/:id/auto', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const live = autoJobs.get(project.id);
  const look = packPreview(await projectPack(project));
  if (live) { if (isAdmin(res)) live.cost = await reelCost(project); return void res.json({ ...jobView(res, live), look }); }
  // After a restart the job is read back from disk; one that was mid-way cannot continue.
  const saved = await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  if (!saved) return void res.json({ state: 'idle' });
  if (saved.state === 'running' || saved.state === 'review') { saved.state = 'failed'; saved.error = 'Interrupted by a restart of the app. Start the reel again.'; }
  if (isAdmin(res)) saved.cost = await reelCost(project);
  res.json({ ...jobView(res, saved), look });
}));
// "Redo from a step" (owner, 2026-12-03): a finished, failed or stopped reel goes back to one step; earlier steps are kept,
// that step and every later one run again. Owner always; customers only when their account has it switched on.
/* ---------- "Redo scenes" (owner, 2026-12-04): remake single cartoon clips, stick scenes or pictures of a finished reel ---------- */
type SceneKind = 'cartoon' | 'stick' | 'picture';
type SceneAction = 'animate' | 'picture' | 'still' | 'remove' | 'restore';
/** Every made scene of a reel in play order (cartoon clips, stick scenes, B-roll pictures), plus the ones taken out. */
async function reelScenes(project: Project) {
  const autoDir = path.join(project.workDir, 'auto');
  const placed = JSON.parse(await fs.readFile(path.join(autoDir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')).scenes as Array<{ id: string; start: number; end: number; video?: string; image?: string }>;
  const cut = await loadCutawayPlan(autoDir); const beats = new Map((cut?.beats ?? []).map((beat) => [beat.id, beat]));
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir); const pics = new Map((plan?.scenes ?? []).map((scene) => [scene.id, scene]));
  const words = JSON.parse(await fs.readFile(path.join(autoDir, 'edited-words.json'), 'utf8').catch(() => '{"words":[]}')).words as Array<{ text: string; start: number; end: number }>;
  const said = (a: number, b: number) => words.filter((w) => w.end > a + 0.05 && w.start < b - 0.05).map((w) => w.text).join(' ');
  const out: Array<{ id: string; kind: SceneKind; start?: number; end?: number; line: string; state: 'clip' | 'still' | 'picture' | 'removed'; actions: SceneAction[] }> = [];
  for (const item of placed) {
    const beat = beats.get(item.id); const pic = pics.get(item.id);
    if (beat?.kind === 'pixar') out.push({ id: item.id, kind: 'cartoon', start: item.start, end: item.end, line: said(item.start, item.end), state: item.video ? 'clip' : 'still', actions: ['animate', 'picture', 'still', 'remove'] });
    else if (beat?.kind === 'stick') out.push({ id: item.id, kind: 'stick', start: item.start, end: item.end, line: said(item.start, item.end), state: 'clip', actions: ['animate', 'remove'] });
    else if (pic) out.push({ id: item.id, kind: 'picture', start: item.start, end: item.end, line: said(item.start, item.end), state: 'picture', actions: pic.own ? ['remove'] : ['picture', 'remove'] });
  }
  for (const beat of cut?.beats ?? []) if (beat.removed) out.push({ id: beat.id, kind: beat.kind === 'stick' ? 'stick' : 'cartoon', line: beat.why ?? '', state: 'removed', actions: ['restore'] });
  for (const scene of plan?.scenes ?? []) if (scene.enabled === false && scene.imageFile) out.push({ id: scene.id, kind: 'picture', line: scene.narration ?? scene.title ?? '', state: 'removed', actions: ['restore'] });
  return out;
}
const canRedoScenes = async (res: express.Response, project: Project) => isAdmin(res) || Boolean((await workspaceFor(projectWorkspaceId(project))).redoSteps);
app.get('/api/projects/:id/auto/scenes', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canRedoScenes(res, project))) return void res.status(403).json({ error: 'Redoing scenes is not switched on for this account.' });
  res.json({ scenes: await reelScenes(project) });
}));
/** A small picture of a scene: a frame of the finished reel in the middle of it (what the viewer sees), or its picture when it was taken out. */
app.get('/api/projects/:id/auto/scenes/:sceneId/thumb', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const id = routeParam(req.params.sceneId);
  if (!/^[a-z0-9-]+$/i.test(id)) return void res.status(400).json({ error: 'Bad scene' });
  const settings = await resolvedSettings(); const autoDir = path.join(project.workDir, 'auto');
  const scene = (await reelScenes(project)).find((item) => item.id === id); if (!scene || !settings.ffmpegBin) return void res.status(404).json({ error: 'No such scene' });
  const job = await loadAutoJob(project); const dir = path.join(autoDir, 'scene-thumbs'); await fs.mkdir(dir, { recursive: true });
  let input: string | undefined; let at: number | undefined;
  if (scene.state !== 'removed' && job?.outputPath && scene.start !== undefined) { input = madeReel(job).output; at = (scene.start + (scene.end ?? scene.start)) / 2; }
  else if (scene.kind === 'cartoon') input = path.join(cutawayDir(project), 'keyframes', `${id}.png`);
  else if (scene.kind === 'picture') input = (await loadBrollPlan(project.workDir))?.scenes.find((s) => s.id === id)?.imageFile;
  const stat = input ? await fs.stat(input).catch(() => null) : null; if (!input || !stat) return void res.status(404).json({ error: 'No picture' });
  const file = path.join(dir, `${id}-${Math.round(stat.mtimeMs)}-${at?.toFixed(2) ?? 'p'}.jpg`);
  if (!(await fs.stat(file).catch(() => null))) await run(settings.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', ...(at !== undefined ? ['-ss', at.toFixed(2)] : []), '-i', input, '-frames:v', '1', '-vf', 'scale=240:-2', '-q:v', '4', file], undefined, 60_000);
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file);
}));
/** Apply single-scene changes of a finished reel (Redo scenes, or a feedback plan) to the cartoon and picture plans; returns the steps to run again. */
async function applySceneChanges(project: Project, changes: Array<{ id: string; action: SceneAction | 'photo'; note: string }>, scenes: Map<string, Awaited<ReturnType<typeof reelScenes>>[number]>) {
  const autoDir = path.join(project.workDir, 'auto'); const dir = cutawayDir(project);
  const cut = await loadCutawayPlan(autoDir); const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const stages = new Set<AutoStageId>(['compose']);
  const words = project.transcript?.words ?? [];
  for (const change of changes) {
    if (change.action === 'photo') { // feedback: the cartoon becomes a real B-roll picture on the same words
      const beat = cut?.beats.find((b) => b.id === change.id); if (!beat || !plan || !words.length) continue;
      const at = new Map(words.map((w, i) => [w.id, i])); const a = at.get(beat.startWordId); const b = at.get(beat.endWordId); if (a === undefined || b === undefined) continue;
      beat.removed = true; stages.add('cutaways'); stages.add('broll-images');
      const said = words.slice(a, b + 1).map((w) => w.text).join(' '); const id = `scene-fb-${beat.id}`;
      plan.scenes = plan.scenes.filter((s) => s.id !== id);
      plan.scenes.push({ id, title: `Real picture: ${said.slice(0, 60)}`, startWordId: beat.startWordId, endWordId: beat.endWordId, sourceStart: words[a].start, sourceEnd: words[b].end,
        narration: said, visualIntent: change.note || said, shotType: 'close-up', enabled: true, imageStatus: 'none',
        imagePrompt: `A real, accurate photograph (not a cartoon, not 3D animation) for the line "${said}". ${change.note}`.trim() });
      plan.scenes.sort((x, y) => x.sourceStart - y.sourceStart);
      continue;
    }
    const scene = scenes.get(change.id)!;
    if (scene.kind === 'picture') {
      const pic = plan?.scenes.find((s) => s.id === change.id); if (!pic) continue;
      if (change.action === 'remove') pic.enabled = false;
      if (change.action === 'restore') pic.enabled = true;
      if (change.action === 'picture') {
        if (pic.imageFile) await fs.rm(pic.imageFile, { force: true });
        pic.imageFile = undefined; pic.imageStatus = 'none';
        pic.imagePrompt = `${pic.imagePrompt.replace(/\n\nCHANGE FROM THE LAST PICTURE:[\s\S]*$/, '')}${change.note ? `\n\nCHANGE FROM THE LAST PICTURE: ${change.note}` : ''}`;
        stages.add('broll-images');
      }
      continue;
    }
    const beat = cut?.beats.find((b) => b.id === change.id); if (!beat) continue;
    stages.add('cutaways');
    if (change.action === 'remove') beat.removed = true;
    if (change.action === 'restore') beat.removed = undefined;
    if (beat.kind === 'stick') { if (change.action === 'animate') await fs.rm(path.join(dir, 'stick.json'), { force: true }); continue; } // the stick scenes are planned and drawn again
    const clip = path.join(dir, 'flow', `${beat.id}.mp4`); const fitted = path.join(dir, `${beat.id}-fit.mp4`);
    if (change.action === 'still') { beat.still = true; beat.clip = undefined; }
    if (change.action === 'animate' && beat.kind === 'pixar' && BREAKS_WORLD(beat.frame)) Object.assign(change, { action: 'picture', note: change.note || 'Take out every person, hand, inset and real mouth: tell it only with the cast characters in their own cartoon world.' }); // re-animating a picture with a person or a hand in it gives the same bad clip
    if (change.action === 'animate') { beat.still = undefined; beat.retake = (beat.retake ?? 0) + 1; beat.clip = undefined; await fs.rm(clip, { force: true }); await fs.rm(fitted, { force: true }); }
    if (change.action === 'picture') {
      beat.still = undefined; beat.change = change.note || 'Make it simpler and clearer, following every rule.'; beat.clip = undefined; beat.keyframe = undefined;
      await Promise.all([clip, fitted, path.join(dir, 'keyframes', `${beat.id}.png`), path.join(dir, 'flowup', `flow_${beat.id}.jpg`)].map((file) => fs.rm(file, { force: true })));
    }
  }
  if (cut) await saveCutawayPlan(autoDir, cut);
  if (plan) { await saveBrollPlan(project.workDir, plan); brollPlans.set(project.id, plan); }
  return stages;
}
/** Apply the owner's choices, then run only the steps they need again (cartoon clips / pictures, then the final put-together). */
app.post('/api/projects/:id/auto/scenes/redo', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canRedoScenes(res, project))) return void res.status(403).json({ error: 'Redoing scenes is not switched on for this account.' });
  const live = autoJobs.get(project.id);
  if (live && ['running', 'review'].includes(live.state)) return void res.status(409).json({ error: 'This reel is still being made. Wait for it to finish first.' });
  const job = live ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed') return void res.status(409).json({ error: 'Scenes can be redone once the reel is finished.' });
  const asked = (Array.isArray(req.body?.changes) ? req.body.changes : []) as Array<{ id?: unknown; action?: unknown; note?: unknown }>;
  const scenes = new Map((await reelScenes(project)).map((scene) => [scene.id, scene]));
  const changes = asked.map((c) => ({ id: String(c.id ?? ''), action: String(c.action ?? '') as SceneAction, note: String(c.note ?? '').trim().slice(0, 400) }))
    .filter((c) => scenes.get(c.id)?.actions.includes(c.action));
  if (!changes.length) return void res.status(400).json({ error: 'Pick at least one scene and what to do with it.' });
  const stages = await applySceneChanges(project, changes, scenes);
  if (!resetStages(job, [...stages])) return void res.status(400).json({ error: 'This reel has nothing to remake.' });
  await persistAutoJob(project, job);
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[reel ${project.id}] redo scenes: ${changes.map((c) => `${c.id}=${c.action}`).join(', ')} (steps ${[...stages].join(', ')})`);
  res.json(job);
}));

/* ---------- "Change pictures" (owner, 2026-12-12): change single beats of a finished AI reel by hand (hybrid-beat-edit.ts) ---------- */
async function beatEditState(project: Project) {
  const dir = path.join(project.workDir, 'auto');
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const plan = job?.options?.hybrid ? await loadHybridPlan(dir).catch(() => null) : null;
  // A reel cut in the phone editor: its moments are on the narration's clock, so their lines come from the narration.
  const cut = plan && project.transcript?.words?.length ? await hybridCutFlags(dir, project.transcript.words) : null;
  const words = cut ? project.transcript!.words.map(({ text, start, end }) => ({ text, start, end }))
    : JSON.parse(await fs.readFile(path.join(dir, 'edited-words.json'), 'utf8').catch(() => '{"words":[]}')).words as Array<{ text: string; start: number; end: number }>;
  return { dir, job, plan, words, own: job?.options?.hybrid?.own ?? [] };
}
const ownView = (item: OwnMedia) => ({ id: item.id, kind: item.kind, name: item.name, ...(item.seconds ? { seconds: Math.round(item.seconds) } : {}) });
app.get('/api/projects/:id/auto/beats', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canRedoScenes(res, project))) return void res.status(403).json({ error: 'Changing pictures is not switched on for this account.' });
  const { plan, words, own } = await beatEditState(project);
  if (!plan) return void res.status(404).json({ error: 'This reel has no AI beats to change.' });
  // Lines cut in the phone editor: moments cut out with their words are left out, the rest show their time in the cut reel.
  const cut = await hybridCutSpans(project);
  const beats = beatRows(plan, words).flatMap((row) => {
    if (!cut) return [row];
    const shown = remapMoment(row.start, row.end, cut.pieces)[0];
    return shown ? [{ ...row, start: shown[0], end: shown[1] }] : [];
  });
  res.json({ beats, own: own.map(ownView) });
}));
/** A small picture of a beat: a frame of the finished (1x) reel in the middle of it. */
app.get('/api/projects/:id/auto/beats/:segId/thumb', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const id = routeParam(req.params.segId);
  if (!/^[a-z0-9-]+$/i.test(id)) return void res.status(400).json({ error: 'Bad beat' });
  const settings = await resolvedSettings(); const { dir, job, plan } = await beatEditState(project);
  const seg = plan?.segments.find((item) => item.id === id); const input = job?.speedBase?.output ?? job?.outputPath;
  const stat = input ? await fs.stat(input).catch(() => null) : null;
  if (!seg || !input || !stat || !settings.ffmpegBin) return void res.status(404).json({ error: 'No picture' });
  // Lines cut in the phone editor: the moment's place in the cut reel (none when it was cut out with its words).
  const cut = await hybridCutSpans(project); const shown = cut ? remapMoment(seg.start, seg.end, cut.pieces)[0] : [seg.start, seg.end];
  if (!shown) return void res.status(404).json({ error: 'This moment was cut out of the reel.' });
  const at = (shown[0] + shown[1]) / 2; const thumbs = path.join(dir, 'beat-thumbs'); await fs.mkdir(thumbs, { recursive: true });
  const file = path.join(thumbs, `${id}-${Math.round(stat.mtimeMs)}-${at.toFixed(2)}.jpg`);
  if (!(await fs.stat(file).catch(() => null))) await run(settings.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-ss', at.toFixed(2), '-i', input, '-frames:v', '1', '-vf', 'scale=240:-2', '-q:v', '4', file], undefined, 60_000);
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file);
}));
/** A small picture of one of her photos or clips (a clip: its first second). */
app.get('/api/projects/:id/auto/own/:ownId/thumb', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const id = routeParam(req.params.ownId);
  if (!/^[a-z0-9-]+$/i.test(id)) return void res.status(400).json({ error: 'Bad item' });
  const settings = await resolvedSettings(); const { dir, own, plan } = await beatEditState(project);
  const item = own.find((m) => m.id === id); const source = item?.file ?? plan?.segments.find((seg) => seg.ownId === id)?.file;
  const stat = source ? await fs.stat(source).catch(() => null) : null;
  if (!source || !stat || !settings.ffmpegBin) return void res.status(404).json({ error: 'No picture' });
  const thumbs = path.join(dir, 'beat-thumbs'); await fs.mkdir(thumbs, { recursive: true });
  const file = path.join(thumbs, `own-${id}-${Math.round(stat.mtimeMs)}.jpg`);
  const video = item ? item.kind === 'video' : /\.(mp4|mov|m4v|webm)$/i.test(source);
  if (!(await fs.stat(file).catch(() => null))) await run(settings.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', ...(video ? ['-ss', '0.5'] : []), '-i', source, '-frames:v', '1', '-vf', 'scale=240:-2', '-q:v', '4', file], undefined, 60_000);
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file);
}));
/** "+" in Change pictures: one more photo or clip of hers for this reel (uploaded with the chunked upload). */
app.post('/api/projects/:id/auto/own', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canRedoScenes(res, project))) return void res.status(403).json({ error: 'Changing pictures is not switched on for this account.' });
  const { job, own } = await beatEditState(project);
  if (!job?.options?.hybrid) return void res.status(400).json({ error: 'Only AI reels take your photos this way.' });
  if (own.length >= 24) return void res.status(400).json({ error: 'This reel already has 24 of your photos and clips.' });
  const uploads = await uploadsDir(); const meta = await readUpload(uploads, String(req.body?.uploadId ?? ''));
  if (meta.kind !== 'video' && meta.kind !== 'image') return void res.status(400).json({ error: `${meta.name} is not a video or a photo.` });
  const source = await completedUploadPath(uploads, meta.id, meta.kind);
  const n = Math.max(0, ...own.map((m) => Number(/^M(\d+)$/.exec(m.id)?.[1] ?? 0))) + 1; const id = `M${n}`;
  const ownDir = path.join(project.workDir, 'own'); await fs.mkdir(ownDir, { recursive: true });
  const file = path.join(ownDir, `${id}${path.extname(meta.name).toLowerCase() || (meta.kind === 'image' ? '.jpg' : '.mp4')}`);
  await fs.rm(file, { force: true }); await fs.link(source, file).catch(() => fs.copyFile(source, file));
  const media = await probe(file);
  if (meta.kind === 'video' && !(media.duration > 0.5)) return void res.status(400).json({ error: `${meta.name} could not be read as a video.` });
  const item: OwnMedia = { id, kind: meta.kind, file, name: meta.name.slice(0, 80), note: '', ...(meta.kind === 'video' ? { seconds: media.duration } : {}), width: media.width, height: media.height };
  job.options.hybrid.own = [...own, item];
  await persistAutoJob(project, job);
  res.json({ item: ownView(item) });
}));
/** Apply her choices; only the changed beats are made again, then the reel is put together (cover and caption stay). */
app.post('/api/projects/:id/auto/beats/redo', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canRedoScenes(res, project))) return void res.status(403).json({ error: 'Changing pictures is not switched on for this account.' });
  const live = autoJobs.get(project.id);
  if (live && ['running', 'review'].includes(live.state)) return void res.status(409).json({ error: 'This reel is still being made. Wait for it to finish first.' });
  const { dir, job, plan, words, own } = await beatEditState(project);
  if (!job || job.state !== 'completed' || !plan) return void res.status(409).json({ error: 'Pictures can be changed once the reel is finished.' });
  const asked = (Array.isArray(req.body?.changes) ? req.body.changes : []).slice(0, 60) as Array<Record<string, unknown>>;
  const changes: BeatChange[] = asked.map((c) => ({ id: String(c.id ?? ''), to: String(c.to ?? '') as BeatTo, note: typeof c.note === 'string' ? c.note : undefined, ownId: typeof c.ownId === 'string' ? c.ownId : undefined }))
    .filter((c) => ['ai', 'own', 'face'].includes(c.to));
  const names = [...new Set([...protectedNames(directorNotesPrompt(await loadDirectorNotes(project.workDir))), ...(plan.realNames ?? [])])];
  const result = applyBeatChanges(plan, changes, own, { words, dir, names });
  if (!result.done.length) return void res.status(400).json({ error: 'Pick at least one moment and what it should show.' });
  // Only the beats' own made files: a reused library picture (the camera B-roll, picture-library/) is never deleted.
  await Promise.all(result.remove.filter((file) => path.resolve(file).startsWith(path.resolve(dir) + path.sep)).map((file) => fs.rm(file, { force: true })));
  plan.remake = result.done.map((c) => c.id);
  await saveHybridPlan(dir, plan);
  if (!resetStages(job, ['hybrid-make', 'edit', ...(result.kinds ? ['motion' as const] : []), 'compose'])) return void res.status(400).json({ error: 'This reel has nothing to remake.' });
  Object.assign(job, { speedBase: undefined, speeding: undefined }); // a new 1x reel; its speed is put back at the end
  await persistAutoJob(project, job);
  autoJobs.set(project.id, job); // shows as being made while Gemini picks the clip moments
  console.log(`[reel ${project.id}] change pictures: ${result.done.map((c) => `${c.id}=${c.to}${c.ownId ? `:${c.ownId}` : ''}`).join(', ')}`);
  res.json(job);
  // A long clip: Gemini picks the seconds of it that show the line (as when the reel was made), then the run starts.
  const settings = await resolvedSettings();
  if (result.longClips.length) await pickOwnClipStarts({ segments: plan.segments, own: result.longClips, words, ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', workDir: dir })
    .then(() => saveHybridPlan(dir, plan)).catch((error) => console.error(`[reel ${project.id}] clip moments:`, error));
  startAutoRun(project, job, await projectUsageContext(project));
}));

// ---- Miniature stories (owner, 2026-12-27): a conversation script with the doctor's miniature and a cartoon friend.
app.get('/api/miniature', route(async (req, res) => {
  const cast = isAdmin(res) ? await loadMiniCast() : null; const account = cast?.accounts[String(req.query.account ?? '')];
  if (!cast || !account) return void res.json({ available: false });
  res.json({ available: true, doctors: account.doctors.map((id) => cast.members[id].name), friends: Object.values(cast.members).filter((m) => m.kind === 'friend').map((m) => m.name) });
}));
app.post('/api/miniature/script', route(async (req, res) => {
  if (!isAdmin(res)) return void res.status(403).json({ error: 'Only the owner can make miniature stories.' });
  const cast = await loadMiniCast(); const account = cast?.accounts[String(req.body?.account ?? '')]; const topic = String(req.body?.topic ?? '').trim().slice(0, 1500);
  if (!cast || !account) return void res.status(400).json({ error: 'This account has no miniature characters yet.' }); if (topic.length < 4) return void res.status(400).json({ error: 'Write what the reel is about.' });
  const settings = await resolvedSettings(); const dir = path.join(studioDir(), 'miniature-scripts'); await fs.mkdir(dir, { recursive: true });
  const raw = await generateStructuredText({ choice: { provider: 'gemini', model: 'gemini-4-neon' }, config: settings, workDir: dir, outputName: `script-${Date.now()}`, schema: MINI_SCRIPT_SCHEMA, prompt: miniScriptPrompt(topic, cast, account.doctors) }) as MiniScript;
  res.json({ title: raw.title, script: miniScriptText(raw) });
}));
app.post('/api/miniature', route(async (req, res) => {
  if (!isAdmin(res)) return void res.status(403).json({ error: 'Only the owner can make miniature stories.' });
  const accountId = String(req.body?.account ?? ''); const script = String(req.body?.script ?? '').trim().slice(0, 12_000); const name = String(req.body?.title ?? '').trim().slice(0, 120) || 'Miniature story'; const cast = await loadMiniCast();
  if (!cast?.accounts[accountId] || !(await loadWorkspaces()).workspaces.some((w) => w.id === accountId)) return void res.status(400).json({ error: 'This account has no miniature characters yet.' });
  const lines = parseMiniScript(script); if (lines.filter((line) => !line.silent).length < 4) return void res.status(400).json({ error: 'Write the script as "Name: line", one line each, with at least four lines.' });
  try { speakersOf(lines, cast, accountId); } catch (error) { return void res.status(400).json({ error: error instanceof Error ? error.message : String(error) }); }
  const settings = await resolvedSettings(); const id = randomUUID(); const workDir = path.join(settings.projectsDir, id); await fs.mkdir(path.join(workDir, 'auto'), { recursive: true }); const voice = path.join(workDir, 'voice.m4a');
  await run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', '1', '-c:a', 'aac', voice], undefined, 30_000); // until the voices are recorded
  const { media } = await withDuration(voice, await probe(voice)); const now = new Date().toISOString();
  const project: Project = { id, name, createdAt: now, updatedAt: now, sourcePath: voice, sourceName: 'voice.m4a', clips: [{ id: 'clip-001', sourcePath: voice, sourceName: 'voice.m4a', media, timelineStart: 0, timelineEnd: 1 }], workDir, media: { ...media }, workspaceId: accountId };
  projects.set(id, project); await saveProject(project, false);
  const job = newAutoJob({ imageProvider: 'chatgpt', broll: false, captions: true, review: false, postCaption: true, renderOn: 'hub', miniature: { script } });
  await persistAutoJob(project, job); startAutoRun(project, job, await projectUsageContext(project)); res.status(202).json({ id, url: `/#reel-${id}` });
}));

app.post('/api/projects/:id/auto/redo', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!isAdmin(res) && !(await workspaceFor(projectWorkspaceId(project))).redoSteps) return void res.status(403).json({ error: 'Redoing steps is not switched on for this account.' });
  const from = String(req.body?.from ?? '') as AutoStageId;
  if (!REDO_FROM.includes(from) && from !== 'compose') return void res.status(400).json({ error: 'Pick a step to redo.' });
  const live = autoJobs.get(project.id);
  if (live && ['running', 'review'].includes(live.state)) return void res.status(409).json({ error: live.state === 'review' ? 'This reel is waiting for your check. Stop it first, then redo a step.' : 'This reel is still being made. Wait for it or stop it first.' });
  const job = live ?? await fs.readFile(autoJobFile(project), 'utf8').then((text) => JSON.parse(text) as AutoJob).catch(() => null);
  if (!job) return void res.status(404).json({ error: 'This reel has no steps to redo.' });
  const order = AUTO_STAGES.map(([id]) => id);
  if (!resetStagesFrom(job, from)) return void res.status(400).json({ error: 'This reel does not have that step.' });
  // "New pictures" with a new "How much B-roll" (percent); 0 goes back to the usual amount.
  if (req.body?.brollShare !== undefined) { const share = Math.round(Number(req.body.brollShare)); job.options.brollShare = share >= 10 && share <= 80 ? share : undefined; }
  if (from === 'transcribe') { // a fresh transcript (Gemini words, ElevenLabs timing); the old one is kept next to it
    await fs.rename(path.join(project.workDir, 'transcript.json'), path.join(project.workDir, `transcript.before-redo-${Date.now()}.json`)).catch(() => undefined);
    project.transcript = undefined; project.edl = undefined; await touchProject(project);
  }
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 1500) : '';
  const lastPlan = job.options.miniature && from === 'hybrid-plan' && note ? await fs.readFile(path.join(miniatureDir(project), 'plan.json'), 'utf8').then((text) => JSON.parse(text) as MiniPlan).catch(() => null) : null;
  if (lastPlan) { // "Fix something" on a miniature story: the last plan with only that change; the other pictures stay
    await fs.writeFile(path.join(miniatureDir(project), 'fix.json'), JSON.stringify({ note, plan: lastPlan })); await fs.rm(path.join(miniatureDir(project), 'plan.json'), { force: true });
  } else if (job.options.miniature && ['hybrid-plan', 'hybrid-make'].includes(from)) { // a new plan, or the same plan with its pictures drawn again
    await fs.rm(path.join(miniatureDir(project), 'fix.json'), { force: true });
    for (const name of from === 'hybrid-plan' ? ['plan.json', 'raw', 'public', 'mask', 'picture.key'] : ['raw', 'public', 'mask', 'picture.key']) await fs.rm(path.join(miniatureDir(project), name), { recursive: true, force: true });
  }
  if (order.indexOf(from) <= order.indexOf('broll-plan')) brollPlans.delete(project.id);
  // "Make all-new pictures" (owner, 2026-12-17; on by default on the phone): the director reuses none of the reel's
  // earlier pictures. Off: only pictures whose own line is still said are reused (server/picture-library.ts).
  job.freshPictures = req.body?.freshPictures === true && order.indexOf(from) <= order.indexOf('hybrid-plan') ? true : undefined;
  await persistAutoJob(project, job);
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[reel ${project.id}] redo from ${from}${job.freshPictures ? ' (all-new pictures)' : ''}`);
  res.json(job);
}));
// ---- "Edit video" on the phone (owner, 2026-12-17; server/reel-edit.ts) ----
// A finished camera reel is cut again: the phone sends which words stay and which pictures show, the reel is made again
// from the cutting step (pictures, transcript and cover text kept). Before that, the reel as it is goes to
// auto/before-edit/; if the edit fails or is stopped it is put back (startAutoRun), so a reel waiting for its posting time
// always has a video. An automatic mentor reel that is edited posts at its slot as the Save screen said (normal or trial).
const EDIT_BACKUP_DIR = (project: Project) => path.join(project.workDir, 'auto', 'before-edit');
const EDIT_ROOT_FILES = ['edl.json', 'broll-plan.json', 'reel-package.json', 'reel-motion-plan.json', 'transcript.json'];
const EDIT_NOTE = 'Edited on the phone';
const canEditVideo = async (res: express.Response, project: Project) => isAdmin(res) || Boolean((await workspaceFor(projectWorkspaceId(project))).videoEditor);
/** The reel's play speed now: a reel sped up after it was made plays its 1x timeline faster. */
const editSpeed = (job: AutoJob) => (job.speedBase ? job.speed ?? 1 : 1);
/** Why this reel cannot be edited now; null when it can. */
async function reelEditBlock(project: Project, job: AutoJob | null) {
  if (!job) return 'This reel is not finished.';
  if (job.state === 'running' || job.state === 'review') return 'This reel is being made. Edit it when it is ready.';
  if (job.state !== 'completed' || !job.outputPath) return 'This reel is not finished.';
  if (job.options.montage) return 'Reels made from your clips cannot be cut here yet.';
  if (job.options.hybrid && job.options.cameraFace) return 'Face + pictures reels from your recording cannot be cut here yet. Use Change pictures for this one.';
  if (!project.transcript?.words?.length || (!job.options.hybrid && !project.edl?.keepRanges?.length)) return 'This reel has no transcript to edit.';
  if (job.options.hybrid && !(await loadHybridPlan(path.join(project.workDir, 'auto')).catch(() => null))) return 'This reel has no director plan to edit.';
  if (project.postedAt) return 'It is already posted. Instagram does not let a posted reel be changed.';
  const sent = (status?: string) => Boolean(status && !['failed', 'draft', 'cancelled'].includes(status));
  if (sent(project.instagramPost?.status)) return project.instagramPost!.status === 'scheduled' ? 'It is scheduled on Instagram. Cancel the schedule first, then edit it.' : 'It is already on its way to Instagram.';
  if (sent(project.youtubePost?.status)) return 'It is already scheduled or posted on YouTube.';
  if (project.mediaCleanedAt && !(await bringBackReelMedia(project))) return 'Its working files were cleared to save space and are not in R2, so it cannot be made again.';
  if (!(await fs.stat(path.join(project.workDir, 'auto', 'edit.json')).catch(() => null))) return 'This reel was made before editing was possible. Redo it once to edit it.';
  return null;
}
/** Files an edit makes that a reel from before it may not have: taken away again when it is put back. */
const EDIT_NEW_FILES = ['hybrid-cut.json'];
/**
 * The reel as it is now, to put back if the edit fails: its job and every file at the top of auto/ (the plans and the
 * base video, voice and caption layers the final step and later music, effects or speed changes are made from: put
 * back with only the plans, a later music change mixed the old plans with the edit's half-made video).
 */
async function saveReelEditBackup(project: Project, job: AutoJob) {
  const dir = EDIT_BACKUP_DIR(project); const autoDir = path.join(project.workDir, 'auto');
  await fs.rm(dir, { recursive: true, force: true }); await fs.mkdir(path.join(dir, 'auto'), { recursive: true });
  for (const name of EDIT_ROOT_FILES) await fs.copyFile(path.join(project.workDir, name), path.join(dir, name)).catch(() => undefined);
  for (const entry of await fs.readdir(autoDir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === 'job.json' || /\.part(\.|$)/.test(entry.name)) continue;
    await fs.copyFile(path.join(autoDir, entry.name), path.join(dir, 'auto', entry.name), fsConstants.COPYFILE_FICLONE);
  }
  const { review: _review, editing: _editing, editFailed: _failed, ...rest } = job;
  await atomicWriteJson(path.join(dir, 'job.json'), rest);
}
/** After an edit is made: the backup's big files go (the plans and job stay, a few kB). */
async function trimReelEditBackup(project: Project) {
  const dir = path.join(EDIT_BACKUP_DIR(project), 'auto');
  for (const name of await fs.readdir(dir).catch(() => [] as string[])) if (!/\.(json|txt)$/.test(name)) await fs.rm(path.join(dir, name), { force: true });
}
/** Put the reel from before the edit back: its files, keep decision, pictures and finished job (why: shown on the phone). */
async function restoreReelEdit(project: Project, job: AutoJob, why: string) {
  const dir = EDIT_BACKUP_DIR(project); const autoDir = path.join(project.workDir, 'auto');
  const saved = JSON.parse(await fs.readFile(path.join(dir, 'job.json'), 'utf8')) as AutoJob;
  if (saved.state !== 'completed' || !saved.outputPath || !(await fs.stat(saved.outputPath).catch(() => null))) throw new Error('The reel from before the edit is missing.');
  for (const name of EDIT_ROOT_FILES) await fs.copyFile(path.join(dir, name), path.join(project.workDir, name)).catch(() => undefined);
  const files = await fs.readdir(path.join(dir, 'auto')).catch(() => [] as string[]);
  for (const name of files) await fs.copyFile(path.join(dir, 'auto', name), path.join(autoDir, name));
  for (const name of EDIT_NEW_FILES) if (!files.includes(name)) await fs.rm(path.join(autoDir, name), { force: true });
  const edl = await fs.readFile(path.join(project.workDir, 'edl.json'), 'utf8').then((text) => JSON.parse(text) as Project['edl'], () => null); // AI reels have none
  if (edl) project.edl = edl;
  const transcript = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((text) => JSON.parse(text) as Project['transcript'], () => null);
  if (transcript?.words?.length) project.transcript = { ...project.transcript!, words: transcript.words };
  brollPlans.delete(project.id); await touchProject(project);
  for (const key of Object.keys(job) as Array<keyof AutoJob>) delete job[key];
  Object.assign(job, saved, { editFailed: why.slice(0, 300) });
  await persistAutoJob(project, job);
  // The person checked the edit, not this reel: it goes out as it would have without the edit.
  const record = await autopilotRecordFor(project.id);
  if (record?.checked) { const { checked: _checked, ...rest } = record; await saveAutopilot(rest as AutopilotRecord); }
  console.log(`[edit ${project.id}] edit not made (${why.slice(0, 120)}); the reel from before it is back`);
}
/** The autopilot's record of this reel, while it has not gone out yet. */
/** Any autopilot record of this reel, whatever its state (a mentor reel the autopilot makes and posts). */
const anyAutopilotRecordFor = (project: Project) => loadAutopilotRecords().then((records) => [...records.values()].some((record) => record.projectId === project.id
  || (!record.projectId && record.account === projectWorkspaceId(project) && record.title.trim() === project.name.trim())), () => false);
async function autopilotRecordFor(projectId: string) {
  return [...(await loadAutopilotRecords()).values()].find((record) => record.projectId === projectId && !['posting', 'posted'].includes(record.state));
}

/** Photos and clips she added in the editor (auto/editor-media.json), kept in own/ like her other uploads. */
type EditorMedia = { id: string; kind: 'image' | 'video' | 'audio'; file: string; name: string; seconds?: number; width?: number; height?: number; hasAudio?: boolean };
const EDITOR_MEDIA = 'phone-edit-media.json';
const loadPhoneEditMedia = (project: Project) => fs.readFile(path.join(project.workDir, 'auto', EDITOR_MEDIA), 'utf8').then((text) => (JSON.parse(text) as { items?: EditorMedia[] }).items ?? [], () => [] as EditorMedia[]);
app.post('/api/projects/:id/auto/editor/media', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const why = await clipEditBlock(project, job); if (why) return void res.status(409).json({ error: why });
  const items = await loadPhoneEditMedia(project);
  if (items.length >= 40) return void res.status(400).json({ error: 'This reel already has 40 of your photos, clips and sounds.' });
  const uploads = await uploadsDir(); const meta = await readUpload(uploads, String(req.body?.uploadId ?? ''));
  if (meta.kind !== 'video' && meta.kind !== 'image' && meta.kind !== 'audio') return void res.status(400).json({ error: `${meta.name} is not a video, a photo or a sound.` });
  const source = await completedUploadPath(uploads, meta.id, meta.kind);
  const id = `E${Math.max(0, ...items.map((m) => Number(/^E(\d+)$/.exec(m.id)?.[1] ?? 0))) + 1}`;
  const ownDir = path.join(project.workDir, 'own'); await fs.mkdir(ownDir, { recursive: true });
  const file = path.join(ownDir, `${id}${path.extname(meta.name).toLowerCase() || (meta.kind === 'image' ? '.jpg' : '.mp4')}`);
  await fs.rm(file, { force: true }); await fs.link(source, file).catch(() => fs.copyFile(source, file));
  const media = await probe(file).catch(() => null);
  if (!media || (meta.kind !== 'image' && !(media.duration > 0.5)) || (meta.kind === 'audio' && !media.audioCodec)) return void res.status(400).json({ error: `${meta.name} could not be read. Try a JPG photo, an MP4 / MOV clip or an MP3 / M4A sound.` });
  const item: EditorMedia = { id, kind: meta.kind, file, name: meta.name.slice(0, 80), ...(meta.kind !== 'image' ? { seconds: Math.round(media.duration * 1000) / 1000 } : {}), width: media.width, height: media.height, ...(meta.kind === 'video' ? { hasAudio: Boolean(media.audioCodec) } : {}) };
  await atomicWriteJson(path.join(project.workDir, 'auto', EDITOR_MEDIA), { items: [...items, item] });
  res.json({ item: { id, kind: item.kind, name: item.name, ...(item.seconds ? { seconds: item.seconds } : {}), hasAudio: item.kind === 'video' ? item.hasAudio !== false : item.kind === 'audio', url: mediaUrl(project, id) } });
}));

app.get('/api/projects/:id/auto/editor', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const why = await reelEditBlock(project, job);
  if (why || !job) return void res.json({ editable: false, why });
  const words = project.transcript!.words; const index = new Map(words.map((word, i) => [word.id, i]));
  const { ranges } = await editedRanges(project); const speed = editSpeed(job);
  const record = await autopilotRecordFor(project.id); const slot = record ? postMoment(record) : null;
  const common = {
    editable: true, version: job.finishedAt, previewUrl: madePreviewUrl(project, job), seconds: madeReel(job).seconds, speed, outro: (job.outroSeconds ?? 0) + (job.coverSeconds ?? 0), clipEdits: clipEditActive(job) ? job.clipEdit!.clips : 0,
    words: words.map(({ id, text, start, end }) => ({ id, text, start, end })),
    play: ranges.map(({ words: span, start, end }) => ({ words: span, start, end })), editFailed: job.editFailed,
    // planTrial: the mentor planned it as a trial reel (the Save screen's switch starts off); otherwise an edit posts it as a normal reel.
    ...(record && slot ? { slot: { at: slot.toISOString(), planTrial: Boolean(record.trial), kept: Boolean(record.kept) } } : {}),
  };
  if (job.options.hybrid) {
    // AI reels: the whole narration is the reel; lines cut before stay in auto/hybrid-cut.json. Its moments (face,
    // pictures, stick scenes) show on the timeline to look at; they are swapped in Change pictures.
    const autoDir = path.join(project.workDir, 'auto'); const hybrid = (await loadHybridPlan(autoDir))!;
    const flags = await hybridCutFlags(autoDir, words) ?? words.map(() => true);
    const spans = keepSpans(words, flags, project.media.duration);
    const pieces = cutPieces(spans, hybrid.segments.map((seg) => seg.start).filter((t) => t > 0));
    const moments = hybrid.segments.flatMap((seg) => {
      const inside = words.flatMap((word, i) => (word.start < seg.end && word.end > seg.start ? [i] : []));
      if (!inside.length) return [];
      const shown = remapMoment(seg.start, seg.end, pieces)[0];
      const title = seg.kind === 'talking' ? 'AI face' : seg.kind === 'stick' ? 'Stick scene' : seg.kind === 'own' ? (seg.ownVideo ? 'Your clip' : 'Your photo') : seg.label || 'Picture';
      return [{ id: seg.id, title, kind: seg.kind, first: inside[0], last: inside[inside.length - 1], on: true, locked: true,
        image: shown ? `/api/projects/${encodeURIComponent(project.id)}/auto/editor/frame?from=reel&at=${(((shown[0] + shown[1]) / 2) / speed).toFixed(1)}` : '',
        ...(shown ? { at: shown[0] / speed, end: shown[1] / speed } : {}) }];
    });
    return void res.json({ ...common, ai: true, canAdd: true, keep: flagsToIndexRanges(flags), pictures: moments, sourceFrames: false });
  }
  const plan = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const placed = new Map((JSON.parse(await fs.readFile(path.join(project.workDir, 'auto', 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')).scenes as Array<{ id: string; start: number; end: number }>).map((scene) => [scene.id, scene]));
  const pictures = (job.options.broll ? plan?.scenes ?? [] : []).filter((scene) => scene.imageStatus === 'ready' && index.has(scene.startWordId)).map((scene) => {
    const at = placed.get(scene.id);
    return { id: scene.id, title: scene.title, first: index.get(scene.startWordId)!, last: index.get(scene.endWordId) ?? index.get(scene.startWordId)!, on: scene.enabled !== false,
      image: `/api/projects/${encodeURIComponent(project.id)}/broll/scenes/${encodeURIComponent(scene.id)}/image?v=${encodeURIComponent(scene.generatedAt ?? '')}`,
      ...(at ? { at: at.start / speed, end: at.end / speed } : {}) };
  });
  // Pictures can be added where the reel has B-roll; a reel made without pictures has no picture step to make them.
  const canAdd = Boolean(job.options.broll && plan);
  res.json({ ...common, canAdd, ...(canAdd ? {} : { addWhy: 'This reel was made without pictures, so pictures cannot be added here.' }),
    keep: flagsToIndexRanges(keptFlags(words, project.edl!.keepRanges)), pictures, sourceFrames: Boolean(project.proxyPath || projectClips(project).length <= 1) });
}));

// One small frame of the reel (from=reel, reel seconds) or of her recording (from=source, recording seconds) for the timeline.
const editorFrameQueue = { running: 0, waiting: [] as Array<() => void> };
async function editorFrameSlot<T>(work: () => Promise<T>) {
  if (editorFrameQueue.running >= 2) await new Promise<void>((resolve) => editorFrameQueue.waiting.push(resolve));
  editorFrameQueue.running += 1;
  try { return await work(); } finally { editorFrameQueue.running -= 1; editorFrameQueue.waiting.shift()?.(); }
}
app.get('/api/projects/:id/auto/editor/frame', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const from = req.query.from === 'source' ? 'source' : 'reel'; const at = Math.max(0, Math.round(Number(req.query.at) * 10) / 10);
  if (!Number.isFinite(at)) return void res.status(400).json({ error: 'Which second?' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const made = job?.outputPath ? madeReel(job).output : undefined;
  const media = req.query.from === 'media' ? (await loadPhoneEditMedia(project)).find((m) => m.id === String(req.query.media ?? '') && m.kind !== 'audio') : undefined;
  const input = req.query.from === 'media' ? media?.file
    : from === 'reel' ? made && await fs.stat(previewPathFor(made)).then(() => previewPathFor(made), () => made)
    : project.proxyPath ?? (projectClips(project).length <= 1 ? project.sourcePath : undefined);
  if (!input) return void res.status(404).json({ error: 'No video for that frame.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  const dir = path.join(project.workDir, 'auto', 'editor-frames'); await fs.mkdir(dir, { recursive: true });
  const tag = createHash('sha1').update(`${input}:${at}`).digest('hex').slice(0, 16); const file = path.join(dir, `${req.query.from === 'media' ? 'media' : from}-${tag}.jpg`);
  if (!(await fs.stat(file).catch(() => null))?.size) {
    // a photo has no seconds to seek in (FFmpeg writes nothing for -ss on a JPEG); a clip's last frame is the furthest
    const seekArgs = media?.kind === 'image' ? [] : ['-ss', String(media?.seconds ? Math.min(at, Math.max(0, media.seconds - 0.1)) : at)];
    await editorFrameSlot(() => run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', ...seekArgs, '-i', input, '-frames:v', '1', '-vf', 'scale=180:-2', '-q:v', '6', `${file}.part.jpg`], undefined, 30_000));
    if (!(await fs.stat(`${file}.part.jpg`).catch(() => null))) return void res.status(404).json({ error: 'No frame there.' });
    await fs.rename(`${file}.part.jpg`, file);
  }
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file);
}));

app.post('/api/projects/:id/auto/editor', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const why = await reelEditBlock(project, job);
  if (why || !job) return void res.status(409).json({ error: why ?? 'This reel is not finished.' });
  if (Number(req.body?.version) !== job.finishedAt) return void res.status(409).json({ error: 'This reel changed since you opened the editor. Open it again.' });
  const words = project.transcript!.words; const ai = Boolean(job.options.hybrid); const autoDir = path.join(project.workDir, 'auto');
  // AI reels: the cut so far (all words when none); the whole narration is the ranges to start from.
  const before: KeepRange[] = ai
    ? flagsToIndexRanges(await hybridCutFlags(autoDir, words) ?? words.map(() => true)).map(([a, b]) => ({ startWordId: words[a].id, endWordId: words[b].id, reason: 'Narration' }))
    : project.edl!.keepRanges;
  const check = checkKeep(words, before, req.body?.keep);
  if (!check.ok) return void res.status(400).json({ error: check.error });
  if (ai && keepSpans(words, keptFlags(words, check.keepRanges), project.media.duration).length > 40) return void res.status(400).json({ error: 'Too many small cuts. Cut whole lines instead of single words here and there.' });
  const plan = ai ? null : await loadBrollPlan(project.workDir);
  const pictures = Object.entries(checkPictures(plan?.scenes.map((scene) => scene.id) ?? [], req.body?.pictures))
    .filter(([id, on]) => (plan!.scenes.find((scene) => scene.id === id)!.enabled !== false) !== on);
  const fixes = checkTexts(words, req.body?.texts);
  if (!fixes.ok) return void res.status(400).json({ error: fixes.error });
  const media = await loadPhoneEditMedia(project);
  const added = checkAdds(words, req.body?.adds, media.filter((m) => m.kind !== 'audio').map((m) => m.id));
  if (!added.ok) return void res.status(400).json({ error: added.error });
  const kept = keptFlags(words, check.keepRanges);
  if (added.adds.some((add) => !kept.slice(add.first, add.last + 1).some(Boolean))) return void res.status(400).json({ error: 'A picture is added on a line that is cut. Put the line back or take the picture off.' });
  if (added.adds.length && !ai && !(job.options.broll && plan)) return void res.status(400).json({ error: 'This reel was made without pictures, so pictures cannot be added here.' });
  const fixCount = Object.keys(fixes.texts).length;
  if (!check.changed && !pictures.length && !fixCount && !added.adds.length) return void res.status(400).json({ error: 'Nothing was changed.' });
  const by = userOf(res)?.username;
  // Pictures added inside AI moments: the moments are split first, so a line on the AI face is refused before anything changes.
  const hybridPlan = ai && added.adds.length ? await loadHybridPlan(autoDir) : null;
  let hybridSegments = hybridPlan?.segments; const newMoments: Array<{ id: string; add: EditAdd }> = [];
  for (const [k, add] of added.adds.entries()) {
    if (!hybridSegments) break;
    const end = words[add.last + 1]?.start ?? project.media.duration;
    const split = splitMoment(hybridSegments, words[add.first].start, end, `add-${Date.now().toString(36)}-${k + 1}`);
    if ('error' in split) return void res.status(400).json({ error: `"${words.slice(add.first, add.last + 1).map((w) => w.text).join(' ').slice(0, 40)}": ${split.error}` });
    hybridSegments = split.segments; newMoments.push({ id: split.id, add });
  }
  await saveReelEditBackup(project, job);
  if (fixCount) { // spelling fixes go into the transcript, which the captions (and AI split-screen subtitles) are made from
    for (const [i, text] of Object.entries(fixes.texts)) words[Number(i)].text = text;
    const saved = await fs.readFile(path.join(project.workDir, 'transcript.json'), 'utf8').then((t) => JSON.parse(t) as Record<string, unknown>, () => ({}));
    await atomicWriteJson(path.join(project.workDir, 'transcript.json'), { ...saved, ...project.transcript, words }); await touchProject(project);
  }
  const remakeStages: AutoStageId[] = []; let longClips: OwnMedia[] = [];
  if (hybridPlan && newMoments.length) { // AI reels: the new moments get her photo or clip, or a new AI picture, like Change pictures
    hybridPlan.segments = hybridSegments!;
    // a new moment starts blank: with no words from her, its AI picture is made from its own line, not the old moment's prompt
    for (const { id } of newMoments) { const seg = hybridPlan.segments.find((item) => item.id === id); if (seg) Object.assign(seg, { prompt: undefined, label: undefined, picture: undefined }); }
    const own = job.options.hybrid!.own ?? [];
    for (const { add } of newMoments) {
      const item = add.mediaId ? media.find((m) => m.id === add.mediaId) : undefined;
      if (item && item.kind !== 'audio' && !own.some((m) => m.id === item.id)) own.push({ id: item.id, kind: item.kind, file: item.file, name: item.name, note: '', ...(item.seconds ? { seconds: item.seconds } : {}), width: item.width, height: item.height });
    }
    job.options.hybrid!.own = own;
    const names = [...new Set([...protectedNames(directorNotesPrompt(await loadDirectorNotes(project.workDir))), ...(hybridPlan.realNames ?? [])])];
    const result = applyBeatChanges(hybridPlan, newMoments.map(({ id, add }) => ({ id, to: add.to, ...(add.note ? { note: add.note } : {}), ...(add.mediaId ? { ownId: add.mediaId } : {}) })), own,
      { words: words.map(({ text, start, end }) => ({ text, start, end })), dir: autoDir, names });
    await Promise.all(result.remove.filter((file) => path.resolve(file).startsWith(path.resolve(autoDir) + path.sep)).map((file) => fs.rm(file, { force: true })));
    hybridPlan.remake = result.done.map((c) => c.id); longClips = result.longClips;
    await saveHybridPlan(autoDir, hybridPlan); remakeStages.push('hybrid-make');
  }
  if (ai) await atomicWriteJson(path.join(autoDir, HYBRID_CUT), { keep: check.keepRanges, narration: narrationMark(words), at: new Date().toISOString(), by });
  else {
    project.edl = { ...project.edl!, keepRanges: check.keepRanges, notes: [...(project.edl!.notes ?? []).filter((note) => note !== EDIT_NOTE), EDIT_NOTE] };
    await atomicWriteJson(path.join(project.workDir, 'edl.json'), project.edl); await touchProject(project);
  }
  if (plan && pictures.length) for (const [id, on] of pictures) plan.scenes.find((scene) => scene.id === id)!.enabled = on;
  if (plan && added.adds.length) { // camera reels: new B-roll on those lines; a picture already there makes way
    const settings = await resolvedSettings(); const modes = plan.scenes.map((scene) => scene.visualMode).filter(Boolean);
    const mode = modes.sort((a, b) => modes.filter((m) => m === b).length - modes.filter((m) => m === a).length)[0] ?? 'hyperreal-clinical';
    for (const [k, add] of added.adds.entries()) {
      const first = words[add.first]; const last = words[add.last]; const line = words.slice(add.first, add.last + 1).map((w) => w.text).join(' ');
      for (const scene of plan.scenes) if (scene.enabled !== false && scene.sourceStart < last.end - 0.05 && scene.sourceEnd > first.start + 0.05) scene.enabled = false;
      const id = `add-${Date.now().toString(36)}-${k + 1}`; const item = add.mediaId ? media.find((m) => m.id === add.mediaId) : undefined;
      const scene: BrollScene = { id, title: (add.note || line).slice(0, 60), startWordId: first.id, endWordId: last.id, sourceStart: first.start, sourceEnd: last.end, narration: line,
        visualIntent: add.note || line, shotType: item ? 'own' : 'added', imagePrompt: `A picture for this line of the reel: "${line}".${add.note ? ` It must show: ${add.note}.` : ''}`, enabled: true, visualMode: mode, imageStatus: 'none' };
      if (item?.kind === 'image') {
        const out = path.join(project.workDir, 'own', `${id}.jpg`);
        await normalizeImage(item.file, out, 'portrait' === plan.orientation ? '9:16' : '16:9', settings.ffmpegBin, false);
        Object.assign(scene, { imageFile: out, imageStatus: 'ready', provider: 'manual', generatedAt: new Date().toISOString() });
      } else if (item?.kind === 'video') {
        const clipEnd = Math.min(item.seconds ?? 0, Math.max(2, last.end - first.start + 0.6), 15);
        const cut = await cutOwnVideoPart(settings.ffmpegBin!, { id: item.id, file: item.file, name: item.name, note: '', seconds: item.seconds ?? 0 },
          { videoId: item.id, clipStart: 0, clipEnd, startWordId: first.id, endWordId: last.id, shows: item.name }, path.join(project.workDir, 'auto', 'own-videos'));
        Object.assign(scene, { imageFile: cut.still, imageStatus: 'ready', provider: 'manual', own: { video: cut.clip, seconds: cut.seconds, from: item.id } });
      } else remakeStages.push('broll-images');
      plan.scenes.push(scene);
    }
    plan.scenes.sort((a, b) => a.sourceStart - b.sourceStart);
  }
  if (plan && (pictures.length || added.adds.length)) { await saveBrollPlan(project.workDir, plan); brollPlans.set(project.id, plan); }
  // An automatic reel waiting for its slot: a person checked it, so it posts as the Save screen said.
  const record = await autopilotRecordFor(project.id);
  if (record) await saveAutopilot({ ...record, checked: { at: new Date().toISOString(), by, normal: req.body?.normal !== false } });
  // Made again from the cutting step; the post caption, hashtags and cover text stay (only a new cover frame is picked).
  const text = job.package?.caption ? { caption: job.package.caption, hashtags: job.package.hashtags, lines: job.package.lines, label: job.package.label, badges: job.package.badges } : undefined;
  if (!resetStagesFrom(job, 'edit')) return void res.status(400).json({ error: 'This reel cannot be cut again.' });
  if (remakeStages.length) resetStages(job, [...new Set(remakeStages)]); // the new pictures are made first
  Object.assign(job, { keepPackageText: text, editing: { at: Date.now(), by } });
  await persistAutoJob(project, job);
  if (longClips.length) { // a long clip: Gemini picks the seconds of it that show the line, as in Change pictures
    const settings = await resolvedSettings();
    await pickOwnClipStarts({ segments: hybridPlan!.segments, own: longClips, words: words.map(({ text, start, end }) => ({ text, start, end })), ffmpegBin: settings.ffmpegBin!, geminiApiKey: settings.geminiApiKey, model: settings.geminiSttModel || 'gemini-3.8-flash', workDir: autoDir })
      .then(() => saveHybridPlan(autoDir, hybridPlan!)).catch((error) => console.error(`[edit ${project.id}] clip moments:`, error));
  }
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[edit ${project.id}] by ${by ?? '?'}: ${check.removed} words cut, ${check.added} put back, ${pictures.length} picture${pictures.length === 1 ? '' : 's'} switched, ${added.adds.length} added, ${fixCount} word${fixCount === 1 ? '' : 's'} fixed${record ? `; autopilot ${record.id} posts as ${req.body?.normal !== false ? 'normal' : 'trial'}` : ''}`);
  res.json(jobView(res, job));
}));

// ---- "Edit video" → Clips (server/reel-clips.ts): the made reel on a clip timeline, rendered from the made reel.
const CLIP_EDIT_DIR = (project: Project) => path.join(project.workDir, 'auto', 'clip-edit');
const CLIP_TIMELINE = (project: Project) => path.join(CLIP_EDIT_DIR(project), 'timeline.json');
/** Clip edits being rendered now, by project id (in this process: one left over from before a restart is not running). */
const clipRuns = new Set<string>();
/**
 * The phone editor previews a light copy of the made reel: 540p with a keyframe every 10 frames, so a jump to any clip is
 * quick. The reel's own preview has a keyframe only every few seconds, and a phone decodes from the last one on each seek
 * (owner, 2026-12-17: the preview lagged and showed the wrong frames). Made once per made reel, the first time the editor opens.
 */
const clipProxyPath = (project: Project, output: string) => path.join(CLIP_EDIT_DIR(project), `proxy-${path.basename(output, path.extname(output))}.mp4`);
const clipProxyRuns = new Map<string, Promise<void>>();
async function clipProxy(project: Project, output: string): Promise<'ready' | 'making'> {
  const file = clipProxyPath(project, output);
  if ((await fs.stat(file).catch(() => null))?.size) return 'ready';
  if (!clipProxyRuns.has(file)) {
    const settings = await resolvedSettings();
    const making = (async () => {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await cpuWork('clip edit', 1, () => run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', '-i', output, '-vf', 'scale=540:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27',
        '-g', '10', '-keyint_min', '10', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', `${file}.part.mp4`], undefined, 600_000), { lane: 'now' });
      await fs.rename(`${file}.part.mp4`, file);
      // copies of earlier made reels are not needed any more
      for (const name of await fs.readdir(path.dirname(file)).catch(() => [] as string[])) if (name.startsWith('proxy-') && name !== path.basename(file)) await fs.rm(path.join(path.dirname(file), name), { force: true });
    })().catch((error) => { console.warn(`[clips ${project.id}] editing copy: ${error instanceof Error ? error.message : error}`); return fs.rm(`${file}.part.mp4`, { force: true }); })
      .finally(() => clipProxyRuns.delete(file));
    clipProxyRuns.set(file, making);
  }
  return 'making';
}
const clipEditActive = (job: AutoJob) => Boolean(job.clipEdit && job.outputPath && job.clipEdit.output === job.outputPath);
/** The reel as made (before clip edits): what the Words editor, Change pictures and owner tools work on. */
const madeReel = (job: AutoJob) => (clipEditActive(job) ? job.clipEdit!.base : { output: job.outputPath!, seconds: job.finalSeconds! });
/** The phone preview of the reel as made. */
function madePreviewUrl(project: Project, job: AutoJob) {
  if (!clipEditActive(job)) return job.previewUrl;
  const url = downloadUrlFor(project, previewPathFor(job.clipEdit!.base.output)) ?? downloadUrlFor(project, job.clipEdit!.base.output);
  return url ? `${url}?inline=1` : undefined;
}
type SavedClipTimeline = { timeline: ClipTimeline; base: { output: string; seconds: number }; at: number };
const loadClipTimeline = (project: Project) => fs.readFile(CLIP_TIMELINE(project), 'utf8').then((text) => JSON.parse(text) as SavedClipTimeline, () => null);
/** Why the reel's clips cannot be edited now; null when they can (every kind of reel, as long as the made video is here). */
async function clipEditBlock(project: Project, job: AutoJob | null) {
  if (!job) return 'This reel is not finished.';
  if (job.state === 'running' || job.state === 'review') return 'This reel is being made. Edit it when it is ready.';
  if (job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return 'This reel is not finished.';
  if (clipRuns.has(project.id)) return 'Your last edit is still being saved. Open it again in a minute or two.';
  if (job.speeding || effectsRuns.has(project.id)) return 'This reel is being changed now. Try again in a minute or two.';
  if (project.postedAt) return 'It is already posted. Instagram does not let a posted reel be changed.';
  const sent = (status?: string) => Boolean(status && !['failed', 'draft', 'cancelled'].includes(status));
  if (sent(project.instagramPost?.status)) return project.instagramPost!.status === 'scheduled' ? 'It is scheduled on Instagram. Cancel the schedule first, then edit it.' : 'It is already on its way to Instagram.';
  if (sent(project.youtubePost?.status)) return 'It is already scheduled or posted on YouTube.';
  if (project.mediaCleanedAt && !(await bringBackReelMedia(project))) return 'Its working files were cleared to save space and are not in R2, so it cannot be made again.';
  if (!(await fs.stat(madeReel(job).output).catch(() => null))) return 'The reel\'s video is missing. Make it again to edit it.';
  return null;
}
/** A clip edit whose reel was made again meanwhile is forgotten (its files go). */
async function settleClipEdit(project: Project, job: AutoJob) {
  if (!job.clipEdit || clipEditActive(job)) return;
  const stale = job.clipEdit; job.clipEdit = undefined; await persistAutoJob(project, job);
  for (const file of [stale.output, previewPathFor(stale.output)]) if (file !== job.outputPath) await fs.rm(file, { force: true });
  await fs.rm(CLIP_TIMELINE(project), { force: true });
}
/** Where the made reel's pictures change (reel seconds): its B-roll, shots and AI moments, else what FFmpeg sees. */
async function reelCutPoints(project: Project, job: AutoJob, base: { output: string; seconds: number }) {
  const cache = path.join(CLIP_EDIT_DIR(project), 'cuts.json');
  const saved = await fs.readFile(cache, 'utf8').then((text) => JSON.parse(text) as { output: string; seconds: number; cuts: number[] }, () => null);
  if (saved?.output === base.output && saved.seconds === base.seconds) return saved.cuts;
  const autoDir = path.join(project.workDir, 'auto'); const speed = editSpeed(job); const points: number[] = [];
  const placed = JSON.parse(await fs.readFile(path.join(autoDir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ start: number; end: number }> };
  for (const scene of placed.scenes ?? []) points.push(scene.start / speed, scene.end / speed);
  const edit = await editedRanges(project).catch(() => null); let at = 0;
  for (const shot of edit?.shots ?? []) { at += shot.end - shot.start; points.push(at / speed); }
  if (job.options.hybrid) for (const visual of await hybridVisuals(project).catch(() => undefined) ?? []) points.push(visual.start / speed, visual.end / speed);
  if (points.length < 2) { // montages and reels without plans: the picture changes FFmpeg finds
    const settings = await resolvedSettings(); const preview = previewPathFor(base.output);
    const input = (await fs.stat(preview).catch(() => null))?.size ? preview : base.output;
    const found = await run(settings.ffmpegBin!, ['-hide_banner', '-v', 'info', '-t', String(base.seconds), '-i', input, '-an', '-vf', "scale=144:-2,select='gt(scene,0.3)',showinfo", '-f', 'null', '-'], undefined, 120_000)
      .then(({ stderr }) => [...stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])), () => [] as number[]);
    points.push(...found);
  }
  const cuts = [...new Set(points.filter((t) => Number.isFinite(t) && t > 0 && t < base.seconds).map((t) => Math.round(t * 30) / 30))].sort((a, b) => a - b);
  await fs.mkdir(CLIP_EDIT_DIR(project), { recursive: true }); await atomicWriteJson(cache, { output: base.output, seconds: base.seconds, cuts });
  return cuts;
}
/** Her photos, clips and sounds for the editor (and the checks: kind, length, sound). */
async function clipMedia(project: Project) {
  const items = await loadPhoneEditMedia(project);
  return { items, map: new Map<string, ClipMediaInfo>(items.map((m) => [m.id, { kind: m.kind, seconds: m.seconds, hasAudio: m.kind === 'video' ? m.hasAudio !== false : m.kind === 'audio' }])) };
}
const mediaUrl = (project: Project, id: string) => `/api/projects/${encodeURIComponent(project.id)}/auto/editor/media/${encodeURIComponent(id)}`;

app.get('/api/projects/:id/auto/clips', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (job) await settleClipEdit(project, job);
  const why = await clipEditBlock(project, job);
  if (why || !job) return void res.json({ editable: false, why });
  const base = madeReel(job); const autoDir = path.join(project.workDir, 'auto'); const speed = editSpeed(job);
  const info = await probe(base.output); const preview = previewPathFor(base.output);
  const proxy = await clipProxy(project, base.output);
  const url = proxy === 'ready' ? `/api/projects/${encodeURIComponent(project.id)}/auto/clips/proxy?v=${encodeURIComponent(path.basename(base.output))}`
    : downloadUrlFor(project, (await fs.stat(preview).catch(() => null))?.size ? preview : base.output);
  const edited = JSON.parse(await fs.readFile(path.join(autoDir, 'edited-words.json'), 'utf8').catch(() => '{"words":[]}')) as { words?: CaptionWordIn[] };
  const words = (edited.words ?? []).map((w) => ({ text: w.text, start: Math.round((w.start / speed) * 1000) / 1000, end: Math.round((w.end / speed) * 1000) / 1000 })).filter((w) => w.start < base.seconds);
  const saved = clipEditActive(job) ? await loadClipTimeline(project) : null;
  const { items } = await clipMedia(project);
  const record = await autopilotRecordFor(project.id); const slot = record ? postMoment(record) : null;
  const lineWhy = await reelEditBlock(project, job);
  res.json({
    editable: true, version: job.finishedAt, clipVersion: job.clipEdit?.at ?? 0, failed: job.clipFailed,
    reel: { url: url ? (proxy === 'ready' ? url : `${url}?inline=1`) : undefined, preparing: proxy === 'making' || undefined, seconds: base.seconds, tail: Math.max(0, Math.round((info.duration - base.seconds) * 1000) / 1000) },
    cuts: await reelCutPoints(project, job, base), words, timeline: saved?.base.output === base.output ? saved.timeline : null,
    media: items.map((m) => ({ id: m.id, kind: m.kind, name: m.name, seconds: m.seconds, hasAudio: m.kind === 'video' ? m.hasAudio !== false : m.kind === 'audio', url: mediaUrl(project, m.id) })),
    lines: !lineWhy, lineWhy: lineWhy ?? undefined, ai: Boolean(job.options.hybrid),
    ...(record && slot ? { slot: { at: slot.toISOString(), planTrial: Boolean(record.trial), kept: Boolean(record.kept) } } : {}),
  });
}));
// The reel's music bed ('bed' in a clip timeline), for the editor's preview.
app.get('/api/projects/:id/auto/clips/proxy', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  const file = job?.outputPath ? clipProxyPath(project, madeReel(job).output) : '';
  if (!file || !(await fs.stat(file).catch(() => null))) return void res.status(404).json({ error: 'Not ready yet.' });
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(file);
}));
/** The reel's own scored music as one file (as loud as the old loop, which the editor's volume was made for); the loop when it has none. */
async function reelMusicFile(project: Project, ffmpegBin: string) {
  const dir = path.join(project.workDir, 'auto'); const plan = JSON.parse(await fs.readFile(soundPlanPath(dir), 'utf8').catch(() => 'null')) as ReelSoundPlan | null; if (!plan?.bed) return REEL_MUSIC;
  const file = path.join(dir, `reel-music-${createHash('sha1').update(JSON.stringify(plan.bed)).digest('hex').slice(0, 10)}.m4a`); if ((await fs.stat(file).catch(() => null))?.size) return file;
  try {
    await drawMusicBed({ ffmpegBin, bed: { ...plan.bed, silences: [] }, duration: plan.duration, levelDb: -23, output: `${file}.wav` });
    await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', `${file}.wav`, '-c:a', 'aac', '-b:a', '160k', `${file}.part.m4a`], undefined, 120_000); await fs.rename(`${file}.part.m4a`, file); return file;
  } catch (error) { console.error(`[music] ${project.id}: the editor plays the old loop:`, error); return REEL_MUSIC; } finally { await fs.rm(`${file}.wav`, { force: true }); }
}
app.get('/api/projects/:id/auto/clips/music', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  res.setHeader('Cache-Control', 'private, max-age=600'); res.sendFile(await reelMusicFile(project, (await resolvedSettings()).ffmpegBin || 'ffmpeg'));
}));
app.get('/api/editor/music-bed', (_req, res) => { res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(REEL_MUSIC); });
// Her photos, clips and sounds, played in the editor's preview.
app.get('/api/projects/:id/auto/editor/media/:mediaId', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const item = (await loadPhoneEditMedia(project)).find((m) => m.id === routeParam(req.params.mediaId));
  if (!item || !(await fs.stat(item.file).catch(() => null))) return void res.status(404).json({ error: 'That photo or clip is gone. Add it again.' });
  res.setHeader('Cache-Control', 'private, max-age=86400'); res.sendFile(item.file);
}));

/** Clip edits are waited for: their FFmpeg runs go in the shared CPU queue's quick lane (like exports). */
const clipWork = <T>(cost: number | 'all', fn: () => Promise<T>) => cpuWork('clip edit', cost, fn, { lane: 'now' });
/** Make one segment (cached by what it shows): the clip at 1080×1920, 30 fps, with its sound; captions when asked. */
async function clipSegment(project: Project, clip: TimelineClip, input: { file: string; hasAudio: boolean }, size: [number, number], log: (line: string) => void) {
  const settings = await resolvedSettings(); const dir = path.join(CLIP_EDIT_DIR(project), 'segments'); await fs.mkdir(dir, { recursive: true });
  const stat = await fs.stat(input.file);
  const { id: _id, transition: _t, ...shown } = clip;
  const tag = createHash('sha1').update(JSON.stringify({ v: 1, shown, file: input.file, size: stat.size, mtime: stat.mtimeMs, W: size[0], H: size[1] })).digest('hex').slice(0, 20);
  const file = path.join(dir, `${tag}.mp4`);
  if ((await fs.stat(file).catch(() => null))?.size) return file;
  const plain = clip.captions ? path.join(dir, `${tag}-plain.mp4`) : file;
  await clipWork(1, () => run(settings.ffmpegBin!, segmentArgs(clip, input, size[0], size[1], `${plain}.part.mp4`), undefined, 900_000));
  await fs.rename(`${plain}.part.mp4`, plain);
  if (clip.captions) {
    // her talk in the clip, captioned in the reel's style (the same caption renderer and glass card as the reel)
    try {
      const wav = path.join(dir, `${tag}.wav`);
      await run(settings.ffmpegBin!, ['-hide_banner', '-v', 'error', '-y', '-i', plain, '-vn', '-ac', '1', '-ar', '16000', wav], undefined, 120_000);
      const heard = await transcribeAudio(wav, { provider: settings.sttProvider, ffmpegBin: settings.ffmpegBin!, workDir: dir, geminiApiKey: settings.geminiApiKey, geminiModel: settings.geminiSttModel, elevenLabsApiKey: settings.elevenLabsApiKey, onNote: log });
      await fs.rm(wav, { force: true });
      const length = clipLength(clip);
      if (heard.words.length) {
        const python = await resolvePythonBin(); if (!python) throw new Error('Python was not found');
        const captions = await renderCaptionLayer({ look: packLook(await projectPack(project)), phrases: buildCaptionPhrases(heard.words.map(({ text, start, end }) => ({ text, start, end })), length), duration: length, outputPath: path.join(dir, `${tag}-captions.txt`), chromeBin: await detectChromeBin(), workDir: dir });
        const plan = path.join(dir, `${tag}-plan.json`); await fs.writeFile(plan, '{"scenes":[]}');
        const composed = path.join(dir, `${tag}-captioned.mp4`);
        await clipWork('all', () => runPython(python, AUTO_COMPOSITE_SCRIPT, [plain, plan, path.join(dir, `${tag}-broll`), captions, String(Math.round(size[1] * 0.651)), '-', composed, String(size[0]), String(size[1])]));
        // back to the segment format (the joins copy or cross-fade segments of one format)
        await clipWork(1, () => run(settings.ffmpegBin!, segmentArgs({ ...clip, id: 'c', src: 'reel', kind: 'video', from: 0, to: length, speed: 1, volume: 1, look: undefined, adjust: undefined, zoom: undefined, flip: undefined, rotate: undefined, fit: undefined, captions: undefined }, { file: composed, hasAudio: true }, size[0], size[1], `${file}.part.mp4`), undefined, 900_000));
        await fs.rename(`${file}.part.mp4`, file);
        for (const extra of [composed, plan, captions, `${captions.replace(/\.txt$/, '')}-frames`, path.join(dir, `${tag}-broll`)]) await fs.rm(extra, { recursive: true, force: true });
        log(`captions on a clip of yours: ${heard.words.length} words`);
      } else { await fs.rename(plain, file); log('no talk heard in a clip of yours, so no captions'); }
    } catch (error) { // the clip still goes in, without captions
      log(`captions on a clip of yours failed (it goes in without them): ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`);
      if (!(await fs.stat(file).catch(() => null))) await fs.rename(plain, file);
    }
    await fs.rm(plain, { force: true });
  }
  return file;
}
/** Render a clip timeline from the made reel; returns the new reel (with its phone preview) and its talk length. */
async function renderClipEdit(project: Project, base: { output: string; seconds: number }, timeline: ClipTimeline, log: (line: string) => void) {
  const settings = await resolvedSettings(); const ffmpegBin = settings.ffmpegBin!;
  const info = await probe(base.output); const size: [number, number] = [Math.round((info.width || 1080) / 2) * 2, Math.round((info.height || 1920) / 2) * 2];
  const { items } = await clipMedia(project); const byId = new Map(items.map((m) => [m.id, m]));
  const inputOf = (src: string) => {
    if (src === 'reel') return { file: base.output, hasAudio: Boolean(info.audioCodec) };
    const item = byId.get(src); if (!item) throw new Error('One of your clips or photos is missing. Add it again.');
    return { file: item.file, hasAudio: item.kind === 'video' && item.hasAudio !== false };
  };
  const runs = mergeRuns(timeline.clips); // untouched neighbours render as one piece
  const { lengths } = layoutClips(runs);
  const segments: string[] = new Array(runs.length);
  let done = 0; let next = 0;
  const worker = async () => {
    while (next < runs.length) {
      const i = next++; const clip = runs[i];
      segments[i] = await clipSegment(project, clip, inputOf(clip.src), size, log);
      done += 1; log(`piece ${done} of ${runs.length} ready`);
    }
  };
  await Promise.all([worker(), worker()]); // two at a time
  const tailSeconds = info.duration - base.seconds;
  const tail = tailSeconds > 0.05 ? await clipSegment(project, { id: 'tail', src: 'reel', kind: 'video', from: base.seconds, to: info.duration, speed: 1, volume: 1 }, inputOf('reel'), size, log) : null;
  const tailLength = tail ? Math.round(tailSeconds * 30) / 30 : 0;
  const output = await freshExportPath(project, 'clips-auto-reel.mp4'); const part = `${output}.part.mp4`;
  const transitions = runs.map((clip, i) => (clip.transition && transitionSeconds(runs, i) > 0 ? { kind: clip.transition.kind, seconds: transitionSeconds(runs, i) } : null));
  const plain = !timeline.texts.length && !timeline.overlays.length && !timeline.music.length && transitions.every((t) => !t);
  let talkSeconds: number;
  try {
    if (plain) { // cuts only: the segments are joined as they are (seconds, not minutes)
      const list = path.join(CLIP_EDIT_DIR(project), 'join.txt');
      await fs.writeFile(list, [...segments, ...(tail ? [tail] : [])].map((file) => `file '${file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
      await clipWork(1, () => run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', part], undefined, 900_000));
      talkSeconds = Math.round(lengths.reduce((sum, n) => sum + Math.round(n * 30) / 30, 0) * 1000) / 1000;
    } else {
      const assFile = timeline.texts.length ? path.join(CLIP_EDIT_DIR(project), 'texts.ass') : null;
      if (assFile) await fs.writeFile(assFile, textsAss(timeline.texts, size[0], size[1]));
      const overlays = timeline.overlays.map((o) => ({ ...o, ...inputOf(o.src) }));
      const reelMusic = timeline.music.some((m) => m.src === 'bed') ? await reelMusicFile(project, ffmpegBin) : REEL_MUSIC;
      const music = timeline.music.map((m) => ({ ...m, file: m.src === 'bed' ? reelMusic : inputOf(m.src).file }));
      log(`joining ${segments.length} pieces${transitions.filter(Boolean).length ? ` with ${transitions.filter(Boolean).length} transitions` : ''}${timeline.texts.length ? `, ${timeline.texts.length} texts` : ''}${overlays.length ? `, ${overlays.length} overlays` : ''}${music.length ? ', music' : ''}…`);
      const joined = joinArgs({ segments: segments.map((file, i) => ({ file, length: Math.round(lengths[i] * 30) / 30 })), transitions: transitions.slice(0, -1), tail: tail ? { file: tail, length: tailLength } : null,
        overlays, music, assFile, W: size[0], H: size[1], output: part, escape: (file) => file.replace(/[\\:',[\]]/g, (m) => `\\${m}`) });
      await clipWork('all', () => run(ffmpegBin, joined.args, undefined, 1_800_000));
      talkSeconds = joined.talkSeconds;
    }
    await fs.rename(part, output);
  } catch (error) { await fs.rm(part, { force: true }); throw error; }
  const preview = previewPathFor(output);
  await clipWork(1, () => makePreviewVideo(ffmpegBin, output, `${preview}.part.mp4`)).then(() => fs.rename(`${preview}.part.mp4`, preview)).catch((error) => log(`preview: ${error instanceof Error ? error.message : error}`));
  // segments this timeline does not use go (the cache stays small); the ones it uses make the next save quicker
  const keep = new Set([...segments, ...(tail ? [tail] : [])].map((file) => path.basename(file)));
  const segDir = path.join(CLIP_EDIT_DIR(project), 'segments');
  for (const name of await fs.readdir(segDir).catch(() => [] as string[])) if (!keep.has(name)) await fs.rm(path.join(segDir, name), { recursive: true, force: true });
  return { output, talkSeconds };
}
/**
 * Save a clip edit in the background: the reel keeps pointing at what it was until the new one is ready (an automatic
 * reel waits for it at its slot). A failed render leaves the reel as it was.
 */
function startClipRender(project: Project, job: AutoJob, timeline: ClipTimeline, base: { output: string; seconds: number }, by: string | undefined, checked: boolean) {
  const log = (line: string) => console.log(`[clips ${project.id}] ${line}`);
  clipRuns.add(project.id); job.clipping = { at: Date.now(), by }; job.clipFailed = undefined;
  const started = Date.now();
  return (async () => {
    await persistAutoJob(project, job);
    try {
      const { output, talkSeconds } = await renderClipEdit(project, base, timeline, log);
      if (job.state !== 'completed' || madeReel(job).output !== base.output) { // the reel changed meanwhile: this edit is for the old one
        for (const file of [output, previewPathFor(output)]) await fs.rm(file, { force: true });
        throw new Error('The reel changed while your edit was being saved. Edit it again.');
      }
      const old = clipEditActive(job) ? job.clipEdit!.output : null;
      await atomicWriteJson(CLIP_TIMELINE(project), { timeline, base, at: Date.now() } satisfies SavedClipTimeline);
      await pointReelAt(project, job, output, talkSeconds);
      job.clipEdit = { base, output, seconds: talkSeconds, at: Date.now(), by, clips: timeline.clips.length };
      if (old && old !== output) for (const file of [old, previewPathFor(old)]) await fs.rm(file, { force: true });
      log(`saved in ${Math.round((Date.now() - started) / 1000)} s: ${timeline.clips.length} clips, ${talkSeconds.toFixed(1)} s → ${output}`);
      void notify(projectWorkspaceId(project), { title: 'Your edit is saved', body: `${project.name}: the edited reel is ready.`, url: `/#reel-${project.id}`, tag: `reel-${project.id}` });
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      job.clipFailed = why.slice(0, 300); log(`failed: ${why.slice(0, 500)}`);
      if (checked) { const record = await autopilotRecordFor(project.id); if (record?.checked) { const { checked: _c, ...rest } = record; await saveAutopilot(rest as AutopilotRecord); } }
      void notify(projectWorkspaceId(project), { title: 'Your edit could not be saved', body: `${project.name}: the reel is as it was before your edit.`, url: `/#reel-${project.id}`, tag: `reel-${project.id}` });
    } finally {
      job.clipping = undefined; clipRuns.delete(project.id); await persistAutoJob(project, job);
    }
  })();
}
/** Back to the reel as made (clip edits off). */
async function dropClipEdit(project: Project, job: AutoJob) {
  if (!clipEditActive(job)) return;
  const edit = job.clipEdit!;
  await pointReelAt(project, job, edit.base.output, edit.base.seconds); job.clipEdit = undefined;
  await persistAutoJob(project, job);
  for (const file of [edit.output, previewPathFor(edit.output)]) await fs.rm(file, { force: true });
  await fs.rm(CLIP_TIMELINE(project), { force: true });
}
/**
 * Music, speed, cover, ending and effect changes work on the reel as made; a clip edit on it is taken off first and
 * put on the new reel again afterwards (in the background; its times follow a speed change). If the reel's length
 * changed in another way, the clip edit is dropped and the phone says so.
 */
async function aroundClipEdit<T>(project: Project, job: AutoJob, work: () => Promise<T>, speedChange = false): Promise<T> {
  if (!clipEditActive(job)) return work();
  const edit = job.clipEdit!; const saved = await loadClipTimeline(project);
  await pointReelAt(project, job, edit.base.output, edit.base.seconds); job.clipEdit = undefined; await persistAutoJob(project, job);
  try { return await work(); }
  finally {
    const now = job.outputPath && job.finalSeconds ? { output: job.outputPath, seconds: job.finalSeconds } : null;
    const factor = now ? now.seconds / edit.base.seconds : 0;
    if (now && now.output === edit.base.output && (await fs.stat(edit.output).catch(() => null))) { // nothing changed: the edited reel again
      await pointReelAt(project, job, edit.output, edit.seconds); job.clipEdit = edit; await persistAutoJob(project, job);
    } else {
      for (const file of [edit.output, previewPathFor(edit.output)]) await fs.rm(file, { force: true });
      if (now && saved && job.state === 'completed' && (speedChange || Math.abs(factor - 1) < 0.004)) {
        const check = checkTimeline(scaleTimeline(saved.timeline, factor), { reelSeconds: now.seconds, media: (await clipMedia(project)).map });
        if (check.ok) { console.log(`[clips ${project.id}] putting the clip edit on the changed reel (×${factor.toFixed(3)})`); void startClipRender(project, job, check.timeline, now, edit.by, false); }
        else { job.clipFailed = `Your clip edits were taken off: ${check.error}`; await persistAutoJob(project, job); }
      } else if (saved) { job.clipFailed = 'The reel changed, so your clip edits were taken off. Edit it again.'; await persistAutoJob(project, job); }
    }
  }
}

app.post('/api/projects/:id/auto/clips', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!(await canEditVideo(res, project))) return void res.status(403).json({ error: 'Edit video is not switched on for this account.' });
  const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (job) await settleClipEdit(project, job);
  const why = await clipEditBlock(project, job);
  if (why || !job) return void res.status(409).json({ error: why ?? 'This reel is not finished.' });
  if (Number(req.body?.version) !== job.finishedAt || Number(req.body?.clipVersion ?? 0) !== (job.clipEdit?.at ?? 0)) return void res.status(409).json({ error: 'This reel changed since you opened the editor. Open it again.' });
  const by = userOf(res)?.username; const base = madeReel(job);
  const record = await autopilotRecordFor(project.id);
  const untouched = req.body?.reset === true;
  const check = untouched ? null : checkTimeline(req.body?.timeline, { reelSeconds: base.seconds, media: (await clipMedia(project)).map });
  if (check && !check.ok) return void res.status(400).json({ error: check.error });
  if (untouched || (check?.ok && isUntouched(check.timeline, base.seconds))) { // back to the reel as made
    if (!clipEditActive(job)) return void res.status(400).json({ error: 'Nothing was changed.' });
    await dropClipEdit(project, job); job.clipFailed = undefined; await persistAutoJob(project, job);
    console.log(`[clips ${project.id}] by ${by ?? '?'}: clip edits taken off`);
    return void res.json(jobView(res, job));
  }
  const timeline = (check as { ok: true; timeline: ClipTimeline }).timeline;
  // An automatic reel waiting for its slot: a person checked it, so it posts as the Save screen said.
  if (record) await saveAutopilot({ ...record, checked: { at: new Date().toISOString(), by, normal: req.body?.normal !== false } });
  void startClipRender(project, job, timeline, base, by, Boolean(record));
  console.log(`[clips ${project.id}] by ${by ?? '?'}: ${timeline.clips.length} clips, ${timeline.texts.length} texts, ${timeline.overlays.length} overlays, ${timeline.music.length} music${record ? `; autopilot ${record.id} posts as ${req.body?.normal !== false ? 'normal' : 'trial'}` : ''}`);
  res.status(202).json(jobView(res, job));
}));

/**
 * Re-edit a camera reel as "face + pictures" (owner, 2026-12-10: "edit it like the face + audio reel"): her checked talk
 * is kept (no new transcript check); the director, pictures, cut, motion, captions and package are made again.
 */
app.post('/api/projects/:id/auto/face-style', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id));
  if (!isAdmin(res) && !(await workspaceFor(projectWorkspaceId(project))).redoSteps) return void res.status(403).json({ error: 'Redoing steps is not switched on for this account.' });
  if ((await projectUsageContext(project)).profile !== 'in-house') return void res.status(400).json({ error: 'Face + pictures reels are made with Codex pictures, which this account does not use.' });
  const live = autoJobs.get(project.id);
  if (live && ['running', 'review'].includes(live.state)) return void res.status(409).json({ error: 'This reel is still being made. Wait for it or stop it first.' });
  const job = live ?? await loadAutoJob(project);
  if (!job || job.options.montage || (job.options.hybrid && !job.options.cameraFace)) return void res.status(400).json({ error: 'Only reels made from your camera recording can be edited this way.' });
  if (!project.edl?.keepRanges?.length) return void res.status(409).json({ error: 'This reel has no checked talk yet.' });
  job.options = { ...job.options, hybrid: cameraFaceSwitches(req.body), cameraFace: true, broll: false, cutaways: undefined, imageProvider: 'chatgpt' };
  // Her clips and photos from the first edit stay in it (as her own media for the director).
  const pictures = (await loadDirectorNotes(project.workDir))?.pictures ?? [];
  const own: OwnMedia[] = pictures.map((p) => ({ id: p.id, kind: p.kind === 'video' ? 'video' : 'image', file: p.file, name: p.name, note: p.note ?? '', ...(p.seconds ? { seconds: p.seconds } : {}) }));
  if (own.length) job.options.hybrid!.own = own;
  const again = new Set<AutoStageId>(['hybrid-plan', 'hybrid-make', 'edit', 'motion', 'captions', 'compose', 'package']);
  const off = new Set<AutoStageId>(['broll-plan', 'broll-images', 'cutaway-plan', 'cutaways']);
  for (const [id, label] of AUTO_STAGES) {
    let item = job.stages.find((s) => s.id === id);
    if (!item && (again.has(id) || off.has(id))) { item = { id, label, state: 'pending' }; job.stages.splice(AUTO_STAGES.findIndex(([x]) => x === id), 0, item); }
    if (!item) continue;
    if (off.has(id)) Object.assign(item, { state: 'skipped', detail: undefined });
    else if (again.has(id) && !(id === 'captions' && !job.options.captions)) Object.assign(item, { state: 'pending', detail: undefined, seconds: undefined });
  }
  const order = AUTO_STAGES.map(([id]) => id); job.stages.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // A new director plan: never reuse an earlier plan's face clips (their beat ids repeat). Its pictures are not deleted:
  // the director step files them in the reel's picture library and reuses them (server/picture-library.ts).
  for (const name of ['hybrid-talking', 'hybrid-parts', 'hybrid-stick.mp4', 'hybrid-stick.json']) await fs.rm(path.join(project.workDir, 'auto', name), { recursive: true, force: true });
  const text = job.package?.caption ? { caption: job.package.caption, hashtags: job.package.hashtags, lines: job.package.lines, label: job.package.label, badges: job.package.badges } : undefined;
  Object.assign(job, { state: 'running', error: undefined, stopRequested: undefined, package: undefined, keepPackageText: text });
  await persistAutoJob(project, job);
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[reel ${project.id}] re-edit as face + pictures`);
  res.json(jobView(res, job));
}));
/* ---------- "Tell us what to change" (owner, 2026-12-04): a comment on a finished reel → the smallest remake (server/reel-feedback.ts) ---------- */
async function finishedReelFor(res: express.Response, project: Project) {
  if (!(await canRedoScenes(res, project))) { res.status(403).json({ error: 'Changing a finished reel is not switched on for this account.' }); return null; }
  const live = autoJobs.get(project.id);
  if (live && ['running', 'review'].includes(live.state)) { res.status(409).json({ error: 'This reel is still being made. Wait for it to finish first.' }); return null; }
  const job = live ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed') { res.status(409).json({ error: 'You can ask for changes once the reel is finished.' }); return null; }
  return job;
}
const feedbackSteps = (job: AutoJob) => FEEDBACK_STEPS.map(([id]) => id).filter((id) => job.stages.some((s) => s.id === id && s.state !== 'skipped'));
app.post('/api/projects/:id/auto/feedback', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const job = await finishedReelFor(res, project); if (!job) return;
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 2000) : '';
  if (!comment) return void res.status(400).json({ error: 'Write what you would like to change.' });
  const settings = await resolvedSettings(); const autoDir = path.join(project.workDir, 'auto');
  const list = await reelScenes(project);
  const cut = await loadCutawayPlan(autoDir); const pics = brollPlans.get(project.id) ?? await loadBrollPlan(project.workDir);
  const scenes = list.map((scene) => {
    const beat = cut?.beats.find((b) => b.id === scene.id); const pic = pics?.scenes.find((p) => p.id === scene.id);
    return { ...scene, shows: beat ? (beat.kind === 'pixar' ? beat.frame : `stick scene: ${beat.why ?? ''}`) : pic ? `${pic.title}. ${pic.visualIntent}` : undefined };
  });
  const words = JSON.parse(await fs.readFile(path.join(autoDir, 'edited-words.json'), 'utf8').catch(() => '{"words":[]}')).words as Array<{ text: string; start: number; end: number }>;
  const motion = await loadReelMotion(project.workDir).catch(() => null) as { hook?: { line?: string; ribbon?: string }; graphics?: Array<{ title?: string }> } | null;
  const directorNotes = (await loadDirectorNotes(project.workDir))?.notes || undefined; const usage = await projectUsageContext(project);
  const plan = await runWithUsage({ ...usage, task: 'feedback' }, () => planFeedback({ textConfig: settings, choice: stepText(settings, 'reel-feedback'), workDir: project.workDir, comment, scenes, words, steps: feedbackSteps(job),
    hook: [motion?.hook?.line, motion?.hook?.ribbon].filter(Boolean).join(' / ') || undefined, titles: (motion?.graphics ?? []).map((g) => g.title ?? '').filter(Boolean),
    directorNotes }));
  console.log(`[reel ${project.id}] feedback plan: ${plan.scenes.map((c) => `${c.sceneId}=${c.action}`).join(', ') || 'no scenes'}${plan.from ? `; from ${plan.from}` : ''}`);
  res.json(plan);
}));
app.post('/api/projects/:id/auto/feedback/apply', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const job = await finishedReelFor(res, project); if (!job) return;
  const plan = await loadFeedbackPlan(project.workDir);
  if (!plan || Date.now() - plan.createdAt > 6 * 3600_000) return void res.status(409).json({ error: 'Write your comment again: that plan is old.' });
  if (!plan.scenes.length && !plan.from) return void res.status(400).json({ error: 'There is nothing to remake for that comment.' });
  // The comment joins the director notes, so every planner that runs again follows it.
  const director = await loadDirectorNotes(project.workDir) ?? { notes: '', pictures: [] };
  await saveDirectorNotes(project.workDir, { ...director, notes: withFeedbackNote(director.notes, plan) });
  job.feedback = [plan.comment, plan.fromNote].filter(Boolean).join('\n').slice(0, 1500);
  const known = new Map((await reelScenes(project)).map((scene) => [scene.id, scene]));
  const changes = plan.scenes.filter((c) => known.has(c.sceneId)).map((c) => ({ id: c.sceneId, action: c.action, note: c.note }));
  const stages = changes.length ? await applySceneChanges(project, changes, known) : new Set<AutoStageId>();
  const order = AUTO_STAGES.map(([id]) => id);
  if (plan.from) { // that step and every later one; the scene changes above are kept (they run inside those steps)
    if (!resetStagesFrom(job, plan.from)) return void res.status(400).json({ error: 'This reel does not have that step.' });
    for (const id of stages) if (order.indexOf(id) < order.indexOf(plan.from)) resetStages(job, [id]);
    if (order.indexOf(plan.from) <= order.indexOf('broll-plan')) brollPlans.delete(project.id);
    // The reel directed again for her comment: its pictures are all made new (the comment is why they were redone).
    if (plan.from === 'hybrid-plan') job.freshPictures = true;
  } else if (!resetStages(job, [...stages])) return void res.status(400).json({ error: 'This reel has nothing to remake.' });
  await persistAutoJob(project, job);
  await fs.rename(feedbackFile(project.workDir), path.join(project.workDir, 'auto', `feedback-applied-${Date.now()}.json`)).catch(() => undefined);
  startAutoRun(project, job, await projectUsageContext(project));
  console.log(`[reel ${project.id}] feedback applied: ${changes.map((c) => `${c.id}=${c.action}`).join(', ')}${plan.from ? `; from ${plan.from}` : ''}`);
  res.json(job);
}));
app.post('/api/projects/:id/auto/review', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id); const resolve = reviewWaiters.get(project.id);
  if (!job || job.state !== 'review' || !resolve) return void res.status(409).json({ error: 'This reel is not waiting for a review.' });
  if (req.body?.action === 'reorder') {
    const clipIds: string[] = Array.isArray(req.body?.clipIds) ? req.body.clipIds.map(String) : []; const current = projectClips(project).map((clip) => clip.id);
    if (clipIds.length !== current.length || new Set(clipIds).size !== current.length || current.some((id) => !clipIds.includes(id))) return void res.status(400).json({ error: 'The clip order must contain every clip once.' });
    resolve({ action: 'reorder', clipIds }); return void res.json({ ok: true });
  }
  const action = req.body?.action === 'redo' ? 'redo' : 'continue';
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 4000) : '';
  if (action === 'redo' && !notes) return void res.status(400).json({ error: 'Write what the AI should keep or remove.' });
  const keepRanges = Array.isArray(req.body?.keepRanges) ? req.body.keepRanges : undefined;
  if (keepRanges) validateEdl(project.transcript!.words, { keepRanges }); // throws a clear error before resuming
  if (action === 'continue' && req.body?.director) await saveDirectorFromBody(project, req.body.director);
  resolve({ action, notes, keepRanges }); res.json({ ok: true });
}));
// Owner: plan the motion & sound again and redo only the final step of a finished reel (cut, captions, pictures and
// cover are kept). Runs in the background (a few minutes); the reel switches to the new video when it is done.
const effectsRuns = new Set<string>();
app.post('/api/projects/:id/auto/effects', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (effectsRuns.has(project.id)) return void res.status(409).json({ error: 'Already redoing the effects for this reel.' });
  const settings = await resolvedSettings(); const python = await resolvePythonBin();
  if (!settings.ffmpegBin || !python) throw new Error('FFmpeg or Python was not found');
  if (clipRuns.has(project.id)) return void res.status(409).json({ error: 'A clip edit is being saved for this reel.' });
  effectsRuns.add(project.id); res.status(202).json({ ok: true });
  const keepSpeed = job.speed ?? (job.builtSpeed ? 1 : await defaultReelSpeed(projectWorkspaceId(project))); // put back after the remake
  const made = madeReel(job); // a clip edit is taken off for the remake and put on the new reel again (aroundClipEdit)
  const previous = [made.output, previewPathFor(made.output), ...(job.speedBase ? [job.speedBase.output, previewPathFor(job.speedBase.output)] : [])];
  const duration = job.speedBase?.seconds ?? made.seconds; const replan = req.body?.replan !== false; const recaption = req.body?.captions === true; const makeCover = req.body?.cover === true;
  const voice = req.body?.voice === 'isolate' || req.body?.voice === 'plain' ? req.body.voice as 'isolate' | 'plain' : undefined; // DeepFilterNet-cleaned voice, or back to the plain one
  const coverStyle = isCoverStyle(req.body?.coverStyle) ? req.body.coverStyle as CoverStyle : undefined; // side | split | post (default: the clinic's)
  void runWithUsage(await projectUsageContext(project), () => aroundClipEdit(project, job, async () => {
    const started = Date.now(); const log = (detail: string) => console.log(`[effects ${project.id}] ${detail}`);
    try {
      await heldFilesBack(project, job); // base.mp4 and the voice tracks, if a render computer still has them
      const scenes = brollScenesIn(await loadBrollPlan(project.workDir));
      const autoDir = path.join(project.workDir, 'auto');
      if (voice === 'isolate') await withTask('voice', () => isolateReelVoice({ ffmpegBin: settings.ffmpegBin!, autoDir, log }));
      if (voice === 'plain' && !(await restorePlainVoice(autoDir))) log('this reel has no plain voice saved; keeping the current one');
      if (voice) await muxBase(settings.ffmpegBin!, autoDir, true);
      if (makeCover) { // design the cover in ChatGPT (from the clinic's example posts and logo), then add it to the end
        const request = await coverRequestForReel(project, coverStyle, log);
        if (!request) throw new Error('This clinic has no cover references yet (brands/<account>/cover-refs).');
        log(`cover headline: ${request.prompt.split('\n').filter((line) => line.startsWith('  Line')).join(' / ')}`);
        const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cover-picture'), workDir: project.workDir, requests: [request], onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
        if (!made.length) throw new Error(`Codex and ChatGPT made no cover: ${made.lastMessage.slice(0, 300)} (log: ${made.logPath})`);
        await normalizeImage(request.outputPath, coverFile(project.workDir), '9:16', settings.ffmpegBin, true);
        job.options.thumbnail = true;
      }
      if (replan || !(await loadReelMotion(project.workDir))) await withTask('motion', () => planMotionForReel(project, job, scenes, duration));
      const { release } = await renderPool.acquire('hub', { label: `${project.name} · effects` });
      const captionFile = path.join(project.workDir, 'auto', 'captions-glass.txt');
      // A cleaned reel brought back from R2 has its caption list but not the images (not kept in R2): drawn again too.
      if (recaption || (await fs.stat(captionFile).then(() => true, () => false) && !(await captionsReady(captionFile)))) { // draw the captions again (after a change to the caption look or phrasing)
        const editedWords = JSON.parse(await fs.readFile(path.join(project.workDir, 'auto', 'edited-words.json'), 'utf8')).words as CaptionWordIn[];
        await renderCaptionLayer({ look: packLook(await projectPack(project)), phrases: buildCaptionPhrases(editedWords, duration), duration, outputPath: captionFile, chromeBin: await detectChromeBin(), workDir: path.join(project.workDir, 'auto') });
        log('captions drawn again');
      }
      const captioned = await fs.stat(captionFile).then(() => true, () => false);
      try { await withTask('compose', () => composeReel(project, job, { python, ffmpegBin: settings.ffmpegBin!, scenes, duration, captioned, note: log })); }
      finally { release(); }
      if (makeCover && job.package) await renderPackageThumbnail(project, job.package, { preferCover: true }).catch((error) => console.error(`[effects ${project.id}] thumbnail:`, error));
      job.speed = undefined; job.speedBase = undefined; // a new 1x reel, then the speed it had (or the default) again
      await persistAutoJob(project, job);
      for (const file of previous) if (file !== job.outputPath && file !== previewPathFor(job.outputPath!)) await fs.rm(file, { force: true });
      await applyDefaultSpeed(project, job, keepSpeed);
      log(`done in ${Math.round((Date.now() - started) / 1000)} s → ${job.outputPath}`);
    } catch (error) { console.error(`[effects ${project.id}] failed:`, error); }
    finally { effectsRuns.delete(project.id); }
  }));
}));
/**
 * Speed of a finished reel (owner, 2026-12-03): 1, 1.05, 1.1, 1.15 or 1.2. Always made from the 1x reel (job.speedBase), so
 * changing it again never stacks; 1 goes back to the original files. The picture is sped up and the sound is mixed again
 * from auto/sound-plan.json at the new times: only the voice is sped up (pitch kept), effects and music play at their own
 * speed, so hits stay sharp and on their moment (stretching the whole mix smeared them). Reels without a saved plan
 * get it worked out again from the motion plan; if that fails the old way (whole mix stretched) is used.
 */
/** The account's reel speed (owner console → customer → Reel speed; Ananthu 1.15x, others 1x unless changed). */
const defaultReelSpeed = async (workspaceId: string | undefined) => workspaceReelSpeed(await workspaceFor(workspaceId));
function pointReelAt(project: Project, job: AutoJob, output: string, seconds: number) {
  return (async () => {
    job.outputPath = output; job.finalSeconds = seconds; job.downloadUrl = downloadUrlFor(project, output);
    const preview = previewPathFor(output); const url = (await fs.stat(preview).catch(() => null))?.size ? downloadUrlFor(project, preview) : undefined;
    job.previewUrl = url ? `${url}?inline=1` : job.downloadUrl ? `${job.downloadUrl}?inline=1` : undefined;
  })();
}
/** Back to the 1x reel: the faster files are deleted (they are made again from the 1x reel when asked). */
async function resetReelSpeed(project: Project, job: AutoJob) {
  const base = job.speedBase; if (!base) return;
  const sped = job.outputPath;
  await pointReelAt(project, job, base.output, base.seconds); job.speed = undefined; job.speedBase = undefined;
  if (sped && sped !== base.output) for (const file of [sped, previewPathFor(sped)]) await fs.rm(file, { force: true });
  await persistAutoJob(project, job);
}
/** The sound effects as the motion plan times them on the 1x reel (for reels mixed before sound-plan.json existed). */
async function timedSoundsFor(project: Project, job: AutoJob, talkSeconds: number) {
  const plan = await loadReelMotion(project.workDir); if (!plan || !project.transcript) return undefined;
  const { ranges } = await editedRanges(project);
  const placed = JSON.parse(await fs.readFile(path.join(project.workDir, 'auto', 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ id: string; start: number; end: number; image?: string; video?: string }> };
  const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  const hybrid = job.options.hybrid ? await hybridVisuals(project) : undefined;
  return timeTheMotion(plan, project.transcript.words, ranges, placed.scenes, talkSeconds, { hybrid, viewerComment: await viewerCommentOf(project) }).sounds;
}
/** Make the reel `speed` times faster from its 1x files (waits until done). */
async function makeReelSpeed(project: Project, job: AutoJob, speed: number, ffmpegBin: string) {
  if (!job.outputPath || !job.finalSeconds) throw new Error('The reel is not finished yet.');
  const base = job.speedBase ?? { output: job.outputPath, seconds: job.finalSeconds };
  if (speed === 1) return resetReelSpeed(project, job);
  const current = job.outputPath; const dir = path.join(project.workDir, 'auto');
  job.speeding = speed; job.speedBase = base; await persistAutoJob(project, job);
  try {
    const tag = `x${Math.round(speed * 100)}`;
    // A new name every time (it was <1x name>x115-…, made again under the same name after a sound or ending change, so
    // phones kept a cached older copy of the faster reel). A published file never changes.
    const output = await freshExportPath(project, `${tag}-auto-reel.mp4`); const part = `${output}.part.mp4`;
    const encode = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30'];
    const remixed = await (async () => {
      const speech = path.join(dir, 'speech-master.wav');
      if (!(await fs.stat(speech).catch(() => null))) throw new Error('no speech-master.wav');
      let plan = JSON.parse(await fs.readFile(soundPlanPath(dir), 'utf8').catch(() => 'null')) as ReelSoundPlan | null;
      if (!plan) {
        const total = base.seconds + (job.outroSeconds ?? 0) + (job.coverSeconds ?? 0);
        plan = await reelSoundPlan(await soundInputsForReel(project, total, await timedSoundsFor(project, job, base.seconds)));
        await fs.writeFile(soundPlanPath(dir), JSON.stringify(plan));
      }
      const mix = path.join(dir, `sound-mix-${tag}.m4a`);
      await mixReelSound({ ffmpegBin, speech, ...scaleSoundPlan(plan, speed), output: mix, voiceTempo: speed, onlineSounds: (await resolvedSettings()).onlineSounds });
      await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', base.output, '-i', mix, '-filter_complex', `[0:v]setpts=PTS/${speed}[v]`, '-map', '[v]', '-map', '1:a',
        ...encode, '-c:a', 'copy', '-movflags', '+faststart', part], undefined, 900_000);
      await fs.rm(mix, { force: true });
      return true;
    })().catch((error) => { console.error(`[speed ${project.id}] mixing the sound again failed, stretching the whole mix instead:`, error); return false; });
    if (!remixed) await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', base.output, '-filter_complex', `[0:v]setpts=PTS/${speed}[v];[0:a]atempo=${speed}[a]`, '-map', '[v]', '-map', '[a]',
      ...encode, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', part], undefined, 900_000);
    await fs.rename(part, output);
    const preview = previewPathFor(output);
    await makePreviewVideo(ffmpegBin, output, `${preview}.part.mp4`).then(() => fs.rename(`${preview}.part.mp4`, preview)).catch((error) => console.error(`[speed ${project.id}] preview:`, error));
    await pointReelAt(project, job, output, Math.round(base.seconds / speed * 1000) / 1000); job.speed = speed;
    if (current !== base.output && current !== output) for (const file of [current, previewPathFor(current)]) await fs.rm(file, { force: true });
  } finally { job.speeding = undefined; await persistAutoJob(project, job); }
}
/**
 * Changes that rebuild a finished reel's ending, cover or sound work on the 1x reel (their timings are 1x); the speed
 * the reel had is put back afterwards.
 */
async function atNormalSpeed<T>(project: Project, job: AutoJob, work: () => Promise<T>): Promise<T> {
  return aroundClipEdit(project, job, () => atNormalSpeedNow(project, job, work));
}
async function atNormalSpeedNow<T>(project: Project, job: AutoJob, work: () => Promise<T>): Promise<T> {
  const speed = job.speed;
  await resetReelSpeed(project, job);
  const result = await work();
  if (speed && speed !== 1) {
    const settings = await resolvedSettings();
    await makeReelSpeed(project, job, speed, settings.ffmpegBin!).catch((error) => console.error(`[speed ${project.id}] putting ${speed}x back failed:`, error));
  }
  return result;
}
/** A copy of a published 1x reel (and its preview) under a new name, to change its sound without touching the published file. */
async function freshCopyOf(project: Project, reel: string) {
  const output = await freshExportPath(project, 'auto-reel.mp4');
  await fs.copyFile(reel, output);
  const preview = previewPathFor(reel);
  if ((await fs.stat(preview).catch(() => null))?.size) await fs.copyFile(preview, previewPathFor(output));
  return output;
}
/** Points the job at a fresh copy of its reel (the old files go: nothing links to them any more). */
async function moveToFreshCopy(project: Project, job: AutoJob) {
  const old = job.outputPath!; const output = await freshCopyOf(project, old);
  await pointReelAt(project, job, output, job.finalSeconds!);
  for (const file of [old, previewPathFor(old)]) await fs.rm(file, { force: true });
}
/** A new reel (or one made again) gets the default speed. */
async function applyDefaultSpeed(project: Project, job: AutoJob, wanted?: number) {
  const speed = wanted ?? await defaultReelSpeed(projectWorkspaceId(project));
  if (speed === 1 || job.builtSpeed || job.speedBase || !job.outputPath || !job.finalSeconds) return;
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) return;
  await makeReelSpeed(project, job, speed, settings.ffmpegBin).catch((error) => console.error(`[speed ${project.id}] default ${speed}x failed:`, error));
}
app.post('/api/projects/:id/auto/speed', route(async (req, res) => {
  // Members too (owner, 2026-12-03: chips were invisible on the account login); the gate keeps them to their own reels.
  const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (job.speeding) return void res.status(409).json({ error: 'Already changing the speed of this reel.' });
  if (effectsRuns.has(project.id)) return void res.status(409).json({ error: 'Already changing this reel.' });
  const speed = reelSpeedValue(req.body?.speed);
  if (!speed) return void res.status(400).json({ error: `Speed must be one of ${REEL_SPEEDS.join(', ')}.` });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  if (clipRuns.has(project.id)) return void res.status(409).json({ error: 'Your edit is still being saved. Change the speed in a minute or two.' });
  if (speed === 1) { await aroundClipEdit(project, job, () => resetReelSpeed(project, job), true); return void res.json(jobView(res, job)); }
  job.speeding = speed; // the phone sees it straight away
  res.status(202).json(jobView(res, job));
  void aroundClipEdit(project, job, () => makeReelSpeed(project, job, speed, settings.ffmpegBin!), true).catch((error) => console.error(`[speed ${project.id}] failed:`, error));
}));
// Owner: add music and sound effects to a reel that was finished without them (sound only, no re-render).
app.post('/api/projects/:id/auto/sound', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const job = await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  res.json(await atNormalSpeed(project, job, async () => {
    await moveToFreshCopy(project, job);
    // The reel's planned sounds (saved plan, else the motion plan), not the simple fixed set; stick sounds are added on top.
    const saved = JSON.parse(await fs.readFile(soundPlanPath(path.join(project.workDir, 'auto')), 'utf8').catch(() => 'null')) as ReelSoundPlan | null;
    const cues = saved?.cues ?? await timedSoundsFor(project, job, job.finalSeconds!);
    const done = await soundForReel(project, settings.ffmpegBin!, job.finalSeconds! + (job.outroSeconds ?? 0) + (job.coverSeconds ?? 0), job.outputPath!, cues, undefined, true); await persistAutoJob(project, job); return done;
  }));
}));
/**
 * Fix the ending of a finished reel without rendering it again (reel-ending.ts; user, 2026-11-29): her closing line runs
 * on to where her voice really stops, only the last seconds of the picture are encoded again (copied up to the last
 * keyframe before the caricature), and the sound is mixed again with her closing line louder and music under it.
 */
async function fixReelEnding(project: Project, job: AutoJob, log: (line: string) => void) {
  const settings = await resolvedSettings(); const ffmpegBin = settings.ffmpegBin!;
  const dir = path.join(project.workDir, 'auto'); const words = project.transcript!.words; const [W, H] = reelSize(project);
  const edit = await editedRanges(project) as { ranges: Array<EditRange & { clip: number }>; shots: Array<{ start: number; end: number; clip: number; zoom?: number; tail?: number }> };
  const clips = JSON.parse(await fs.readFile(path.join(dir, 'clips.json'), 'utf8')) as Array<{ path: string; start: number; end: number; audio?: string; color?: string }>;
  const motionFile = path.join(dir, 'motion.json');
  const motion = JSON.parse(await fs.readFile(motionFile, 'utf8')) as { mascot?: { file: string; start: number; end: number; plateFrom?: number } | null };
  if (!motion.mascot) throw new Error('This reel has no caricature ending to fix (redo the effects instead).');
  const last = edit.ranges.at(-1)!; const clip = clips[last.clip]; const lastWord = words[last.words[1]]; const next = words[last.words[1] + 1];
  const end = await voiceEndAt(ffmpegBin, clip, lastWord.end, Math.min(next ? next.start + 0.05 : Infinity, lastWord.end + 0.8));
  const added = Math.round((end - last.end) * 1000) / 1000;
  const talk = (ranges: EditRange[]) => Math.round(ranges.reduce((sum, range) => sum + range.end - range.start, 0) * 1000) / 1000;
  if (added >= 0.03) {
    log(`her last line now ends at ${end.toFixed(2)} s in the recording (${added.toFixed(2)} s later)`);
    const before = talk(edit.ranges.slice(0, -1));
    const lastShot = edit.shots.at(-1)!;
    await extendSpeakerVideo({ ffmpegBin, autoDir: dir, clip, from: last.end, to: end, zoom: lastShot.zoom ?? 1, width: W, height: H });
    await rebuildRawVoice({ ffmpegBin, autoDir: dir, clip, before, from: last.start, to: end });
    last.end = end; if (Math.abs(lastShot.end - (end - added)) < 0.02) lastShot.end = end;
    await fs.writeFile(path.join(dir, 'edit.json'), JSON.stringify(edit, null, 1));
    if (!settings.voiceIsolation) throw new Error('Voice cleaning is off; fixing the ending needs it (the plain voice is mastered by the edit step).');
    await isolateReelVoice({ ffmpegBin, autoDir: dir, log });
    await muxBase(ffmpegBin, dir, true);
  } else log('her last line already ends where her voice stops; only the sound is mixed again');
  const duration = talk(edit.ranges);
  const editedWordsFile = path.join(dir, 'edited-words.json');
  const editedWords = JSON.parse(await fs.readFile(editedWordsFile, 'utf8')); editedWords.duration = duration; await fs.writeFile(editedWordsFile, JSON.stringify(editedWords));
  const placed = JSON.parse(await fs.readFile(path.join(dir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ id: string; start: number; end: number; image?: string; video?: string }> };
  const plan = await loadReelMotion(project.workDir); const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  const timed = plan ? timeTheMotion(plan, words, edit.ranges, placed.scenes, duration, { watermark: Boolean(theme.avatar || theme.logo) }) : undefined;
  const mascot = { ...motion.mascot, start: timed?.mascot?.start ?? motion.mascot.start, end: duration };
  const cover = job.coverSeconds ? coverFile(project.workDir) : null;
  // A published reel is never changed in place: phones may be downloading it. Sound-only changes go to a new file too.
  let output = job.outputPath!;
  const soundOnly = added < 0.03; const published = job.outputPath!;
  if (soundOnly) output = await freshCopyOf(project, published);
  if (added >= 0.03) {
    const plate = mascot.plateFrom ?? 1;
    const mascotFile = plate >= 1 ? mascot.file : `${mascot.file.replace(/\.[^.]+$/, '')}.noplate-${W}x${H}.mp4`;
    if (!(await fs.stat(mascotFile).catch(() => null))) throw new Error(`The caricature clip is missing (${mascotFile}); redo the effects instead.`);
    output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-auto-reel.mp4`);
    await patchReelEnd({ ffmpegBin, reel: job.outputPath!, output, mascotFile, mascotStart: mascot.start, talkEnd: duration, cover, coverSeconds: job.coverSeconds, width: W, height: H, log });
    await makePreviewVideo(ffmpegBin, output, `${previewPathFor(output)}.part.mp4`).then(() => fs.rename(`${previewPathFor(output)}.part.mp4`, previewPathFor(output)));
  }
  await fs.writeFile(motionFile, JSON.stringify({ ...motion, mascot }));
  const sound = await soundForReel(project, ffmpegBin, duration + (cover ? job.coverSeconds! : 0), output, timed?.sounds, mascot);
  job.finalSeconds = Math.round(duration * 10) / 10;
  job.outputPath = output; job.downloadUrl = downloadUrlFor(project, output); job.previewUrl = job.downloadUrl ? `${job.downloadUrl}?inline=1` : undefined;
  await addPhonePreview(project, job, ffmpegBin);
  await persistAutoJob(project, job);
  if (soundOnly) for (const file of [published, previewPathFor(published)]) await fs.rm(file, { force: true }); // replaced by the copy
  return { added, duration, output, ...sound };
}
/**
 * A finished reel gets the clinic's saved ending (brand-outro.ts) without rendering it again: her own closing follow
 * line (the last kept range, when it is that line) is taken out of the edit and the voice, the picture is copied up to
 * the last keyframe before the new talk end and only the rest is encoded (old picture, saved ending, cover), then the
 * sound is mixed again with the saved line. Edit files are updated so a later "redo the effects" gives the same reel.
 */
async function applySavedEnding(project: Project, job: AutoJob, log: (line: string) => void) {
  await heldFilesBack(project, job); // the shots and voice tracks, if a render computer still has them
  const settings = await resolvedSettings(); const ffmpegBin = settings.ffmpegBin!;
  const outro = await loadBrandOutro(projectWorkspaceId(project));
  if (!outro) throw new Error('This clinic has no saved ending yet (brands/<id>/outro).');
  const dir = path.join(project.workDir, 'auto'); const words = project.transcript!.words; const [W, H] = reelSize(project);
  const edit = await editedRanges(project) as { ranges: Array<EditRange & { clip: number }>; shots: Array<{ start: number; end: number; clip: number }> };
  const motionFile = path.join(dir, 'motion.json');
  const motion = JSON.parse(await fs.readFile(motionFile, 'utf8')) as Record<string, unknown> & { mascot?: { start: number; end: number } | null; outro?: unknown };
  if (motion.outro) throw new Error('This reel already ends with the saved ending.');
  const talk = (ranges: EditRange[]) => Math.round(ranges.reduce((sum, range) => sum + range.end - range.start, 0) * 1000) / 1000;
  // Her own follow line: the last kept range, when the reel's closing follow sentence starts in it.
  const last = edit.ranges.at(-1)!; const followAt = closingFollowAsk(words, edit.ranges);
  const dropLast = !outro.voiceless && followAt !== undefined && edit.ranges.length > 1 && followAt >= talk(edit.ranges.slice(0, -1)) - 0.01;
  const ranges = dropLast ? edit.ranges.slice(0, -1) : edit.ranges; const talkEnd = talk(ranges);
  if (dropLast) {
    log(`her own follow line (${words.slice(last.words[0], last.words[1] + 1).map((w) => w.text).join(' ')}) is taken out; the talk now ends at ${talkEnd.toFixed(2)} s`);
    // Speaker video: the shots of that range are left out (shots are joined without re-encoding).
    const shotsTxt = (await fs.readFile(path.join(dir, 'shots.txt'), 'utf8')).split('\n').filter((line) => line.startsWith('file ') && !line.includes('shot-end.mp4'));
    const keepShots = edit.shots.filter((shot) => !(shot.clip === last.clip && shot.start >= last.start - 1e-3 && shot.end <= last.end + 1e-3));
    if (shotsTxt.length !== edit.shots.length) throw new Error('The edit files do not match (shots.txt); redo the effects instead.');
    await fs.writeFile(path.join(dir, 'shots.txt'), shotsTxt.slice(0, keepShots.length).join('\n') + '\n');
    await run(ffmpegBin, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'shots.txt'), '-c', 'copy', path.join(dir, 'video.part.mp4')]);
    await fs.rename(path.join(dir, 'video.part.mp4'), path.join(dir, 'video.mp4'));
    for (const name of ['speech-raw.wav', 'speech-deepfilter.wav', 'speech-master-plain.wav', 'speech-master.wav']) await truncateWav(ffmpegBin, path.join(dir, name), talkEnd);
    await muxBase(ffmpegBin, dir, true);
    await fs.writeFile(path.join(dir, 'edit.json'), JSON.stringify({ ...edit, ranges, shots: keepShots }, null, 1));
    const editedWordsFile = path.join(dir, 'edited-words.json'); const editedWords = JSON.parse(await fs.readFile(editedWordsFile, 'utf8')) as { words: Array<{ start: number }>; duration: number };
    await fs.writeFile(editedWordsFile, JSON.stringify({ words: editedWords.words.filter((word) => word.start < talkEnd - 0.05), duration: talkEnd }));
  }
  const cover = job.coverSeconds ? coverFile(project.workDir) : null;
  const output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-auto-reel.mp4`);
  await appendOutroAt({ ffmpegBin, reel: job.outputPath!, output, talkEnd, outroVideo: outro.video, outroSeconds: outro.seconds, cover, coverSeconds: job.coverSeconds, width: W, height: H, log });
  await makePreviewVideo(ffmpegBin, output, `${previewPathFor(output)}.part.mp4`).then(() => fs.rename(`${previewPathFor(output)}.part.mp4`, previewPathFor(output)));
  await fs.writeFile(motionFile, JSON.stringify({ ...motion, mascot: null, outro: { video: outro.video, voice: outro.voice, start: talkEnd, seconds: outro.seconds } }));
  const placed = JSON.parse(await fs.readFile(path.join(dir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ id: string; start: number; end: number; image?: string; video?: string }> };
  const plan = await loadReelMotion(project.workDir); const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  const timed = plan ? timeTheMotion(plan, words, ranges, placed.scenes, talkEnd, { watermark: Boolean(theme.avatar || theme.logo) }) : undefined;
  const sound = await soundForReel(project, ffmpegBin, talkEnd + outro.seconds + (cover ? job.coverSeconds! : 0), output, timed?.sounds);
  job.finalSeconds = talkEnd; job.outroSeconds = outro.seconds;
  job.outputPath = output; job.downloadUrl = downloadUrlFor(project, output); job.previewUrl = job.downloadUrl ? `${job.downloadUrl}?inline=1` : undefined;
  await addPhonePreview(project, job, ffmpegBin);
  await persistAutoJob(project, job);
  return { talkEnd, droppedFollowLine: dropLast, output, ...sound };
}
/**
 * A finished reel without a cover gets one (user, 2026-11-29, reel IMG_9588): ChatGPT designs it from the narration
 * and the clinic's example posts (as "redo the effects" with cover), it becomes the post thumbnail, and it is added as
 * the reel's last second with only the end encoded again; the sound is mixed again for the longer reel.
 */
async function addCoverToReel(project: Project, job: AutoJob, log: (line: string) => void, remake = false, style?: CoverStyle, thumbnailOnly = false) {
  const settings = await resolvedSettings(); const ffmpegBin = settings.ffmpegBin!;
  const cover = coverFile(project.workDir);
  // Cover image only (user, 2026-11-30): a new cover to set on Instagram (also for posted reels); the video is not touched.
  if (thumbnailOnly) {
    const backup = path.join(project.workDir, 'auto', 'before-face-cover');
    if (await fs.stat(cover).then(() => true, () => false)) { await fs.mkdir(backup, { recursive: true }); await fs.copyFile(cover, path.join(backup, `cover-${Date.now()}.png`)); }
    const request = await coverRequestForReel(project, style, log);
    if (!request) throw new Error('This clinic has no cover references yet (brands/<account>/cover-refs).');
    log(`cover headline: ${request.prompt.split('\n').filter((line) => /^\s+Line/.test(line)).join(' / ')}`);
    const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cover-picture'), workDir: project.workDir, requests: [request], onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
    if (!made.length) throw new Error(`Codex and ChatGPT made no cover: ${made.lastMessage.slice(0, 300)} (log: ${made.logPath})`);
    await normalizeImage(request.outputPath, cover, '9:16', settings.ffmpegBin, true);
    if (!job.package) throw new Error('This reel has no cover/caption package yet.');
    await renderPackageThumbnail(project, job.package, { preferCover: true });
    await persistAutoJob(project, job);
    return { output: job.package.thumbnailPath, thumbnail: job.package.thumbnailPath };
  }
  // A reel that already ends with a cover can get a new one (remake): the old last second is cut off and the new one added.
  if (job.coverSeconds && !remake) throw new Error('This reel already ends with a cover.');
  if (remake || !(await fs.stat(cover).then((stat) => stat.size > 0, () => false))) {
    const request = await coverRequestForReel(project, style, log);
    if (!request) throw new Error('This clinic has no cover references yet (brands/<account>/cover-refs).');
    log(`cover headline: ${request.prompt.split('\n').filter((line) => line.startsWith('  Line')).join(' / ')}`);
    const made = await generateImagesCodexFirst({ ...imageRoute(settings, 'cover-picture'), workDir: project.workDir, requests: [request], onLine: log, codex: { codexBin: settings.codexBin, codexModel: settings.codexModel } });
    if (!made.length) throw new Error(`Codex and ChatGPT made no cover: ${made.lastMessage.slice(0, 300)} (log: ${made.logPath})`);
    await normalizeImage(request.outputPath, cover, '9:16', settings.ffmpegBin, true);
  }
  const [W, H] = reelSize(project); const dir = path.join(project.workDir, 'auto'); const words = project.transcript!.words;
  const talkEnd = job.finalSeconds!; const videoEnd = talkEnd + (job.outroSeconds ?? 0);
  const output = path.join(exportsDir(project), `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-auto-reel.mp4`);
  await appendOutroAt({ ffmpegBin, reel: job.outputPath!, output, talkEnd: videoEnd, outroSeconds: 0, cover, coverSeconds: COVER_SECONDS, width: W, height: H, log });
  await makePreviewVideo(ffmpegBin, output, `${previewPathFor(output)}.part.mp4`).then(() => fs.rename(`${previewPathFor(output)}.part.mp4`, previewPathFor(output)));
  const { ranges } = await editedRanges(project);
  const placed = JSON.parse(await fs.readFile(path.join(dir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ id: string; start: number; end: number; image?: string; video?: string }> };
  const plan = await loadReelMotion(project.workDir); const theme = await loadBrandTheme(projectWorkspaceId(project), await projectPack(project));
  const timed = plan ? timeTheMotion(plan, words, ranges, placed.scenes, talkEnd, { watermark: Boolean(theme.avatar || theme.logo) }) : undefined;
  const sound = await soundForReel(project, ffmpegBin, videoEnd + COVER_SECONDS, output, timed?.sounds);
  job.coverSeconds = COVER_SECONDS; job.options.thumbnail = true;
  job.outputPath = output; job.downloadUrl = downloadUrlFor(project, output); job.previewUrl = job.downloadUrl ? `${job.downloadUrl}?inline=1` : undefined;
  await addPhonePreview(project, job, ffmpegBin);
  if (job.package) await renderPackageThumbnail(project, job.package, { preferCover: true }).catch((error) => log(`thumbnail: ${error}`));
  await persistAutoJob(project, job);
  return { output, thumbnail: job.package?.thumbnailPath, ...sound };
}
// Owner: give a finished reel a cover (made by ChatGPT unless it has one; {"remake": true} makes a new one).
app.post('/api/projects/:id/auto/add-cover', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (effectsRuns.has(project.id)) return void res.status(409).json({ error: 'Already changing this reel.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  effectsRuns.add(project.id);
  const log = (detail: string) => console.log(`[cover ${project.id}] ${detail}`);
  const style = isCoverStyle(req.body?.coverStyle) ? req.body.coverStyle as CoverStyle : undefined; // side | split | post (default: the clinic's)
  const work = runWithUsage(await projectUsageContext(project), () => req.body?.thumbnailOnly === true ? addCoverToReel(project, job, log, false, style, true) : atNormalSpeed(project, job, () => addCoverToReel(project, job, log, req.body?.remake === true, style)))
    .then((result) => { log(`done → ${result.output}`); return result; }).finally(() => effectsRuns.delete(project.id));
  // The phone app asks for it in the background (ChatGPT takes minutes; the tunnel cuts requests at ~100 s).
  if (req.body?.background === true) { work.catch((error) => log(`failed: ${error instanceof Error ? error.message : error}`)); return void res.status(202).json({ started: true }); }
  res.json(await work);
}));
// Owner: put the clinic's saved ending on a finished reel; only the end is encoded.
app.post('/api/projects/:id/auto/apply-ending', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (effectsRuns.has(project.id)) return void res.status(409).json({ error: 'Already changing this reel.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  effectsRuns.add(project.id);
  const log = (detail: string) => console.log(`[ending ${project.id}] ${detail}`);
  try { const result = await atNormalSpeed(project, job, () => applySavedEnding(project, job, log)); log(`done → ${result.output}`); res.json(result); }
  finally { effectsRuns.delete(project.id); }
}));
// Owner: fix a finished reel's ending (her closing line cut short) and mix its sound again; only the end is encoded.
app.post('/api/projects/:id/auto/fix-ending', route(async (req, res) => {
  requireAdmin(res); const project = getProject(routeParam(req.params.id)); const job = autoJobs.get(project.id) ?? await loadAutoJob(project);
  if (!job || job.state !== 'completed' || !job.outputPath || !job.finalSeconds) return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (effectsRuns.has(project.id)) return void res.status(409).json({ error: 'Already changing this reel.' });
  const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found');
  effectsRuns.add(project.id);
  const log = (detail: string) => console.log(`[ending ${project.id}] ${detail}`);
  try { const result = await atNormalSpeed(project, job, () => fixReelEnding(project, job, log)); log(`done → ${result.output}`); res.json(result); }
  finally { effectsRuns.delete(project.id); }
}));
app.get('/api/projects/:id/auto/frames/:n', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const n = Number(routeParam(req.params.n));
  if (!Number.isInteger(n) || n < 0 || n >= FRAME_COUNT) return void res.status(404).json({ error: 'No such frame' });
  const file = framePaths(thumbDir(project), n).small; if (!(await fs.stat(file).catch(() => null))) return void res.status(404).json({ error: 'No such frame' });
  res.sendFile(file);
}));
// Remake the thumbnail and post caption with AI (optionally with the owner's notes).
app.post('/api/projects/:id/auto/package', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const job = await loadAutoJob(project);
  if (!job || job.state !== 'completed') return void res.status(409).json({ error: 'The reel is not finished yet.' });
  if (job.package?.state === 'running') return void res.status(409).json({ error: 'Already making the thumbnail.' });
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 2000) : '';
  job.options.thumbnail = true; job.options.postCaption = true;
  const context = await projectUsageContext(project);
  void runWithUsage({ ...context, task: 'package' }, () => makeReelPackage(project, job, notes || undefined)).catch(() => undefined);
  res.status(202).json(jobView(res, job));
}));
// Owner edits: new text / another frame -> re-render the cover (no AI).
app.put('/api/projects/:id/auto/package', route(async (req, res) => {
  const project = getProject(routeParam(req.params.id)); const job = await loadAutoJob(project);
  const pkg = job?.package; if (!job || !pkg || pkg.state === 'running') return void res.status(409).json({ error: 'There is no thumbnail to edit yet.' });
  const body = req.body ?? {};
  const edited = cleanPackage({ frame: body.frame ?? pkg.frame, faces: pkg.faces, lines: body.lines ?? pkg.lines, label: body.label ?? pkg.label, badges: body.badges ?? pkg.badges, caption: body.caption ?? pkg.caption, hashtags: body.hashtags ?? pkg.hashtags });
  const coverChanged = edited.frame !== pkg.frame || JSON.stringify([edited.lines, edited.label, edited.badges]) !== JSON.stringify([pkg.lines, pkg.label, pkg.badges]);
  Object.assign(pkg, edited);
  if (coverChanged || !pkg.thumbnailPath) { job.options.thumbnail = true; await renderPackageThumbnail(project, pkg); pkg.state = 'ready'; pkg.error = undefined; }
  await persistAutoJob(project, job); res.json({ ...jobView(res, job), look: packPreview(await projectPack(project)) });
}));
app.post('/api/projects/:id/auto/stop', route(async (req, res) => {
  const id = routeParam(req.params.id); const job = autoJobs.get(id);
  if (job && (job.state === 'running' || job.state === 'review')) {
    job.stopRequested = true; reviewWaiters.get(id)?.({ action: 'stop' }); reelAborts.get(id)?.abort();
    for (const item of job.stages) if (item.state === 'running') item.detail = 'Stopping…';
    const project = projects.get(id); if (project) void persistAutoJob(project, job);
  }
  res.json(job ? jobView(res, job) : { state: 'idle' });
}));

app.get('/api/projects/:id/export-status', route(async (req, res) => { const id = routeParam(req.params.id); const job = exportJobs.get(id); if (!job) return void res.json({ state: 'idle', progress: 0, outTime: '00:00:00.000000', speed: '', frame: 0 }); const project = projects.get(id); res.json({ ...job, downloadUrl: job.state === 'completed' && project ? downloadUrlFor(project, job.outputPath) : undefined }); }));
app.post('/api/projects/:id/export-stop', route(async (req, res) => { const projectId = routeParam(req.params.id); const job = exportJobs.get(projectId); if (!job || job.state !== 'running') return void res.status(409).json({ error: 'No export is currently running' }); job.stopRequested = true; job.speed = job.resumable ? 'Stopping after preserving checkpoints…' : 'Stopping…'; const child = exportProcesses.get(projectId); if (child) child.kill('SIGTERM'); res.status(202).json({ stopping: true, resumable: Boolean(job.resumable) }); }));

// ---- Render computers (owner console → Computers)
app.get('/api/admin/computers', route(async (_req, res) => {
  requireAdmin(res); const settings = await resolvedSettings();
  res.json({ ...await computersView(await machineInfo(settings.ffmpegBin, REPO_DIR)), publicUrl: process.env.PRACTIREEL_PUBLIC_URL || 'https://editor.srshti.co.in' });
}));
app.post('/api/admin/computers', route(async (req, res) => { requireAdmin(res); const { node, token } = await addNode(String(req.body?.name ?? '')); res.status(201).json({ node: { id: node.id, name: node.name }, token }); }));
app.put('/api/admin/computers/:nodeId', route(async (req, res) => {
  requireAdmin(res); const body = req.body ?? {};
  if (routeParam(req.params.nodeId) === 'hub') { await updateRegistry({ hubRenders: body.enabled !== false }); return void res.json({ ok: true }); }
  await updateRegistry({ nodeId: routeParam(req.params.nodeId), enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined, name: typeof body.name === 'string' ? body.name : undefined, remove: body.remove === true }); res.json({ ok: true });
}));
app.put('/api/admin/render-default', route(async (req, res) => { requireAdmin(res); await updateRegistry({ defaultRenderOn: String(req.body?.renderOn ?? 'auto') }); res.json({ ok: true }); }));
// The work queue (server/governor.ts): what runs, what waits, and the reel line.
app.get('/api/admin/queue', route(async (_req, res) => {
  requireAdmin(res);
  res.json({ cpu: governor.snapshot(), reels: reelLine.snapshot(), draining: draining(), busy: busyWork() });
}));
// App updates (scripts/auto-update.sh, from this computer only): stop starting new reel steps for a while and say what
// is still running; the update restarts the app once nothing is, and the reels carry on from their next step.
app.post('/api/system/drain', route(async (req, res) => {
  if (isRemoteRequest(req) || req.header('cf-connecting-ip')) return void res.status(403).json({ error: 'Only from this computer.' });
  const minutes = Math.max(0, Math.min(60, Number(req.body?.minutes ?? 20) || 0)); setDrain(minutes);
  res.json({ draining: draining(), busy: busyWork().total, detail: busyWork() });
}));
app.get('/api/render-choices', route(async (_req, res) => { requireAdmin(res); res.json(await renderChoices()); }));

/** On a render computer: read a reel's files again after they were copied from the hub. */
async function reloadProject(id: string) { projects.delete(id); brollPlans.delete(id); motionPlans.delete(id); await hydrateProjects(); return getProject(id); }
const NODE_JOB_FIELDS = ['finalSeconds', 'sourceSeconds', 'outputPath', 'downloadUrl', 'previewUrl', 'coverSeconds', 'outroSeconds'] as const;
/** What a render computer can do for the hub (server/node-agent.ts calls these after copying the files). */
const nodeHandlers: Record<string, TaskHandler> = {
  // ChatGPT pictures for a reel whose owner picked this computer (Chrome here, signed in to ChatGPT, with Claude in Chrome).
  'chatgpt-images': async (task, ctx) => {
    const { engine, requests, batch, timeoutMs, workDir } = task.payload as { engine: Pick<BrowserEngine, 'provider' | 'model' | 'effort'>; requests: RemotePictureRequest[]; batch?: boolean; timeoutMs?: number; workDir?: string | null };
    const project = await reloadProject(task.projectId);
    const roots = localRoots(); const here = picturesEngine(await resolvedSettings());
    const local = requests.map((request) => ({ ...request, outputPath: toReal(roots, request.outputPath), references: request.references?.map((file) => toReal(roots, file)) }));
    const made = await generateChatGptImagesHere({ engine: { ...here, provider: engine.provider, model: engine.model, effort: engine.effort }, workDir: workDir ? toReal(roots, workDir) : project.workDir,
      requests: local, batch, timeoutMs, signal: ctx.signal, onLine: (line) => ctx.update(line.slice(0, 160)) });
    return { made: made.map((request) => request.id), lastMessage: made.lastMessage, logPath: made.logPath ? toVirtual(roots, made.logPath) ?? '' : '' };
  },
  // A hybrid reel's stick scenes, drawn here (Chrome + Remotion are the memory-heavy part of a hybrid reel).
  'hybrid-stick': async (task, ctx) => {
    const { accent, ranges, workspace } = task.payload as { accent?: string; ranges?: StickRange[]; workspace?: Workspace };
    if (workspace?.id) nodeWorkspaces.set(workspace.id, workspace);
    const project = await reloadProject(task.projectId);
    const settings = await resolvedSettings(); if (!settings.ffmpegBin) throw new Error('FFmpeg was not found on this computer.');
    await drawHybridStick(project, await loadStickDraft(project), accent, settings.ffmpegBin, (value, detail) => ctx.update(`${Math.round(value * 100)}%${detail ? ` · ${detail}` : ''}`, value), ctx.signal, ranges);
    return { ok: true };
  },
  'auto-stage': async (task, ctx) => {
    const { job, workspace } = task.payload as { job: AutoJob; workspace?: Workspace };
    if (workspace?.id) nodeWorkspaces.set(workspace.id, workspace);
    const project = await reloadProject(task.projectId);
    const onAbort = () => { job.stopRequested = true; }; ctx.signal.addEventListener('abort', onAbort);
    const only = Array.isArray(job.only) ? job.only : [job.only];
    const progress = setInterval(() => { const item = job.stages.find((stage) => only.includes(stage.id) && stage.state === 'running'); if (item?.detail) ctx.update(item.detail); }, 1000);
    try {
      await runWithUsage({ ...await projectUsageContext(project), ...(job.options.batchUntil ? { batchUntil: job.options.batchUntil } : {}) }, () => stoppable(ctx.signal, () => runAutoReel(project, job)));
      throw new Error(`The step "${job.only}" did not run here.`);
    } catch (error) {
      if (!(error instanceof StageHandoff)) throw error;
      const patch: Record<string, unknown> = {}; for (const key of NODE_JOB_FIELDS) if ((job as Record<string, unknown>)[key] !== undefined) patch[key] = (job as Record<string, unknown>)[key];
      return { result: error.result, detail: error.detail, patch };
    } finally { clearInterval(progress); ctx.signal.removeEventListener('abort', onAbort); }
  },
  'stick-render': async (task, ctx) => {
    const { workspace } = task.payload as { workspace?: Workspace };
    if (workspace?.id) nodeWorkspaces.set(workspace.id, workspace);
    const project = await reloadProject(task.projectId);
    const { job, done } = await startStickRender(project, undefined, { here: true });
    const onAbort = () => stickRenderAborts.get(project.id)?.abort(); ctx.signal.addEventListener('abort', onAbort);
    const progress = setInterval(() => ctx.update(job.stage, job.progress), 1000);
    try { await done; } finally { clearInterval(progress); ctx.signal.removeEventListener('abort', onAbort); }
    return { ...job };
  },
};

/**
 * A cleaned reel's files back from R2 (owner 2026-12-19: "use this media from R2 if needed"): before it is edited or made
 * again. False when they cannot come back (cleaned before files were kept in R2, or R2 failed).
 */
const bringingBack = new Map<string, Promise<boolean>>();
/** Reels whose files were just fetched back from R2: the hourly cleanup leaves them alone for 2 hours (being posted or edited). */
const fetchedBack = new Map<string, number>();
const justFetched = (id: string) => bringingBack.has(id) || Date.now() - (fetchedBack.get(id) ?? 0) < 2 * 3_600_000;
/**
 * The finished reel on this server, fetched back from R2 when the cleanup took it (owner 2026-12-19: a reel posted on
 * Instagram is cleaned a day later, and its YouTube Short may be sent after that). Only this one file comes back; the
 * reel stays cleaned. The copy kept for good (work/…) first, else the posted reel's 14-day copy (reels/…).
 */
async function finishedReelHere(project: Project, file: string) {
  if ((await fs.stat(file).catch(() => null))?.isFile()) return true;
  const key = project.r2Work?.[file] ?? (path.dirname(file) === exportsDir(project) ? project.r2Videos?.[path.basename(file)] : undefined);
  const r2 = key ? await loadR2(CONFIG_DIR) : null; if (!key || !r2) return false;
  fetchedBack.set(project.id, Date.now());
  try { await getFile(r2, key, file); console.log(`[media] ${project.id} (${project.name}): finished reel fetched back from R2 to post it`); return true; }
  catch (error) { console.error(`[media] ${project.id}: could not fetch the reel from R2:`, error instanceof Error ? error.message : error); return false; }
}
function bringBackReelMedia(project: Project): Promise<boolean> {
  if (!project.mediaCleanedAt) return Promise.resolve(true);
  const files = Object.entries(project.r2Work ?? {}); if (!files.length) return Promise.resolve(false);
  const running = bringingBack.get(project.id); if (running) return running;
  fetchedBack.set(project.id, Date.now());
  const run = (async () => {
    const r2 = await loadR2(CONFIG_DIR); if (!r2) return false;
    try {
      for (const [file, key] of files) if (!(await fs.stat(file).catch(() => null))?.size) await getFile(r2, key, file);
      project.mediaCleanedAt = undefined; project.cleanupNoticeAt = undefined; project.mediaRestoredAt = new Date().toISOString();
      await saveProject(project, false);
      console.log(`[media] ${project.id} (${project.name}): ${files.length} files brought back from R2`);
      return true;
    } catch (error) { console.error(`[media] ${project.id}: could not bring the files back from R2:`, error instanceof Error ? error.message : error); return false; }
  })().finally(() => bringingBack.delete(project.id));
  bringingBack.set(project.id, run); return run;
}

// ---- Media cleanup and nightly backup (server/media-store.ts, owner 2026-12-14): hub only, checked every hour.
let lastBackupDay = ''; let noR2Said = false;
/** When the owner last heard that the disk is nearly full, and on which day that the cleanup is failing (one push each). */
let lowDiskSaidAt = 0; let cleanupFailSaidDay = '';
const SERVER_STARTED = Date.now();
const gb = (bytes: number) => (bytes / 2 ** 30).toFixed(1);
/** Autopilot records that hold a made reel for a coming slot: their reel is never cleaned early for space. */
const SLOT_STATES = new Set(['notified', 'making', 'posting', 'held', 'filming', 'approved']);
/** Accounts whose unposted reels are never cleaned early for space (owner 2026-12-23: "the Jithu English copies we
 *  should keep"); the normal 14-day notice and Keep still apply to them. */
const NO_EARLY_CLEAN = new Set(['jithu-english']);
/** Raised when the cleanup deletes more kinds of files, so reels cleaned before are cleaned again once. */
const MEDIA_CLEAN_VERSION = 2;
async function mediaUpkeep() {
  if (IS_NODE) return;
  const r2 = await loadR2(CONFIG_DIR); const uploads = await uploadsDir();
  const notices = new Map<string, string[]>(); // account → reels that just got the "not posted" notice
  // The R2 key is the switch: without it nothing is deleted or backed up (the laptop's own app on 3001 never cleans up).
  if (!r2) { if (!noR2Said) { noR2Said = true; console.log('[media] no R2 key (~/.video-cleaner/r2.json): no cleanup and no backup on this server'); } return; }
  // Folders nothing else cleans (Codex's picture copies, temp bundles, old Claude Code versions): first, no R2 needed.
  await sweepLeftovers({ configDir: CONFIG_DIR, home: os.homedir(), tmp: os.tmpdir(), uid: process.getuid?.() ?? 0, processStart: SERVER_STARTED, log: (line) => console.log(`[media] ${line}`) });
  const projectsRoot = path.dirname(uploads);
  // Finished reels, booked and kept ones too: the frames they were drawn from (drawn again when a reel is edited).
  let scratch = 0; let scratched = 0;
  for (const project of [...projects.values()]) {
    const saved = autoJobs.get(project.id) ?? await readAutoJob(project).catch(() => null);
    const idle = () => (autoJobs.get(project.id) ?? saved)?.state === 'completed' && !effectsRuns.has(project.id) && !instagramUploads.has(project.id) && !youtubeUploads.has(project.id) && !justFetched(project.id);
    if (!idle()) continue;
    const freed = await sweepReelScratch(project.workDir, { idle }).catch((error) => { console.error(`[media] ${project.id} leftovers:`, error instanceof Error ? error.message : error); return 0; });
    if (freed) { scratch += freed; scratched += 1; }
  }
  if (scratched) console.log(`[media] drawing leftovers of ${scratched} finished reels: ${Math.round(scratch / 1048576)} MB freed`);
  let free = await freeBytes(projectsRoot).catch(() => Infinity);
  let pressure = free < LOW_FREE_BYTES;
  const slotted = new Set([...(await loadAutopilotRecords()).values()].filter((r) => r.projectId && SLOT_STATES.has(r.state) && !r.missedAt).map((r) => r.projectId!));
  if (pressure) console.log(`[media] disk short of space (${gb(free)} GB free): unposted reels with no slot are cleaned now, oldest first, until ${gb(TARGET_FREE_BYTES)} GB is free`);
  const failures: string[] = [];
  // Oldest first, so that when the disk is short of space the reels least likely to be needed go first.
  const madeAt = (p: Project) => Math.max(Date.parse(p.createdAt) || 0, (autoJobs.get(p.id)?.finishedAt ?? 0));
  for (const project of [...projects.values()].sort((a, b) => madeAt(a) - madeAt(b))) {
    try {
      const job = autoJobs.get(project.id) ?? await readAutoJob(project);
      const posting = [project.instagramPost?.status, project.youtubePost?.status].some((status) => status === 'uploading' || status === 'scheduled' || status === 'publishing');
      const busy = job?.state === 'running' || job?.state === 'review' || posting || instagramUploads.has(project.id) || youtubeUploads.has(project.id) || effectsRuns.has(project.id) || justFetched(project.id);
      const queued = slotted.has(project.id);
      const normal = cleanupStep({ postedAt: project.postedAt, createdAt: project.createdAt, finishedAt: job?.finishedAt, mediaCleanedAt: project.mediaCleanedAt, cleanupNoticeAt: project.cleanupNoticeAt, keepMedia: project.keepMedia, mediaRestoredAt: project.mediaRestoredAt, busy, updatedAt: project.updatedAt, queued });
      const pressed = pressure && !NO_EARLY_CLEAN.has(projectWorkspaceId(project)) ? cleanupStep({ postedAt: project.postedAt, createdAt: project.createdAt, finishedAt: job?.finishedAt, mediaCleanedAt: project.mediaCleanedAt, cleanupNoticeAt: project.cleanupNoticeAt, keepMedia: project.keepMedia, mediaRestoredAt: project.mediaRestoredAt, busy, updatedAt: project.updatedAt, queued, pressure: true }) : 'none';
      const step = pressed === 'remove-unposted' && (normal === 'none' || normal === 'notice') ? pressed : normal;
      const early = step !== normal;
      // A cleaned reel stays clean: the finished reel fetched back from R2 to post it on YouTube goes again once it is
      // sent, and a reel cleaned before the picture folders were added (2026-12-19) loses them too. Logged only when it frees space.
      if (step === 'none') {
        if (project.mediaCleanedAt && !busy) {
          const freed = await removeReelMedia(project.workDir);
          if (project.mediaCleanVersion !== MEDIA_CLEAN_VERSION) { project.mediaCleanVersion = MEDIA_CLEAN_VERSION; await saveProject(project, false); }
          if (freed) console.log(`[media] ${project.id} (${project.name}): ${Math.round(freed / 1048576)} MB deleted here again (kept in R2)`);
        }
        continue;
      }
      if (step === 'notice') {
        project.cleanupNoticeAt = new Date().toISOString(); await saveProject(project, false);
        notices.set(projectWorkspaceId(project), [...(notices.get(projectWorkspaceId(project)) ?? []), project.name]); continue;
      }
      // Source uploads outside the reel folder go too, unless another reel uses the same file.
      const sources = [project.sourcePath, ...(project.clips ?? []).map((clip) => clip.sourcePath)].filter((file): file is string => Boolean(file) && path.dirname(file) === uploads
        && ![...projects.values()].some((other) => other.id !== project.id && [other.sourcePath, ...(other.clips ?? []).map((clip) => clip.sourcePath)].includes(file)));
      if (step === 'posted') {
        const finals = await postedFinals(project, job);
        const kept: Record<string, string> = { ...(project.r2Videos ?? {}) };
        for (const file of finals) {
          const key = `reels/${projectWorkspaceId(project)}/${project.id}/${path.basename(file)}`; const { size } = await fs.stat(file);
          if (!await hasObject(r2, key, size)) await putFile(r2, key, file);
          if (!await hasObject(r2, key, size)) throw new Error(`R2 does not have ${key} after the upload`);
          kept[path.basename(file)] = key;
        }
        project.r2Videos = kept;
      }
      // Everything that goes is copied to R2 first and kept for good (work/<account>/<reel>/…), so it can come back.
      const work: Record<string, string> = { ...(project.r2Work ?? {}) };
      for (const [file, name] of await reelMediaToKeep(project.workDir, sources)) {
        const key = `work/${projectWorkspaceId(project)}/${project.id}/${name}`; const { size } = await fs.stat(file);
        if (!await hasObject(r2, key, size)) await putFile(r2, key, file);
        if (!await hasObject(r2, key, size)) throw new Error(`R2 does not have ${key} after the upload`);
        work[file] = key;
      }
      project.r2Work = work; await saveProject(project, false);
      const freed = await removeReelMedia(project.workDir, sources);
      project.mediaRestoredAt = undefined; project.mediaCleanedAt = new Date().toISOString(); project.mediaCleanVersion = MEDIA_CLEAN_VERSION; await saveProject(project, false);
      console.log(`[media] ${project.id} (${project.name}): ${step === 'posted' ? 'posted' : early ? 'not posted, no slot, cleaned early (disk short of space)' : 'not posted'}; ${Math.round(freed / 1048576)} MB of videos deleted here, ${Object.keys(project.r2Work ?? {}).length} files kept in R2`);
      if (pressure) { free = await freeBytes(projectsRoot).catch(() => free); if (free >= TARGET_FREE_BYTES) { pressure = false; console.log(`[media] ${gb(free)} GB free again: early cleaning stops`); } }
    } catch (error) { const message = error instanceof Error ? error.message : String(error); failures.push(`${project.name}: ${message}`); console.error(`[media] ${project.id}:`, message); }
  }
  // The owner hears when the cleanup fails (19-23 Dec 2026 it failed for every reel for 4 days and nobody knew until a
  // render stopped with ENOSPC) and when the disk stays nearly full after cleaning.
  const today = new Date().toISOString().slice(0, 10);
  if (failures.length >= 2 && cleanupFailSaidDay !== today) {
    cleanupFailSaidDay = today;
    void notify(PERSONAL_WORKSPACE.id, { title: 'Server cleanup is failing', body: `${failures.length} reels could not be cleaned up. First: ${failures[0]}`.slice(0, 220), url: '/#reels', tag: 'media-cleanup-failing' }, true);
  }
  free = await freeBytes(projectsRoot).catch(() => Infinity);
  if (free < ALERT_FREE_BYTES && Date.now() - lowDiskSaidAt > 6 * 3_600_000) {
    lowDiskSaidAt = Date.now(); console.warn(`[media] disk nearly full after cleaning: ${gb(free)} GB free`);
    void notify(PERSONAL_WORKSPACE.id, { title: 'Server disk nearly full', body: `Only ${gb(free)} GB free after cleaning up. Reels in the queue and kept reels were left alone; reels may stop making until space is freed.`.slice(0, 220), url: '/#reels', tag: 'disk-low' }, true);
  }
  // One notice per account, to the owner (who posts the reels), not one per reel.
  const on = new Date(Date.now() + NOTICE_DAYS * 86_400_000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  for (const [account, names] of notices) {
    const who = (await workspaceFor(account).catch(() => undefined))?.name ?? account;
    const body = names.length === 1 ? `${who}: "${names[0]}" was not posted in ${UNPOSTED_DAYS} days. Its videos are deleted on ${on} unless you open it and tap Keep.`
      : `${who}: ${names.length} reels were not posted in ${UNPOSTED_DAYS} days. Their videos are deleted on ${on} unless you open them and tap Keep.`;
    void notify(PERSONAL_WORKSPACE.id, { title: 'Reels not posted', body: body.slice(0, 220), url: '/#reels', tag: `cleanup-${account}` }, true);
  }
  // Every night after 02:00 in India (20:30 UTC): settings to backup/<date>/, brand files and the clip library to library/.
  const now = new Date(); const day = now.toISOString().slice(0, 10);
  if (r2 && day !== lastBackupDay && now.getUTCHours() * 60 + now.getUTCMinutes() >= 20 * 60 + 30) {
    lastBackupDay = day;
    await nightlyBackup(r2, { configDir: CONFIG_DIR, day, log: (line) => console.log(`[media] ${line}`) }).catch((error) => { lastBackupDay = ''; console.error('[media] backup failed:', error instanceof Error ? error.message : error); });
  }
}
/** The finished reel to keep after posting: the reel as it is now, its phone copy, and its 1x version if sped up. */
async function postedFinals(project: Project, job: AutoJob | null | undefined) {
  const files = new Set<string>();
  for (const file of [job?.outputPath, job?.outputPath && previewPathFor(job.outputPath), job?.speedBase?.output]) if (file) files.add(file);
  if (!job?.outputPath) { // a stick reel: its newest video in exports
    const dir = exportsDir(project); const names = (await fs.readdir(dir).catch(() => [] as string[])).filter((name) => /\.mp4$/i.test(name) && !/-preview\.mp4$/i.test(name));
    const newest = (await Promise.all(names.map(async (name) => ({ name, at: (await fs.stat(path.join(dir, name))).mtimeMs })))).sort((a, b) => b.at - a.at)[0];
    if (newest) files.add(path.join(dir, newest.name));
  }
  const out: string[] = []; for (const file of files) if (await fs.stat(file).then((stat) => stat.isFile(), () => false)) out.push(file);
  return out;
}

const PORT = Number(process.env.PORT || 3001); await loadSettings(); await hydrateProjects(true);
// Generation runs inside this process, so anything still marked "generating" at startup was orphaned by a restart (e.g. the dev server reloading) and would spin forever.
for (const project of projects.values()) {
  try {
    const plan = await loadBrollPlan(project.workDir); if (!plan) continue; let changed = false;
    for (const scene of plan.scenes) {
      if (scene.imageStatus === 'generating') { scene.imageStatus = 'failed'; changed = true; }
      if (scene.videoStatus === 'generating') { scene.videoStatus = scene.videoFile ? 'ready' : 'none'; changed = true; }
    }
    if (changed) await saveBrollPlan(project.workDir, plan);
  } catch { /* leave the project as-is */ }
}
// A second copy of the app (a test on another port) shares the projects folder and must not pick up the live app's reels.
startRenicer(); // Linux: the programs the app starts run at a lower priority than the website (server/governor.ts)
if (!process.env.VIDEO_CLEANER_NO_RESUME && !IS_NODE) { await resumeAutoJobs(); void backfillPhonePreviews(); void resumeShares().catch((error) => console.warn(`[share] resume: ${error}`)); }
if (IS_NODE) startNodeAgent({ hubUrl: HUB_URL, token: NODE_TOKEN, roots: localRoots(), handlers: nodeHandlers, info: async () => {
  const settings = await resolvedSettings();
  const engines = await detectChromeBin() ? [...(settings.claudeBin ? ['claude'] : []), ...(settings.codexBin ? ['codex'] : [])] : [];
  return { ...await machineInfo(settings.ffmpegBin, REPO_DIR), chatgpt: engines.length > 0, chatgptEngines: engines };
} });
warmCaptionRenderer(os.tmpdir());
if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve('dist');
  // Built files under /assets/ carry their content hash in the name, so the phone can keep them for good; the page
  // itself (index.html) is always checked, so a new build is picked up on the next open (2026-12-11: every open
  // re-asked for the 1 MB of app code through the tunnel).
  app.use(express.static(distDir, { setHeaders: (res, file) => {
    res.setHeader('Cache-Control', file.startsWith(path.join(distDir, 'assets') + path.sep) ? 'private, max-age=31536000, immutable' : 'no-cache');
  } }));
  app.use((_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(distDir, 'index.html')); });
}
app.listen(PORT, '127.0.0.1', () => { console.log(`Video Cleaner local server: http://127.0.0.1:${PORT} · ${projects.size} local project${projects.size === 1 ? '' : 's'} restored`); });
// Media cleanup and nightly backup: first check 10 minutes after start, then every hour (one at a time).
if (!IS_NODE && process.env.VIDEO_CLEANER_NO_MEDIA_UPKEEP !== '1') {
  let upkeep = false;
  const tick = () => { if (upkeep) return; upkeep = true; void mediaUpkeep().catch((error) => console.error('[media]', error)).finally(() => { upkeep = false; }); };
  setTimeout(tick, 10 * 60_000).unref(); setInterval(tick, 3_600_000).unref();
  // Between the hourly runs, a quick look at free space every 15 minutes: short of space, the cleanup runs now.
  setInterval(() => { void uploadsDir().then((dir) => freeBytes(path.dirname(dir))).then((free) => { if (free < LOW_FREE_BYTES) tick(); }, () => undefined); }, 15 * 60_000).unref();
}
