/* ==========================================================================
   LAKSHMIDHAR N — V2 BEHAVIOR LAYER
   Loads after main.js. Fully additive: if this file fails to parse, the site
   still works.

   DELIBERATELY ABSENT — do not re-add without measuring:
   the pointer spotlight, grid parallax, page-wipe panels, second cursor ring,
   and 3D tilt. Each was a fixed layer repainting every frame; together with
   41 backdrop-filter surfaces they overflowed the compositor and produced a
   dropped-repaint band across the hero. Everything below is either a
   one-shot class toggle or a CSS animation the compositor owns.
   ========================================================================== */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ============================== split text ============================== */
  /* Wraps each word in a clipping box so it can rise from behind the line. */
  function splitWords(el) {
    if (el.dataset.split === '1') return;
    const text = el.textContent.trim();
    if (!text) return;
    el.textContent = '';
    text.split(/\s+/).forEach((word, i) => {
      const w = document.createElement('span');
      w.className = 'w';
      const inner = document.createElement('i');
      inner.textContent = word;
      inner.style.setProperty('--i', i);
      w.appendChild(inner);
      el.appendChild(w);
      el.appendChild(document.createTextNode(' '));
    });
    el.dataset.split = '1';
    el.classList.add('split');
  }
  if (!reduce) {
    document.querySelectorAll('.section-title, .contact-headline, .philo-block p').forEach(el => {
      if (el.querySelector('img, svg, .arrow, em')) return;
      splitWords(el);
    });
  }

  /* ========================= reveal + stagger ============================ */
  /* Stagger children are primed up front — priming on intersection would
     flash the content visible for a frame before hiding it. */
  if (!reduce) {
    document.querySelectorAll('[data-stagger]').forEach(box => {
      const step = parseInt(box.getAttribute('data-stagger'), 10) || 90;
      [...box.children].forEach((c, i) => {
        c.classList.add('rise');
        c.style.setProperty('--d', (i * step) + 'ms');
      });
    });
  }

  const animated = document.querySelectorAll('.split, .rise, [data-stagger]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.hasAttribute('data-stagger')) {
          [...en.target.children].forEach(c => c.classList.add('in'));
        }
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
    animated.forEach(el => io.observe(el));
  } else {
    animated.forEach(el => {
      el.classList.add('in');
      [...el.children].forEach(c => c.classList.add('in'));
    });
  }

  /* ========================== numbered counters ========================== */
  const counters = document.querySelectorAll('.count-num[data-to]');
  function runCount(el) {
    const to = parseFloat(el.getAttribute('data-to'));
    const dec = (el.getAttribute('data-dec') | 0);
    const suffix = el.getAttribute('data-suffix') || '';
    if (reduce || isNaN(to)) { el.textContent = to.toFixed(dec) + suffix; return; }
    const t0 = performance.now(), dur = 1100;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (eased * to).toFixed(dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  if (counters.length) {
    if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
        });
      }, { threshold: 0.4 });
      counters.forEach(el => cio.observe(el));
    } else {
      counters.forEach(runCount);
    }
  }

  /* ========================== magnetic buttons =========================== */
  /* Hover-scoped only. No persistent will-change, so no idle layer cost. */
  if (fine && !reduce) {
    document.querySelectorAll('.btn, .proof-link').forEach(el => {
      el.classList.add('magnetic');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.classList.add('pulling');
        el.style.setProperty('--tx', ((e.clientX - (r.left + r.width / 2)) * 0.26).toFixed(1) + 'px');
        el.style.setProperty('--ty', ((e.clientY - (r.top + r.height / 2)) * 0.26).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('pulling');
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
      });
    });
  }

  /* ============================ nav scrolled ============================= */
  let ticking = false;
  document.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      document.body.classList.toggle('scrolled', window.scrollY > 70);
      ticking = false;
    });
  }, { passive: true });

  /* ============================ section rail ============================= */
  const sections = [...document.querySelectorAll('section[id]')];
  if (sections.length > 1) {
    // Deliberately a <div>, not a <nav>: style.css targets `nav` with a bare
    // element selector (fixed, left:0, height:88px, opaque background), which
    // turned this rail into a full-width bar across the page. role="navigation"
    // keeps the semantics without inheriting those styles.
    const rail = document.createElement('div');
    rail.id = 'rail';
    rail.setAttribute('role', 'navigation');
    rail.setAttribute('aria-label', 'Section navigation');
    rail.innerHTML = sections.map((s, i) => {
      const label = s.getAttribute('data-rail') || s.id;
      const n = String(i + 1).padStart(2, '0');
      return `<a href="#${s.id}"><span class="rl">${n} ${label}</span><span class="rd"></span></a>`;
    }).join('');
    document.body.appendChild(rail);

    const links = [...rail.querySelectorAll('a')];
    if ('IntersectionObserver' in window) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + en.target.id));
        });
      }, { threshold: 0.05, rootMargin: '-45% 0px -45% 0px' });
      sections.forEach(s => spy.observe(s));
    }
  }
})();
