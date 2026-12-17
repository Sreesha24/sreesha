/* Interactions library: the interactions, then the page around them. */
{
const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/* Tiles enlarge their demo with --z. Pointer distances are divided by it. */
const zoom = el => +getComputedStyle(el).getPropertyValue('--z') || 1;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* One spring for everything. speed: how quick. damping: 1 stops dead, lower overshoots. It can be redirected at any moment. */
const spring = (x, draw, speed = 18, damping = .72) => {
  let frame = 0, last = 0;
  const s = { x, v: 0, goal: x,
    to(goal) { s.goal = goal; if (calm.matches) return s.set(goal); if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } },
    set(x) { cancelAnimationFrame(frame); frame = 0; s.x = s.goal = x; s.v = 0; draw(x, 0); } };
  const tick = now => {
    let time = Math.min(.04, (now - last) / 1000); last = now;
    for (; time > 0; time -= 1 / 240) { const dt = Math.min(time, 1 / 240); s.v += ((s.goal - s.x) * speed * speed - 2 * damping * speed * s.v) * dt; s.x += s.v * dt; }
    const size = Math.max(1, Math.abs(s.goal)) / 1000;
    if (Math.abs(s.goal - s.x) < size && Math.abs(s.v) < size * 10) { frame = 0; s.x = s.goal; s.v = 0; } else frame = requestAnimationFrame(tick);
    draw(s.x, s.v);
  };
  return s;
};
/* Roll a number up or down to its next value */
const roll = (box, text, way) => {
  const old = box.lastElementChild, next = document.createElement('span');
  while (box.children.length > 1) box.firstElementChild.remove();
  next.textContent = text; box.append(next);
  if (calm.matches || !old) { old?.remove(); return; }
  const t = { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' };
  old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-way * 80}%)`, opacity: 0 }], t).onfinish = () => old.remove();
  next.animate([{ transform: `translateY(${way * 80}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], t);
};
const line = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icons = { tick: '<path d="m5 12.500 5 5L19.500 7"/>', box: '<rect x="3.500" y="4" width="17" height="5" rx="1.500"/><path d="M5 9v9.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V9M10 13h4"/>', bin: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 13.500h10l1-13.500"/>' };
const badge = (c, inside) => `<svg viewBox="0 0 42 42" aria-hidden="true"><rect width="42" height="42" rx="10.500" fill="${c}"/>${inside}</svg>`;

const items = [
{ group: 'Payments', slug: 'flip-card', name: 'Flip card', text: 'Your card fills in as you type, then turns over for the security code.', words: 'credit checkout bank',
  html: FLIP.html,
  init(box, small) {
    const form = $('form', box), el = form.elements;
    for (const n of ['number', 'expiry', 'code']) { el[n].autocomplete = 'off'; el[n].id = 'card-' + n; }
    if (small) form.classList.add('small');
    FLIP.init(form);
    form.addEventListener('pay', async () => { await wait(1100); form.paid(); await wait(2600); if (form.isConnected) form.reset(); });
    if (!small || calm.matches) return;
    // Plays once when it comes into view. Touching it takes over.
    let mine = true;
    for (const n of ['pointerdown', 'focusin']) form.addEventListener(n, () => { if (mine) { mine = false; form.reset(); } }, { once: true, capture: true });
    const type = async (name, text) => { for (const ch of text) { if (!mine || !form.isConnected) return; el[name].value += ch; el[name].dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' })); await wait(70); } };
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      await wait(700); await type('number', '4242424242424242'); await type('expiry', '0829'); await wait(250);
      if (!mine) return; form.turn('back'); await wait(650); await type('code', '317'); await wait(1300);
      if (mine) { mine = false; form.turn('front'); }
    }, { threshold: .6 });
    io.observe(form);
  } },

{ group: 'Payments', slug: 'slide-to-pay', name: 'Slide to pay', text: 'A deliberate slide, so nobody pays by accident.', words: 'confirm swipe unlock',
  html: `<div class="i"><div class="i-slide"><span>Slide to pay</span><b></b><em role="status"></em><button aria-label="Slide to pay. Press Enter to confirm">${line('<path d="M5 12h13M12.500 6.500 18 12l-5.500 5.500"/>', 2.2).replace('<svg', '<svg class="go"')}${line(icons.tick, 2.6).replace('<svg', '<svg class="ok"')}</button></div></div>`,
  init(box) {
    const track = $('.i-slide', box), knob = $('button', track), fill = $('b', track), hint = $('span', track), say = $('em', track);
    let from = null, busy = false;
    const max = () => track.clientWidth - 68;
    const x = spring(0, v => { knob.style.transform = `translateX(${v}px)`; fill.style.width = Math.max(0, v + 68) + 'px'; fill.style.opacity = clamp(v / 24); hint.style.opacity = 1 - clamp(v / max() * 1.8); }, 20, .62);
    const pay = async () => {
      if (busy) return; busy = true; from = null;
      x.to(max()); track.classList.add('done'); say.textContent = 'Paid';
      await wait(2200); track.classList.remove('done'); say.textContent = ''; x.to(0); busy = false;
    };
    knob.addEventListener('pointerdown', e => { if (busy) return; from = e.clientX / zoom(track) - x.x; knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', e => { if (from === null) return; const v = e.clientX / zoom(track) - from; x.set(v < 0 ? v * .15 : Math.min(v, max())); if (v >= max()) pay(); });
    const drop = () => { if (from === null) return; from = null; x.x > max() * .85 ? pay() : x.to(0); };
    knob.addEventListener('pointerup', drop); knob.addEventListener('pointercancel', drop);
    knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pay(); } });
    x.set(0);
  } },

{ group: 'Buttons', slug: 'download', name: 'Download', text: 'One button that becomes its own progress ring.', words: 'get app progress loading install',
  html: `<div class="i"><div class="i-app i-white">${badge('#fdf0d9', '<circle cx="21" cy="21" r="7" fill="#b86e00"/><path d="M21 7v4M21 31v4M7 21h4M31 21h4M11.100 11.100l2.800 2.800M28.100 28.100l2.800 2.800M11.100 30.900l2.800-2.800M28.100 13.900l2.800-2.800" stroke="#b86e00" stroke-width="2.600" stroke-linecap="round"/>')}<p>Daybreak<small>Weather</small></p><button class="i-get" data-s="get" aria-label="Get Daybreak"><span class="a">Get</span><span class="b"><svg viewBox="0 0 36 36" fill="none" stroke-width="3"><circle cx="18" cy="18" r="15" stroke="#d9d9de"/><circle class="p" cx="18" cy="18" r="15" stroke="#111111" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/><rect x="13" y="13" width="10" height="10" rx="2.500" fill="#111111"/></svg></span><span class="c">Open</span></button></div></div>`,
  init(box) {
    const b = $('.i-get', box), ring = $('.p', b); let f = 0;
    const w = spring(76, v => b.style.width = v + 'px', 20, .62);
    const show = (s, label) => { b.dataset.s = s; b.setAttribute('aria-label', label); w.to({ get: 76, load: 36, open: 84 }[s]); };
    b.addEventListener('click', () => {
      cancelAnimationFrame(f);
      if (b.dataset.s !== 'get') return show('get', 'Get Daybreak');
      show('load', 'Downloading. Press to stop');
      const began = performance.now();
      const tick = now => {
        const t = clamp((now - began - 250) / 2200), p = t < .4 ? t * 1.3 : t < .6 ? .52 + (t - .4) * .4 : .6 + (t - .6);
        ring.style.strokeDashoffset = 100 - p * 100;
        if (t < 1) f = requestAnimationFrame(tick); else show('open', 'Open Daybreak');
      };
      f = requestAnimationFrame(tick);
    });
  } },

{ group: 'Buttons', slug: 'hold-to-delete', name: 'Hold to delete', text: 'Press and hold to be sure. Let go early and nothing happens.', words: 'remove confirm danger',
  html: `<div class="i"><button class="i-hold"><span>${line(icons.bin)}<b style="font-weight:500">Hold to delete</b></span><span class="over" aria-hidden="true">${line(icons.bin)}<b style="font-weight:500">Hold to delete</b></span></button></div>`,
  init(box) {
    const b = $('.i-hold', box), words = $$('b', b); let timer = 0;
    const say = t => words.forEach(w => w.textContent = t);
    const start = () => {
      if (b.classList.contains('done') || b.classList.contains('on')) return;
      b.classList.add('on');
      timer = setTimeout(async () => {
        b.classList.remove('on'); b.classList.add('done'); say('Deleted');
        if (!calm.matches) b.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.06)' }, { transform: 'scale(.99)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        await wait(1600); b.classList.remove('done'); say('Hold to delete');
      }, 1100);
    };
    const stop = () => { clearTimeout(timer); b.classList.remove('on'); };
    b.addEventListener('pointerdown', e => { if (!e.button) start(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(n => b.addEventListener(n, () => { if (b.classList.contains('on')) stop(); }));
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } });
    b.addEventListener('keyup', () => { if (b.classList.contains('on')) stop(); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  } },

{ group: 'Buttons', slug: 'heart', name: 'Heart', text: 'A like with a small heartbeat.', words: 'like favourite love',
  html: `<div class="i"><button class="i-heart" aria-pressed="false" aria-label="Like"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linejoin="round" d="M12 20.300C5.600 15.900 3 12.600 3 9a4.800 4.800 0 0 1 9-2.300A4.800 4.800 0 0 1 21 9c0 3.600-2.600 6.900-9 11.300Z"/></svg></i><span class="i-roll"><span>128</span></span></button></div>`,
  init(box) {
    const b = $('.i-heart', box), heart = $('i', b), num = $('.i-roll', b);
    const size = spring(1, v => $('svg', heart).style.transform = `scale(${v})`, 20, .32);
    b.addEventListener('pointerdown', () => size.to(.78));
    ['pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => size.to(1)));
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); roll(num, on ? 129 : 128, on ? 1 : -1);
      if (on) size.v = 9; size.to(1);
      if (!on || calm.matches) return;
      for (let i = 0; i < 7; i++) {
        const d = document.createElement('u'), a = `rotate(${i * 51.400 + 12}deg)`; heart.append(d);
        d.animate([{ transform: `${a} translateY(-16px) scale(.6)`, opacity: 1 }, { transform: `${a} translateY(-31px) scale(1)`, opacity: 1, offset: .55 }, { transform: `${a} translateY(-35px) scale(.2)`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => d.remove();
      }
    });
  } },

{ group: 'Controls', slug: 'tooltip', name: 'Tooltip', text: 'One label glides from tool to tool, and its arrow always gets there first.', words: 'hint label toolbar shortcut hover design tools',
  html: `<div class="i"><div class="i-tip"><div class="tip" aria-hidden="true"><div class="box"><s></s><div class="words"></div></div></div><div class="bar" role="toolbar" aria-label="Design tools"><i></i>${[['Move', 'V', '<path d="m5 4.500 14.500 5.700-6.200 2.600-2.600 6.200z"/>'], ['Frame', 'F', '<path d="M8 3.500v17M16 3.500v17M3.500 8h17M3.500 16h17"/>'], ['Pen', 'P', '<path d="M4 4l2.600 10.200 5.600 3.300 5.300-5.300-3.300-5.600zM4 4l6.400 6.400"/><circle cx="11.600" cy="11.600" r="1.600"/><path d="m13.600 19.200 5.600-5.600 1.800 1.800-5.600 5.600z"/>'], ['Text', 'T', '<path d="M5 7.500V5h14v2.500M12 5v14M9.500 19h5"/>'], ['Comment', 'C', '<path d="M12 4a8 8 0 1 1-3.700 15.100L4 20l1-4.100A8 8 0 0 1 12 4Z"/>']].map((t, i) => `<button type="button" aria-label="${t[0]}" aria-keyshortcuts="${t[1]}" aria-pressed="${i === 2}" tabindex="${i === 2 ? 0 : -1}" data-key="${t[1]}">${line(t[2], 1.7)}</button>`).join('')}</div></div></div>`,
  init(box) {
    const root = $('.i-tip', box), bar = $('.bar', root), glow = $('i', bar), tip = $('.tip', root), bubble = $('.box', tip), arrow = $('s', tip), words = $('.words', tip), tools = $$('button', bar);
    let at = -1, shown = false, closed = 0, timer = 0, inside = false;
    // Three springs at different speeds: the arrow leads, the label follows and leans into the move.
    const draw = () => {
      const half = w.x / 2, left = clamp(x.x - half, -10, root.clientWidth + 10 - w.x), tail = clamp(a.x - left, 17, w.x - 17);
      tip.style.transform = `translateX(${left}px)`;
      bubble.style.width = w.x + 'px';
      bubble.style.transformOrigin = `${tail}px calc(100% + 8px)`;
      bubble.style.rotate = clamp(x.v * .006, -7, 7) + 'deg';
      arrow.style.transform = `translateX(${tail}px) rotate(45deg)`;
    };
    const x = spring(0, () => draw(), 17, .66), w = spring(90, () => draw(), 20, .74), a = spring(0, () => draw(), 27, .8);
    const g = spring(0, v => glow.style.transform = `translateX(${v}px)`, 25, .78);
    const mid = i => tools[i].offsetLeft + tools[i].offsetWidth / 2;
    const write = (i, way) => {
      const old = words.lastElementChild, next = document.createElement('span');
      while (words.children.length > 1) words.firstElementChild.remove();
      next.innerHTML = `${tools[i].ariaLabel}<kbd>${tools[i].dataset.key}</kbd>`;
      words.append(next);
      if (!old) return next.offsetWidth;
      if (!way || calm.matches) { old.remove(); return next.offsetWidth; }
      const t = { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' };
      old.animate([{ transform: 'none', opacity: 1, filter: 'none' }, { transform: `translateX(${-way * 22}px)`, opacity: 0, filter: 'blur(3px)' }], { ...t, duration: 150 }).onfinish = () => old.remove();
      next.animate([{ transform: `translateX(${way * 22}px)`, opacity: 0, filter: 'blur(3px)' }, { transform: 'none', opacity: 1, filter: 'none' }], t);
      return next.offsetWidth;
    };
    const show = i => {
      clearTimeout(timer);
      const glide = shown || performance.now() - closed < 250, from = at;
      if (i !== at || !shown) {
        const wide = write(i, glide && from !== i ? Math.sign(i - from) : 0);
        for (const [s, to] of [[x, mid(i)], [a, mid(i)], [w, wide], [g, tools[i].offsetLeft]]) glide ? s.to(to) : s.set(to);
      }
      at = i; shown = true; root.classList.add('on');
      tools.forEach((t, n) => t.classList.toggle('hot', n === i));
    };
    const hide = () => { clearTimeout(timer); if (!shown) return; shown = false; closed = performance.now(); root.classList.remove('on'); tools.forEach(t => t.classList.remove('hot')); };
    // The first label waits a beat. After that they change at once.
    const ask = i => { clearTimeout(timer); if (shown || performance.now() - closed < 250) show(i); else timer = setTimeout(show, 180, i); };
    const pick = i => {
      tools.forEach((t, n) => { t.setAttribute('aria-pressed', n === i); t.tabIndex = n === i ? 0 : -1; });
      if (calm.matches) return;
      $('svg', tools[i]).animate([{ transform: 'scale(.78)' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' });
      if (shown && at === i) $('kbd', words.lastElementChild).animate([{ transform: 'none' }, { transform: 'translateY(2px) scale(.88)', background: '#c8f7c5' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    };
    tools.forEach((t, i) => {
      t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ask(i); });
      t.addEventListener('click', e => { if (e.detail && !matchMedia('(hover: hover)').matches) { show(i); timer = setTimeout(hide, 1600); } pick(i); });
      t.addEventListener('focus', () => { if (t.matches(':focus-visible')) show(i); });
    });
    root.addEventListener('pointerenter', () => inside = true);
    root.addEventListener('pointerleave', e => { inside = false; if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(hide, 90); } });
    bar.addEventListener('focusout', e => { if (!bar.contains(e.relatedTarget) && !inside) hide(); });
    bar.addEventListener('keydown', e => {
      const now = tools.indexOf(document.activeElement), to = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: 4 }[e.key];
      if (e.key === 'Escape') return hide();
      if (to === undefined || now < 0) return;
      e.preventDefault(); const i = (to + 5) % 5;
      tools.forEach((t, n) => t.tabIndex = n === i ? 0 : -1); tools[i].focus(); show(i);
    });
    // The shortcuts on the labels work while you are on the toolbar.
    const typed = e => {
      if (!root.isConnected) return removeEventListener('keydown', typed);
      if (e.metaKey || e.ctrlKey || e.altKey || !(inside || bar.contains(document.activeElement)) || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const i = tools.findIndex(t => t.dataset.key === e.key.toUpperCase());
      if (i >= 0) { show(i); pick(i); }
    };
    addEventListener('keydown', typed);
    // It starts open, so the label is there to see before anyone hovers.
    const rest = () => { if (at < 0) return show(1); const wide = words.lastElementChild.offsetWidth; x.set(mid(at)); a.set(mid(at)); w.set(wide); g.set(tools[at].offsetLeft); };
    new ResizeObserver(rest).observe(root); document.fonts?.ready.then(rest);
  } },

{ group: 'Controls', slug: 'switch', name: 'Switch', text: 'The knob stretches as it travels, like a drop of water.', words: 'toggle on off settings',
  html: `<div class="i"><div class="i-row i-white">Quiet hours<button class="i-switch" role="switch" aria-checked="false" aria-label="Quiet hours"><i></i></button></div></div>`,
  init(box) {
    const b = $('.i-switch', box), knob = $('i', b); let wide = 0;
    const draw = () => { const stretch = wide + Math.min(12, Math.abs(x.v) * .9), w = 36 + stretch; knob.style.width = w + 'px'; knob.style.transform = `translateX(${x.x * (62 - w)}px)`; };
    const x = spring(0, () => draw(), 17, .68), press = spring(0, v => { wide = v; draw(); }, 24, .8);
    b.addEventListener('pointerdown', () => press.to(8));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => press.to(0)));
    b.addEventListener('click', () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); x.to(+on); });
  } },

{ group: 'Controls', slug: 'segments', name: 'Segments', text: 'The front edge leaves first and the back edge catches up.', words: 'tabs segmented control picker',
  html: `<div class="i"><div class="i-seg" role="radiogroup" aria-label="Range"><i></i>${['Day', 'Week', 'Month', 'Year'].map((t, i) => `<label><input type="radio" value="${i}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div></div>`,
  init(box, small) {
    const root = $('.i-seg', box), pill = $('i', root), all = $$('input', root);
    all.forEach((r, i) => { r.name = 'range-' + (small ? 'a' : 'b'); r.id = r.name + i; });
    let now = 0, down = false;
    const draw = () => { pill.style.transform = `translateX(${l.x}px)`; pill.style.width = Math.max(20, r.x - l.x) + 'px'; };
    const l = spring(4, () => draw(), 20, .74), r = spring(80, () => draw(), 20, .74);
    const edge = i => 4 + i * (root.clientWidth - 8) / 4;
    const go = i => {
      if (i === now) return;
      const right = i > now; now = i; all[i].checked = true;
      // The trailing edge starts a moment later, which stretches the pill.
      (right ? r : l).to(edge(right ? i + 1 : i));
      setTimeout(() => { l.to(edge(now)); r.to(edge(now + 1)); }, calm.matches ? 0 : 70);
    };
    root.addEventListener('change', e => go(+e.target.value));
    const at = e => { const b = root.getBoundingClientRect(); return clamp(Math.floor((e.clientX - b.left) / b.width * 4), 0, 3); };
    root.addEventListener('pointerdown', () => down = true);
    root.addEventListener('pointermove', e => { if (down && e.buttons) go(at(e)); else down = false; });
    new ResizeObserver(() => { l.set(edge(now)); r.set(edge(now + 1)); }).observe(root);
  } },

{ group: 'Controls', slug: 'stepper', name: 'Stepper', text: 'Numbers roll the way you count, and nudge back at the limit.', words: 'quantity number plus minus',
  html: `<div class="i"><div class="i-step i-white" role="group" aria-label="Guests"><button aria-label="Fewer guests">${line('<path d="M5 12h14"/>', 2.4)}</button><output><span class="i-roll"><span>2</span></span></output><button aria-label="More guests">${line('<path d="M5 12h14M12 5v14"/>', 2.4)}</button></div></div>`,
  init(box) {
    const root = $('.i-step', box), num = $('.i-roll', root); let n = 2;
    const x = spring(0, v => root.style.transform = `translateX(${v}px)`, 22, .35);
    $$('button', root).forEach((b, i) => b.addEventListener('click', () => {
      const way = i ? 1 : -1, next = n + way;
      if (next < 0 || next > 9) { x.v = way * 260; x.to(0); return; }
      n = next; roll(num, n, way);
    }));
  } },

{ group: 'Controls', slug: 'volume', name: 'Volume', text: 'Drag past the end and the bar stretches, then snaps back.', words: 'slider brightness sound',
  html: `<div class="i"><div class="i-vol" role="slider" tabindex="0" aria-label="Volume" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"><b></b>${line('<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="currentColor"/><path d="M15 9.500a3.500 3.500 0 0 1 0 5"/><path d="M17.500 7a7 7 0 0 1 0 10"/>')}</div></div>`,
  init(box) {
    const root = $('.i-vol', box), bar = $('b', root), waves = $$('path', root).slice(1);
    let from = null, want = .6;
    const level = spring(.6, v => { bar.style.transform = `scaleY(${clamp(v)})`; waves[0].style.opacity = v > .05 ? 1 : .15; waves[1].style.opacity = v > .55 ? 1 : .15; }, 22, .9);
    const pull = spring(0, v => { const a = Math.abs(v); root.style.transformOrigin = v > 0 ? '50% 100%' : '50% 0'; root.style.transform = `scale(${1 - a * .5}, ${1 + a})`; }, 20, .45);
    const tell = () => root.setAttribute('aria-valuenow', Math.round(want * 100));
    root.addEventListener('pointerdown', e => { from = [e.clientY, want]; root.setPointerCapture(e.pointerId); });
    root.addEventListener('pointermove', e => {
      if (!from) return;
      const raw = from[1] + (from[0] - e.clientY) / zoom(root) / 220; want = clamp(raw); level.set(want); tell();
      const over = raw - want; if (!calm.matches) pull.set(Math.sign(over) * .16 * (1 - 1 / (1 + Math.abs(over) * 1.4)));
    });
    ['pointerup', 'pointercancel'].forEach(n => root.addEventListener(n, () => { from = null; pull.to(0); }));
    root.addEventListener('keydown', e => {
      const to = { ArrowUp: want + .1, ArrowRight: want + .1, ArrowDown: want - .1, ArrowLeft: want - .1, Home: 0, End: 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); want = clamp(to); level.to(want); tell();
      if (Math.abs(to - want) > .001) { pull.v = to > 1 ? 1.2 : -1.2; pull.to(0); }
    });
    level.set(.6); tell();
  } },

{ group: 'Lists & Alerts', slug: 'swipe-to-archive', name: 'Swipe to archive', text: 'The icon swells when you have pulled far enough to let go.', words: 'mail inbox list delete message',
  html: `<div class="i"><div class="i-mail i-white"><ul aria-label="Inbox">${[['Maya Ortiz', 'Dinner on Friday?'], ['Northline Rail', 'Your ticket to Leeds'], ['Studio Fern', 'Plants are ready to collect']].map(m => `<li tabindex="0" aria-label="${m[0]}, ${m[1]} Press Delete to archive">${line(icons.box)}<div>${m[0]}<small>${m[1]}</small></div></li>`).join('')}</ul></div><button class="i-undo">Undo</button></div>`,
  init(box) {
    const undo = $('.i-undo', box), gone = [];
    const t = { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' };
    $$('li', box).forEach(li => {
      const face = $('div', li); let from = null, live = false, dead = false;
      const x = spring(0, v => { face.style.transform = `translateX(${v}px)`; li.style.background = v < -.5 ? '#111111' : ''; }, 20, .78);
      const file = async () => {
        if (dead) return; dead = true;
        x.to(-li.clientWidth - 10); await wait(calm.matches ? 0 : 190);
        const next = li.nextElementSibling || li.previousElementSibling, had = document.activeElement === li;
        await li.animate([{ height: li.offsetHeight + 'px' }, { height: '0px' }], { ...t, duration: calm.matches ? 1 : 280 }).finished;
        li.hidden = true; gone.push(back); undo.classList.add('on');
        if (had) (next && !next.hidden ? next : undo).focus({ preventScroll: true });
      };
      const back = () => { dead = false; li.hidden = false; li.classList.remove('far'); if (!calm.matches) li.animate([{ height: '0px' }, { height: li.offsetHeight + 'px' }], t); x.to(0); };
      li.addEventListener('pointerdown', e => { if (!dead) from = [e.clientX / zoom(li) - x.x, e.clientX]; });
      li.addEventListener('pointermove', e => {
        if (!from) return;
        if (!live && Math.abs(e.clientX - from[1]) > 6) { live = true; li.setPointerCapture(e.pointerId); }
        if (!live) return;
        const v = e.clientX / zoom(li) - from[0]; x.set(v > 0 ? v * .12 : v); li.classList.toggle('far', v < -110);
      });
      const drop = e => { if (!from) return; from = null; live = false; if (e.type === 'pointerup' && x.x < -110) file(); else { li.classList.remove('far'); x.to(0); } };
      ['pointerup', 'pointercancel'].forEach(n => li.addEventListener(n, drop));
      li.addEventListener('pointerleave', e => { if (!live) drop(e); });
      li.addEventListener('keydown', e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); file(); } });
    });
    undo.addEventListener('click', () => { gone.pop()?.(); if (!gone.length) undo.classList.remove('on'); });
  } },

{ group: 'Lists & Alerts', slug: 'notifications', name: 'Notifications', text: 'A tidy pile that fans out when you tap it.', words: 'stack alerts group',
  html: `<div class="i"><button class="i-stack" aria-expanded="false" aria-label="3 notifications">${[['#dff3e4', '<path d="M11 14.500h20v12H20l-5 4.500v-4.500h-4z" fill="#16803c"/>', 'Maya Ortiz', 'Running five minutes late'], ['#fdebd8', '<path d="M21 14.500V21l4.500 2.800" fill="none" stroke="#b45309" stroke-width="2.600" stroke-linecap="round"/><circle cx="21" cy="21" r="11" fill="none" stroke="#b45309" stroke-width="2.600"/>', 'Leave by 18:10', '22 minutes to Canal Street'], ['#dfebfd', '<path d="M12 26h18M14 26v-7a7 7 0 0 1 14 0v7M19 30h4" fill="none" stroke="#1d5fd0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', 'Parcel delivered', 'Left with a neighbour']].map(n => `<span class="i-white">${badge(n[0], n[1])}<em>${n[2]}<small>${n[3]}</small></em></span>`).join('')}</button></div>`,
  init(box) {
    const b = $('.i-stack', box), cards = $$('.i-white', b);
    const s = cards.map((c, i) => { c.style.zIndex = 3 - i; return spring(0, v => { c.style.transform = `translateY(${(1 - v) * (80 + i * 11) + v * i * 86}px) scale(${1 - (1 - v) * i * .055})`; $('em', c).style.opacity = $('svg', c).style.opacity = i ? clamp(v * 1.6 - .2) : 1; }, 16 - i * 1.5, .66); });
    s.forEach(x => x.set(0));
    b.addEventListener('click', () => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', open); s.forEach(x => x.to(+open)); });
  } },

{ group: 'Lists & Alerts', slug: 'timer', name: 'Timer', text: 'A small pill that opens into controls, then tucks itself away.', words: 'live activity island countdown expand',
  html: `<div class="i"><div class="i-pill"><button aria-expanded="false" aria-label="Timer"></button><div class="s">${line('<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4M9.500 3h5"/>', 2.2)}<span class="t"></span></div><div class="l" inert><button aria-label="Pause"></button><button aria-label="Close">${line('<path d="M6 6l12 12M18 6 6 18"/>', 2.4)}</button><p><small>Pasta</small><span class="t"></span></p></div></div></div>`,
  init(box) {
    const pill = $('.i-pill', box), main = $('button', pill), full = $('.l', pill), [hold, shut] = $$('button', full);
    let left = 480, run = true;
    const shape = () => { pill.style.width = w.x + 'px'; pill.style.height = h.x + 'px'; pill.style.borderRadius = Math.min(h.x / 2, 40) + 'px'; };
    const w = spring(150, () => shape(), 17, .66), h = spring(46, () => shape(), 17, .6);
    const open = on => {
      pill.classList.toggle('open', on); main.setAttribute('aria-expanded', on); full.inert = !on;
      w.to(on ? Math.min(310, box.clientWidth - 20) : 150); h.to(on ? 100 : 46);
    };
    const show = () => $$('.t', pill).forEach(t => t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    const face = () => { hold.innerHTML = line(run ? '<path d="M8.500 6v12M15.500 6v12"/>' : '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', run ? 3.4 : 1.6); hold.setAttribute('aria-label', run ? 'Pause' : 'Resume'); };
    main.addEventListener('click', () => open(!pill.classList.contains('open')));
    shut.addEventListener('click', () => { open(false); main.focus({ preventScroll: true }); });
    hold.addEventListener('click', () => { run = !run; face(); });
    pill.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); main.focus({ preventScroll: true }); } });
    const tick = setInterval(() => { if (!pill.isConnected) return clearInterval(tick); if (run) { left = left ? left - 1 : 480; show(); } }, 1000);
    show(); face(); shape();
  } }
];



const order = ['flip-card', 'tooltip', 'notifications', 'download', 'heart', 'slide-to-pay', 'volume', 'swipe-to-archive', 'timer', 'segments', 'stepper', 'switch', 'hold-to-delete'];
const list = order.map(k => items.find(d => d.slug === k));
const groups = ['Payments', 'Buttons', 'Controls', 'Lists & Alerts'];
const label = g => g.replace('&', '&amp;');
const of = g => list.filter(d => d.group === g);
const flipCss = document.createElement('style');
flipCss.textContent = FLIP.css;
document.head.prepend(flipCss);

const chevron = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.500 4.500 4.500L6 12.500"/></svg>';
const lens = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.500"/><path d="m10.500 10.500 3.500 3.500"/></svg>';

/* Sidebar */
$('#side').innerHTML = `
  <h2>Interactions</h2>
  <div class="row all"><button type="button" id="fold" aria-expanded="true" aria-controls="tree" aria-label="Show every interaction">${chevron}</button><a href="#overview">All interactions<small>${list.length}</small></a></div>
  <div class="tree" id="tree">${list.map(d => `<a href="#${d.slug}">${d.name}${d.slug === 'tooltip' ? '<em>New</em>' : ''}</a>`).join('')}</div>`;
$('#fold').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-expanded') !== 'true'; e.currentTarget.setAttribute('aria-expanded', on); $('#tree').hidden = !on; });

/* Overview and its filter */
let group = 'All', words = '';
const overview = () => `
  <h1 tabindex="-1">Interactions Library</h1>
  <p class="lead">${list.length} small moments for everyday apps, each with its own physics. Press, drag and hold them. <span>By Sreesha.</span></p>
  <div class="filter"><label class="field">${lens}<input id="query" type="search" aria-label="Filter interactions" placeholder="Filter, for example “pay” or “swipe”…" autocomplete="off" spellcheck="false" value="${words.replace(/"/g, '&quot;')}"><small id="count"></small></label>
  <div class="tabs" role="group" aria-label="Category">${['All', ...groups].map(g => `<button type="button" data-group="${label(g)}">${label(g)} <small>${g === 'All' ? list.length : of(g).length}</small></button>`).join('')}</div></div>
  <ul class="grid">${list.map(d => `<li class="card"><div class="stage">${d.html}</div><div class="about"><div><h2><a href="#${d.slug}">${d.name}</a></h2><small>${label(d.group)}</small></div><p>${d.text}</p></div></li>`).join('')}</ul>
  <p class="none" id="none" hidden>Nothing matches. Try “button”, “list” or “pay”.</p>`;
const sift = () => {
  const want = words.toLowerCase().split(/\s+/).filter(Boolean);
  let n = 0;
  $$('.card').forEach((c, i) => { const d = list[i], on = (group === 'All' || d.group === group) && want.every(w => `${d.name} ${d.group} ${d.words} ${d.text}`.toLowerCase().includes(w)); c.hidden = !on; n += on; });
  $('#count').textContent = n; $('#none').hidden = n > 0;
  $$('[data-group]').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
  $('#say').textContent = `${n} interactions`;
};
const top = () => { const f = $('.filter'); if (f && scrollY > f.offsetTop) scrollTo(0, f.parentElement.offsetTop + f.offsetTop - 64); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-group]'); if (!b) return;
  group = b.dataset.group;
  if ($('.filter')) { sift(); top(); } else location.hash = 'overview';
});
/* Pages */
let first = true;
const route = () => {
  const i = list.findIndex(d => '#' + d.slug === location.hash), d = list[i], page = $('#page');
  page.innerHTML = d ? `
    <h1 tabindex="-1">${d.name}</h1><p class="lead">${d.text}</p>
    <div class="card one"><div class="stage">${d.html}</div></div>
    <nav class="next" aria-label="Previous and next">${i ? `<a href="#${list[i - 1].slug}"><small>Previous</small>${list[i - 1].name}</a>` : ''}${list[i + 1] ? `<a href="#${list[i + 1].slug}"><small>Next</small>${list[i + 1].name}</a>` : ''}</nav>` : overview();
  $$('.stage').forEach((box, n) => (d || list[n]).init(box, !d));
  if (!d) { sift(); $('#query').addEventListener('input', e => { words = e.target.value; sift(); }); }
  else $$('[data-group]').forEach(b => b.setAttribute('aria-pressed', false));
  document.title = (d ? d.name + ' | ' : '') + 'Interactions Library by Sreesha';
  $$('#side a').forEach(a => a.getAttribute('href') === '#' + (d ? d.slug : 'overview') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!first) { scrollTo(0, 0); $('h1', page).focus({ preventScroll: true }); }
  first = false;
};
addEventListener('hashchange', route);
route();
}
