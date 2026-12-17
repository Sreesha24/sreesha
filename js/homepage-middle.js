/* Sreesha Suresh — homepage interactions */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Name types itself in; hovering the name or photo pops up the GIF ---------- */
  const nameEl = document.getElementById('typedName');
  const roleEl = document.getElementById('typedRole');
  const caret = document.querySelector('.hero__title .caret');
  const NAME = 'Sreesha Suresh', ROLE = ' · Product Designer';
  if (nameEl && roleEl) {
    if (reduceMotion) {
      nameEl.textContent = NAME; roleEl.textContent = ROLE; caret.classList.add('is-done');
    } else {
      const full = NAME + ROLE; let i = 0;
      const tick = () => {
        i += 1;
        nameEl.textContent = full.slice(0, Math.min(i, NAME.length));
        roleEl.textContent = i > NAME.length ? full.slice(NAME.length, i) : '';
        if (i < full.length) setTimeout(tick, full[i - 1] === '·' ? 260 : 45 + Math.random() * 55);
        else caret.classList.add('is-done');
      };
      setTimeout(tick, 750);   // starts right after the photo pops in
    }
  }
  const heroName = document.querySelector('.hero__name');
  const pop = heroName && heroName.querySelector('.tw-pop');
  if (pop) {
    new Image().src = 'assets/img/hover-product-designer.gif';   // preload
    const typedEl = heroName.querySelector('.hero__typed');
    const show = () => {
      // sit just past the end of the name/title line
      pop.style.left = `${typedEl.offsetLeft + typedEl.offsetWidth + 24}px`;
      pop.classList.add('is-on');
    };
    const hide = () => pop.classList.remove('is-on');
    [typedEl, document.getElementById('avatar')].forEach((el) => {
      el.addEventListener('pointerenter', show);
      el.addEventListener('pointerleave', hide);
    });
    typedEl.addEventListener('click', () => (pop.classList.contains('is-on') ? hide() : show()));   // tap on phones
  }

  /* ---------- 2. 3D swivel avatar ---------- */
  const avatar = document.getElementById('avatar');
  const card = avatar.querySelector('.avatar__card');
  // coin flip: one full spin around the vertical axis each time the pointer enters (or on tap)
  let spins = 0, spinning = false;
  function flip() {
    if (spinning) return;
    spinning = true; spins += 1;
    card.style.setProperty('--ry', `${spins * 360}deg`);
    setTimeout(() => { spinning = false; }, 2000);
  }
  avatar.addEventListener('pointerenter', flip);
  avatar.addEventListener('click', flip);
  // as the page comes in: one full spin forward, then one full spin back the other way
  if (!reduceMotion) {
    setTimeout(() => { spinning = true; card.style.setProperty('--ry', '360deg'); }, 1000);
    setTimeout(() => { card.style.setProperty('--ry', '0deg'); }, 3000);
    setTimeout(() => { spinning = false; spins = 0; }, 5000);
  }

  /* ---------- 3. Ruler nav ("clicker") ---------- */
  const ruler = document.querySelector('.ruler');
  const indicator = ruler.querySelector('.ruler__indicator');
  const items = [...ruler.querySelectorAll('.ruler__item')];
  const isHorizontal = () => window.matchMedia('(max-width: 1100px)').matches;
  let current = items[0];

  function placeIndicator(item) {
    const tick = item.querySelector('.ruler__tick');
    const listBox = ruler.querySelector('.ruler__list').getBoundingClientRect();
    const t = tick.getBoundingClientRect();
    if (isHorizontal()) {
      indicator.style.setProperty('--x', `${t.left - ruler.getBoundingClientRect().left + ruler.scrollLeft}px`);
    } else {
      indicator.style.setProperty('--y', `${t.top - listBox.top + t.height / 2 - 0.75}px`);
    }
  }
  function flickBetween(from, to) {
    // every minor tick the indicator passes "clicks"
    const all = [...ruler.querySelectorAll('.ruler__list > li')];
    const a = all.indexOf(from.parentElement), b = all.indexOf(to.parentElement);
    const [lo, hi] = a < b ? [a, b] : [b, a];
    let ticks = [];
    for (let k = lo + 1; k < hi; k++) {
      if (all[k].classList.contains('ruler__minor')) ticks.push(...all[k].children);
    }
    if (a > b) ticks.reverse();
    ticks.forEach((el, n) => {
      setTimeout(() => {
        el.classList.remove('flick'); void el.offsetWidth; el.classList.add('flick');
      }, n * 38);
    });
  }
  function setActive(item, animate = true) {
    if (item === current && animate) return;
    if (animate) flickBetween(current, item);
    items.forEach((i) => { i.classList.toggle('is-active', i === item); i.removeAttribute('aria-current'); });
    item.setAttribute('aria-current', 'page');
    current = item;
    requestAnimationFrame(() => placeIndicator(item));
  }
  items.forEach((item) => {
    item.addEventListener('click', (e) => {
      const key = item.dataset.nav;
      if (key === 'home') {
        e.preventDefault(); setActive(item); window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      } else if (key === 'contact') {
        e.preventDefault(); setActive(item); spyLock = Date.now() + 2500;   // don't let scroll-spy flip it back mid-glide
        document.getElementById('contact-footer').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' });
      } else if (key === 'work') {
        e.preventDefault(); setActive(item);
        document.getElementById('work').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      } else if (item.hasAttribute('data-soon')) {
        e.preventDefault(); setActive(item);
        setTimeout(() => setActive(items[spyIndex()]), 900);
      }
    });
  });
  // keep indicator aligned once fonts load / on resize
  const realign = () => placeIndicator(current);
  window.addEventListener('resize', realign);
  if (document.fonts) document.fonts.ready.then(realign);
  realign();

  // Scroll spy: "home" at the top, then "work" from the projects all the way down (no flip back, no auto "contact")
  let spyLock = 0;
  const workSec = document.getElementById('work');
  function spyIndex() {
    const r = workSec.getBoundingClientRect();
    return r.top < window.innerHeight * 0.45 ? items.findIndex((i) => i.dataset.nav === 'work') : 0;
  }

  /* ---------- 4. Side nav: drops down to sit above the footer once the last section scrolls away ---------- */
  const lastSec = document.getElementById('side-quests');
  function updateNav() {
    const vh = window.innerHeight;
    const r = lastSec.getBoundingClientRect();
    // rest just above where the footer will sit once you reach the bottom (measured, so it never overlaps)
    const foot = document.getElementById('contact-footer');
    const maxY = document.documentElement.scrollHeight - vh;
    const footTop = foot ? foot.getBoundingClientRect().top - (maxY - window.scrollY) : vh - 120;
    const room = footTop - 40 - (ruler.offsetTop + ruler.offsetHeight);
    ruler.style.setProperty('--navdrop', `${Math.max(0, room)}px`);
    // too short a window to fit it above the footer: tuck the nav away as the footer arrives
    const footNow = foot ? foot.getBoundingClientRect().top : vh;
    document.body.classList.toggle('nav-tuck', room < 0 && footNow < ruler.offsetTop + ruler.offsetHeight + 24);
    document.body.classList.toggle('nav-down', r.bottom < vh - 2);
  }

  // sparkle next to "Shipped projects" turns as you scroll
  const spinners = document.querySelectorAll('.spin-on-scroll');
  function spin() { if (!reduceMotion) spinners.forEach((el) => el.style.setProperty('--spin', `${(window.scrollY * 0.35) % 360}deg`)); }
  window.addEventListener('scroll', () => requestAnimationFrame(spin), { passive: true });
  spin();

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateNav();
      const idx = spyIndex();
      if (items[idx] !== current && !current.hasAttribute('data-soon') && Date.now() > spyLock) setActive(items[idx]);
      ticking = false;
    });
  }, { passive: true });
  window.addEventListener('resize', updateNav);
  window.addEventListener('load', updateNav);
  updateNav();

  /* ---------- 5. Focus zoom: the section you're reading is full size, neighbours ease back ---------- */
  const focusEls = [
    document.querySelector('.hero'),
    document.getElementById('work'),
    lastSec,
  ].filter(Boolean);
  focusEls.forEach((el) => el.classList.add('focusable'));
  function updateFocus() {
    if (reduceMotion) return;
    const vh = window.innerHeight;
    const center = vh / 2;
    const maxShrink = window.innerWidth < 760 ? 0.06 : 0.1;   // how far out-of-focus sections zoom back
    focusEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      // 0 when the section covers the middle of the screen, grows as it moves away
      const d = r.top > center ? r.top - center : r.bottom < center ? center - r.bottom : 0;
      const t = Math.min(1, d / (vh * 0.45));
      const e = t * t * (3 - 2 * t);   // smoothstep
      el.style.setProperty('--fz', (1 - maxShrink * e).toFixed(4));
      el.style.setProperty('--fo', (1 - 0.35 * e).toFixed(3));
      // hero + work shrink toward the shared left edge
      el.style.transformOrigin = `0% ${r.top > center ? '0%' : r.bottom < center ? '100%' : '50%'}`;
    });
  }
  window.addEventListener('scroll', () => requestAnimationFrame(updateFocus), { passive: true });
  window.addEventListener('resize', updateFocus);
  updateFocus();

  /* ---------- Side quests: clips loop like GIFs while on screen; click one for the big version + details ---------- */
  const clips = [...document.querySelectorAll('.quest__clip')];
  const onScreen = new Set();
  const playClips = () => clips.forEach((v) => {
    const go = !reduceMotion && onScreen.has(v) && !document.querySelector('.qpop[open]');
    if (go) v.play().catch(() => {}); else v.pause();
  });
  if ('IntersectionObserver' in window) {
    const clipIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? onScreen.add(en.target) : onScreen.delete(en.target)));
      playClips();
    }, { threshold: 0.25 });
    clips.forEach((v) => clipIO.observe(v));
  }
  document.querySelectorAll('.quest__open').forEach((btn) => {
    const pop = document.getElementById(btn.dataset.quest);
    const big = pop.querySelector('video.qpop__clip');   // the artbook pop-up has no video
    btn.addEventListener('click', () => {
      pop.showModal();
      document.documentElement.classList.add('has-qpop');
      playClips();
      if (big) { big.currentTime = 0; if (reduceMotion) big.controls = true; else big.play().catch(() => {}); }
    });
    pop.querySelector('.qpop__close').addEventListener('click', () => pop.close());
    pop.addEventListener('click', (e) => { if (e.target === pop) pop.close(); });   // click outside
    pop.addEventListener('close', () => {   // also fires for Esc
      if (big) big.pause();
      document.documentElement.classList.remove('has-qpop');
      playClips();
    });
  });

  /* ---------- Moving scenes: everything eases towards the scroll position, nothing is pinned ---------- */
  if (!reduceMotion) {
    const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t);
    const lead = document.querySelector('.card--lead .card__media'), dash = lead.querySelector('.lead__dash');
    const small = [...document.querySelectorAll('.cards-2 .card__media')];
    // layout positions are measured once, so the moving parts never feed back into the maths
    const top = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    let m = {}, at = null, raf = 0, last = 0;
    const measure = () => {
      m = { vh: window.innerHeight, lead: [top(lead), lead.offsetHeight], small: small.map((e) => [top(e), e.offsetHeight]), };
    };
    const draw = (y) => {
      const { vh } = m, [lt, lh] = m.lead;
      const rest = Math.max(1, lt + lh / 2 - vh / 2);             // scroll position where the lead project is centred
      const up = soft(clamp(y / rest));
      lead.style.setProperty('--rx', `${mix(26, 0, up).toFixed(2)}deg`);
      lead.style.setProperty('--dy', `${mix(lh * .1, 0, up).toFixed(1)}px`);
      lead.style.setProperty('--ds', mix(.94, 1, up).toFixed(4));
      lead.style.setProperty('--by', `${mix(lh * .04, -lh * .04, clamp((vh + y - lt) / (vh + lh))).toFixed(1)}px`);
      small.forEach((el, i) => {
        const q = clamp((vh + y - m.small[i][0]) / (vh + m.small[i][1]));
        el.style.setProperty('--py', `${mix(-16, 16, q).toFixed(1)}px`); el.style.setProperty('--uy', `${mix(56, 0, soft(clamp(q / .48))).toFixed(1)}px`);
      });
    };
    const frame = (now) => {
      const dt = Math.min(50, now - last || 16); last = now;
      const d = window.scrollY - at; at += d * (1 - Math.exp(-dt / 80));
      const more = Math.abs(window.scrollY - at) > .3; if (!more) at = window.scrollY;
      draw(at); raf = more ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const reset = () => { measure(); if (at === null) at = window.scrollY; draw(at); wake(); };
    reset();
    window.addEventListener('scroll', wake, { passive: true });
    ['resize', 'load'].forEach((e) => window.addEventListener(e, reset));
    if (document.fonts) document.fonts.ready.then(reset);
  }

  /* ---------- SiteManager: the live prototype, shown whole at desktop size, touring its views every 2s ---------- */
  (() => {
    const fr = document.querySelector('.lead__proto'); if (!fr) return;
    const box = fr.parentElement, VIEWS = ['overview', 'surveys', 'findings', 'maintainers', 'landscape'];
    let w = null, vi = 0, timer = 0, seen = false, touring = !reduceMotion;
    const size = () => {
      const W = window.innerWidth <= 560 ? 820 : 1440, k = box.clientWidth / W;   // render at desktop width, then scale to fit
      fr.style.width = `${W}px`; fr.style.height = `${Math.ceil(box.clientHeight / k)}px`; fr.style.transform = `scale(${k})`;
    };
    const go = (v) => { try { w.history.replaceState(null, '', `#${v}`); w.dispatchEvent(new HashChangeEvent('hashchange')); w.scrollTo(0, 0); } catch (e) {} };
    const run = () => { clearInterval(timer); if (w && touring && seen) timer = setInterval(() => { vi = (vi + 1) % VIEWS.length; go(VIEWS[vi]); }, 2000); };
    const stop = () => { touring = false; clearInterval(timer); };
    fr.addEventListener('load', () => {
      try { w = fr.contentWindow; w.document.documentElement.style.overflow = 'hidden'; ['pointerdown', 'keydown', 'wheel'].forEach((ev) => w.addEventListener(ev, stop, { passive: true })); } catch (e) { w = null; }
      size(); fr.classList.add('is-ready'); run();
    });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; run(); }, { threshold: .4 }).observe(box);
    new ResizeObserver(size).observe(box); size();
  })();

  /* ---------- Artbook: pages turn on their own while the book is on screen ---------- */
  document.querySelectorAll('.book').forEach((book) => {
    const N = +book.dataset.pages, src = (i) => `url(assets/img/home/artbook/${String((i + N) % N).padStart(2, '0')}.webp)`;
    const q = (s) => book.querySelector(s), L = q('.book__pg--l'), R = q('.book__pg--r'), leaf = q('.book__leaf'), F = q('.book__face--f'), B = q('.book__face--b');
    for (let i = 0; i < N; i++) new Image().src = src(i).slice(4, -1);
    let at = 0, busy = false, seen = false, timer = 0;
    const show = (i) => { L.style.backgroundImage = src(i); R.style.backgroundImage = src(i); F.style.backgroundImage = src(i); B.style.backgroundImage = src(i + 1); leaf.style.setProperty('--a', '0deg'); };
    show(0);
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const turn = () => {
      if (busy) return; busy = true; R.style.backgroundImage = src(at + 1);   // the next spread waits under the turning page
      const t0 = performance.now(), D = 1100;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / D), e = ease(p), a = -180 * e;
        leaf.style.setProperty('--a', `${a.toFixed(2)}deg`);
        const lift = Math.sin(Math.PI * e);   // page curls up off the paper, then lies flat again
        leaf.style.transform = `rotateY(${a}deg) translateZ(${(lift * 10).toFixed(1)}px) skewY(${(lift * (e < .5 ? -2.2 : 2.2)).toFixed(2)}deg)`;
        F.style.setProperty('--lit', (e < .5 ? e * 1.6 : 0).toFixed(2)); B.style.setProperty('--lit', (e > .5 ? (1 - e) * 1.6 : 0).toFixed(2));
        R.style.setProperty('--sh', (e < .5 ? lift * .8 : 0).toFixed(2)); L.style.setProperty('--sh', (e > .5 ? lift * .8 : 0).toFixed(2));
        if (p < 1) return requestAnimationFrame(tick);
        at = (at + 1) % N; L.style.backgroundImage = src(at); F.style.backgroundImage = src(at); B.style.backgroundImage = src(at + 1);
        leaf.style.transform = ''; leaf.style.setProperty('--a', '0deg'); [F, B].forEach((x) => x.style.setProperty('--lit', 0)); [L, R].forEach((x) => x.style.setProperty('--sh', 0));
        busy = false;
      };
      requestAnimationFrame(tick);
    };
    const run = () => { clearInterval(timer); if (seen && !reduceMotion) timer = setInterval(turn, 2200); };
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; run(); }, { threshold: .3 }).observe(book);
  });

  /* ---------- 6. "View project" cursor label ---------- */
  const vl = document.getElementById('viewLabel');
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card').forEach((c) => {
      c.addEventListener('pointerenter', () => vl.classList.add('is-on'));
      c.addEventListener('pointerleave', () => vl.classList.remove('is-on'));
      c.addEventListener('pointermove', (e) => {
        vl.style.setProperty('--vx', `${e.clientX}px`);
        vl.style.setProperty('--vy', `${e.clientY}px`);
      });
    });
    window.addEventListener('scroll', () => vl.classList.remove('is-on'), { passive: true });
  }

  /* ---------- 8. "Coming soon" for pages not built yet ---------- */
  const toast = document.getElementById('toast');
  let tt;
  document.querySelectorAll('[data-soon]').forEach((el) => {
    if (el.classList.contains('ruler__item')) return; // handled above
    el.addEventListener('click', (e) => { e.preventDefault(); showToast('Coming soon ✦'); });
  });
  ruler.querySelectorAll('.ruler__item[data-soon]').forEach((el) => el.addEventListener('click', () => showToast(`${el.dataset.nav} page — coming soon ✦`)));
  function showToast(msg) {
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-on'), 1600);
  }
})();

/* OptionsPlay featured card: start the hover animation only after the cursor rests briefly
   (no flicker when scrolling past), and play it once on scroll for touch screens */
(function () {
  var card = document.querySelector('.card--op');
  if (!card) return;
  var t;
  card.addEventListener('pointerenter', function (e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(t); t = setTimeout(function () { card.classList.add('is-on'); }, 100);
  });
  card.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(t); card.classList.remove('is-on');
  });
  if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); setTimeout(function () { card.classList.add('is-on'); }, 250); }
    }, { threshold: 0.6 });
    io.observe(card.querySelector('.card__media'));
  }
})();
