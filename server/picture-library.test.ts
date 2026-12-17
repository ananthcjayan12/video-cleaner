import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { anchorLibrary, archivePlanPictures, findLine, libraryForDirector, pictureLibrary, reuseLibraryPictures } from './picture-library.js';
import type { HybridSegment } from './hybrid-reel.js';

// 20 words, 0.5 s each: w01 at 0 s ... w20 at 9.5 s.
const TEXT = ['sugar', 'damages', 'the', 'tiny', 'vessels', 'inside', 'your', 'retina', 'slowly', 'and', 'quietly', 'so', 'please', 'check', 'your', 'eyes', 'every', 'single', 'year', 'friends'];
const words = TEXT.map((text, i) => ({ id: `w${String(i + 1).padStart(2, '0')}`, text, start: i * 0.5, end: i * 0.5 + 0.4 }));
const line = (from: number, to: number) => TEXT.slice(from - 1, to).join(' ');
const library = async (dir: string, transcript = words) => anchorLibrary(await pictureLibrary(dir), transcript);
const picture = async (file: string) => { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, Buffer.alloc(20_000, 1)); };

async function reelWithBroll() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'piclib-'));
  await picture(path.join(dir, 'broll', 'scene-001.png'));
  await picture(path.join(dir, 'broll', 'scene-002.png'));
  await fs.writeFile(path.join(dir, 'broll-plan.json'), JSON.stringify({ scenes: [
    { id: 'scene-001', title: 'Eye', imagePrompt: 'an eye', startWordId: 'w03', endWordId: 'w08', narration: line(3, 8), imageFile: path.join(dir, 'broll', 'scene-001.png') },
    { id: 'scene-002', title: 'Drops', imagePrompt: 'eye drops', startWordId: 'w12', endWordId: 'w16', narration: line(12, 16) },
    { id: 'scene-003', title: 'Never made', startWordId: 'w17', endWordId: 'w20' },
  ] }));
  await fs.mkdir(path.join(dir, 'auto'), { recursive: true });
  return dir;
}

test('the library holds the B-roll pictures that exist, with their words', async () => {
  const dir = await reelWithBroll();
  const pictures = await library(dir);
  assert.deepEqual(pictures.map((p) => [p.from, p.to, path.basename(p.file)]), [['w03', 'w08', 'scene-001.png'], ['w12', 'w16', 'scene-002.png']]);
  const text = libraryForDirector(pictures, words);
  assert.match(text, /READY PICTURES/); assert.match(text, /w03-w08: Eye: an eye/); assert.match(text, /w12-w16: Drops: eye drops/);
  assert.equal(libraryForDirector([], words), '');
});

test('a picture beat on the same words gets the ready picture; others are still made; each picture is used once', async () => {
  const dir = await reelWithBroll();
  const pictures = await library(dir);
  const segments: HybridSegment[] = [
    { id: 'b1', kind: 'broll', mode: 'full', prompt: 'x', start: 1.0, end: 3.0 }, // w03-w06: inside scene-001
    { id: 'b2', kind: 'broll', mode: 'card', prompt: 'x', start: 3.0, end: 4.0 }, // w07-w08: scene-001 again, already used
    { id: 't1', kind: 'talking', start: 4.0, end: 5.5 },
    { id: 's1', kind: 'talking', mode: 'split', prompt: 'x', start: 5.5, end: 8.0 }, // w12-w16: scene-002 on the split
    { id: 'b3', kind: 'broll', mode: 'full', prompt: 'x', start: 8.0, end: 10 }, // w17-w20: no picture yet
  ];
  assert.equal(reuseLibraryPictures(segments, words, pictures), 2);
  assert.equal(path.basename(segments[0].file!), 'scene-001.png');
  assert.equal(segments[1].file, undefined, 'a picture is not shown twice');
  assert.equal(path.basename(segments[3].picture!), 'scene-002.png');
  assert.equal(segments[4].file, undefined, 'no ready picture: made new');
  assert.deepEqual(segments[0].wordIds, ['w03', 'w06']); assert.deepEqual(segments[4].wordIds, ['w17', 'w20']);
  assert.equal(segments[2].wordIds, undefined, 'full-screen face beats carry no picture');
});

test('a beat that only touches a picture\'s words does not get it', async () => {
  const dir = await reelWithBroll();
  const segments: HybridSegment[] = [{ id: 'b1', kind: 'broll', mode: 'full', prompt: 'x', start: 3.5, end: 5.5 }]; // w08-w11: 1 of 4 words in scene-001
  assert.equal(reuseLibraryPictures(segments, words, await library(dir)), 0);
  assert.equal(segments[0].file, undefined);
});

test('a new plan files the old plan\'s pictures in the library and empties the folder, so an old picture never sticks to a new beat', async () => {
  const dir = await reelWithBroll(); const auto = path.join(dir, 'auto');
  await picture(path.join(auto, 'hybrid-broll', 'b3.png'));
  const reusedBroll = path.join(dir, 'broll', 'scene-001.png');
  await fs.writeFile(path.join(auto, 'hybrid-plan.json'), JSON.stringify({ beats: [], segments: [
    { id: 'b1', kind: 'broll', start: 1, end: 3, file: reusedBroll, wordIds: ['w03', 'w06'] }, // already a library picture: not copied
    { id: 'b3', kind: 'broll', start: 8, end: 10, prompt: 'a new picture', look: 'photo', file: path.join(auto, 'hybrid-broll', 'b3.png'), wordIds: ['w17', 'w20'], said: { text: line(17, 20), before: line(11, 16), after: '' } },
  ] }));
  assert.equal(await archivePlanPictures(dir, auto, words), 1);
  assert.equal(await fs.stat(path.join(auto, 'hybrid-broll')).catch(() => null), null, 'old picture folder emptied');
  const pictures = await library(dir);
  const archived = pictures.find((p) => p.source === 'plan')!;
  assert.deepEqual([archived.from, archived.to, archived.shows, archived.look], ['w17', 'w20', 'a new picture', 'photo']);
  assert.ok(archived.file.startsWith(path.join(dir, 'picture-library')));
  // The next plan puts a picture beat on those words: it gets the archived picture.
  const segments: HybridSegment[] = [{ id: 'b9', kind: 'broll', mode: 'full', prompt: 'x', start: 8, end: 10 }];
  assert.equal(reuseLibraryPictures(segments, words, pictures), 1);
  assert.equal(segments[0].file, archived.file);
  // Archiving again (no new pictures) adds nothing and keeps the library.
  assert.equal(await archivePlanPictures(dir, auto, words), 0);
  assert.equal((await pictureLibrary(dir)).length, 3);
});

test('a picture whose first and last words were cut in the review still matches the words that are left', async () => {
  const dir = await reelWithBroll();
  const talk = words.filter((word) => !['w03', 'w08'].includes(word.id)); // the talk lost scene-001's edge words
  const pictures = await library(dir);
  assert.match(libraryForDirector(pictures, talk, words), /w03-w08/);
  const segments: HybridSegment[] = [{ id: 'b1', kind: 'broll', mode: 'full', prompt: 'x', start: 1.5, end: 3.5 }]; // w04-w07
  assert.equal(reuseLibraryPictures(segments, talk, pictures, words), 1);
  assert.equal(path.basename(segments[0].file!), 'scene-001.png');
});

test('talk transcribed again (words renumbered): each picture follows its words, not its old word numbers (IMG_1598)', async () => {
  const dir = await reelWithBroll(); const auto = path.join(dir, 'auto');
  await picture(path.join(auto, 'hybrid-broll', 'b3.png'));
  await fs.writeFile(path.join(auto, 'hybrid-plan.json'), JSON.stringify({ beats: [], segments: [
    { id: 'b3', kind: 'broll', start: 8, end: 10, prompt: 'yearly eye check', look: 'photo', file: path.join(auto, 'hybrid-broll', 'b3.png'), wordIds: ['w17', 'w20'], said: { text: line(17, 20), before: line(11, 16), after: '' } },
  ] }));
  await archivePlanPictures(dir, auto, words);
  // "Listen again": 4 more words at the start, every word renumbered, a few spelt a little differently.
  const again = ['okay', 'listen', 'everyone', 'now', ...TEXT].map((text, i) => ({ id: `w${String(i + 1).padStart(2, '0')}`, text: text === 'retina' ? 'retinaa' : text, start: i * 0.5, end: i * 0.5 + 0.4 }));
  const pictures = await library(dir, again);
  const placed = Object.fromEntries(pictures.map((p) => [p.shows, [p.from, p.to]]));
  assert.deepEqual(placed['Eye: an eye'], ['w07', 'w12'], 'the B-roll moved 4 words with its line');
  assert.deepEqual(placed['yearly eye check'], ['w21', 'w24']);
  // A beat on the OLD numbers (w17-w20 now says "please check your eyes") gets the picture of THAT line, never the
  // "every single year friends" picture those numbers used to hold.
  const old: HybridSegment[] = [{ id: 'x', kind: 'broll', mode: 'full', prompt: 'x', start: 8, end: 10 }];
  assert.equal(reuseLibraryPictures(old, again, pictures), 1);
  assert.equal(path.basename(old[0].file!), 'scene-002.png');
  const right: HybridSegment[] = [{ id: 'y', kind: 'broll', mode: 'full', prompt: 'x', start: 10, end: 12 }];
  assert.equal(reuseLibraryPictures(right, again, pictures), 1);
  assert.equal(path.basename(right[0].file!), path.basename(pictures.find((p) => p.shows === 'yearly eye check')!.file));
});

test('a picture whose line was cut, or that was saved without its line, is not reused', async () => {
  const dir = await reelWithBroll();
  const cut = words.filter((word) => Number(word.id.slice(1)) < 12 || Number(word.id.slice(1)) > 16).map((word, i) => ({ ...word, id: `w${String(i + 1).padStart(2, '0')}` }));
  assert.deepEqual((await library(dir, cut)).map((p) => p.shows), ['Eye: an eye'], 'scene-002\'s line is no longer said');
  await fs.writeFile(path.join(dir, 'picture-library.json'), JSON.stringify([{ id: 'old', file: path.join(dir, 'broll', 'scene-001.png'), from: 'w17', to: 'w20', shows: 'old picture', source: 'plan' }]));
  assert.ok(!(await library(dir)).some((p) => p.shows === 'old picture'), 'no line saved: never reused');
});

test('a line said twice the same way is not guessed; Malayalam spellings of the same letters match', () => {
  const twice = ['oil', 'bath', 'every', 'morning', 'is', 'good', 'oil', 'bath', 'every', 'morning', 'is', 'good'].map((text, i) => ({ id: `w${i + 1}`, text, start: i, end: i + 0.5 }));
  assert.equal(findLine({ text: 'oil bath every morning', before: '', after: '' }, twice), null);
  const ml = ['നമ്മുടെ', 'കണ്ണിൽ', 'രക്തക്കുഴല്', 'പൊട്ടിയ', 'അവസ്ഥയിലാണെങ്കിൽ'].map((text, i) => ({ id: `w${i + 1}`, text, start: i, end: i + 0.5 }));
  assert.deepEqual(findLine({ text: 'കണ്ണിൽ രക്തക്കുഴൽ പൊട്ടിയ', before: '', after: '' }, ml), [1, 3]);
});
