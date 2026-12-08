import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('a login password an admin sets can be shown again in the console, and only with the key', async () => {
  process.env.VIDEO_CLEANER_PASSWORD_KEY_FILE = path.join(await mkdtemp(path.join(os.tmpdir(), 'pw-')), 'login-passwords.key');
  const { openPassword, sealPassword } = await import('./member-passwords.js');
  const sealed = await sealPassword('clinic-reel-4827');
  assert.doesNotMatch(sealed, /clinic/);
  assert.equal(await openPassword(sealed), 'clinic-reel-4827');
  assert.notEqual(await sealPassword('clinic-reel-4827'), sealed); // a fresh IV each time
  const [v, iv, tag, data] = sealed.split('.');
  assert.equal(await openPassword([v, iv, tag, `A${data.slice(1)}`].join('.')), undefined); // tampered: nothing, no throw
  assert.equal(await openPassword(undefined), undefined);
  const { addMember } = await import('./workspaces.js');
  const file = { workspaces: [{ id: 'personal', name: 'P', profile: 'in-house', createdAt: '' }], members: [] } as any;
  const member = await addMember(file, { username: 'Jithu', password: 'a-new-password-1', workspaceId: 'personal' });
  assert.equal(await openPassword(member.sealedPassword), 'a-new-password-1');
});
