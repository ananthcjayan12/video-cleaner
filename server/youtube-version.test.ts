import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findCommentAsk, planYouTubeVersion, reelScenes, versionGraph, youtubeAutoDue, youtubeCaptionText, YouTubeVersionProblem, type TimedWord } from './youtube-version.js';
import { createWorkspace, updateWorkspace, type WorkspaceFile } from './workspaces.js';

const asked = (text: string) => { const words = text.split(' '); const ask = findCommentAsk(words); return ask && words.slice(ask.from, ask.to + 1).join(' '); };
const KIT: Array<[string, 0 | 1]> = [['Link', 1], ['എന്റെ', 0], ['Channel', 1], ['page-ൽ', 1], ['ഉണ്ട്', 0]];
/** Words 0.4 s long, one every 0.5 s. */
const timed = (text: string): TimedWord[] => text.split(' ').map((word, i) => ({ text: word, start: i / 2, end: i / 2 + 0.4 }));

test('the comment ask is found in every wording Jithu uses, and only there', () => {
  assert.equal(asked('ഇതിന്റെ list വേണമെങ്കിൽ PDF എന്ന് comment ചെയ്തോളൂ. ഇനി നാലാമത്തെ'), 'PDF എന്ന് comment ചെയ്തോളൂ.');
  assert.equal(asked('script വേണമെങ്കിൽ comment-ൽ PDF എന്ന് ഇട്ടോ. notepad-ൽ'), 'comment-ൽ PDF എന്ന് ഇട്ടോ.');
  assert.equal(asked('കൈയ്യിൽ വേണേൽ താഴെ comment-ആയി PDF എന്ന് type ചെയ്താൽ മതി. അവസാനം'), 'താഴെ comment-ആയി PDF എന്ന് type ചെയ്താൽ മതി.');
  assert.equal(asked('sheet വേണേൽ ഒറ്റ വാക്ക് കമൻറ് ചെയ്താൽ മതി PDF. പിന്നെ'), 'ഒറ്റ വാക്ക് കമൻറ് ചെയ്താൽ മതി PDF.');
  assert.equal(asked('hooks-ഉം ഉള്ള PDF വേണേൽ comment PDF. അഞ്ച്, exam'), 'comment PDF.');
  assert.equal(asked('ready script വേണോ comment PDF Reel ത്രീ'), 'comment PDF');
  assert.equal(asked('ഓരോ comment-ഉം നിങ്ങളുടെ അടുത്ത reel ആകും.'), null);
  assert.equal(asked('ഈ PDF print എടുത്തു വെക്കൂ. സംശയം comment-ൽ ചോദിക്കൂ.'), null);
});

test('the post text says where the PDF is instead of asking for a comment', () => {
  const kit = { description: 'Free PDF: link on my channel page', link: 'example.test/guides' };
  assert.equal(youtubeCaptionText('ആദ്യ വരി\nCall script വേണോ? PDF എന്ന് comment ചെയ്യൂ 👇', kit), 'ആദ്യ വരി\nCall script വേണോ? Free PDF: link on my channel page 👇\nexample.test/guides');
  assert.equal(youtubeCaptionText('4. Comment-ലെ ചോദ്യത്തിന് video reply', kit), '4. Comment-ലെ ചോദ്യത്തിന് video reply');
});

test('on the PDF scene: sticker and caption change in place, the picture holds while the old sticker fades, nothing gets longer', () => {
  const words = timed('ഈ call-ന്റെ script വേണമെങ്കിൽ PDF എന്ന് comment ചെയ്തോളൂ. പിന്നെ ഫോൺ വെക്കുന്നതിന് മുമ്പ്'); const ask = findCommentAsk(words.map((w) => w.text))!;
  const plan = planYouTubeVersion(words, ask, 7, 1.17, KIT, { pdf: { start: 0.5, end: 4 }, pictures: [], noCaptions: [] }, { start: 1.4, end: 3.8 });
  assert.equal(plan.extra, 0); assert.ok(Math.abs(plan.insert - 2.02) < 1e-9);
  assert.ok(plan.mute.start >= words[3].end && plan.mute.end <= words[8].start, 'the words around the ask keep their sound');
  assert.ok(plan.hold!.start < 3.8 && plan.hold!.end >= 4 && plan.hold!.end < 4.05);
  assert.deepEqual(plan.overlays.at(-1), { kind: 'sticker', from: 1.4 - 0.37, to: plan.hold!.start });
  assert.equal(plan.phrases.flatMap((p) => p.words.map((w) => w[0])).filter((w) => w === 'Link').length, 1);
  assert.ok(!plan.phrases.some((p) => p.words.some((w) => /comment|PDF/i.test(w[0]))));
  assert.ok(!plan.overlays.some((o) => o.kind === 'card'));
});

test('a comment screen that comes back right after the PDF is held over; another picture is not', () => {
  const words = timed('ഈ call-ന്റെ script വേണമെങ്കിൽ PDF എന്ന് comment ചെയ്തോളൂ. പിന്നെ ഫോൺ വെക്കുന്നതിന് മുമ്പ്'); const ask = findCommentAsk(words.map((w) => w.text))!;
  const end = (comment: boolean) => planYouTubeVersion(words, ask, 7, 1.17, KIT, { pdf: { start: 0.5, end: 3.6 }, pictures: [{ start: 2, end: 4, comment }], noCaptions: [] }, { start: 1.4, end: 3.4 }).hold!.end;
  assert.ok(end(true) > 4.1 && end(true) < 4.2); assert.ok(end(false) < 3.7);
});

test('no PDF on screen: the card covers the line; a line that does not fit there is a problem, not a bad video', () => {
  const words = timed('ഒരു sheet ഉണ്ട്, PDF എന്ന് comment ചെയ്താ മതി. ഇനി appointment book'); const ask = findCommentAsk(words.map((w) => w.text))!;
  const plan = planYouTubeVersion(words, ask, 6, 1.17, KIT, { pictures: [], noCaptions: [] }, null);
  assert.deepEqual(plan.overlays.map((o) => o.kind), ['card']); assert.equal(plan.hold, undefined);
  const tight = words.map((w, i) => (i <= ask.to ? w : { ...w, start: w.start - 1.6, end: w.end - 1.6 }));
  assert.throws(() => planYouTubeVersion(tight.map((w, i) => (i > ask.from && i <= ask.to ? { ...w, start: 1.6, end: 1.7 } : w)), ask, 6, 1.17, KIT, { pictures: [], noCaptions: [] }, null), YouTubeVersionProblem);
});

test('the filter graph keeps the length: what is held is as long as what is left out', () => {
  const words = timed('ഈ call-ന്റെ script വേണമെങ്കിൽ PDF എന്ന് comment ചെയ്തോളൂ. പിന്നെ ഫോൺ വെക്കുന്നതിന് മുമ്പ്'); const ask = findCommentAsk(words.map((w) => w.text))!;
  const plan = planYouTubeVersion(words, ask, 7, 1.17, KIT, { pdf: { start: 0.5, end: 4 }, pictures: [], noCaptions: [] }, { start: 1.4, end: 3.8 });
  const { graph, inputs } = versionGraph(plan, 7, { patch: 'patch.png', sticker: 'sticker.png', card: 'card.mp4', pill: (i, solid) => `pill-${i}${solid ? 's' : ''}.png` });
  assert.equal(inputs.filter((x) => x === '-i').length, plan.overlays.length);
  assert.ok(graph.includes(`stop_duration=${(plan.hold!.end - plan.hold!.start).toFixed(4)}`));
  assert.ok(graph.endsWith('[sound]'));
});

test("the reel's own files say where its PDF, pictures and hidden captions are", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'yt-version-'));
  await fs.writeFile(path.join(dir, 'broll-placed.json'), JSON.stringify({ scenes: [{ id: 'pdf', start: 30, end: 36 }, { id: 'b1', start: 2, end: 4 }] }));
  await fs.writeFile(path.join(dir, 'motion.json'), JSON.stringify({ noCaptions: [[36, 40]] }));
  await fs.writeFile(path.join(dir, 'hybrid-plan.json'), JSON.stringify({ segments: [{ kind: 'stick', start: 0, end: 2 }, { kind: 'broll', start: 34, end: 37, prompt: 'Instagram app Comments screen' }] }));
  const scenes = await reelScenes(dir); await fs.rm(dir, { recursive: true });
  assert.deepEqual(scenes.pdf, { start: 30, end: 36 }); assert.deepEqual(scenes.noCaptions, [{ start: 36, end: 40 }]);
  assert.deepEqual(scenes.pictures, [{ start: 34, end: 37, comment: true }, { start: 2, end: 4 }]);
});

test('by itself to YouTube: only reels that went out on Instagram after the switch, once', () => {
  const since = '2027-01-10T00:00:00Z'; const out = { postedAt: '2027-01-11T03:30:00Z', instagramPost: { status: 'published' } };
  assert.equal(youtubeAutoDue(out, since), true);
  assert.equal(youtubeAutoDue({ ...out, postedAt: '2027-01-09T03:30:00Z' }, since), false);
  assert.equal(youtubeAutoDue({ ...out, instagramPost: { status: 'scheduled' } }, since), false);
  for (const youtubePost of [{ status: 'published' }, { status: 'cancelled' }, { status: 'failed', auto: true, held: true }, { status: 'failed', auto: true, postId: 'p', error: 'Sending was interrupted. Try again.' }, { status: 'failed', auto: true, error: 'x' }]) assert.equal(youtubeAutoDue({ ...out, youtubePost }, since), false);
  assert.equal(youtubeAutoDue({ ...out, youtubePost: { status: 'failed', auto: true, error: 'Sending was interrupted. Try again.' } }, since), true);
  const data: WorkspaceFile = { workspaces: [], members: [] }; const clinic = createWorkspace(data, { name: 'Clinic' });
  updateWorkspace(data, clinic.id, { youtubeAuto: true }); assert.ok(Date.parse(clinic.youtubeAuto!) <= Date.now());
  updateWorkspace(data, clinic.id, { youtubeAuto: false }); assert.equal(clinic.youtubeAuto, undefined);
});
