// ── Loading screen ───────────────────────────────────────────────
// The IMQB logo with a slim gradient progress line, and a small boot log of
// system checks (the agents as a crew, plus Jarvis) printing one by one. At 100% the screen closes
// into a circle at the center to reveal the site. window.pageReady resolves at
// that moment, so the agents (js/agents.js) only start building once the site
// is visible.
(() => {
  let resolveReady;
  window.pageReady = new Promise(r => { resolveReady = r; });

  const loader = document.getElementById('loader');
  if (!loader) return resolveReady();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    loader.remove();
    return resolveReady();
  }

  const root   = document.documentElement;
  const num    = document.getElementById('loader-num');
  const log    = document.getElementById('loader-log');
  const roster = window.AGENT_ROSTER || [];
  root.classList.add('is-loading');

  // Lock scrolling while the loader is up. The CSS overflow lock alone can be
  // bypassed (browser scroll restoration on reload, a #link in the address bar,
  // some wheels, touch and keys), so block those inputs and pin the page to the top.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  const block    = e => e.preventDefault();
  const blockKey = e => { if (SCROLL_KEYS.has(e.key)) e.preventDefault(); };
  const pinTop   = () => { if (scrollY || scrollX) scrollTo(0, 0); };
  addEventListener('wheel', block, { passive: false });
  addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', blockKey);
  addEventListener('scroll', pinTop);
  const unlockScroll = () => {
    root.classList.remove('is-loading');
    removeEventListener('wheel', block);
    removeEventListener('touchmove', block);
    removeEventListener('keydown', blockKey);
    removeEventListener('scroll', pinTop);
  };

  const FILL_TIME = 1400; // 0 → 100%, not counting pauses
  const EASE      = 1.5;  // gentle slow-down toward the end
  const t0 = performance.now();
  let loaded = false;
  let online = 0;

  // A random "stutter": usually one short pause somewhere between 20% and 90%,
  // and about 1 time in 5 a second one, kept well apart from the first.
  const stalls = [];
  const pauseCount = Math.random() < 0.2 ? 2 : 1;
  while (stalls.length < pauseCount) {
    const at = 20 + Math.random() * 70;
    if (stalls.every(st => Math.abs(st.at - at) >= 20)) {
      stalls.push({ at, ms: 250 + Math.random() * 300 });
    }
  }
  stalls.sort((x, y) => x.at - y.at);
  // When (in un-paused time) the bar reaches each pause point.
  stalls.forEach(st => { st.time = FILL_TIME * (1 - Math.pow(1 - st.at / 100, 1 / EASE)); });
  addEventListener('load', () => { loaded = true; });
  setTimeout(() => { loaded = true; }, 4000); // never hang on a slow asset

  // Change the number by editing its existing text node. Replacing it would make
  // the Tailwind CDN rebuild all its CSS on every frame and freeze the counter.
  const setText = (el, text) => { el.firstChild.data = text; };

  function logLine(html, color) {
    const li = document.createElement('li');
    li.style.setProperty('--c', color);
    li.innerHTML = html;
    log.appendChild(li);
  }

  // The boot log: a terse system check in the spirit of an android boot
  // sequence. Agents are reported as one crew; only Jarvis gets his own line.
  // A few joke checks are drawn at random so each visit reads a little different.
  const GREY = '#94a3b8', WARN = '#fbbf24';
  const jarvis = roster.find(a => a.name === 'Jarvis');
  const crew   = roster.length - (jarvis ? 1 : 0);
  const QUIRKS = [
    ['caffeine reserves', 'nominal'],
    ['sleep schedule', 'ignored', WARN],
    ['stray semicolons', '3 removed'],
    ['imposter syndrome', 'suppressed'],
    ['cursor calibration', 'OK'],
    ['motivation core', 'charged'],
    ['emotional inhibitors', 'engaged'],
    ['unread notifications', '99+', WARN],
    ['console.log residue', 'purged'],
    ['merge conflicts', 'none detected'],
  ].sort(() => Math.random() - 0.5);
  const BOOT = [
    ['system boot', 'OK'],
    ['memory integrity', 'GREEN'],
    QUIRKS[0],
    ['visual output', 'OK'],
    ['agents', `${crew} online`, null, '#60a5fa'],
    QUIRKS[1],
    jarvis && ['Jarvis', 'standing by', null, jarvis.color],
    QUIRKS[2],
    ['portfolio data', 'verified'],
  ].filter(Boolean);
  const bootLine = ([label, status, statusColor, dot = GREY]) =>
    logLine(`<i></i><b>${label}</b><span${statusColor ? ` style="color:${statusColor}"` : ''}>${status}</span>`, dot);

  // Progress is worked out from the clock, not from frame counts, so it keeps
  // its pace even if the browser is busy and drops frames.
  function tick(now) {
    // A frame's timestamp can be slightly earlier than t0, so never go below 0.
    const elapsed = Math.max(0, now - t0);

    // Take out the time spent sitting at each pause the bar has reached.
    let active = elapsed;
    for (const st of stalls) {
      if (active <= st.time) break;
      active = Math.max(st.time, active - st.ms);
    }
    const t = Math.min(1, active / FILL_TIME);
    let p = 100 * (1 - Math.pow(1 - t, EASE));
    // If the page itself hasn't finished loading yet, hold just short of 100%.
    if (!loaded) p = Math.min(p, 99);

    p = Math.min(100, Math.max(0, p));
    const pct = Math.floor(p);
    loader.style.setProperty('--p', p);
    setText(num, String(pct));

    // Print the boot checks evenly between 0% and 90%.
    const due = Math.min(BOOT.length, Math.floor(pct / (90 / BOOT.length)));
    while (online < due) bootLine(BOOT[online++]);

    if (p >= 100) finish();
    else requestAnimationFrame(tick);
  }

  function finish() {
    logLine('<i></i>all systems green. commencing build', '#4ade80');
    loader.classList.add('is-done');           // progress line flares
    setTimeout(() => {
      loader.classList.add('is-leaving');      // screen closes into the center
      unlockScroll();
      resolveReady();
      setTimeout(() => loader.remove(), 750);
    }, 450);
  }

  requestAnimationFrame(tick);
})();
