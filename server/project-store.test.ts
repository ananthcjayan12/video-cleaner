import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadProjectDirectory } from './project-store.js';

test('a restart keeps the media cleanup state (cleaned, R2 copies, notice, Keep)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'reel-load-'));
  const saved = { id: 'r1', name: 'Reel', sourcePath: '/x/a.mov', sourceName: 'a.mov', media: { duration: 10 }, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
    postedAt: '2026-12-02T00:00:00Z', mediaCleanedAt: '2026-12-03T00:00:00Z', mediaCleanVersion: 2, r2Videos: { 'a.mp4': 'reels/w/r1/a.mp4' }, cleanupNoticeAt: '2026-12-02T00:00:00Z', keepMedia: true, r2Work: { '/w/a.mp4': 'work/w/r1/a.mp4' } };
  await fs.writeFile(path.join(dir, 'project.json'), JSON.stringify(saved));
  const project = await loadProjectDirectory(dir);
  assert.ok(project);
  assert.equal(project.mediaCleanedAt, saved.mediaCleanedAt);
  assert.equal(project.mediaCleanVersion, 2);
  assert.deepEqual(project.r2Videos, saved.r2Videos);
  assert.equal(project.cleanupNoticeAt, saved.cleanupNoticeAt);
  assert.equal(project.keepMedia, true);
  assert.deepEqual(project.r2Work, saved.r2Work);
});
