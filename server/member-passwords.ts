/**
 * Logins' passwords, readable again in the owner console (owner, 2026-12-08: "set a new password and share the
 * credentials, also show the same in user console"). Signing in still checks only the scrypt hash (auth.ts); this is a
 * second, reversible copy of the password an admin set, so the console can show it to admins and nobody else.
 * AES-256-GCM, with its own key in ~/.video-cleaner/login-passwords.key (mode 600), apart from workspaces.json.
 * A login set before this existed has no copy: set a new password to see it.
 */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const keyFile = () => process.env.VIDEO_CLEANER_PASSWORD_KEY_FILE || path.join(os.homedir(), '.video-cleaner', 'login-passwords.key');

let key: Promise<Buffer> | undefined;
function loadKey() {
  key ??= (async () => {
    const file = keyFile();
    const saved = await fs.readFile(file, 'utf8').catch(() => '');
    if (saved.trim()) return Buffer.from(saved.trim(), 'base64');
    const fresh = randomBytes(32);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, fresh.toString('base64'), { mode: 0o600, flag: 'wx' }).catch(async (error) => {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    });
    return Buffer.from((await fs.readFile(file, 'utf8')).trim(), 'base64'); // whoever wrote it first wins
  })().catch((error) => { key = undefined; throw error; });
  return key;
}

/** "v1.<iv>.<tag>.<data>" (base64url). */
export async function sealPassword(password: string) {
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', await loadKey(), iv);
  const data = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]);
  return ['v1', iv, cipher.getAuthTag(), data].map((part) => (typeof part === 'string' ? part : part.toString('base64url'))).join('.');
}

/** The password, or undefined when there is no copy or it cannot be opened (another key). */
export async function openPassword(sealed: string | undefined) {
  const [version, iv, tag, data] = (sealed ?? '').split('.');
  if (version !== 'v1' || !iv || !tag || !data) return undefined;
  try {
    const decipher = createDecipheriv('aes-256-gcm', await loadKey(), Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
  } catch { return undefined; }
}
