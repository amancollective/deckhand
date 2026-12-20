// A pretend Google Apps Script world, just big enough to run src/Code.gs in Node.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const codePath = path.join(root, 'src', 'Code.gs');

const enumOf = (names) => Object.fromEntries(names.map((n) => [n, { name: n, toString: () => n }]));
const LAYOUTS = enumOf(['BLANK', 'CAPTION_ONLY', 'TITLE', 'TITLE_AND_BODY', 'TITLE_AND_TWO_COLUMNS', 'TITLE_ONLY', 'SECTION_HEADER', 'SECTION_TITLE_AND_DESCRIPTION', 'ONE_COLUMN_TEXT', 'MAIN_POINT', 'BIG_NUMBER']);
const PH = enumOf(['TITLE', 'CENTERED_TITLE', 'BODY', 'SUBTITLE', 'SLIDE_NUMBER']);
const PRESETS = enumOf(['DISC_CIRCLE_SQUARE', 'DIGIT_ALPHA_ROMAN']);

const PLACEHOLDERS = {
  TITLE: [['CENTERED_TITLE', 40], ['SUBTITLE', 40]],
  TITLE_AND_BODY: [['TITLE', 30], ['BODY', 30]],
  SECTION_HEADER: [['TITLE', 30], ['BODY', 30]],
  TITLE_AND_TWO_COLUMNS: [['TITLE', 30], ['BODY', 400], ['BODY', 30]],
  MAIN_POINT: [['TITLE', 30]],
  TITLE_ONLY: [['TITLE', 30]],
  BLANK: [],
};

class Range {
  constructor() { this.text = ''; this.paragraphs = []; this.preset = null; this.fontSize = null; }
  setText(t) { this.text = String(t); this.paragraphs = this.text.split('\n').map((p) => ({ text: p, level: 0 })); return this; }
  asString() { return this.text; }
  getListStyle() {
    return { applyListPreset: (p) => {
      this.preset = String(p);
      this.paragraphs = this.text.split('\n').map((line) => { const m = line.match(/^\t*/)[0].length; return { text: line.slice(m), level: m }; });
      this.text = this.paragraphs.map((p2) => p2.text).join('\n');
    } };
  }
  getTextStyle() { return { setFontSize: (n) => { this.fontSize = n; } }; }
}

class Shape {
  constructor(slide, type, left) { this.slide = slide; this.type = type; this.left = left; this.range = new Range(); this.removed = false; }
  asShape() { return this; }
  getPlaceholderType() { if (!this.type) throw new Error('not a placeholder'); return PH[this.type]; }
  getLeft() { return this.left; }
  getText() { return this.range; }
  remove() { this.removed = true; }
}

class Slide {
  constructor(pres, layout) {
    this.pres = pres; this.layout = layout;
    this.placeholders = (PLACEHOLDERS[layout] ?? []).map(([t, l]) => new Shape(this, t, l));
    this.boxes = [];
    this.notes = new Range();
  }
  getPlaceholders() { return this.placeholders.filter((p) => !p.removed); }
  insertTextBox(text) { const s = new Shape(this, null, 40); s.range.setText(text); this.boxes.push(s); return s; }
  getNotesPage() { return { getSpeakerNotesShape: () => ({ getText: () => this.notes }) }; }
  remove() { this.pres.slides = this.pres.slides.filter((s) => s !== this); }
  // For tests: what a person would see on the slide.
  view() {
    const live = this.getPlaceholders().map((p) => ({ type: p.type, left: p.left, text: p.range.text, levels: p.range.paragraphs.map((x) => x.level), preset: p.range.preset }));
    const boxes = this.boxes.filter((b) => !b.removed).map((b) => ({ type: 'BOX', text: b.range.text, levels: b.range.paragraphs.map((x) => x.level), preset: b.range.preset }));
    return { layout: this.layout, shapes: [...live, ...boxes], notes: this.notes.text };
  }
}

export class Presentation {
  constructor(name, layouts = Object.keys(PLACEHOLDERS)) { this.name = name; this.slides = []; this.layouts = new Set(layouts); this.url = `https://docs.google.com/presentation/d/fake-${name.length}/edit`; }
  check(layout) { const n = String(layout); if (!this.layouts.has(n)) throw new Error(`no layout ${n}`); return n; }
  appendSlide(layout) { const s = new Slide(this, this.check(layout)); this.slides.push(s); return s; }
  insertSlide(i, layout) { const s = new Slide(this, this.check(layout)); this.slides.splice(i, 0, s); return s; }
  getSlides() { return [...this.slides]; }
  getName() { return this.name; }
  getUrl() { return this.url; }
}

export function makeGas({ active = new Presentation('My lesson'), fetch, docs = {}, now = new Date('2026-12-20T10:00:00Z') } = {}) {
  const props = new Map();
  const created = [];
  const requests = [];
  const ui = { menu: [], sidebar: null };
  const ctx = {
    console,
    SlidesApp: {
      PredefinedLayout: LAYOUTS, PlaceholderType: PH, ListPreset: PRESETS,
      getActivePresentation: () => active,
      create: (name) => { const p = new Presentation(name); p.appendSlide(LAYOUTS.TITLE); created.push(p); return p; },
      getUi: () => ({
        createMenu: (name) => { ui.menuName = name; const m = { addItem: (label, fn) => { ui.menu.push([label, fn]); return m; }, addToUi: () => {} }; return m; },
        showSidebar: (html) => { ui.sidebar = html; },
      }),
    },
    HtmlService: { createHtmlOutputFromFile: (f) => ({ file: f, setTitle(t) { this.title = t; return this; } }) },
    PropertiesService: { getUserProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null),
      setProperty: (k, v) => { props.set(k, String(v)); },
      deleteProperty: (k) => { props.delete(k); },
    }) },
    Utilities: { formatDate: (d, tz, f) => { if (f !== 'yyyy-MM') throw new Error('format'); return (d ?? now).toISOString().slice(0, 7); } },
    UrlFetchApp: { fetch: (url, opts) => {
      requests.push({ url, opts, body: opts.payload ? JSON.parse(opts.payload) : null });
      if (!fetch) throw new Error('no network in tests');
      const r = fetch(url, opts, JSON.parse(opts.payload));
      return { getResponseCode: () => r.status ?? 200, getContentText: () => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) };
    } },
    DocumentApp: { openById: (id) => { const d = docs[id]; if (!d) throw new Error('no access'); return { getName: () => d.name, getBody: () => ({ getText: () => d.text }) }; } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(codePath, 'utf8'), ctx, { filename: 'Code.gs' });
  return { gas: ctx, props, created, requests, ui, active };
}

// What a model would send back for a small deck.
export const SAMPLE_DECK = {
  title: 'Photosynthesis', subtitle: 'Year 9 science',
  slides: [
    { kind: 'bullets', title: 'What plants need', bullets: [{ text: 'Light', sub: false }, { text: 'Water', sub: false }, { text: 'From the roots', sub: true }], right: [], quote: '', by: '', notes: 'Ask what a plant in a cupboard would do.' },
    { kind: 'quote', title: '', bullets: [], right: [], quote: 'Plants make food from sunlight', by: '', notes: '' },
    { kind: 'columns', title: 'Leaf vs. root', bullets: [{ text: 'Leaf', sub: false }, { text: 'Catches light', sub: true }], right: [{ text: 'Root', sub: false }, { text: 'Takes in water', sub: true }], quote: '', by: '', notes: '' },
  ],
};
