import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGas, SAMPLE_DECK } from './gas.js';

const plain = (x) => JSON.parse(JSON.stringify(x));
const NOTES = 'Plants need light, water and carbon dioxide. Rate rises with light then levels off.';
const claudeKey = 'sk-ant-test-' + 'x'.repeat(30);
const openaiKey = 'sk-test-' + 'y'.repeat(30);

const claudeOk = (deck = SAMPLE_DECK) => () => ({ body: { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(deck) }] } });

test('settings never send an API key back to the sidebar', () => {
  const { gas, props } = makeGas();
  const st = plain(gas.saveSettings({ anthropicKey: claudeKey, monthlyLimit: 25 }));
  assert.equal(st.settings.hasAnthropicKey, true);
  assert.equal(st.settings.hasOpenaiKey, false);
  assert.equal(st.settings.monthlyLimit, 25);
  assert.ok(!JSON.stringify(st).includes('sk-ant'), 'the key is not in what the sidebar gets');
  assert.equal(props.get('dh.key.anthropic'), claudeKey);
  const cleared = plain(gas.saveSettings({ clearKeys: ['anthropic'] }));
  assert.equal(cleared.settings.hasAnthropicKey, false);
  assert.equal(props.has('dh.key.anthropic'), false);
});

test('settings refuse values that make no sense', () => {
  const { gas } = makeGas();
  assert.throws(() => gas.saveSettings({ provider: 'someone-else' }), /Claude or OpenAI/);
  assert.throws(() => gas.saveSettings({ anthropicKey: 'short' }), /whole API key/);
  assert.throws(() => gas.saveSettings({ monthlyLimit: 0 }), /monthly limit/);
  assert.throws(() => gas.saveSettings({ openaiModel: 'gpt 4 <script>' }), /model name/);
});

test('an outline needs no key and makes no request', () => {
  const { gas, requests } = makeGas();
  const res = plain(gas.draftOutline({ mode: 'outline', text: 'Deck\nOne\n- a' }));
  assert.equal(res.usedAi, false);
  assert.equal(res.outline.slides.length, 1);
  assert.equal(requests.length, 0);
});

test('drafts from notes with Claude, asking for the deck shape and treating notes as material', () => {
  const { gas, requests } = makeGas({ fetch: claudeOk() });
  gas.saveSettings({ anthropicKey: claudeKey });
  const res = plain(gas.draftOutline({ mode: 'notes', text: NOTES, slideCount: 8, audience: 'Year 9', speakerNotes: true }));
  assert.equal(res.usedAi, true);
  assert.equal(res.outline.slides.length, 3);
  const [r] = requests;
  assert.equal(r.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(r.opts.headers['x-api-key'], claudeKey);
  assert.equal(r.opts.headers['anthropic-version'], '2026-10-21');
  assert.equal(r.opts.headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.equal(r.body.model, 'claude-opus-5-5');
  assert.equal(r.body.fallbacks, 'default');
  assert.equal(r.body.output_config.format.type, 'json_schema');
  assert.equal(r.body.output_config.effort, 'low');
  assert.equal(r.body.output_config.format.schema.additionalProperties, false);
  assert.match(r.body.system, /Never add facts/);
  assert.match(r.body.system, /about 8 slides/);
  assert.match(r.body.system, /Year 9/);
  assert.match(r.body.system, /speaker could say/);
  assert.match(r.body.messages[0].content, /<notes>\nPlants need light/);
  assert.equal(plain(gas.getState()).used, 1, 'a draft counts toward the monthly limit');
});

test('older Claude models are asked without the newer options', () => {
  const { gas, requests } = makeGas({ fetch: claudeOk() });
  gas.saveSettings({ anthropicKey: claudeKey, anthropicModel: 'claude-haiku-4-5' });
  gas.draftOutline({ mode: 'notes', text: NOTES });
  assert.equal(requests[0].body.fallbacks, undefined);
  assert.equal(requests[0].body.output_config.effort, undefined);
  assert.equal(requests[0].opts.headers['anthropic-beta'], undefined);
});

test('drafts with OpenAI when chosen', () => {
  const { gas, requests } = makeGas({ fetch: () => ({ body: { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(SAMPLE_DECK) } }] } }) });
  gas.saveSettings({ provider: 'openai', openaiKey });
  assert.throws(() => gas.draftOutline({ mode: 'notes', text: NOTES }), /Choose a model/);
  gas.saveSettings({ openaiModel: 'gpt-4o-mini' });
  const res = plain(gas.draftOutline({ mode: 'notes', text: NOTES }));
  assert.equal(res.outline.title, 'Photosynthesis');
  const [r] = requests;
  assert.equal(r.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(r.opts.headers.Authorization, 'Bearer ' + openaiKey);
  assert.equal(r.body.response_format.json_schema.strict, true);
});

test('reads a Google Doc by its link', () => {
  const id = 'A'.repeat(30);
  const { gas, requests } = makeGas({ fetch: claudeOk(), docs: { [id]: { name: 'Lesson plan', text: NOTES } } });
  gas.saveSettings({ anthropicKey: claudeKey });
  assert.throws(() => gas.draftOutline({ mode: 'doc', docUrl: 'https://evil.example/document/d/' + id }), /link of a Google Doc/);
  assert.throws(() => gas.draftOutline({ mode: 'doc', docUrl: `https://docs.google.com/document/d/${'B'.repeat(30)}/edit` }), /couldn't open that Doc/);
  gas.draftOutline({ mode: 'doc', docUrl: `https://docs.google.com/document/d/${id}/edit` });
  assert.match(requests[0].body.messages[0].content, /^Document: Lesson plan/);
});

test('explains what went wrong in plain words', () => {
  const cases = [
    [{ status: 401, body: { error: { message: 'invalid x-api-key' } } }, /didn't accept the API key/],
    [{ status: 429, body: { error: { message: 'rate' } } }, /rate or spending limit/],
    [{ status: 404, body: { error: { message: 'model' } } }, /doesn't know that model/],
    [{ status: 529, body: { error: { message: 'overloaded' } } }, /busy/],
    [{ status: 400, body: { error: { message: 'bad thing' } } }, /couldn't draft this: bad thing/],
    [{ body: { stop_reason: 'refusal', content: [] } }, /declined/],
    [{ body: { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"title":' }] } }, /too long/],
    [{ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] } }, /couldn't read/],
    [{ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"title":"x","subtitle":"","slides":[]}' }] } }, /enough in the notes/],
  ];
  for (const [reply, msg] of cases) {
    const { gas } = makeGas({ fetch: () => reply });
    gas.saveSettings({ anthropicKey: claudeKey });
    assert.throws(() => gas.draftOutline({ mode: 'notes', text: NOTES }), msg);
    assert.equal(plain(gas.getState()).used, 0, 'a failed draft doesn\'t count');
  }
});

test('needs a key for notes, and stops at the monthly limit', () => {
  const { gas, requests } = makeGas({ fetch: claudeOk() });
  assert.throws(() => gas.draftOutline({ mode: 'notes', text: NOTES }), /Add your Claude API key/);
  gas.saveSettings({ anthropicKey: claudeKey, monthlyLimit: 2 });
  gas.draftOutline({ mode: 'notes', text: NOTES });
  gas.draftOutline({ mode: 'notes', text: NOTES });
  assert.throws(() => gas.draftOutline({ mode: 'notes', text: NOTES }), /this month's limit of 2/);
  assert.equal(requests.length, 2);
  assert.throws(() => gas.draftOutline({ mode: 'notes', text: 'too short' }), /few more lines/);
  assert.throws(() => gas.draftOutline({ mode: 'notes', text: 'x'.repeat(60001) }), /60,000/);
});
