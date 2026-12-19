/* Live version of the "Re-imagining attach file" side quest: pick files, they tuck in behind the message box
   and come into colour, hover one to see its name and remove it, send and they fly up with your message.
   Photos chosen from the visitor's own device stay in their browser (object URLs) and are never uploaded. */
(function () {
  const root = document.getElementById('attDemo'); if (!root) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUT = 'cubic-bezier(.22, 1, .36, 1)', MAX = 5, PEEK = 34;
  const TILT = [-7, 5, -3, 8, -5];
  const D = 'assets/img/attach/';
  const SAMPLES = [
    { id: 'kayak', name: 'Kayak.jpg', size: '2.4 MB', src: D + 'kayak.webp', kind: 'photo' },
    { id: 'receipt', name: 'Receipt.pdf', size: '84 KB', src: D + 'receipt.svg', kind: 'doc' },
    { id: 'brunch', name: 'Brunch.jpg', size: '1.8 MB', src: D + 'brunch.webp', kind: 'photo' },
    { id: 'aquarium', name: 'Aquarium.jpg', size: '1.1 MB', src: D + 'aquarium.webp', kind: 'photo' },
    { id: 'trip', name: 'Trip plan.pdf', size: '126 KB', src: D + 'trip-plan.svg', kind: 'doc' },
    { id: 'medals', name: 'Race medals.jpg', size: '3.2 MB', src: D + 'race-medals.webp', kind: 'photo' },
    { id: 'forest', name: 'Forest painting.jpg', size: '5.6 MB', src: D + 'forest-painting.webp', kind: 'photo' },
    { id: 'times', name: 'Times Square.jpg', size: '2.9 MB', src: D + 'times-square.webp', kind: 'photo' },
  ];
  const ICON = {
    plus: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true"><path d="M2 2l6 6M8 2 2 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };
  const SIDE = [['Recents', 'clock'], ['Shared', 'users']], FAV = [['Applications', 'grid'], ['Desktop', 'screen'], ['Documents', 'doc'], ['Downloads', 'down']], LOC = [['iCloud Drive', 'cloud'], ['sreesha', 'home'], ['AirDrop', 'drop'], ['Network', 'globe'], ['Trash', 'trash']];
  const glyph = (n) => `<i class="att__ic att__ic--${n}" aria-hidden="true"></i>`;

  root.innerHTML = `
    <div class="att__canvas">
      <p class="att__hint">Press <b>+</b> to attach a file</p>
      <button type="button" class="att__reset" hidden>Start over</button>
      <div class="att__picker" role="dialog" aria-label="Choose files to attach" hidden>
        <aside class="att__side" aria-hidden="true">
          <span class="att__lights"><i></i><i></i><i></i></span>
          ${SIDE.map(([t, i]) => `<span class="att__si">${glyph(i)}${t}</span>`).join('')}
          <span class="att__sh">Favorites</span>
          ${FAV.map(([t, i]) => `<span class="att__si${t === 'Downloads' ? ' is-on' : ''}">${glyph(i)}${t}</span>`).join('')}
          <span class="att__sh">Locations</span>
          ${LOC.map(([t, i]) => `<span class="att__si">${glyph(i)}${t}</span>`).join('')}
        </aside>
        <div class="att__main">
          <div class="att__bar" aria-hidden="true"><span class="att__nav">‹&nbsp;&nbsp;›</span><b>Downloads</b><span class="att__tools"><i></i><i></i><i></i></span></div>
          <div class="att__grid" role="listbox" aria-multiselectable="true" aria-label="Downloads">
            ${SAMPLES.map((f) => `<button type="button" class="att__tile" role="option" aria-selected="false" data-id="${f.id}"><span class="att__thumb"><img src="${f.src}" alt="" class="att__ti--${f.kind}"></span><span class="att__nm">${f.name}</span><span class="att__sz">${f.size}</span></button>`).join('')}
          </div>
          <div class="att__foot">
            <button type="button" class="att__device">Upload from your device</button>
            <span class="att__btns"><button type="button" class="att__cancel">Cancel</button><button type="button" class="att__ok" disabled>Open</button></span>
          </div>
        </div>
      </div>
      <div class="att__composer">
        <div class="att__thread" aria-live="polite"></div>
        <div class="att__files"></div>
        <div class="att__box">
          <input class="att__input" type="text" placeholder="Write a message" aria-label="Message" autocomplete="off" maxlength="60">
          <div class="att__row">
            <button type="button" class="att__plus" aria-label="Attach files" aria-expanded="false">${ICON.plus}</button>
            <button type="button" class="att__send" disabled>Send</button>
          </div>
        </div>
      </div>
    </div>
    <input class="att__pick" type="file" accept="image/*" multiple hidden>`;

  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const canvas = $('.att__canvas'), picker = $('.att__picker'), plus = $('.att__plus'), send = $('.att__send'), input = $('.att__input');
  const filesEl = $('.att__files'), thread = $('.att__thread'), ok = $('.att__ok'), hint = $('.att__hint'), reset = $('.att__reset'), pick = $('.att__pick');
  let attached = [], chosen = new Set(), k = 1, uid = 0;

  /* ---------- the canvas is drawn at a fixed size and scaled to fit its frame ---------- */
  const layout = () => {
    const w = root.clientWidth; if (!w) return;
    const narrow = w < 600, W = narrow ? 460 : 906, H = 664;
    root.classList.toggle('is-narrow', narrow);
    k = w / W; canvas.style.width = `${W}px`; canvas.style.transform = `scale(${k})`; root.style.height = `${H * k}px`;
  };
  new ResizeObserver(layout).observe(root);
  root.closest('dialog')?.addEventListener('qpop:open', layout);
  layout();

  const fly = (el, from, opts = {}) => {   // FLIP: start where `from` is on screen, end where el sits now
    if (reduce || !from) return null;
    const to = el.getBoundingClientRect();
    const s = from.width / Math.max(1, to.width), dx = (from.left - to.left) / k, dy = (from.top - to.top) / k;
    return el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(0deg)`, opacity: opts.fade ?? 1 }, { transform: getComputedStyle(el).transform === 'none' ? 'none' : getComputedStyle(el).transform, opacity: 1 }],
      { duration: opts.ms || 650, delay: opts.delay || 0, easing: OUT, fill: 'backwards' });
  };

  /* ---------- the tucked-in files ---------- */
  const fileEl = (f, cls = 'att__f') => {
    const el = document.createElement('div');
    el.className = `${cls} att__f--${f.kind}`; el.dataset.uid = f.uid;
    el.innerHTML = `<img src="${f.src}" alt="">`;
    return el;
  };
  const place = () => {
    attached.forEach((f, i) => {
      f.el.style.left = `${i * 26}px`; f.el.style.zIndex = String(MAX - i);
      f.el.style.setProperty('--tilt', `${TILT[i % TILT.length]}deg`);
    });
    send.disabled = !attached.length && !input.value.trim();
    $$('.att__tile').forEach((t) => {
      const on = attached.some((f) => f.id === t.dataset.id);
      t.classList.toggle('is-attached', on); t.disabled = on;
      t.title = on ? 'Already attached' : '';
    });
  };
  const attach = (list, from) => {
    list.slice(0, MAX - attached.length).forEach((src, n) => {
      const f = { ...src, uid: ++uid };
      f.el = fileEl(f);
      f.el.tabIndex = 0; f.el.setAttribute('role', 'group'); f.el.setAttribute('aria-label', `${f.name}, attached`);
      f.el.insertAdjacentHTML('beforeend', `<span class="att__tag" aria-hidden="true">${f.name.replace(/</g, '&lt;')}</span><button type="button" class="att__x" aria-label="Remove ${f.name.replace(/"/g, '&quot;')}">${ICON.x}</button>`);
      f.el.querySelector('.att__x').addEventListener('click', (e) => { e.stopPropagation(); remove(f); });
      f.el.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(f); } });
      filesEl.append(f.el); attached.push(f);
      place();
      fly(f.el, from(f, n), { ms: 720, delay: n * 90 });
      setTimeout(() => f.el.classList.add('is-ready'), reduce ? 0 : 700 + n * 90);   // gray until it's ready to send
    });
    place();
  };
  const remove = (f) => {
    attached = attached.filter((x) => x !== f);
    const out = reduce ? null : f.el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-14px) scale(.7)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    const go = () => { f.el.remove(); if (f.blob) URL.revokeObjectURL(f.src); };
    out ? out.finished.then(go) : go();
    place(); plus.focus({ preventScroll: true });
  };

  /* ---------- the file picker ---------- */
  const openPicker = () => {
    chosen.clear(); $$('.att__tile').forEach((t) => t.setAttribute('aria-selected', 'false')); ok.disabled = true;
    picker.hidden = false; plus.setAttribute('aria-expanded', 'true'); plus.classList.add('is-open'); plus.setAttribute('aria-label', 'Close file picker');
    hint.classList.add('is-gone');
    if (!reduce) picker.animate([{ opacity: 0, transform: 'translateY(-14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: OUT });
    ($('.att__tile:not(:disabled)') || $('.att__cancel')).focus({ preventScroll: true });
  };
  const closePicker = (thenFocus = true) => {
    if (picker.hidden) return;
    plus.setAttribute('aria-expanded', 'false'); plus.classList.remove('is-open'); plus.setAttribute('aria-label', 'Attach files');
    const done = () => { picker.hidden = true; };
    if (reduce) done(); else picker.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px) scale(.98)' }], { duration: 220, easing: 'ease-in' }).finished.then(done);
    if (thenFocus) plus.focus({ preventScroll: true });
  };
  plus.addEventListener('click', () => (picker.hidden ? openPicker() : closePicker()));
  $$('.att__tile').forEach((t) => t.addEventListener('click', () => {
    const id = t.dataset.id;
    if (chosen.has(id)) chosen.delete(id); else if (chosen.size < MAX - attached.length) chosen.add(id);
    t.setAttribute('aria-selected', String(chosen.has(id))); ok.disabled = !chosen.size;
  }));
  $$('.att__tile').forEach((t) => t.addEventListener('dblclick', () => { if (!t.disabled) { chosen.add(t.dataset.id); ok.click(); } }));
  $('.att__cancel').addEventListener('click', () => closePicker());
  ok.addEventListener('click', () => {
    const list = SAMPLES.filter((f) => chosen.has(f.id));
    const rects = Object.fromEntries(list.map((f) => [f.id, root.querySelector(`.att__tile[data-id="${f.id}"] img`).getBoundingClientRect()]));
    closePicker(false);
    attach(list, (f) => rects[f.id]);
    input.focus({ preventScroll: true });
  });
  $('.att__device').addEventListener('click', () => pick.click());
  pick.addEventListener('change', () => {
    const from = $('.att__device').getBoundingClientRect();
    const list = [...pick.files].filter((f) => f.type.startsWith('image/')).map((f) => ({ id: `you-${++uid}`, name: f.name, src: URL.createObjectURL(f), kind: 'photo', blob: true }));
    pick.value = ''; closePicker(false);
    if (list.length) attach(list, () => from);
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !picker.hidden) { e.preventDefault(); e.stopPropagation(); closePicker(); } });
  root.addEventListener('pointerdown', (e) => { if (!picker.hidden && !picker.contains(e.target) && !plus.contains(e.target)) closePicker(false); });

  /* ---------- sending ---------- */
  input.addEventListener('input', place);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!send.disabled) send.click(); } });
  send.addEventListener('click', () => {
    const text = input.value.trim(), list = attached.slice();
    if (!text && !list.length) return;
    const msg = document.createElement('div'); msg.className = 'att__msg';
    let row = null;
    if (list.length) { row = document.createElement('div'); row.className = 'att__mfiles'; msg.append(row); }
    const copies = list.map((f, i) => {
      const c = fileEl(f, 'att__mf'); c.style.setProperty('--tilt', `${TILT[(i + 2) % TILT.length] / 2}deg`); c.style.zIndex = String(i + 1);
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', f.name); row.append(c); return c;
    });
    let bubble = null;
    if (text) { bubble = document.createElement('p'); bubble.className = 'att__bubble'; bubble.textContent = text; msg.append(bubble); }
    const fromFiles = list.map((f) => f.el.getBoundingClientRect()), fromText = input.getBoundingClientRect();
    thread.append(msg);
    const old = [...thread.children].slice(0, -2);   // keep the last two messages
    old.forEach((m) => { if (reduce) m.remove(); else m.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 300, fill: 'forwards' }).finished.then(() => m.remove()); });
    list.forEach((f) => f.el.remove()); attached = [];
    copies.forEach((c, i) => fly(c, fromFiles[i], { ms: 760, delay: i * 60 }));
    if (bubble) {
      const r = bubble.getBoundingClientRect();
      if (!reduce) bubble.animate([{ transform: `translate(${(fromText.left - r.left) / k}px, ${(fromText.top - r.top) / k}px)`, opacity: .2, transformOrigin: '0 0' }, { transform: 'none', opacity: 1 }], { duration: 640, delay: list.length ? 120 : 0, easing: OUT, fill: 'backwards' });
    }
    input.value = ''; place(); reset.hidden = false; input.focus({ preventScroll: true });
  });
  reset.addEventListener('click', () => {
    attached.forEach((f) => f.el.remove()); attached = []; thread.replaceChildren(); input.value = ''; closePicker(false);
    hint.classList.remove('is-gone'); reset.hidden = true; place(); plus.focus({ preventScroll: true });
  });
  place();
})();
