// ── AI agents "building" the page ───────────────────────────────
// Each element is built once, the first time it scrolls into view:
// an agent cursor flies to it, drags a selection box over it, and the
// element appears. After that it stays built.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // The team is listed in js/roster.js (shared with the loading screen).
  const AGENTS = window.AGENT_ROSTER.map(a => ({ ...a }));

  // What counts as one "piece" an agent builds.
  const TARGETS = [
    '#navbar > div:first-child > a', '#navbar .md\\:flex > a', '#mobile-menu-btn',
    'footer p',
    '#hero .avatar-placeholder', '#hero h1', '#hero p',
    '#hero .btn-primary', '#hero .btn-secondary', '#hero a.mt-16',
    'section:not(#hero) h2', 'section:not(#hero) .reveal > p',
    '#about .avatar-placeholder', '#about .md\\:col-span-3 > p', '#story-toggle',
    'section:not(#hero) .card',
    '.section-divider', '.timeline-line', '.timeline-dot', '.edge-line',
  ].join(',');

  // Which kind of job an element is. It matches the specialist's role in roster.js.
  function roleOf(el) {
    return el.matches('.section-divider, .timeline-line, .timeline-dot, .edge-line') ? 'line'
      : /^(H1|H2)$/.test(el.tagName) || el.matches('#navbar > div:first-child > a') ? 'lead'
      : el.closest('#navbar')                ? 'navbar'
      : el.closest('footer')                 ? 'footer'
      : el.matches('.avatar-placeholder')    ? 'photo'
      : el.classList.contains('card')        ? 'card'
      : el.tagName === 'P'                   ? 'writer'
      : 'button';
  }

  // Shared job board. Agents only ever do their own kind of job, always at
  // their normal pace, and there is only ever one agent of each kind working on
  // the screen you are looking at. If that agent is still busy on a screen you
  // scrolled away from, a helper of the same kind joins right away for the new
  // screen (e.g. writer.agent-2). Helpers leave once that kind of work is caught
  // up. Jobs on screen go first, and nothing is ever skipped.
  const MAX_HELPERS = 2; // per kind of job
  const jobs = [];
  // urgent jobs jump to the front of the line.
  const submit = (job, urgent = false) => { urgent ? jobs.unshift(job) : jobs.push(job); dispatch(); };

  let recheck = null;
  function dispatch() {
    const order = [...jobs.filter(j => !offscreen(j.el)), ...jobs.filter(j => offscreen(j.el))];
    for (const job of order) {
      const a = agentFor(job);
      if (!a) continue; // its agent is busy; the job waits
      jobs.splice(jobs.indexOf(job), 1);
      run(a, job);
    }
    // While jobs are waiting, keep checking: scrolling can bring one on screen, where it needs help.
    clearTimeout(recheck);
    if (jobs.length) recheck = setTimeout(dispatch, 400);
  }

  function agentFor(job) {
    const team = AGENTS.filter(a => a.role === job.role);
    const onScreen = !offscreen(job.el);
    // Someone of this kind is already working on this screen: wait for them.
    // (Cards and card text have a fixed pair, so for them that means both.)
    const busyHere = team.filter(a => a.busy && a.job && !offscreen(a.job.el)).length;
    const pairSize = window.AGENT_ROSTER.filter(a => a.role === job.role).length;
    if (onScreen && busyHere >= pairSize) return null;
    const free = team.filter(a => !a.busy);
    if (free.length) {
      // Cards and card text have two agents each; take whichever free one is closer.
      const r    = job.el.getBoundingClientRect();
      const dist = a => Math.hypot(a.x - (r.left + sx(a)), a.y - (r.top + sy(a)));
      return free.sort((p, q) => dist(p) - dist(q))[0];
    }
    const helpers = team.filter(a => a.helper).length;
    // Everyone of this kind is busy somewhere you can no longer see: call in a helper.
    return onScreen && helpers < MAX_HELPERS ? spawnHelper(team) : null;
  }

  // Jarvis's helpers are Tony Stark's other AIs, used in this order.
  const STARK_AIS = ['FRIDAY', 'EDITH', 'Karen'];

  // A helper splits off from the last agent of that kind and shares its color.
  function spawnHelper(team) {
    const base  = team[0];
    const taken = team.map(a => a.name);
    const name  = base.role === 'lead'
      ? STARK_AIS.find(n => !taken.includes(n)) || `Jarvis-${team.length + 1}`
      : `${base.name.replace(/-\d+$/, '')}-${team.length + 1}`;
    const from = team[team.length - 1];
    const a = { name, color: base.color, role: base.role, helper: true };
    addCursor(a, from.x, from.y);
    AGENTS.push(a);
    return a;
  }

  // A helper with nothing left of its kind to do fades out and leaves.
  function retire(a) {
    AGENTS.splice(AGENTS.indexOf(a), 1);
    a.el.classList.add('idle');
    setTimeout(() => { a.el.remove(); a.caret?.remove(); }, 500);
  }

  // ── Text caret ──
  // While an agent types, a blinking "|" in its color marks where the next
  // letter goes (like a collaborator in Google Docs), with its arrow and name
  // resting just below. Classes are only changed when they actually change:
  // every class change makes the Tailwind CDN rebuild its CSS.
  function setClass(el, name, on) {
    if (el.classList.contains(name) !== on) el.classList.toggle(name, on);
  }

  function caretOf(a) {
    if (!a.caret) {
      a.caret = document.createElement('div');
      a.caret.className = 'agent-caret';
      a.caret.style.setProperty('--agent', a.color);
      stageOf(a).appendChild(a.caret);
    }
    return a.caret;
  }

  // Put the caret at a spot in the text (x, top of the line, line height).
  function placeCaret(a, x, top, height) {
    const c = caretOf(a);
    clearTimeout(a.caretTimer);
    setClass(c, 'on', true);
    setClass(c, 'blink', false);
    c.style.transform = `translate(${x}px, ${top}px)`;
    c.style.height = `${height}px`;
    a.x = x + 1;
    a.y = top + height - 2;
    a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
  }

  // Done typing: blink a few times, then fade.
  function parkCaret(a) {
    const c = caretOf(a);
    setClass(c, 'blink', true);
    a.caretTimer = setTimeout(() => { setClass(c, 'on', false); setClass(c, 'blink', false); }, 1500);
  }

  function hideCaret(a) {
    clearTimeout(a.caretTimer);
    setClass(caretOf(a), 'on', false);
    setClass(caretOf(a), 'blink', false);
  }

  function run(a, job) {
    a.busy = true;
    a.job = job;
    setPinned(a, isPinned(job.el));
    wake(a);
    Promise.resolve()
      .then(() => job.run(a))
      .catch(job.fallback)
      .finally(() => {
        a.busy = false;
        a.job = null;
        if (a.helper && !jobs.some(j => j.role === a.role)) retire(a);
        else a.idleTimer = setTimeout(() => { if (!a.busy) a.el.classList.add('idle'); }, 1200);
        dispatch();
      });
  }

  // The old fade-in is replaced by the build animation.
  revealObserver.disconnect();
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));

  // Cursor layer: fixed to the viewport, with an inner "stage" shifted by the
  // scroll position so cursors can use page coordinates.
  const layer = document.createElement('div');
  const stage = document.createElement('div');
  layer.className = 'agent-layer';
  stage.className = 'agent-stage';
  layer.appendChild(stage);
  // A second stage pinned to the screen, for work on the fixed navbar: agents
  // there stay put when you scroll instead of drifting up with the page.
  // It sits in its own layer above the navbar; the page layer stays under it.
  const pinnedLayer = document.createElement('div');
  const pinnedStage = document.createElement('div');
  pinnedLayer.className = 'agent-layer agent-layer-pinned';
  pinnedStage.className = 'agent-stage';
  pinnedLayer.appendChild(pinnedStage);
  document.body.appendChild(pinnedLayer);
  const isPinned = el => !!el.closest('#navbar, #to-top');
  const stageOf  = a => (a.pinned ? pinnedStage : stage);
  // Offsets from screen position to the agent's own coordinates.
  const sx = a => (a.pinned ? 0 : scrollX);
  const sy = a => (a.pinned ? 0 : scrollY);

  // Move an agent between the page stage and the pinned stage, keeping it
  // exactly where it is on screen.
  function setPinned(a, pinned) {
    if (!!a.pinned === pinned) return;
    const k = pinned ? -1 : 1;
    a.x += k * scrollX;
    a.y += k * scrollY;
    a.pinned = pinned;
    stageOf(a).appendChild(a.el);
    if (a.caret) stageOf(a).appendChild(a.caret);
    a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
  }
  document.body.appendChild(layer);
  const syncScroll = () => { stage.style.transform = `translate(${-scrollX}px, ${-scrollY}px)`; };
  addEventListener('scroll', syncScroll, { passive: true });
  syncScroll();

  function addCursor(a, x, y) {
    a.el = document.createElement('div');
    a.el.className = 'agent-cursor idle';
    a.el.style.setProperty('--agent', a.color);
    a.el.innerHTML = `
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path d="M1 1l5.5 14 2-6 6-2z" fill="var(--agent)" stroke="#0d1117" stroke-width="1" stroke-linejoin="round"/>
      </svg><span>${a.name}</span>`;
    stage.appendChild(a.el);
    a.x = x; a.y = y;
    a.el.style.transform = `translate(${x}px, ${y}px)`;
    a.busy = false;
  }

  // The starting team enters from below the screen, spread out a little.
  const spacing = Math.min(80, innerWidth / AGENTS.length);
  AGENTS.forEach((a, i) => addCursor(a,
    scrollX + innerWidth / 2 + (i - (AGENTS.length - 1) / 2) * spacing,
    scrollY + innerHeight + 40));

  // An element's box in the agent's coordinates (page, or screen if pinned).
  const pageRect = (el, a) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + sx(a), y: r.top + sy(a), w: r.width, h: r.height };
  };

  // An agent parked off screen (say, still where it started near the top of the
  // page) first appears just past the nearest screen edge and comes in from
  // there, instead of flying the whole length of the page to reach you.
  function enterFromEdge(a, x, y) {
    const top = sy(a), bottom = sy(a) + innerHeight, margin = 40;
    const targetOnScreen = y >= top && y <= bottom;
    const agentOnScreen  = a.y >= top - margin && a.y <= bottom + margin;
    if (!targetOnScreen || agentOnScreen) return;
    a.x = x + (Math.random() - 0.5) * 160;
    a.y = a.y < top ? top - margin : bottom + margin;
    a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
  }

  // Glide along a slight curve, which looks more like a hand than a straight line.
  // The bend is capped so long moves don't swing wide.
  function moveTo(a, x, y, ms) {
    enterFromEdge(a, x, y);
    const dx = x - a.x, dy = y - a.y;
    const len  = Math.hypot(dx, dy) || 1;
    const bend = Math.min(len * 0.15, 60);
    const mx = (a.x + x) / 2 + (dy / len) * bend;
    const my = (a.y + y) / 2 - (dx / len) * bend;
    const anim = a.el.animate([
      { transform: `translate(${a.x}px, ${a.y}px)` },
      { transform: `translate(${mx}px, ${my}px)` },
      { transform: `translate(${x}px, ${y}px)` },
    ], { duration: ms, easing: 'cubic-bezier(.3,.7,.2,1)' });
    a.x = x; a.y = y;
    a.el.style.transform = `translate(${x}px, ${y}px)`;
    return anim.finished;
  }

  const show = el => el.classList.remove('bp');
  const offscreen = el => {
    const r = el.getBoundingClientRect();
    return r.bottom < 0 || r.top > innerHeight;
  };
  const wake = a => { clearTimeout(a.idleTimer); a.el.classList.remove('idle'); };

  // Hide a card's text without changing its size: each text node is split into
  // a visible "typed" part (empty for now) and an invisible "ghost" holding the rest.
  function hideText(card) {
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, {
      // Skip text inside another piece that gets built separately (e.g. "Breganza" in your name).
      acceptNode: n => (n.data.trim() && n.parentElement.closest('.bp') === card
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes.map(node => {
      const typed = document.createTextNode('');
      const ghost = document.createElement('span');
      ghost.className = 'agent-ghost';
      ghost.textContent = node.data;
      node.replaceWith(typed, ghost);
      return { typed, ghost, text: node.data };
    });
  }

  const finishText = parts => parts.forEach(p => { p.typed.data = p.text; p.ghost.remove(); });

  // Type the hidden text back in, fast, with the cursor riding along the text.
  async function typeIn(a, card, parts) {
    if (!parts.length) return;
    wake(a);
    const start = parts[0].ghost.getClientRects()[0];
    if (start) await moveTo(a, start.left + sx(a), start.top + sy(a), 350);

    const total = parts.reduce((n, p) => n + p.text.length, 0);
    const duration = Math.min(1100, Math.max(300, total * 3)); // long cards just type faster
    let i = 0, typed = 0;
    const t0 = performance.now();

    await new Promise(resolve => {
      function frame(now) {
        let want = Math.min(total, Math.ceil(total * (now - t0) / duration)) - typed;
        while (want > 0 && i < parts.length) {
          const p = parts[i];
          const take = Math.min(want, p.ghost.firstChild.data.length);
          p.typed.data += p.ghost.firstChild.data.slice(0, take);
          p.ghost.firstChild.data = p.ghost.firstChild.data.slice(take); // edit in place so Tailwind CDN doesn't rebuild
          typed += take; want -= take;
          if (!p.ghost.firstChild.data) { p.ghost.remove(); i++; }
        }
        const spot = parts[i]?.ghost.getClientRects()[0];
        if (spot) placeCaret(a, spot.left + sx(a), spot.top + sy(a), spot.height);
        if (i < parts.length) return requestAnimationFrame(frame);

        // All typed: rest the caret just after the last letter, then blink.
        // (Measured on the last visible letter: source text often ends in hidden spaces or line breaks.)
        const last = parts[parts.length - 1].typed;
        const endAt = last.data.trimEnd().length;
        const range = document.createRange();
        range.setStart(last, Math.max(0, endAt - 1));
        range.setEnd(last, endAt);
        const end = [...range.getClientRects()].pop();
        if (end) placeCaret(a, end.right + sx(a), end.top + sy(a), end.height);
        parkCaret(a);
        resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  // Straight, steady move, for tracing along a line.
  function slideTo(a, x, y, ms) {
    const anim = a.el.animate([
      { transform: `translate(${a.x}px, ${a.y}px)` },
      { transform: `translate(${x}px, ${y}px)` },
    ], { duration: ms, easing: 'linear' });
    a.x = x; a.y = y;
    a.el.style.transform = `translate(${x}px, ${y}px)`;
    return anim.finished;
  }

  // line.agent draws lines by tracing them end to end, and places dots with a tap.
  async function trace(a, el) {
    const b = pageRect(el, a);
    wake(a);

    if (el.classList.contains('timeline-dot')) {
      await moveTo(a, b.x + b.w / 2, b.y + b.h / 2, 450);
      show(el);
      await el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
        { duration: 320, easing: 'ease-out' }).finished;
      return;
    }

    const vertical = b.h > b.w;
    const length   = vertical ? b.h : b.w;
    const [sx, sy] = vertical ? [b.x + b.w / 2, b.y] : [b.x, b.y + b.h / 2];
    const [ex, ey] = vertical ? [sx, b.y + b.h] : [b.x + b.w, sy];
    await moveTo(a, sx, sy, 450);
    show(el);
    const ms = Math.min(1400, Math.max(500, length * 1.2));
    await Promise.all([
      el.animate([{ clipPath: vertical ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
        { duration: ms, easing: 'linear' }).finished,
      slideTo(a, ex, ey, ms),
    ]);
  }

  // ── Drawing an SVG stroke by hand ──
  // The stroke is hidden by pushing its dash pattern fully out of view, then
  // pulled back in bit by bit while the cursor follows the pen tip.
  // (A little extra hidden length so the rounded line end can't peek out as a dot.)
  const HIDE_PAD = 2;
  function hideStroke(path) {
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len + HIDE_PAD * 2}`;
    path.style.strokeDashoffset = `${len + HIDE_PAD}`;
  }
  const showStroke = path => { path.style.strokeDashoffset = '0'; };

  async function drawStroke(a, path, ms = 800) {
    const len = path.getTotalLength();
    // A point along the path, in the agent's coordinates.
    const at = l => {
      const p = new DOMPoint(path.getPointAtLength(l).x, path.getPointAtLength(l).y)
        .matrixTransform(path.getScreenCTM());
      return [p.x + sx(a), p.y + sy(a)];
    };
    wake(a);
    await moveTo(a, ...at(0), 450);
    const t0 = performance.now();
    await new Promise(resolve => {
      function frame(now) {
        const t = Math.min(1, (now - t0) / ms);
        const l = len * t;
        path.style.strokeDashoffset = `${(len + HIDE_PAD) * (1 - t)}`;
        [a.x, a.y] = at(l);
        a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
        if (t < 1) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  async function build(a, el) {
    const speed = 1; // agents always work at their normal pace
    const b = pageRect(el, a);

    wake(a);
    await moveTo(a, b.x, b.y, 500 * speed);

    const box = document.createElement('div');
    box.className = 'agent-box';
    box.style.cssText = `--agent:${a.color};left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
    stageOf(a).appendChild(box);
    const drag = 450 * speed;
    box.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: drag, easing: 'ease-out' });
    await moveTo(a, b.x + b.w, b.y + b.h, drag);

    const isCard = el.classList.contains('card');
    const parts = hideText(el);
    show(el);
    const removeBox = () => box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => box.remove());

    // Headings, paragraphs and buttons are typed by the same agent right after it drags the box.
    if (parts.length && !isCard) {
      removeBox();
      try { await typeIn(a, el, parts); } catch { finishText(parts); }
      return;
    }

    await el.animate(
      [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }],
      { duration: 400 * speed, easing: 'ease-out' },
    ).finished;
    removeBox();

    // Cards arrive empty; a typist (or whoever is free) comes over to type their text in.
    if (parts.length) {
      submit({ el, role: 'typist', run: t => typeIn(t, el, parts), fallback: () => finishText(parts) });
    }
  }

  const onVisible = (entries, observer) => {
    entries.filter(e => e.isIntersecting).forEach(({ target }) => {
      observer.unobserve(target);
      const role = roleOf(target);
      const strokes = [...target.querySelectorAll('path[data-draw]')];
      submit({ el: target, role, fallback: () => { show(target); strokes.forEach(showStroke); }, run: a => {
        if (role === 'line') return trace(a, target);
        const building = build(a, target);
        // Icons marked data-draw arrive blank; line.agent traces them in once the piece is built.
        if (strokes.length) building.then(() => strokes.forEach(p => submit({
          el: p.ownerSVGElement, role: 'line',
          run: l => drawStroke(l, p, 1200), fallback: () => showStroke(p),
        })));
        // As soon as Jarvis starts your name, call the Breganza duet in.
        if (target === NAME?.closest('h1')) heroFinale(building);
        return building;
      } });
    });
  };
  // Pieces start building the moment any part of them is on screen.
  const io = new IntersectionObserver(onVisible);

  // ── Hero finale: the Breganza duet ──
  // "Breganza" is half green, half blue, so it is written by the two agents with
  // those colors (set in roster.js): green types in from the left, blue from the
  // right. They meet in the middle, bump into each other and blow up, and two
  // comets fly out of the blast to become the hero's green and blue orbs.
  const NAME = document.querySelector('#hero h1 .gradient-text');
  const ORBS = { left: document.getElementById('orb-green'), right: document.getElementById('orb-blue') };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function heroFinale(jarvisDone) {
    if (!NAME) return Object.values(ORBS).forEach(o => o?.classList.remove('orb-pending'));
    // Two separate jobs, one per agent; the duet starts once both have arrived.
    const joined = {};
    let finished;
    const done = new Promise(r => { finished = r; });
    const join = (side, a) => {
      joined[side] = a;
      if (joined.left && joined.right) duet(joined.left, joined.right, jarvisDone).catch(revealFinale).finally(finished);
      return done;
    };
    submit({ el: NAME, role: 'photo',  run: a => join('left', a),  fallback: revealFinale }, true);
    submit({ el: NAME, role: 'writer', run: a => join('right', a), fallback: revealFinale }, true);
  }

  // Skip straight to the end state (used if the hero is off screen or something fails).
  function revealFinale() {
    NAME.textContent = NAME.dataset.text || NAME.textContent;
    show(NAME);
    Object.values(ORBS).forEach(o => o?.classList.remove('orb-pending'));
  }

  async function duet(L, R, jarvisDone) {
    if (offscreen(NAME)) return revealFinale();
    const word = NAME.dataset.text;

    // Fly in to either end of the (still hidden) word and stand by there until
    // Jarvis has finished "Ian Marcus Q.". The word is left untouched until then,
    // so Jarvis never mistakes it for his own text.
    let g = NAME.getBoundingClientRect();
    await Promise.all([
      moveTo(L, g.left + scrollX - 4, g.top + scrollY, 700),
      moveTo(R, g.right + scrollX + 4, g.top + scrollY, 700),
    ]);
    await jarvisDone.catch(() => {});

    // Left typed text | invisible rest of the word | right typed text
    const left  = document.createTextNode('');
    const right = document.createTextNode('');
    const ghost = document.createElement('span');
    ghost.className = 'agent-ghost';
    ghost.textContent = word;
    NAME.replaceChildren(left, ghost, right);
    show(NAME);
    const rest = ghost.firstChild;

    // Type toward each other at the same time.
    const total = word.length;
    const t0 = performance.now();
    let typed = 0;
    await new Promise(resolve => {
      function frame(now) {
        const want = Math.min(total, Math.ceil(total * (now - t0) / 900));
        while (typed < want) {
          if (typed % 2 === 0) { left.data += rest.data[0]; rest.data = rest.data.slice(1); }
          else                 { right.data = rest.data.slice(-1) + right.data; rest.data = rest.data.slice(0, -1); }
          typed++;
        }
        g = ghost.getBoundingClientRect();
        placeCaret(L, g.left + scrollX, g.top + scrollY, g.height);
        placeCaret(R, g.right + scrollX - 2, g.top + scrollY, g.height);
        if (typed < total) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
    NAME.textContent = word;
    hideCaret(L);
    hideCaret(R);

    // Bump: touch, recoil, charge up, smash.
    const n  = NAME.getBoundingClientRect();
    const cx = n.left + n.width / 2 + scrollX;
    const cy = n.top + n.height / 2 + scrollY;
    await Promise.all([moveTo(L, cx - 8, cy, 220), moveTo(R, cx + 8, cy, 220)]);
    await Promise.all([moveTo(L, cx - 46, cy, 260), moveTo(R, cx + 46, cy, 260)]);
    await Promise.all([L, R].map(a => a.el.animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1.2 }, { scale: 1.9 }],
      { duration: 450, easing: 'ease-in' }).finished));
    await Promise.all([slideTo(L, cx, cy, 120), slideTo(R, cx, cy, 120)]);

    // Boom.
    L.el.style.opacity = R.el.style.opacity = '0';
    burst(cx, cy, L.color);
    burst(cx, cy, R.color);
    await Promise.all([comet(cx, cy, ORBS.left, L.color), comet(cx, cy, ORBS.right, R.color)]);

    // Fresh copies of both agents boot up below the screen for their remaining work.
    for (const a of [L, R]) {
      a.x = scrollX + innerWidth / 2;
      a.y = scrollY + innerHeight + 60;
      a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
      a.el.classList.add('idle');
      a.el.style.opacity = '';
    }
  }

  // A glowing ball flies from the blast to an orb's spot, and the orb blooms there.
  async function comet(x, y, orb, color) {
    if (!orb) return;
    const r  = orb.getBoundingClientRect();
    const tx = Math.min(innerWidth - 40, Math.max(40, r.left + r.width / 2)) + scrollX;
    const ty = Math.min(innerHeight - 40, Math.max(40, r.top + r.height / 2)) + scrollY;
    const ball = document.createElement('div');
    ball.className = 'agent-comet';
    ball.style.cssText = `--agent:${color};left:${x}px;top:${y}px`;
    stage.appendChild(ball);
    await ball.animate([
      { transform: 'translate(-50%, -50%) scale(.6)' },
      { transform: `translate(calc(-50% + ${tx - x}px), calc(-50% + ${ty - y}px)) scale(1.2)` },
    ], { duration: 650, easing: 'cubic-bezier(.3,.1,.3,1)' }).finished;
    ball.remove();
    burst(tx, ty, color);
    orb.classList.remove('orb-pending');
    orb.animate([
      { scale: 0.05, filter: 'blur(6px) brightness(2.5)' },
      { scale: 1,    filter: 'blur(80px) brightness(1)' },
    ], { duration: 1200, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
  }

  function burst(x, y, color) {
    const ring = document.createElement('div');
    ring.className = 'agent-ring';
    ring.style.cssText = `--agent:${color};left:${x}px;top:${y}px`;
    stage.appendChild(ring);
    ring.animate([
      { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ], { duration: 700, easing: 'ease-out' }).finished.then(() => ring.remove());

    for (let i = 0; i < 18; i++) {
      const spark = document.createElement('div');
      spark.className = 'agent-spark';
      spark.style.cssText = `--agent:${color};left:${x}px;top:${y}px`;
      stage.appendChild(spark);
      const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const dist  = 60 + Math.random() * 100;
      spark.animate([
        { transform: 'translate(-50%, -50%)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(.3)`, opacity: 0 },
      ], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.1,.8,.3,1)' }).finished.then(() => spark.remove());
    }
  }

  // Hide every piece now, but only start building once the loading screen is gone.
  const pieces = [...document.querySelectorAll(TARGETS)];
  pieces.forEach(el => el.classList.add('bp'));
  document.querySelectorAll('path[data-draw]').forEach(hideStroke);
  // The hero orbs stay hidden until the Breganza duet creates them, and
  // "Breganza" itself is left blank for the duet (Jarvis types around it).
  Object.values(ORBS).forEach(o => o?.classList.add('orb-pending'));
  if (NAME) { NAME.dataset.text = NAME.textContent; NAME.classList.add('bp'); }
  (window.pageReady || Promise.resolve()).then(() => {
    pieces.forEach(el => io.observe(el));
  });

  // The back-to-top button is always "on screen" (it's fixed in the corner),
  // just invisible until you reach the bottom. So instead of waiting for it to
  // scroll into view, button.agent builds it the first time it's shown.
  // Then line.agent draws the arrow inside it, stroke by stroke.
  const toTop = document.getElementById('to-top');
  const arrow = toTop?.querySelector('path');
  if (toTop) {
    toTop.classList.add('bp');
    if (arrow) hideStroke(arrow);
    const drawArrowJob = () => arrow && submit({
      el: arrow.ownerSVGElement, role: 'line',
      run: a => drawStroke(a, arrow), fallback: () => showStroke(arrow),
    });
    const watch = new MutationObserver(() => {
      if (!toTop.classList.contains('show')) return;
      watch.disconnect();
      submit({
        el: toTop, role: 'button',
        run: async a => { await build(a, toTop); drawArrowJob(); },
        fallback: () => { show(toTop); if (arrow) showStroke(arrow); },
      });
    });
    watch.observe(toTop, { attributes: true, attributeFilter: ['class'] });
  }
})();
