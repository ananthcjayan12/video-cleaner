import { useEffect, useRef, useState } from 'react';
import { VoiceNoteButton } from '../phone/DirectorNotes';
import { DoctorPick, useDoctors } from '../phone/DoctorPick';
import { api, setStudioAccount, type ReelSource, type StickCaption, type StickPicturesState, type StickThumb, type StickPlanState, type StudioInfo } from '../api';
import { chooseFiles, uploadAll } from '../device-files';
import type { StickDraft, StickRender, StickTheme } from '../../server/stick-reel';
import type { NarrationJob, StickScript, StickStudioSettings } from '../../server/stick-narration';
import { mentorFacts, planDay, type MentorCard } from '../../server/mentor-card';
import { PostPanel } from './PostPanel';
import { slotWords } from '../phone/v2/MentorWeekV2';
import { DEFAULT_POST_TIME } from '../../server/mentor-autopilot';
import { SceneEditor } from './SceneEditor';
import { StudioSettings } from './StudioSettings';
import '../phone/phone.css';
import './stick.css';
import { DirectorNotes, directorBody, emptyDirector, type DirectorDraft } from '../phone/DirectorNotes';
import { CardMixField } from '../phone/FaceStyle';
import { FACE_SECONDS, FACE_SIZE_DEFAULT, hybridRequest, reelDefaults, type CardMix, type FaceLength, type FaceSize } from '../reel-request';

/**
 * Stick-figure reels in the PractiReel phone look. Two ways in:
 *  - Write it for me: concept -> AI script -> owner approves/edits -> AI Malayalam voice -> video
 *  - Use my recording: upload a voiceover or a video with sound -> video
 *  - My face + my voice (owner): idea or link -> script -> cloned voice -> hybrid AI reel (stick hook, talking head, pictures)
 * Both end in the same pipeline: captions + AI scene plan (background) -> render -> edit & render again.
 */

/** How long each talking-face moment is (owner, 2026-12-09: as short as possible so nobody notices the AI face). */
type Flow = { concept: string; seconds: number; duo?: boolean; cinema?: boolean; mode?: 'idea' | 'link'; link?: string; sourceJobId?: string; source?: ReelSource; script?: StickScript; scriptJobId?: string; narrationJobId?: string; voiceUrl?: string; uploadId?: string; voiceSeconds?: number;
  /** "My face + my voice": the account (with the cloned voice + face) this reel is made in. */
  myFace?: string; faces?: number; faceLength?: FaceLength; faceSize?: FaceSize; sticks?: number; pictures?: boolean; guide?: boolean;
  /** "Approve & make the reel": the reel starts by itself when the voice is ready (no voice check). */
  autoReel?: boolean;
  /** Opened from a "Script to check" (?ready=<id>): approving it takes it off that list. */
  readyId?: string;
  /** A planned reel she switched from filming to her AI face: "Film it myself instead" puts it back (owner, 2026-12-20). */
  filmBack?: boolean;
  /** Written by the Reels Mentor from its week plan: what it planned (day, why, first frame, adapted reel), shown above the script. */
  mentor?: MentorCard;
  /** Picture cards over a blurred video of your face (owner, 2026-12-10: optional for Jithu and Ananthu). */
  faceBg?: boolean;
  /** Pictures full screen vs cards over the blurred face video (owner, 2026-12-10; AI reels default: mostly full screen). */
  cards?: CardMix;
  /** Started from a content plan topic: marked "Making" (with its reel) when the reel starts. */
  planItem?: { account: string; id: string };
  /** The owner's own clips/photos for the hybrid reel; note = where to use it ('' = the director decides). */
  media?: OwnItem[];
  /** "Tell the director" (optional, after the voice is approved): notes + screenshots for the planner. */
  director?: DirectorDraft };
type OwnItem = { uploadId: string; name: string; kind: 'video' | 'image'; note: string };
type View = 'home' | 'write' | 'script' | 'voice' | 'reel' | 'settings';
type StickData = { draft: StickDraft; render: StickRender | null; duration: number; audioUrl: string; customMusic: boolean; facePacks: string[]; themes: StickTheme[]; planned?: boolean; chain?: boolean; plan: StickPlanState; pictures: StickPicturesState; assetBase: string; caption: StickCaption | null; thumbnail: StickThumb | null; postedAt: string | null };

const FLOW_KEY = 'practireel:stickFlow';
const PROJECT_KEY = 'video-cleaner:stickProject';
const AUTO_KEY = 'practireel:stickAuto';
const LENGTHS = [30, 45, 60, 90];
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
/**
 * What the creator typed for this reel (the idea, or "changes for our version" with a link). It goes to the reel's
 * director too (owner, 2026-12-11: "no AI picture of the doctor" reached only the script writer). A planned topic's
 * text is the plan's own brief, and a shared script's instruction is kept on the server, so those send nothing.
 */
const creatorInstruction = (flow: Flow) => (flow.readyId || flow.planItem ? '' : flow.concept.trim());
const loadFlow = (): Flow => { try { return { concept: '', seconds: 0, ...JSON.parse(localStorage.getItem(FLOW_KEY) || '{}') }; } catch { return { concept: '', seconds: 0 }; } };
/** ?start=myface:<account> or ?start=ai from the Home screen. */
const startFrom = (value: string | null) => { if (!value) return null; const face = value.match(/^myface:([\w-]{1,64})$/); return face ? { myFace: face[1] } : value === 'ai' ? { myFace: undefined } : null; };
/** ?plan=<account>:<topic id> from the phone content plan. */
const planFrom = (value: string | null) => { const m = value?.match(/^([\w-]{1,64}):([\w-]{1,64})$/); return m ? { account: m[1], id: m[2] } : null; };
const wordsOf = (lines: string[]) => lines.join(' ').split(/\s+/).filter(Boolean).length;

export function StickStudio() {
  // Read before the address is tidied below (it drops ?link=), so a shared link is still read straight away.
  const openedWithLink = useRef(Boolean(new URLSearchParams(window.location.search).get('link')));
  const [info, setInfo] = useState<StudioInfo | null>(null);
  const [flow, setFlowState] = useState<Flow>(() => {
    const params = new URLSearchParams(window.location.search); const shared = params.get('link'); const start = startFrom(params.get('start'));
    // A shared reel link; with start=myface:<account> it becomes a face + voice reel of that account (the iPhone shortcut).
    if (shared) return { concept: '', seconds: loadFlow().seconds, mode: 'link', link: shared, ...(start?.myFace ? { myFace: start.myFace } : {}) };
    const planned = planFrom(params.get('plan'));
    if (planned) { const next: Flow = { concept: '', seconds: loadFlow().seconds, mode: 'idea', myFace: planned.account, planItem: planned }; localStorage.setItem(FLOW_KEY, JSON.stringify(next)); return next; }
    if (start) { const next: Flow = { concept: '', seconds: loadFlow().seconds, mode: 'idea', ...(start.myFace ? { myFace: start.myFace } : {}) }; localStorage.setItem(FLOW_KEY, JSON.stringify(next)); return next; }
    return loadFlow();
  });
  // Opened from "My reels" (?project=<id>): show that stick reel.
  const [projectId, setProjectId] = useState(() => {
    const opened = new URLSearchParams(window.location.search).get('project');
    if (opened && /^[\w-]{1,64}$/.test(opened)) { localStorage.setItem(PROJECT_KEY, opened); window.history.replaceState(null, '', '/?mode=stick-reel'); }
    return localStorage.getItem(PROJECT_KEY) || '';
  });
  const [view, setView] = useState<View>(() => {
    const shared = new URLSearchParams(window.location.search).get('link');
    if (shared) {
      // Opened with ?link=… (e.g. from a phone shortcut): start a fresh "from a link" reel.
      localStorage.removeItem(PROJECT_KEY); localStorage.removeItem(AUTO_KEY);
      const face = startFrom(new URLSearchParams(window.location.search).get('start'))?.myFace;
      localStorage.setItem(FLOW_KEY, JSON.stringify({ concept: '', seconds: loadFlow().seconds, mode: 'link', link: shared, ...(face ? { myFace: face } : {}) }));
      window.history.replaceState(null, '', '/?mode=stick-reel');
      return 'write';
    }
    if (planFrom(new URLSearchParams(window.location.search).get('plan'))) { localStorage.removeItem(PROJECT_KEY); localStorage.removeItem(AUTO_KEY); return 'script'; }
    if (new URLSearchParams(window.location.search).get('ready')) { localStorage.removeItem(PROJECT_KEY); localStorage.removeItem(AUTO_KEY); return 'home'; }
    if (startFrom(new URLSearchParams(window.location.search).get('start'))) {
      // Opened from a Home button ("My face + my voice", "Stick-figure reel"): straight to writing a new reel.
      localStorage.removeItem(PROJECT_KEY); localStorage.removeItem(AUTO_KEY); window.history.replaceState(null, '', '/?mode=stick-reel');
      return 'write';
    }
    const f = loadFlow();
    if (localStorage.getItem(PROJECT_KEY)) return 'reel';
    if (f.narrationJobId) return 'voice';
    if (f.script || f.scriptJobId) return 'script';
    return 'home';
  });
  const [back, setBack] = useState<View>('home');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [narration, setNarration] = useState<NarrationJob | null>(null);
  const [voiceChoice, setVoiceChoice] = useState('');
  const [sourceStage, setSourceStage] = useState('');
  const autoFetch = useRef(openedWithLink.current);

  const setFlow = (patch: Partial<Flow>) => setFlowState((current) => { const next = { ...current, ...patch }; localStorage.setItem(FLOW_KEY, JSON.stringify(next)); return next; });
  const seconds = flow.seconds || info?.settings.scriptSeconds || 45;
  const show = (next: View) => { setError(''); setView(next); window.scrollTo(0, 0); };
  const openSettings = () => { setBack(view); show('settings'); };

  setStudioAccount(flow.myFace ?? '');
  useEffect(() => { setStudioAccount(flow.myFace ?? ''); void api.studio().then(setInfo).catch((err) => setError(message(err))); }, [flow.myFace]);

  // Script job (write / rewrite) runs in the background; poll it.
  useEffect(() => {
    const jobId = flow.scriptJobId; if (!jobId) return;
    let stop = false; let timer = 0;
    const tick = async () => {
      try {
        const { job } = await api.scriptJob(jobId); if (stop) return;
        if (job.state === 'ready' && job.script) { setFlow({ script: job.script, scriptJobId: undefined }); setFeedback(''); }
        else if (job.state === 'failed') { setError(job.error || 'The script could not be written.'); setFlow({ scriptJobId: undefined }); }
        else timer = window.setTimeout(tick, 2000);
      } catch (err) { if (!stop) { setError(message(err)); setFlow({ scriptJobId: undefined }); } }
    };
    timer = window.setTimeout(tick, 1500);
    return () => { stop = true; clearTimeout(timer); };
  }, [flow.scriptJobId]);

  // Link job (download + Gemini watching it); poll it.
  useEffect(() => {
    const jobId = flow.sourceJobId; if (!jobId) return;
    let stop = false; let timer = 0;
    const tick = async () => {
      try {
        const { job } = await api.sourceJob(jobId); if (stop) return;
        setSourceStage(job.stage);
        if (job.state === 'ready' && job.source) setFlow({ source: job.source, sourceJobId: undefined });
        else if (job.state === 'failed') { setError(job.error || 'The link could not be read.'); setFlow({ sourceJobId: undefined }); }
        else timer = window.setTimeout(tick, 1500);
      } catch (err) { if (!stop) { setError(message(err)); setFlow({ sourceJobId: undefined }); } }
    };
    void tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [flow.sourceJobId]);

  // Opened from a shared link: fetch it straight away.
  useEffect(() => { if (flow.mode === 'link' && flow.link && !flow.source && !flow.sourceJobId && view === 'write' && new URLSearchParams(window.location.search).get('mode') === 'stick-reel' && autoFetch.current) { autoFetch.current = false; void fetchLink(); } }, []);

  // Narration job; poll until the voice is ready.
  useEffect(() => {
    const jobId = flow.narrationJobId; if (!jobId || flow.uploadId) return;
    let stop = false; let timer = 0;
    const tick = async () => {
      try {
        const { job, url } = await api.narration(jobId); if (stop) return;
        setNarration(job);
        // "Approve & make the reel": the server has started the reel, so open it.
        if (job.projectId) { openStartedReel(job.projectId); return; }
        if (job.thenReel && job.state === 'ready' && !job.error) { timer = window.setTimeout(tick, 1500); return; }
        if (job.state === 'ready' && job.uploadId) setFlow({ uploadId: job.uploadId, voiceUrl: url, voiceSeconds: job.seconds, autoReel: undefined });
        else if (job.state === 'running') timer = window.setTimeout(tick, 1500);
      } catch (err) { if (!stop) { setError(message(err)); setNarration(null); setFlow({ narrationJobId: undefined }); } }
    };
    void tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [flow.narrationJobId, flow.uploadId]);

  async function act(label: string, action: () => Promise<void>) {
    setError(''); setBusy(label);
    try { await action(); } catch (err) { setError(message(err)); } finally { setBusy(''); }
  }

  const fetchLink = () => act('Starting…', async () => {
    setSourceStage('Starting…');
    const { job } = await api.fetchSource(flow.link ?? '');
    setFlow({ sourceJobId: job.id, source: undefined, concept: '' });
  });

  /** Instagram often refuses links from the server: the person saves the reel and uploads the video instead. */
  const uploadReference = async () => {
    const [file] = await chooseFiles('video/*,.mov,.mp4,.m4v,.webm,.mkv', false); // the chooser must open inside the tap
    if (!file) return;
    await act('Uploading…', async () => {
      const [uploadId] = await uploadAll([file], setBusy);
      setSourceStage('Starting…');
      const { job } = await api.fetchSource('', uploadId);
      setFlow({ sourceJobId: job.id, source: undefined, concept: '' });
    });
  };

  const useSource = flow.mode === 'link' && flow.source;
  const writeScript = (withFeedback?: boolean) => act('Starting…', async () => {
    const { job } = await api.writeScript({ concept: flow.concept, seconds, ...(flow.duo && !flow.myFace ? { duo: true, cinema: flow.cinema } : {}), ...(useSource ? { source: flow.source } : {}), ...(withFeedback && flow.script ? { feedback, previous: flow.script } : {}) });
    setFlow({ scriptJobId: job.id, ...(withFeedback ? {} : { script: undefined }) });
    show('script');
  });

  // Two doctors in this account: the topic picks who speaks, asked once per script; a tap changes it and is kept.
  const doctors = useDoctors(flow.myFace); const [speaker, setSpeaker] = useState<{ key: string; id?: string }>({ key: '' });
  const scriptKey = `${flow.myFace ?? ''}|${flow.readyId ?? flow.scriptJobId ?? flow.concept.slice(0, 80)}|${flow.link ?? ''}`;
  const doctorId = speaker.key === scriptKey ? speaker.id : undefined;
  const choosing = doctors.length > 1 && view === 'script' && Boolean(flow.script) && !flow.scriptJobId && !doctorId;
  useEffect(() => {
    if (!choosing || !flow.script) return;
    let live = true; const key = scriptKey;
    void api.doctorForScript({ title: flow.script.title, lines: flow.script.lines }).then(({ doctor }) => { if (live && doctor) setSpeaker((now) => (now.key === key && now.id ? now : { key, id: doctor })); }).catch(() => undefined);
    return () => { live = false; };
  }, [choosing, scriptKey]);

  /** thenReel: "Approve & make the reel" — the server starts the reel with the usual choices as soon as the voice is ready. */
  const makeVoice = (thenReel = false) => act(thenReel ? 'Starting…' : 'Starting the voice…', async () => {
    if (!flow.script) return;
    const duo = flow.script.duo?.map((line) => ({ ...line, text: line.text.trim() })).filter((line) => line.text);
    const script = duo ? { ...flow.script, duo, lines: duo.map((line) => line.text) } : { ...flow.script, lines: flow.script.lines.map((line) => line.trim()).filter(Boolean) };
    const reel = flow.myFace && !duo ? { title: script.title, ...hybridRequest(flow, photoFirst), media: (flow.media ?? []).map(({ uploadId, note }) => ({ uploadId, note })), director: directorBody(flow.director) } : undefined;
    const then = thenReel ? reel : undefined;
    const { job } = await api.narrate(script, Boolean(flow.myFace), then, flow.readyId, creatorInstruction(flow), reel, doctors.length > 1 ? doctorId : undefined);
    setNarration(job);
    setFlow({ script, narrationJobId: job.id, uploadId: undefined, voiceUrl: undefined, voiceSeconds: undefined, autoReel: Boolean(then) });
    // A planned topic remembers its approved script, so the next part of its series continues the same story.
    if (flow.planItem) void api.updatePlanItem(flow.planItem.account, flow.planItem.id, { script: { title: script.title, lines: script.lines } }).catch(() => undefined);
    show('voice');
  });

  async function startVideo(uploadId: string, brief?: string) {
    const project = await api.createStick(uploadId);
    localStorage.setItem(PROJECT_KEY, project.id);
    markPlanned(project.id);
    const studio = info?.settings;
    const current = await api.stick(project.id);
    // This voice already has a reel (planned, in progress or done): just open it.
    if (current.planned || current.chain || current.render) { setProjectId(project.id); show('reel'); return; }
    if (flow.script?.duo?.length && flow.narrationJobId) {
      // Duo: the dialogue's own scenes and timings go on the draft; the director then adds the set and B-roll.
      await api.duoDraft(project.id, flow.narrationJobId);
      await api.planStick(project.id, { brief, auto: true, director: directorBody(flow.director) });
      setProjectId(project.id); show('reel'); return;
    }
    const draft: StickDraft = studio ? { ...current.draft, style: studio.look, themeId: studio.themeId, faces: studio.faces, music: studio.music, sfx: studio.sfx, useOpenverse: studio.useOpenverse, ...(studio.badge ? { badge: studio.badge } : {}) } : current.draft;
    await api.saveStick(project.id, draft);
    await api.planStick(project.id, { brief, themeId: draft.themeId, auto: true, director: directorBody(flow.director) }); // the server goes on to pictures + render by itself
    localStorage.setItem(PROJECT_KEY, project.id);
    setFlow({ director: undefined }); // used up by this reel
    setProjectId(project.id); show('reel');
  }

  /** Photo-first accounts (Pooja, 2026-12-08): about 10-15 s of face, realistic photos for the rest, stick scenes rare. */
  const photoFirst = info?.settings.hybridStyle === 'photo';
  const { faces: faceDefault, sticks: stickDefault, faceLength: lengthDefault, cards: cardsDefault } = reelDefaults(photoFirst);
  function openStartedReel(id: string) {
    markPlanned(id);
    const keep: Flow = { concept: '', seconds: flow.seconds };
    localStorage.setItem(FLOW_KEY, JSON.stringify(keep)); setFlowState(keep);
    window.location.href = `/?phone=1#reel-${encodeURIComponent(id)}`;
  }
  /** "My face + my voice": the approved cloned voice -> hybrid AI reel; its progress shows in the reel page. */
  const startHybrid = () => act('Starting the reel…', async () => {
    if (!flow.narrationJobId) return;
    const { projectId: id } = await api.startHybrid({ narrationId: flow.narrationJobId, title: flow.script?.title, instruction: creatorInstruction(flow),
      // The face, pictures, stick scenes and PDF guide come from src/reel-request.ts, shared with the redesigned screens.
      ...hybridRequest(flow, photoFirst),
      media: (flow.media ?? []).map(({ uploadId, note }) => ({ uploadId, note })), director: directorBody(flow.director) });
    markPlanned(id);
    const keep: Flow = { concept: '', seconds: flow.seconds };
    localStorage.setItem(FLOW_KEY, JSON.stringify(keep)); setFlowState(keep);
    window.location.href = `/?phone=1#reel-${encodeURIComponent(id)}`;
  });

  /** Your own clips/photos for the hybrid reel: the chooser must open inside the click, so no await before it. */
  const addOwnMedia = async () => {
    const files = await chooseFiles('image/*,video/*,.jpg,.jpeg,.png,.heic,.webp,.mov,.mp4,.m4v', true);
    if (!files.length) return;
    const room = 12 - (flow.media?.length ?? 0);
    if (room <= 0) { setError('Up to 12 clips and photos per reel.'); return; }
    await act('Uploading…', async () => {
      const chosen = files.slice(0, room); const ids = await uploadAll(chosen, setBusy);
      const added: OwnItem[] = chosen.map((file, i) => ({ uploadId: ids[i], name: file.name, kind: file.type.startsWith('video') || /\.(mov|mp4|m4v|webm|mkv)$/i.test(file.name) ? 'video' : 'image', note: '' }));
      setFlowState((current) => { const next = { ...current, media: [...(current.media ?? []), ...added] }; localStorage.setItem(FLOW_KEY, JSON.stringify(next)); return next; });
    });
  };
  const setOwnNote = (uploadId: string, note: string) => setFlow({ media: (flow.media ?? []).map((item) => item.uploadId === uploadId ? { ...item, note } : item) });
  const removeOwn = (uploadId: string) => setFlow({ media: (flow.media ?? []).filter((item) => item.uploadId !== uploadId) });

  const fromRecording = async () => {
    if (flow.myFace) setFlow({ myFace: undefined });
    const files = await chooseFiles('audio/*,video/*,.mp3,.wav,.m4a,.aac,.mov,.mp4,.m4v,.webm,.mkv', false);
    if (!files.length) return;
    await act('Uploading…', async () => { const [uploadId] = await uploadAll(files, setBusy); setBusy('Setting up…'); await startVideo(uploadId); });
  };

  /** Stop whatever this draft still has running on the server (reading a link, writing, voice). */
  function stopFlowJobs() {
    if (flow.sourceJobId) void api.cancelStudioJob('source', flow.sourceJobId).catch(() => undefined);
    if (flow.scriptJobId) void api.cancelStudioJob('script', flow.scriptJobId).catch(() => undefined);
    if (flow.narrationJobId && !flow.uploadId) void api.cancelStudioJob('narrate', flow.narrationJobId).catch(() => undefined);
  }
  const stopLink = () => { if (flow.sourceJobId) void api.cancelStudioJob('source', flow.sourceJobId).catch(() => undefined); setSourceStage(''); setFlow({ sourceJobId: undefined }); };
  const stopScript = () => { if (flow.scriptJobId) void api.cancelStudioJob('script', flow.scriptJobId).catch(() => undefined); setFlow({ scriptJobId: undefined }); if (!flow.script) show('write'); };
  const stopVoice = () => { if (flow.narrationJobId) void api.cancelStudioJob('narrate', flow.narrationJobId).catch(() => undefined); setNarration(null); setFlow({ narrationJobId: undefined, uploadId: undefined, voiceUrl: undefined }); show('script'); };

  /** "Film it myself instead": the planned reel goes back to one she films (same slot); back to Home. */
  async function filmBack() {
    if (!flow.readyId) return;
    setBusy('Switching back…'); setError('');
    try { await api.mentorFilm(flow.readyId); newReel(); window.location.assign('/?phone=1#home'); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); setBusy(''); }
  }
  function openReady(item: ReadyItem) {
    const seconds_ = flow.seconds; newReel();
    setFlow({ seconds: item.mentor?.seconds || seconds_, mode: 'idea', concept: item.mentor?.topic || item.title, script: { title: item.title, lines: item.lines }, readyId: item.id,
      ...(item.myFace ? { myFace: item.myFace } : {}), ...(item.mentor ? { mentor: item.mentor } : {}), ...(item.switchedToAi ? { filmBack: true } : {}),
      // the mentor phone's real screen recordings and screenshots come with the script as its own clips (owner, 2026-12-13)
      ...(item.media?.length ? { media: item.media } : {}) });
    // Kept in the list until it is approved (POST /api/stick/narrate with readyId), so going back loses nothing.
    show('script');
  }
  // Opened from the phone Home "Ready script" card (?ready=<id>).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('ready'); if (!id) return;
    window.history.replaceState(null, '', '/?mode=stick-reel');
    void api.readyScripts().then((r) => {
      // a reel she films herself: its film sheet, never the AI face + voice check (R12)
      if (r.film?.includes(id)) { window.location.replace(`/?film=${encodeURIComponent(id)}`); return; }
      const item = r.scripts.find((s_) => s_.id === id); if (item) openReady(item); else setError('That script already has a reel (see My reels), or it was removed.');
    }).catch((err) => setError(message(err)));
  }, []);
  // Opened from the content plan (?plan=<account>:<topic>): write the script from the plan's brief straight away.
  useEffect(() => {
    const planned = planFrom(new URLSearchParams(window.location.search).get('plan')); if (!planned) return;
    window.history.replaceState(null, '', '/?mode=stick-reel');
    void act('Writing the script…', async () => {
      const brief = await api.planBrief(planned.account, planned.id);
      const myFace = brief.myFace ? planned.account : undefined;
      setStudioAccount(myFace ?? '');
      const { job } = await api.writeScript({ concept: brief.concept, seconds: brief.seconds });
      setFlow({ mode: 'idea', concept: brief.concept, seconds: brief.seconds, myFace, planItem: planned, faces: brief.mix.faces, sticks: brief.mix.sticks, pictures: brief.mix.pictures,
        scriptJobId: job.id, script: undefined, narrationJobId: undefined, uploadId: undefined, voiceUrl: undefined });
      show('script');
    }).then(() => undefined);
  }, []);
  /** Tell the content plan which reel its topic became. */
  const markPlanned = (projectId: string) => { const planned = flow.planItem; if (planned) void api.updatePlanItem(planned.account, planned.id, { status: 'making', projectId, ...(flow.script ? { script: { title: flow.script.title, lines: flow.script.lines } } : {}) }).catch(() => undefined); };
  function newReel() {
    stopFlowJobs();
    localStorage.removeItem(PROJECT_KEY); localStorage.removeItem(AUTO_KEY);
    const keep: Flow = { concept: '', seconds: flow.seconds };
    localStorage.setItem(FLOW_KEY, JSON.stringify(keep)); setFlowState(keep);
    setProjectId(''); setNarration(null); setFeedback(''); show('home');
  }

  const soloVoice = info?.voices.find((v) => v.id === info.settings.voice)?.label ?? info?.settings.voice ?? '';
  const faceAccount = info?.faceVoiceAccounts?.find((account) => account.id === flow.myFace);
  const voiceLabel = flow.myFace ? (faceAccount && !faceAccount.clonedVoice ? `${faceAccount.name}'s usual Gemini voice (${info?.settings.voice ?? ''})` : (info?.settings.voiceEngine === 'elevenlabs' ? 'Your own voice (ElevenLabs v4)' : 'Your own voice (Gemini → your ElevenLabs clone)')) : flow.script?.cinema ? 'Clinic cinema cast · ElevenLabs' : flow.script?.duo?.length ? `Jithu: Gemini ${info?.settings.voice ?? ''} · Vackachan: ElevenLabs v3` : soloVoice;
  const header = (title: string, onBack?: () => void, backLabel = 'Back') => (
    <>
      <div className="pr-top">
        {onBack ? <button type="button" className="pr-back" onClick={onBack}>‹ {backLabel}</button> : <a className="pr-back" href="/">‹ PractiReel</a>}
        <div className="pr-row">
          {view !== 'home' && <button type="button" className="pr-btn small" onClick={newReel} title="Drop this draft and start again">+ New</button>}
          <button type="button" className="pr-btn small" onClick={openSettings} aria-label="Stick reel settings">⚙{view === 'home' ? ' Settings' : ''}</button>
        </div>
      </div>
      <h1>{title}</h1>
    </>
  );

  if (view === 'settings' && info) {
    return <div className="pr"><StudioSettings info={info} onBack={() => show(back)} onSaved={(settings: StickStudioSettings) => setInfo({ ...info, settings })} /></div>;
  }

  if (view === 'reel' && projectId) {
    return <div className="pr"><ReelView projectId={projectId} info={info} onNew={newReel} onSettings={openSettings} onLost={newReel} onHome={() => { localStorage.removeItem(PROJECT_KEY); setProjectId(''); show('home'); }} /></div>;
  }

  return (
    <div className="pr">
      {view === 'home' && (
        <main className="pr-page">
          {header('New reel')}
          {(flow.script || flow.narrationJobId || flow.scriptJobId || flow.sourceJobId || flow.source) && (
            <div className="pr-inprogress">
              <button type="button" className="st-plain" onClick={() => show(flow.narrationJobId ? 'voice' : flow.script || flow.scriptJobId ? 'script' : 'write')}>
                <span className="pr-pill making">Draft</span>
                <span style={{ flex: 1 }}><strong>{flow.script?.title || flow.source?.topic || flow.link || 'Your script'}</strong><br /><small className="muted">{flow.narrationJobId ? 'Voice step' : flow.script || flow.scriptJobId ? 'Script step' : 'Link step'} · tap to continue</small></span>
              </button>
              <button type="button" className="pr-btn small text" onClick={newReel}>Discard</button>
            </div>
          )}
          <ReadyScripts onOpen={openReady} />
          {(info?.faceVoiceAccounts ?? []).map((account) => (
            <button key={account.id} type="button" className="st-choice" onClick={() => { const seconds_ = flow.seconds; newReel(); setFlow({ seconds: seconds_, mode: 'idea', myFace: account.id }); show('write'); }}>
              <span className="kind">{account.clonedVoice === false ? `AI avatar · ${account.name}` : `Your face + your voice${(info?.faceVoiceAccounts?.length ?? 0) > 1 ? ` · ${account.name}` : ''}`}</span>
              <strong>{account.clonedVoice === false ? `${account.name} AI avatar` : 'My face + my voice'}</strong>
              <span>{account.clonedVoice === false ? `Type an idea or paste a link. You approve the script, ${account.name} reads it in his usual Gemini voice on camera, and the reel is made.` : 'Type an idea or paste a link. You approve the script, it is read in your voice, and the reel is made.'}</span>
            </button>
          ))}
          <button type="button" className="st-choice" onClick={() => { const seconds_ = flow.seconds; newReel(); setFlow({ seconds: seconds_, mode: 'idea', myFace: undefined }); show('write'); }}>
            <span className="kind">AI voice</span>
            <strong>Stick-figure reel</strong>
            <span>Type an idea or paste an Instagram / YouTube link. You approve the script, an AI voice reads it, and the reel is made.</span>
          </button>
          <button type="button" className="st-choice" disabled={Boolean(busy)} onClick={() => void fromRecording()}>
            <span className="kind">Your recording</span>
            <strong>Use my recording</strong>
            <span>Upload a voiceover or a video with sound; the stick figure acts it out.</span>
          </button>
          {busy && <p className="pr-info">{busy}</p>}
          {error && <p className="pr-error">{error}</p>}
          <RecentVoices onOpen={(voice) => { stopFlowJobs(); const next: Flow = { concept: '', seconds: flow.seconds, mode: 'idea', script: voice.script, narrationJobId: voice.id }; localStorage.setItem(FLOW_KEY, JSON.stringify(next)); setFlowState(next); setError(''); show('voice'); }} />
          <MyReels onOpen={(id) => { localStorage.setItem(PROJECT_KEY, id); setProjectId(id); show('reel'); }} />
        </main>
      )}

      {view === 'write' && (
        <main className="pr-page">
          {header(flow.myFace ? (faceAccount?.clonedVoice === false ? `${faceAccount.name} AI avatar` : 'My face + my voice') : flow.mode === 'link' ? 'Make it from a reel' : 'What is the reel about?', () => show('home'))}
          <div className="pr-chips">
            <button type="button" className={`pr-chip${flow.mode !== 'link' ? ' on' : ''}`} onClick={() => { if (flow.mode === 'link') setFlow({ mode: 'idea', concept: '' }); }}>Type an idea</button>
            <button type="button" className={`pr-chip${flow.mode === 'link' ? ' on' : ''}`} onClick={() => { if (flow.mode !== 'link') setFlow({ mode: 'link', concept: '' }); }}>From a link</button>
          </div>
          {!flow.myFace && <div className="pr-chips">
            <button type="button" className={`pr-chip${!flow.duo && !flow.cinema ? ' on' : ''}`} onClick={() => setFlow({ duo: false, cinema: false })}>Solo (Jithu)</button>
            <button type="button" className={`pr-chip${flow.duo && !flow.cinema ? ' on' : ''}`} onClick={() => setFlow({ duo: true, cinema: false })}>Comedy: Jithu &amp; Vackachan</button>
            {info?.cinemaCastReady && <button type="button" className={`pr-chip${flow.cinema ? ' on' : ''}`} onClick={() => setFlow({ duo: true, cinema: true, mode: 'link' })}>Clinic cinema</button>}
          </div>}
          {flow.cinema && !flow.myFace && <small className="muted">Adapt a scene into a Malayalam sketch with your clinic details and its two saved character voices.</small>}
          {flow.duo && !flow.cinema && !flow.myFace && <small className="muted">Vackachan, the Kottayam achayan, hijacks the reel and teaches it his way. Jithu speaks with his usual Gemini voice, Vackachan with ElevenLabs v3.</small>}
          {flow.mode === 'link' && (
            <section className="pr-card pr-options">
              <label className="pr-field">Instagram or YouTube link
                <input type="url" inputMode="url" value={flow.link ?? ''} placeholder="https://www.instagram.com/reel/…" onChange={(e) => setFlow({ link: e.target.value, source: undefined })} />
              </label>
              {!flow.source && <button type="button" className="pr-btn small" disabled={!flow.link?.trim() || Boolean(flow.sourceJobId) || Boolean(busy)} onClick={() => void fetchLink()}>{flow.sourceJobId ? 'Reading…' : 'Read this reel'}</button>}
              {!flow.source && !flow.sourceJobId && <small className="muted">Instagram not working? Save the reel to your phone, then <button type="button" className="pr-btn small text" style={{ padding: 0, minHeight: 0, display: 'inline' }} disabled={Boolean(busy)} onClick={() => void uploadReference()}>upload the reel video</button>.</small>}
              {flow.sourceJobId && <><div className="pr-bar"><i style={{ width: '55%' }} /></div><div className="pr-row" style={{ justifyContent: 'space-between' }}><small className="muted">{sourceStage || 'Working…'} Usually under a minute.</small><button type="button" className="pr-btn small danger" onClick={stopLink}>Stop</button></div></>}
              {flow.source && (
                <div className="st-source">
                  <span className="pr-pill ready">{flow.source.platform}{flow.source.uploader ? ` · ${flow.source.uploader}` : ''}{flow.source.durationSec ? ` · ${flow.source.durationSec} s` : ''}</span>
                  <strong>{flow.source.topic || flow.source.title}</strong>
                  {flow.source.summary && <p>{flow.source.summary}</p>}
                  {flow.source.keyPoints.length > 0 && <ul>{flow.source.keyPoints.slice(0, 6).map((point, i) => <li key={i}>{point}</li>)}</ul>}
                  {flow.source.transcript && <details className="st-more"><summary>What they say</summary><p style={{ whiteSpace: 'pre-wrap' }}>{flow.source.transcript}</p></details>}
                  <small className="muted">We write our own version: same topic, our words. Nothing is copied.</small>
                  <button type="button" className="pr-btn small text" style={{ alignSelf: 'flex-start' }} onClick={() => setFlow({ source: undefined, link: '', concept: '' })}>Use a different link</button>
                </div>
              )}
            </section>
          )}
          <section className="pr-card pr-options" style={flow.mode === 'link' && !flow.source ? { display: 'none' } : undefined}>
            <label className="pr-field">{flow.mode === 'link' ? 'Anything to change or add? (optional)' : 'Idea'}
              <textarea rows={flow.mode === 'link' ? 3 : 6} value={flow.concept} maxLength={3000} autoFocus={flow.mode !== 'link'}
                placeholder={flow.mode === 'link' ? 'e.g. Make it for kids’ parents, add our clinic’s free check-up offer' : "e.g. Why clinics should show the doctor's face, not the logo. Patients book faster when they already know you. End: follow for day 4."}
                onChange={(e) => setFlow({ concept: e.target.value })} />
              {flow.mode !== 'link' && <small>A line is enough. Add facts, a story or the call to action if you have them.</small>}
            </label>
            <div className="pr-field">Length<div className="pr-chips">
              {LENGTHS.map((value) => <button key={value} type="button" className={`pr-chip${seconds === value ? ' on' : ''}`} onClick={() => setFlow({ seconds: value })}>{value} s</button>)}
            </div></div>
          </section>
          {info && !info.geminiReady && <p className="pr-error">No Gemini API key is set, so the AI voice step will fail. You can still write the script.</p>}
          {error && <p className="pr-error">{error}</p>}
          {(flow.mode !== 'link' || flow.source) && <button type="button" className="pr-btn primary block" disabled={(flow.mode === 'link' ? !flow.source : !flow.concept.trim()) || Boolean(busy)} onClick={() => void writeScript(false)}>{busy || (flow.mode === 'link' ? 'Write my version' : 'Write the script')}</button>}
        </main>
      )}

      {view === 'script' && (
        <main className="pr-page">
          {header(flow.script ? 'Check the script' : 'Writing your script…', () => show('write'), 'Idea')}
          {!flow.script && (
            <section className="pr-card">
              <div className="pr-bar"><i style={{ width: '60%' }} /></div>
              <small className="muted">The AI is writing about {seconds} s of {info?.settings.scriptLanguage === 'english' ? 'English' : 'Malayalam'}. Usually under a minute.</small>
              {flow.scriptJobId ? <button type="button" className="pr-btn small danger" onClick={stopScript}>Stop</button> : <button type="button" className="pr-btn small" disabled={Boolean(busy) || !flow.concept.trim()} onClick={() => void writeScript(false)}>{busy || 'Try again'}</button>}
            </section>
          )}
          {flow.script && (
            <>
              {flow.mentor && <MentorBrief card={flow.mentor} />}
              <section className="pr-card">
                <label className="pr-field">Title<input value={flow.script.title} maxLength={80} onChange={(e) => setFlow({ script: { ...flow.script!, title: e.target.value } })} /></label>
                <div className="st-lines">
                  {flow.script.lines.map((line, i) => (
                    <div className="st-line" key={i}>
                      {flow.script!.duo?.[i]
                        ? <button type="button" className={`pr-pill ${flow.script!.duo[i].speaker === 'vackachan' ? 'making' : 'ready'}`} title="Tap to switch speaker"
                            onClick={() => setFlow({ script: { ...flow.script!, duo: flow.script!.duo!.map((l, j) => (j === i ? { ...l, speaker: l.speaker === 'jithu' ? 'vackachan' : 'jithu' } : l)) } })}>
                            {flow.script!.duo[i].speaker === 'vackachan' ? `Vackachan${flow.script!.duo[i].offscreen ? ' (off)' : ''}` : 'Jithu'}</button>
                        : <span className="n">{i + 1}</span>}
                      <textarea rows={Math.max(2, Math.ceil(line.length / 26))} value={line} aria-label={`Line ${i + 1}`} onChange={(e) => setFlow({ script: { ...flow.script!, lines: flow.script!.lines.map((l, j) => (j === i ? e.target.value : l)), ...(flow.script!.duo ? { duo: flow.script!.duo.map((l, j) => (j === i ? { ...l, text: e.target.value } : l)) } : {}) } })} />
                      <button type="button" className="x" aria-label={`Delete line ${i + 1}`} onClick={() => setFlow({ script: { ...flow.script!, lines: flow.script!.lines.filter((_, j) => j !== i), ...(flow.script!.duo ? { duo: flow.script!.duo.filter((_, j) => j !== i) } : {}) } })}>×</button>
                    </div>
                  ))}
                </div>
                <div className="st-meta">
                  <button type="button" className="pr-btn small" onClick={() => setFlow({ script: { ...flow.script!, lines: [...flow.script!.lines, ''], ...(flow.script!.duo ? { duo: [...flow.script!.duo, { speaker: 'vackachan' as const, text: '' }] } : {}) } })}>+ Add line</button>
                  <span className="pr-stat">≈ {Math.round(wordsOf(flow.script.lines) / ((info?.settings.scriptLanguage === 'english' ? 2.5 : 2.2) * (info?.settings.speed ?? 1)))} s</span>
                  <span className="pr-stat">{flow.script.lines.length} lines</span>
                </div>
              </section>
              <section className="pr-card">
                <label className="pr-field">Want changes? Tell the AI
                  <textarea rows={2} value={feedback} maxLength={1500} placeholder="e.g. Stronger hook, shorter, add a line about cost" onChange={(e) => setFeedback(e.target.value)} />
                </label>
                {/* Say the changes (owner, 2026-12-11): in any language; what she said is written into the box above. */}
                <div className="pr-row" style={{ gap: 8, flexWrap: 'wrap', margin: '0 0 8px' }}>
                  <VoiceNoteButton disabled={Boolean(flow.scriptJobId) || Boolean(busy)} hint="Say what to change, in any language. Tap Stop when done." onText={(text) => setFeedback((now) => [now.trim(), text].filter(Boolean).join('\n').slice(0, 1500))} />
                </div>
                <button type="button" className="pr-btn small" disabled={!feedback.trim() || Boolean(flow.scriptJobId) || Boolean(busy)} onClick={() => void writeScript(true)}>
                  {flow.scriptJobId ? 'Rewriting…' : 'Rewrite with these changes'}
                </button>
                {flow.scriptJobId && <button type="button" className="pr-btn small danger" onClick={stopScript}>Stop rewriting</button>}
              </section>
              {flow.myFace && !flow.script.duo?.length && doctors.length > 1 && <section className="pr-card">
                <DoctorPick doctors={doctors} value={doctorId} onPick={(id) => setSpeaker({ key: scriptKey, id })} label="Who speaks?" waiting={!doctorId} hint="Chosen from the topic. The voice, face and name follow." />
              </section>}
              <div className="st-voice"><span>Voice: <strong>{voiceLabel}</strong></span><button type="button" className="pr-btn small text" onClick={openSettings}>Change</button></div>
              {error && <p className="pr-error">{error}</p>}
              {/* Owner, 2026-12-15: the green button makes the whole reel (Pooja's 1 pm reel was approved "voice only" and
                  never made). Listening to the voice first is the smaller choice; a mentor reel keeps its slot either way. */}
              {flow.myFace && !flow.script.duo?.length ? <>
                {flow.readyId?.startsWith('mentor-') && <p className="muted">Either way it keeps its slot and you can close the app.</p>}
                <button type="button" className="pr-btn primary block st-sticky" disabled={Boolean(flow.scriptJobId) || Boolean(busy) || !flow.script.lines.some((l) => l.trim())} onClick={() => void makeVoice(true)}>
                  {busy || 'Approve & make the reel'}
                </button>
                <button type="button" className="pr-btn block" disabled={Boolean(flow.scriptJobId) || Boolean(busy) || !flow.script.lines.some((l) => l.trim())} onClick={() => void makeVoice()}>
                  Approve &amp; listen to the voice first
                </button>
                {flow.filmBack && flow.readyId && <>
                  <button type="button" className="pr-btn block" style={{ marginTop: 24 }} disabled={Boolean(busy)} onClick={() => void filmBack()}>🎥 Film it myself instead</button>
                  {flow.mentor && <p className="muted" style={{ margin: '8px 2px 0' }}>It goes back to your reels to film, and still posts {slotWords(flow.mentor.day, flow.mentor.time ?? DEFAULT_POST_TIME)}.</p>}
                </>}
              </> : <button type="button" className="pr-btn primary block st-sticky" disabled={Boolean(flow.scriptJobId) || Boolean(busy) || !flow.script.lines.some((l) => l.trim())} onClick={() => void makeVoice()}>
                {busy || 'Approve script & make the voice'}
              </button>}
            </>
          )}
          {!flow.script && error && <p className="pr-error">{error}</p>}
        </main>
      )}

      {view === 'voice' && (
        <main className="pr-page">
          {header(flow.uploadId ? 'Listen to the voice' : 'Making the voice…', () => show('script'), 'Script')}
          {!flow.uploadId && narration?.state !== 'failed' && (
            <section className="pr-card">
              <div className="pr-bar" role="progressbar" aria-valuenow={Math.round((narration?.progress ?? 0) * 100)}><i style={{ width: `${Math.max(5, Math.round((narration?.progress ?? 0) * 100))}%` }} /></div>
              <div className="pr-row" style={{ justifyContent: 'space-between' }}><small className="muted">{narration?.stage ?? 'Starting…'} · {voiceLabel}</small><button type="button" className="pr-btn small danger" onClick={stopVoice}>Stop</button></div>
              {flow.autoReel && <>
                <p className="muted" style={{ margin: '8px 0 0' }}><strong>The reel starts by itself</strong> as soon as the voice is ready. You can leave this page: the reel shows in Reels → Making in about a minute, and we tell you when it's ready.</p>
                <a className="pr-btn block" style={{ marginTop: 12 }} href="/?phone=1#reels">Back to my reels</a>
              </>}
            </section>
          )}
          {narration?.state === 'failed' && !flow.uploadId && (
            <>
              <p className="pr-error">{narration.error || 'The voice could not be made.'}</p>
              <button type="button" className="pr-btn primary block" disabled={Boolean(busy)} onClick={() => void makeVoice()}>Try again</button>
            </>
          )}
          {flow.uploadId && flow.voiceUrl && (
            <>
              <section className="pr-card">
                <strong>{flow.script?.title}</strong>
                <audio className="st-audio" src={flow.voiceUrl} controls preload="metadata" />
                <small className="muted">{voiceLabel}{flow.voiceSeconds ? ` · ${flow.voiceSeconds.toFixed(0)} s` : ''}</small>
              </section>
              {flow.myFace ? (
                <section className="pr-card pr-options">
                  <strong>What goes in the reel</strong>
                  <small className="muted">{photoFirst || (flow.sticks ?? stickDefault) === 0 ? 'It opens on a strong photo; the rest is realistic photos' : 'It opens with a stick-figure scene as the hook'}{(flow.faces ?? faceDefault) > 0 ? ' with your face a few short times.' : ', with no AI face.'}</small>
                  <div className="pr-field">Your talking face<div className="pr-chips">
                    {(photoFirst ? [2, 3, 4, 5, 6] : [0, 2, 3, 4, 6]).map((n) => <button key={n} type="button" className={`pr-chip${(flow.faces ?? faceDefault) === n ? ' on' : ''}`} onClick={() => setFlow({ faces: n })}>{n === 0 ? 'None' : `${n} short times`}</button>)}
                  </div></div>
                  {(flow.faces ?? faceDefault) > 0 && <div className="pr-field">Each face moment<div className="pr-chips">
                    {(['shortest', 'short'] as const).map((id) => { const { minSec, maxSec } = FACE_SECONDS[id](photoFirst); return (
                      <button key={id} type="button" className={`pr-chip${(flow.faceLength ?? lengthDefault) === id ? ' on' : ''}`} onClick={() => setFlow({ faceLength: id })}>{id === 'shortest' ? 'Shortest' : 'Short'} · {minSec}–{maxSec} s</button>); })}
                  </div><small className="muted">Shorter face moments make the AI face harder to notice. About {Math.round((flow.faces ?? faceDefault) * FACE_SECONDS[flow.faceLength ?? lengthDefault](photoFirst).maxSec)} s of face at most.</small></div>}
                  {(flow.faces ?? faceDefault) > 0 && <div className="pr-field">Face sharpness<div className="pr-chips">
                    {([480, 720] as const).map((size) => <button key={size} type="button" className={`pr-chip${(flow.faceSize ?? FACE_SIZE_DEFAULT) === size ? ' on' : ''}`} onClick={() => setFlow({ faceSize: size })}>{size === 720 ? 'Sharper · 720p' : 'Standard · 480p'}</button>)}
                  </div><small className="muted">720p makes a sharper face; 480p is quicker and uses fewer Modal credits.</small></div>}
                  <div className="pr-field">{photoFirst ? 'Stick-figure scenes (rare)' : 'Stick-figure scenes (with the hook)'}<div className="pr-chips">
                    {(photoFirst ? [0, 1] : [0, 1, 2, 3, 5]).map((n) => <button key={n} type="button" className={`pr-chip${(flow.sticks ?? stickDefault) === n ? ' on' : ''}`} onClick={() => setFlow({ sticks: n })}>{n === 0 ? 'None' : n}</button>)}
                  </div></div>
                  {!photoFirst && (flow.pictures ?? true) && <div className="pr-field">Blurred face behind picture cards<div className="pr-chips">
                    <button type="button" className={`pr-chip${(flow.faceBg ?? true) ? ' on' : ''}`} onClick={() => setFlow({ faceBg: true })}>On</button>
                    <button type="button" className={`pr-chip${(flow.faceBg ?? true) ? '' : ' on'}`} onClick={() => setFlow({ faceBg: false })}>Off</button>
                  </div><small className="muted">{(flow.faceBg ?? true) ? `Smaller pictures float over a blurred video of your face${(flow.faces ?? faceDefault) === 0 ? ' (a saved clip from an earlier reel, no new AI face is made)' : ''}.` : 'Smaller pictures float over a blurred copy of the picture itself.'}</small></div>}
                  {(flow.pictures ?? true) && <CardMixField value={flow.cards ?? cardsDefault} onChange={(cards) => setFlow({ cards })} />}
                  <div className="pr-field">Pictures (Codex; ChatGPT if it fails)<div className="pr-chips">
                    <button type="button" className={`pr-chip${(flow.pictures ?? true) ? ' on' : ''}`} onClick={() => setFlow({ pictures: true })}>On</button>
                    <button type="button" className={`pr-chip${(flow.pictures ?? true) ? '' : ' on'}`} onClick={() => setFlow({ pictures: false })}>Off</button>
                  </div></div>
                  <div className="pr-field">PDF guide (the PDF you promise in the reel)
                    <small className="muted">Complete steps, the full prompt and examples, in our carousel design. The reel shows it when you talk about the PDF, and it goes on your free-PDF page with this reel's cover; you get the link for the DM. Auto: made when the script says "comment … for the …".</small>
                    <div className="pr-chips">
                      <button type="button" className={`pr-chip${flow.guide === undefined ? ' on' : ''}`} onClick={() => setFlow({ guide: undefined })}>Auto</button>
                      <button type="button" className={`pr-chip${flow.guide === true ? ' on' : ''}`} onClick={() => setFlow({ guide: true })}>Make it</button>
                      <button type="button" className={`pr-chip${flow.guide === false ? ' on' : ''}`} onClick={() => setFlow({ guide: false })}>No PDF</button>
                    </div></div>
                  <div className="pr-field">Your own clips &amp; photos (optional)
                    <small className="muted">Real B-roll, screen recordings, shop photos. Every one gets used. Say where, or leave it blank and the AI picks the spot. Clip sound is muted.</small>
                    {(flow.media ?? []).map((item, i) => (
                      <div key={item.uploadId} className="st-own">
                        <div className="st-own-head">
                          <span>{item.kind === 'video' ? '🎬' : '🖼️'} {i + 1}. {item.name}</span>
                          <button type="button" className="pr-btn small text" onClick={() => removeOwn(item.uploadId)} aria-label={`Remove ${item.name}`}>Remove</button>
                        </div>
                        <input type="text" value={item.note} maxLength={300} placeholder="Where to use it, e.g. when I say ‘500 reviews’ (optional)"
                          onChange={(e) => setOwnNote(item.uploadId, e.target.value)} />
                      </div>
                    ))}
                    <button type="button" className="pr-btn small" style={{ alignSelf: 'flex-start' }} disabled={Boolean(busy) || (flow.media?.length ?? 0) >= 12} onClick={() => void addOwnMedia()}>+ Add clips or photos</button>
                  </div>
                </section>
              ) : (
              <details className="pr-card st-more">
                <summary>Try another voice</summary>
                <div className="pr-row">
                  <select value={voiceChoice || info?.settings.voice || ''} onChange={(e) => setVoiceChoice(e.target.value)} style={{ flex: 1, border: '1.5px solid var(--line)', borderRadius: 12, padding: 10, fontSize: 15 }}>
                    {info?.voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                  </select>
                  <button type="button" className="pr-btn small" disabled={Boolean(busy) || !voiceChoice || voiceChoice === info?.settings.voice}
                    onClick={() => void act('Saving voice…', async () => { const { settings } = await api.saveStudio({ voice: voiceChoice }); if (info) setInfo({ ...info, settings }); }).then(() => makeVoice())}>Make again</button>
                </div>
                <small className="muted">Becomes your default voice.</small>
              </details>
              )}
              {/* Hybrid reels take screenshots in "Your own clips & photos" above, so only notes here. */}
              <DirectorNotes value={flow.director ?? emptyDirector()} onChange={(director) => setFlow({ director })} pictures={!flow.myFace} disabled={Boolean(busy)} />
              {error && <p className="pr-error">{error}</p>}
              <button type="button" className="pr-btn primary block" disabled={Boolean(busy)}
                onClick={() => void (flow.myFace ? startHybrid() : act('Setting up the video…', () => startVideo(flow.uploadId!, [flow.script?.title, flow.concept].filter(Boolean).join('. '))))}>
                {busy || 'Sounds good, make the video'}
              </button>
            </>
          )}
        </main>
      )}
    </div>
  );
}

/** One stick reel: making progress, the finished video, and editing scenes / look before rendering again. */
function ReelView({ projectId, info, onNew, onSettings, onLost, onHome }: { projectId: string; info: StudioInfo | null; onNew: () => void; onSettings: () => void; onLost: () => void; onHome: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [data, setData] = useState<StickData | null>(null);
  const [draft, setDraft] = useState<StickDraft | null>(null);
  const [editing, setEditing] = useState(false);
  const [brief, setBrief] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const planning = data?.plan?.state === 'running';
  const rendering = data?.render?.state === 'running';
  const picturing = data?.pictures?.state === 'running' || Boolean(data?.chain && !planning && data?.render?.state !== 'running');
  const cinematic = (data?.draft.style ?? 'classic') === 'cinematic';

  async function refresh(keepDraft = false) {
    const next = await api.stick(projectId);
    setData(next as StickData);
    if (!keepDraft) setDraft(next.draft);
    return next as StickData;
  }

  useEffect(() => { void refresh().catch((err) => setError(message(err))); }, [projectId]);

  // Poll while planning or rendering; after an automatic plan, start the render by itself.
  useEffect(() => {
    if (!data) return;
    if (planning || rendering || picturing) {
      const timer = window.setTimeout(() => void refresh((rendering || picturing) && editing).catch((err) => setError(message(err))), 2000);
      return () => clearTimeout(timer);
    }
  }, [data, planning, rendering, picturing]);

  async function act(label: string, action: () => Promise<void>) {
    setError(''); setNotice(''); setBusy(label);
    try { await action(); } catch (err) { setError(message(err)); } finally { setBusy(''); }
  }
  /** Carry on from the step that was stopped: what is already done (plan, set, photos) is kept. */
  const resume = () => act('Continuing…', async () => {
    if (!data || !draft) return;
    if (data.planned === false) await api.planStick(projectId, { themeId: draft.themeId, auto: true });
    else { await api.saveStick(projectId, draft); await api.continueStick(projectId); }
    await refresh(); window.scrollTo(0, 0);
  });
  const renderAgain = () => act('Starting render…', async () => { if (!draft) return; await api.renderStick(projectId, draft); setEditing(false); await refresh(); window.scrollTo(0, 0); });
  const replan = () => act('Starting…', async () => { if (!draft) return; await api.saveStick(projectId, draft); await api.planStick(projectId, { brief: brief.trim() || undefined, themeId: draft.themeId, auto: true }); await refresh(); window.scrollTo(0, 0); });
  const pickMusic = async () => {
    const [file] = await chooseFiles('audio/*,.mp3,.wav,.m4a,.aac', false); if (!file) return;
    await act('Uploading music…', async () => { const [id] = await uploadAll([file], setBusy); await api.stickMusic(projectId, id); await refresh(true); setNotice('Music added. Render again to hear it.'); });
  };
  const seek = (seconds: number) => {
    const el = video.current ?? audio.current; if (!el) return;
    el.currentTime = seconds; void el.play().catch(() => undefined);
  };

  const top = (
    <div className="pr-top">
      <button type="button" className="pr-back" onClick={onHome}>‹ Stick reels</button>
      <div className="pr-row">
        <button type="button" className="pr-btn small" onClick={onSettings}>⚙</button>
        <button type="button" className="pr-btn small primary" onClick={onNew}>+ New</button>
      </div>
    </div>
  );

  if (!data || !draft) {
    return (
      <main className="pr-page">{top}
        {error ? <><p className="pr-error">{error}</p><button type="button" className="pr-btn block" onClick={onLost}>Start a new stick reel</button></> : <p className="muted">Loading…</p>}
      </main>
    );
  }

  const ready = data.render?.state === 'ready' && data.render.url;
  const videoUrl = ready ? data.render!.url! : '';
  const making = planning || rendering || picturing;
  const stepClass = (state: 'done' | 'running' | 'todo' | 'failed') => `pr-step ${state === 'todo' ? '' : state}`;
  const planState = planning ? 'running' : data.plan?.state === 'failed' ? 'failed' : data.planned === false ? 'todo' : 'done';
  const stopped = !making && !ready && (data.render?.error === 'Stopped.' || data.planned === false || (cinematic && !data.draft.set && !data.pictures && info?.settings.picturesEngine !== 'none'));
  const lastVideo = !ready ? data.render?.last : undefined;
  const renderState = rendering ? 'running' : data.render?.state === 'failed' ? 'failed' : ready ? 'done' : 'todo';
  const picturesState = picturing ? 'running' : data.pictures?.state === 'failed' ? 'failed' : data.draft.set || data.pictures?.state === 'ready' ? 'done' : 'todo';

  return (
    <main className="pr-page st-wide">
      {top}
      <h1>{ready && !making ? 'Your stick reel' : making ? 'Making your stick reel' : 'Stick reel'}</h1>

      {(making || data.plan?.state === 'failed' || data.render?.state === 'failed' || !ready) && (
        <section className="pr-card">
          <ol className="pr-steps">
            <li className={stepClass('done')}><span className="ic">✓</span><span className="txt"><strong>Voice</strong><small>{data.duration.toFixed(0)} s</small></span></li>
            <li className={stepClass(planState)}><span className="ic">{planState === 'done' ? '✓' : planState === 'failed' ? '!' : ''}</span><span className="txt"><strong>Captions &amp; scene plan</strong><small>{planning ? 'The AI director is planning scenes, poses and sounds (1-3 min)…' : data.plan?.error ?? (planState === 'todo' ? 'Not done yet' : `${draft.scenes.length} scenes`)}</small></span></li>
            {cinematic && <li className={stepClass(picturesState)}><span className="ic">{picturesState === 'done' ? '✓' : picturesState === 'failed' ? '!' : ''}</span><span className="txt"><strong>Set &amp; real photos</strong><small>{picturing ? `${data.pictures?.stage ?? 'Working…'} (3-10 min)` : data.pictures?.state === 'failed' ? `Could not make pictures: ${data.pictures.error ?? ''}. The video uses a plain set.` : data.draft.set ? `Set + ${data.draft.photos?.length ?? 0} photos` : 'Waiting'}</small></span></li>}
            <li className={stepClass(renderState)}><span className="ic">{renderState === 'done' ? '✓' : renderState === 'failed' ? '!' : ''}</span><span className="txt"><strong>Drawing the video</strong><small>{rendering ? `${data.render?.stage ?? ''} ${Math.round((data.render?.progress ?? 0) * 100)}%` : (data.render?.error === 'Stopped.' ? 'Stopped. Press Continue to start it again.' : data.render?.error) ?? (ready ? 'Done' : 'Waiting')}</small></span></li>
          </ol>
          {rendering && <div className="pr-bar"><i style={{ width: `${Math.round((data.render?.progress ?? 0) * 100)}%` }} /></div>}
          {making && <div className="pr-row" style={{ justifyContent: 'space-between' }}><small className="muted">You can close this page. It keeps going. Stop keeps what is done so far; press Continue later.</small>
            <button type="button" className="pr-btn small danger" disabled={Boolean(busy)} onClick={() => void act('Stopping…', async () => { localStorage.removeItem(AUTO_KEY); await api.cancelStick(projectId); await refresh(); })}>Stop</button></div>}
          {data.plan?.state === 'failed' && <button type="button" className="pr-btn small" disabled={Boolean(busy)} onClick={() => void replan()}>Plan scenes again</button>}
          {!making && !ready && data.plan?.state !== 'failed' && <button type="button" className="pr-btn primary" disabled={Boolean(busy)} onClick={() => void resume()}>{busy || (stopped ? 'Continue' : 'Make the video')}</button>}
        </section>
      )}

      {lastVideo && !making && (
        <section className="pr-card">
          <small className="muted">Your last finished video (the newer render was stopped):</small>
          <video className="pr-video" src={`${lastVideo.url}?inline=1`} controls playsInline preload="metadata" />
          <div className="pr-actions"><a className="pr-btn" href={lastVideo.url}>Download MP4</a></div>
        </section>
      )}

      {ready && (
        <section className="pr-card">
          <video ref={video} className="pr-video" src={`${data.render!.url}?inline=1`} controls playsInline preload="metadata" />
          <div className="pr-actions">
            <a className="pr-btn primary" href={videoUrl}>Download MP4</a>
            <button type="button" className="pr-btn" disabled={making} onClick={() => { setEditing(!editing); setDraft(data.draft); }}>{editing ? 'Close editing' : 'Edit scenes & look'}</button>
          </div>
          {data.render!.creditsUrl && <a className="pr-btn small text" href={data.render!.creditsUrl}>Sound credits (credits.txt)</a>}
        </section>
      )}
      {ready && !making && <PostPanel key={videoUrl} projectId={projectId} videoUrl={videoUrl} initial={data.caption} thumbnail={data.thumbnail} postedAt={data.postedAt} />}

      {(editing || (!ready && !making)) && (
        <>
          {!ready && <audio ref={audio} className="st-audio" src={data.audioUrl} controls preload="metadata" />}
          <section className="pr-card">
            <div className="pr-row" style={{ justifyContent: 'space-between' }}><h2>Look</h2>
              <div className="pr-chips">
                <button type="button" className={`pr-chip${(draft.style ?? 'classic') === 'cinematic' ? ' on' : ''}`} onClick={() => setDraft({ ...draft, style: 'cinematic' })}>Cinematic</button>
                <button type="button" className={`pr-chip${(draft.style ?? 'classic') === 'classic' ? ' on' : ''}`} onClick={() => setDraft({ ...draft, style: 'classic' })}>Classic cards</button>
                {draft.scenes.some(scene => scene.speaker) && <button type="button" className={`pr-chip${draft.style === 'vackachan-jithu' ? ' on' : ''}`} onClick={() => setDraft({ ...draft, style: 'vackachan-jithu' })}>Vackachan &amp; Jithu</button>}
              </div>
              {(draft.style ?? 'classic') !== 'classic' && <div className="pr-chips" style={{ marginTop: 8 }}>
                {([['mix', 'B-roll: float + plate'], ['float', 'Float only'], ['plate', 'Plate only'], ['cutaway', 'Full-screen cutaway']] as const).map(([look, label]) => (
                  <button key={look} type="button" className={`pr-chip${(draft.brollLook ?? 'mix') === look ? ' on' : ''}`} onClick={() => setDraft({ ...draft, brollLook: look })}>{label}</button>
                ))}
              </div>}
            </div>
            {(draft.style ?? 'classic') === 'cinematic' && (
              <>
                <div className="st-thumbs">
                  {draft.set ? <img src={`${data.assetBase}/${draft.set}`} alt="Set" className="set" /> : <span className="st-thumb-empty">No set yet</span>}
                  {(draft.photos ?? []).map((photo) => <img key={photo} src={`${data.assetBase}/${photo}`} alt="" />)}
                </div>
                <button type="button" className="pr-btn small" disabled={making || Boolean(busy)} onClick={() => void act('Starting…', async () => { await api.saveStick(projectId, draft); await api.makeStickPictures(projectId); await refresh(true); })}>{draft.set ? 'Make new pictures' : 'Make the set & photos'}</button>
              </>
            )}
          </section>
          <SceneEditor draft={draft} setDraft={setDraft} duration={data.duration} themes={data.themes} facePacks={data.facePacks} customMusic={data.customMusic}
            onPickMusic={() => void pickMusic()} onDefaultMusic={() => void act('Restoring music…', async () => { await api.stickMusic(projectId); await refresh(true); })}
            onSeek={seek} disabled={making || Boolean(busy)} />
          <details className="pr-card st-more">
            <summary>Let the AI plan the scenes again</summary>
            <label className="pr-field">Direction (optional)<input value={brief} maxLength={1200} placeholder="e.g. more chat bubbles, high energy, CTA: comment SMILE" onChange={(e) => setBrief(e.target.value)} /></label>
            <button type="button" className="pr-btn small" disabled={making || Boolean(busy)} onClick={() => void replan()}>Plan again &amp; render</button>
          </details>
          <div className="pr-actions st-sticky">
            <button type="button" className="pr-btn" disabled={making || Boolean(busy)} onClick={() => void act('Saving…', async () => { await api.saveStick(projectId, draft); setNotice('Saved.'); })}>Save</button>
            <button type="button" className="pr-btn primary" disabled={making || Boolean(busy)} onClick={() => void renderAgain()}>{busy || 'Render again'}</button>
          </div>
        </>
      )}
      {notice && <p className="pr-info">{notice}</p>}
      {error && <p className="pr-error">{error}</p>}
      <div className="pr-row" style={{ justifyContent: 'center', marginTop: 8 }}>
        {!confirmDelete
          ? <button type="button" className="pr-btn small danger" disabled={Boolean(busy)} onClick={() => setConfirmDelete(true)}>Delete this reel</button>
          : <>
            <span className="muted" style={{ fontSize: 14 }}>Delete it for good?</span>
            <button type="button" className="pr-btn small danger" disabled={Boolean(busy)} onClick={() => void act('Deleting…', async () => { await api.deleteProject(projectId); onNew(); })}>Yes, delete</button>
            <button type="button" className="pr-btn small" onClick={() => setConfirmDelete(false)}>Keep</button>
          </>}
      </div>
    </main>
  );
}

/** Finished AI voices (with their scripts), so a draft lost to a stop or restart can carry on. */
function RecentVoices({ onOpen }: { onOpen: (voice: { id: string; script: StickScript }) => void }) {
  const [voices, setVoices] = useState<Awaited<ReturnType<typeof api.stickVoices>>['voices']>([]);
  useEffect(() => { void api.stickVoices().then((r) => setVoices(r.voices)).catch(() => setVoices([])); }, []);
  if (!voices.length) return null;
  return (
    <details className="pr-section">
      <summary className="pr-label">Recent voices ({voices.length}) · continue from a script and voice</summary>
      {voices.map((voice) => (
        <button key={voice.id} type="button" className="pr-reel" onClick={() => onOpen(voice)}>
          <span className="pr-thumb" aria-hidden="true">🎙️</span>
          <span className="meta"><strong>{voice.script.title}</strong><small className="muted">{new Date(voice.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {voice.script.lines.length} lines</small></span>
          <span aria-hidden="true">›</span>
        </button>
      ))}
    </details>
  );
}

/** The latest reels made here (stick and "my face + my voice"), newest first; the full list is My reels in the app. */
function MyReels({ onOpen }: { onOpen: (id: string) => void }) {
  const [reels, setReels] = useState<Awaited<ReturnType<typeof api.stickReels>>['reels'] | null>(null);
  useEffect(() => { void api.stickReels().then((r) => setReels(r.reels)).catch(() => setReels([])); }, []);
  if (!reels?.length) return null;
  const pill = { planning: ['making', 'Making'], pictures: ['making', 'Making'], rendering: ['making', 'Making'], ready: ['ready', 'Ready'], failed: ['failed', 'Stopped'], draft: ['posted', 'Draft'] } as const;
  const open = (reel: (typeof reels)[number]) => { if (reel.kind === 'hybrid') window.location.href = `/?phone=1#reel-${encodeURIComponent(reel.id)}`; else onOpen(reel.id); };
  return (
    <section className="pr-section">
      <div className="pr-row" style={{ justifyContent: 'space-between' }}><span className="pr-label">Recent reels</span><a className="pr-btn small text" href="/?phone=1#reels">All reels ›</a></div>
      {reels.slice(0, 5).map((reel) => { const [cls, text] = reel.postedAt ? ['posted', '✓ Posted'] : pill[reel.state]; return (
        <button key={reel.id} type="button" className="pr-reel" onClick={() => open(reel)}>
          <span className="pr-thumb" aria-hidden="true">{reel.kind === 'hybrid' ? '🧑' : '🎬'}</span>
          <span className="meta"><strong>{reel.name}</strong><small className="muted">{new Date(reel.updatedAt).toLocaleDateString([], { day: 'numeric', month: 'short' })} · {Math.round(reel.duration)} s</small>
            <span className={`pr-pill ${cls}`} style={{ alignSelf: 'flex-start' }}>{text}</span></span>
          <span aria-hidden="true">›</span>
        </button>
      ); })}
    </section>
  );
}

type ReadyItem = { id: string; title: string; lines: string[]; myFace?: string; mentor?: MentorCard; media?: OwnItem[]; switchedToAi?: object };

/** Above a mentor script: what the mentor planned, so the script can be checked against it (owner, 2026-12-12). */
export function MentorBrief({ card }: { card: MentorCard }) {
  const day = planDay(card.day); const facts = mentorFacts(card);
  const rows: Array<[string, string | undefined]> = [[card.asked ? 'Mentor says' : 'Why this reel', card.why], ['It should improve', card.metric], ['First frame', card.firstFrame], ['Text on screen', card.onScreenText], ['Series', card.series]];
  return (
    <section className="pr-card st-mentor" aria-label="From your mentor">
      <span className="kind">{card.asked ? 'You asked your mentor' : 'From your mentor'} · {day.when === 'today' ? 'post today' : day.when === 'past' ? `was for ${day.label}` : `for ${day.label}`}</span>
      {facts && <strong>{facts}</strong>}
      <dl>{rows.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {card.adapts && <p className="adapts">{card.asked
        ? `Your version of ${card.adapts.creator ? `${card.adapts.creator}'s` : 'the'} reel you asked about, with the mentor's changes: the pattern, not its words.`
        : `Adapts a viral reel by @${card.adapts.creator}${card.adapts.times ? ` (${card.adapts.times}× their usual plays)` : ''}: the pattern, not its words.`}
        {card.adapts.url && <> <a href={card.adapts.url} target="_blank" rel="noopener noreferrer">Watch it</a></>}</p>}
    </section>
  );
}

/** Scripts written outside the app (e.g. by Claude), waiting at the script step: tap to review, then make the voice. */
function ReadyScripts({ onOpen }: { onOpen: (item: ReadyItem) => void }) {
  const [items, setItems] = useState<ReadyItem[]>([]);
  useEffect(() => { void api.readyScripts().then((r) => setItems(r.scripts)).catch(() => undefined); }, []);
  if (!items.length) return null;
  return (<>{items.map((item) => (
    <button key={item.id} type="button" className="st-choice" onClick={() => onOpen(item)}>
      <span className="kind">{item.mentor ? `${item.mentor.asked ? 'You asked your mentor' : 'From your mentor'} · ${planDay(item.mentor.day).label}` : 'Ready script'}{item.myFace ? ' · your face + your voice' : ''}</span>
      <strong>{item.title}</strong>
      <span>{item.lines.length} lines · tap to check the script, then make the voice.</span>
    </button>
  ))}</>);
}
