import assert from 'node:assert/strict';
import test from 'node:test';
import { BatchRejected, runViaBatch } from './text-models.js';
import { priceUsage } from './usage.js';

const message = (stop = 'end_turn') => ({ id: 'm', model: 'claude-opus-5-5', stop_reason: stop, content: [{ type: 'text', text: '{"ok":true}' }], usage: { input_tokens: 10, output_tokens: 20 } });
function fake(statuses: string[], result: unknown) {
  const calls: string[] = [];
  const batches = {
    create: async () => { calls.push('create'); return { id: 'b1', processing_status: statuses.shift() ?? 'ended' }; },
    retrieve: async () => { calls.push('retrieve'); return { id: 'b1', processing_status: statuses.shift() ?? 'ended' }; },
    cancel: async () => { calls.push('cancel'); return { id: 'b1' }; },
    results: async () => (async function* () { yield { custom_id: 'one', result }; })(),
  };
  return { client: { beta: { messages: { batches } } } as never, calls };
}
const params = { model: 'claude-opus-5-5', max_tokens: 100, messages: [{ role: 'user' as const, content: 'hi' }] };
const noWait = async () => undefined;

test('a batch that ends returns its message', async () => {
  const { client, calls } = fake(['in_progress', 'in_progress', 'ended'], { type: 'succeeded', message: message() });
  const out = await runViaBatch(client, params, Date.now() + 60_000, undefined, noWait);
  assert.equal(out?.id, 'm'); assert.deepEqual(calls, ['create', 'retrieve', 'retrieve']);
});
test('not done by the deadline: cancelled, and the caller runs it the normal way', async () => {
  const { client, calls } = fake(['in_progress'], { type: 'succeeded', message: message() });
  assert.equal(await runViaBatch(client, params, Date.now() - 1, undefined, noWait), null);
  assert.ok(calls.includes('cancel'));
});
test('an error, an expired batch or a refusal falls back to the normal request', async () => {
  assert.equal(await runViaBatch(fake([], { type: 'errored', error: { type: 'error' } }).client, params, Date.now() + 60_000, undefined, noWait), null);
  assert.equal(await runViaBatch(fake([], { type: 'expired' }).client, params, Date.now() + 60_000, undefined, noWait), null);
  assert.equal(await runViaBatch(fake([], { type: 'succeeded', message: message('refusal') }).client, params, Date.now() + 60_000, undefined, noWait), null);
});
test('a request refused as invalid (strict schema) is reported, so the caller resends it without the strict format', async () => {
  const refused = { type: 'errored', error: { type: 'error', error: { type: 'invalid_request_error', message: "output_config.format.schema: For 'array' type, property 'maxItems' is not supported" } } };
  await assert.rejects(runViaBatch(fake([], refused).client, params, Date.now() + 60_000, undefined, noWait), (error) => error instanceof BatchRejected && /maxItems/.test(error.message));
});
test('batch calls are priced at half', () => {
  const full = priceUsage({ kind: 'text', provider: 'anthropic', model: 'claude-opus-5-5', inputTokens: 1_000_000, outputTokens: 1_000_000 });
  const half = priceUsage({ kind: 'text', provider: 'anthropic', model: 'claude-opus-5-5', inputTokens: 1_000_000, outputTokens: 1_000_000, batch: true });
  assert.equal(full.costUsd, 24); assert.equal(half.costUsd, 12);
});
