import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('account hashtags: the account\'s first, the reel\'s own after, case-insensitive, up to max', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tags-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  const { accountHashtags, withAlwaysHashtags, postRules } = await import('./account-hashtags.js');
  assert.deepEqual(withAlwaysHashtags(['#Ayurveda', 'panchakarma'], ['#goa', 'ayurveda', 'India']), ['#goa', '#ayurveda', '#India', '#panchakarma']);
  assert.deepEqual(withAlwaysHashtags(['#a', '#b', '#c'], ['#x', '#y', '#z', '#w'], 5), ['#x', '#y', '#z', '#w', '#a']);
  assert.deepEqual(await accountHashtags('no-such-account', ['#a']), ['#a']);
  await fs.mkdir(path.join(dir, 'acc'), { recursive: true });
  await fs.writeFile(path.join(dir, 'acc', 'hashtags.json'), JSON.stringify({ always: ['#goa'], max: 2, keywords: ['spa in goa', 'spa in goa', ' massage  in goa '] }));
  assert.deepEqual(await postRules('acc'), { always: ['#goa'], max: 2, keywords: ['spa in goa', 'massage in goa'] });
  assert.deepEqual(await accountHashtags('acc', ['#x', '#y']), ['#goa', '#x']);
});

test('fitCaption keeps caption + hashtags within 2,200 characters, cutting at a sentence end', async () => {
  const { fitCaption, keywordNote } = await import('./account-hashtags.js');
  const long = Array.from({ length: 200 }, (_, i) => `Sentence ${i} is here.`).join(' ');
  const tags = '#a #b #c #d #e';
  const fitted = fitCaption(long, tags);
  assert.ok(fitted.length + tags.length + 2 <= 2200); assert.ok(fitted.endsWith('.'));
  assert.equal(fitCaption('short', tags), 'short');
  assert.equal(keywordNote({ always: [], max: 5, keywords: [] }, {}, 'x'), '');
  const note = keywordNote({ always: [], max: 5, keywords: ['spa in goa', 'best spa in goa'] }, { clinicName: 'C', phone: '1' }, 'seed');
  assert.match(note, /spa in goa/); assert.match(note, /at most 5/);
});
