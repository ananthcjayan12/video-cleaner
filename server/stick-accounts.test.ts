import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { memberRoute, updateWorkspace, type WorkspaceFile } from './workspaces.js';
import { accountFacePack, buildScriptPrompt, loadStudioSettings, saveStudioSettings } from './stick-narration.js';
import { nichePack } from './niche-packs.js';
import { IDEAS, nicheValue } from './ideas.js';

test('members may reach the stick studio and their own reel\'s stick routes (the server then checks the account switch)', () => {
  assert.equal(memberRoute('GET', '/api/stick/studio').allowed, true);
  assert.equal(memberRoute('POST', '/api/stick/narrate/abc/audio').allowed, true);
  assert.deepEqual(memberRoute('PUT', '/api/projects/p1/stick'), { allowed: true, projectId: 'p1' });
  assert.equal(memberRoute('POST', '/api/projects/p1/stick/render').allowed, true);
  assert.equal(memberRoute('POST', '/api/admin/brands/x/run/outro').allowed, false);
});

test('the owner switches stick reels on and off per account', () => {
  const data: WorkspaceFile = { workspaces: [{ id: 'a', name: 'A', profile: 'api', createdAt: '' }], members: [] };
  assert.equal(updateWorkspace(data, 'a', { stickReels: true }).stickReels, true);
  assert.equal(updateWorkspace(data, 'a', { stickReels: false }).stickReels, undefined);
});

test('another account\'s stick studio has its own speaker, theme and face pack, never the owner\'s face', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'stick-acc-'));
  const before = process.env.VIDEO_CLEANER_BRANDS_DIR; process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    const account = { id: 'coach-arun', niche: 'business' };
    const settings = await loadStudioSettings(account);
    assert.equal(settings.faces, accountFacePack('coach-arun')); assert.equal(settings.themeId, 'editorial');
    assert.match(settings.voiceStyle, /business coach/);
    assert.match(buildScriptPrompt({ concept: 'leads', settings }), /business coach talks/);
    const saved = await saveStudioSettings({ faces: 'stick-demo', scriptSeconds: 60 }, account);
    assert.equal(saved.faces, accountFacePack('coach-arun')); assert.equal(saved.scriptSeconds, 60);
    assert.ok(await fs.stat(path.join(dir, 'coach-arun', 'stick-studio.json')));
  } finally { process.env.VIDEO_CLEANER_BRANDS_DIR = before; await fs.rm(dir, { recursive: true, force: true }); }
});

test('Business coach is a field with its own look, ideas and risky-promise check', () => {
  assert.equal(nicheValue('business'), 'business');
  const pack = nichePack('business'); assert.equal(pack.label, 'Business coach');
  assert.ok(IDEAS.business.length >= 6);
  assert.match('Guaranteed leads in a week', pack.risky!); assert.doesNotMatch('Call every lead back fast', pack.risky!);
});
