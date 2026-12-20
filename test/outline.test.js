import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGas } from './gas.js';

const plain = (x) => JSON.parse(JSON.stringify(x));
const { gas } = makeGas();

test('reads a plain outline into slides, with no AI', () => {
  const o = plain(gas.parseOutline([
    'Photosynthesis | Year 9 science',
    '',
    'What plants need',
    '- Light',
    '- Water',
    '  - from the roots',
    'Notes: Ask what a plant in a cupboard would do.',
    '> "Plants make food from sunlight" -- our textbook',
    'Leaf vs. root',
    '- Leaf',
    '|',
    '- Root',
    '## Results',
    '1. Bubbles counted',
  ].join('\n')));
  assert.equal(o.title, 'Photosynthesis');
  assert.equal(o.subtitle, 'Year 9 science');
  assert.deepEqual(o.slides.map((s) => s.kind), ['bullets', 'quote', 'columns', 'bullets']);
  assert.deepEqual(o.slides[0].bullets, [{ text: 'Light', sub: false }, { text: 'Water', sub: false }, { text: 'from the roots', sub: true }]);
  assert.equal(o.slides[0].notes, 'Ask what a plant in a cupboard would do.');
  assert.equal(o.slides[1].quote, 'Plants make food from sunlight');
  assert.equal(o.slides[1].by, 'our textbook');
  assert.deepEqual(o.slides[2].right, [{ text: 'Root', sub: false }]);
  assert.equal(o.slides[3].title, 'Results');
});

test('a slide title with no points becomes a section divider, and notes attach to the slide above', () => {
  const o = plain(gas.parseOutline('Deck\nPart one\nWhy now\n- Costs rose\nNotes: line one\nNotes: line two'));
  assert.deepEqual(o.slides.map((s) => [s.kind, s.title]), [['section', 'Part one'], ['bullets', 'Why now']]);
  assert.equal(o.slides[1].notes, 'line one\nline two');
});

test('points before any slide title still make a slide', () => {
  const o = plain(gas.parseOutline('- just a point\n- another'));
  assert.equal(o.title, '');
  assert.equal(o.slides.length, 1);
  assert.equal(o.slides[0].bullets.length, 2);
});

test('normalizeOutline cleans whatever it is given', () => {
  const many = Array.from({ length: 80 }, (_, i) => ({ kind: 'nonsense', title: `Slide ${i}`, bullets: Array.from({ length: 30 }, () => 'point') }));
  const o = plain(gas.normalizeOutline({ title: '  A\u0000 title  ', slides: [
    { kind: 'columns', title: 'Only one side', bullets: ['a'], right: [] },
    { kind: 'quote', title: 'No quote text' },
    { kind: 'section', title: 'Has points', bullets: ['x'] },
    { kind: 'bullets' },
    null,
    ...many,
  ] }));
  assert.equal(o.title, 'A title');
  assert.deepEqual(o.slides.slice(0, 3).map((s) => s.kind), ['bullets', 'section', 'bullets']);
  assert.equal(o.slides.length, 60 - 2, 'empty slides are dropped and the total is capped');
  assert.ok(o.slides.every((s) => s.bullets.length <= 20));
  assert.ok(o.slides.every((s) => Array.isArray(s.right) && typeof s.notes === 'string'));
});
