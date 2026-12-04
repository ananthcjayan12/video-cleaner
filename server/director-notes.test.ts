import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { directorNotesPrompt, loadDirectorNotes, saveDirectorNotes } from './director-notes.js';

test('director notes: nothing written = no block, no file', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dn-'));
  await saveDirectorNotes(dir, { notes: '  ', pictures: [] });
  assert.equal(await loadDirectorNotes(dir), null);
  assert.equal(directorNotesPrompt(null), '');
  await fs.rm(dir, { recursive: true, force: true });
});

test('director notes: saved, read back, and the pictures listed with their where-line', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dn-'));
  const file = path.join(dir, 'P1.jpg'); await fs.writeFile(file, 'x');
  await saveDirectorNotes(dir, { notes: 'Open on a missed call.', pictures: [{ id: 'P1', file, name: 'shot.png', note: 'when I say reviews' }, { id: 'P2', file: path.join(dir, 'gone.jpg'), name: 'gone.png', note: '' }] });
  const back = await loadDirectorNotes(dir);
  assert.equal(back?.pictures.length, 1, 'a missing picture file is dropped');
  const block = directorNotesPrompt(back, 'PICTURES:');
  assert.match(block, /Open on a missed call\./);
  assert.match(block, /P1: "shot\.png"\. WHERE: when I say reviews/);
  assert.doesNotMatch(directorNotesPrompt(back), /P1/, 'planners without picture support only get the notes');
  await fs.rm(dir, { recursive: true, force: true });
});

test('director: a video is kept as a video (with its length); start items are marked and keep their numbers', async () => {
  const { execFile } = await import('node:child_process'); const { promisify } = await import('node:util');
  const { storeDirectorPictures, directorVideos, directorImages } = await import('./director-notes.js');
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'director-video-')); const clip = path.join(work, 'rct.mp4');
  await promisify(execFile)('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=160x90:rate=10:duration=3', '-c:v', 'libx264', clip]);
  const stored = await storeDirectorPictures({ workDir: work, ffmpegBin: 'ffmpeg', pictures: [{ source: clip, name: 'rct.mp4', note: 'my root canal', kind: 'video' }], startAt: 2, fromStart: true });
  assert.equal(stored[0].id, 'P3'); assert.equal(stored[0].kind, 'video'); assert.equal(stored[0].fromStart, true); assert.ok(Math.abs((stored[0].seconds ?? 0) - 3) < 0.2);
  assert.match(stored[0].file, /P3\.mp4$/);
  const notes = { notes: 'x', pictures: stored };
  assert.equal(directorVideos(notes).length, 1); assert.equal(directorImages(notes).length, 0);
  assert.match(directorNotesPrompt(notes, 'PICTURES LINE'), /own VIDEOS \(P3\) are placed by another step/);
  assert.doesNotMatch(directorNotesPrompt(notes, 'PICTURES LINE'), /PICTURES LINE/, 'no picture list when there are only videos');
  await fs.rm(work, { recursive: true, force: true });
});
