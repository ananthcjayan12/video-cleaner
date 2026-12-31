import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('account hashtags: added once, after the reel\'s own, case-insensitive', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tags-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  const { accountHashtags, withAlwaysHashtags } = await import('./account-hashtags.js');
  assert.deepEqual(withAlwaysHashtags(['#Ayurveda', 'panchakarma'], ['#goa', 'ayurveda', 'India']), ['#Ayurveda', '#panchakarma', '#goa', '#India']);
  assert.deepEqual(await accountHashtags('no-such-account', ['#a']), ['#a']);
});
