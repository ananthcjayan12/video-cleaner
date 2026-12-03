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
