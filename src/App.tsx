import { StickReel } from './StickReel';
import { Console } from './console/Console';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,

  type BrollAssetAspectRatio,
  type BrollDisplayTemplate,
  type BrollPlan,
  type BrollPlanSettings,
  type BrollScene,
  type Edl,
  type ExportStatus,
  type GoogleFlowCatalogVideo,
  type ImageProvider,
  type VideoProvider,
  type KeepRange,
  type Project,
  type ProjectExportOptions,
  type SystemStatus,
  type StillEffect,
  type TextProvider,
  type ThumbnailState,
  type Word,
} from './api';
import ProjectLibrary from './ProjectLibrary';
import { AutoReelLauncher, AutoReelProgress, ReelList, savedAutoProjectId } from './AutoReel';
import { AccountsPanel } from './Accounts';
import { PhoneApp } from './phone/PhoneApp';
import { IMAGE_ACCEPT, startDeviceUpload, VIDEO_ACCEPT } from './device-files';
import LiveEditor from './LiveEditor';
import MotionGraphics from './MotionGraphics';
import WorkflowNavigator from './WorkflowNavigator';
import ModelPicker, { textProviderConfigured } from './ModelPicker';
import { suggestedStage, workflowFacts, workflowSteps, type WorkflowStage } from './workflow';
import './settings.css';
import { cached, cacheLogin, remember } from './phone/v2/cache';
import { backToCustomers, isReelLink } from './customers-link';

type SceneDraft = { title: string; imagePrompt: string; videoPrompt: string; sourceStart: string; sourceEnd: string; enabled: boolean };
type ParallelFailure<T> = { item: T; error: string };
type SceneDialog = { kind: 'image-prompt' | 'video-prompt' | 'image-regeneration' | 'video-regeneration'; sceneId: string; value: string };
type ScenePreview = { sceneId: string; title: string; url: string; duration: number };
type ProjectExportDialog = { project: Project; options: ProjectExportOptions };

const PROJECT_EXPORT_ITEMS: Array<{ key: keyof ProjectExportOptions; label: string; description: string; group: 'Media' | 'B-roll' | 'Text & timing' }> = [
  { key: 'talkingHeadVideo', label: 'Talking-head source video', description: 'Original source-quality base clip(s).', group: 'Media' },
  { key: 'proxyPreview', label: 'Proxy preview video', description: 'Smaller preview copy, when already available.', group: 'Media' },
  { key: 'analysisAudio', label: 'Analysis audio', description: 'Lightweight narration audio, when available.', group: 'Media' },
  { key: 'brollImages', label: 'B-roll images', description: 'Generated and manually imported still images.', group: 'B-roll' },
  { key: 'brollVideos', label: 'B-roll videos', description: 'Generated and manually imported B-roll video clips.', group: 'B-roll' },
  { key: 'brollTiming', label: 'B-roll timestamps & metadata', description: 'Scene start/end times, prompts, layouts and provider/model metadata.', group: 'B-roll' },
  { key: 'subtitles', label: 'Subtitles', description: 'SRT and WebVTT caption files.', group: 'Text & timing' },
  { key: 'wordTimestamps', label: 'Word-level timestamps', description: 'Precise word timing in JSON and CSV.', group: 'Text & timing' },
  { key: 'transcriptText', label: 'Transcript text', description: 'Plain-text narration transcript.', group: 'Text & timing' },
  { key: 'editTimeline', label: 'Cleaned edit / EDL timing', description: 'Keep ranges and source-time edit decisions for rebuilding the cleaned cut.', group: 'Text & timing' },
];

const DEFAULT_BROLL: BrollPlanSettings = {
  workflowMode: 'cleaned-video', provider: 'gemini', videoProvider: 'grok-cli', countMode: 'auto', targetCount: 6, imagesPerMinute: 5, intervalSeconds: 20,
  minSceneDuration: 3, maxSceneDuration: 8, aspectRatio: 'auto', returnVideoWithAudio: false,
};

const BROLL_LAYOUTS: Array<{ value: BrollDisplayTemplate; label: string }> = [
  { value: 'full-frame', label: 'Full screen' },
  { value: 'top-card', label: 'Top card' },
  { value: 'split-top', label: 'Top split' },
  { value: 'picture-in-picture', label: 'Picture in picture' },
  { value: 'top-card-presenter', label: 'Top card + presenter' },
  { value: 'presenter-overlay', label: 'Presenter over B-roll' },
  { value: 'stacked-cards-cutout', label: 'Stacked reel cards + cutout' },
  { value: 'stacked-talking-top', label: 'Talking head top · B-roll bottom' },
  { value: 'stacked-broll-top', label: 'B-roll top · talking head bottom' },
];
const HORIZONTAL_BROLL_LAYOUTS = new Set<BrollDisplayTemplate>(['top-card', 'split-top', 'picture-in-picture', 'top-card-presenter', 'stacked-cards-cutout', 'stacked-talking-top', 'stacked-broll-top']);

function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [proxyUrl, setProxyUrl] = useState('');
  const [words, setWords] = useState<Word[]>([]);
  const [edl, setEdl] = useState<Edl | null>(null);
  const [broll, setBroll] = useState<BrollPlan | null>(null);
  const [brollSettings, setBrollSettings] = useState<BrollPlanSettings>(DEFAULT_BROLL);
  const [thumbnail, setThumbnail] = useState<ThumbnailState | null>(null);
  const [thumbnailHook, setThumbnailHook] = useState('');
  const [thumbnailBusy, setThumbnailBusy] = useState(false);
  const [activeStage, setActiveStage] = useState<WorkflowStage>('upload');
  const [quickEditorOpen, setQuickEditorOpen] = useState(false);
  const [sceneDrafts, setSceneDrafts] = useState<Record<string, SceneDraft>>({});
  const [brollGenerating, setBrollGenerating] = useState<string | null>(null);
  const [layoutSaving, setLayoutSaving] = useState<string | null>(null);
  const [previewingScene, setPreviewingScene] = useState<string | null>(null);
  const [scenePreview, setScenePreview] = useState<ScenePreview | null>(null);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [parallelRunning, setParallelRunning] = useState<string[]>([]);
  const [imageConcurrency, setImageConcurrency] = useState(0);
  const [videoConcurrency, setVideoConcurrency] = useState(0);
  const [promptConcurrency, setPromptConcurrency] = useState(0);
  const [flowUnmatched, setFlowUnmatched] = useState<GoogleFlowCatalogVideo[]>([]);
  const [intensity, setIntensity] = useState<'light' | 'balanced' | 'aggressive'>('aggressive');
  const [targetSeconds, setTargetSeconds] = useState('');
  // One-tap Auto reel in progress (survives refresh via localStorage).
  const [autoProjectId, setAutoProjectId] = useState(savedAutoProjectId());
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches);
  useEffect(() => { const query = window.matchMedia('(min-width: 900px)'); const on = () => setWide(query.matches); query.addEventListener('change', on); return () => query.removeEventListener('change', on); }, []);
  const phoneForced = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('phone') === '1';
  // A link to one reel opens that reel on every screen (the console has no page for it), and stays in the reel app after.
  const [reelLink, setReelLink] = useState(() => typeof window !== 'undefined' && isReelLink(window.location.hash));
  useEffect(() => { const on = () => { if (isReelLink(window.location.hash)) setReelLink(true); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const customers = typeof window !== 'undefined' ? backToCustomers(window.location.search) : null;
  // The owner can switch between the console and the reel app on any screen (?view=console / ?view=phone); the choice is remembered.
  const [ownerView] = useState<'console' | 'phone' | ''>(() => { try { const v = new URLSearchParams(window.location.search).get('view'); if (v === 'console' || v === 'phone') window.localStorage.setItem('practireel:view', v); const saved = window.localStorage.getItem('practireel:view'); return saved === 'console' || saved === 'phone' ? saved : ''; } catch { return ''; } });
  // Only the simple flow is shown. The old step-by-step editor opens with ?advanced=1 (or ?advanced=0 to hide it again).
  const [advanced] = useState(() => { try { const flag = new URLSearchParams(window.location.search).get('advanced'); if (flag !== null) window.localStorage.setItem('video-cleaner:advanced', flag === '1' ? '1' : ''); return window.localStorage.getItem('video-cleaner:advanced') === '1'; } catch { return false; } });
  const [system, setSystem] = useState<SystemStatus | null>(null);
  // Who is logged in: the owner (everything) or a customer login (only their own reels).
  // The last login seen on this phone shows at once (src/phone/v2/cache.ts); /api/me then confirms or replaces it.
  const [me, setMeNow] = useState<import('./api').Me | null>(() => cached<import('./api').Me>('me') ?? null);
  const setMe = (who: import('./api').Me) => { cacheLogin(who.username); remember('me', who); setMeNow(who); };
  const [accountsOpen, setAccountsOpen] = useState(false);
  const isMember = me?.role === 'member';
  const [agyModels, setAgyModels] = useState<import('./api').ModelOption[]>([]);
  const [metaBlocked, setMetaBlocked] = useState<string[]>([]);
  const [codexModels, setCodexModels] = useState<import('./api').ModelOption[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    postpilotUrl: '', postpilotApiKey: '', googleMapsApiKey: '',
    elevenLabsApiKey: '', openAiApiKey: '', geminiApiKey: '', magnificApiKey: '', anthropicApiKey: '', apiTextModel: '', apiEffort: '', imageProvider: 'chatgpt-browser', codexImageModel: '', codexImageEffort: '', sttProvider: '', geminiSttModel: '', cleanEffort: '', planningEffort: '', picturesProvider: '', picturesModel: '', picturesEffort: '',
    openAiImageModel: '', geminiImageModel: '', grokModel: '', grokVideoModel: '', gflowProfile: '', gflowVideoModel: '', magnificVideoModel: '', magnificVideoEndpoint: '',
    codexBin: '', claudeBin: '', agyBin: '', cleanProvider: 'claude-cli', cleanModel: '', planningProvider: 'claude-cli', planningModel: '', codexModel: '', grokBin: '', gflowBin: '', ffmpegBin: '', ffprobeBin: '', projectsDir: '',
  });
  const [status, setStatus] = useState('Loading local projects…');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [exportJob, setExportJob] = useState<ExportStatus | null>(null);
  const [projectExportDialog, setProjectExportDialog] = useState<ProjectExportDialog | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewFrameRef = useRef<number | null>(null);
  const previewSegmentsRef = useRef<Array<{ start: number; end: number }>>([]);
  const draftRef = useRef<Record<string, SceneDraft>>({});
  const autosaveTimers = useRef<Record<string, number>>({});

  useEffect(() => {
    // Customers never load Settings (the server refuses it for them).
    void api.me().then((who) => { setMe(who); if (who.role === 'admin' && advanced) void refreshSystem(); }).catch(() => { if (advanced) void refreshSystem(); });
    // The whole reel list is only for the old step-by-step editor; the phone app and console load their own pages.
    if (advanced) void refreshProjects();
    return () => clearAllAutosaves();
  }, []);
  const projectId = project?.id;
  const exportRunning = exportJob?.state === 'running';

  useEffect(() => {
    if (!projectId || !exportRunning) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const next = await api.exportStatus(projectId);
        if (cancelled) return;
        setExportJob(next);
        if (next.state === 'completed') setStatus(`Export complete: ${next.outputPath ?? 'output file'}`);
        if (next.state === 'failed') setError(next.error || 'Export failed');
        if (next.state === 'stopped') setStatus(next.resumable ? 'Export stopped. Completed checkpoints are saved; render again to resume.' : 'Export stopped.');
      } catch (err) { if (!cancelled) setError(message(err)); }
    };
    void tick();
    const timer = window.setInterval(tick, 1000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [projectId, exportRunning]);

  useEffect(() => {
    if (!projectId || (!brollGenerating && !generatingAll)) return;
    let cancelled = false;
    const tick = async () => { try { const latest = await api.getBroll(projectId); if (!cancelled) { setBroll(latest); setBrollSettings(latest.settings); } } catch { /* The active request reports the actionable error. */ } };
    void tick(); const timer = window.setInterval(tick, 1500); return () => { cancelled = true; window.clearInterval(timer); };
  }, [projectId, brollGenerating, generatingAll]);

  const index = useMemo(() => new Map(words.map((word, i) => [word.id, i])), [words]);
  const keepMask = useMemo(() => {
    const mask = words.map(() => false);
    for (const range of edl?.keepRanges ?? []) {
      const start = index.get(range.startWordId); const end = index.get(range.endWordId);
      if (start === undefined || end === undefined) continue;
      for (let i = start; i <= end; i += 1) mask[i] = true;
    }
    return mask;
  }, [words, edl, index]);
  const previewSegments = useMemo(() => (edl?.keepRanges ?? []).map((range) => {
    const startIndex = index.get(range.startWordId) ?? -1; const endIndex = index.get(range.endWordId) ?? -1; const startWord = words[startIndex]; const endWord = words[endIndex];
    if (!startWord || !endWord) return null;
    const previousRemovedWord = startIndex > 0 ? words[startIndex - 1] : undefined; const nextRemovedWord = endIndex < words.length - 1 ? words[endIndex + 1] : undefined;
    const paddedStart = Math.max(0, startWord.start - 0.08); const paddedEnd = endWord.end + 0.12;
    return { start: previousRemovedWord ? Math.max(paddedStart, Math.min(startWord.start, previousRemovedWord.end + 0.01)) : paddedStart, end: nextRemovedWord ? Math.min(paddedEnd, Math.max(endWord.end, nextRemovedWord.start - 0.01)) : paddedEnd };
  }).filter(Boolean) as Array<{ start: number; end: number }>, [edl, words, index]);

  useEffect(() => {
    previewSegmentsRef.current = previewSegments; syncPreview(); if (videoRef.current && !videoRef.current.paused) startPreviewGuard();
    return () => { if (previewFrameRef.current !== null) window.cancelAnimationFrame(previewFrameRef.current); previewFrameRef.current = null; };
  }, [previewSegments]);

  function applyBrollPlan(plan: BrollPlan) {
    const drafts = Object.fromEntries(plan.scenes.map((scene) => [scene.id, draftFromScene(scene)]));
    setBroll(plan); setBrollSettings(plan.settings); setSceneDrafts(drafts); draftRef.current = drafts;
  }
  function resetBroll() { clearAllAutosaves(); setBroll(null); setSceneDrafts({}); draftRef.current = {}; setBrollGenerating(null); setPreviewingScene(null); setScenePreview(null); setParallelRunning([]); setFlowUnmatched([]); }

  function clearAllAutosaves() {
    for (const timer of Object.values(autosaveTimers.current)) window.clearTimeout(timer);
    autosaveTimers.current = {};
  }
  function clearAutosave(sceneId: string) {
    const timer = autosaveTimers.current[sceneId]; if (timer) window.clearTimeout(timer); delete autosaveTimers.current[sceneId];
  }

  async function refreshProjects() {
    try {
      const list = await api.listProjects(); setRecentProjects(list);
      if (!project) setStatus(!advanced ? '' : list.length ? 'Choose a recent project or create a new one.' : 'Choose a video to create your first local project.');
      return list;
    } catch (err) { setError(message(err)); return []; }
  }

  async function refreshSystem() {
    try {
      const result = await api.settings(); setSystem(result);
      void refreshAgyModels();
      void refreshCodexModels();
      const provider = result.overrides?.imageProvider || result.imageProvider || 'chatgpt-browser';
      setSettingsForm((current) => ({
        ...current, imageProvider: provider, postpilotUrl: result.overrides?.postpilotUrl ?? '', codexImageModel: result.overrides?.codexImageModel ?? '', codexImageEffort: result.overrides?.codexImageEffort ?? '', apiTextModel: result.overrides?.apiTextModel ?? '', apiEffort: result.overrides?.apiEffort ?? '', sttProvider: result.overrides?.sttProvider ?? '', geminiSttModel: result.overrides?.geminiSttModel ?? '',
        cleanEffort: result.overrides?.cleanEffort ?? '', planningEffort: result.overrides?.planningEffort ?? '', picturesProvider: result.overrides?.picturesProvider ?? '', picturesModel: result.overrides?.picturesModel ?? '', picturesEffort: result.overrides?.picturesEffort ?? '',
        cleanProvider: result.overrides?.cleanProvider || result.textModels.clean.provider, cleanModel: result.overrides?.cleanModel ?? result.textModels.clean.model,
        planningProvider: result.overrides?.planningProvider || result.textModels.planning.provider, planningModel: result.overrides?.planningModel ?? result.textModels.planning.model,
        codexModel: result.overrides?.codexModel ?? result.textModels.codexModel, agyBin: result.overrides?.agyBin ?? '',
        codexBin: result.overrides?.codexBin ?? '', claudeBin: result.overrides?.claudeBin ?? '', grokBin: result.overrides?.grokBin ?? '', gflowBin: result.overrides?.gflowBin ?? '', ffmpegBin: result.overrides?.ffmpegBin ?? '', ffprobeBin: result.overrides?.ffprobeBin ?? '', projectsDir: result.overrides?.projectsDir ?? '',
        openAiImageModel: result.overrides?.openAiImageModel ?? '', geminiImageModel: result.overrides?.geminiImageModel ?? '', grokModel: result.overrides?.grokModel ?? '', grokVideoModel: result.overrides?.grokVideoModel ?? '', gflowProfile: result.overrides?.gflowProfile ?? '', gflowVideoModel: result.overrides?.gflowVideoModel ?? '', magnificApiKey: '', magnificVideoModel: result.overrides?.magnificVideoModel ?? '', magnificVideoEndpoint: result.overrides?.magnificVideoEndpoint ?? '',
      }));
      setBrollSettings((current) => ({ ...current, provider: provider as ImageProvider, planningProvider: (result.textModels.planning.provider as import('./api').TextProvider), planningModel: result.textModels.planning.model }));
    } catch (err) { setError(message(err)); }
  }

  async function action(label: string, fn: () => Promise<void>) {
    try { setBusy(true); setError(''); setStatus(label); await fn(); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }

  async function refreshAgyModels() { try { const result = await api.agyModels(); setAgyModels(result.models); } catch (err) { setError(message(err)); } }
  async function refreshCodexModels() { try { const result = await api.codexModels(); setCodexModels(result.models); } catch (err) { setError(message(err)); } }

  async function saveSettings() {
    await action('Saving local settings…', async () => {
      const result = await api.saveSettings(settingsForm); setSystem(result);
      setSettingsForm((current) => ({ ...current, elevenLabsApiKey: '', openAiApiKey: '', geminiApiKey: '', magnificApiKey: '', anthropicApiKey: '', postpilotApiKey: '', googleMapsApiKey: '' }));
      setBrollSettings((current) => ({ ...current, provider: result.imageProvider }));
      await refreshAgyModels();
      await refreshCodexModels();
      await refreshProjects();
      setStatus('Settings saved. Local CLIs, providers and project library were re-checked.');
    });
  }

  async function changeBrollModelSetting(patch: Partial<Pick<BrollPlanSettings, 'provider' | 'imageModel' | 'planningProvider' | 'planningModel' | 'videoPromptProvider' | 'videoPromptModel'>>) {
    const next = { ...brollSettings, ...patch };
    setBrollSettings(next);
    if (!project || !broll) return;
    try {
      setError('');
      const updated = await api.updateBrollSettings(project.id, patch);
      applyBrollPlan(updated);
    } catch (err) { setError(message(err)); setBrollSettings(broll.settings); }
  }

  async function changeThumbnailProvider(provider: ImageProvider) {
    setBrollSettings((current) => ({ ...current, provider }));
    if (!project) return;
    try {
      setError('');
      if (broll) {
        const updated = await api.updateBrollSettings(project.id, { provider });
        applyBrollPlan(updated);
      } else {
        await api.saveSettings({ imageProvider: provider });
        await refreshSystem();
      }
      setStatus(`Thumbnail image provider: ${providerLabel(provider)}. Saved locally ✓`);
    } catch (err) {
      setError(message(err));
      if (broll) setBrollSettings(broll.settings);
    }
  }

  async function changeVideoProvider(provider: VideoProvider) {
    setBrollSettings((current) => ({ ...current, videoProvider: provider }));
    if (!project || !broll) return;
    try { setError(''); const updated = await api.updateBrollSettings(project.id, { videoProvider: provider }); applyBrollPlan(updated); setStatus(`Video provider changed to ${videoProviderLabel(provider)}. Saved locally ✓`); }
    catch (err) { setError(message(err)); setBrollSettings(broll.settings); }
  }

  async function changeVideoAudio(returnVideoWithAudio: boolean) {
    setBrollSettings((current) => ({ ...current, returnVideoWithAudio }));
    if (!project || !broll) return;
    try { setError(''); const updated = await api.updateBrollSettings(project.id, { returnVideoWithAudio }); applyBrollPlan(updated); setStatus(`${returnVideoWithAudio ? 'Generated-video audio will be kept' : 'Generated videos will be silent and audio tracks removed'}. Saved locally ✓`); }
    catch (err) { setError(message(err)); setBrollSettings(broll.settings); }
  }

  async function pick() {
    // On a phone this opens Photos/Files right away (it must start inside the tap); on this computer the server's file dialog is used.
    const upload = startDeviceUpload(VIDEO_ACCEPT, true);
    await action(upload ? 'Choose one or more videos…' : 'Opening native file picker…', async () => {
      const uploadIds = upload ? await upload(setStatus) : undefined;
      if (upload && !uploadIds) { setStatus('No video chosen.'); return; }
      clearAllAutosaves();
      const selected = await api.selectProject(uploadIds ?? undefined); setProject(selected); setProxyUrl(''); setWords([]); setEdl(null); resetBroll(); setExportJob(null);
      const thumbnailState = await api.getThumbnail(selected.id); setThumbnail(thumbnailState); setThumbnailHook(thumbnailState.hook ?? ''); setActiveStage('upload'); setQuickEditorOpen(false);
      window.localStorage.setItem('video-cleaner:lastProjectId', selected.id);
      await refreshProjects();
      setStatus('Project created locally. Use the cleaning flow, or jump directly to B-roll planning.');
    });
  }

  async function openProject(saved: Project) {
    await action(`Opening ${saved.name}…`, async () => {
      clearAllAutosaves();
      const [snapshot, thumbnailState] = await Promise.all([api.openProject(saved.id), api.getThumbnail(saved.id)]);
      setProject(snapshot.project); setProxyUrl(snapshot.proxyUrl ? `${snapshot.proxyUrl}?v=${Date.now()}` : ''); setWords(snapshot.transcript?.words ?? []); setEdl(snapshot.edl); setExportJob(null);
      setThumbnail(thumbnailState); setThumbnailHook(thumbnailState.hook ?? '');
      setActiveStage(suggestedStage(workflowFacts(snapshot.project, snapshot.transcript?.words?.length ?? 0, Boolean(snapshot.edl), snapshot.broll, thumbnailState)));
      setQuickEditorOpen(false);
      if (snapshot.broll) applyBrollPlan(snapshot.broll); else resetBroll();
      window.localStorage.setItem('video-cleaner:lastProjectId', saved.id);
      setStatus(snapshot.project.sourceAvailable ? `Resumed ${snapshot.project.name}. Everything is loaded from local storage.` : `Resumed ${snapshot.project.name}. The original source needs to be relinked before source-dependent operations.`);
    });
  }

  async function closeProject() {
    clearAllAutosaves(); setProject(null); setProxyUrl(''); setWords([]); setEdl(null); resetBroll(); setThumbnail(null); setThumbnailHook(''); setActiveStage('upload'); setQuickEditorOpen(false); setExportJob(null); setError(''); await refreshProjects();
  }

  async function renameProject(saved: Project) {
    const name = window.prompt('Project name', saved.name)?.trim(); if (!name || name === saved.name) return;
    await action('Renaming local project…', async () => { const updated = await api.renameProject(saved.id, name); if (project?.id === updated.id) setProject(updated); await refreshProjects(); setStatus(`Renamed project to ${updated.name}.`); });
  }

  async function deleteProject(saved: Project) {
    if (!window.confirm(`Delete the local project “${saved.name}”?\n\nThis removes its proxy, transcript, edit data and B-roll assets from Video Cleaner. The original source video is NOT deleted.`)) return;
    await action('Deleting local project files…', async () => { await api.deleteProject(saved.id); if (project?.id === saved.id) { setProject(null); setProxyUrl(''); setWords([]); setEdl(null); resetBroll(); setThumbnail(null); setThumbnailHook(''); setActiveStage('upload'); setQuickEditorOpen(false); } await refreshProjects(); setStatus(`Deleted ${saved.name}. The original video was left untouched.`); });
  }

  async function relinkProject(saved: Project) {
    const upload = startDeviceUpload(VIDEO_ACCEPT, false);
    await action(`Relinking source for ${saved.name}…`, async () => { const uploadIds = upload ? await upload(setStatus) : undefined; if (upload && !uploadIds) { setStatus('No video chosen.'); return; } const updated = await api.relinkProject(saved.id, uploadIds ?? undefined); if (project?.id === updated.id) setProject(updated); await refreshProjects(); setStatus(`Source relinked: ${updated.sourceName}.`); });
  }

  function confirmSourceTimelineChange() {
    if (!project) return false;
    const hasDerivedWork = project.state.proxyReady || project.state.transcriptReady || project.state.cleaned || project.state.brollPlanned;
    return !hasDerivedWork || window.confirm('Changing the base clip timeline requires rebuilding the proxy, transcript, cleanup and B-roll plan. Generated source files are not changed. Continue?');
  }

  function applySourceTimelineChange(updated: Project, detail: string) {
    clearAllAutosaves(); setProject(updated); setProxyUrl(''); setWords([]); setEdl(null); resetBroll(); setExportJob(null); setStatus(detail);
  }

  async function addProjectClips() {
    if (!project || !confirmSourceTimelineChange()) return;
    const upload = startDeviceUpload(VIDEO_ACCEPT, true);
    await action('Choose one or more clips to append…', async () => {
      const uploadIds = upload ? await upload(setStatus) : undefined;
      if (upload && !uploadIds) { setStatus('No video chosen.'); return; }
      const updated = await api.addProjectClips(project.id, uploadIds ?? undefined); applySourceTimelineChange(updated, `${updated.clipCount ?? 1} base clips ready. Arrange them in playback order, then create the proxy.`); await refreshProjects();
    });
  }

  async function moveProjectClip(index: number, direction: -1 | 1) {
    if (!project?.clips || !confirmSourceTimelineChange()) return;
    const nextIndex = index + direction; if (nextIndex < 0 || nextIndex >= project.clips.length) return;
    const reordered = [...project.clips]; [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
    await action('Updating base clip order…', async () => {
      const updated = await api.reorderProjectClips(project.id, reordered.map((clip) => clip.id)); applySourceTimelineChange(updated, 'Base clip playback order updated.'); await refreshProjects();
    });
  }

  async function removeProjectClip(clip: { id: string; sourceName: string }) {
    if (!project || (project.clipCount ?? 1) <= 1) return;
    if (!window.confirm(`Remove “${clip.sourceName}” from this project timeline?\n\nIts original video will remain untouched. The combined proxy, transcript, cleanup and B-roll plan must be rebuilt.`)) return;
    await action(`Removing ${clip.sourceName} from the timeline…`, async () => {
      const updated = await api.removeProjectClip(project.id, clip.id); applySourceTimelineChange(updated, `${clip.sourceName} was removed from the project. The original file was not deleted.`); await refreshProjects();
    });
  }

  async function prepare() { if (!project) return; await action('Creating proxy + analysis audio from one source pass…', async () => { const result = await api.prepare(project.id); setProxyUrl(`${result.proxyUrl}?v=${Date.now()}`); setProject((current) => current ? { ...current, proxyUrl: result.proxyUrl, state: { ...current.state, proxyReady: true } } : current); setStatus(`Proxy ready: ${result.proxy.width}×${result.proxy.height} @ ${result.proxy.fps} fps${result.proxy.hardware ? ' · VideoToolbox' : ''}.`); }); }
  async function transcribe() { if (!project) return; await action('Transcribing source audio with ElevenLabs Scribe…', async () => { const result = await api.transcribe(project.id); setWords(result.transcript.words); setEdl(result.edl); resetBroll(); setProject((current) => current ? { ...current, state: { ...current.state, transcriptReady: true } } : current); setStatus('Transcript ready. Clean it, or plan B-roll directly from the raw narration.'); }); }
  async function clean() { if (!project) return; await action(`Running ${intensity} delete-only cleanup with ${settingsForm.cleanProvider}…`, async () => { await api.saveSettings({ cleanProvider: settingsForm.cleanProvider, cleanModel: settingsForm.cleanModel }); const target = Number(targetSeconds); const result = await api.clean(project.id, intensity, Number.isFinite(target) && target >= 10 ? target : undefined); setEdl(result); resetBroll(); setProject((current) => current ? { ...current, state: { ...current.state, cleaned: true, brollPlanned: false, brollScenes: 0, brollImages: 0, brollVideos: 0, missingImages: 0, missingVideos: 0 } } : current); setStatus(result.keptSeconds ? `Cleaned: ${result.sourceSeconds} s → ${result.keptSeconds} s.` : 'Cleaned dialogue EDL ready.'); }); }
  async function planBroll() { if (!project) return; await action(`${brollSettings.planningProvider || 'codex-cli'} is planning B-roll and will repair timing or validation issues…`, async () => { const result = await api.planBroll(project.id, brollSettings); setWords(result.transcript.words); setEdl(result.edl); applyBrollPlan(result.plan); setProject((current) => current ? { ...current, state: { ...current.state, transcriptReady: true, brollPlanned: true, brollScenes: result.plan.scenes.length, brollImages: 0, brollVideos: 0, missingImages: result.plan.scenes.length, missingVideos: 0 } } : current); setStatus(`B-roll plan ready: ${result.plan.scenes.length} scene${result.plan.scenes.length === 1 ? '' : 's'}. Timing validation passed ✓`); }); }

  function maskToRanges(mask: boolean[]) {
    const ranges: KeepRange[] = []; let start = -1;
    for (let i = 0; i <= mask.length; i += 1) { if (i < mask.length && mask[i] && start < 0) start = i; if (start >= 0 && (i === mask.length || !mask[i])) { ranges.push({ startWordId: words[start].id, endWordId: words[i - 1].id, reason: 'Manual edit' }); start = -1; } }
    return ranges;
  }
  async function toggleWord(wordIndex: number) { if (!project || busy || exportRunning || generatingAll) return; const nextMask = [...keepMask]; nextMask[wordIndex] = !nextMask[wordIndex]; if (!nextMask.some(Boolean)) return; try { const updated = await api.setEdl(project.id, maskToRanges(nextMask)); setEdl(updated); resetBroll(); setProject((current) => current ? { ...current, state: { ...current.state, cleaned: true, brollPlanned: false, brollScenes: 0, brollImages: 0, brollVideos: 0, missingImages: 0, missingVideos: 0 } } : current); setStatus('Dialogue edit saved locally ✓ Preview updated.'); } catch (err) { setError(message(err)); } }
  function syncPreview() { const video = videoRef.current; const segments = previewSegmentsRef.current; if (!video || !segments.length) return; const time = video.currentTime; if (segments.some((segment) => time >= segment.start && time < segment.end)) return; const next = segments.find((segment) => segment.start > time); if (next) video.currentTime = next.start; else video.pause(); }
  function startPreviewGuard() { if (previewFrameRef.current !== null) window.cancelAnimationFrame(previewFrameRef.current); const tick = () => { syncPreview(); const video = videoRef.current; if (video && !video.paused && !video.ended) previewFrameRef.current = window.requestAnimationFrame(tick); else previewFrameRef.current = null; }; previewFrameRef.current = window.requestAnimationFrame(tick); }
  function stopPreviewGuard() { if (previewFrameRef.current !== null) window.cancelAnimationFrame(previewFrameRef.current); previewFrameRef.current = null; }

  function replaceScene(scene: BrollScene) {
    clearAutosave(scene.id);
    setBroll((current) => current ? { ...current, scenes: current.scenes.map((item) => item.id === scene.id ? scene : item) } : current);
    const nextDraft = draftFromScene(scene); draftRef.current = { ...draftRef.current, [scene.id]: nextDraft }; setSceneDrafts((current) => ({ ...current, [scene.id]: nextDraft }));
  }

  function optimisticallyBeginSceneImageGeneration(sceneId: string) {
    setBroll((current) => current ? {
      ...current,
      scenes: current.scenes.map((scene) => scene.id === sceneId ? {
        ...scene,
        imageFile: undefined,
        generatedAt: undefined,
        model: undefined,
        generatedAspectRatio: undefined,
        imageStatus: 'generating',
        videoFile: undefined,
        activeVideoAttemptId: undefined,
        videoGeneratedAt: undefined,
        videoModel: undefined,
        videoProvider: undefined,
        videoPrompt: undefined,
        animationPlan: undefined,
        videoSourceImageRevision: undefined,
        videoStatus: 'stale',
      } : scene),
    } : current);
  }

  function changeDraft(sceneId: string, patch: Partial<SceneDraft>) {
    const current = draftRef.current[sceneId]; if (!current) return;
    const next = { ...current, ...patch }; draftRef.current = { ...draftRef.current, [sceneId]: next }; setSceneDrafts((drafts) => ({ ...drafts, [sceneId]: next }));
    if (!project || generatingAll) return;
    clearAutosave(sceneId); setStatus('Saving B-roll changes locally…');
    autosaveTimers.current[sceneId] = window.setTimeout(async () => {
      delete autosaveTimers.current[sceneId]; const draft = draftRef.current[sceneId]; if (!draft || !project) return;
      try {
        const sent = { ...draft };
        const updated = await api.updateBrollScene(project.id, sceneId, draftPatch(sent));
        setBroll((currentPlan) => currentPlan ? { ...currentPlan, scenes: currentPlan.scenes.map((item) => item.id === updated.id ? updated : item) } : currentPlan);
        if (sameDraft(draftRef.current[sceneId], sent)) setStatus('Saved locally ✓');
      } catch (err) { setError(`Autosave failed: ${message(err)}`); }
    }, 700);
  }

  async function saveScene(scene: BrollScene) {
    if (!project) return scene; clearAutosave(scene.id); const draft = draftRef.current[scene.id] ?? draftFromScene(scene);
    const updated = await api.updateBrollScene(project.id, scene.id, draftPatch(draft)); replaceScene(updated); setStatus('Saved locally ✓'); return updated;
  }

  async function changeSceneLayout(scene: BrollScene, displayTemplate: BrollDisplayTemplate) {
    if (!project || layoutSaving) return;
    try {
      setError(''); setLayoutSaving(scene.id); setStatus(`Saving layout for ${scene.title}…`);
      const updated = await api.updateBrollScene(project.id, scene.id, { displayTemplate });
      setBroll((current) => current ? { ...current, scenes: current.scenes.map((item) => item.id === updated.id ? updated : item) } : current);
      setStatus(HORIZONTAL_BROLL_LAYOUTS.has(displayTemplate) && (!updated.assetAspectRatio || updated.assetAspectRatio === 'auto') ? `Layout saved for ${updated.title} ✓ Auto orientation will generate horizontal B-roll.` : `Layout saved for ${updated.title} ✓`);
    } catch (err) { setError(message(err)); }
    finally { setLayoutSaving(null); }
  }

  async function changeSceneAspect(scene: BrollScene, assetAspectRatio: BrollAssetAspectRatio) {
    if (!project || layoutSaving) return;
    try {
      setError(''); setLayoutSaving(scene.id); setStatus(`Saving B-roll orientation for ${scene.title}…`);
      const updated = await api.updateBrollScene(project.id, scene.id, { assetAspectRatio });
      setBroll((current) => current ? { ...current, scenes: current.scenes.map((item) => item.id === updated.id ? updated : item) } : current);
      setStatus(`B-roll orientation saved for ${updated.title} ✓ Regenerate its image and video to apply it.`);
    } catch (err) { setError(message(err)); }
    finally { setLayoutSaving(null); }
  }

  async function previewScene(scene: BrollScene) {
    if (!project || busy || previewingScene || !scene.imageFile) return;
    try {
      setBusy(true); setError(''); setPreviewingScene(scene.id); setStatus(`Rendering a quick preview for ${scene.title}…`);
      const saved = await saveScene(scene); const result = await api.previewBrollScene(project.id, saved.id);
      setScenePreview({ sceneId: saved.id, title: saved.title, url: result.previewUrl, duration: result.duration }); setStatus(`${saved.title} preview ready${result.cached ? ' from cache' : ''} ✓`);
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); setPreviewingScene(null); }
  }

  async function generateScene(scene: BrollScene, regenerationComment?: string) {
    if (!project || brollGenerating || generatingAll) return;
    try { setError(''); setBrollGenerating(scene.id); setStatus(`Generating ${scene.title} with ${providerLabel(broll?.settings.provider ?? brollSettings.provider)}…`); const saved = await saveScene(scene); optimisticallyBeginSceneImageGeneration(scene.id); const result = await api.generateBrollScene(project.id, saved.id, regenerationComment?.trim() || undefined); replaceScene(result.scene); setStatus(`Generated ${result.scene.title}. Previous video invalidated; create a new video for this image. Saved locally ✓`); }
    catch (err) { setError(message(err)); try { applyBrollPlan(await api.getBroll(project.id)); } catch { /* Keep original generation error visible. */ } } finally { setBrollGenerating(null); }
  }

  async function importSceneImage(scene: BrollScene) {
    if (!project || brollGenerating || generatingAll) return;
    const upload = startDeviceUpload(IMAGE_ACCEPT, false);
    try { setError(''); setBrollGenerating(scene.id); setStatus(`Choose a local image for ${scene.title}…`); const uploadIds = upload ? await upload(setStatus) : undefined; if (upload && !uploadIds) { setStatus('No image chosen.'); return; } const saved = await saveScene(scene); optimisticallyBeginSceneImageGeneration(scene.id); const result = await api.importBrollImage(project.id, saved.id, uploadIds ?? undefined); replaceScene(result.scene); setStatus(`Manual B-roll image added for ${result.scene.title}. Previous video invalidated. Saved locally ✓`); }
    catch (err) { setError(message(err)); try { applyBrollPlan(await api.getBroll(project.id)); } catch { /* Keep original import error visible. */ } } finally { setBrollGenerating(null); }
  }

  async function importSceneVideo(scene: BrollScene) {
    if (!project || brollGenerating || generatingAll) return;
    const upload = startDeviceUpload(VIDEO_ACCEPT, false);
    try { setError(''); setBrollGenerating(scene.id); setStatus(`Choose a completed video for ${scene.title}…`); const uploadIds = upload ? await upload(setStatus) : undefined; if (upload && !uploadIds) { setStatus('No video chosen.'); return; } const saved = await saveScene(scene); const result = await api.importBrollVideo(project.id, saved.id, uploadIds ?? undefined); replaceScene(result.scene); setStatus(`Manual video attached to ${result.scene.title}. Saved locally ✓`); }
    catch (err) { setError(message(err)); } finally { setBrollGenerating(null); }
  }

  async function changeStillEffect(scene: BrollScene, effect: StillEffect | 'ai') {
    if (!project || brollGenerating || generatingAll) return;
    try {
      setError(''); setBrollGenerating(scene.id);
      setStatus(effect === 'ai' ? `Switching ${scene.title} to AI video…` : `Rendering ${scene.title} with a local still motion effect…`);
      const updated = await api.setBrollStillEffect(project.id, scene.id, effect);
      replaceScene(updated);
      setStatus(effect === 'ai' ? `${updated.title} will use AI video generation.` : `${updated.title} uses a local motion effect and is excluded from AI video batches.`);
    } catch (err) { setError(message(err)); try { applyBrollPlan(await api.getBroll(project.id)); } catch { /* Keep the effect error visible. */ } }
    finally { setBrollGenerating(null); }
  }

  async function syncGoogleFlow() {
    if (!project || !broll || busy || generatingAll || brollGenerating) return;
    try { setError(''); setBusy(true); setStatus('Syncing this project with the local Google Flow catalog…'); const result = await api.syncGoogleFlow(project.id); applyBrollPlan(result.plan); setFlowUnmatched(result.unmatched); setStatus(result.unmatched.length ? `Found ${result.unmatched.length} unassigned Flow video${result.unmatched.length === 1 ? '' : 's'}.` : 'Google Flow project synced. No unassigned downloaded videos found.'); }
    catch (err) { setError(message(err)); } finally { setBusy(false); }
  }

  async function assignGoogleFlowVideo(sceneId: string, mediaId: string) {
    if (!project || busy || generatingAll || brollGenerating) return;
    try { setError(''); setBusy(true); setStatus('Assigning the Flow video to its scene…'); const result = await api.assignGoogleFlowVideo(project.id, sceneId, mediaId); replaceScene(result.scene); setFlowUnmatched((current) => current.filter((video) => video.mediaId !== mediaId)); setStatus(`Flow video assigned to ${result.scene.title}. Saved locally ✓`); }
    catch (err) { setError(message(err)); } finally { setBusy(false); }
  }

  async function deleteScene(scene: BrollScene) {
    if (!project || brollGenerating || generatingAll) return;
    if (!window.confirm(`Delete ${scene.title} from the B-roll plan? Its generated/manual image and video will also be removed.`)) return;
    try { setError(''); setBrollGenerating(scene.id); clearAutosave(scene.id); const plan = await api.deleteBrollScene(project.id, scene.id); applyBrollPlan(plan); setStatus(`Deleted ${scene.title}. Saved locally ✓`); }
    catch (err) { setError(message(err)); } finally { setBrollGenerating(null); }
  }

  function flagMetaBlocked(sceneId: string, error: unknown) {
    if (/Meta ad policy/i.test(message(error))) setMetaBlocked((current) => current.includes(sceneId) ? current : [...current, sceneId]);
  }
  async function fixSceneForMeta(scene: BrollScene) {
    if (!project || brollGenerating || generatingAll) return;
    try {
      setError(''); setBrollGenerating(scene.id); setStatus(`Rewriting ${scene.title} to meet Meta policy, then regenerating image and video prompt…`);
      await saveScene(scene); optimisticallyBeginSceneImageGeneration(scene.id);
      const updated = await api.fixBrollSceneForMeta(project.id, scene.id); replaceScene(updated);
      setMetaBlocked((current) => current.filter((id) => id !== scene.id));
      setStatus(`${updated.title}: new compliant image and video prompt created. Previous video invalidated. Saved locally ✓`);
    } catch (err) { setError(message(err)); try { applyBrollPlan(await api.getBroll(project.id)); } catch { /* Keep the error visible. */ } } finally { setBrollGenerating(null); }
  }

  async function rewriteVideoPrompt(scene: BrollScene) {
    if (!project || brollGenerating || generatingAll) return;
    try { setError(''); setBrollGenerating(scene.id); setStatus(`Writing a motion prompt for ${scene.title}…`); await saveScene(scene); const updated = await api.createBrollVideoPrompt(project.id, scene.id); replaceScene(updated); setStatus(`Video prompt ready for ${updated.title}. Saved locally ✓`); }
    catch (err) { flagMetaBlocked(scene.id, err); setError(message(err)); } finally { setBrollGenerating(null); }
  }

  async function createSceneVideo(scene: BrollScene, regenerationComment?: string) {
    if (!project || brollGenerating || generatingAll) return;
    const provider = broll?.settings.videoProvider || brollSettings.videoProvider || 'grok-cli'; const label = videoProviderLabel(provider);
    if (!videoProviderReady(system, provider)) { setError(`${label} is not ready. Check Settings and authentication.`); return; }
    const promptProvider = broll?.settings.videoPromptProvider || broll?.settings.planningProvider || 'codex-cli';
    if (!scene.videoPrompt && !textProviderConfigured(system, promptProvider)) { setError('The selected video prompt text provider is not ready in Settings.'); return; }
    try { setError(''); setBrollGenerating(scene.id); setStatus(`${scene.videoPrompt ? 'Creating' : 'Writing a prompt, then creating'} video for ${scene.title} with ${label}…`); const saved = await saveScene(scene); const result = await api.createBrollVideo(project.id, saved.id, regenerationComment?.trim() || undefined); replaceScene(result.scene); setStatus(`B-roll video ready for ${result.scene.title} via ${label}. Saved locally ✓`); }
    catch (err) { flagMetaBlocked(scene.id, err); setError(message(err)); try { applyBrollPlan(await api.getBroll(project.id)); } catch { /* Keep the generation error visible. */ } } finally { setBrollGenerating(null); }
  }

  async function finalizeParallelPlan(scenes: BrollScene[]) {
    if (!project || !scenes.length) return;
    await api.updateBrollScene(project.id, scenes[0].id, { title: scenes[0].title });
    applyBrollPlan(await api.getBroll(project.id));
  }

  async function runImageBatch(scenes: BrollScene[], mode: 'all' | 'missing' | 'orientation-changed' | 'selected') {
    if (!project || !broll || generatingAll || brollGenerating) return false;
    if (!scenes.length) { setStatus(mode === 'orientation-changed' ? 'No B-roll images need orientation regeneration.' : mode === 'selected' ? 'Select at least one B-roll card first.' : 'All B-roll images are already present.'); return false; }
    if (!providerReady(system, broll.settings.provider)) { setError(`${providerLabel(broll.settings.provider)} is not configured/available in Settings.`); return false; }
    const profile = imageConcurrencyProfile(broll.settings.provider); const concurrency = resolveConcurrency(imageConcurrency, profile.defaultConcurrency, profile.maxConcurrency); const provider = providerLabel(broll.settings.provider);
    const batchDescription = mode === 'missing' ? 'missing ' : mode === 'orientation-changed' ? 'orientation-changed ' : mode === 'selected' ? 'selected ' : '';
    if (!window.confirm(`Generate ${scenes.length} ${batchDescription}B-roll image${scenes.length === 1 ? '' : 's'} using ${provider} with up to ${concurrency} parallel worker${concurrency === 1 ? '' : 's'}? Existing videos for regenerated images will be cleared.`)) return false;
    setGeneratingAll(true); setParallelRunning([]); setError('');
    try {
      const savedScenes: BrollScene[] = []; for (const scene of scenes) savedScenes.push(await saveScene(scene));
      const failures = await runParallel(savedScenes, concurrency, async (scene) => {
        setParallelRunning((current) => current.includes(scene.id) ? current : [...current, scene.id]);
        optimisticallyBeginSceneImageGeneration(scene.id);
        try { const result = await withTransientRetry(() => api.generateBrollScene(project.id, scene.id)); replaceScene(result.scene); }
        finally { setParallelRunning((current) => current.filter((id) => id !== scene.id)); }
      }, (completed, total, failed) => setStatus(`Generating images in parallel · ${completed}/${total} finished${failed ? ` · ${failed} failed` : ''}`));
      await finalizeParallelPlan(savedScenes); const succeeded = savedScenes.length - failures.length;
      setStatus(`Parallel image generation complete: ${succeeded}/${savedScenes.length} succeeded. Project saved locally ✓`);
      if (failures.length) setError(`${failures.length} image job${failures.length === 1 ? '' : 's'} failed. ${failures[0].error}`);
    } catch (err) { setError(message(err)); }
    finally { setParallelRunning([]); setGeneratingAll(false); }
    return true;
  }

  async function generateAllBroll() { if (broll) await runImageBatch(broll.scenes, 'all'); }
  async function generateMissingBroll() { if (broll) await runImageBatch(broll.scenes.filter((scene) => !scene.imageFile && scene.imageStatus !== 'generating'), 'missing'); }
  async function regenerateSelectedBroll(scenes: BrollScene[]) { return runImageBatch(scenes, 'selected'); }

  async function runVideoPromptBatch(mode: 'all' | 'missing') {
    if (!project || !broll || generatingAll || brollGenerating) return;
    const scenes = broll.scenes.filter((scene) => scene.imageFile && scene.videoTreatment !== 'still' && (mode === 'all' || !scene.videoPrompt));
    if (!scenes.length) { setStatus(mode === 'missing' ? 'All eligible scenes already have motion prompts.' : 'Generate or add at least one B-roll image before creating video prompts.'); return; }
    const promptProvider = broll.settings.videoPromptProvider || broll.settings.planningProvider || 'codex-cli';
    if (!textProviderConfigured(system, promptProvider)) { setError('The selected video prompt text provider is not ready in Settings.'); return; }
    const concurrency = resolveConcurrency(promptConcurrency, 5, 10);
    if (!window.confirm(`${mode === 'missing' ? 'Generate missing' : 'Regenerate all'} motion prompts for ${scenes.length} B-roll image${scenes.length === 1 ? '' : 's'} using up to ${concurrency} parallel worker${concurrency === 1 ? '' : 's'}?${mode === 'all' ? ' This replaces existing motion prompts.' : ''}`)) return;
    setGeneratingAll(true); setParallelRunning([]); setError('');
    try {
      const savedScenes: BrollScene[] = []; for (const scene of scenes) savedScenes.push(await saveScene(scene));
      const failures = await runParallel(savedScenes, concurrency, async (scene) => {
        setParallelRunning((current) => current.includes(scene.id) ? current : [...current, scene.id]);
        try { const updated = await withTransientRetry(() => api.createBrollVideoPrompt(project.id, scene.id), 3); replaceScene(updated); }
        finally { setParallelRunning((current) => current.filter((id) => id !== scene.id)); }
      }, (completed, total, failed) => setStatus(`Generating video prompts in parallel · ${completed}/${total} finished${failed ? ` · ${failed} failed` : ''}`));
      for (const failure of failures) flagMetaBlocked(failure.item.id, failure.error);
      await finalizeParallelPlan(savedScenes); const succeeded = savedScenes.length - failures.length;
      setStatus(`Motion prompt ${mode === 'missing' ? 'retry' : 'regeneration'} complete: ${succeeded}/${savedScenes.length} succeeded. Project saved locally ✓`);
      if (failures.length) setError(`${failures.length} video prompt job${failures.length === 1 ? '' : 's'} failed. ${failures[0].error}`);
    } catch (err) { setError(message(err)); }
    finally { setParallelRunning([]); setGeneratingAll(false); }
  }

  async function generateAllVideoPrompts() { await runVideoPromptBatch('all'); }
  async function generateMissingVideoPrompts() { await runVideoPromptBatch('missing'); }

  async function runVideoBatch(scenes: BrollScene[], mode: 'all' | 'missing') {
    if (!project || !broll || generatingAll || brollGenerating) return;
    const provider = broll.settings.videoProvider || 'grok-cli'; const providerName = videoProviderLabel(provider);
    if (!videoProviderReady(system, provider)) { setError(`${providerName} is not ready. Check Settings and authentication.`); return; }
    if (!scenes.length) { setStatus(mode === 'missing' ? 'All eligible B-roll videos are already present.' : 'Generate or add at least one B-roll image before creating videos.'); return; }
    const profile = videoConcurrencyProfile(provider); const concurrency = resolveConcurrency(videoConcurrency, profile.defaultConcurrency, profile.maxConcurrency);
    if (!window.confirm(`${mode === 'missing' ? 'Create the' : 'Create'} ${scenes.length} ${mode === 'missing' ? 'missing ' : ''}B-roll video${scenes.length === 1 ? '' : 's'} with ${providerName} using up to ${concurrency} parallel worker${concurrency === 1 ? '' : 's'}?${provider === 'google-flow' ? ' Each generation uses your signed-in Google Flow account credits.' : ''}`)) return;
    setGeneratingAll(true); setParallelRunning([]); setError('');
    try {
      const savedScenes: BrollScene[] = []; for (const scene of scenes) savedScenes.push(await saveScene(scene));
      const failures = await runParallel(savedScenes, concurrency, async (scene) => {
        setParallelRunning((current) => current.includes(scene.id) ? current : [...current, scene.id]);
        try { const result = await withTransientRetry(() => api.createBrollVideo(project.id, scene.id), 3); replaceScene(result.scene); }
        finally { setParallelRunning((current) => current.filter((id) => id !== scene.id)); }
      }, (completed, total, failed) => setStatus(`Creating B-roll videos with ${providerName} · ${completed}/${total} finished${failed ? ` · ${failed} failed` : ''}`));
      await finalizeParallelPlan(savedScenes); const succeeded = savedScenes.length - failures.length;
      setStatus(`Video generation complete with ${providerName}: ${succeeded}/${savedScenes.length} succeeded. Project saved locally ✓`);
      if (failures.length) setError(`${failures.length} video job${failures.length === 1 ? '' : 's'} failed. ${failures[0].error}`);
    } catch (err) { setError(message(err)); }
    finally { setParallelRunning([]); setGeneratingAll(false); }
  }

  async function generateAllVideos() { if (broll) await runVideoBatch(broll.scenes.filter((scene) => scene.imageFile && scene.videoTreatment !== 'still'), 'all'); }
  async function generateMissingVideos() { if (broll) await runVideoBatch(broll.scenes.filter((scene) => scene.imageFile && scene.videoTreatment !== 'still' && !hasCurrentSceneVideo(scene)), 'missing'); }

  async function selectThumbnailReferences() {
    if (!project || thumbnailBusy) return;
    const upload = startDeviceUpload(IMAGE_ACCEPT, true);
    try {
      setThumbnailBusy(true); setError(''); setStatus('Choose reference thumbnails and/or your clinic logo…');
      const uploadIds = upload ? await upload(setStatus) : undefined;
      if (upload && !uploadIds) { setStatus('No image chosen.'); return; }
      const state = await api.selectThumbnailReferences(project.id, uploadIds ?? undefined);
      setThumbnail(state); setThumbnailHook(state.hook ?? thumbnailHook);
      setStatus(`Prepared ${state.references.length} compressed thumbnail reference image${state.references.length === 1 ? '' : 's'} ✓`);
    } catch (err) { setError(message(err)); }
    finally { setThumbnailBusy(false); }
  }

  async function generateThumbnail() {
    if (!project || thumbnailBusy) return;
    const provider = broll?.settings.provider ?? brollSettings.provider;
    if (provider !== 'gemini' && provider !== 'codex-cli') { setError('Choose Gemini API or Codex CLI as the image provider for reference-driven thumbnail generation.'); return; }
    try {
      setThumbnailBusy(true); setError(''); setStatus(`Generating branded reel thumbnail with ${providerLabel(provider)}…`);
      const state = await api.generateThumbnail(project.id, thumbnailHook.trim() || undefined);
      setThumbnail(state); setThumbnailHook(state.hook ?? thumbnailHook);
      setStatus('Branded 9:16 thumbnail generated from your compressed style references ✓');
    } catch (err) { setError(message(err)); }
    finally { setThumbnailBusy(false); }
  }

  async function exportBaseVideo(mode: 'fast' | 'quality') { if (!project || exportRunning) return; await startExport('Choose cleaned-video destination…', () => api.exportVideo(project.id, mode)); }
  async function exportBrollVideo(mode: 'fast' | 'quality') { if (!project || !broll || exportRunning) return; await startExport('Choose B-roll-video destination…', () => api.exportBrollVideo(project.id, mode)); }
  async function exportLiveEditor(timeline: import('@cjcut/editor').CJCutProject) {
    if (!project || exportRunning || busy) return;
    await startExport('Saving CJCut timeline and choosing MP4 destination…', async () => {
      await api.saveEditorProject(project.id, timeline);
      return api.exportEditorVideo(project.id, 'quality');
    });
  }
  async function startExport(label: string, starter: () => Promise<{ outputPath: string; encoder: string; hardware: boolean }>) {
    try { setBusy(true); setError(''); setStatus(label); const started = await starter(); setExportJob({ state: 'running', progress: 0, outTime: '00:00:00.000000', speed: '', frame: 0, outputPath: started.outputPath, encoder: started.encoder }); setStatus(`Exporting with ${started.encoder}${started.hardware ? ' hardware acceleration' : ''}…`); }
    catch (err) { setError(message(err)); } finally { setBusy(false); }
  }
  async function stopExport() { if (!project || !exportRunning) return; try { setStatus('Stopping export safely…'); await api.stopExport(project.id); } catch (err) { setError(message(err)); } }
  async function exportAssets() { if (!project || !broll) return; await action('Choose a folder for B-roll assets + timing data…', async () => { const result = await api.exportBrollAssets(project.id); setStatus(`B-roll package exported: ${result.destination}`); }); }
  function exportEditableProject(target?: Project) {
    const selected = target ?? project; if (!selected) return;
    setProjectExportDialog({ project: selected, options: defaultProjectExportOptions(selected) });
  }
  function changeProjectExportOption(key: keyof ProjectExportOptions, value: boolean) {
    setProjectExportDialog((current) => current ? { ...current, options: { ...current.options, [key]: value } } : current);
  }
  function setAllProjectExportOptions(enabled: boolean) {
    setProjectExportDialog((current) => current ? {
      ...current,
      options: enabled ? defaultProjectExportOptions(current.project) : emptyProjectExportOptions(),
    } : current);
  }
  async function confirmEditableProjectExport() {
    const dialog = projectExportDialog; if (!dialog) return;
    if (!Object.values(dialog.options).some(Boolean)) { setError('Select at least one item to export.'); return; }
    try {
      setBusy(true); setError(''); setStatus('Choose destination for editable project ZIP…');
      const result = await api.exportProjectZip(dialog.project.id, dialog.options);
      if (result.downloadUrl) window.location.href = result.downloadUrl;
      setStatus(`Editable project ZIP exported: ${result.downloadUrl ? 'downloading to this device' : result.destination} · ${result.files} packaged file${result.files === 1 ? '' : 's'}`);
      setProjectExportDialog(null);
    } catch (err) { setError(message(err)); } finally { setBusy(false); }
  }

  const ready = Boolean(
    system?.ffmpeg.installed && system?.ffprobe.installed && system?.transcription?.configured
    && textProviderConfigured(system, settingsForm.cleanProvider as TextProvider)
    && textProviderConfigured(system, settingsForm.planningProvider as TextProvider),
  );
  const capabilities = system?.ffmpeg.capabilities;
  const ffmpegDetail = system?.ffmpeg.path ? `${system.ffmpeg.path}${capabilities?.videoToolboxDecode ? ' · VT decode' : ''}${capabilities?.h264VideoToolbox ? ' · H264 VT' : ''}${capabilities?.hevcVideoToolbox ? ' · HEVC VT' : ''}` : 'Not detected';
  const sourceClips = project?.clips ?? [];
  const stageFacts = project ? workflowFacts(project, words.length, Boolean(edl), broll, thumbnail) : null;
  const stageSteps = stageFacts ? workflowSteps(stageFacts) : [];
  const chooseStage = (next: WorkflowStage) => { setActiveStage(next); setQuickEditorOpen(false); setError(''); };
  const liveEditorProps = project ? {
    project, words, edl, broll, exportVideo: exportLiveEditor, exportJob,
    onStopExport: stopExport, exportBusy: busy || exportRunning,
  } : null;

  // Everyone gets the PractiReel phone app; the owner's old step-by-step editor opens with ?advanced=1.
  // The owner on a computer gets the console; phones (and ?phone=1 links from the console) get the phone app.
  const showConsole = me?.role === 'admin' && !phoneForced && !reelLink && (ownerView ? ownerView === 'console' : wide);
  if ((me?.role === 'admin' || me?.workspace?.stickReels) && new URLSearchParams(window.location.search).get('mode') === 'stick-reel') return <StickReel />;
  if (!advanced || isMember || (reelLink && customers)) return showConsole ? <Console me={me} /> : <>{customers && me?.role === 'admin' && <a className="customers-back" href={customers.href}>‹ {customers.label}</a>}<PhoneApp key={me?.username ?? ''} me={me} onMe={setMe} /></>;
  return (
    <main className="shell">
      <header className="topbar">
        <div><span className="eyebrow">{isMember ? me?.workspace?.name ?? 'YOUR REELS' : 'LOCAL AI VIDEO PIPELINE'}</span><h1>Video Cleaner</h1></div>
        {isMember ? <div className="headerActions"><button className="ghost" onClick={() => void fetch('/api/logout', { method: 'POST' }).then(() => window.location.replace('/login'))}>Log out</button></div> : <div className="headerActions">
          <span className={`readyBadge ${ready ? 'ready' : ''}`}>{ready ? 'Core ready' : 'Setup required'}</span>
          <a className="ghost" href="/?advanced=0" style={{ color: 'inherit', padding: '11px 14px', textDecoration: 'none' }}>Owner console</a>
          {me?.role === 'admin' && <a className="ghost" href="/?mode=stick-reel">Stick-figure reels</a>}
          <button className="ghost" onClick={() => setAccountsOpen((value) => !value)}>Accounts</button>
          {project && <button className="ghost" onClick={() => void closeProject()} disabled={busy || exportRunning || generatingAll}>Projects</button>}
          <button className="ghost" onClick={() => setSettingsOpen((value) => !value)}>Settings</button>
          {project && <button className="ghost" onClick={pick} disabled={busy || exportRunning || generatingAll || !system?.ffprobe.installed}>New project</button>}
        </div>}
      </header>
      {accountsOpen && !isMember && <AccountsPanel onClose={() => { setAccountsOpen(false); void api.me().then(setMe).catch(() => undefined); }} />}

      {settingsOpen && !isMember && <SettingsPanel agyModels={agyModels} codexModels={codexModels} refreshAgyModels={refreshAgyModels} refreshCodexModels={refreshCodexModels} system={system} form={settingsForm} setForm={setSettingsForm} save={saveSettings} refresh={refreshSystem} disabled={busy || exportRunning || generatingAll} ffmpegDetail={ffmpegDetail} />}

      {!(advanced && !isMember) ? (autoProjectId ? <AutoReelProgress projectId={autoProjectId} onClose={() => { setAutoProjectId(''); void refreshProjects(); }} /> : <><AutoReelLauncher me={me} busy={busy} onStarted={(id) => setAutoProjectId(id)} onError={(text) => setError(text)} /><ReelList projects={recentProjects} onOpen={(id) => setAutoProjectId(id)} /></>) : !project && autoProjectId ? <AutoReelProgress projectId={autoProjectId} onOpenEditor={(saved) => { setAutoProjectId(''); void openProject(saved); }} onClose={() => { setAutoProjectId(''); void refreshProjects(); }} /> : !project ? <><AutoReelLauncher me={me} busy={busy} onStarted={(id) => setAutoProjectId(id)} onError={(text) => setError(text)} /><ProjectLibrary projects={recentProjects} busy={busy} onNew={pick} onOpen={(saved) => void openProject(saved)} onRename={(saved) => void renameProject(saved)} onDelete={(saved) => void deleteProject(saved)} onRelink={(saved) => void relinkProject(saved)} onExport={(saved) => void exportEditableProject(saved)} onRefresh={() => void refreshProjects()} /></> : <>
        {activeStage === 'upload' ? <>
        <section className={`source panel ${project.sourceAvailable ? '' : 'missingSourcePanel'}`}>
          <div className="sourceSummary"><div><span className="label">{project.sourceAvailable ? 'BASE VIDEO TIMELINE' : 'BASE CLIP MISSING'}</span><strong>{project.name}</strong><small>{sourceClips.length > 1 ? `${sourceClips.length} clips play continuously in the order below.` : `${project.sourceName} · Add more clips at any time.`} Original media stays untouched.</small></div><div className="sourceRight"><div className="chips"><span>{project.media.width}×{project.media.height}</span><span>{String(project.media.videoCodec).toUpperCase()}</span>{project.media.frameRate ? <span>{project.media.frameRate.toFixed(2)} fps</span> : null}<span>{(project.media.size / 1024 / 1024 / 1024).toFixed(2)} GB</span>{project.media.hdr && <span className="warn">HDR</span>}</div><div className="sourceActions"><button className="primary" onClick={() => void addProjectClips()} disabled={busy || exportRunning || generatingAll || !system?.ffprobe.installed}>+ Add base clips</button><button onClick={() => exportEditableProject()} disabled={busy || exportRunning || generatingAll}>Export editable ZIP</button>{!project.sourceAvailable && <button className="danger" onClick={() => void relinkProject(project)} disabled={busy || generatingAll}>Relink missing clip</button>}</div></div></div>
          {sourceClips.length > 0 && <div className="clipTimeline"><div className="clipTimelineHead"><strong>Playback order</strong><span>Add clips in separate selections, then arrange them here.</span></div>{sourceClips.map((clip, index) => <div className="clipTimelineRow" key={clip.id}><span className="clipOrder">{index + 1}</span><div><strong>{clip.sourceName}</strong><small>{formatTime(clip.duration)} · timeline {formatTime(clip.timelineStart)}–{formatTime(clip.timelineEnd)}</small></div><div className="clipOrderActions"><button onClick={() => void moveProjectClip(index, -1)} disabled={busy || exportRunning || generatingAll || index === 0} aria-label={`Move ${clip.sourceName} earlier`}>↑</button><button onClick={() => void moveProjectClip(index, 1)} disabled={busy || exportRunning || generatingAll || index === sourceClips.length - 1} aria-label={`Move ${clip.sourceName} later`}>↓</button>{sourceClips.length > 1 && <button className="danger" onClick={() => void removeProjectClip(clip)} disabled={busy || exportRunning || generatingAll} aria-label={`Remove ${clip.sourceName}`}>Remove</button>}</div></div>)}</div>}
        </section>
        <div className="creatorNextActions panel"><div><strong>Source ready?</strong><small>Cleaning is optional. You can edit raw footage immediately or plan B-roll directly.</small></div><button onClick={() => chooseStage('clean')}>Clean dialogue →</button><button onClick={() => chooseStage('story')}>Skip to B-roll plan</button><button className="primary" onClick={() => chooseStage('editor')} disabled={!project.sourceAvailable}>Edit now ↗</button></div>
        </> : <div className="creatorProjectStrip panel"><div><span className="label">CURRENT PROJECT</span><strong>{project.name}</strong><small>{sourceClips.length || 1} base clip(s) · {formatTime(project.media.duration)} · {project.media.width || '?'}×{project.media.height || '?'} · {project.sourceAvailable ? 'Source ready' : 'Source needs relink'}</small></div><button onClick={() => chooseStage('upload')}>Manage source clips</button></div>}
        {!project.sourceAvailable && <div className="sourceWarning panel"><strong>Your project data is safe.</strong><span>Transcript, EDL and B-roll assets can still be resumed locally. Relink the original video before proxy creation or final render.</span></div>}
        <WorkflowNavigator projectName={project.name} steps={stageSteps} active={activeStage} onNavigate={chooseStage} onProjects={() => void closeProject()} onOpenEditor={() => { if (activeStage !== 'editor') setQuickEditorOpen((open) => !open); }} previewOpen={quickEditorOpen} />
        {activeStage === 'clean' && <>

        <section className="workflow"><aside className="panel controls"><h3>Dialogue flow</h3><button onClick={prepare} disabled={busy || exportRunning || !!proxyUrl || !system?.ffmpeg.installed || !project.sourceAvailable}>1. Create proxy + audio</button><button onClick={transcribe} disabled={busy || exportRunning || !system?.transcription?.configured || !!words.length}>2. Transcribe audio</button><label>Cleanup intensity<select value={intensity} onChange={(e) => setIntensity(e.target.value as typeof intensity)}><option value="aggressive">Aggressive · each idea once</option><option value="balanced">Balanced</option><option value="light">Light</option></select></label><label>Target length (seconds, optional)<input type="number" inputMode="numeric" min={10} max={600} placeholder="e.g. 50" value={targetSeconds} onChange={(e) => setTargetSeconds(e.target.value)} /></label><ModelPicker title="Cleaning AI" provider={settingsForm.cleanProvider as TextProvider} model={settingsForm.cleanModel} system={system} agyModels={agyModels} codexModels={codexModels} onProvider={(value) => setSettingsForm((current) => ({ ...current, cleanProvider: value, cleanModel: '' }))} onModel={(value) => setSettingsForm((current) => ({ ...current, cleanModel: value }))} refreshAgy={() => void refreshAgyModels()} refreshCodex={() => void refreshCodexModels()} busy={busy || exportRunning} /><button onClick={clean} disabled={busy || exportRunning || !textProviderConfigured(system, settingsForm.cleanProvider as TextProvider)}>3. Clean with selected model</button><div className="divider" /><button onClick={() => exportBaseVideo('quality')} disabled={busy || exportRunning || !edl || !project.sourceAvailable}>Export cleaned video only</button>{exportJob && exportJob.state !== 'idle' && <ExportProgress job={exportJob} onStop={stopExport} />}</aside>
          <section className="workspace"><div className="panel playerCard">{proxyUrl ? <video ref={videoRef} src={proxyUrl} controls onPlay={startPreviewGuard} onPause={stopPreviewGuard} onEnded={stopPreviewGuard} onTimeUpdate={syncPreview} onSeeked={syncPreview} /> : <div className="emptyPlayer">Proxy is optional for standalone B-roll. Saved projects restore it automatically when available.</div>}</div><div className="panel transcriptCard"><div className="sectionTitle"><div><span className="label">EDIT DECISION LIST</span><h3>Transcript</h3></div><span className="legend"><i /> kept <i className="removedDot" /> removed</span></div>{words.length ? <div className="transcript">{words.map((word, i) => <button key={word.id} className={`word ${keepMask[i] ? 'kept' : 'removed'}`} title={`${word.start.toFixed(2)}s – ${word.end.toFixed(2)}s`} onClick={() => toggleWord(i)}>{word.text}</button>)}</div> : <p className="muted">No transcript yet. Raw/asset-only B-roll planning can create it automatically.</p>}</div></section>
        </section>
        <div className="creatorNextActions panel"><div><strong>Review your dialogue</strong><small>You can clean, manually adjust the transcript, plan B-roll from raw video, or open Live Editor at any time.</small></div><button className="primary" onClick={() => chooseStage('story')}>Plan B-roll →</button><button onClick={() => chooseStage('editor')}>Edit current video</button></div>
        </>}
        {(activeStage === 'story' || activeStage === 'assets' || activeStage === 'thumbnail') &&         <BrollWorkspace focus={activeStage === 'thumbnail' ? 'thumbnail' : activeStage === 'story' ? 'story' : 'assets'} project={project} system={system} plan={broll} settings={brollSettings} setSettings={setBrollSettings} changeBrollModelSetting={changeBrollModelSetting} agyModels={agyModels} codexModels={codexModels} refreshAgyModels={refreshAgyModels} refreshCodexModels={refreshCodexModels} changeThumbnailProvider={changeThumbnailProvider} drafts={sceneDrafts} changeDraft={changeDraft} changeSceneLayout={changeSceneLayout} changeSceneAspect={changeSceneAspect} changeVideoProvider={changeVideoProvider} changeVideoAudio={changeVideoAudio} previewScene={previewScene} previewingScene={previewingScene} planBroll={planBroll} generateScene={generateScene} importSceneImage={importSceneImage} importSceneVideo={importSceneVideo} deleteScene={deleteScene} rewriteVideoPrompt={rewriteVideoPrompt} createSceneVideo={createSceneVideo} generateAll={generateAllBroll} generateMissing={generateMissingBroll} regenerateSelected={regenerateSelectedBroll} generateAllVideoPrompts={generateAllVideoPrompts} generateMissingVideoPrompts={generateMissingVideoPrompts} generateAllVideos={generateAllVideos} generateMissingVideos={generateMissingVideos} saveScene={saveScene} generating={brollGenerating} layoutSaving={layoutSaving} parallelRunning={parallelRunning} generatingAll={generatingAll} busy={busy || exportRunning} exportAssets={exportAssets} exportVideo={() => exportBrollVideo('quality')} imageConcurrency={imageConcurrency} setImageConcurrency={setImageConcurrency} videoConcurrency={videoConcurrency} setVideoConcurrency={setVideoConcurrency} promptConcurrency={promptConcurrency} setPromptConcurrency={setPromptConcurrency} changeStillEffect={changeStillEffect} flowUnmatched={flowUnmatched} syncGoogleFlow={syncGoogleFlow} assignGoogleFlowVideo={assignGoogleFlowVideo} thumbnail={thumbnail} thumbnailHook={thumbnailHook} setThumbnailHook={setThumbnailHook} thumbnailBusy={thumbnailBusy} selectThumbnailReferences={selectThumbnailReferences} generateThumbnail={generateThumbnail} fixSceneForMeta={fixSceneForMeta} metaBlocked={metaBlocked} />}
        {activeStage === 'story' && <MotionGraphics projectId={project.id} system={system} agyModels={agyModels} codexModels={codexModels} refreshAgy={refreshAgyModels} refreshCodex={refreshCodexModels} brollPlanned={Boolean(broll?.scenes.length)} workflowMode={brollSettings.workflowMode} locked={busy || exportRunning} defaultProvider={(brollSettings.planningProvider || 'codex-cli') as TextProvider} defaultModel={brollSettings.planningModel || ''} onStatus={setStatus} onError={setError} />}
        {activeStage === 'story' && <div className="creatorNextActions panel"><div><strong>Make your scenes visible</strong><small>Generate images for selected story beats. The editor still works without B-roll.</small></div><button className="primary" onClick={() => chooseStage('assets')}>Create B-roll assets →</button><button onClick={() => chooseStage('editor')}>Edit without B-roll</button></div>}
        {activeStage === 'assets' && <div className="creatorNextActions panel"><div><strong>Use what is ready</strong><small>Images work as B-roll even if videos are missing; return later to generate motion.</small></div><button className="primary" onClick={() => chooseStage('editor')}>Edit with current assets →</button><button onClick={() => chooseStage('thumbnail')}>Create optional thumbnail</button></div>}
        {activeStage === 'thumbnail' && <div className="creatorNextActions panel"><div><strong>Thumbnail is optional</strong><small>Continue to export with or without a finished cover.</small></div><button className="primary" onClick={() => chooseStage('export')}>Go to export →</button><button onClick={() => chooseStage('editor')}>Continue editing</button></div>}
        {activeStage === 'editor' && liveEditorProps && <LiveEditor {...liveEditorProps} />}
        {activeStage === 'editor' && <div className="creatorNextActions panel"><div><strong>Video ready to render?</strong><small>Your current CJCut timeline is the final MP4 source. You can revisit any earlier step later.</small></div><button className="primary" onClick={() => chooseStage('export')}>Export options →</button><button onClick={() => chooseStage('assets')}>Return to B-roll</button></div>}
        {activeStage === 'export' && <section className="creatorExportStage">
          <div className="panel creatorExportHero"><div><span className="label">FINAL VIDEO · EDITOR-FIRST</span><h3>Export exactly what you edited</h3><p>Open the CJCut timeline, preview the current layers, and select “Export edited MP4”. Your trims, splits, layer visibility and B-roll positioning are used by the final renderer. You can also export without B-roll or a thumbnail.</p><button className="primary" onClick={() => chooseStage('editor')} disabled={!project.sourceAvailable}>Open editor & export MP4 ↗</button></div><div className="creatorExportFacts"><span>{stageFacts?.clipCount ?? 0} base clip(s)</span><span>{stageFacts?.imagesReady ?? 0} B-roll images</span><span>{stageFacts?.videosReady ?? 0} B-roll videos</span><span>{thumbnail?.hasImage ? 'Thumbnail ready' : 'Thumbnail optional'}</span></div></div>
          <div className="creatorExportOptions">
            <div className="panel"><h3>Cleaned / source-only MP4</h3><p>Use the original pipeline export if you do not need CJCut layers. Cleaning is optional.</p><button onClick={() => exportBaseVideo('quality')} disabled={busy || exportRunning || !project.sourceAvailable}>Export base video</button></div>
            <div className="panel"><h3>Editable project ZIP</h3><p>Download source clips, B-roll, timestamps, captions and selected assets.</p><button onClick={() => exportEditableProject()} disabled={busy || generatingAll}>Choose ZIP contents</button></div>
            <div className="panel"><h3>B-roll-only assets</h3><p>Export any available assets independently of the completed video.</p><button onClick={exportAssets} disabled={busy || generatingAll || !broll}>Export available B-roll</button></div>
            <div className="panel"><h3>Thumbnail</h3><p>{thumbnail?.hasImage ? 'Your branded cover is ready.' : 'A thumbnail is not required to export video.'}</p>{thumbnail?.hasImage ? <img className="creatorExportThumbnail" src={api.thumbnailImageUrl(project.id, thumbnail.generatedAt)} alt="Generated thumbnail" /> : <button onClick={() => chooseStage('thumbnail')}>Create optional cover</button>}</div>
          </div>
          {exportJob && exportJob.state !== 'idle' && <ExportProgress job={exportJob} onStop={stopExport} />}
        </section>}
        {quickEditorOpen && activeStage !== 'editor' && liveEditorProps && <div className="creatorEditorOverlay" role="dialog" aria-modal="true" aria-label="Quick live editor"><div className="creatorEditorOverlayBar"><div><strong>Live Editor</strong><small>Changes are saved locally. Close to return to {stageSteps.find((step) => step.id === activeStage)?.label || 'your workflow'}.</small></div><div><button onClick={() => { setQuickEditorOpen(false); setActiveStage('editor'); }}>Open full editor</button><button className="primary" onClick={() => setQuickEditorOpen(false)}>Back to workflow ✕</button></div></div><LiveEditor {...liveEditorProps} /></div>}

      </>}
      <footer className="statusbar"><span className={busy || exportRunning || generatingAll ? 'pulse' : ''}>{busy || exportRunning || generatingAll ? '●' : '○'}</span> {status}{error && <strong className="error">{error}</strong>}</footer>
      {scenePreview && <ScenePreviewModal preview={scenePreview} close={() => setScenePreview(null)} />}
      {projectExportDialog && <ProjectExportModal dialog={projectExportDialog} busy={busy} changeOption={changeProjectExportOption} selectAll={() => setAllProjectExportOptions(true)} clearAll={() => setAllProjectExportOptions(false)} cancel={() => setProjectExportDialog(null)} confirm={() => void confirmEditableProjectExport()} />}
    </main>
  );
}

function SettingsPanel({ system, form, setForm, save, refresh, agyModels, codexModels, refreshAgyModels, refreshCodexModels, disabled, ffmpegDetail }: any) {
  return <section className="panel settingsPanel">
    <div className="modelSettingsGrid"><ModelPicker title="Cleaning model" provider={form.cleanProvider} model={form.cleanModel} system={system} agyModels={agyModels} codexModels={codexModels} onProvider={(value) => setForm((current: any) => ({ ...current, cleanProvider: value, cleanModel: '' }))} onModel={(value) => setForm((current: any) => ({ ...current, cleanModel: value }))} refreshAgy={refreshAgyModels} refreshCodex={refreshCodexModels} busy={disabled} /><ModelPicker title="Default B-roll planning + animation model" provider={form.planningProvider} model={form.planningModel} system={system} agyModels={agyModels} codexModels={codexModels} onProvider={(value) => setForm((current: any) => ({ ...current, planningProvider: value, planningModel: '' }))} onModel={(value) => setForm((current: any) => ({ ...current, planningModel: value }))} refreshAgy={refreshAgyModels} refreshCodex={refreshCodexModels} busy={disabled} /></div>
    <div className="sectionTitle"><div><span className="label">LOCAL DEPENDENCIES + IMAGE / VIDEO PROVIDERS</span><h3>Settings</h3></div><button onClick={refresh} disabled={disabled}>Re-check</button></div>
    <div className="systemGrid"><SystemItem label="AGY CLI" ok={Boolean(system?.agy?.installed)} detail={system?.agy?.installed ? `${system.agy.path}${agyModels.length ? ` · ${agyModels.length} models` : ''}` : 'Not detected'} /><SystemItem label="Codex CLI" ok={Boolean(system?.codex.installed && system?.codex.authenticated)} detail={system?.codex.path ?? 'Not detected'} /><SystemItem label="Claude Code CLI" ok={Boolean(system?.claude?.installed && system?.claude?.authenticated)} detail={system?.claude?.path ?? 'Not detected'} /><SystemItem label="Grok CLI" ok={Boolean(system?.grok.installed)} detail={system?.grok.path ?? 'Not detected'} /><SystemItem label="Grok Video" ok={Boolean(system?.videoProviders?.grokCli.configured)} detail={system?.videoProviders?.grokCli.configured ? system.videoProviders.grokCli.model : 'Grok CLI not detected'} /><SystemItem label="Google Flow" ok={Boolean(system?.videoProviders?.googleFlow.configured)} detail={system?.videoProviders?.googleFlow.configured ? `${system.videoProviders.googleFlow.model} · profile ${system.videoProviders.googleFlow.profile}` : system?.gflow?.installed ? 'Installed · sign in with gflow auth login' : 'gflow CLI not detected'} /><SystemItem label="Magnific Video" ok={Boolean(system?.videoProviders?.magnific.configured)} detail={system?.videoProviders?.magnific.configured ? system.videoProviders.magnific.model : 'API key missing'} /><SystemItem label="FFmpeg" ok={Boolean(system?.ffmpeg.installed)} detail={ffmpegDetail} /><SystemItem label="ElevenLabs" ok={Boolean(system?.elevenLabs.configured)} detail={system?.elevenLabs.configured ? 'API key configured' : 'API key missing'} /><SystemItem label="Gemini Images" ok={Boolean(system?.imageProviders?.gemini.configured)} detail={system?.imageProviders?.gemini.model ?? 'Not configured'} /><SystemItem label="OpenAI Images" ok={Boolean(system?.imageProviders?.openai.configured)} detail={system?.imageProviders?.openai.model ?? 'Not configured'} /></div>
    <div className="settingsGrid">
      <label>Default image provider<select value={form.imageProvider} onChange={(e) => setForm({ ...form, imageProvider: e.target.value })}><option value="chatgpt-browser">Codex image gen → ChatGPT in Chrome if it fails (your plan)</option><option value="codex-cli">Codex image gen only (no ChatGPT backup)</option><option value="gemini">Gemini API (pay per picture)</option><option value="openai">OpenAI Images API (pay per picture)</option><option value="grok-cli">Grok CLI · experimental</option></select></label>
      <label>Codex image model<input value={form.codexImageModel} onChange={(e) => setForm({ ...form, codexImageModel: e.target.value })} placeholder="gpt-6-luna" list="codexImageModels" /><datalist id="codexImageModels">{(codexModels ?? []).map((m: any) => <option key={m.id ?? m} value={m.id ?? m} />)}</datalist></label>
      <label>Codex image effort<select value={form.codexImageEffort} onChange={(e) => setForm({ ...form, codexImageEffort: e.target.value })}><option value="">Default (low · light)</option><option value="low">Low · light</option><option value="medium">Medium</option><option value="high">High</option><option value="xhigh">Extra high</option></select></label>
      <div className="settingsSection wide"><small>Every picture (B-roll, cartoons, stick, hybrid, covers, faces, brand) is made by Codex image gen with this model and effort; ChatGPT in Chrome makes only the ones Codex could not. A picture step in the owner console AI map can set its own.</small></div>
      <div className="settingsSection wide"><strong>AI engines (like story-reels)</strong><small>Each task runs on the Claude CLI or Codex CLI on this computer, with its own model and effort. Pictures in Chrome = ChatGPT images driven through the browser.</small></div>
      <label>Cleaning effort<select value={form.cleanEffort} onChange={(e) => setForm({ ...form, cleanEffort: e.target.value })}><option value="">Default (medium)</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="xhigh">Extra high</option><option value="max">Max</option></select></label>
      <label>Planning effort (B-roll)<select value={form.planningEffort} onChange={(e) => setForm({ ...form, planningEffort: e.target.value })}><option value="">Default (medium)</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="xhigh">Extra high</option><option value="max">Max</option></select></label>
      <label>Pictures in Chrome: who drives the browser<select value={form.picturesProvider} onChange={(e) => setForm({ ...form, picturesProvider: e.target.value })}><option value="">Default (Claude CLI)</option><option value="claude">Claude CLI</option><option value="codex">Codex CLI</option></select></label>
      <label>Pictures model<input value={form.picturesModel} onChange={(e) => setForm({ ...form, picturesModel: e.target.value })} placeholder={form.picturesProvider === 'codex' ? 'Codex default' : 'claude-sonnet-5-5'} /></label>
      <label>Pictures effort<select value={form.picturesEffort} onChange={(e) => setForm({ ...form, picturesEffort: e.target.value })}><option value="">Default (medium)</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="xhigh">Extra high</option><option value="max">Max</option></select></label>
      <label>Transcription<select value={form.sttProvider} onChange={(e) => setForm({ ...form, sttProvider: e.target.value })}><option value="">Default ({system?.transcription?.provider === 'elevenlabs' ? 'ElevenLabs' : 'Gemini'})</option><option value="gemini">Gemini · Malayalam + English</option><option value="elevenlabs">ElevenLabs Scribe</option></select></label>
      <label>ElevenLabs API key<input type="password" value={form.elevenLabsApiKey} onChange={(e) => setForm({ ...form, elevenLabsApiKey: e.target.value })} placeholder={system?.elevenLabs.configured ? 'Configured — enter only to replace' : 'xi-…'} /></label>
      <div className="settingsSection wide"><strong>Instagram posting (PostPilot)</strong><small>Finished reels are scheduled to each account's own Instagram through PostPilot. Easiest: owner console → AI engines → Connect PostPilot, then Connect Instagram on each customer. A key pasted here works too.</small></div>
      <label>PostPilot address<input value={form.postpilotUrl} onChange={(e) => setForm({ ...form, postpilotUrl: e.target.value })} placeholder="https://postpilot.example.workers.dev" /></label>
      <label>PostPilot API key<input type="password" value={form.postpilotApiKey} onChange={(e) => setForm({ ...form, postpilotApiKey: e.target.value })} placeholder={system?.postpilot?.keySaved ? 'Configured — enter only to replace' : 'ppk_…'} /></label>
      <div className="settingsSection wide"><strong>API engines (customer accounts)</strong><small>Accounts set to "API keys" in Accounts always use these for cleaning, planning and the caption, and Gemini for pictures. In-house accounts keep the engines above.</small></div>
      <label>Claude API key<input type="password" value={form.anthropicApiKey} onChange={(e) => setForm({ ...form, anthropicApiKey: e.target.value })} placeholder={system?.apiEngines?.anthropic.configured ? 'Configured — enter only to replace' : 'sk-ant-…'} /></label>
      <label>Claude API model<input value={form.apiTextModel} onChange={(e) => setForm({ ...form, apiTextModel: e.target.value })} placeholder={system?.apiEngines?.anthropic.model || 'claude-opus-5-5'} /></label>
      <label>Claude API effort<select value={form.apiEffort} onChange={(e) => setForm({ ...form, apiEffort: e.target.value })}><option value="">Default (medium)</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="xhigh">Extra high</option><option value="max">Max</option></select></label>
      <label>Gemini API key<input type="password" value={form.geminiApiKey} onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })} placeholder={system?.imageProviders?.gemini.configured ? 'Configured — enter only to replace' : 'AIza…'} /></label>
      <label>Gemini image model<input value={form.geminiImageModel} onChange={(e) => setForm({ ...form, geminiImageModel: e.target.value })} placeholder={system?.imageProviders?.gemini.model || 'gemini-3.1-flash-image'} /></label>
      <label>OpenAI API key<input type="password" value={form.openAiApiKey} onChange={(e) => setForm({ ...form, openAiApiKey: e.target.value })} placeholder={system?.imageProviders?.openai.configured ? 'Configured — enter only to replace' : 'sk-…'} /></label>
      <label>OpenAI image model<input value={form.openAiImageModel} onChange={(e) => setForm({ ...form, openAiImageModel: e.target.value })} placeholder={system?.imageProviders?.openai.model || 'gpt-image-2'} /></label>
      <label>Google Maps API key (travel reels)<input type="password" value={form.googleMapsApiKey} onChange={(e) => setForm({ ...form, googleMapsApiKey: e.target.value })} placeholder={system?.googleMaps?.configured ? 'Configured — enter only to replace' : 'AIza…'} /></label>
      <label>Claude CLI binary<input value={form.claudeBin} onChange={(e) => setForm({ ...form, claudeBin: e.target.value })} placeholder="Auto detect claude on PATH" /></label><label>AGY CLI binary<input value={form.agyBin} onChange={(e) => setForm({ ...form, agyBin: e.target.value })} placeholder="Auto detect agy on PATH" /></label><label>Codex text/image model override<input value={form.codexModel} onChange={(e) => setForm({ ...form, codexModel: e.target.value })} placeholder="CLI default" /></label><label>Codex binary<input value={form.codexBin} onChange={(e) => setForm({ ...form, codexBin: e.target.value })} placeholder="Auto detect from PATH" /></label>
      <label>Grok binary<input value={form.grokBin} onChange={(e) => setForm({ ...form, grokBin: e.target.value })} placeholder="Auto detect from PATH" /></label>
      <label>Grok agent model override<input value={form.grokModel} onChange={(e) => setForm({ ...form, grokModel: e.target.value })} placeholder="CLI default" /></label>
      <label>Grok image-to-video model<input value={form.grokVideoModel} onChange={(e) => setForm({ ...form, grokVideoModel: e.target.value })} placeholder={system?.videoProviders?.grokCli.model || 'grok-imagine-video-1.5'} /></label>
      <label>Google Flow / gflow binary<input value={form.gflowBin} onChange={(e) => setForm({ ...form, gflowBin: e.target.value })} placeholder="Auto detect `gflow` from PATH" /></label>
      <label>Google Flow profile<input value={form.gflowProfile} onChange={(e) => setForm({ ...form, gflowProfile: e.target.value })} placeholder={system?.videoProviders?.googleFlow.profile || 'default'} /></label>
      <label>Google Flow video model<input value={form.gflowVideoModel} onChange={(e) => setForm({ ...form, gflowVideoModel: e.target.value })} placeholder={system?.videoProviders?.googleFlow.model || 'veo-fast'} /></label><label>Magnific API key<input type="password" value={form.magnificApiKey} onChange={(e) => setForm({ ...form, magnificApiKey: e.target.value })} placeholder={system?.videoProviders?.magnific.configured ? 'Configured — enter only to replace' : 'Magnific API key'} /></label><label>Magnific video model<input value={form.magnificVideoModel} onChange={(e) => setForm({ ...form, magnificVideoModel: e.target.value })} placeholder={system?.videoProviders?.magnific.model || 'minimax-hailuo-2-3-768p-fast'} /></label><label className="wide">Magnific endpoint override<input value={form.magnificVideoEndpoint} onChange={(e) => setForm({ ...form, magnificVideoEndpoint: e.target.value })} placeholder={system?.videoProviders?.magnific.endpoint || 'Auto from model'} /></label>
      <label>FFmpeg binary<input value={form.ffmpegBin} onChange={(e) => setForm({ ...form, ffmpegBin: e.target.value })} placeholder="Auto detect from PATH" /></label>
      <label>FFprobe binary<input value={form.ffprobeBin} onChange={(e) => setForm({ ...form, ffprobeBin: e.target.value })} placeholder="Auto detect from PATH" /></label>
      <label className="wide">Projects directory<input value={form.projectsDir} onChange={(e) => setForm({ ...form, projectsDir: e.target.value })} placeholder={system?.projectsDir || '~/VideoCleaner/projects'} /></label>
    </div>
    <p className="muted settingsNote">Project folders are the local source of truth. Closing the browser/server does not remove project state; Video Cleaner scans this directory on the next launch. API secrets remain in the local Node service.</p>
    <button className="primary" onClick={save} disabled={disabled}>Save settings</button>
  </section>;
}

function BrollWorkspace({ focus = 'assets', project, system, plan, settings, setSettings, changeBrollModelSetting, agyModels, codexModels, refreshAgyModels, refreshCodexModels, changeThumbnailProvider, drafts, changeDraft, changeSceneLayout, changeSceneAspect, changeVideoProvider, changeVideoAudio, previewScene, previewingScene, planBroll, generateScene, importSceneImage, importSceneVideo, deleteScene, rewriteVideoPrompt, createSceneVideo, generateAll, generateMissing, regenerateSelected, generateAllVideoPrompts, generateMissingVideoPrompts, generateAllVideos, generateMissingVideos, saveScene, generating, layoutSaving, parallelRunning, generatingAll, busy, exportAssets, exportVideo, imageConcurrency, setImageConcurrency, videoConcurrency, setVideoConcurrency, promptConcurrency, setPromptConcurrency, changeStillEffect, flowUnmatched, syncGoogleFlow, assignGoogleFlowVideo, thumbnail, thumbnailHook, setThumbnailHook, thumbnailBusy, selectThumbnailReferences, generateThumbnail, fixSceneForMeta, metaBlocked }: any) {
  const [dialog, setDialog] = useState<SceneDialog | null>(null);
  const [selectedForRegeneration, setSelectedForRegeneration] = useState<string[]>([]);
  const [flowAssignments, setFlowAssignments] = useState<Record<string, string>>({});
  const providerIsReady = providerReady(system, settings.provider); const videoProvider = (settings.videoProvider || 'grok-cli') as VideoProvider; const videoProviderIsReady = videoProviderReady(system, videoProvider); const imageProfile = imageConcurrencyProfile(settings.provider); const videoProfile = videoConcurrencyProfile(videoProvider); const imageConcurrencyValue = imageConcurrency === 0 ? 0 : Math.min(imageConcurrency, imageProfile.maxConcurrency); const videoConcurrencyValue = videoConcurrency === 0 ? 0 : Math.min(videoConcurrency, videoProfile.maxConcurrency);
  const missingImages = plan?.scenes.filter((scene: BrollScene) => !scene.imageFile).length ?? 0; const missingVideos = plan?.scenes.filter((scene: BrollScene) => scene.imageFile && scene.videoTreatment !== 'still' && !hasCurrentSceneVideo(scene)).length ?? 0; const imageScenes = plan?.scenes.filter((scene: BrollScene) => scene.imageFile && scene.videoTreatment !== 'still').length ?? 0; const missingVideoPrompts = plan?.scenes.filter((scene: BrollScene) => scene.imageFile && scene.videoTreatment !== 'still' && !scene.videoPrompt).length ?? 0;
  const thumbnailProviderReady = settings.provider === 'gemini' ? Boolean(system?.imageProviders?.gemini.configured) : settings.provider === 'codex-cli' ? Boolean(system?.imageProviders?.codexCli.configured) : false;
  const selectedScenes = plan?.scenes.filter((scene: BrollScene) => selectedForRegeneration.includes(scene.id)) ?? [];
  const dialogScene = dialog ? plan?.scenes.find((scene: BrollScene) => scene.id === dialog.sceneId) : undefined;
  function openDialog(kind: SceneDialog['kind'], scene: BrollScene, value = '') { setDialog({ kind, sceneId: scene.id, value }); }
  function toggleRegenerationSelection(sceneId: string, checked: boolean) { setSelectedForRegeneration((current) => checked ? current.includes(sceneId) ? current : [...current, sceneId] : current.filter((id) => id !== sceneId)); }
  async function regenerateCheckedScenes() { if (await regenerateSelected(selectedScenes)) setSelectedForRegeneration([]); }
  function submitDialog() {
    if (!dialog || !dialogScene) return;
    const value = dialog.value.trim();
    if (dialog.kind === 'image-prompt') { if (value) changeDraft(dialogScene.id, { imagePrompt: value }); setDialog(null); return; }
    if (dialog.kind === 'video-prompt') { if (value) changeDraft(dialogScene.id, { videoPrompt: value }); setDialog(null); return; }
    setDialog(null);
    if (dialog.kind === 'image-regeneration') void generateScene(dialogScene, value || undefined);
    else void createSceneVideo(dialogScene, value || undefined);
  }
  return <section className="panel brollPanel" data-focus={focus}>
    <div className="sectionTitle brollTitle"><div><span className="label">{focus === 'story' ? 'STORY FIRST · REVIEW BEFORE GENERATING' : focus === 'thumbnail' ? 'BRAND KIT · OPTIONAL COVER' : 'ASSET STUDIO · STILL IMAGES & MOTION'}</span><h3>{focus === 'story' ? 'Plan the visual story' : focus === 'thumbnail' ? 'Create your thumbnail' : 'Generate B-roll assets'}</h3></div>
    <div className="brollActions">
    {focus === 'story' && <button className="primary" onClick={planBroll} disabled={busy || generatingAll || !textProviderConfigured(system, settings.planningProvider || 'codex-cli') || !system?.elevenLabs.configured}>{plan ? 'Re-plan story beats' : 'Plan story beats'}</button>}
    {focus === 'assets' && <>{!plan ? <button onClick={planBroll} disabled={busy || generatingAll || !textProviderConfigured(system, settings.planningProvider || 'codex-cli') || !system?.elevenLabs.configured}>Plan scenes first</button> : <>
    {missingImages > 0 && <button className="primary" onClick={generateMissing} disabled={busy || generatingAll || !!generating || !providerIsReady}>Generate missing images ({missingImages})</button>}
    <button onClick={() => void regenerateCheckedScenes()} disabled={busy || generatingAll || !!generating || !providerIsReady || selectedScenes.length === 0}>Regenerate selected ({selectedScenes.length})</button>
    <button onClick={generateAll} disabled={busy || generatingAll || !!generating || !providerIsReady}>Regenerate all images</button>
    {missingVideoPrompts > 0 && <button onClick={generateMissingVideoPrompts} disabled={busy || generatingAll || !!generating || !textProviderConfigured(system, settings.videoPromptProvider || settings.planningProvider || 'codex-cli')}>Generate missing motion prompts ({missingVideoPrompts})</button>}
    {imageScenes > 0 && <button onClick={generateAllVideoPrompts} disabled={busy || generatingAll || !!generating || !textProviderConfigured(system, settings.videoPromptProvider || settings.planningProvider || 'codex-cli')}>Regenerate all motion prompts ({imageScenes})</button>}
    {missingVideos > 0 && <button onClick={generateMissingVideos} disabled={busy || generatingAll || !!generating || !videoProviderIsReady}>Generate missing videos ({missingVideos})</button>}
    <button onClick={generateAllVideos} disabled={busy || generatingAll || !!generating || !videoProviderIsReady || !plan.scenes.some((scene: BrollScene) => scene.imageFile && scene.videoTreatment !== 'still')}>Regenerate all videos</button></>}</>}
    </div></div>
    {focus === 'story' && <ModelPicker title="Story, visual and motion planning AI" provider={settings.planningProvider || 'codex-cli'} model={settings.planningModel || ''} system={system} agyModels={agyModels} codexModels={codexModels} busy={busy || generatingAll || !!generating} refreshAgy={() => void refreshAgyModels()} refreshCodex={() => void refreshCodexModels()} onProvider={(provider) => void changeBrollModelSetting({ planningProvider: provider, planningModel: '' })} onModel={(model) => void changeBrollModelSetting({ planningModel: model })} />}
    {focus === 'assets' && <details className="videoPromptModel" open={!!settings.videoPromptProvider}><summary>Video prompt model{settings.videoPromptProvider ? '' : ' · same as planning'}</summary><label><input type="checkbox" checked={!!settings.videoPromptProvider} disabled={busy || generatingAll || !!generating} onChange={(event) => void changeBrollModelSetting(event.target.checked ? { videoPromptProvider: settings.planningProvider || 'codex-cli', videoPromptModel: settings.planningModel || '' } : { videoPromptProvider: '' as any, videoPromptModel: '' })} /> Use a separate model for video prompts</label>{settings.videoPromptProvider && <ModelPicker title="Video prompt + motion AI" provider={settings.videoPromptProvider} model={settings.videoPromptModel || ''} system={system} agyModels={agyModels} codexModels={codexModels} busy={busy || generatingAll || !!generating} refreshAgy={() => void refreshAgyModels()} refreshCodex={() => void refreshCodexModels()} onProvider={(provider) => void changeBrollModelSetting({ videoPromptProvider: provider, videoPromptModel: '' })} onModel={(model) => void changeBrollModelSetting({ videoPromptModel: model })} />}</details>}
    {focus === 'assets' && <div className="modelSettingsGrid"><label>Image-generation provider<select value={settings.provider} onChange={(event) => void changeBrollModelSetting({ provider: event.target.value as ImageProvider, imageModel: '' })} disabled={busy || generatingAll || !!generating}><option value="gemini">Gemini Images API</option><option value="openai">OpenAI Images API</option><option value="codex-cli">Codex CLI · imagegen</option><option value="grok-cli">Grok CLI · experimental</option><option value="chatgpt-browser">Codex image gen → ChatGPT if it fails (your plan)</option></select></label>{settings.provider === 'codex-cli' ? <label>Codex model driving $imagegen<select value={settings.imageModel || ''} onChange={(event) => void changeBrollModelSetting({ imageModel: event.target.value })} disabled={busy || generatingAll || !!generating}><option value="">Use Codex CLI default</option>{(settings.imageModel && !codexModels.some((item: any) => item.id === settings.imageModel) ? [...codexModels, { id: settings.imageModel, label: settings.imageModel + ' (saved selection)' }] : codexModels).map((item: any) => <option key={item.id} value={item.id}>{item.label} · {item.id}</option>)}</select><span className="modelPickerFoot"><button type="button" onClick={() => void refreshCodexModels()}>Refresh available models</button>{codexModels.length ? codexModels.length + ' models available' : 'No models detected. Check Codex CLI login and refresh.'}</span><small>$imagegen is always used for the image itself; the model you pick here is the Codex model that directs it. Applies to B-roll and thumbnails.</small></label> : <label>Image model<input value={settings.imageModel || ''} onChange={(event) => void changeBrollModelSetting({ imageModel: event.target.value })} placeholder={settings.provider === 'gemini' ? system?.imageProviders?.gemini?.model || 'Gemini image default' : settings.provider === 'openai' ? system?.imageProviders?.openai?.model || 'OpenAI image default' : system?.grok?.model || 'Grok CLI default'} disabled={busy || generatingAll || !!generating} /><small>Leave blank to use the configured provider default. This choice is independent of planning and cleaning.</small></label>}</div>}
    {focus !== 'thumbnail' && <div className="brollConfig"><label>Workflow<select value={settings.workflowMode} onChange={(e) => setSettings({ ...settings, workflowMode: e.target.value })}><option value="cleaned-video">Proxy/audio cleaned → B-roll → final video</option><option value="raw-video">Raw video → B-roll → final video</option><option value="assets-only">Raw video → B-roll files + timing JSON</option></select></label><label>Video provider<select value={videoProvider} onChange={(e) => void changeVideoProvider(e.target.value as VideoProvider)} disabled={busy || generatingAll || !!generating}><option value="magnific">Magnific · MiniMax Hailuo 2.3 Fast</option><option value="grok-cli">Grok CLI</option><option value="google-flow">Google Flow · Veo</option></select></label><label className="configToggle"><input type="checkbox" checked={Boolean(settings.returnVideoWithAudio)} onChange={(e) => void changeVideoAudio(e.target.checked)} disabled={busy || generatingAll || !!generating} /><span>Return video with audio<small>Off sends a silent prompt and removes the audio track after download.</small></span></label><label>Parallel images<select value={imageConcurrencyValue} onChange={(e) => setImageConcurrency(Number(e.target.value))}><option value="0">Auto ({imageProfile.defaultConcurrency})</option>{Array.from({ length: imageProfile.maxConcurrency }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><label>Parallel motion prompts<select value={promptConcurrency} onChange={(e) => setPromptConcurrency(Number(e.target.value))}><option value="0">Auto (5)</option>{Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><label>Parallel AI videos<select value={videoConcurrencyValue} onChange={(e) => setVideoConcurrency(Number(e.target.value))}><option value="0">Auto ({videoProfile.defaultConcurrency})</option>{Array.from({ length: videoProfile.maxConcurrency }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><label>B-roll frequency<select value={settings.countMode} onChange={(e) => setSettings({ ...settings, countMode: e.target.value })}><option value="auto">Auto by semantic scenes</option><option value="interval">One every N seconds</option><option value="exact">Exact count</option><option value="per-minute">B-rolls per minute</option></select></label>{settings.countMode === 'interval' && <label>B-roll interval<select value={settings.intervalSeconds} onChange={(e) => setSettings({ ...settings, intervalSeconds: Number(e.target.value) })}>{[10, 15, 20, 30, 45, 60, 90, 120].map((seconds) => <option key={seconds} value={seconds}>Every {seconds} seconds</option>)}</select></label>}{settings.countMode === 'exact' && <label>Exact B-rolls<input type="number" min="1" max="40" value={settings.targetCount} onChange={(e) => setSettings({ ...settings, targetCount: Number(e.target.value) })} /></label>}{settings.countMode === 'per-minute' && <label>B-rolls / minute<input type="number" min="0.5" max="20" step="0.5" value={settings.imagesPerMinute} onChange={(e) => setSettings({ ...settings, imagesPerMinute: Number(e.target.value) })} /></label>}<label>Aspect ratio<select value={settings.aspectRatio} onChange={(e) => setSettings({ ...settings, aspectRatio: e.target.value })}><option value="auto">Auto from video</option><option value="9:16">9:16 portrait</option><option value="16:9">16:9 landscape</option></select></label><label>Min scene sec<input type="number" min="1" max="20" value={settings.minSceneDuration} onChange={(e) => setSettings({ ...settings, minSceneDuration: Number(e.target.value) })} /></label><label>Max scene sec<input type="number" min="2" max="30" value={settings.maxSceneDuration} onChange={(e) => setSettings({ ...settings, maxSceneDuration: Number(e.target.value) })} /></label></div>}
    {focus === 'story' && <p className="muted brollModeHelp">The planner always leaves at least 5 seconds of talking-head footage between B-roll scenes. In interval mode it plans semantic scenes near the selected cadence. Scene timing and prompts autosave locally; interrupted generation can be resumed without regenerating completed scenes.</p>}

    {focus === 'thumbnail' && <div className="thumbnailPanel">
      <div className="thumbnailHead"><div><span className="label">BRANDED REEL THUMBNAIL</span><strong>Generate a 9:16 thumbnail from visual references</strong><small>Select the example thumbnails / clinic logo you want to match. The app compresses them locally before sending them as references to Gemini or making them available to Codex.</small></div><div className="thumbnailActions"><button onClick={selectThumbnailReferences} disabled={busy || thumbnailBusy}>Choose reference images</button><button className="primary" onClick={generateThumbnail} disabled={busy || thumbnailBusy || !thumbnail?.references?.length || !thumbnailProviderReady}>{thumbnailBusy ? 'Working…' : thumbnail?.hasImage ? 'Regenerate thumbnail' : 'Generate thumbnail'}</button></div></div>
      <label className="thumbnailHook">Image provider for this thumbnail<select value={plan?.settings.provider ?? settings.provider} onChange={(event) => void changeThumbnailProvider(event.target.value)} disabled={busy || thumbnailBusy}><option value="gemini">Gemini API · reference images</option><option value="codex-cli">Codex CLI · reference images</option></select></label>
      <label className="thumbnailHook">Thumbnail hook / headline (optional)<input value={thumbnailHook} onChange={(event) => setThumbnailHook(event.target.value)} maxLength={200} placeholder="Leave blank to let the model derive a short hook from the narration" /></label>
      {settings.provider !== 'gemini' && settings.provider !== 'codex-cli' && <p className="thumbnailWarning">Reference-driven thumbnails use the currently selected image provider. Choose Gemini API or Codex CLI above.</p>}
      {thumbnail?.references?.length > 0 && <div className="thumbnailRefs">{thumbnail.references.map((reference: ThumbnailState['references'][number]) => <figure key={reference.id}><img src={api.thumbnailReferenceUrl(project.id, reference.id, thumbnail.referencesUpdatedAt)} alt={reference.name} /><figcaption>{reference.name}</figcaption></figure>)}</div>}
      {thumbnail?.hasImage && <div className="thumbnailResult"><img src={api.thumbnailImageUrl(project.id, thumbnail.generatedAt)} alt="Generated reel thumbnail" /><div><strong>Generated with {thumbnail.provider === 'codex-cli' ? 'Codex CLI' : 'Gemini API'}</strong><small>{thumbnail.model || ''}</small><small>The selected references guide palette, logo treatment, typography hierarchy and overall thumbnail art direction.</small></div></div>}
    </div>}

    {focus === 'assets' && plan && videoProvider === 'google-flow' && <div className="flowProjectPanel">
      <div><strong>{plan.googleFlow ? plan.googleFlow.title : 'Flow project will be created on the first video'}</strong><small>{plan.googleFlow ? `${plan.googleFlow.projectId} · profile ${plan.googleFlow.profile}` : 'Every scene generated afterward will use that same persistent project.'}</small></div>
      {plan.googleFlow && <div className="flowProjectActions"><a href={plan.googleFlow.url} target="_blank" rel="noreferrer">Open in Google Flow</a><button onClick={syncGoogleFlow} disabled={busy || generatingAll || !!generating}>Project finished — sync videos</button></div>}
    </div>}
    {focus === 'assets' && plan && flowUnmatched.length > 0 && <div className="flowInbox"><strong>Unassigned downloaded Flow videos</strong><p>Use the scene marker in the prompt/model/time to match each result, then assign it. Videos created only in the Flow website must first be downloaded and added with “Add video manually”.</p>{flowUnmatched.map((video: GoogleFlowCatalogVideo) => <div className="flowInboxRow" key={video.mediaId}><div><span>{video.model || 'Google Flow video'}{video.createdAt ? ` · ${new Date(video.createdAt).toLocaleString()}` : ''}</span><small>{video.prompt || video.mediaId}</small></div><select value={flowAssignments[video.mediaId] || ''} onChange={(e) => setFlowAssignments((current) => ({ ...current, [video.mediaId]: e.target.value }))}><option value="">Choose scene…</option>{plan.scenes.map((scene: BrollScene) => <option value={scene.id} key={scene.id}>{scene.id} · {scene.title}</option>)}</select><button onClick={() => void assignGoogleFlowVideo(flowAssignments[video.mediaId], video.mediaId)} disabled={!flowAssignments[video.mediaId] || busy}>Assign</button></div>)}</div>}

    {focus !== 'thumbnail' && (!plan ? <div className="brollEmpty"><strong>No B-roll plan yet</strong><p>Choose the workflow and image count, then plan scenes. The selected planning model creates semantic scene boundaries, timestamps and hyper-real prompts.</p></div> : <>
      <div className="styleStrip"><strong>{plan.scenes.length} scenes</strong><span>{plan.orientation}</span><span>{providerLabel(plan.settings.provider)}</span><span>Video: {videoProviderLabel(plan.settings.videoProvider || 'grok-cli')}</span><span>{plan.settings.workflowMode}</span>{missingImages > 0 && <span>{missingImages} images missing</span>}{missingVideos > 0 && <span>{missingVideos} videos missing</span>}{generatingAll && <span>{parallelRunning.length} active workers</span>}</div>
      <div className="brollGrid">{plan.scenes.map((scene: BrollScene) => {
        const draft = drafts[scene.id] ?? draftFromScene(scene); const isWorking = generating === scene.id || parallelRunning.includes(scene.id) || scene.imageStatus === 'generating';
        const selectedForBatch = selectedForRegeneration.includes(scene.id);
        return <article className={`brollCard ${draft.enabled ? '' : 'disabledScene'} ${selectedForBatch ? 'selectedForBatch' : ''}`} key={scene.id}>
          <div className="brollMediaColumn">
            <div className={`brollImage ${plan.orientation}`}>{scene.imageStatus === 'generating' ? <div className="brollPlaceholder generatingAsset"><span>GENERATING IMAGE…</span><small>Previous image and video are hidden until the new image is ready.</small></div> : scene.imageStatus === 'failed' ? <div className="brollPlaceholder failedAsset"><span>IMAGE GENERATION FAILED</span><small>Retry generation — the previous media will not be reused automatically.</small></div> : hasCurrentSceneVideo(scene) ? <video src={api.brollVideoUrl(project.id, scene.id, scene.videoGeneratedAt)} controls muted playsInline /> : scene.imageFile ? <img src={api.brollImageUrl(project.id, scene.id, scene.generatedAt)} alt={scene.title} /> : <div className="brollPlaceholder"><span>{isWorking ? 'WORKING…' : scene.id.toUpperCase()}</span><small>{scene.shotType || 'B-roll still'}</small></div>}</div>
            <div className="assetActions"><button onClick={() => importSceneImage(scene)} disabled={busy || generatingAll || !!generating}>{scene.imageFile ? 'Replace image manually' : 'Add image manually'}</button><button onClick={() => importSceneVideo(scene)} disabled={busy || generatingAll || !!generating}>Add video manually</button><button className="danger" onClick={() => deleteScene(scene)} disabled={busy || generatingAll || !!generating}>Delete B-roll</button></div>
          </div>
          <div className="brollBody">
            <label className="toggleRow batchSelect"><input type="checkbox" checked={selectedForBatch} onChange={(e) => toggleRegenerationSelection(scene.id, e.target.checked)} disabled={busy || generatingAll || !!generating} /> Select for image regeneration</label>
            <div className="sceneMeta"><span>{scene.id}</span>{scene.beatType && <span className="storyBadge">{scene.beatType}</span>}{scene.visualMode && <span className="modeBadge">{scene.visualMode}</span>}<span>{scene.shotType || 'shot'}</span>{scene.provider && <span>{providerLabel(scene.provider)}</span>}{scene.imageStatus === 'generating' && <span className="imageGeneratingBadge">IMAGE GENERATING</span>}{scene.imageStatus === 'failed' && <span className="imageFailedBadge">IMAGE FAILED</span>}{isWorking && scene.imageStatus !== 'generating' && <span>WORKING</span>}{hasCurrentSceneVideo(scene) && <span className="videoBadge">VIDEO</span>}{scene.videoStatus === 'stale' && <span className="staleBadge">VIDEO STALE</span>}{scene.videoProvider && <span>{videoProviderLabel(scene.videoProvider)}</span>}{scene.videoModel && <span>{scene.videoModel}</span>}</div>
            {scene.videoAttempts?.length ? <details className="videoAttempts" open={scene.videoAttempts.some((attempt) => attempt.status !== 'completed')}><summary>Video attempts ({scene.videoAttempts.length})</summary>{[...scene.videoAttempts].reverse().map((attempt) => <div className={`videoAttempt ${attempt.status}`} key={attempt.id}><span>{attempt.status.toUpperCase()} · {attempt.source} · {new Date(attempt.startedAt).toLocaleString()}</span>{attempt.flowMediaId && <small>Flow media: {attempt.flowMediaId}</small>}{attempt.error && <small className="attemptError">{attempt.error}</small>}{attempt.errorLogFile && <small>Full log: {attempt.errorLogFile}</small>}</div>)}</details> : null}
            <label className="toggleRow"><input type="checkbox" checked={draft.enabled} onChange={(e) => changeDraft(scene.id, { enabled: e.target.checked })} /> Use this B-roll scene</label>
            <label className="sceneLayout">Video treatment<select value={scene.videoTreatment === 'still' ? scene.stillEffect || 'hold' : 'ai'} onChange={(e) => void changeStillEffect(scene, e.target.value as StillEffect | 'ai')} disabled={busy || generatingAll || !!generating || !scene.imageFile}><option value="ai">AI generated video</option><option value="hold">Still image · no movement</option><option value="zoom-in">Still image · soft zoom in</option><option value="zoom-out">Still image · soft zoom out</option><option value="pan-left">Still image · slow pan left</option><option value="pan-right">Still image · slow pan right</option></select><small>Still effects render locally and skip AI motion prompts and video generation.</small></label><label className="sceneLayout">B-roll layout<select value={scene.displayTemplate ?? plan.settings.displayTemplate ?? 'full-frame'} onChange={(e) => void changeSceneLayout(scene, e.target.value as BrollDisplayTemplate)} disabled={busy || generatingAll || !!generating || !!layoutSaving}>{BROLL_LAYOUTS.map((layout) => <option key={layout.value} value={layout.value}>{layout.label}</option>)}</select><small>{layoutSaving === scene.id ? 'Saving layout…' : HORIZONTAL_BROLL_LAYOUTS.has(scene.displayTemplate ?? plan.settings.displayTemplate ?? 'full-frame') && (!scene.assetAspectRatio || scene.assetAspectRatio === 'auto') ? 'Auto orientation uses horizontal 16:9 for this card layout.' : 'Applied only to this B-roll when the final video is rendered.'}</small></label>
            <label className="sceneLayout">B-roll orientation<select value={scene.assetAspectRatio ?? 'auto'} onChange={(e) => void changeSceneAspect(scene, e.target.value as BrollAssetAspectRatio)} disabled={busy || generatingAll || !!generating || !!layoutSaving}><option value="auto">Auto from layout</option><option value="9:16">Vertical 9:16</option><option value="16:9">Horizontal 16:9</option></select><small>{scene.assetAspectRatio === '9:16' ? 'Next image and video will be vertical 9:16.' : scene.assetAspectRatio === '16:9' ? 'Next image and video will be horizontal 16:9.' : 'The selected layout decides the next image and video orientation.'}</small></label>
            <label>Scene title<input value={draft.title} onChange={(e) => changeDraft(scene.id, { title: e.target.value })} /></label>
            <div className="timingGrid"><label>Start sec<input type="number" step="0.05" min="0" value={draft.sourceStart} onChange={(e) => changeDraft(scene.id, { sourceStart: e.target.value })} /></label><label>End sec<input type="number" step="0.05" min="0" value={draft.sourceEnd} onChange={(e) => changeDraft(scene.id, { sourceEnd: e.target.value })} /></label></div>
            <p className="sceneNarration">“{scene.narration}”</p>{(scene.keyPoint || scene.whyThisVisualMatters || scene.viewerTakeaway) && <div className="storyBrief">{scene.keyPoint && <div><strong>Key point</strong><span>{scene.keyPoint}</span></div>}{scene.whyThisVisualMatters && <div><strong>Why B-roll here</strong><span>{scene.whyThisVisualMatters}</span></div>}{scene.viewerTakeaway && <div><strong>Viewer takeaway</strong><span>{scene.viewerTakeaway}</span></div>}</div>}<p className="visualIntent">{scene.visualIntent}</p>{scene.animationPlan && <details className="animationBrief"><summary>Animation plan · {scene.animationPlan.motionType}</summary><div><strong>Camera</strong><span>{scene.animationPlan.cameraMove}</span></div><div><strong>Subject motion</strong><span>{scene.animationPlan.subjectMotion}</span></div>{scene.animationPlan.revealSequence.length > 0 && <div><strong>Reveal</strong><span>{scene.animationPlan.revealSequence.join(' → ')}</span></div>}{scene.animationPlan.highlightTargets.length > 0 && <div><strong>Highlight</strong><span>{scene.animationPlan.highlightTargets.join(', ')}</span></div>}{scene.animationPlan.avoidMotion.length > 0 && <div><strong>Keep stable</strong><span>{scene.animationPlan.avoidMotion.join(', ')}</span></div>}</details>}
            <div className="promptActions"><button onClick={() => openDialog('image-prompt', scene, draft.imagePrompt)} disabled={busy || generatingAll || !!generating}>Edit image prompt</button>{(metaBlocked as string[]).includes(scene.id) && <button className="metaFixButton" onClick={() => fixSceneForMeta(scene)} disabled={busy || generatingAll || !!generating} title="Rewrites the image prompt to be Meta-compliant, regenerates the image, then writes a new video prompt">Fix Meta issue · regenerate image + video prompt</button>}{scene.videoTreatment === 'still' ? null : scene.videoPrompt ? <button onClick={() => openDialog('video-prompt', scene, draft.videoPrompt)} disabled={busy || generatingAll || !!generating}>Edit video prompt</button> : scene.imageFile && <button onClick={() => rewriteVideoPrompt(scene)} disabled={busy || generatingAll || !!generating || !textProviderConfigured(system, settings.videoPromptProvider || settings.planningProvider || 'codex-cli')}>Create video prompt</button>}</div>
            <div className="sceneButtons"><button onClick={() => saveScene(scene)} disabled={busy || generatingAll || !!generating}>Save now</button><button onClick={() => void previewScene(scene)} disabled={busy || generatingAll || !!generating || !scene.imageFile || !project.sourceAvailable}>{previewingScene === scene.id ? 'Preparing preview…' : 'Preview section'}</button><button onClick={() => scene.imageFile ? openDialog('image-regeneration', scene) : void generateScene(scene)} disabled={busy || generatingAll || !!generating || !providerReady(system, plan.settings.provider)}>{isWorking ? 'Working…' : scene.imageFile ? 'Regenerate image' : 'Generate image'}</button><button className="primary" onClick={() => scene.videoTreatment === 'still' ? void changeStillEffect(scene, scene.stillEffect || 'hold') : hasCurrentSceneVideo(scene) ? openDialog('video-regeneration', scene) : void createSceneVideo(scene)} disabled={busy || generatingAll || !!generating || !scene.imageFile || (scene.videoTreatment !== 'still' && !videoProviderReady(system, plan.settings.videoProvider || 'grok-cli'))}>{isWorking ? 'Working…' : scene.videoTreatment === 'still' ? 'Render still effect' : hasCurrentSceneVideo(scene) ? 'Regenerate video' : scene.videoStatus === 'stale' ? 'Create video for new image' : 'Create video'}</button></div>
          </div>
        </article>;
      })}</div>
      {focus === 'assets' && <div className="brollFooterActions"><button onClick={exportAssets} disabled={busy || generatingAll}>Export available images/videos + timing JSON</button><span className="muted">Your final MP4 is exported from Live Editor, preserving your manual edits.</span></div>}
    </>)}
    {dialog && dialogScene && <SceneDialogModal dialog={dialog} scene={dialogScene} setDialog={setDialog} onSubmit={submitDialog} />}
  </section>;
}

function ScenePreviewModal({ preview, close }: { preview: ScenePreview; close: () => void }) {
  return <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section className="sceneModal previewModal" role="dialog" aria-modal="true" aria-labelledby="preview-modal-title">
    <div className="sectionTitle"><div><span className="label">{preview.sceneId} · {preview.duration.toFixed(1)} SEC</span><h3 id="preview-modal-title">{preview.title} — rendered preview</h3></div><button className="ghost" onClick={close}>Close</button></div>
    <video key={preview.url} src={preview.url} controls autoPlay playsInline />
    <p className="muted">This preview renders only this B-roll section at preview resolution using the same layout and presenter-cutout pipeline as the final video.</p>
  </section></div>;
}

function SceneDialogModal({ dialog, scene, setDialog, onSubmit }: { dialog: SceneDialog; scene: BrollScene; setDialog: (dialog: SceneDialog | null) => void; onSubmit: () => void }) {
  const isPromptEditor = dialog.kind === 'image-prompt' || dialog.kind === 'video-prompt';
  const isImage = dialog.kind === 'image-prompt' || dialog.kind === 'image-regeneration';
  const title = dialog.kind === 'image-prompt' ? 'Edit image prompt' : dialog.kind === 'video-prompt' ? 'Edit video motion prompt' : dialog.kind === 'image-regeneration' ? 'Regenerate image' : 'Regenerate video';
  const placeholder = isPromptEditor ? (isImage ? 'Describe the still image you want to generate…' : 'Describe the motion you want in this clip…') : (isImage ? 'Optional: describe what should look different in this new image' : 'Optional: describe how this new video should move differently');
  return <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}><section className="sceneModal" role="dialog" aria-modal="true" aria-labelledby="scene-modal-title">
    <div className="sectionTitle"><div><span className="label">{scene.id}</span><h3 id="scene-modal-title">{title}</h3></div><button className="ghost" onClick={() => setDialog(null)} aria-label="Close dialog">Close</button></div>
    <p className="muted">{isPromptEditor ? 'Changes are saved to this scene’s editable prompt.' : 'This optional note is used only for this regeneration and does not change the saved prompt.'}</p>
    <label>{isPromptEditor ? (isImage ? 'Image prompt' : 'Video motion prompt') : 'Optional guidance'}<textarea autoFocus rows={isPromptEditor ? 10 : 4} maxLength={2000} value={dialog.value} onChange={(event) => setDialog({ ...dialog, value: event.target.value })} placeholder={placeholder} /></label>
    <div className="modalActions"><button onClick={() => setDialog(null)}>Cancel</button><button className="primary" onClick={onSubmit}>{isPromptEditor ? 'Save prompt' : title}</button></div>
  </section></div>;
}

async function runParallel<T>(items: T[], concurrency: number, task: (item: T) => Promise<void>, onProgress?: (completed: number, total: number, failed: number) => void): Promise<ParallelFailure<T>[]> {
  if (!items.length) return []; let cursor = 0; let completed = 0; const failures: ParallelFailure<T>[] = [];
  const worker = async () => { while (true) { const index = cursor; cursor += 1; if (index >= items.length) return; const item = items[index]; try { await task(item); } catch (err) { failures.push({ item, error: message(err) }); } finally { completed += 1; onProgress?.(completed, items.length, failures.length); } } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, () => worker())); return failures;
}

async function withTransientRetry<T>(task: () => Promise<T>, maxAttempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try { return await task(); }
    catch (err) { lastError = err; const text = message(err); const transient = /\b429\b|too many requests|resource_exhausted|rate.?limit|\b502\b|\b503\b|\b504\b/i.test(text); if (!transient || attempt === maxAttempts - 1) throw err; const delayMs = Math.min(30_000, 1000 * (2 ** attempt)) + Math.floor(Math.random() * 750); await new Promise((resolve) => window.setTimeout(resolve, delayMs)); }
  }
  throw lastError;
}

function imageConcurrencyProfile(provider: ImageProvider) { if (provider === 'gemini') return { defaultConcurrency: 4, maxConcurrency: 8 }; if (provider === 'openai') return { defaultConcurrency: 3, maxConcurrency: 6 }; if (provider === 'grok-cli') return { defaultConcurrency: 2, maxConcurrency: 3 }; return { defaultConcurrency: 5, maxConcurrency: 10 }; }
function videoConcurrencyProfile(_provider: VideoProvider) { return { defaultConcurrency: 5, maxConcurrency: 10 }; }
function videoProviderReady(system: SystemStatus | null, provider: VideoProvider) { if (!system) return false; if (provider === 'google-flow') return Boolean(system.videoProviders?.googleFlow.configured); if (provider === 'magnific') return Boolean(system.videoProviders?.magnific.configured); return Boolean(system.videoProviders?.grokCli.configured); }
function videoProviderLabel(provider: VideoProvider | 'still-effect') { if (provider === 'google-flow') return 'Google Flow'; if (provider === 'magnific') return 'Magnific · MiniMax'; if (provider === 'still-effect') return 'Local still effect'; return 'Grok CLI'; }
function resolveConcurrency(requested: number, defaultConcurrency: number, maxConcurrency: number) { if (!Number.isFinite(requested) || requested <= 0) return defaultConcurrency; return Math.max(1, Math.min(maxConcurrency, Math.round(requested))); }
function draftPatch(draft: SceneDraft) { return { title: draft.title.trim(), imagePrompt: draft.imagePrompt.trim(), videoPrompt: draft.videoPrompt.trim(), sourceStart: Number(draft.sourceStart), sourceEnd: Number(draft.sourceEnd), enabled: draft.enabled }; }
function sameDraft(a: SceneDraft | undefined, b: SceneDraft) { return Boolean(a && a.title === b.title && a.imagePrompt === b.imagePrompt && a.videoPrompt === b.videoPrompt && a.sourceStart === b.sourceStart && a.sourceEnd === b.sourceEnd && a.enabled === b.enabled); }
function projectExportOptionAvailable(project: Project, key: keyof ProjectExportOptions) {
  if (key === 'talkingHeadVideo') return project.sourceAvailable;
  if (key === 'proxyPreview') return project.state.proxyReady;
  if (key === 'analysisAudio') return project.state.proxyReady || project.state.transcriptReady;
  if (key === 'brollImages') return project.state.brollImages > 0;
  if (key === 'brollVideos') return project.state.brollVideos > 0;
  if (key === 'brollTiming') return project.state.brollPlanned;
  if (key === 'editTimeline') return project.state.cleaned;
  return project.state.transcriptReady;
}
function emptyProjectExportOptions(): ProjectExportOptions {
  return { talkingHeadVideo: false, proxyPreview: false, analysisAudio: false, subtitles: false, transcriptText: false, wordTimestamps: false, editTimeline: false, brollImages: false, brollVideos: false, brollTiming: false };
}
function defaultProjectExportOptions(_project: Project): ProjectExportOptions {
  return { talkingHeadVideo: true, proxyPreview: true, analysisAudio: true, subtitles: true, transcriptText: true, wordTimestamps: true, editTimeline: true, brollImages: true, brollVideos: true, brollTiming: true };
}
function ProjectExportModal({ dialog, busy, changeOption, selectAll, clearAll, cancel, confirm }: {
  dialog: ProjectExportDialog;
  busy: boolean;
  changeOption: (key: keyof ProjectExportOptions, value: boolean) => void;
  selectAll: () => void;
  clearAll: () => void;
  cancel: () => void;
  confirm: () => void;
}) {
  const selectedCount = Object.values(dialog.options).filter(Boolean).length;
  const groups = ['Media', 'B-roll', 'Text & timing'] as const;
  return <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) cancel(); }}>
    <section className="sceneModal exportProjectModal" role="dialog" aria-modal="true" aria-label="Choose project export contents">
      <div className="sectionTitle">
        <div><span className="label">EDITABLE PROJECT ZIP</span><h3>Choose what to export</h3></div>
        <span className="exportSelectionCount">{selectedCount} selected</span>
      </div>
      <p className="muted">Create a full project package or a lightweight ZIP containing only the assets you need. Manifest + README are always included.</p>
      <div className="exportPresetActions"><button onClick={selectAll} disabled={busy}>Select all</button><button onClick={clearAll} disabled={busy}>Clear all</button></div>
      {groups.map((group) => <div className="exportOptionGroup" key={group}>
        <strong>{group}</strong>
        <div className="exportOptionsGrid">
          {PROJECT_EXPORT_ITEMS.filter((item) => item.group === group).map((item) => {
            const available = projectExportOptionAvailable(dialog.project, item.key);
            return <label className={`exportOptionCard ${available ? '' : 'missingAsset'}`} key={item.key}>
              <input type="checkbox" checked={dialog.options[item.key]} disabled={busy} onChange={(event) => changeOption(item.key, event.target.checked)} />
              <span><b>{item.label}</b><small>{item.description}</small>{!available && <em>Currently missing — export will skip it if it is still unavailable.</em>}</span>
            </label>;
          })}
        </div>
      </div>)}
      {!dialog.project.sourceAvailable && <p className="exportSourceNote">Original source is missing. You can still leave it selected: the ZIP will be created with the other selected assets, and the missing source will be recorded in project-manifest.json.</p>}
      <div className="modalActions"><button onClick={cancel} disabled={busy}>Cancel</button><button className="primary" onClick={confirm} disabled={busy || selectedCount === 0}>{busy ? 'Exporting…' : `Export ZIP (${selectedCount})`}</button></div>
    </section>
  </div>;
}

function ExportProgress({ job, onStop }: { job: ExportStatus; onStop: () => void }) { const progress = Math.max(0, Math.min(100, job.progress || 0)); const preparing = job.state === 'running' && job.speed.startsWith('Preparing'); const title = job.state === 'completed' ? 'Export complete' : job.state === 'failed' ? 'Export failed' : job.state === 'stopped' ? 'Export paused' : preparing ? 'Preparing export' : job.resumed ? 'Resuming master' : 'Rendering master'; return <div className={`exportProgress ${job.state}`}><div className="exportProgressHead"><strong>{title}</strong><span>{progress.toFixed(1)}%</span></div><div className="progressTrack"><span style={{ width: `${progress}%` }} /></div><div className="exportMeta"><span>{job.encoder || 'FFmpeg'}</span>{job.speed && <span>{job.speed}</span>}{job.checkpointTotal ? <span>{job.checkpointCompleted || 0}/{job.checkpointTotal} checkpoints</span> : null}{job.frame > 0 && <span>{job.frame.toLocaleString()} frames</span>}</div>{job.state === 'running' && !preparing && <button className="danger exportStop" onClick={onStop}>{job.resumable ? 'Stop and keep checkpoints' : 'Stop rendering'}</button>}{job.state === 'stopped' && job.resumable && <small>Choose Render final video again to resume.</small>}{job.state === 'completed' && job.downloadUrl && <a className="primary downloadButton" href={job.downloadUrl} download>Download video</a>}</div>; }
function SystemItem({ label, ok, detail }: { label: string; ok: boolean; detail: string }) { return <div className="systemItem"><span className={ok ? 'ok' : 'bad'}>{ok ? '✓' : '×'}</span><div><strong>{label}</strong><small>{detail}</small></div></div>; }
function hasCurrentSceneVideo(scene: BrollScene) {
  if (!scene.videoFile || scene.videoStatus === 'stale') return false;
  if (scene.videoTreatment === 'still' && scene.videoProvider !== 'still-effect') return false;
  if (scene.videoTreatment === 'ai' && scene.videoProvider === 'still-effect') return false;
  const imageRevision = Math.max(0, Number(scene.imageRevision) || (scene.imageFile ? 1 : 0));
  return scene.videoSourceImageRevision === undefined || scene.videoSourceImageRevision === imageRevision;
}
function providerReady(system: SystemStatus | null, provider: ImageProvider) { if (!system) return false; if (provider === 'chatgpt-browser') return Boolean(system.claude?.installed); if (provider === 'gemini') return system.imageProviders.gemini.configured; if (provider === 'openai') return system.imageProviders.openai.configured; if (provider === 'grok-cli') return system.imageProviders.grokCli.configured; return system.imageProviders.codexCli.configured; }
function providerLabel(provider: ImageProvider | 'manual') { if (provider === 'chatgpt-browser') return 'Codex image gen (ChatGPT if it fails)'; if (provider === 'gemini') return 'Gemini API'; if (provider === 'openai') return 'OpenAI Images API'; if (provider === 'grok-cli') return 'Grok CLI'; if (provider === 'manual') return 'Manual image'; return 'Codex CLI'; }
function formatTime(seconds: number) { const safe = Math.max(0, Number(seconds) || 0); const minutes = Math.floor(safe / 60); const remaining = Math.floor(safe % 60); return `${minutes}:${String(remaining).padStart(2, '0')}`; }
function draftFromScene(scene: BrollScene): SceneDraft { return { title: scene.title, imagePrompt: scene.imagePrompt, videoPrompt: scene.videoPrompt ?? '', sourceStart: scene.sourceStart.toFixed(2), sourceEnd: scene.sourceEnd.toFixed(2), enabled: scene.enabled }; }
function message(error: unknown) { return error instanceof Error ? error.message : String(error); }

export default App;
