/* Page behaviour. Reads the scroll position, moves the DOM pieces, and tells universe.js what to draw. */
(() => {
'use strict';
const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const wide = matchMedia('(min-width: 901px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');

let still = calm.matches, dirty = true, uni = null;
let vh = innerHeight, H = innerHeight, sy = scrollY, ry = scrollY, last = 0;
root.classList.toggle('still', still);

/* ---------- Layout measurements ---------- */
const sec = {};
for (const id of ['top', 'about', 'skills', 'work', 'experience', 'certifications', 'results', 'contact']) sec[id] = { el: document.getElementById(id), t: 0, h: 1 };
const seen = k => clamp((Math.min(sec[k].t + sec[k].h - ry, vh) - Math.max(sec[k].t - ry, 0)) / vh);
const through = (k, y = sy) => clamp((y - sec[k].t) / Math.max(1, sec[k].h - vh));

function measure() {
  vh = innerHeight; H = $('#sky').clientHeight || vh;
  const panelsBox = $('#panels'); if (wide.matches) panelsBox.style.setProperty('--open', panelsBox.clientWidth - 4 * 96 + 'px'); else panelsBox.style.removeProperty('--open');
  results.measure();
  for (const k in sec) { const r = sec[k].el.getBoundingClientRect(); sec[k].t = r.top + scrollY; sec[k].h = r.height; }
  flight.measure(); nav.place(); dirty = true;
}

/* ---------- Navigation ---------- */
const nav = (() => {
  const links = $$('.pill a'), dot = $('.pill-dot'), burger = $('#burger'), menu = $('#menu'); let cur = null;
  const close = () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); if (o) links[0].focus({ preventScroll: true }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { close(); burger.focus(); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.nav')) close(); });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); close();
    history.pushState(null, '', a.hash); scrollTo({ top: a.hash === '#top' ? 0 : t.getBoundingClientRect().top + scrollY, behavior: still ? 'auto' : 'smooth' });
    if (a.classList.contains('skip')) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }));
  const place = () => { if (!cur) { dot.style.opacity = 0; return; } dot.style.opacity = 1; dot.style.width = cur.offsetWidth + 'px'; dot.style.transform = `translateX(${cur.offsetLeft}px)`; };
  const order = ['about', 'skills', 'work', 'experience', 'results', 'contact'];
  return {
    place,
    update() {
      root.classList.toggle('scrolled', ry > 60);
      const y = ry + vh * .45; let id = null; for (const k of order) if (sec[k].t <= y) id = k;
      if (ry + vh > document.documentElement.scrollHeight - 4) id = 'contact';
      const a = links.find(l => l.hash === '#' + id) || null; if (a === cur) return;
      cur?.removeAttribute('aria-current'); a?.setAttribute('aria-current', 'true'); cur = a; place();
    }
  };
})();

/* ---------- ID card: a verlet strap with the card as the weight ---------- */
const rope = (() => {
  const box = $('#lanyard'), card = $('#card'), flip = $('#cardFlip'), a = $('#strapA'), b = $('#strapB'), N = 9, AY = -70;
  let n = [], ax = 0, rx = 0, ryy = 0, seg = 1, th = 0, om = 0, drag = null, moved = 0, acc = 0, t = 0, awake = false;
  function reset(kick = 0) {
    ax = box.clientWidth / 2; ryy = card.offsetTop - 31; rx = ax; const L = ryy - AY; seg = L / (N - 1);
    n = Array.from({ length: N }, (_, i) => { const x = ax + kick * i / N, y = AY + seg * i; return { x, y, px: x, py: y }; }); draw();
  }
  function draw() {
    let d = `M${n[0].x.toFixed(1)} ${n[0].y.toFixed(1)}`;
    for (let i = 0; i < N - 1; i++) { const p = n[Math.max(0, i - 1)], q = n[i], r = n[i + 1], s = n[Math.min(N - 1, i + 2)]; d += `C${(q.x + (r.x - p.x) / 6).toFixed(1)} ${(q.y + (r.y - p.y) / 6).toFixed(1)} ${(r.x - (s.x - q.x) / 6).toFixed(1)} ${(r.y - (s.y - q.y) / 6).toFixed(1)} ${r.x.toFixed(1)} ${r.y.toFixed(1)}`; }
    a.setAttribute('d', d); b.setAttribute('d', `M${n[0].x} ${AY - 230}V${AY + 1}`);
    card.style.transform = `translate(${(n[N - 1].x - rx).toFixed(2)}px,${(n[N - 1].y - ryy).toFixed(2)}px) rotate(${th.toFixed(4)}rad)`;
  }
  function step(h) {
    t += h; const e = n[N - 1];
    for (let i = 1; i < N; i++) { const p = n[i], vx = (p.x - p.px) * .990, vy = (p.y - p.py) * .990; p.px = p.x; p.py = p.y; p.x += vx + Math.sin(t * .9 + i * .2) * 26 * h * h; p.y += vy + 2500 * h * h; }
    for (let k = 0; k < 18; k++) {
      if (drag) { e.x += (drag.x - e.x) * .6; e.y += (drag.y - e.y) * .6; }
      for (let i = 0; i < N - 1; i++) { const p = n[i], q = n[i + 1], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d, wp = i ? 1 : 0, wq = i + 1 === N - 1 ? (drag ? 0 : .10) : 1, w = wp + wq || 1; p.x += dx * f * wp / w; p.y += dy * f * wp / w; q.x -= dx * f * wq / w; q.y -= dy * f * wq / w; }
    }
    const p = n[N - 2], ph = Math.atan2(-(e.x - p.x), e.y - p.y); om += ((ph - th) * 95 - om * 6.5) * h; th += om * h;
  }
  const at = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  flip.addEventListener('pointerdown', e => { if (still || e.button) return; const p = at(e), c = n[N - 1]; drag = { x: c.x, y: c.y, ox: p.x - c.x, oy: p.y - c.y, sx: p.x, sy: p.y }; moved = 0; });
  addEventListener('pointermove', e => {
    if (!drag) return; const p = at(e); moved = Math.max(moved, Math.hypot(p.x - drag.sx, p.y - drag.sy)); if (moved < 5) return;
    if (!drag.cap) { drag.cap = true; flip.setPointerCapture?.(e.pointerId); }
    let x = p.x - drag.ox - ax, y = p.y - drag.oy - AY; const m = (ryy - AY) * 1.12, d = Math.hypot(x, y); if (d > m) { x *= m / d; y *= m / d; } drag.x = ax + x; drag.y = AY + y; box.classList.add('touched');
  });
  const drop = () => { drag = null; }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  flip.addEventListener('click', () => { if (moved > 5) { moved = 0; return; } flip.setAttribute('aria-pressed', flip.getAttribute('aria-pressed') !== 'true'); om += 2.2; box.classList.add('touched'); });
  return {
    reset,
    update(dt, visible) {
      if (!visible) { awake = false; return; } if (!awake) { awake = true; if (!still) reset(wide.matches ? 64 : 34); }
      if (still) return; acc = Math.min(acc + dt, .05); while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } draw();
    }
  };
})();

/* ---------- Portrait: hero figure -> stardust -> ID card ---------- */
const portrait = (() => {
  const hole = $('#hole'); let state = 'wait', t0 = 0;
  const done = () => { state = 'done'; root.classList.remove('forming'); };
  return {
    arm() { if (state === 'wait' && !still && scrollY < sec.about.t + 200) root.classList.add('forming'); else done(); },
    done,
    update(now, s, p) {
      if (state === 'done') { s.asm = 0; return; }
      const r = hole.getBoundingClientRect(); s.card = [(r.left + r.width / 2 - innerWidth / 2) / H, .5 - (r.top + r.height / 2) / H, r.width / 2 / H, r.height / 2 / H];
      if (state === 'wait' && p > .985 && r.top < vh * .78 && r.bottom > 0) { state = 'forming'; t0 = now; }
      else if (state === 'wait' && r.bottom < -40) done();
      if (state === 'forming') { s.asm = clamp((now - t0) / 1900); if (s.asm >= 1) { root.classList.remove('forming'); if (now - t0 > 2600) done(); } }
    },
    get busy() { return state !== 'done'; }
  };
})();

/* ---------- The avatar: an animated Suresh steps in for the photo and introduces himself ---------- */
const talk = (() => {
  const LINES = [
    '0.69 Hi!|1.36 I’m|1.58 Suresh|1.95 Karakam.',
    '2.94 Welcome|3.34 to|3.43 my|3.66 corner|4.04 of|4.16 the|4.28 universe.',
    '5.55 I’m|5.79 an|5.92 AI|6.17 engineer|6.73 at|6.89 Capgemini,|7.67 in|7.81 Hyderabad.',
    '9.01 I|9.15 build|9.43 AI|9.67 agents|10.40 with|10.59 Microsoft|11.29 Copilot|11.78 Studio|12.21 and|12.43 Azure.',
    '13.34 My|13.58 agents|14.01 answer|14.36 from|14.61 approved|15.05 documents,',
    '16.00 show|16.24 their|16.44 sources,',
    '17.23 and|17.45 ask|17.72 a|17.80 person|18.43 before|18.77 anything|19.20 critical|19.64 runs.',
    '20.69 Scroll|21.06 down,|21.64 and|21.83 I’ll|22.09 show|22.31 you|22.47 what|22.73 I’ve|23.08 built.'
  ].map(l => l.split('|').map(w => [parseFloat(w), w.slice(w.indexOf(' ') + 1)]));
  const pin = $('.hero-pin'), box = $('#talk'), go = $('#talkGo'), label = $('.t-l', go), skipB = $('#talkStop'), say = $('#say');
  let v = null, mode = 'photo', t0 = 0, again = false, line = -1, auto = true, rested = 0, fresh = false, held = false, heard = false;
  const live = () => mode === 'in' || mode === 'live';
  function ui() {
    const loud = live() && !v.muted; box.classList.toggle('live', live()); box.classList.toggle('loud', loud); pin.classList.toggle('speaking', live()); skipB.hidden = !live();
    label.textContent = !live() ? 'Play my intro' : loud ? 'Mute' : 'Turn sound on'; if (!live()) { line = -1; say.replaceChildren(); }
  }
  function load() {
    const flatSky = !uni, el = flatSky ? $('.hs-av') : $('#introVid'); if (v === el) return; if (flatSky && !/Chrome|Firefox/.test(navigator.userAgent)) { box.classList.remove('ready'); return; }
    v = el; v.muted = true; v.preload = 'auto'; v.src = 'assets/video/intro' + (flatSky ? '-alpha.webm' : (matchMedia('(max-width: 900px)').matches ? '-s' : '') + '.mp4');
    v.onloadeddata = () => box.classList.add('ready'); v.onerror = () => { box.classList.remove('ready'); halt(); }; v.onended = leave;
    if (v.requestVideoFrameCallback) { const f = () => { fresh = true; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
  }
  /* Sound needs a click first: that is a browser rule. So he starts silently with captions, and the button starts him over out loud. */
  function start(loud) {
    if (!v) return; auto = false; if (intro.on) { intro.on = false; Object.assign(uni.s, { sky: 1, gas: 1, name: 1, body: 1 }); }
    again = live(); heard = loud; v.muted = !loud; v.volume = 1; v.currentTime = 0; const me = mode = again ? 'in' : 'wait'; t0 = performance.now();
    Promise.resolve(v.play()).then(() => { if (mode !== me) return; mode = 'in'; t0 = performance.now(); ui(); dirty = true; }, () => { if (mode === me) halt(); }); ui();
  }
  function halt() { v?.pause(); heard = false; mode = 'photo'; fade = null; if (uni && !intro.on) Object.assign(uni.s, { av: 0, body: 1, carry: false }); if (v) ui(); dirty = true; }
  function leave() { if (!live()) return; if (still || !uni) return halt(); v.pause(); heard = false; mode = 'out'; t0 = performance.now(); fade = null; if (uni.s.carry) { uni.s.carry = false; uni.s.dust = 0; } ui(); }
  let fade = null;
  go.addEventListener('click', () => { if (live() && (heard || !v.muted)) { v.muted = !v.muted; ui(); } else start(true); });
  skipB.addEventListener('click', () => { leave(); go.focus({ preventScroll: true }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && live()) leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held = live() && !v.paused; if (held) v.pause(); } else if (held) { held = false; v.play().catch(halt); } });
  return {
    load, halt,
    get on() { return mode !== 'photo'; }, get fade() { return fade; },
    update(now) {
      const s = uni?.s, p = still ? 0 : through('top'), t = (now - t0) / 1000;
      if (ry > vh * .2) auto = false;
      if (auto && uni && !still && !intro.on && v?.readyState > 2 && !navigator.connection?.saveData) { rested ||= now; if (now - rested > 700) start(false); }
      if (live()) {
        if (p > .63 || (still || !uni ? ry > vh * .85 : false)) return halt();
        v.volume = clamp(1.1 - p * 2.2); const c = v.currentTime; let i = LINES.length - 1; while (i >= 0 && c < LINES[i][0][0] - .16) i--;
        if (i !== line) { line = i; say.replaceChildren(...(LINES[i] || []).flatMap(([, w], k) => { const e = document.createElement('span'); e.textContent = w; return k ? [' ', e] : [e]; })); }
        if (i >= 0) [...say.children].forEach((e, k) => e.classList.toggle('on', c >= LINES[i][k][0] - .05));
      }
      if (!s) return;
      if (mode === 'in') { if (still) { s.body = 0; s.av = 1; } else { if (!again) s.body = 1 - ease(clamp(t / .85)); s.av = again ? Math.max(s.av * .999, .35 + .65 * ease(clamp(t / .5))) : ease(clamp((t - .08) / .85)); } if (t > 1) { mode = 'live'; s.av = 1; s.body = 0; } }
      if (mode === 'live' && !s.carry) { fade = 0; if (s.dust < .03) { s.carry = true; s.dust = 1; fade = null; } }
      if (mode === 'out') { s.av = 1 - ease(clamp(t / .8)); s.body = ease(clamp((t - .15) / 1.25)); if (t > 1.45) halt(); }
      if (mode !== 'photo' && (fresh || !v.requestVideoFrameCallback)) { fresh = false; uni.video(v); }
    }
  };
})();

/* ---------- Periodic table ---------- */
(() => {
  const table = $('#ptable'), out = $('#readout'), tiles = $$('.tiles li').map(li => ({ li, b: $('button', li), r: +li.style.getPropertyValue('--r'), c: +li.style.getPropertyValue('--c'), f: li.dataset.f }));
  const label = Object.fromEntries($$('.fam button').map(b => [b.dataset.fam, b.textContent])); let cur = null;
  function show(t) {
    if (t === cur) return; cur?.li.classList.remove('sel'); cur = t; t.li.classList.add('sel'); tiles.forEach(x => x.b.tabIndex = x === t ? 0 : -1);
    out.dataset.f = t.f; $('.r-sym', out).textContent = $('b', t.b).textContent; $('.r-fam', out).textContent = label[t.f]; $('.r-name', out).textContent = t.b.dataset.n; $('.r-note', out).textContent = t.b.dataset.d;
  }
  table.addEventListener('pointerover', e => { const li = e.target.closest('li'); if (li && e.pointerType === 'mouse') show(tiles.find(t => t.li === li)); });
  table.addEventListener('focusin', e => { const li = e.target.closest('li'); if (li) show(tiles.find(t => t.li === li)); });
  table.addEventListener('click', e => { const li = e.target.closest('li'); if (li) show(tiles.find(t => t.li === li)); });
  table.addEventListener('keydown', e => {
    const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key]; if (!d || !cur) return; e.preventDefault();
    const c = tiles.filter(t => d[0] ? (t.r - cur.r) * d[0] > 0 : t.r === cur.r && (t.c - cur.c) * d[1] > 0);
    c.sort((a, b) => d[0] ? Math.abs(a.r - cur.r) - Math.abs(b.r - cur.r) || Math.abs(a.c - cur.c) - Math.abs(b.c - cur.c) : Math.abs(a.c - cur.c) - Math.abs(b.c - cur.c)); c[0]?.b.focus();
  });
  $$('.fam button').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true'; $$('.fam button').forEach(x => x.setAttribute('aria-pressed', x === b && on));
    if (on) { table.dataset.on = b.dataset.fam; show(tiles.find(t => t.f === b.dataset.fam)); } else delete table.dataset.on;
  }));
  show(tiles.find(t => $('b', t.b).textContent === 'Cs'));
})();

/* ---------- Projects ---------- */
const work = (() => {
  const box = $('#panels'), panels = $$('.panel', box), vids = panels.map(p => $('video', p)); let on = -1;
  const load = i => { const v = vids[i]; if (v && !v.src) { v.src = `assets/video/${panels[i].dataset.v}.mp4`; v.load(); } };
  const play = i => { load(i); if (!still) vids[i].play().catch(() => {}); };
  function open(i) {
    if (i === on) return; on = i; panels.forEach((p, k) => { p.classList.toggle('on', k === i); $('.tab', p).setAttribute('aria-expanded', k === i); });
    if (near) { play(i); load(i + 1); vids.forEach((v, k) => { if (k !== i) v.pause(); }); }
  }
  let near = false;
  panels.forEach((p, i) => {
    $('.tab', p).addEventListener('click', () => { if (wide.matches && !still) scrollTo({ top: sec.work.t + (i + .5) / 5 * (sec.work.h - vh), behavior: 'smooth' }); else open(i); });
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && wide.matches && i !== on) play(i); });
    p.addEventListener('pointerleave', () => { if (wide.matches && i !== on) vids[i].pause(); });
  });
  /* Starting a decoder cold drops frames, so open each one briefly while the visitor is still a section away. */
  let warm = false;
  async function warmUp() {
    if (warm || still || !wide.matches || navigator.connection?.saveData) return; warm = true;
    for (let i = 0; i < vids.length; i++) { load(i); try { await vids[i].play(); } catch { continue; } if (!(near && i === on)) vids[i].pause(); await new Promise(r => setTimeout(r, 160)); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { if (es[0].isIntersecting) warmUp(); }, { rootMargin: '230% 0px' }).observe(sec.work.el);
    new IntersectionObserver(es => { near = es[0].isIntersecting; if (!wide.matches) return; if (near && on >= 0) { play(on); load(on + 1); } else vids.forEach(v => v.pause()); }, { rootMargin: '60% 0px' }).observe(sec.work.el);
    const io = new IntersectionObserver(es => { if (wide.matches) return; es.forEach(e => { const i = vids.indexOf(e.target); e.isIntersecting ? play(i) : vids[i].pause(); }); }, { rootMargin: '10% 0px', threshold: .2 }); vids.forEach(v => io.observe(v));
  }
  open(0);
  return {
    update() { if (wide.matches && !still) open(Math.min(4, Math.floor(through('work', ry) * 5))); },
    motion() { vids.forEach((v, i) => { if (still) { v.pause(); load(i); } else if (near && (i === on || !wide.matches)) play(i); }); }
  };
})();

/* ---------- Experience: the slingshot path ---------- */
const flight = (() => {
  const box = $('#path'), svg = $('#traj'), base = $('.t-base', svg), line = $('.t-on', svg), probe = $('.probe', svg), stops = $$('.stop', box); let len = 0, ok = false;
  return {
    measure() {
      const b = box.getBoundingClientRect(), big = wide.matches, pts = [];
      stops.forEach((s, i) => { const r = $('.planet', s).getBoundingClientRect(), side = i % 2 ? 1 : -1, x = r.left - b.left + r.width / 2, y = r.top - b.top + r.height / 2, R = r.width / 2 * (i ? 1 : .95); pts.push({ x: big ? x + side * (R + 26) : Math.max(-9, x - R - 9), y, R }); });
      if (!pts.length) return; let d = `M${b.width * (big ? .5 : .02)} -${big ? 70 : 40}`, p = { x: b.width * (big ? .5 : .02), y: big ? -70 : -40 };
      for (const q of pts) { const k = (q.y - p.y) * .5; d += `C${p.x} ${p.y + k} ${q.x} ${q.y - k} ${q.x} ${q.y}`; p = q; }
      d += `C${p.x} ${p.y + 90} ${b.width * (big ? .5 : .02)} ${p.y + 90} ${b.width * (big ? .5 : .02)} ${b.height + 40}`;
      base.setAttribute('d', d); line.setAttribute('d', d); len = line.getTotalLength(); line.style.strokeDasharray = len; ok = true;
    },
    update() {
      if (!ok) return; const s = sec.experience; const p = still ? 1 : clamp((sy + vh * .62 - (s.t + 160)) / (s.h - 200)); line.style.strokeDashoffset = len * (1 - p);
      const q = line.getPointAtLength(len * p); probe.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`); probe.style.opacity = still || p <= 0 ? 0 : 1;
    }
  };
})();

/* ---------- Results: sideways constellation ---------- */
const results = (() => {
  const s = $('#results'), track = $('#track'), path = $('#constel path'), nodes = $$('.node', track); let over = 0, len = 1, p = 0;
  track.addEventListener('scroll', () => { p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth); dirty = true; }, { passive: true });
  track.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && wide.matches && !still) { e.preventDefault(); scrollBy({ top: d * vh * .45, behavior: 'smooth' }); } });
  return {
    measure() {
      const big = wide.matches && !still; over = big ? Math.max(0, track.scrollWidth - document.documentElement.clientWidth) : 0; s.style.setProperty('--over', over + 'px'); if (!big) track.style.transform = '';
      const b = track.getBoundingClientRect(); path.setAttribute('d', nodes.map((n, i) => { const r = n.getBoundingClientRect(); return (i ? 'L' : 'M') + (r.left - b.left + r.width / 2 + track.scrollLeft).toFixed(1) + ' ' + (r.top - b.top + r.height / 2).toFixed(1); }).join(''));
      len = path.getTotalLength() || 1; path.style.strokeDasharray = len;
    },
    update() {
      if (over) { p = through('results'); track.style.transform = `translate3d(${(-over * p).toFixed(1)}px,0,0)`; }
      path.style.strokeDashoffset = still ? 0 : len * (1 - clamp(p * 1.25 + .06)); return p;
    }
  };
})();

/* ---------- What the sky looks like in each section ---------- */
const SKY = {
  top: { top: [.016, .040, .108], bot: [.125, .255, .465], hz: [.16, .26, .44], h: .5, f: 1 },
  about: { top: [.012, .027, .070], bot: [.026, .060, .140], hz: [.10, .18, .36], h: .75, f: .7 },
  skills: { top: [.012, .027, .070], bot: [.022, .050, .118], hz: [.10, .16, .30], h: .55, f: .9 },
  work: { top: [.010, .021, .055], bot: [.022, .050, .120], hz: [.11, .18, .34], h: .6, f: .4 },
  experience: { top: [.013, .023, .058], bot: [.050, .043, .082], hz: [.36, .15, .075], h: .62, f: .7 },
  certifications: { top: [.012, .025, .066], bot: [.034, .054, .118], hz: [.24, .15, .16], h: .6, f: .8 },
  results: { top: [.012, .030, .086], bot: [.028, .088, .195], hz: [.13, .28, .50], h: .95, f: 1 },
  contact: { top: [.007, .012, .030], bot: [.010, .015, .034], hz: [.30, .13, .06], h: .14, f: .5 }
};
const cur = { top: [...SKY.top.top], bot: [...SKY.top.bot], hz: [...SKY.top.hz], h: .5, f: 1 }, G = { a: 0, x: 0, y: 0, k: .8, tilt: 1.1, roll: -.35 };

function sky(dt, now) {
  const s = uni.s, A = uni.A, k = still ? 1 : 1 - Math.exp(-dt * 5); let W = 0; const w = {}, m = { top: [0, 0, 0], bot: [0, 0, 0], hz: [0, 0, 0], h: 0, f: 0 };
  for (const id in SKY) { const v = seen(id); w[id] = v; W += v; for (const c of ['top', 'bot', 'hz']) for (let i = 0; i < 3; i++) m[c][i] += SKY[id][c][i] * v; m.h += SKY[id].h * v; m.f += SKY[id].f * v; }
  W = W || 1; for (const c of ['top', 'bot', 'hz']) for (let i = 0; i < 3; i++) cur[c][i] = mix(cur[c][i], m[c][i] / W, k); cur.h = mix(cur.h, m.h / W, k); cur.f = mix(cur.f, m.f / W, k);
  s.top = cur.top; s.bot = cur.bot; s.hazeC = cur.hz; s.haze = cur.h; s.flareDim = cur.f; s.starDim = mix(1, .55, w.work);

  const p = still ? 0 : through('top'); s.hero = p; s.shift = still ? ry / H : 0; $('.hero-pin').style.setProperty('--hp', p.toFixed(4));
  portrait.update(now, s, p); s.dust = mix(s.dust, still ? 0 : talk.fade ?? (p < .995 ? 1 : portrait.busy && seen('skills') < .3 ? 1 : 0), 1 - Math.exp(-dt * 3));

  const q = w.skills / (w.about + w.skills + 1e-4), big = A > 1; const to = { a: clamp((w.about - .12) * 1.6) * .74 + clamp(w.skills * 1.5) * .95 * (q > .2 ? 1 : q * 5), x: mix(big ? .10 : 0, big ? A * .33 : A * .46, q), y: mix(-.07, big ? .24 : .43, q), k: mix(big ? A * .46 : .52, big ? .60 : .24, q), tilt: mix(1.13, .80, q), roll: mix(-.36, -.62, q) };
  to.a = Math.min(to.a, .95) * (p > .55 || still ? 1 : 0); for (const i in to) G[i] = mix(G[i], to[i], still ? 1 : 1 - Math.exp(-dt * (i === 'a' ? 3.5 : 2.6))); Object.assign(s.gal, G); s.gal.spin = uni.time * .014 + sy / H * .06;

  const c = clamp((w.contact - .12) / .55); s.bh.a = mix(s.bh.a, ease(c), k); s.bh.k = big ? .47 : .27; s.bh.x = big ? A * .235 : 0; s.bh.y = big ? .055 : .235;
  if (ry > sec.experience.t || (!intro.on && !talk.on && now > 9000)) uni.prepareBlackHole();
  const a = (sec.skills.t - ry) / H, b = (sec.skills.t + sec.skills.h - ry) / H; s.plate = [a, b, a < 1.12 && b > -.12 ? 1 : 0];
  s.panY = -sy / H * .10; s.travel = sy / H * .042 + uni.time * .0014; s.panX = results.update() * 1.7 * w.results + (w.contact > w.results ? 1.7 * (1 - w.results) : 0); s.px = mix(s.px, still ? 0 : ptr.x, 1 - Math.exp(-dt * 4)); s.py = mix(s.py, still ? 0 : ptr.y, 1 - Math.exp(-dt * 4));
}
const ptr = { x: 0, y: 0 }; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true });

/* ---------- Opening sequence ---------- */
const intro = {
  on: false, t0: 0,
  start(now) { const s = uni.s; if (still || scrollY > vh * .6) { s.sky = s.gas = s.name = s.body = 1; return; } this.on = true; this.t0 = now; },
  update(now) { if (!this.on) return; const t = (now - this.t0) / 1000, s = uni.s, r = (a, b) => clamp((t - a) / (b - a)); s.sky = ease(r(0, .7)); s.gas = r(0, 1.6); s.name = r(.25, 1.5); s.body = ease(r(.55, 2.35)); if (t > 2.4) { this.on = false; s.body = 1; } }
};

/* ---------- Frame loop, with automatic resolution scaling on slower GPUs ---------- */
let fN = 0, fT = 0, skip = false;
function tick(now) {
  requestAnimationFrame(tick); const raw = now - last; if (document.hidden) { last = now; return; }
  ry = scrollY; const moving = ry !== sy; if (still && !dirty && !moving && !talk.on) { last = now; return; }
  const dt = Math.min(.05, raw / 1000 || .016); last = now; dirty = false;
  sy = still || Math.abs(ry - sy) < .4 ? ry : mix(sy, ry, 1 - Math.exp(-dt * 12));
  nav.update(); work.update(); if (seen('experience') || still) flight.update(); rope.update(dt, seen('about') > 0);
  if (!uni) { talk.update(now); $('.hero-pin').style.setProperty('--hp', still ? 0 : through('top').toFixed(4)); results.update(); return; }
  skip = !skip; if (seen('work') > .97 && skip) return;               // videos are the show here; draw the sky at half rate
  intro.update(now); talk.update(now); sky(dt, now); uni.render(still ? 0 : dt);
  if (!still && raw < 100 && !intro.on) { fT += raw; if (++fN === 45) { const avg = fT / fN; fN = fT = 0; if (avg > 24 && uni.q > .5) uni.resize(uni.q - .14); } }
}

/* ---------- Motion switch ---------- */
const mBtn = $('#motion');
function setStill(v) {
  still = v; root.classList.toggle('still', v); mBtn.setAttribute('aria-pressed', v); mBtn.setAttribute('aria-label', v ? 'Play motion' : 'Pause motion'); mBtn.title = v ? 'Play motion' : 'Pause motion';
  if (talk.on) talk.halt(); if (v) { portrait.done(); intro.on = false; if (uni) Object.assign(uni.s, { sky: 1, gas: 1, name: 1, body: 1 }); $$('.rise').forEach(e => e.classList.add('in')); rope.reset(); }
  work.motion(); requestAnimationFrame(measure);
}
mBtn.setAttribute('aria-pressed', still); if (still) mBtn.setAttribute('aria-label', mBtn.title = 'Play motion');
mBtn.addEventListener('click', () => setStill(!still)); calm.addEventListener?.('change', e => setStill(e.matches));

/* ---------- Small things ---------- */
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget, m = 'sureshaiagentic448@gmail.com';
  try { await navigator.clipboard.writeText(m); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('.mail a')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Press Ctrl+C'; }
  setTimeout(() => b.textContent = 'Copy', 1800);
});
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px' });
  [['.head > *', .09], ['.about-text > *', .07], ['.facts > *, .motto', .06], ['.yr, .job', .08], ['.clist li', .06], ['.contact-in > *', .08]].forEach(([q, d]) => $$(q).forEach(el => { el.classList.add('rise'); el.style.setProperty('--dl', [...el.parentElement.children].indexOf(el) * d + 's'); io.observe(el); }));
}

/* ---------- Start ---------- */
function flat(why) { if (why) console.info('Static sky:', why); uni = null; root.classList.remove('live'); root.classList.add('no-gl'); portrait.done(); $$('.hero-static img').forEach(i => { i.src = i.dataset.src; }); talk.halt(); talk.load(); dirty = true; }
rope.reset(); measure();
let rz; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { uni?.resize(); measure(); if (still) rope.reset(); }); });
new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); }).observe($('main'));
document.fonts?.ready.then(measure);
requestAnimationFrame(tick);
(async () => {
  const c = $('#sky'); let u;
  try { u = new Universe(c, 'assets/img/'); await u.loadHero(); } catch (e) { return flat(e.message); }
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); flat('context lost'); });
  uni = u; portrait.arm(); intro.start(performance.now()); root.classList.add('live'); dirty = true; window.universe = u;
  talk.load(); u.loadGalaxy().then(() => dirty = true, () => {});
})();
})();
