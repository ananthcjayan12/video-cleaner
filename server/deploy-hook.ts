import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type express from 'express';

/**
 * GitHub push webhook → update this server now (instead of waiting for the practireel-update.timer check).
 * GitHub signs the body with the shared secret in ~/.video-cleaner/deploy-hook-secret (written by
 * scripts/install-auto-update.sh). A push to main touches ~/.video-cleaner/deploy-requested; the
 * practireel-update.path unit sees that and starts practireel-update.service, which pulls, builds, restarts and
 * rolls back on failure (scripts/auto-update.sh). That works the same whether the app is a user or a system
 * service, needs no sudo here, and the update runs in its own unit (restarting this app does not stop it).
 * No secret file → the route answers 404 (the hook is off).
 */
export const DEPLOY_HOOK_PATH = '/api/deploy-hook';
const SECRET_FILE = path.join(os.homedir(), '.video-cleaner', 'deploy-hook-secret');
const TRIGGER_FILE = path.join(os.homedir(), '.video-cleaner', 'deploy-requested');
const BRANCH = process.env.PRACTIREEL_DEPLOY_BRANCH || 'main';

/** GitHub's X-Hub-Signature-256 ("sha256=<hex>") for this body and secret, compared in constant time. */
export function validSignature(body: Buffer, header: unknown, secret: string) {
  if (!secret || typeof header !== 'string' || !header.startsWith('sha256=')) return false;
  const expected = Buffer.from(`sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`);
  const given = Buffer.from(header);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

/** What a signed delivery asks for: GitHub's ping, a push to the deploy branch, or something to ignore. */
export function hookAction(event: unknown, body: Buffer, branch = BRANCH): 'ping' | 'deploy' | 'ignore' {
  if (event === 'ping') return 'ping';
  if (event !== 'push') return 'ignore';
  try { return (JSON.parse(body.toString('utf8')) as { ref?: string }).ref === `refs/heads/${branch}` ? 'deploy' : 'ignore'; } catch { return 'ignore'; }
}

async function secret() { try { return (await fs.readFile(SECRET_FILE, 'utf8')).trim(); } catch { return ''; } }

export function deployHookRoute(app: express.Express, expressLib: typeof express) {
  app.post(DEPLOY_HOOK_PATH, expressLib.raw({ type: () => true, limit: '5mb' }), (req, res) => {
    void (async () => {
      const key = await secret();
      if (!key) return void res.status(404).json({ error: 'Not found' });
      const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!validSignature(body, req.get('X-Hub-Signature-256'), key)) return void res.status(401).json({ error: 'Bad signature' });
      const action = hookAction(req.get('X-GitHub-Event'), body);
      if (action !== 'deploy') return void res.json({ ok: true, action });
      // practireel-update.path starts the update; answer GitHub at once (the update restarts this app).
      await fs.writeFile(TRIGGER_FILE, `${new Date().toISOString()} ${req.get('X-GitHub-Delivery') ?? ''}\n`);
      res.status(202).json({ ok: true, action });
    })().catch((error) => res.status(500).json({ error: String(error) }));
  });
}
