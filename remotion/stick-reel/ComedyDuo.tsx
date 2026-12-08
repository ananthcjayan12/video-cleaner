import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, useCurrentFrame } from 'remotion';
import type { StickDuoLook, StickFace, StickPose, StickSceneV2 } from '../../server/stick-reel';
import { Broll, type BrollLook } from './Broll';
import { FallbackSet, NameTag, Tracker, walkTo } from './Cinematic';
import { STICK_FONT_STACK } from './fonts';
import type { Word } from './Reel';
import { StickRig } from './StickRig';

/**
 * Jithu & Vackachan dialogue reel, drawn in the same look as the Cinematic stick reels: the set and slow camera, both
 * figures at normal size on the floor, walking (not sliding) between spots, the yellow headline tag, the tracker,
 * clean captions with the spoken word in yellow and the progress bar. Only the speaker labels are new.
 */

const FPS = 30;
const YELLOW = '#ffd23f';
const INK = '#f5f5f0';
const OUTLINE = '#0b0d0e';
const FLOOR_TOP = 1170;
const SET_W = 1720; const SET_H = 2140;
const EDGE_R = 1270;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

type Role = 'jithu' | 'vackachan';
const LABEL: Record<Role, string> = { jithu: 'JITHU', vackachan: 'VACKACHAN' };
const HOME: Record<Role, number> = { jithu: 290, vackachan: 790 };
/** What each one does while the other talks. */
const LISTEN: Record<Role, { pose: StickPose; face: StickFace }> = { jithu: { pose: 'hands_on_hips', face: 'thinking' }, vackachan: { pose: 'arms_crossed', face: 'smirk' } };

type Spot = { on: boolean; x: number; pose: StickPose; face: StickFace; speaking: boolean };

/** Where each figure stands and what it does in every scene; the speaker steps a little towards the middle. */
function block(scenes: StickSceneV2[]) {
  const firstOn = scenes.findIndex((s) => s.speaker === 'vackachan' && !s.offscreen);
  return scenes.map((scene, i) => {
    const out = {} as Record<Role, Spot>;
    for (const role of ['jithu', 'vackachan'] as const) {
      const speaking = scene.speaker === role && !scene.offscreen;
      const heard = scene.offscreen && role === 'jithu';
      out[role] = {
        on: role === 'jithu' || (firstOn >= 0 && i >= firstOn),
        x: HOME[role] + (speaking ? (role === 'jithu' ? 50 : -50) : 0),
        pose: speaking ? scene.pose : heard ? 'shrug' : LISTEN[role].pose,
        face: speaking ? scene.face : heard ? 'surprised' : LISTEN[role].face,
        speaking,
      };
    }
    return out;
  });
}

export function ComedyDuo({ scenes, words, duration, setUrl, tracker = [], accent = YELLOW, photoUrls = [], photoKinds = [], brollLook = 'mix', duoLook }: {
  duoLook?: StickDuoLook; scenes: StickSceneV2[]; words: Word[]; duration: number; setUrl?: string; tracker?: string[]; accent?: string; photoUrls?: string[]; photoKinds?: string[]; brollLook?: BrollLook;
}) {
  const frame = useCurrentFrame();
  const time = frame / FPS;
  const index = scenes.reduce((current, scene, i) => (time >= scene.at ? i : current), 0);
  const scene = scenes[index];
  const local = Math.max(0, frame - scene.at * FPS);
  const sceneLen = Math.max(1, ((scenes[index + 1]?.at ?? duration) - scene.at) * FPS);
  const spots = React.useMemo(() => block(scenes), [scenes]);
  const here = spots[index]; const before = spots[index - 1];

  // Camera: leans towards whoever is talking, glides on a speaker change, slow push-in through the line.
  const camOf = (s: StickSceneV2) => (s.speaker === 'vackachan' && !s.offscreen ? 0.62 : 0.38);
  const camTo = camOf(scene); const camFrom = index > 0 ? camOf(scenes[index - 1]) : camTo;
  const glide = interpolate(local, [0, 22], [0, 1], { extrapolateRight: 'clamp', easing: ease });
  const cam = camFrom + (camTo - camFrom) * glide + Math.sin(frame / 70) * 0.015;
  const zoom = 1.02 + 0.04 * Math.min(1, local / sceneLen);

  // Captions: the current line in breath groups of up to five words, the spoken word in the accent.
  const end = scenes[index + 1]?.at ?? Infinity;
  const line = words.filter((w) => w.start >= scene.at - 0.001 && w.start < end - 0.001);
  const activeWord = line.findIndex((w) => time >= w.start && time < w.end);
  let gStart = 0; let gEnd = 0;
  while (gEnd < line.length) {
    gStart = gEnd++;
    while (gEnd < line.length && gEnd - gStart < 5 && line[gEnd].start - line[gEnd - 1].end < 0.38 && !/[.!?…]$/.test(line[gEnd - 1].text)) gEnd++;
    if (time < (line[gEnd]?.start ?? end)) break;
  }
  const group = duoLook && time < (line[0]?.start ?? Infinity) ? [] : line.slice(gStart, gEnd);
  const voiceOn = activeWord >= 0;
  const handoff = scene.duoAction === 'dental-handoff';
  const checking = handoff && local < 25;
  const recoiling = handoff && local >= 25 && local < 50;
  const hasBrush = scene.duoAction === 'hold-brush' || (handoff && local >= 63);
  const patientMouthOpen = scene.duoAction === 'open-mouth' || checking;
  if (scene.duoAction === 'end-card') {
    return <AbsoluteFill style={{ background: '#10241f', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: '#fff9ed', padding: 90, fontFamily: STICK_FONT_STACK }}>
      <div style={{ width: 84, height: 6, borderRadius: 3, background: accent, marginBottom: 54 }} />
      <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1.1 }}>{scene.data.title}</div>
      <div style={{ fontSize: 47, fontWeight: 650, marginTop: 42, color: '#e7f0dc' }}>{scene.data.subtitle}</div>
    </AbsoluteFill>;
  }

  const card = scene.data.title;
  const tagIn = 0.55 + 0.45 * spring({ frame: local, fps: FPS, config: { damping: 16, stiffness: 190 } });
  const chapter = scene.chapter ?? Math.min(2, Math.floor((index / Math.max(1, scenes.length)) * 3));
  const speaker: Role = scene.speaker === 'vackachan' ? 'vackachan' : 'jithu';

  return (
    <AbsoluteFill style={{ background: '#0b0d0e', color: INK, fontFamily: STICK_FONT_STACK, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 540 - SET_W / 2, top: 960 - SET_H / 2, width: SET_W, height: SET_H,
        transform: `translateX(${((0.5 - cam) * (SET_W - 1080)).toFixed(1)}px) scale(${zoom.toFixed(4)})`, transformOrigin: '50% 62%' }}>
        {setUrl ? <Img src={setUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.62) contrast(1.08) saturate(0.9)' }} /> : <FallbackSet />}
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.55) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.78) 86%, rgba(0,0,0,0.88) 100%)' }} />

      {tracker.length > 0 && <Tracker labels={tracker} active={chapter} accent={accent} />}


      <div style={{ position: 'absolute', inset: 0 }}>
        {(['jithu', 'vackachan'] as const).map((role, k) => {
          const now = here[role]; const was = before?.[role];
          // Off-screen voice: only a name tag peeking in at the right edge.
          if (!now.on) {
            if (duoLook || !(scene.offscreen && scene.speaker === role)) return null;
            const peek = spring({ frame: local, fps: FPS, config: { damping: 14, stiffness: 170 } });
            return <div key={role} style={{ position: 'absolute', right: -20 + (1 - peek) * -260, top: FLOOR_TOP + 40, background: accent, color: '#111', fontSize: 26, fontWeight: 900,
              letterSpacing: 1.4, padding: '8px 30px 8px 16px', borderRadius: 8, transform: 'rotate(-3deg)', boxShadow: '0 12px 26px rgba(0,0,0,0.5)' }}>{LABEL[role]} · off-screen</div>;
          }
          // Jithu opens the reel already standing there; Vackachan walks in from the right when he takes over.
          const entering = index > 0 && !was?.on;
          const doctor = role === 'vackachan';
          const handoffX = checking ? 595 : recoiling ? 854 : 681;
          const move = handoff && doctor
            ? walkTo(checking ? was?.x ?? now.x : recoiling ? 595 : 854, handoffX, local - (checking ? 0 : recoiling ? 25 : 50))
            : walkTo(entering ? EDGE_R : was?.x ?? now.x, now.x, local - (entering ? 4 : 0));
          const pose = handoff && doctor ? checking ? 'point_stage' : recoiling ? 'facepalm' : 'present_both' : now.pose;
          const face = !doctor && patientMouthOpen ? 'surprised' : doctor && recoiling ? 'surprised' : now.face;
          const prop = doctor && checking ? 'torch' : !doctor && hasBrush ? 'brush' : doctor && handoff && local >= 50 && !hasBrush ? 'brush' : undefined;
          const other = here[role === 'jithu' ? 'vackachan' : 'jithu'];
          const lookAt = other.on ? other.x : scene.offscreen ? 1080 : 540;
          const facing: 'left' | 'right' = move.walk > 0.3 ? (move.dir < 0 ? 'left' : 'right') : lookAt < move.x ? 'left' : 'right';
          return (
            <React.Fragment key={role}>
              <StickRig frame={frame + k * 17} localFrame={local} side={role === 'jithu' ? 'left' : 'right'} enter="slide" settled
                energy={now.speaking ? scene.energy : 'calm'} fromPose={was ? was.pose : now.pose} toPose={pose} poseTransitionFrame={local}
                face={face} facesPack={doctor ? duoLook?.doctor ?? 'vackachan' : duoLook?.patient ?? 'stick-demo'} prop={prop} clinicRole={duoLook ? doctor ? 'doctor' : 'patient' : undefined} ink={INK} outline={OUTLINE} shadowColor="rgba(0,0,0,0.55)"
                isSpeaking={now.speaking && voiceOn} punch={0} x={move.x} top={FLOOR_TOP} walk={move.walk} walkPhase={move.phase} facing={facing} />
              {!duoLook && (entering || index === 0) && local < 90 && <NameTag x={move.x} y={FLOOR_TOP - 250} text={LABEL[role]} local={local - (entering ? move.arrive * 0.7 : 0)} accent={accent} />}
            </React.Fragment>
          );
        })}
      </div>

      {scene.photo !== undefined && photoUrls[scene.photo] && <Broll key={index} src={photoUrls[scene.photo]} kind={photoKinds[scene.photo]} local={local} look={brollLook} variant={scene.photo} seed={index + 1} />}

      {card && (
        <div style={{ position: 'absolute', top: 214, left: 64, maxWidth: 940, background: accent, color: '#111', fontSize: card.length > 30 ? 40 : 46, fontWeight: 900,
          lineHeight: 1.12, padding: '12px 22px', borderRadius: 10, transform: `translateX(${((1 - tagIn) * -80).toFixed(1)}px) rotate(-1deg)`, opacity: Math.min(1, tagIn * 1.6), boxShadow: '0 14px 30px rgba(0,0,0,0.45)' }}>
          {card}
        </div>
      )}

      {!duoLook && <div style={{ position: 'absolute', top: 1500, left: 0, right: 0, textAlign: 'center' }}>
        <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.1)', border: '1.5px solid rgba(255,255,255,0.2)', color: accent, fontSize: 24, fontWeight: 900, letterSpacing: 1.6, padding: '5px 14px', borderRadius: 6 }}>
          {LABEL[speaker]}{scene.offscreen ? ' · off-screen' : ''}
        </span>
      </div>}
      <div style={{ position: 'absolute', top: 1560, left: 70, right: 70, textAlign: 'center', fontSize: 50, fontWeight: 800, lineHeight: 1.3, textShadow: '0 4px 16px rgba(0,0,0,0.9), 0 0 2px #000' }}>
        {group.map((word, i) => (
          <React.Fragment key={word.id || i}>{i > 0 ? ' ' : null}<span style={{ color: gStart + i === activeWord ? accent : '#fff' }}>{word.text}</span></React.Fragment>
        ))}
      </div>
      <div style={{ position: 'absolute', bottom: 150, left: 70, right: 70, height: 6, borderRadius: 6, background: 'rgba(255,255,255,0.14)' }}>
        <div style={{ width: `${Math.min(100, (time / Math.max(0.1, duration)) * 100).toFixed(2)}%`, height: '100%', borderRadius: 6, background: accent }} />
      </div>
    </AbsoluteFill>
  );
}
