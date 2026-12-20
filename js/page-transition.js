/* ==========================================================================
   PAGE TRANSITION — branded, ~1s.
   Enter (≈0.95s): page number + name rise in, neural net pulses, progress line
                  fills (0–0.44s); then five panels sweep up to reveal the page
                  (0.44–0.95s) while the first section rises in.
   Leave (0.38s): clicking an internal link sweeps the panels in, then
                  navigates; the next page's loader continues the motion.
   Pages are prefetched on hover/touch so the loader never waits on network.
   Skipped when the home intro is playing or reduced motion is on.
   A CSS failsafe clears the loader after 3s if this script never runs.
   ========================================================================== */
(() => {
  const pt = document.getElementById('pt');
  if (!pt) return;
  pt.style.animation = 'none';                    // JS is alive: cancel failsafe

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const introPlaying = !!document.getElementById('intro');
  const REVEAL_AT = 440, HIDE_AT = 960, LEAVE_MS = 380;

  // split the page name into letters for the rise-in
  const title = pt.querySelector('.pt-title');
  if (title && title.dataset.split !== '1') {
    const text = title.textContent.trim();
    title.textContent = '';
    [...text, '.'].forEach((ch, i) => {
      const s = document.createElement(i === text.length ? 'em' : 'span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.setProperty('--i', i);
      title.appendChild(s);
    });
    title.dataset.split = '1';
  }

  const hide = () => { pt.classList.add('pt-hidden'); root.classList.remove('pt-lock'); };

  /* ---------------- enter ---------------- */
  if (reduce || introPlaying) {
    pt.classList.add('pt-done');
    hide();
  } else {
    root.classList.add('pt-lock');
    requestAnimationFrame(() => pt.classList.add('pt-run'));      // starts the progress line
    setTimeout(() => {
      pt.classList.add('pt-done');                                  // stage fades, panels sweep up
      root.classList.remove('pt-lock');
      root.classList.add('pt-enter');                               // first section rises in
    }, REVEAL_AT);
    setTimeout(() => { hide(); root.classList.remove('pt-enter'); }, HIDE_AT);
  }

  /* ---------------- internal page links ---------------- */
  const pageUrl = (a) => {
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null;
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (e) { return null; }
    if (url.origin !== location.origin) return null;
    if (!/(\.html?|\/)$/.test(url.pathname)) return null;
    if (url.pathname === location.pathname) return null;
    return url;
  };

  /* ---------------- prefetch on intent ---------------- */
  const fetched = new Set();
  const prefetch = (e) => {
    const url = pageUrl(e.target.closest && e.target.closest('a[href]'));
    if (!url || fetched.has(url.href)) return;
    fetched.add(url.href);
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = url.href;
    document.head.appendChild(l);
  };
  document.addEventListener('mouseover', prefetch, { passive: true });
  document.addEventListener('touchstart', prefetch, { passive: true });

  /* ---------------- leave ---------------- */
  document.addEventListener('click', (e) => {
    if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = pageUrl(e.target.closest('a[href]'));
    if (!url) return;
    e.preventDefault();
    pt.classList.remove('pt-hidden', 'pt-done', 'pt-run');
    pt.classList.add('pt-leave');
    root.classList.add('pt-lock');
    setTimeout(() => { location.href = url.href; }, LEAVE_MS);
  });

  // back/forward cache restores the page with the cover up — clear it
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    pt.classList.remove('pt-leave');
    pt.classList.add('pt-done');
    hide();
  });
})();
