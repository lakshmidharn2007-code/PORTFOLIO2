/* ==========================================================================
   PAGE TRANSITION — plays on every page.
   Enter: glass loader (neural net, page name, progress 000→100, ML status
          lines), then five panels sweep up to reveal the page (~1s).
   Leave: clicking an internal link sweeps the panels back in, then navigates,
          so the next page's loader continues the motion seamlessly.
   The loader markup is static in each HTML file (no flash of content); a CSS
   failsafe hides it after 4s if this script ever fails to run.
   Skipped when: the home-page intro is already playing, or the visitor has
   reduced motion turned on.
   ========================================================================== */
(() => {
  const pt = document.getElementById('pt');
  if (!pt) return;
  pt.style.animation = 'none';            // JS is running: cancel the CSS failsafe

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const introPlaying = !!document.getElementById('intro');  // intro.js removes it when not playing

  // Split the page title into letters so they can rise in sequence
  const title = pt.querySelector('.pt-title');
  if (title && title.dataset.split !== '1') {
    const text = title.textContent.trim();
    title.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.setProperty('--i', i);
      title.appendChild(s);
    });
    const dot = document.createElement('em');
    dot.textContent = '.';
    dot.style.setProperty('--i', text.length);
    title.appendChild(dot);
    title.dataset.split = '1';
  }

  const hide = () => { pt.classList.add('pt-hidden'); root.classList.remove('pt-lock'); };

  /* ------------------------------- enter -------------------------------- */
  if (reduce || introPlaying) {
    pt.classList.add('pt-done');
    hide();
  } else {
    root.classList.add('pt-lock');
    const bar = pt.querySelector('.pt-bar i');
    const count = pt.querySelector('.pt-count');
    const status = pt.querySelector('.pt-status');
    const steps = ['tokenizing', 'embedding', 'retrieving', 'grounding', 'rendering'];
    const DUR = 950, t0 = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - t0) / DUR);
      const e = 1 - Math.pow(1 - p, 3);
      if (bar) bar.style.width = (e * 100).toFixed(1) + '%';
      if (count) count.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (status) status.textContent = '› ' + steps[Math.min(steps.length - 1, Math.floor(e * steps.length))] + '…';
      if (p < 1) { requestAnimationFrame(tick); return; }
      setTimeout(() => {
        pt.classList.add('pt-done');        // stage fades, panels sweep up
        root.classList.remove('pt-lock');
        setTimeout(hide, 900);
      }, 140);
    })(t0);
  }

  /* ------------------------------- leave -------------------------------- */
  document.addEventListener('click', (e) => {
    if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;                 // external link
    if (!/(\.html?|\/)$/.test(url.pathname)) return;            // not a page (pdf, image…)
    if (url.pathname === location.pathname) return;             // same page / #anchor
    e.preventDefault();
    pt.classList.remove('pt-hidden', 'pt-done');
    pt.classList.add('pt-leave');
    root.classList.add('pt-lock');
    setTimeout(() => { location.href = url.href; }, 560);
  });

  // Back/forward cache restores the page with the cover still up — clear it
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) { pt.classList.remove('pt-leave'); pt.classList.add('pt-done'); hide(); }
  });
})();
