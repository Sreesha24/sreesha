/* Flip card: html, css and init(form). */
window.FLIP = { id:'flipcard', name:'Flip card',
html:`
<form class="flipcard" data-feel="bouncy" novalidate>
  <div class="scene" aria-hidden="true">
    <div class="shadow"></div>
    <div class="sway">
      <div class="plate">
        <i></i><i></i><i></i><i></i>
        <div class="face front">
          <svg class="flower" viewBox="-100 -100 200 200"></svg>
          <b class="bank">Posy</b>
          <svg class="chip" viewBox="0 0 46 34"><rect width="46" height="34" rx="7" fill="#ffd98a"/><path d="M0 12h15v10H0M46 12H31v10h15M15 0v34M31 0v34" fill="none" stroke="#b9791d" stroke-width="1.6"/></svg>
          <span class="four" data-slot="code"></span>
          <span class="num" data-slot="number"></span>
          <span class="exp" data-slot="expiry"></span>
          <span class="ring"></span><span class="sheen"></span>
        </div>
        <div class="face back">
          <span class="stripe"></span><span class="sign"></span>
          <span class="cvc" data-slot="code"></span>
          <small>Security code</small><b class="bank">Posy</b>
          <span class="ring"></span><span class="sheen"></span>
        </div>
      </div>
    </div>
  </div>
  <div class="fields">
    <label class="wide">Card number
      <input name="number" inputmode="numeric" autocomplete="cc-number" placeholder="1234 1234 1234 1234" aria-describedby="flipcard-note"></label>
    <label>Expiry
      <input name="expiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM / YY" aria-describedby="flipcard-note"></label>
    <label>Security code
      <input name="code" inputmode="numeric" autocomplete="cc-csc" placeholder="123" aria-describedby="flipcard-note"></label>
  </div>
  <p class="note" id="flipcard-note" role="status"></p>
  <button type="submit"><span>Pay $64.00</span></button>
</form>`,
css:`
.flipcard { --card: #d3183a; --ink: #24121b; --pop: linear(0, .22, .6, .9, 1.06, 1.09, 1.06, 1.01, .99, 1);
  width: 100%; color: var(--ink); font: 400 16px/1.4 Inter, system-ui, sans-serif; }
.flipcard .scene { position: relative; container-type: inline-size; perspective: 1100px; margin-bottom: 34px; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.flipcard .sway, .flipcard .plate { transform-style: preserve-3d; }
/* 1em is 16px on a 420px card, so everything on it scales with its width. */
.flipcard .plate { position: relative; width: 100%; aspect-ratio: 1.586; font-size: 3.81cqw; will-change: transform; }
.flipcard .shadow { position: absolute; left: -2%; right: -2%; bottom: -30px; height: 50px; background: radial-gradient(closest-side, #24121b, #24121bb0 55%, transparent); opacity: .3; }
/* Four stacked slabs give the card an edge when it turns side on. */
.flipcard .plate > i { position: absolute; inset: 0; border-radius: 1.3em; background: #8d0c25; }
.flipcard .plate > i:nth-child(1) { transform: translateZ(-1.5px); } .flipcard .plate > i:nth-child(2) { transform: translateZ(-.5px); }
.flipcard .plate > i:nth-child(3) { transform: translateZ(.5px); } .flipcard .plate > i:nth-child(4) { transform: translateZ(1.5px); }
.flipcard .face { position: absolute; inset: 0; border-radius: 1.3em; overflow: hidden; background: var(--card); color: #fff; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(2.5px); user-select: none; -webkit-user-select: none; }
.flipcard .back { transform: rotateY(180deg) translateZ(2.5px); }
.flipcard .face > * { position: absolute; }
.flipcard .bank { left: 1.05em; top: .8em; font: 700 1.6em/1 Gabarito, Inter, sans-serif; }
.flipcard .back .bank { top: auto; bottom: .9em; }
.flipcard .chip { left: 1.7em; top: 5.5em; width: 2.9em; }
.flipcard .flower { width: 18em; height: 18em; left: 13.4em; top: -7.2em; overflow: visible; transition: transform 1.1s var(--pop); }
.flipcard .petal { fill: var(--c); transform: rotate(var(--a)) scale(calc(.34 + .66 * var(--open, 0))); transition: transform .65s var(--pop) var(--d); }
.flipcard[data-state=paid] .flower { transform: rotate(90deg); }
.flipcard .num, .flipcard .exp, .flipcard .cvc, .flipcard .four { white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 600; line-height: 1; border-radius: .3em; }
.flipcard .num { left: .65em; top: 5.95em; padding: .22em .3em; font-size: 1.72em; display: flex; gap: .55em; }
.flipcard .exp { left: 1em; top: 11.5em; padding: .3em .45em; font-size: 1.15em; }
.flipcard .cvc { left: 11.6em; top: 4.2em; width: 3.2em; height: 1.9em; font-size: 1.6em; display: grid; grid-auto-flow: column; place-content: center; background: #fff; color: var(--ink); }
.flipcard .four { right: 1.1em; top: 5em; padding: .35em .5em; font-size: 1.3em; background: var(--ink); opacity: 0; transition: opacity .2s; }
.flipcard[data-brand=amex] .four { opacity: 1; }
.flipcard .char { display: inline-block; width: .62em; text-align: center; }
.flipcard .stripe { inset: 1.8em 0 auto; height: 3.2em; background: #2b0714; }
.flipcard .sign { left: 1.7em; top: 6.72em; width: 16.4em; height: 3.04em; border-radius: .4em; background: repeating-linear-gradient(115deg, #fff0f3 0 .5em, #ffd9e1 .5em 1em); }
.flipcard .back small { right: 3em; top: 12.3em; font-size: .86em; }
.flipcard .ring { left: 0; top: 0; border-radius: .6em; box-shadow: 0 0 0 .16em #ffd02e; opacity: 0; transition: transform .28s cubic-bezier(.23, 1, .32, 1), width .28s cubic-bezier(.23, 1, .32, 1), height .28s cubic-bezier(.23, 1, .32, 1), opacity .2s; }
.flipcard .ring.on { opacity: 1; }
.flipcard .sheen { inset: -20% -10%; background: linear-gradient(105deg, transparent 32%, #fff6 47%, #ffffff8c 50%, #fff6 53%, transparent 68%); transform: translateX(-120%); pointer-events: none; }
.flipcard .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.flipcard .wide { grid-column: 1 / -1; }
.flipcard label { display: grid; gap: 5px; font-size: 14px; font-weight: 600; }
.flipcard input { width: 100%; height: 50px; padding: 0 16px; border: 2px solid transparent; border-radius: 12px; background: #fff; color: var(--ink); font: 500 17px Inter, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.flipcard input::placeholder { color: #766a70; font-weight: 400; opacity: 1; }
.flipcard input:focus { outline: 0; border-color: var(--ink); }
.flipcard input[aria-invalid=true] { border-color: #b80f30; }
.flipcard .note { min-height: 21px; margin: 8px 0; font-size: 15px; font-weight: 500; color: #960a25; }
.flipcard button { width: 100%; height: 54px; border: 0; border-radius: 14px; background: var(--ink); color: #fff; font: 600 17px Inter, system-ui, sans-serif; cursor: pointer; transition: transform .16s cubic-bezier(.23, 1, .32, 1), background-color .25s ease; }
.flipcard button:active { transform: scale(.97); }
.flipcard button:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.flipcard button span { display: inline-block; }
.flipcard[data-state] button { cursor: default; transform: none; }
.flipcard[data-state=paid] button { background: #1d6b38; }
@media (prefers-reduced-motion: reduce) { .flipcard .flower, .flipcard .petal, .flipcard .ring, .flipcard button { transition: none; } .flipcard button:active { transform: none; } }`,
init(root) {
  const $ = s => root.querySelector(s), fields = root.elements;
  const card = $('.plate'), scene = $('.scene'), shadow = $('.shadow'), sheens = root.querySelectorAll('.sheen');
  const note = $('.note'), label = $('button span'), price = label.textContent;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), hover = matchMedia('(hover: hover) and (pointer: fine)');

  /* Motion. speed: how quickly it turns. damping: below 1 it overshoots. hop: how hard it jumps. */
  const feels = {
    crisp:  { speed: 14,  damping: .82, hop: 260 },
    bouncy: { speed: 11,  damping: .5,  hop: 430 },
    floppy: { speed: 8.5, damping: .32, hop: 560 }
  };
  const part = () => ({ now: 0, v: 0, to: 0 });
  const turn = part(), lift = part(), roll = part(), tipX = part(), tipY = part();
  const move = (p, speed, damping, dt) => {
    p.v += ((p.to - p.now) * speed * speed - 2 * damping * speed * p.v) * dt;
    p.now += p.v * dt;
  };
  let frame = 0, last = 0, side = 'front';

  const draw = () => {
    const a = turn.now;
    card.style.transform = `translate3d(0, ${lift.now}px, ${-lift.now * 2}px) rotateZ(${roll.now}deg) rotateX(${tipX.now}deg) rotateY(${a + tipY.now}deg)`;
    const wide = Math.abs(Math.cos(a * Math.PI / 180)), high = Math.max(0, -lift.now);
    shadow.style.transform = `scaleX(${.12 + .88 * wide - high * .002})`;
    shadow.style.opacity = Math.max(.1, .3 - high * .003);
    // Light sweeps each side as it comes round.
    sheens[0].style.transform = `translateX(${-120 + a / 90 * 240}%)`;
    sheens[1].style.transform = `translateX(${-120 + (a - 90) / 90 * 240}%)`;
  };
  const tick = now => {
    const f = feels[root.dataset.feel] || feels.bouncy;
    let time = Math.min(.04, (now - last) / 1000) * (root.dataset.speed || 1);
    last = now;
    while (time > 0) {
      const dt = Math.min(time, 1 / 240);
      move(turn, f.speed, f.damping, dt);
      move(lift, 13, .36, dt);
      move(roll, 12, .3, dt);
      move(tipX, 14, .4, dt);
      move(tipY, 14, .4, dt);
      time -= dt;
    }
    draw();
    const still = [turn, lift, roll, tipX, tipY].every(p => Math.abs(p.to - p.now) < .05 && Math.abs(p.v) < .5);
    frame = still ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (calm.matches) {
      for (const p of [turn, lift, roll, tipX, tipY]) { p.now = p === turn ? p.to : 0; p.v = 0; }
      draw();
    } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  };

  // root.turn('back') or root.turn('front'). A new turn keeps the speed of the old one.
  root.turn = to => {
    if (to === side) return;
    side = to;
    const way = to === 'back' ? 1 : -1;
    turn.to = to === 'back' ? 180 : 0;
    lift.v -= (feels[root.dataset.feel] || feels.bouncy).hop;
    roll.v -= way * 70;
    tipX.v += 60;
    if (calm.matches) card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease' });
    wake();
  };
  // Tip the card towards a point on it, 0 is the left edge and 1 the right.
  const tap = x => { tipY.v += (x - .5) * 110; tipX.v -= 45; lift.v += 25; wake(); };
  const shake = () => {
    if (!calm.matches) $('.sway').animate(
      [0, -11, 9, -6, 3, 0].map(x => ({ transform: `translateX(${x}px) rotateY(${x * 1.6}deg)` })), { duration: 430, easing: 'ease-out' });
  };

  /* What is printed on the card */
  const digits = name => fields[name].value.replace(/\D/g, '');
  const amex = () => /^3[47]/.test(digits('number'));
  const groups = () => amex() ? [4, 6, 5] : [4, 4, 4, 4];
  const size = () => groups().reduce((a, b) => a + b);
  const slots = (box, parts) => {
    if (box.dataset.parts === String(parts)) return;
    box.dataset.parts = parts;
    box.replaceChildren(...parts.map(n => {
      const g = document.createElement('span');
      for (let i = 0; i < n; i++) { const c = document.createElement('span'); c.className = 'char'; c.textContent = '•'; g.append(c); }
      return g;
    }));
  };
  const print = (box, text, blank) => {
    let step = 0;
    [...box.querySelectorAll('.char')].forEach((c, i, all) => {
      const next = text[i] || blank[i] || blank;
      if (c.textContent === next) return;
      c.textContent = next;
      if (!text[i]) return;
      c.animate([{ opacity: 0, transform: calm.matches ? 'none' : 'translateY(.5em) scale(.9)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, delay: step++ * 22, fill: 'backwards', easing: CSS.supports('transition-timing-function', 'linear(0, 1)') ? 'linear(0, .22, .6, .9, 1.06, 1.09, 1.06, 1.01, .99, 1)' : 'ease-out' });
      if (document.activeElement && step === 1) tap(box.matches('.num') ? .08 + .8 * i / all.length : box.matches('.exp') ? .12 : .85);
    });
  };
  const paint = () => {
    root.dataset.brand = amex() ? 'amex' : 'card';
    slots($('.num'), groups()); slots($('.exp'), [5]); slots($('.cvc'), [3]); slots($('.four'), [4]);
    const n = digits('number'), e = digits('expiry'), c = digits('code');
    print($('.num'), n, '•');
    print($('.exp'), e ? (e.slice(0, 2).padEnd(2, '•') + '/' + e.slice(2)).split('') : '', '••/••');
    print($('.cvc'), amex() ? '' : c, '•');
    print($('.four'), amex() ? c : '', '•');
    fields.code.placeholder = amex() ? '1234' : '123';
    $('.flower').style.setProperty('--open', Math.min(1, n.length / size()) * .6 + (e.length === 4) * .2 + (c.length === (amex() ? 4 : 3)) * .2);
  };
  const point = name => {
    const back = name === 'code' && !amex();
    root.querySelectorAll('.ring').forEach(r => r.classList.remove('on'));
    if (!name) return;
    const spot = $(back ? '.cvc' : name === 'code' ? '.four' : name === 'expiry' ? '.exp' : '.num');
    const ring = spot.parentElement.querySelector('.ring');
    ring.style.width = spot.offsetWidth + 'px';
    ring.style.height = spot.offsetHeight + 'px';
    ring.style.transform = `translate(${spot.offsetLeft}px, ${spot.offsetTop}px)`;
    ring.classList.add('on');
    root.turn(back ? 'back' : 'front');
  };

  /* Checks */
  const luhn = n => [...n].reverse().reduce((sum, d, i) => sum + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : +d), 0) % 10 === 0;
  const problem = name => {
    const v = digits(name);
    if (name === 'number') return !v ? 'Enter your card number' : v.length < size() ? 'This card number is too short' : luhn(v) ? '' : 'Check the card number. One digit looks wrong';
    if (name === 'code') { const n = amex() ? 4 : 3; return v.length === n ? '' : `Enter the ${n} digits on the ${amex() ? 'front' : 'back'} of the card`; }
    const month = +v.slice(0, 2), year = 2000 + +v.slice(2), today = new Date();
    if (v.length < 4 || month < 1 || month > 12) return 'Enter the expiry as month and year';
    return new Date(year, month, 1) > today ? '' : 'This card has expired';
  };
  const say = (name, text) => {
    for (const n of ['number', 'expiry', 'code']) if (n === name && text) fields[n].setAttribute('aria-invalid', 'true'); else fields[n].removeAttribute('aria-invalid');
    note.textContent = text;
    if (text) shake();
  };
  const relabel = text => {
    if (label.textContent === text) return;
    label.textContent = text;
    label.animate([{ opacity: 0, filter: 'blur(2px)', transform: calm.matches ? 'none' : 'translateY(8px)' }, { opacity: 1, filter: 'none', transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  };

  /* Typing */
  const order = ['number', 'expiry', 'code'];
  root.addEventListener('input', e => {
    const el = e.target, name = el.name;
    const atEnd = el.selectionStart === el.value.length, before = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length;
    const removing = /^delete/.test(e.inputType || '');
    let v = el.value.replace(/\D/g, '');
    if (name === 'number') {
      v = v.slice(0, size());
      let at = 0;
      el.value = groups().map(n => v.slice(at, at += n)).filter(Boolean).join(' ');
    } else if (name === 'expiry') {
      if (v.length === 6) v = v.slice(0, 2) + v.slice(4);          // autofill sends 08/2029
      if (/^[2-9]/.test(v) && !removing) v = '0' + v;              // 8 means 08
      v = v.slice(0, 4);
      el.value = v.length > 2 ? v.slice(0, 2) + ' / ' + v.slice(2) : v;
    } else el.value = v.slice(0, amex() ? 4 : 3);
    if (!atEnd) {                                                  // keep the caret beside the same digit
      let spot = 0;
      for (let n = 0; n < before && spot < el.value.length; spot++) if (/\d/.test(el.value[spot])) n++;
      el.setSelectionRange(spot, spot);
    }
    if (note.textContent) say();
    paint();
    if (document.activeElement !== el) return;
    point(name);
    const full = digits(name).length === (name === 'number' ? size() : name === 'expiry' ? 4 : 9);
    if (!full || removing || !atEnd) return;
    const wrong = problem(name), next = fields[order[order.indexOf(name) + 1]];
    if (wrong) say(name, wrong);
    else if (!next.value) next.focus({ preventScroll: true });
  });
  root.addEventListener('keydown', e => {                          // backspace in an empty field steps back
    const i = order.indexOf(e.target.name);
    if (e.key === 'Backspace' && i > 0 && !e.target.value) { e.preventDefault(); fields[order[i - 1]].focus(); }
  });
  root.addEventListener('focusin', e => {
    if (root.dataset.state) return;
    if (order.includes(e.target.name)) point(e.target.name);
    else { point(); root.turn('front'); }
  });
  root.addEventListener('focusout', e => { if (!e.relatedTarget) point(); });

  /* The card itself: click a spot to edit it, click elsewhere to turn it over */
  scene.addEventListener('mousedown', e => e.preventDefault());
  scene.addEventListener('click', e => {
    if (root.dataset.state) return root.turn(side === 'front' ? 'back' : 'front');
    const spot = e.target.closest('[data-slot]');
    fields[spot ? spot.dataset.slot : side === 'back' ? 'number' : 'code'].focus({ preventScroll: true });
  });
  scene.addEventListener('pointermove', e => {
    if (!hover.matches || calm.matches) return;
    const box = scene.getBoundingClientRect();
    tipY.to = ((e.clientX - box.left) / box.width - .5) * 14;
    tipX.to = -((e.clientY - box.top) / box.height - .5) * 10;
    wake();
  });
  scene.addEventListener('pointerleave', () => { tipY.to = tipX.to = 0; wake(); });

  /* Paying. Listen for "pay", then call root.paid() or root.declined(message). */
  const lock = on => order.forEach(n => fields[n].readOnly = on);
  root.addEventListener('submit', e => {
    e.preventDefault();
    if (root.dataset.state) return;
    const bad = order.find(problem);
    if (bad) { fields[bad].focus({ preventScroll: true }); say(bad, problem(bad)); return; }
    root.dataset.state = 'busy';
    lock(true); point(); root.turn('front'); relabel('Paying');
    lift.to = -16; tipX.to = -12; wake();                          // lean in over the button and wait
    root.dispatchEvent(new CustomEvent('pay', { bubbles: true, detail: { number: digits('number'), expiry: digits('expiry'), code: digits('code') } }));
  });
  root.paid = () => {
    root.dataset.state = 'paid';
    lift.to = tipX.to = 0; lift.v += 420; wake();                  // land with a thump
    relabel(price.replace('Pay', 'Paid'));
    note.textContent = '';
  };
  root.declined = text => {
    delete root.dataset.state;
    lock(false); lift.to = tipX.to = 0; wake(); relabel(price);
    fields.number.focus({ preventScroll: true });
    say('number', text || 'Your bank declined this card. Try another one');
  };
  root.reset = () => {
    delete root.dataset.state;
    HTMLFormElement.prototype.reset.call(root);
    lock(false); say(); lift.to = tipX.to = 0; relabel(price); paint(); point(); root.turn('front'); wake();
  };

  /* The flower */
  [[12, 92, 25, ['#ff6f91', '#ff8fa9']], [9, 62, 19, ['#ffb13d', '#ffc45c']]].forEach(([count, long, w, colors]) => {
    for (let i = 0; i < count; i++) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('class', 'petal');
      p.setAttribute('d', `M0 0C${-w} ${-long * .3} ${-w * 1.1} ${-long * .88} 0 ${-long}C${w * 1.1} ${-long * .88} ${w} ${-long * .3} 0 0Z`);
      p.style.cssText = `--a:${i * 360 / count}deg;--d:${i * 14}ms;--c:${colors[i % 2]}`;
      $('.flower').append(p);
    }
  });
  const eye = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  eye.setAttribute('r', 15); eye.setAttribute('fill', '#8d0c25');
  $('.flower').append(eye);
  paint(); draw();
}};
