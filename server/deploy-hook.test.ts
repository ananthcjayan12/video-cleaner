import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { test } from 'node:test';
import { hookAction, validSignature } from './deploy-hook.js';

const sign = (body: Buffer, secret: string) => `sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`;

test('deploy hook accepts only GitHub signatures made with the shared secret', () => {
  const body = Buffer.from('{"ref":"refs/heads/main"}');
  assert.equal(validSignature(body, sign(body, 's3cret'), 's3cret'), true);
  assert.equal(validSignature(body, sign(body, 'other'), 's3cret'), false);
  assert.equal(validSignature(Buffer.from('{"ref":"refs/heads/evil"}'), sign(body, 's3cret'), 's3cret'), false);
  assert.equal(validSignature(body, undefined, 's3cret'), false);
  assert.equal(validSignature(body, 'sha1=abc', 's3cret'), false);
  assert.equal(validSignature(body, sign(body, ''), ''), false, 'no secret: never valid');
});

test('deploy hook deploys only pushes to main', () => {
  assert.equal(hookAction('ping', Buffer.from('{}')), 'ping');
  assert.equal(hookAction('push', Buffer.from('{"ref":"refs/heads/main"}')), 'deploy');
  assert.equal(hookAction('push', Buffer.from('{"ref":"refs/heads/feature"}')), 'ignore');
  assert.equal(hookAction('push', Buffer.from('{"ref":"refs/tags/main"}')), 'ignore');
  assert.equal(hookAction('issues', Buffer.from('{"ref":"refs/heads/main"}')), 'ignore');
  assert.equal(hookAction('push', Buffer.from('not json')), 'ignore');
});
