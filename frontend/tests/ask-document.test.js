import test from 'node:test';
import assert from 'node:assert/strict';
import { askBody, pageLabel, providerView, sourceLine } from '../src/features/workspace/askDocument.js';

test('only earlier questions are sent back, never answers', () => {
  const turns = [1, 2, 3, 4, 5].flatMap((n) => [{ role: 'user', text: `q${n}` }, { role: 'assistant', reply: { answer: 'secret' } }]);
  assert.deepEqual(askBody('  next? ', turns, true), { question: 'next?', history: ['q2', 'q3', 'q4', 'q5'], use_ai: true });
});

test('page wording is honest about estimated pages', () => {
  assert.equal(pageLabel({ page_start: 3, page_end: 3 }, false), 'page 3');
  assert.equal(pageLabel({ page_start: 3, page_end: 4 }, false), 'pages 3–4');
  assert.equal(pageLabel({ page_start: 2, page_end: 2 }, true), 'section 2');
});

test('the source line says who wrote the answer and what was removed', () => {
  assert.match(sourceLine({ mode: 'ai', removed_unsupported: 1, ai: { provider: 'gemini' } }), /Google Gemini.*1 sentence was removed/);
  assert.match(sourceLine({ mode: 'quotes', ai: { requested: true, reason: 'gemini: daily limit' } }), /no AI wrote this\. gemini: daily limit/);
  assert.equal(sourceLine({ mode: 'not_found', ai: { requested: false } }), '');
});

test('the dataset screen gets a provider name and a truthful local flag', () => {
  assert.equal(providerView(null), null);
  const g = providerView({ provider: 'gemini', available: true, data_leaves_server: true });
  assert.deepEqual([g.name, g.local, g.available], ['Google Gemini', false, true]);
  assert.equal(providerView({ provider: 'ollama', data_leaves_server: false }).local, true);
});
