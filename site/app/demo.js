/* A pretend Google Slides for the demo. It defines just enough of Apps Script for the real
   Deckhand code (code.js, a copy of src/Code.gs) to run in this page. Nothing leaves the page. */
(function () {
  'use strict';
  var enumOf = function (names) { var o = {}; names.forEach(function (n) { o[n] = { name: n, toString: function () { return n; } }; }); return o; };
  var LAYOUTS = enumOf(['BLANK', 'TITLE', 'TITLE_AND_BODY', 'TITLE_AND_TWO_COLUMNS', 'TITLE_ONLY', 'SECTION_HEADER', 'MAIN_POINT']);
  var PH = enumOf(['TITLE', 'CENTERED_TITLE', 'BODY', 'SUBTITLE']);
  var PARTS = {
    TITLE: [['CENTERED_TITLE', 40], ['SUBTITLE', 40]],
    TITLE_AND_BODY: [['TITLE', 30], ['BODY', 30]],
    SECTION_HEADER: [['TITLE', 30], ['BODY', 30]],
    TITLE_AND_TWO_COLUMNS: [['TITLE', 30], ['BODY', 30], ['BODY', 400]],
    MAIN_POINT: [['TITLE', 30]],
    TITLE_ONLY: [['TITLE', 30]],
    BLANK: []
  };

  function Range() { this.paras = [{ text: '', level: 0 }]; this.list = false; }
  Range.prototype.setText = function (t) { this.paras = String(t).split('\n').map(function (p) { return { text: p, level: 0 }; }); return this; };
  Range.prototype.asString = function () { return this.paras.map(function (p) { return p.text; }).join('\n'); };
  Range.prototype.getListStyle = function () {
    var r = this;
    return { applyListPreset: function () {
      r.list = true;
      r.paras = r.paras.map(function (p) { var m = p.text.match(/^\t*/)[0].length; return { text: p.text.slice(m), level: m }; });
    } };
  };
  Range.prototype.getTextStyle = function () { return { setFontSize: function () {} }; };

  function Shape(type, left) { this.type = type; this.left = left; this.range = new Range(); this.removed = false; }
  Shape.prototype.asShape = function () { return this; };
  Shape.prototype.getPlaceholderType = function () { if (!this.type) throw new Error('not a placeholder'); return PH[this.type]; };
  Shape.prototype.getLeft = function () { return this.left; };
  Shape.prototype.getText = function () { return this.range; };
  Shape.prototype.remove = function () { this.removed = true; };

  function Slide(deck, layout) {
    this.deck = deck; this.layout = layout;
    this.parts = PARTS[layout].map(function (p) { return new Shape(p[0], p[1]); });
    this.boxes = []; this.notes = new Range();
  }
  Slide.prototype.getPlaceholders = function () { return this.parts.filter(function (p) { return !p.removed; }); };
  Slide.prototype.insertTextBox = function (t) { var s = new Shape(null, 40); s.range.setText(t); this.boxes.push(s); return s; };
  Slide.prototype.getNotesPage = function () { var n = this.notes; return { getSpeakerNotesShape: function () { return { getText: function () { return n; } }; } }; };
  Slide.prototype.remove = function () { var me = this; this.deck.slides = this.deck.slides.filter(function (s) { return s !== me; }); };

  function Deck(name) { this.name = name; this.slides = []; this.id = 'deck' + (Deck.count = (Deck.count || 0) + 1); }
  Deck.prototype.appendSlide = function (l) { var s = new Slide(this, String(l)); this.slides.push(s); return s; };
  Deck.prototype.insertSlide = function (i, l) { var s = new Slide(this, String(l)); this.slides.splice(i, 0, s); return s; };
  Deck.prototype.getSlides = function () { return this.slides.slice(); };
  Deck.prototype.getName = function () { return this.name; };
  Deck.prototype.getUrl = function () { return '#' + this.id; };

  var active = new Deck('My lesson');
  var first = active.appendSlide('TITLE');
  first.parts[0].range.setText('My lesson');
  first.parts[1].range.setText('Year 9 science');
  var decks = [active];
  var props = { 'dh.key.anthropic': 'demo-key-not-real-0000000000' };

  var SAMPLE_DOC = 'Lesson plan: photosynthesis. Plants need light, water and carbon dioxide to make glucose. Water comes up from the roots; carbon dioxide comes in through the leaves. In the experiment, we count the bubbles of oxygen from pondweed at different distances from a lamp. Closer to the lamp, more bubbles, until it levels off. Key words: chlorophyll, glucose, oxygen.';

  // The demo's pretend AI: groups the notes' sentences into slides. The real one is Claude or OpenAI.
  function pretendDeck(text) {
    var words = function (s, n) { var w = s.replace(/[.:;!?]+$/, '').split(/\s+/); return w.slice(0, n).join(' ') + (w.length > n ? '...' : ''); };
    var sentences = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]?/g) || [];
    sentences = sentences.map(function (s) { return s.trim(); }).filter(Boolean);
    var title = words(sentences.shift() || 'Your deck', 6);
    var slides = [];
    for (var i = 0; i < sentences.length && slides.length < 8; i += 3) {
      var group = sentences.slice(i, i + 3);
      slides.push({ kind: 'bullets', title: words(group[0], 5), right: [], quote: '', by: '',
        bullets: group.map(function (s) { return { text: words(s, 12), sub: false }; }),
        notes: 'In the demo, a pretend AI groups your sentences. With your own key, Claude or OpenAI writes these slides and notes properly.' });
    }
    return { title: title, subtitle: 'Drafted by the demo', slides: slides };
  }

  window.SlidesApp = {
    PredefinedLayout: LAYOUTS, PlaceholderType: PH, ListPreset: enumOf(['DISC_CIRCLE_SQUARE']),
    getActivePresentation: function () { return active; },
    create: function (name) { var d = new Deck(name); d.appendSlide('TITLE'); decks.push(d); return d; },
    getUi: function () { return { createMenu: function () { var m = { addItem: function () { return m; }, addToUi: function () {} }; return m; }, showSidebar: function () {} }; }
  };
  window.HtmlService = { createHtmlOutputFromFile: function () { return { setTitle: function () { return this; } }; } };
  window.PropertiesService = { getUserProperties: function () { return {
    getProperty: function (k) { return Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null; },
    setProperty: function (k, v) { props[k] = String(v); },
    deleteProperty: function (k) { delete props[k]; }
  }; } };
  window.Utilities = { formatDate: function (d) { return d.toISOString().slice(0, 7); } };
  window.DocumentApp = { openById: function () { return { getName: function () { return 'Sample lesson plan'; }, getBody: function () { return { getText: function () { return SAMPLE_DOC; } }; } }; } };
  window.UrlFetchApp = { fetch: function (url, opts) {
    var body = JSON.parse(opts.payload);
    var notes = body.messages[body.messages.length - 1].content.replace(/^[\s\S]*<notes>\n|\n<\/notes>$/g, '');
    var deck = JSON.stringify(pretendDeck(notes));
    var reply = url.indexOf('anthropic') >= 0
      ? { stop_reason: 'end_turn', content: [{ type: 'text', text: deck }] }
      : { choices: [{ finish_reason: 'stop', message: { content: deck } }] };
    return { getResponseCode: function () { return 200; }, getContentText: function () { return JSON.stringify(reply); } };
  } };

  window.DeckhandDemoState = { decks: decks, active: active };
})();
