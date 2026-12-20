import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGas, Presentation, SAMPLE_DECK } from './gas.js';

const plain = (x) => JSON.parse(JSON.stringify(x));

test('adds the slides to the end of the open deck, in its own layouts', () => {
  const active = new Presentation('My lesson');
  active.appendSlide({ toString: () => 'TITLE_AND_BODY' }); // a slide that was already there
  const { gas } = makeGas({ active });
  const res = plain(gas.buildSlides(SAMPLE_DECK, { where: 'here' }));
  assert.deepEqual(res, { where: 'here', count: 4, name: 'My lesson', url: '' });
  const views = active.slides.map((s) => s.view());
  assert.deepEqual(views.map((v) => v.layout), ['TITLE_AND_BODY', 'TITLE', 'TITLE_AND_BODY', 'MAIN_POINT', 'TITLE_AND_TWO_COLUMNS']);

  const [, title, points, quote, cols] = views;
  assert.deepEqual(title.shapes.map((s) => [s.type, s.text]), [['CENTERED_TITLE', 'Photosynthesis'], ['SUBTITLE', 'Year 9 science']]);
  assert.equal(points.shapes[0].text, 'What plants need');
  assert.equal(points.shapes[1].text, 'Light\nWater\nFrom the roots');
  assert.deepEqual(points.shapes[1].levels, [0, 0, 1], 'a sub-point is nested one level');
  assert.equal(points.shapes[1].preset, 'DISC_CIRCLE_SQUARE');
  assert.equal(points.notes, 'Ask what a plant in a cupboard would do.');
  assert.equal(quote.shapes[0].text, '\u201CPlants make food from sunlight\u201D');
  const bodies = cols.shapes.filter((s) => s.type === 'BODY').sort((a, b) => a.left - b.left);
  assert.equal(bodies[0].text, 'Leaf\nCatches light', 'the left column goes in the left-hand box');
  assert.equal(bodies[1].text, 'Root\nTakes in water');
});

test('empty placeholders are removed, so no "click to add text" is left behind', () => {
  const { gas, active } = makeGas();
  gas.buildSlides({ title: 'Deck', subtitle: '', slides: [{ kind: 'section', title: 'Part two' }] }, {});
  const [title, section] = active.slides.map((s) => s.view());
  assert.deepEqual(title.shapes.map((s) => s.type), ['CENTERED_TITLE']);
  assert.deepEqual(section.shapes.map((s) => [s.type, s.text]), [['TITLE', 'Part two']]);
});

test('makes a new deck in Drive when asked, without the blank first slide', () => {
  const { gas, created, active } = makeGas();
  const res = plain(gas.buildSlides(SAMPLE_DECK, { where: 'new', titleSlide: true }));
  assert.equal(created.length, 1);
  assert.equal(active.slides.length, 0, 'the open deck is left alone');
  assert.equal(res.count, 4);
  assert.match(res.url, /^https:\/\/docs\.google\.com\/presentation\//);
  assert.equal(created[0].name, 'Photosynthesis');
  assert.deepEqual(created[0].slides.map((s) => s.layout), ['TITLE', 'TITLE_AND_BODY', 'MAIN_POINT', 'TITLE_AND_TWO_COLUMNS']);
  assert.equal(created[0].slides[0].view().shapes[0].text, 'Photosynthesis');
});

test('can leave out the title slide', () => {
  const { gas, active } = makeGas();
  const res = gas.buildSlides(SAMPLE_DECK, { titleSlide: false });
  assert.equal(res.count, 3);
  assert.equal(active.slides[0].layout, 'TITLE_AND_BODY');
});

test('falls back to simpler layouts when the theme lacks one', () => {
  const active = new Presentation('Plain theme', ['TITLE', 'TITLE_ONLY', 'BLANK']);
  const { gas } = makeGas({ active });
  gas.buildSlides(SAMPLE_DECK, { titleSlide: false });
  const views = active.slides.map((s) => s.view());
  assert.deepEqual(views.map((v) => v.layout), ['TITLE_ONLY', 'TITLE_ONLY', 'BLANK']);
  assert.equal(views[0].shapes[0].text, 'What plants need');
  const box = views[0].shapes.find((s) => s.type === 'BOX');
  assert.equal(box.text, 'Light\nWater\nFrom the roots', 'points go in a text box when there is no body placeholder');
  assert.deepEqual(views[2].shapes.map((s) => s.type), ['BOX', 'BOX'], 'on a blank slide, title and points are text boxes');
  assert.equal(views[2].shapes[1].text, 'Leaf\nCatches light\nRoot\nTakes in water');
});

test('refuses to build nothing, and says why', () => {
  const { gas } = makeGas();
  assert.throws(() => gas.buildSlides({ title: '', slides: [] }, {}), /no slides to build/);
});

test('the menu opens the sidebar', () => {
  const { gas, ui } = makeGas();
  gas.onOpen({});
  assert.equal(ui.menuName, 'Deckhand');
  assert.deepEqual(plain(ui.menu), [['Open Deckhand', 'showSidebar']]);
  gas.showSidebar();
  assert.equal(ui.sidebar.file, 'Sidebar');
  assert.equal(ui.sidebar.title, 'Deckhand');
});
