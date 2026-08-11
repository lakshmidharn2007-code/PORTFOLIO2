/* ==========================================================================
   LAKSHMIDHAR N — INTRO SEQUENCE
   Runs on the landing page only. Plays a title card, then wipes away to
   reveal the page underneath.

   TO USE A REAL VIDEO INSTEAD:
   drop the file in assets/ and set INTRO_VIDEO below to its path, e.g.
       const INTRO_VIDEO = 'assets/intro.mp4';
   The overlay then plays the video full-bleed and reveals the page on
   'ended'. If the file is missing or the browser refuses to play it, the
   coded title card runs instead, so the page is never left behind a black
   screen. Everything else keeps working unchanged.
   ========================================================================== */
(() => {
  const INTRO_VIDEO = '';          // '' = use the coded title card
  const HOLD_MS = 3000;            // how long the card holds before wiping

  const intro = document.getElementById('intro');
  if (!intro) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------- when does it play? ------------------------
     Play on a genuine arrival at the site, and on a reload of this page.
     Do NOT play when the visitor simply clicked "home" from another page of
     the portfolio — that is internal navigation, and replaying a 3s title
     card every time someone returns to the landing page is punishing.

     Reload is read from the Navigation Timing API; internal navigation is
     detected by the referrer being same-origin. Anything else — no referrer
     at all, or a referrer from Google/LinkedIn/wherever — counts as an
     arrival and plays. */
  function shouldPlay() {
    let navType = '';
    try {
      const entry = performance.getEntriesByType('navigation')[0];
      if (entry) navType = entry.type;
      else if (performance.navigation) navType = performance.navigation.type === 1 ? 'reload' : 'navigate';
    } catch (e) { /* unsupported — fall through to the referrer check */ }

    if (navType === 'reload') return true;          // refresh: replay it

    if (document.referrer) {
      try {
        if (new URL(document.referrer).origin === location.origin) return false; // came from another page here
      } catch (e) { /* malformed referrer — treat as external */ }
    }
    return true;                                     // fresh arrival
  }

  // The preloader would double up with the intro, so retire it here and mark
  // it seen so main.js skips its own countdown.
  const pre = document.getElementById('preloader');
  if (pre) { pre.style.display = 'none'; }
  try { sessionStorage.setItem('ln_loaded', '1'); } catch (e) {}

  function finish() {
    if (intro.dataset.done === '1') return;
    intro.dataset.done = '1';
    intro.classList.add('out');
    document.body.classList.remove('intro-lock');
    // remove entirely once the wipe has played — no lingering layers
    setTimeout(() => { intro.classList.add('gone'); intro.remove(); }, 1200);
  }

  if (reduce || !shouldPlay()) {
    document.body.classList.remove('intro-lock');
    intro.remove();
    return;
  }

  document.body.classList.add('intro-lock');

  /* ------------------------------ video path ----------------------------- */
  if (INTRO_VIDEO) {
    const v = document.getElementById('introVideo');
    v.src = INTRO_VIDEO;
    intro.classList.add('has-video');
    v.addEventListener('ended', finish);
    v.addEventListener('error', () => { intro.classList.remove('has-video'); runCard(); });
    const p = v.play();
    if (p && p.catch) p.catch(() => { intro.classList.remove('has-video'); runCard(); });
    return;
  }

  runCard();

  /* --------------------------- coded title card -------------------------- */
  function runCard() {
    // split the wordmark into per-letter spans so they can rise in sequence
    const title = document.getElementById('introTitle');
    if (title && title.dataset.built !== '1') {
      const text = title.textContent.trim();
      title.textContent = '';
      [...text].forEach((ch, i) => {
        const s = document.createElement(ch === '.' ? 'em' : 'i');
        s.textContent = ch === ' ' ? ' ' : ch;
        s.style.setProperty('--i', i);
        title.appendChild(s);
      });
      title.dataset.built = '1';
    }

    // counter + loading bar run together over the hold
    const countEl = document.getElementById('introCount');
    const barEl = document.getElementById('introBar');
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - t0) / (HOLD_MS - 400));
      const eased = 1 - Math.pow(1 - p, 2);
      if (countEl) countEl.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      if (barEl) barEl.style.width = (eased * 100) + '%';
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());

    setTimeout(finish, HOLD_MS);
  }

  /* ------------------------------- skip ---------------------------------- */
  document.getElementById('introSkip')?.addEventListener('click', finish);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
  }, { once: true });
})();
