/* ==========================================================================
   BACKGROUND SCENES — one canvas, a different AI/ML-themed animation per page.
   Page is read from <body data-page="...">.
     home    → neural network (nodes, links, travelling signal pulses, mouse-reactive)
     about   → violet neural constellation (slower, calmer)
     work    → data rain (falling streams of ML glyphs)
     journey → rising particles (growth over time)
     certs   → lattice pulse (ripples lighting up a dot grid)
     contact → signal waves (transmission lines + drifting particles)
   Respects: the pause button (html[data-anim-paused]), prefers-reduced-motion
   (one still frame), hidden tabs (stops drawing), small screens (fewer particles).
   ========================================================================== */
(() => {
  const page = document.body.dataset.page || 'home';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.id = 'bg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0;
  const mouse = { x: -9999, y: -9999 };
  const CY = '125,211,252', VI = '167,139,250', PU = '192,132,252', TE = '45,212,191',
        EM = '52,211,153', PK = '244,114,182', SK = '56,189,248', SL = '148,163,184';
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const small = () => W < 720;
  const paused = () => document.documentElement.hasAttribute('data-anim-paused');
  const dot = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  /* ---------------- 1. Neural network (home, about) ---------------- */
  function neural(o) {
    let nodes = [], pulses = [], lastPulse = 0;
    return {
      init() {
        const n = Math.min(Math.round((W * H) / (small() ? 24000 : o.area)), o.max);
        nodes = Array.from({ length: n }, () => ({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-1, 1) * o.speed, vy: rand(-1, 1) * o.speed,
          r: rand(1, 2.3), c: pick(o.colors),
        }));
        pulses = [];
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        const k = dt / 16, L = o.link, L2 = L * L, M = 180, M2 = M * M;
        for (const p of nodes) {
          p.x += p.vx * k; p.y += p.vy * k;
          if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
          if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
          const dx = mouse.x - p.x, dy = mouse.y - p.y;
          if (dx * dx + dy * dy < M2) { p.x += dx * 0.002; p.y += dy * 0.002; }
        }
        const links = [];
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 < L2) {
              ctx.strokeStyle = `rgba(${a.c},${(1 - Math.sqrt(d2) / L) * o.lineAlpha})`;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
              links.push([i, j]);
            }
          }
          const mx = a.x - mouse.x, my = a.y - mouse.y, m2 = mx * mx + my * my;
          if (m2 < M2) {
            ctx.strokeStyle = `rgba(${CY},${(1 - Math.sqrt(m2) / M) * 0.4})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
        for (const p of nodes) dot(p.x, p.y, p.r, `rgba(${p.c},.85)`);

        // signal pulses — a "forward pass" hopping along the links
        if (links.length && t - lastPulse > o.pulseEvery) {
          lastPulse = t;
          const [i, j] = pick(links);
          pulses.push({ i, j, s: t });
        }
        pulses = pulses.filter((pu) => {
          const q = (t - pu.s) / 950;
          if (q > 1) return false;
          const a = nodes[pu.i], b = nodes[pu.j];
          const x = a.x + (b.x - a.x) * q, y = a.y + (b.y - a.y) * q;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
          g.addColorStop(0, 'rgba(255,255,255,.95)');
          g.addColorStop(0.35, `rgba(${o.pulseColor},.65)`);
          g.addColorStop(1, `rgba(${o.pulseColor},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
          return true;
        });
      },
    };
  }

  /* ---------------- 2. Data rain (work) ---------------- */
  function dataRain() {
    const glyphs = '01λΣ∂∇θ{}[]<>=+·01'.split('');
    let cols = [], fs = 14, gap = 22;
    const drop = (i, initial) => {
      const len = 8 + ((Math.random() * 14) | 0);
      return {
        i, x: i * gap + gap / 2,
        y: initial ? rand(-H * 0.5, H) : -rand(0, 240),
        v: rand(1.1, 3), len,
        on: initial ? Math.random() < 0.45 : true,
        col: Math.random() < 0.75 ? CY : VI,
        ch: Array.from({ length: len }, () => pick(glyphs)),
      };
    };
    return {
      init() {
        fs = small() ? 12 : 14; gap = fs * 1.6;
        cols = Array.from({ length: Math.ceil(W / gap) }, (_, i) => drop(i, true));
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        ctx.font = `${fs}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        const step = fs * 1.15;
        for (const c of cols) {
          if (!c.on) { if (Math.random() < 0.004) Object.assign(c, drop(c.i, false)); continue; }
          c.y += c.v * (dt / 16);
          for (let n = 0; n < c.len; n++) {
            const y = c.y - n * step;
            if (y < -fs || y > H + fs) continue;
            if (Math.random() < 0.015) c.ch[n] = pick(glyphs);
            if (n === 0) ctx.fillStyle = 'rgba(224,242,254,.85)';
            else ctx.fillStyle = `rgba(${c.col},${(1 - n / c.len) * 0.34})`;
            ctx.fillText(c.ch[n], c.x, y);
          }
          if (c.y - c.len * step > H) c.on = false;
        }
      },
    };
  }

  /* ---------------- 3. Rising particles (journey) ---------------- */
  function rising() {
    let ps = [];
    const spawn = (initial) => ({
      x: rand(0, W), y: initial ? rand(0, H) : H + 10,
      v: rand(0.25, 0.85), r: rand(0.8, 2.4),
      sway: rand(0, TAU), sp: rand(0.004, 0.012), c: pick([TE, VI, SK]),
    });
    return {
      init() {
        const n = Math.min(Math.round((W * H) / (small() ? 14000 : 9000)), 170);
        ps = Array.from({ length: n }, () => spawn(true));
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        const k = dt / 16;
        for (const p of ps) {
          p.y -= p.v * k; p.sway += p.sp * k; p.x += Math.sin(p.sway) * 0.3;
          const a = Math.max(0, Math.min(1, (p.y / H) * 1.3)) * 0.75;
          ctx.strokeStyle = `rgba(${p.c},${a * 0.25})`;
          ctx.lineWidth = p.r * 0.8;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + p.r * 10); ctx.stroke();
          dot(p.x, p.y, p.r, `rgba(${p.c},${a})`);
          if (p.y < -10) Object.assign(p, spawn(false));
        }
      },
    };
  }

  /* ---------------- 4. Lattice pulse (certs) ---------------- */
  function lattice() {
    let dots = [], ripples = [], last = -9999, S = 36;
    return {
      init() {
        S = small() ? 30 : 36; dots = []; ripples = [];
        for (let y = S / 2; y < H; y += S) for (let x = S / 2; x < W; x += S) dots.push({ x, y });
      },
      frame(t) {
        ctx.clearRect(0, 0, W, H);
        if (t - last > 900) { last = t; ripples.push({ x: rand(0, W), y: rand(0, H), s: t, c: Math.random() < 0.5 ? EM : CY }); }
        ripples = ripples.filter((r) => t - r.s < 5200);
        for (const d of dots) {
          let b = 0, col = SL;
          for (const r of ripples) {
            const age = t - r.s, rad = age * 0.14;
            const dist = Math.hypot(d.x - r.x, d.y - r.y);
            const v = Math.exp(-((dist - rad) ** 2) / 2600) * (1 - age / 5200);
            if (v > b) { b = v; col = r.c; }
          }
          dot(d.x, d.y, 1.2 + b * 2.2, `rgba(${b > 0.05 ? col : SL},${0.2 + b * 0.8})`);
        }
      },
    };
  }

  /* ---------------- 5. Signal waves (contact) ---------------- */
  function waves() {
    const lines = [
      { a: 38, f: 0.006, s: 0.0009,  y: 0.55, c: CY, w: 1.4 },
      { a: 52, f: 0.004, s: -0.0006, y: 0.60, c: VI, w: 1.2 },
      { a: 28, f: 0.009, s: 0.0012,  y: 0.66, c: PK, w: 1.0 },
      { a: 64, f: 0.003, s: 0.0004,  y: 0.50, c: SK, w: 0.8 },
    ];
    let ps = [];
    return {
      init() {
        ps = Array.from({ length: small() ? 25 : 55 }, () => ({
          x: rand(0, W), y: rand(0, H), v: rand(0.15, 0.5), r: rand(0.6, 1.7), c: pick([PK, CY, VI]),
        }));
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        for (const L of lines) {
          ctx.strokeStyle = `rgba(${L.c},.35)`; ctx.lineWidth = L.w; ctx.beginPath();
          for (let x = 0; x <= W; x += 8) {
            const y = H * L.y + Math.sin(x * L.f + t * L.s) * L.a + Math.sin(x * L.f * 2.3 + t * L.s * 1.7) * L.a * 0.3;
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
        for (const p of ps) {
          p.x += p.v * (dt / 16);
          if (p.x > W + 5) p.x = -5;
          dot(p.x, p.y, p.r, `rgba(${p.c},.55)`);
        }
      },
    };
  }

  const scenes = {
    home:    () => neural({ colors: [CY, VI], area: 16000, max: 90, link: 140, speed: 0.25, lineAlpha: 0.22, pulseEvery: 220, pulseColor: CY }),
    about:   () => neural({ colors: [VI, PU, CY], area: 20000, max: 70, link: 150, speed: 0.16, lineAlpha: 0.2, pulseEvery: 420, pulseColor: VI }),
    work:    dataRain,
    journey: rising,
    certs:   lattice,
    contact: waves,
  };
  const scene = (scenes[page] || scenes.home)();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.init();
  }

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(now - last, 50); last = now;
    if (paused() || document.hidden) return;   // freeze on the current frame
    scene.frame(now, dt);
  }

  resize();
  if (reduce) scene.frame(performance.now(), 16);  // one still frame, no motion
  else requestAnimationFrame(loop);

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (reduce) scene.frame(performance.now(), 16); }, 150); });
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });
})();
