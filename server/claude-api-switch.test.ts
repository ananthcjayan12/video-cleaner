import assert from 'node:assert/strict';
import test from 'node:test';
import { claudeApiSetting, claudeCliToApi } from './pipelines.js';
import { claudeApiModel, setClaudeViaApi, viaApi } from './text-models.js';

const TEXT = ['claude-cli', 'codex-cli', 'anthropic'];

test('Claude CLI steps move to the Claude API with the same model and effort', () => {
  assert.deepEqual(claudeCliToApi({ provider: 'claude-cli', model: 'claude-sonnet-5-5', effort: 'high' }, true, TEXT), { provider: 'anthropic', model: 'claude-sonnet-5-5', effort: 'high' });
  assert.equal(claudeCliToApi({ provider: 'claude-cli', model: 'opus' }, true, TEXT).model, 'claude-opus-5-5');
  assert.equal(claudeCliToApi({ provider: 'claude-cli', model: '' }, true, TEXT).model, 'claude-opus-5-5');
  // Off, other engines, and steps that cannot take the API stay as saved.
  assert.equal(claudeCliToApi({ provider: 'claude-cli', model: 'opus' }, false, TEXT).provider, 'claude-cli');
  assert.equal(claudeCliToApi({ provider: 'codex-cli', model: 'x' }, true, TEXT).provider, 'codex-cli');
  assert.equal(claudeCliToApi({ provider: 'chatgpt-claude', model: '' }, true, ['chatgpt-claude', 'chatgpt-codex']).provider, 'chatgpt-claude');
});

test('a backup that becomes the same API engine as the main is dropped', () => {
  const set = claudeApiSetting({ main: { provider: 'claude-cli', model: 'opus' }, backup: { provider: 'anthropic', model: 'claude-opus-5-5' } }, true, TEXT);
  assert.equal(set.main?.provider, 'anthropic'); assert.equal(set.backup, null); assert.equal(set.swapped, true);
});

test('the low-level switch reroutes any Claude CLI call when a key is set', () => {
  assert.equal(claudeApiModel('haiku'), 'claude-haiku-5-5');
  setClaudeViaApi(true);
  assert.equal(viaApi({ provider: 'claude-cli', model: 'sonnet' }, { anthropicApiKey: 'k' }).provider, 'anthropic');
  assert.equal(viaApi({ provider: 'claude-cli', model: 'sonnet' }, {}).provider, 'claude-cli');
  setClaudeViaApi(false);
  assert.equal(viaApi({ provider: 'claude-cli', model: 'sonnet' }, { anthropicApiKey: 'k' }).provider, 'claude-cli');
});

test('API credits first, then the Claude plan: credit and load errors are recognised, others are not', async () => {
  const { apiOutOfCredit } = await import('./text-models.js');
  assert.equal(apiOutOfCredit(new Error('400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}')), true);
  assert.equal(apiOutOfCredit(new Error('429 rate_limit_error')), true);
  assert.equal(apiOutOfCredit(new Error('529 overloaded_error')), true);
  assert.equal(apiOutOfCredit(new Error('The answer was not valid JSON')), false);
});
