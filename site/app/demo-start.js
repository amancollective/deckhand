/* Connects the real sidebar (in the frame) to the real Deckhand code (code.js) and draws the pretend deck. */
(function () {
  'use strict';
  var st = window.DeckhandDemoState;
  var shown = st.active;
  var current = 0;
  var $ = function (id) { return document.getElementById(id); };

  try {
    if (!localStorage.getItem('deckhand.text.outline')) {
      localStorage.setItem('deckhand.text.outline', [
        'Photosynthesis | Year 9 science',
        'What plants need',
        '- Light',
        '- Water',
        '  - up from the roots',
        '- Carbon dioxide',
        'Notes: Ask what would happen to a plant kept in a cupboard.',
        'The experiment',
        'Light and rate',
        '- More light, more bubbles',
        '- Then it levels off',
        '> Plants make food from sunlight',
        'Leaf vs. root',
        '- Leaf',
        '  - catches light',
        '|',
        '- Root',
        '  - takes in water'
      ].join('\n'));
    }
    if (!localStorage.getItem('deckhand.text.notes')) {
      localStorage.setItem('deckhand.text.notes', 'Photosynthesis for Year 9. Plants need light, water and carbon dioxide. Water comes up from the roots. Carbon dioxide comes in through the leaves. We count oxygen bubbles from pondweed near a lamp. Closer means more bubbles, until it levels off. Leaves catch light; roots take in water.');
    }
  } catch (e) { /* storage may be off: the sidebar still works */ }

  window.DeckhandDemo = {
    call: function (name, args) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try {
            var allowed = ['getState', 'saveSettings', 'draftOutline', 'buildSlides'];
            if (allowed.indexOf(name) < 0) throw new Error('Not part of the demo.');
            var before = st.decks.length;
            var out = window[name].apply(null, args);
            if (name === 'buildSlides') {
              shown = st.decks.length > before ? st.decks[st.decks.length - 1] : st.active;
              current = Math.max(0, shown.slides.length - out.count);
              render();
            }
            resolve(JSON.parse(JSON.stringify(out)));
          } catch (e) { reject(new Error(e.message)); }
        }, name === 'draftOutline' && args[0] && args[0].mode !== 'outline' ? 900 : 250);
      });
    }
  };

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

  function paras(shape) { return shape.range.paras.filter(function (p) { return p.text.trim(); }); }

  function list(shape) {
    var ul = el('ul');
    paras(shape).forEach(function (p) { ul.appendChild(el('li', p.level ? 'sub' : '', p.text)); });
    return ul;
  }

  function draw(slide) {
    var box = el('div', 'slide');
    var parts = slide.getPlaceholders().concat(slide.boxes.filter(function (b) { return !b.removed; }));
    var title = parts.filter(function (p) { return p.type === 'TITLE' || p.type === 'CENTERED_TITLE'; })[0];
    var bodies = parts.filter(function (p) { return p.type === 'BODY'; }).sort(function (a, b) { return a.left - b.left; });
    var sub = parts.filter(function (p) { return p.type === 'SUBTITLE'; })[0];
    var free = parts.filter(function (p) { return !p.type; });
    var kind = { TITLE: 'title', SECTION_HEADER: 'section', MAIN_POINT: 'main' }[slide.layout] || 'points';
    box.classList.add(kind);
    if (title) box.appendChild(el('div', 't', title.range.asString()));
    if (sub) box.appendChild(el('div', 'st', sub.range.asString()));
    if (bodies.length === 2) {
      var two = el('div', 'two');
      two.appendChild(list(bodies[0])); two.appendChild(list(bodies[1]));
      box.appendChild(two);
    } else if (bodies.length === 1 && kind === 'points') {
      box.appendChild(list(bodies[0]));
    }
    free.forEach(function (f, i) {
      if (!title && i === 0) box.appendChild(el('div', 't', f.range.asString()));
      else box.appendChild(list(f));
    });
    if (!box.children.length) { box.classList.add('empty'); box.textContent = 'Empty slide'; }
    return box;
  }

  function render() {
    $('deck-name').textContent = shown.name;
    var tabs = $('deck-tabs');
    tabs.replaceChildren();
    if (st.decks.length > 1) {
      st.decks.forEach(function (d) {
        var b = el('button', '', d === st.active ? 'This deck' : 'New: ' + d.name);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(d === shown));
        b.addEventListener('click', function () { shown = d; current = 0; render(); });
        tabs.appendChild(b);
      });
    }
    var thumbs = $('thumbs');
    thumbs.replaceChildren();
    if (current >= shown.slides.length) current = Math.max(0, shown.slides.length - 1);
    shown.slides.forEach(function (s, i) {
      var li = el('li');
      li.appendChild(el('span', 'n', String(i + 1)));
      var b = el('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      if (i === current) b.setAttribute('aria-current', 'true');
      b.appendChild(draw(s));
      b.addEventListener('click', function () { current = i; render(); });
      li.appendChild(b);
      thumbs.appendChild(li);
    });
    var stage = $('stage');
    var s = shown.slides[current];
    var next = s ? draw(s) : el('div', 'slide empty', 'No slides yet');
    next.id = 'stage';
    next.setAttribute('aria-live', 'polite');
    stage.replaceWith(next);
    $('stage-notes').textContent = s && s.notes.asString() ? s.notes.asString() : 'None';
  }

  render();
  // Load the sidebar only now, so the demo is ready for its first call.
  $('sidebar').src = 'sidebar.html';
})();
