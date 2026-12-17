import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { confirmTrial, hashtagLine, normalizeInstagramHandle, PostPilotClient, postPilotOrigin, postView, reelTitle, scheduleTimeValue, type InstagramPost, confirmAiLabel, reelMadeWithAi } from './postpilot.js';
import { createWorkspace, memberRoute, updateWorkspace, type WorkspaceFile } from './workspaces.js';

test('instagram handles come from @names and the profile links people share', () => {
  assert.equal(normalizeInstagramHandle('https://www.instagram.com/jithin_the_designer?knvt=MWlteGRuN3I0b2Vicg=='), 'jithin_the_designer');
  assert.equal(normalizeInstagramHandle('https://www.instagram.com/drpoojasatheesh?gwpx=MXBlejVldmF5dmU2dQ%3D%3D&utm_source=qr'), 'drpoojasatheesh');
  assert.equal(normalizeInstagramHandle('@Dr.Pooja_Satheesh'), 'dr.pooja_satheesh');
  assert.equal(normalizeInstagramHandle('instagram.com/clinic/'), 'clinic');
  assert.equal(normalizeInstagramHandle('not a handle!'), '');
  assert.equal(normalizeInstagramHandle(''), '');
});

test('accounts keep their Instagram channel; a bad handle is refused and "" unlinks', () => {
  const data: WorkspaceFile = { workspaces: [], members: [] };
  const jithu = createWorkspace(data, { name: 'Jithu', instagram: 'https://www.instagram.com/jithin_the_designer?knvt=x' });
  assert.equal(jithu.instagram, 'jithin_the_designer');
  assert.equal(updateWorkspace(data, jithu.id, { instagram: '@other_handle' }).instagram, 'other_handle');
  assert.throws(() => updateWorkspace(data, jithu.id, { instagram: 'two words' }), /Instagram handle/);
  assert.equal(updateWorkspace(data, jithu.id, { instagram: '' }).instagram, undefined);
  assert.equal(createWorkspace(data, { name: 'No IG' }).instagram, undefined);
});

test('customers may schedule their own reels on Instagram', () => {
  assert.deepEqual(memberRoute('GET', '/api/projects/abc/instagram'), { allowed: true, projectId: 'abc' });
  assert.deepEqual(memberRoute('POST', '/api/projects/abc/instagram'), { allowed: true, projectId: 'abc' });
  for (const [method, path] of [['GET', '/auto/editor'], ['POST', '/auto/editor'], ['GET', '/auto/clips'], ['POST', '/auto/clips'], ['POST', '/auto/editor/media'], ['GET', '/auto/editor/frame'], ['GET', '/auto/editor/media/E2'], ['GET', '/auto/clips/proxy']]) {
    assert.deepEqual(memberRoute(method, `/api/projects/abc${path}`), { allowed: true, projectId: 'abc' }, `${method} ${path}`);
  }
  assert.deepEqual(memberRoute('GET', '/api/editor/music-bed'), { allowed: true });
  assert.equal(memberRoute('DELETE', '/api/projects/abc/auto/clips').allowed, false);
  assert.deepEqual(memberRoute('POST', '/api/projects/abc/instagram/cancel'), { allowed: true, projectId: 'abc' });
  assert.equal(memberRoute('DELETE', '/api/projects/abc/instagram').allowed, false);
  assert.equal(memberRoute('PUT', '/api/settings').allowed, false);
  assert.equal(memberRoute('POST', '/api/instagram/connect').allowed, true, 'customers connect their own Instagram');
  assert.deepEqual(memberRoute('GET', '/api/projects/abc/youtube'), { allowed: true, projectId: 'abc' }, 'the Post it card needs both, or it shows nothing');
  assert.deepEqual(memberRoute('POST', '/api/projects/abc/youtube'), { allowed: true, projectId: 'abc' });
  assert.deepEqual(memberRoute('POST', '/api/projects/abc/youtube/cancel'), { allowed: true, projectId: 'abc' });
  assert.equal(memberRoute('DELETE', '/api/projects/abc/youtube').allowed, false);
  assert.equal(memberRoute('POST', '/api/youtube/connect').allowed, true, 'customers connect their own YouTube');
  assert.equal(memberRoute('GET', '/api/social').allowed, true, 'Posts tab');
  assert.equal(memberRoute('POST', '/api/postpilot/pair').allowed, false, 'only the owner connects PostPilot');
});

test('PostPilot address must be https (localhost allowed for development)', () => {
  assert.equal(postPilotOrigin('https://postpilot.example.workers.dev/'), 'https://postpilot.example.workers.dev');
  assert.equal(postPilotOrigin('http://localhost:8787'), 'http://localhost:8787');
  assert.equal(postPilotOrigin(''), '');
  assert.throws(() => postPilotOrigin('http://postpilot.example.com'), /https/);
  assert.throws(() => postPilotOrigin('postpilot'), /full URL/);
});

test('schedule times: at least 2 minutes ahead and within 75 days', () => {
  const now = Date.parse('2026-12-05T10:00:00Z');
  assert.equal(scheduleTimeValue('2026-12-06T13:30:00Z', now), '2026-12-06T13:30:00.000Z');
  assert.throws(() => scheduleTimeValue('2026-12-05T10:01:00Z', now), /2 minutes/);
  assert.throws(() => scheduleTimeValue('2027-03-01T10:00:00Z', now), /75 days/);
  assert.throws(() => scheduleTimeValue('tomorrow', now), /date and time/);
});

test('post text: title, hashtags line', () => {
  assert.equal(reelTitle('  '), 'Reel');
  assert.equal(reelTitle('x'.repeat(150)).length, 100);
  assert.equal(hashtagLine(['dentist', '#kochi', '##smile', ' ', '#']), '#dentist #kochi #smile');
});

test('PostPilot post states map to what the reel shows', () => {
  const base: InstagramPost = { account: 'drpoojasatheesh', status: 'uploading', updatedAt: '' };
  assert.equal(postView({ id: 'p', status: 'scheduled', scheduledFor: '2026-12-06T13:30:00Z' }, base).status, 'scheduled');
  const published = postView({ id: 'p', status: 'published', results: { instagram: { ok: true, id: '1', url: 'https://instagram.com/reel/x' } } }, base);
  assert.equal(published.status, 'published'); assert.equal(published.url, 'https://instagram.com/reel/x'); assert.equal(published.error, undefined);
  const failed = postView({ id: 'p', status: 'failed', lastError: 'One or more targets failed', results: { instagram: { ok: false, error: 'Provider request failed (400)' } } }, base);
  assert.equal(failed.status, 'failed'); assert.match(failed.error!, /Provider request failed/);
  const review = postView({ id: 'p', status: 'failed', targetStatuses: { instagram: 'review' } }, base);
  assert.match(review.error!, /Check the Instagram account/);
  assert.equal(postView({ id: 'p', status: 'draft' }, { ...base, status: 'cancelled' }).status, 'cancelled');
});

test('uploads a file in parts to signed URLs and completes with the ETags', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pp-')); const file = path.join(dir, 'reel.mp4');
  await fs.writeFile(file, Buffer.alloc(25, 7));
  const calls: Array<{ url: string; method: string; auth?: string; body?: unknown; size?: number }> = [];
  const fake = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input); const method = init.method ?? 'GET'; const headers = (init.headers ?? {}) as Record<string, string>;
    calls.push({ url, method, auth: headers.Authorization, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined, size: Buffer.isBuffer(init.body) ? init.body.length : undefined });
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.endsWith('/api/media/uploads')) return json({ id: 'up1', partSize: 10, parts: 3 }, 201);
    if (url.endsWith('/parts')) { const n = (JSON.parse(String(init.body)) as { partNumber: number }).partNumber; return json({ url: `https://r2.example/part${n}`, local: false }); }
    if (url.startsWith('https://r2.example/')) return new Response(null, { status: 200, headers: { ETag: `"etag-${url.slice(-1)}"` } });
    if (url.endsWith('/complete')) return json({ id: 'media-1' }, 201);
    return json({ error: 'unexpected' }, 404);
  }) as typeof fetch;
  const id = await new PostPilotClient({ url: 'https://pp.example', apiKey: 'ppk_test' }, fake).uploadFile(file);
  assert.equal(id, 'media-1');
  assert.deepEqual(calls[0].body, { name: 'reel.mp4', type: 'video/mp4', size: 25 });
  const puts = calls.filter((c) => c.method === 'PUT');
  assert.deepEqual(puts.map((c) => c.size), [10, 10, 5]);
  assert.ok(puts.every((c) => c.auth === undefined), 'the PostPilot key never goes to R2');
  assert.deepEqual(calls.at(-1)!.body, { parts: [{ partNumber: 1, etag: 'etag-1' }, { partNumber: 2, etag: 'etag-2' }, { partNumber: 3, etag: 'etag-3' }] });
  assert.ok(calls.filter((c) => c.url.startsWith('https://pp.example')).every((c) => c.auth === 'Bearer ppk_test'));
  await fs.rm(dir, { recursive: true, force: true });
});

test('a rejected key says where to make a new one', async () => {
  const fake = (async () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })) as typeof fetch;
  await assert.rejects(new PostPilotClient({ url: 'https://pp.example', apiKey: 'bad' }, fake).channels(), /External API access/);
});

test('a trial reel stops unless PostPilot kept the trial choice', () => {
  const remote = { id: 'p1', status: 'draft' };
  assert.throws(() => confirmTrial(remote, 'performance'), /did not keep the trial reel choice/);
  assert.throws(() => confirmTrial({ ...remote, instagramTrial: null }, 'manual'), /did not keep/);
  assert.throws(() => confirmTrial({ ...remote, instagramTrial: 'performance' }, 'manual'), /did not keep/);
  assert.doesNotThrow(() => confirmTrial({ ...remote, instagramTrial: 'manual' }, 'manual'));
  assert.doesNotThrow(() => confirmTrial(remote, undefined));
});

test('AI label (owner, 2026-12-14): AI face, voice, pictures, Pixar or stick reels are labelled; a plain camera reel is not', () => {
  const hybrid = (talking: { on: boolean; real?: unknown }, broll = false, stick = false) => ({ talking, broll: { on: broll }, stick: { on: stick } });
  assert.equal(reelMadeWithAi(undefined, true), true); // stick reel
  assert.equal(reelMadeWithAi({ hybrid: hybrid({ on: true }) }, false), true); // narration reel with the AI face
  assert.equal(reelMadeWithAi({ hybrid: hybrid({ on: false }), cameraFace: false }, false), true); // narration (AI or cloned voice)
  assert.equal(reelMadeWithAi({ hybrid: hybrid({ on: true, real: {} }), cameraFace: true }, false), false); // her camera face, her own clips only
  assert.equal(reelMadeWithAi({ hybrid: hybrid({ on: true, real: {} }, true), cameraFace: true }, false), true); // + AI pictures
  assert.equal(reelMadeWithAi({ broll: true }, false), true);
  assert.equal(reelMadeWithAi({ broll: false, cutaways: { pixar: true } }, false), true);
  assert.equal(reelMadeWithAi({ broll: false }, false), false);
});

test('an AI reel is never posted if PostPilot drops the AI label', () => {
  assert.throws(() => confirmAiLabel({ id: 'p', status: 'draft' }, true), /did not keep the AI label/);
  assert.throws(() => confirmAiLabel({ id: 'p', status: 'draft', aiGenerated: false }, true), /AI label/);
  confirmAiLabel({ id: 'p', status: 'draft', aiGenerated: true }, true);
  confirmAiLabel({ id: 'p', status: 'draft' }, false);
});
