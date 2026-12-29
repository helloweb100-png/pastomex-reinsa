/* =========================================================
   PASTOMEX REINSA · script.js
   Cada módulo está aislado en try/catch: si uno falla, el resto
   sigue y el contenido siempre queda visible.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Única fuente del número de WhatsApp ---------- */
  const WHATSAPP = "523338089021";

  const root = document.documentElement;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const vw = () => window.innerWidth;
  const vh = () => window.innerHeight;
  const isMobile = () => vw() < 900;
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.error(e); } };

  /* ---------- Bucles compartidos ---------- */
  const anim = [];            // funciones por cuadro (canvas, cursor…)
  const scrollFns = [];       // funciones ligadas al scroll
  let ticking = false;
  function runScroll() { ticking = false; scrollFns.forEach((f) => safe(f)); }
  function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', () => { requestScroll(); resizeHooks.forEach((f) => safe(f)); }, { passive: true });
  const resizeHooks = [];
  (function loop(t) {
    if (!document.hidden) anim.forEach((f) => safe(() => f(t / 1000)));
    requestAnimationFrame(loop);
  })(0);

  /* ---------- WhatsApp ---------- */
  const waURL = (m) => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(m);
  function abrirWhatsApp(mensaje) {
    if (!WHATSAPP) return false;
    window.open(waURL(mensaje), '_blank', 'noopener');
    return true;
  }
  function initWA() {
    const els = $$('[data-wa]');
    if (!WHATSAPP) {
      els.forEach((e) => { e.hidden = true; });
      const fab = $('#fab'); if (fab) fab.hidden = true;
      return;
    }
    els.forEach((a) => {
      const m = a.dataset.wa;
      if (m) a.href = waURL(m);
      a.target = '_blank'; a.rel = 'noopener';
    });
  }

  /* ---------- Contador numérico ---------- */
  function countUp(el, to, dur) {
    dur = dur || 1600;
    const t0 = performance.now();
    (function step(t) {
      const k = clamp((t - t0) / dur, 0, 1);
      const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* =========================================================
     1. CARGADOR
     ========================================================= */
  function ready() {
    if (root.classList.contains('is-ready')) return;
    root.classList.add('is-ready');
    safe(heroIn);
  }
  function loader() {
    const ld = $('#loader');
    if (!ld) { ready(); return; }
    $$('.ld__strips i', ld).forEach((e, i) => e.style.setProperty('--k', i));
    $$('#menu .menu__bg i').forEach((e, i) => e.style.setProperty('--k', i));
    const g = $('#ldGrass');
    if (g) for (let i = 0; i < 28; i++) {
      const s = document.createElement('span');
      s.style.setProperty('--k', i); s.style.setProperty('--h', Math.round(rand(10, 56)));
      g.appendChild(s);
    }
    const num = $('#ldNum');
    const t0 = performance.now();
    (function cnt(t) {
      const k = clamp((t - t0) / 1200, 0, 1);
      if (num) num.textContent = String(Math.round(k * 100)).padStart(3, '0');
      if (k < 1) requestAnimationFrame(cnt);
    })(t0);
    let exited = false;
    const exit = () => {
      if (exited) return; exited = true;
      ld.classList.add('out');
      setTimeout(ready, 350);
      setTimeout(() => ld.classList.add('done'), 1100);
    };
    const tryExit = () => setTimeout(exit, Math.max(0, 1200 - (performance.now() - t0)));
    if (document.readyState === 'complete') tryExit(); else window.addEventListener('load', tryExit, { once: true });
    setTimeout(exit, 1400);
    setTimeout(ready, 2400);
  }

  /* =========================================================
     2. REVELADO (IntersectionObserver + respaldo por geometría)
     ========================================================= */
  function reveal() {
    const els = $$('.rv');
    let io = null;
    const show = (e) => {
      if (e.classList.contains('in')) return;
      e.classList.add('in');
      if (io) io.unobserve(e);
      $$('[data-count]', e).forEach((c) => countUp(c, +c.dataset.count));
    };
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) show(en.target); }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      els.forEach((e) => io.observe(e));
    }
    const geo = () => {
      const h = vh();
      els.forEach((e) => {
        if (e.classList.contains('in')) return;
        const r = e.getBoundingClientRect();
        if (r.top < h * 0.94 && r.bottom > 0) show(e);
      });
    };
    scrollFns.push(geo);
    resizeHooks.push(geo);
    setTimeout(geo, 2000);
    window.addEventListener('load', () => setTimeout(geo, 400));
    setTimeout(() => els.forEach(show), 9000); // última red de seguridad
    geo();
  }

  /* =========================================================
     3. HEADER · PROGRESO · RIEL · NAV ACTIVA · MENÚ
     ========================================================= */
  function chrome() {
    const hdr = $('#hdr'), bar = $('#bar'), rail = $('#rail'), ball = $('#railBall');
    const links = $$('.nav a');
    const secs = links.map((a) => $(a.getAttribute('href')));
    let lastY = window.scrollY;
    scrollFns.push(() => {
      const y = window.scrollY, H = vh();
      const max = Math.max(1, document.documentElement.scrollHeight - H);
      const p = clamp(y / max, 0, 1);
      hdr.classList.toggle('solid', y > 80);
      const menuOpen = $('#menu').classList.contains('open');
      hdr.classList.toggle('hide', !menuOpen && y > 300 && y > lastY + 4);
      if (y < lastY - 4 || y <= 300) hdr.classList.remove('hide');
      lastY = y;
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (rail && ball && vw() >= 1024) {
        const rh = rail.offsetHeight - 24;
        ball.style.transform = 'translateY(' + (p * rh).toFixed(1) + 'px) rotate(' + (y * 0.6).toFixed(1) + 'deg)';
      }
      links.forEach((a, i) => {
        const s = secs[i]; if (!s) return;
        const r = s.getBoundingClientRect();
        a.classList.toggle('act', r.top < H * 0.4 && r.bottom > H * 0.4);
      });
    });

    // Menú móvil
    const burger = $('#burger'), menu = $('#menu'), fab = $('#fab');
    const setMenu = (open) => {
      menu.classList.toggle('open', open);
      menu.setAttribute('aria-hidden', String(!open));
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.body.style.overflow = open ? 'hidden' : '';
      if (fab) fab.classList.toggle('away', open);
      if (open) hdr.classList.remove('hide');
    };
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
    resizeHooks.push(() => { if (vw() >= 900 && menu.classList.contains('open')) setMenu(false); });
    const top = $('#toTop'); if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
  }

  /* =========================================================
     4. HERO: H1, rotador, marcador, parallax, cursor de luz
     ========================================================= */
  function splitChars(node) {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'wd';
          Array.from(part).forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) splitChars(n);
    });
  }
  let grassHero = null;
  function heroIn() {
    const h1 = $('#h1');
    if (grassHero) grassHero.grow();
    startRotator();
    startScore();
    if (!h1 || RM) return;
    const A = window.anime;
    if (!A) return;              // sin anime.js el H1 queda visible tal cual
    const label = h1.textContent;
    h1.setAttribute('aria-label', label);
    splitChars(h1);
    h1.classList.add('split');
    const chars = $$('.ch', h1);
    chars.forEach((c) => { c.style.transform = 'translateY(110%) rotate(6deg)'; });
    A({ targets: chars, translateY: ['110%', '0%'], rotate: [6, 0], delay: A.stagger(18), duration: 1100, easing: 'easeOutExpo' });
    setTimeout(() => chars.forEach((c) => { c.style.transform = ''; }), 4500);
  }
  function startRotator() {
    const list = $('#rotList'); if (!list || RM) return;
    const items = $$('b', list);
    list.appendChild(items[0].cloneNode(true));
    let n = 0;
    setInterval(() => {
      n++; list.style.setProperty('--n', n);
      if (n === items.length) {
        setTimeout(() => {
          list.style.transition = 'none'; n = 0; list.style.setProperty('--n', 0);
          void list.offsetHeight; list.style.transition = '';
        }, 850);
      }
    }, 2600);
  }
  function startScore() {
    const cells = $$('.score__d'); if (!cells.length || RM) return;
    const roll = () => {
      cells.forEach((c, i) => {
        const fin = c.dataset.final, isTxt = isNaN(+fin);
        const t0 = performance.now();
        const iv = setInterval(() => {
          if (performance.now() - t0 > 900 + i * 150) { clearInterval(iv); c.textContent = fin; return; }
          c.textContent = isTxt ? String.fromCharCode(65 + Math.random() * 26 | 0) + String.fromCharCode(65 + Math.random() * 26 | 0) : String(Math.random() * 90 + 10 | 0).slice(0, fin.length).padStart(fin.length, '0');
        }, 60);
      });
    };
    roll(); setInterval(roll, 10000);
  }
  function heroScroll() {
    const hero = $('#inicio'), bg = $('.hero__bg img');
    scrollFns.push(() => {
      const y = window.scrollY, h = hero.offsetHeight;
      if (y < h * 1.1 && bg && !RM) bg.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
    });
  }
  function cursorLight() {
    const el = $('#cursorLight'); if (!el || !FINE || RM) return;
    let tx = -999, ty = -999, x = -999, y = -999;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      const t = e.target && e.target.closest ? e.target.closest('.dark') : null;
      el.classList.toggle('on', !!t);
    }, { passive: true });
    document.addEventListener('pointerleave', () => el.classList.remove('on'));
    anim.push(() => {
      x = lerp(x, tx, 0.12); y = lerp(y, ty, 0.12);
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    });
  }

  /* =========================================================
     5. CANVAS: PASTO Y POLEN
     ========================================================= */
  const ptr = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });
  window.addEventListener('pointerleave', () => { ptr.x = ptr.y = -9999; });

  function watchVisible(el, cb) {
    let vis = true;
    if ('IntersectionObserver' in window) {
      vis = false;
      new IntersectionObserver((es) => es.forEach((e) => { vis = e.isIntersecting; if (cb) cb(vis); }), { rootMargin: '80px' }).observe(el);
    }
    return () => vis;
  }

  function createGrass(canvas, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, blades = [], grads = [], growth = RM ? 1 : 0, gStart = RM ? -1 : null, rectCache = null;
    const visible = watchVisible(canvas, (v) => { if (v && opts.autoGrow && gStart === null) gStart = performance.now(); });
    function build() {
      blades = [];
      const mob = isMobile();
      const per = Math.round(W / (mob ? 8 : 4.5) * (opts.density || 1));
      const sc = [0.6, 0.8, 1], hs = Math.min(1, Math.max(.55, H / 330));
      for (let l = 0; l < 3; l++) {
        const by = H * (l === 0 ? 0.74 : l === 1 ? 0.88 : 1) + (l === 2 ? 2 : 0);
        for (let i = 0; i < per; i++) {
          blades.push({ l: l, b: i % 2, x: rand(-6, W + 6), by: by + rand(-4, 4), h: rand(60, 190) * sc[l] * hs, tilt: rand(-0.18, 0.18), ph: rand(0, 6.28), sp: rand(0.6, 1.4), w: rand(3, 6) * (0.8 + l * 0.1), push: 0 });
        }
      }
      const cols = [['#0C3B1E', '#1F8A3B'], ['#12602a', '#4fb04a'], ['#1F8A3B', '#7ED957']];
      grads = cols.map((c) => { const g = ctx.createLinearGradient(0, H, 0, H * 0.15); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); return g; });
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.max(1, W * dpr | 0); canvas.height = Math.max(1, H * dpr | 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (RM) draw(0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const wind = (x) => Math.sin(t * 0.35 + x * 0.004);
      const r = rectCache = canvas.getBoundingClientRect();
      const px = ptr.x - r.left, py = ptr.y - r.top;
      for (let l = 0; l < 3; l++) {
        for (let b = 0; b < 2; b++) {
          ctx.beginPath();
          for (let i = 0; i < blades.length; i++) {
            const bl = blades[i]; if (bl.l !== l || bl.b !== b) continue;
            let target = 0;
            if (!RM) {
              const dx = bl.x - px, dy = (bl.by - bl.h * 0.5) - py, d = Math.sqrt(dx * dx + dy * dy);
              if (d < 150) target = Math.sign(dx || 1) * (1 - d / 150) * 0.9;
              bl.push = lerp(bl.push, target, 0.1);
            }
            const ang = bl.tilt + (RM ? 0 : Math.sin(t * bl.sp + bl.x * 0.012 + bl.ph) * 0.12 + wind(bl.x) * 0.1) + bl.push;
            const h = bl.h * growth;
            const tx = bl.x + Math.sin(ang) * h, ty = bl.by - Math.cos(ang) * h;
            const cx = bl.x + Math.sin(ang * 0.5) * h * 0.55, cy = bl.by - Math.cos(ang * 0.5) * h * 0.55;
            ctx.moveTo(bl.x - bl.w / 2, bl.by);
            ctx.quadraticCurveTo(cx - bl.w * 0.3, cy, tx, ty);
            ctx.quadraticCurveTo(cx + bl.w * 0.3, cy, bl.x + bl.w / 2, bl.by);
          }
          ctx.globalAlpha = b ? 0.82 : 1;
          ctx.fillStyle = grads[l];
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    if (!RM) anim.push((t) => {
      if (!visible() || !W) return;
      if (gStart !== null) growth = clamp((performance.now() - gStart) / 2200, 0, 1), growth = 1 - Math.pow(1 - growth, 3);
      draw(t);
    });
    resize();
    resizeHooks.push(() => { const w0 = W; resize(); if (w0 !== W && gStart === null && !opts.autoGrow) growth = 0; });
    return { grow: () => { if (gStart === null || gStart === -1) gStart = performance.now(); }, resize: resize };
  }

  function createPolen(canvas, count) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, ps = [];
    const visible = watchVisible(canvas);
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = Math.max(1, W * dpr | 0); canvas.height = Math.max(1, H * dpr | 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = isMobile() ? Math.round(count / 2) : count;
      ps = [];
      for (let i = 0; i < n; i++) ps.push({ x: rand(0, W), y: rand(0, H), r: rand(1, 2.8), vy: rand(0.15, 0.6), ph: rand(0, 6.28), sp: rand(0.6, 1.6), gold: Math.random() < 0.35, vx: 0, py: 0 });
      if (RM) draw(0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const r = canvas.getBoundingClientRect(), px = ptr.x - r.left, py = ptr.y - r.top;
      ps.forEach((p) => {
        if (!RM) {
          p.y -= p.vy; p.x += Math.sin(t * p.sp + p.ph) * 0.35 + p.vx; p.vx *= 0.92;
          const dx = p.x - px, dy = p.y - py, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 120 && d > 0) { p.vx += dx / d * 0.5; p.y += dy / d * 0.8; }
          if (p.y < -10) { p.y = H + 10; p.x = rand(0, W); }
          if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        }
        const a = 0.35 + 0.65 * Math.pow(Math.sin(t * 2 * p.sp + p.ph), 2);
        const col = p.gold ? '235,203,98' : '126,217,87';
        ctx.fillStyle = 'rgba(' + col + ',' + (a * 0.18).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
    }
    if (!RM) anim.push((t) => { if (visible() && W) draw(t); });
    resize(); resizeHooks.push(resize);
  }

  /* =========================================================
     6. MANIFIESTO palabra por palabra
     ========================================================= */
  function wrapWords(node) {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrapWords(n);
    });
  }
  function manifest() {
    const mf = $('[data-manifest]'); if (!mf || RM) return;
    wrapWords(mf);
    const words = $$('.w', mf);
    root.classList.add('mf-on');
    let last = -1;
    const fn = () => {
      const r = mf.getBoundingClientRect(), H = vh();
      const p = clamp((H * 0.8 - r.top) / (H * 0.4 + r.height), 0, 1);
      const n = Math.round(p * words.length);
      if (n === last) return; last = n;
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    scrollFns.push(fn); resizeHooks.push(fn); fn();
    const big = $('#big30');
    if (big) scrollFns.push(() => {
      const r = big.parentElement.getBoundingClientRect();
      big.style.transform = 'translateY(' + ((vh() / 2 - r.top - r.height / 2) * -0.12).toFixed(1) + 'px)';
    });
  }

  /* =========================================================
     7. SERVICIOS EN PILA
     ========================================================= */
  function stack() {
    const cards = $$('.svc'); if (!cards.length) return;
    const inners = cards.map((c) => $('.svc__in', c));
    const imgs = cards.map((c) => { const m = $('.svc__media', c); return m && !m.classList.contains('svc__media--contain') ? $('img', m) : null; });
    scrollFns.push(() => {
      const H = vh(), hdr = isMobile() ? 74 : 84;
      cards.forEach((c, i) => {
        const nx = cards[i + 1];
        if (!RM) {
          let q = 0;
          if (nx) {
            const rn = nx.getBoundingClientRect().top, st = hdr + (i + 1) * 14;
            q = clamp((H - rn) / Math.max(1, H - st), 0, 1);
          }
          inners[i].style.transform = q > 0 ? 'scale(' + (1 - 0.06 * q).toFixed(4) + ')' : '';
          inners[i].style.filter = q > 0 ? 'brightness(' + (1 - 0.18 * q).toFixed(3) + ')' : '';
        }
        const im = imgs[i];
        if (im && !RM) {
          const r = c.getBoundingClientRect();
          if (r.bottom > -100 && r.top < H + 100) {
            const t = clamp((r.top + r.height / 2 - H / 2) / H, -1, 1);
            im.style.transform = 'translate3d(0,' + (t * -6).toFixed(2) + '%,0)';
          }
        }
      });
    });
  }

  /* =========================================================
     8. LA CANCHA: la imagen se abre
     ========================================================= */
  function expand() {
    const ex = $('#cancha'); if (!ex || RM) return;
    const sticky = $('.expand__sticky', ex), img = $('#expImg'), im = $('img', img), word = $('#expWord'),
      copy = $('#expCopy'), cta = $('#expCta'), svg = $('#expLines'), src = $('#fieldSvg');
    if (src && svg) {
      svg.innerHTML = src.innerHTML;
      $$('.ln', svg).forEach((p) => { p.classList.remove('ln'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
    }
    root.classList.add('xp-on');
    const paths = svg ? $$('path, circle', svg) : [];
    const fn = () => {
      const W = sticky.offsetWidth, H = sticky.offsetHeight;
      const total = Math.max(1, ex.offsetHeight - H);
      const r = ex.getBoundingClientRect();
      const p = clamp(-r.top / total, 0, 1);
      const mob = W < 900;
      const w0 = mob ? W * 0.78 : W * 0.46, h0 = mob ? H * 0.5 : H * 0.54;
      const e = p * p * (3 - 2 * p);
      const ix = (W - w0) / 2 * (1 - e), iy = (H - h0) / 2 * (1 - e), rad = 32 * (1 - e);
      img.style.clipPath = 'inset(' + iy.toFixed(1) + 'px ' + ix.toFixed(1) + 'px ' + iy.toFixed(1) + 'px ' + ix.toFixed(1) + 'px round ' + rad.toFixed(1) + 'px)';
      im.style.transform = 'scale(' + (1.3 - 0.3 * e).toFixed(4) + ')';
      word.style.transform = 'translate(calc(-50% + ' + ((0.5 - p) * 40).toFixed(1) + 'vw), -50%)';
      const q = clamp((p - 0.55) / 0.3, 0, 1);
      paths.forEach((pa) => { pa.style.strokeDashoffset = (1 - q).toFixed(3); });
      copy.classList.toggle('show', p > 0.55);
      cta.classList.toggle('show', p > 0.8);
    };
    scrollFns.push(fn); resizeHooks.push(fn); fn();
  }

  /* =========================================================
     9. PRODUCTOS · tilt 3D
     ========================================================= */
  function tilt() {
    if (!FINE || RM) return;
    $$('.pcard').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--rx', ((0.5 - py) * 18).toFixed(2) + 'deg');
        c.style.setProperty('--ry', ((px - 0.5) * 18).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        c.style.setProperty('--ix', ((px - 0.5) * -16).toFixed(1) + 'px');
        c.style.setProperty('--iy', ((py - 0.5) * -16).toFixed(1) + 'px');
      });
      c.addEventListener('pointerleave', () => {
        ['--rx', '--ry', '--ix', '--iy'].forEach((k) => c.style.setProperty(k, k.indexOf('x') > 0 && k.length === 3 && k[1] === 'i' ? '0px' : (k === '--rx' || k === '--ry' ? '0deg' : '0px')));
      });
    });
  }

  /* =========================================================
     10. PROCESO: línea que se dibuja y balón
     ========================================================= */
  function proceso() {
    const list = $('#procList'), path = $('#procPath'), ball = $('#procBall'), steps = $$('.step', list || document);
    if (!list || !path) return;
    root.classList.add('pr-on');
    let len = 0; try { len = path.getTotalLength(); } catch (e) { len = 0; }
    const fn = () => {
      const r = list.getBoundingClientRect(), H = vh();
      const tip = clamp(H * 0.5 - r.top, 0, r.height);
      const p = r.height ? tip / r.height : 0;
      path.style.strokeDashoffset = (1 - p).toFixed(4);
      if (ball && len) {
        const pt = path.getPointAtLength(p * len);
        ball.style.transform = 'translate(' + (pt.x - 20).toFixed(1) + 'px,' + (pt.y / 1000 * r.height - 13).toFixed(1) + 'px) rotate(' + (tip * 0.6).toFixed(1) + 'deg)';
      }
      steps.forEach((s) => s.classList.toggle('act', s.getBoundingClientRect().top < H * 0.62));
    };
    scrollFns.push(fn); resizeHooks.push(fn); fn();
  }

  /* =========================================================
     11. GALERÍA horizontal
     ========================================================= */
  function galeria() {
    const gal = $('#espacios'), track = $('#galTrack'), view = $('#galView'), bar = $('#galBar'), count = $('#galCount');
    if (!gal || !track) return;
    const cards = $$('.gcard', track);
    let travel = 0, on = false;
    const setup = () => {
      on = vw() >= 900 && !RM;
      root.classList.toggle('gl-on', on);
      if (on) {
        const padL = parseFloat(getComputedStyle(view).paddingLeft) || 0;
        travel = Math.max(0, track.scrollWidth + padL - vw());
        gal.style.height = (travel + vh()) + 'px';
      } else {
        gal.style.height = ''; track.style.transform = ''; travel = 0;
        $$('img', track).forEach((i) => { i.style.transform = ''; });
      }
      fn();
    };
    const fn = () => {
      if (!on) return;
      const r = gal.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, gal.offsetHeight - vh()), 0, 1);
      track.style.transform = 'translate3d(' + (-p * travel).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (count) count.textContent = '0' + Math.min(5, Math.floor(p * 5) + 1) + ' / 05';
      cards.forEach((c) => {
        const im = $('img', c); if (!im) return;
        const cr = c.getBoundingClientRect();
        const t = clamp((cr.left + cr.width / 2 - vw() / 2) / vw(), -1, 1);
        im.style.transform = 'translate3d(' + (t * -5).toFixed(2) + '%,0,0)';
      });
    };
    scrollFns.push(fn); resizeHooks.push(setup);
    window.addEventListener('load', setup);
    setup();
  }

  /* =========================================================
     12. BENTO: foco que sigue al cursor
     ========================================================= */
  function bento() {
    $$('.bc').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* =========================================================
     13. MEDIDOR
     ========================================================= */
  function medidor() {
    const L = $('#largo'), A = $('#ancho'); if (!L || !A) return;
    const Lv = $('#largoV'), Av = $('#anchoV'), res = $('#mRes'), cta = $('#mCta');
    const rect = $('#mRect'), line = $('#mLine'), circ = $('#mCirc'), hl = $('#mHl'), ht = $('#mHt'), vl = $('#mVl'), vt = $('#mVt');
    let tipo = 'jardín residencial';
    let cur = { w: 0, h: 0, n: 0 };
    let tgt = { w: 0, h: 0, n: 0 };
    let running = false;
    const compute = () => {
      const l = +L.value, a = +A.value, s = Math.min(400 / l, 220 / a);
      tgt = { w: l * s, h: a * s, n: l * a };
      Lv.textContent = l + ' m'; Av.textContent = a + ' m';
      const m2 = l * a;
      cta.textContent = 'Quiero cotizar mis ' + m2 + ' m²';
      const msg = 'Hola, quiero cotizar un proyecto de ' + tipo + '. Mide aproximadamente ' + l + ' × ' + a + ' m (' + m2 + ' m²). ¿Me pueden asesorar?';
      cta.dataset.wa = msg;
      if (WHATSAPP) { cta.href = waURL(msg); cta.target = '_blank'; cta.rel = 'noopener'; }
      ht.textContent = l + ' m'; vt.textContent = a + ' m';
      if (!running) { running = true; requestAnimationFrame(step); }
    };
    const paint = () => {
      const w = cur.w, h = cur.h, x = 240 - w / 2, y = 150 - h / 2;
      rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', w); rect.setAttribute('height', h);
      line.setAttribute('x1', 240); line.setAttribute('x2', 240); line.setAttribute('y1', y); line.setAttribute('y2', y + h);
      circ.setAttribute('r', Math.max(4, Math.min(w, h) * 0.14));
      hl.setAttribute('x1', x); hl.setAttribute('x2', x + w); hl.setAttribute('y1', y + h + 16); hl.setAttribute('y2', y + h + 16);
      ht.setAttribute('y', y + h + 34);
      vl.setAttribute('x1', x - 16); vl.setAttribute('x2', x - 16); vl.setAttribute('y1', y); vl.setAttribute('y2', y + h);
      vt.setAttribute('x', x - 26); vt.setAttribute('y', 150); vt.setAttribute('transform', 'rotate(-90 ' + (x - 26) + ' 150)');
      res.textContent = Math.round(cur.n);
    };
    const step = () => {
      cur.w = lerp(cur.w, tgt.w, 0.18); cur.h = lerp(cur.h, tgt.h, 0.18); cur.n = lerp(cur.n, tgt.n, 0.18);
      const done = Math.abs(cur.w - tgt.w) < 0.1 && Math.abs(cur.h - tgt.h) < 0.1 && Math.abs(cur.n - tgt.n) < 0.4;
      if (done) { cur = { w: tgt.w, h: tgt.h, n: tgt.n }; paint(); running = false; return; }
      paint(); requestAnimationFrame(step);
    };
    const setTipo = (t) => $$('.pill').forEach((p) => { const on = p.dataset.tipo === t; p.classList.toggle('is-on', on); p.setAttribute('aria-pressed', String(on)); if (on) tipo = t; });
    $$('.pill').forEach((p) => p.addEventListener('click', () => { setTipo(p.dataset.tipo); compute(); }));
    $$('.chip-btn').forEach((b) => b.addEventListener('click', () => {
      L.value = b.dataset.l; A.value = b.dataset.a; if (b.dataset.t) setTipo(b.dataset.t); compute();
    }));
    L.addEventListener('input', compute); A.addEventListener('input', compute);
    cur = { w: 0, h: 0, n: 0 }; compute();
  }

  /* =========================================================
     14. FAQ animado
     ========================================================= */
  function faq() {
    $$('.qa').forEach((d) => {
      const sum = $('summary', d);
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open && d.classList.contains('show')) {
          d.classList.remove('show');
          setTimeout(() => { if (!d.classList.contains('show')) d.open = false; }, 460);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('show')));
        }
      });
    });
  }

  /* =========================================================
     15. FORMULARIO → WhatsApp
     ========================================================= */
  function formulario() {
    const f = $('#form'); if (!f) return;
    const btn = $('#fBtn'), msg = $('#fMsg'), nom = $('#f-nombre'), err = $('#e-nombre');
    nom.addEventListener('input', () => { nom.parentElement.classList.remove('bad'); err.textContent = ''; });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = nom.value.trim();
      if (nombre.length < 2) {
        nom.parentElement.classList.add('bad'); err.textContent = 'Cuéntanos tu nombre para poder dirigirnos a ti.'; nom.focus(); return;
      }
      const v = (id) => $(id).value.trim();
      const partes = ['Hola, soy ' + nombre + '. Quiero platicar sobre: ' + v('#f-tipo') + '.'];
      if (v('#f-ciudad')) partes.push('Ciudad o estado: ' + v('#f-ciudad') + '.');
      if (v('#f-medidas')) partes.push('Medidas aproximadas: ' + v('#f-medidas') + '.');
      if (v('#f-msg')) partes.push('Mensaje: ' + v('#f-msg'));
      const texto = partes.join(' ');
      if (!WHATSAPP) { msg.textContent = 'Escríbenos a pastomex@hotmail.com y con gusto te respondemos.'; return; }
      abrirWhatsApp(texto);
      btn.classList.add('is-ok');
      msg.textContent = '¡Listo! Abrimos WhatsApp con tu mensaje.';
      setTimeout(() => { btn.classList.remove('is-ok'); }, 3000);
    });
  }

  /* =========================================================
     16. BOTÓN FLOTANTE
     ========================================================= */
  function fab() {
    const b = $('#fabBubble'); if (!b || !WHATSAPP || RM) return;
    const pop = () => { b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 5000); };
    setTimeout(() => { pop(); setInterval(pop, 30000); }, 6000);
  }

  /* =========================================================
     17. DECORACIÓN: briznas del pie
     ========================================================= */
  function footerGrass() {
    const g = $('#ftrGrass'); if (!g) return;
    const n = isMobile() ? 36 : 90;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.style.setProperty('--k', i); s.style.setProperty('--h', Math.round(rand(8, 34)));
      g.appendChild(s);
    }
  }

  /* =========================================================
     ARRANQUE
     ========================================================= */
  function init() {
    safe(initWA);
    safe(loader);
    safe(reveal);
    safe(chrome);
    safe(heroScroll);
    safe(cursorLight);
    safe(() => {
      const c = $('#pasto'); if (c) grassHero = createGrass(c, { density: 1 });
      const p = $('#polen'); if (p) createPolen(p, 70);
      const c2 = $('#pasto2'); if (c2) createGrass(c2, { density: 0.5, autoGrow: true });
      const p2 = $('#polen2'); if (p2) createPolen(p2, 40);
    });
    safe(manifest);
    safe(stack);
    safe(expand);
    safe(tilt);
    safe(proceso);
    safe(galeria);
    safe(bento);
    safe(medidor);
    safe(faq);
    safe(formulario);
    safe(fab);
    safe(footerGrass);
    runScroll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
