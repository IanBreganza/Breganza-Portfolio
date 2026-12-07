// ── Loading screen ───────────────────────────────────────────────
// The IMQB logo with a slim gradient progress line, and a small boot log of
// system checks (the agents as a crew, plus Pod 042) printing one by one, a few
// of them hinting at the side project the agents are caught on (js/intros.js). At 100% the screen closes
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
  // sequence. Agents are reported as one crew; only the lead pod gets its own line.
  // A few joke checks are drawn at random so each visit reads a little different.
  // Values are rolled once per day: the dice are seeded with today's date, so
  // every visit on the same day reads the same report, and it changes at midnight.
  // Each value's color follows its tone.
  const GREY = '#94a3b8';
  const TONE = { ok: '#4ade80', info: '#60a5fa', warn: '#fbbf24', bad: '#f87171' };
  const today = new Date();
  let seed = [...`${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`]
    .reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261); // FNV-1a hash of the date
  const dice = () => { // mulberry32: a tiny seeded generator, same rolls for the same seed
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rand = (lo, hi) => lo + Math.floor(dice() * (hi - lo + 1));
  const pick = list => list[Math.floor(dice() * list.length)];
  // Fisher–Yates shuffle (a sort with a random comparator varies between browsers).
  const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = rand(0, i); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const percent = (lo, hi) => { const v = rand(lo, hi); return [`${v}%`, v >= 90 ? 'ok' : v >= 60 ? 'warn' : 'bad']; };
  const count = (n, zero, some, tone) => (n ? [some(n), tone] : [zero, 'ok']);

  const pod  = roster.find(a => a.role === 'lead');
  const crew = roster.length - (pod ? 1 : 0);
  const QUIRK_POOL = [
    () => ['caffeine reserves', percent(8, 100)],
    () => ['sleep schedule', pick([['nominal', 'ok'], ['ignored', 'warn'], [`${rand(2, 4)}h logged`, 'bad']])],
    () => ['stray semicolons', count(rand(0, 12), 'none found', n => `${n} removed`, 'info')],
    () => ['imposter syndrome', pick([['suppressed', 'ok'], ['contained', 'warn'], ['detected', 'bad']])],
    () => ['cursor calibration', count(rand(0, 3), 'OK', n => `±${n}px drift`, 'warn')],
    () => ['motivation core', percent(35, 100)],
    () => ['emotional inhibitors', pick([['engaged', 'ok'], ['engaged', 'ok'], ['unstable', 'warn']])],
    () => ['unread notifications', (n => count(n, 'none', () => (n > 99 ? '99+' : String(n)), n > 99 ? 'bad' : 'warn'))(rand(0, 140))],
    () => ['console.log residue', count(rand(0, 9), 'purged', n => `${n} left behind`, 'warn')],
    () => ['merge conflicts', count(rand(0, 3), 'none', n => `${n} resolved`, 'info')],
  ];
  const PICKED = shuffle(QUIRK_POOL).slice(0, 3).map(roll => roll());
  const latency = rand(4, 48);
  // Foreshadowing: if the agents are about to be caught on a side project
  // (picked in js/intros.js), the boot log gives it away to anyone reading
  // closely. Its own check takes the middle quirk's place, Pod 042 reports
  // what it's up to, and the crew count admits some of them are off-task.
  const side = window.SIDE_PROJECT;
  if (side) PICKED[1] = side.check;
  const offTask = side ? 3 : 0;
  const BOOT = [
    ['system boot', pick([['OK', 'ok'], ['OK', 'ok'], ['RECOVERED', 'warn']])],
    ['memory integrity', percent(70, 100)],
    PICKED[0],
    ['visual output', pick([['OK', 'ok'], ['calibrated', 'info'], ['minor flicker', 'warn']])],
    ['agents', offTask
      ? [`${crew} online · ${offTask} off-task`, 'warn']
      : [`${crew} online · ${latency}ms`, latency > 35 ? 'warn' : 'ok'], TONE.info],
    PICKED[1],
    pod && [pod.name, side ? side.pod : pick([['standing by', 'info'], ['awaiting orders', 'info'], ['proposal: rest', 'warn']]), pod.color],
    PICKED[2],
    ['portfolio data', pick([['verified', 'ok'], ['checksum OK', 'ok'], [`${rand(1, 3)} typo(s) found`, 'warn']])],
  ].filter(Boolean);
  const anyBad = BOOT.some(([, [, tone]]) => tone === 'bad');
  const bootLine = ([label, [status, tone], dot = GREY]) =>
    logLine(`<i></i><b>${label}</b><span style="color:${TONE[tone]}">${status}</span>`, dot);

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
    // If anything came back red, the crew shrugs and builds anyway.
    if (anyBad) logLine('<i></i>non-critical faults logged. proceeding anyway', TONE.warn);
    else        logLine('<i></i>all systems green. commencing build', TONE.ok);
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
