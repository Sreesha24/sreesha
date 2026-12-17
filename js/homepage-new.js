/* Homepage experiment: one continuous shot, driven by scroll. */
(function () {
  const still = !document.documentElement.classList.contains('motion');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const soft = (t) => t * t * (3 - 2 * t);

  /* ---------- Intro ---------- */
  const title = $('.shot__title');
  if (!still) {
    const words = title.textContent.trim().split(/\s+/);
    title.innerHTML = '';
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w;
      title.append(s, i < words.length - 1 ? ' ' : '');
    });
  }
  const avatar = $('#avatar'), coin = $('.avatar__card', avatar);
  let turns = 0, busy = false;
  const flip = () => { if (busy || still) return; busy = true; coin.style.setProperty('--ry', `${++turns * 360}deg`); setTimeout(() => { busy = false; }, 2000); };
  avatar.addEventListener('pointerenter', flip); avatar.addEventListener('click', flip);
  setTimeout(flip, 900);

  /* ---------- Scenes ---------- */
  const shot = $('#shot'), stage = $('.shot__stage'), intro = $('.shot__intro'), tile = $('.shot__tile'), bg = $('.shot__bg'), dash = $('.shot__dash'), dashImg = $('img', dash), cap = $('.shot__cap');
  const tiles = $$('.tile'), fly = $('#fly'), flyStage = $('.fly__stage'), head = $('.fly__title'), quest = $('#quest');
  const flowers = $$('.fly__f').map((el, i) => ({ el, x: +el.dataset.x, y: +el.dataset.y, z: +el.dataset.z, spin: (i % 2 ? 1 : -1) * (24 + (i * 17) % 40), blur: -1 }));
  let V = {}, cur = { shot: 0, fly: 0 };

  function measure() {
    const vw = document.documentElement.clientWidth, vh = stage.clientHeight, small = vw <= 860;
    const edge = parseFloat(getComputedStyle(shot).getPropertyValue('--e')) || Math.min(48, Math.max(16, vw * .034));
    const radius = Math.min(36, Math.max(22, vw * .026));
    const phone = vw <= 560, ar = phone ? .8 : 1.58;   // phones get a tall, zoomed-in crop so the numbers stay readable
    const dw = phone ? Math.min(vw * .86, vh * .52) : small ? vw * .9 : Math.min(vw * .8, (vh - 150) * 1.58);
    stage.style.setProperty('--dw', `${dw}px`);
    const dh = dw / ar;
    const introEnd = intro.offsetTop + intro.offsetHeight;
    const dockTop = small ? 72 : 80, dockBottom = cap.offsetHeight + 22 + 20;
    V = { vw, vh, small, edge, radius, dw, dh, peek: Math.min(vh * .86, Math.max(introEnd + (small ? 28 : 44), vh * (small ? .5 : .6))), dockTop, dockBottom,
      pan: Math.max(0, dashImg.offsetHeight - dh), headH: head.offsetHeight, k: small ? Math.max(.5, vw / 900) : Math.min(1.35, vw / 1440) };
  }

  function drawShot(p) {
    const { vw, vh, edge, radius, dw, dh } = V;
    const open = ease(span(p, 0, .34)), pan = soft(span(p, .36, .72)), dock = ease(span(p, .74, .96));
    // the window onto the scene: a tile peeking from below → the whole screen → the first project tile
    const t = mix(mix(V.peek, 0, open), V.dockTop, dock), x = mix(mix(edge, 0, open), edge, dock), b = mix(0, V.dockBottom, dock);
    const r = mix(mix(radius, 0, open), radius, dock);
    tile.style.clipPath = open === 1 && dock === 0 ? 'none' : `inset(${t.toFixed(1)}px ${x.toFixed(1)}px ${b.toFixed(1)}px round ${r.toFixed(1)}px ${r.toFixed(1)}px ${mix(0, radius, dock).toFixed(1)}px ${mix(0, radius, dock).toFixed(1)}px)`;
    bg.style.transform = `translate3d(0,${mix(vh * .05, -vh * .03, span(p, 0, 1)).toFixed(1)}px,0) scale(${mix(1.22, 1.02, soft(span(p, 0, 1))).toFixed(4)})`;
    // the dashboard: lying back in the field → standing up to face you → scrolling → settling
    const y0 = V.peek + (V.small ? 28 : 46) - (vh - dh) / 2, dockH = vh - V.dockTop - V.dockBottom;
    const s = mix(mix(.9, 1, open), Math.min(.94, (dockH - (V.small ? 60 : 90)) / dh, (vw - edge * 2) * .9 / dw), dock);
    const y = mix(mix(y0, V.small ? 0 : 18, open), V.dockTop + dockH / 2 - vh / 2, dock);
    dash.style.transform = `translate(-50%,-50%) perspective(1500px) translate3d(0,${y.toFixed(1)}px,0) rotateX(${mix(30, 0, open).toFixed(2)}deg) scale(${s.toFixed(4)})`;
    dashImg.style.transform = `translate3d(0,${(-V.pan * (pan - dock * pan)).toFixed(1)}px,0)`;
    const gone = span(p, .02, .2);
    intro.style.opacity = (1 - gone).toFixed(3);
    intro.style.transform = `translate3d(0,${(-vh * .3 * span(p, 0, .3)).toFixed(1)}px,0) scale(${mix(1, .95, gone).toFixed(4)})`;
    intro.style.visibility = gone === 1 ? 'hidden' : '';
    const c = soft(span(p, .88, .97)); cap.style.opacity = c.toFixed(3); cap.style.transform = `translate3d(0,${mix(18, 0, c).toFixed(1)}px,0)`;
  }

  function drawFly(p, left) {
    const { vh, k } = V, travel = p * 4300;
    flowers.forEach((f) => {
      const z = f.z + travel - 700, on = z < 760 && z > -3200;
      const o = on ? Math.min(span(z, -2600, -1500), 1 - span(z, 420, 740)) : 0;
      f.el.style.opacity = o.toFixed(2);
      if (!o) return;
      f.el.style.zIndex = z > 60 ? 2 : 0;
      f.el.style.transform = `translate3d(calc(-50% + ${(f.x * k).toFixed(1)}px),calc(-50% + ${(f.y * k).toFixed(1)}px),${z.toFixed(1)}px) rotate(${(f.spin * p * 3).toFixed(1)}deg)`;
      const blur = z > 160 ? Math.min(6, Math.round((z - 160) / 100)) : 0;
      if (blur !== f.blur) { f.blur = blur; f.el.style.filter = blur ? `blur(${blur}px)` : 'none'; }
    });
    // the title flies in, holds, then becomes the heading above the clip as it arrives
    const land = soft(1 - clamp((left - 40) / (vh * .62)));
    const small = V.small ? .52 : .4, y = mix(0, 212 - 40 - V.headH * small / 2 - vh / 2, land);
    const inn = soft(span(p, 0, .3));
    head.style.opacity = soft(span(p, 0, .16)).toFixed(3);
    head.style.transform = `translate3d(0,calc(-50% + ${y.toFixed(1)}px),0) scale(${(mix(.62, 1, inn) * mix(1, small, land)).toFixed(4)})`;
    head.style.zIndex = 1;
  }

  function drawFlow() {
    tiles.forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > V.vh + 200) return;
      const q = clamp((V.vh - r.top) / (V.vh + r.height));
      el.style.setProperty('--py', `${mix(-34, 34, q).toFixed(1)}px`);
      el.style.setProperty('--uy', `${mix(90, 0, soft(span(q, .08, .5))).toFixed(1)}px`);
    });
    const qt = quest.getBoundingClientRect().top;
    quest.style.setProperty('--qs', mix(.84, 1, soft(clamp((V.vh - qt) / (V.vh * .62)))).toFixed(4));
  }

  /* smoothing: the scenes ease towards the scroll position; the page itself scrolls natively */
  let raf = 0, last = 0;
  function frame(now) {
    const dt = Math.min(50, now - last || 16); last = now;
    const f = 1 - Math.exp(-dt / 85), y = window.scrollY, vh = V.vh;
    const a = clamp((y - shot.offsetTop) / (shot.offsetHeight - vh));
    const flyTop = fly.getBoundingClientRect().top, trip = fly.offsetHeight - vh;
    const b = clamp((-flyTop + vh * .55) / (trip + vh * .55));
    let busyNow = false;
    [['shot', a], ['fly', b]].forEach(([n, to]) => { const d = to - cur[n]; if (Math.abs(d) > .0002) { cur[n] += d * f; busyNow = true; } else cur[n] = to; });
    if (y < shot.offsetTop + shot.offsetHeight) drawShot(cur.shot);
    if (flyTop < vh * 1.2 && flyTop + fly.offsetHeight > -100) drawFly(cur.fly, trip * (1 - clamp(cur.fly * (trip + vh * .55) / trip - vh * .55 / trip)));
    drawFlow();
    raf = busyNow ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  if (!still) {
    measure();
    cur.shot = clamp((window.scrollY - shot.offsetTop) / (shot.offsetHeight - V.vh));
    drawShot(cur.shot); wake();
    window.addEventListener('scroll', wake, { passive: true });
    const again = () => { measure(); drawShot(cur.shot); wake(); };
    window.addEventListener('resize', again); window.addEventListener('load', again);
    if (document.fonts) document.fonts.ready.then(again);

    // project screens lean towards the cursor
    tiles.forEach((el) => {
      const ui = $('.tile__ui', el);
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        ui.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - .5) * 9).toFixed(2)}deg`); ui.style.setProperty('--rx', `${((.5 - (e.clientY - r.top) / r.height) * 7).toFixed(2)}deg`);
      });
      el.addEventListener('pointerleave', () => { ui.style.setProperty('--ry', '0deg'); ui.style.setProperty('--rx', '0deg'); });
    });
  }

  /* ---------- Top bar: jumps land on the finished moment of each scene ---------- */
  const abs = (el) => el.getBoundingClientRect().top + window.scrollY;
  const stops = {
    top: () => 0,
    work: () => (still ? abs(tile) - 80 : shot.offsetTop + (shot.offsetHeight - V.vh) * .97),
    'side-quests': () => (still ? abs($('#side-quests')) : abs(fly) + (fly.offsetHeight - V.vh) * .42),
  };
  const links = $$('.bar a[data-nav]');
  links.forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: stops[l.dataset.nav](), behavior: still ? 'auto' : 'smooth' }); history.replaceState(null, '', l.dataset.nav === 'top' ? location.pathname : `#${l.dataset.nav}`); }));
  $('.bar__cta').addEventListener('click', (e) => { e.preventDefault(); $('#contact').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); });
  const spy = () => {
    const y = window.scrollY + window.innerHeight * .5;
    const now = y > abs($('#side-quests')) ? 'side-quests' : window.scrollY > (still ? abs(tile) - 300 : (shot.offsetHeight - window.innerHeight) * .2) ? 'work' : 'top';
    links.forEach((l) => (l.dataset.nav === now ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
  };
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('load', () => { const h = location.hash.slice(1); if (stops[h]) window.scrollTo(0, stops[h]()); spy(); });

  /* ---------- Side quests: clips loop like GIFs while on screen; click one for the big version + details ---------- */
  const clips = $$('.quest__clip'), onScreen = new Set();
  const playClips = () => clips.forEach((v) => { if (!still && onScreen.has(v) && !$('.qpop[open]')) v.play().catch(() => {}); else v.pause(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { es.forEach((en) => (en.isIntersecting ? onScreen.add(en.target) : onScreen.delete(en.target))); playClips(); }, { threshold: .25 });
    clips.forEach((v) => io.observe(v));
  }
  $$('.quest__open').forEach((btn) => {
    const pop = document.getElementById(btn.dataset.quest), big = $('.qpop__clip', pop);
    btn.addEventListener('click', () => {
      pop.showModal(); document.documentElement.classList.add('has-qpop'); playClips();
      big.currentTime = 0; if (still) big.controls = true; else big.play().catch(() => {});
    });
    $('.qpop__close', pop).addEventListener('click', () => pop.close());
    pop.addEventListener('click', (e) => { if (e.target === pop) pop.close(); });
    pop.addEventListener('close', () => { big.pause(); document.documentElement.classList.remove('has-qpop'); playClips(); });
  });

  /* ---------- "View project" label follows the cursor over a project ---------- */
  const vl = $('#viewLabel');
  if (!still && window.matchMedia('(hover: hover)').matches) {
    $$('[data-view]').forEach((c) => {
      c.addEventListener('pointermove', (e) => { vl.classList.add('is-on'); vl.style.setProperty('--vx', `${e.clientX}px`); vl.style.setProperty('--vy', `${e.clientY}px`); });
      c.addEventListener('pointerleave', () => vl.classList.remove('is-on'));
    });
    window.addEventListener('scroll', () => vl.classList.remove('is-on'), { passive: true });
  }
})();
