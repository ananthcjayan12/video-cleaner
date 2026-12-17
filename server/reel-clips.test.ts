import assert from 'node:assert/strict';
import test from 'node:test';
import {
  atempoChain, checkTimeline, clipAt, clipLength, initialClips, isUntouched, joinArgs, layoutClips, lookFilter, scaleTimeline,
  mergeRuns, segmentArgs, snapToGap, splitAt, textsAss, withoutEmoji, type MediaInfo, type TimelineClip,
} from './reel-clips.js';

const reel = (id: string, from: number, to: number, extra: Partial<TimelineClip> = {}): TimelineClip => ({ id, src: 'reel', kind: 'video', from, to, speed: 1, volume: 1, ...extra });
const media = new Map<string, MediaInfo>([['E1', { kind: 'image' }], ['E2', { kind: 'video', seconds: 8, hasAudio: true }], ['E3', { kind: 'audio', seconds: 60 }], ['E4', { kind: 'video', seconds: 5, hasAudio: false }]]);

test('layout: speed and holds set clip lengths, transitions overlap the clips they join', () => {
  const clips = [reel('a', 0, 6, { transition: { kind: 'fade', seconds: 0.5 } }), reel('b', 10, 14, { speed: 2 }), { ...reel('c', 0, 0), kind: 'freeze' as const, from: 14, to: 14, hold: 1.5 }];
  assert.equal(clipLength(clips[1]), 2);
  assert.deepEqual(layoutClips(clips), { starts: [0, 5.5, 7.5], lengths: [6, 2, 1.5], total: 9 });
  // a transition is never longer than a third of a clip it joins
  const short = [reel('a', 0, 3, { transition: { kind: 'fade', seconds: 1.5 } }), reel('b', 3, 3.6)];
  assert.equal(layoutClips(short).total, 3.4);
  assert.deepEqual(clipAt(clips, 6), { index: 1, offset: 0.5 });
});

test('split: at the playhead, in source seconds; the transition stays on the second part', () => {
  const clips = [reel('a', 0, 4), reel('b', 10, 16, { speed: 2, transition: { kind: 'slide', seconds: 0.3 } }), reel('c', 20, 22)];
  const split = splitAt(clips, 5, 'n1')!;
  assert.equal(split.length, 4);
  assert.deepEqual([split[1].from, split[1].to, split[1].transition], [10, 12, undefined]);
  assert.deepEqual([split[2].id, split[2].from, split[2].to, split[2].transition?.kind], ['n1', 12, 16, 'slide']);
  assert.equal(splitAt(clips, 0.1, 'x'), null); // too near the start
  const photo: TimelineClip = { id: 'p', src: 'E1', kind: 'photo', from: 0, to: 0, hold: 3, speed: 1, volume: 1 };
  assert.deepEqual(splitAt([photo], 1, 'q')!.map((c) => c.hold), [1, 2]);
});

test('snap: a cut moves into the nearest word gap, never inside a word', () => {
  const words = [{ text: 'a', start: 0.5, end: 1 }, { text: 'b', start: 1.2, end: 2 }, { text: 'c', start: 2.6, end: 3 }];
  assert.equal(snapToGap(1.1, words), 1.1); // already in a gap
  assert.equal(snapToGap(1.9, words), 2); // end of "b"
  assert.equal(snapToGap(1.6, words), 1.6); // the middle of a long word: too far from a gap, stays
  assert.equal(snapToGap(0.3, words), 0.3);
});

test('initial clips: the made reel cut at its picture changes, tiny pieces merged', () => {
  const clips = initialClips(20, [4.4, 4.6, 9, 19.7]);
  assert.deepEqual(clips.map((c) => [c.from, c.to]), [[0, 4.4], [4.4, 9], [9, 20]]);
  assert.ok(isUntouched({ clips, texts: [], overlays: [], music: [] }, 20));
  assert.ok(!isUntouched({ clips: clips.slice(1), texts: [], overlays: [], music: [] }, 20));
  assert.ok(!isUntouched({ clips: [clips[0], clips[2], clips[1]], texts: [], overlays: [], music: [] }, 20));
});

test('check: clean values back, ranges kept, unknown media and bad lengths refused', () => {
  const ok = checkTimeline({
    clips: [
      { id: 'a', src: 'reel', from: -3, to: 5, speed: 7, volume: 9, look: 'bw', zoom: 9, panX: 4, extra: 'x', transition: { kind: 'zoom', seconds: 5 } },
      { id: 'p', src: 'E1', kind: 'video', hold: 99, speed: 2 },
      { id: 'v', src: 'E2', from: 1, to: 6, captions: true, rotate: 45 },
      { id: 'f', src: 'reel', kind: 'freeze', from: 50, hold: 2, transition: { kind: 'fade' } },
    ],
    texts: [{ id: 't', text: '  Hi  ', start: -1, end: 99, color: 'red', style: 'neon' }, { id: 't2', text: '   ', start: 0, end: 2 }],
    overlays: [{ id: 'o', src: 'E2', from: 0, start: 2, end: 30, mode: 'full', volume: 1 }],
    music: [{ id: 'm', src: 'E3', start: 0, end: 10, volume: 0.4 }, { id: 'm2', src: 'bed', start: 1, end: 3 }],
  }, { reelSeconds: 40, media });
  assert.ok(ok.ok);
  if (!ok.ok) return;
  const [a, p, v, f] = ok.timeline.clips;
  assert.deepEqual([a.from, a.to, a.speed, a.volume, a.zoom, a.panX, a.look, a.transition], [0, 5, 1, 2, 3, 1, 'bw', { kind: 'zoom', seconds: 1.5 }]);
  assert.equal((a as Record<string, unknown>).extra, undefined);
  assert.deepEqual([p.kind, p.hold, p.speed], ['photo', 30, 1]);
  assert.deepEqual([v.captions, v.rotate], [true, undefined]);
  assert.deepEqual([f.kind, f.from, f.hold, f.volume, f.transition], ['freeze', 39.967, 2, 0, undefined]); // the last clip has no transition
  assert.equal(ok.seconds, 5 + 30 + 5 + 2 - 1.5);
  assert.equal(ok.timeline.texts.length, 1);
  assert.deepEqual([ok.timeline.texts[0].text, ok.timeline.texts[0].start, ok.timeline.texts[0].end, ok.timeline.texts[0].color, ok.timeline.texts[0].style], ['Hi', 0, ok.seconds, '#FFFFFF', 'outline']);
  assert.equal(ok.timeline.overlays[0].end, 10); // a clip overlay ends with its clip (8 s from second 0... from 2 s)
  assert.deepEqual(ok.timeline.music.map((m) => [m.src, m.duck, m.fade]), [['E3', true, true], ['bed', true, true]]);

  assert.deepEqual(checkTimeline({ clips: [] }, { reelSeconds: 40, media }), { ok: false, error: 'The reel needs at least one clip.' });
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'E9' }] }, { reelSeconds: 40, media }) as { error: string }).error, /missing/);
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'E3' }] }, { reelSeconds: 40, media }) as { error: string }).error, /music/);
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'reel', from: 3, to: 3.05 }] }, { reelSeconds: 40, media }) as { error: string }).error, /too short/);
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'reel' }, { id: 'a', src: 'reel' }] }, { reelSeconds: 40, media }) as { error: string }).error, /no id/);
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'reel', from: 0, to: 40, speed: 0.5 }, { id: 'b', src: 'reel', from: 0, to: 40, speed: 0.5 }, { id: 'c', src: 'reel', from: 0, to: 40, speed: 0.5 }] }, { reelSeconds: 40, media }) as { error: string }).error, /longer than 3 minutes/);
  // a silent clip cannot be music and gets no captions
  assert.match((checkTimeline({ clips: [{ id: 'a', src: 'reel' }], music: [{ id: 'm', src: 'E4', start: 0, end: 3 }] }, { reelSeconds: 40, media }) as { error: string }).error, /music track is missing/);
});

test('scale: a speed change after the edit moves the reel parts and what sits on the edited reel', () => {
  const scaled = scaleTimeline({ clips: [reel('a', 10, 20), { id: 'p', src: 'E1', kind: 'photo', from: 0, to: 0, hold: 3, speed: 1, volume: 1 }], texts: [{ id: 't', text: 'x', start: 1, end: 5, x: 0.5, y: 0.5, size: 1, color: '#FFFFFF', style: 'box', font: 'sans', anim: 'none' }], overlays: [], music: [] }, 0.8);
  assert.deepEqual([scaled.clips[0].from, scaled.clips[0].to, scaled.clips[1].hold, scaled.texts[0].start, scaled.texts[0].end], [8, 16, 3, 0.8, 4]);
});

test('render arguments: speed through atempo, looks, segments of an exact length, a join with all layers', () => {
  assert.equal(atempoChain(1), ''); assert.equal(atempoChain(3), 'atempo=2,atempo=1.5'); assert.equal(atempoChain(0.25), 'atempo=0.5,atempo=0.5');
  assert.equal(lookFilter({ look: 'none' }), '');
  assert.match(lookFilter({ look: 'bw', adjust: { bright: 0.2, contrast: 0, sat: 0, warmth: 0 } }), /^hue=s=0,eq=contrast=1.1,eq=brightness=0.03:contrast=1:saturation=1$/);
  const seg = segmentArgs(reel('a', 2, 6, { speed: 2, flip: true, zoom: 2, panX: 1 }), { file: 'in.mp4', hasAudio: true }, 1080, 1920, 'out.mp4');
  assert.deepEqual(seg.slice(seg.indexOf('-ss'), seg.indexOf('-ss') + 6), ['-ss', '2.000', '-t', '4.050', '-i', 'in.mp4']);
  assert.equal(seg[seg.indexOf('-frames:v') + 1], '60');
  const graph = seg[seg.indexOf('-filter_complex') + 1];
  assert.match(graph, /setpts=\(PTS-STARTPTS\)\/2/); assert.match(graph, /hflip/); assert.match(graph, /crop=w=iw\/2:h=ih\/2:x=\(iw-iw\/2\)\*0:/); assert.match(graph, /atempo=2/);
  const silent = segmentArgs({ id: 'f', src: 'reel', kind: 'freeze', from: 3, to: 3, hold: 1, speed: 1, volume: 0 }, { file: 'in.mp4', hasAudio: true }, 1080, 1920, 'out.mp4');
  assert.ok(silent.includes('anullsrc=r=48000:cl=stereo'));
  const ass = textsAss([{ id: 't', text: 'Hello {x}\nലോകം', start: 1, end: 3.5, x: 0.5, y: 0.25, size: 1, color: '#FFD400', style: 'box', font: 'serif', anim: 'pop' }], 1080, 1920);
  assert.match(ass, /Dialogue: 0,0:00:01.00,0:00:03.50,box,,0,0,0,,\{\\an5\\pos\(540,480\)\\fnNoto Serif\\fs78\\c&H0000D4FF/);
  assert.match(ass, /Hello \(x\)\\Nലോകം$/m);
  const join = joinArgs({ segments: [{ file: 's0', length: 4 }, { file: 's1', length: 3 }, { file: 's2', length: 2 }], transitions: [{ kind: 'fade', seconds: 0.5 }, null], tail: { file: 't', length: 2 },
    overlays: [{ id: 'o', src: 'E1', kind: 'photo', from: 0, start: 1, end: 3, mode: 'pip', x: 0.7, y: 0.3, scale: 0.4, volume: 0, file: 'p.jpg', hasAudio: false }],
    music: [{ id: 'm', src: 'bed', from: 0, start: 0, end: 8, volume: 0.5, fade: true, duck: true, file: 'bed.mp3' }], assFile: 'a.ass', W: 1080, H: 1920, output: 'o.mp4', escape: (f) => f });
  assert.equal(join.talkSeconds, 8.5); assert.equal(join.total, 10.5);
  const filters = join.args[join.args.indexOf('-filter_complex') + 1];
  assert.match(filters, /xfade=transition=fade:duration=0.500:offset=3.500/);
  assert.match(filters, /concat=n=2:v=1:a=1\[jv2c\]\[ja2\]/);
  assert.match(filters, /sidechaincompress/); assert.match(filters, /ass=filename=a.ass/); assert.match(filters, /\[tv\]\[ta\]concat/);
});

test('runs: untouched neighbours become one piece; a change, a jump or a transition starts a new one', () => {
  const runs = mergeRuns([reel('a', 0, 2), reel('b', 2, 5), reel('c', 5, 6, { speed: 2 }), reel('d', 6, 8, { speed: 2, transition: { kind: 'fade', seconds: 0.3 } }), reel('e', 8, 9, { speed: 2 }), reel('f', 12, 14, { speed: 2 })]);
  assert.deepEqual(runs.map((r) => [r.from, r.to, r.speed, r.transition?.kind]), [[0, 5, 1, undefined], [5, 8, 2, 'fade'], [8, 9, 2, undefined], [12, 14, 2, undefined]]);
  assert.equal(layoutClips(runs).total, layoutClips([reel('a', 0, 2), reel('b', 2, 5), reel('c', 5, 6, { speed: 2 }), reel('d', 6, 8, { speed: 2, transition: { kind: 'fade', seconds: 0.3 } }), reel('e', 8, 9, { speed: 2 }), reel('f', 12, 14, { speed: 2 })]).total);
  assert.equal(withoutEmoji('Kids 🦷 & paste 👍🏽!'), 'Kids & paste !');
});
