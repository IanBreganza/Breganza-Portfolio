// ── AI agents "building" the page ───────────────────────────────
// Each element is built once, the first time it is on screen (for a menu
// tab, the first time you open it): an agent cursor flies to it, drags a
// selection box over it, and the element appears. After that it stays built.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // The team is listed in js/roster.js (shared with the loading screen).
  const AGENTS = window.AGENT_ROSTER.map(a => ({ ...a }));

  // ── Fast-forward ──
  // Everything the agents do runs on one clock that can run 4x real time
  // (the ⏩ button, or Space). Their animations get the same playback rate,
  // waits are shortened, and frame-by-frame work (typing, tracing) reads
  // clock() instead of the real time.
  let speed = 1, realBase = performance.now(), virtBase = realBase;
  const clock = () => virtBase + (performance.now() - realBase) * speed;
  const running = new Set(); // animations started while the clock may be fast
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    const anim = animate.apply(this, args);
    anim.playbackRate = speed;
    running.add(anim);
    anim.finished.catch(() => {}).finally(() => running.delete(anim));
    return anim;
  };
  function setSpeed(s) {
    virtBase = clock(); realBase = performance.now(); speed = s;
    running.forEach(anim => { anim.playbackRate = s; });
  }

  // Each piece an agent builds is marked in the HTML with data-build="<role>",
  // and the role matches the specialist's role in roster.js.
  const TARGETS = '[data-build]';
  const roleOf  = el => el.dataset.build;

  // Shared job board. Agents only ever do their own kind of job, always at
  // their normal pace, and there is only ever one agent of each kind working on
  // the screen you are looking at. If that agent is still busy on a screen you
  // scrolled away from, a helper of the same kind joins right away for the new
  // screen (e.g. a 9S backup). Helpers leave once that kind of work is caught
  // up. Jobs on screen go first, and nothing is ever skipped.
  const MAX_HELPERS = 2; // per kind of job
  const jobs = [];
  // urgent jobs jump to the front of the line.
  const submit = (job, urgent = false) => { urgent ? jobs.unshift(job) : jobs.push(job); dispatch(); };

  let recheck = null;
  function dispatch() {
    // Every job goes ahead, even one in a tab you've since left: a tab's jobs
    // only exist once it has been opened, and leaving doesn't stop its build
    // (its agents just step out of view, see "Out of sight, out of view").
    // What you're looking at goes first.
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
    // (A crew job, like a list typed by several typists at once, is exempt.)
    if (onScreen && !job.crew && busyHere >= pairSize) return null;
    // A name is on screen only once at a time: 2B building photos and 2B
    // building panels never work at the same time (same for A2).
    const twinBusy = a => AGENTS.some(b => b !== a && b.busy && b.name === a.name);
    const free = team.filter(a => !a.busy && !twinBusy(a));
    // Someone of this kind is only waiting for their namesake to finish: wait
    // too, rather than calling in a backup (2B's photo job stays 2B's).
    if (!free.length && team.some(a => !a.busy)) return null;
    if (free.length) {
      // Cards and card text have two agents each; take whichever free one is closer.
      const r    = job.el.getBoundingClientRect();
      const dist = a => Math.hypot(a.x - (r.left + sx(a)), a.y - (r.top + sy(a)));
      return free.sort((p, q) => dist(p) - dist(q))[0];
    }
    const helpers = team.filter(a => a.helper).length;
    // Everyone of this kind is busy somewhere you can no longer see: call in a helper.
    // A crew calls in as many backups as it has members. (A tab you've left
    // gets helpers too, so its build doesn't wait for the one you're on.)
    return (onScreen || job.background || hidden(job.el)) && (job.crew || helpers < MAX_HELPERS) ? spawnHelper(team) : null;
  }

  // Helpers get made-up names, random every visit: spare pods for Pod 042,
  // and for everyone else a YoRHa unit, then a pod, then a unit... (roster.js).
  const CLASSES = window.YORHA_CLASSES || 'BSDHGO';
  const CANON   = new Set(window.CANON_NAMES || []);
  const rand    = n => Math.floor(Math.random() * n);
  function madeUpName(kind) {
    const taken = new Set(AGENTS.map(a => a.name));
    for (let i = 0; i < 100; i++) {
      const name = kind === 'pod'
        ? `Pod ${String(1 + rand(399)).padStart(3, '0')}`
        : `${1 + rand(99)}${CLASSES[rand(CLASSES.length)]}`;
      if (!taken.has(name) && !CANON.has(name)) return name;
    }
    return null;
  }

  // A helper splits off from the last agent of that kind and shares its color.
  function spawnHelper(team) {
    const base  = team[0];
    const count = team.filter(a => a.helper).length;
    const kind  = base.role === 'lead' || count % 2 ? 'pod' : 'unit';
    const name  = madeUpName(kind) || `${base.name} backup ${count + 1}`;
    const from = team[team.length - 1];
    // Each made-up backup gets a color of its own: a random hue, as bright as the cast's.
    const color = name.startsWith(base.name) ? base.color : `hsl(${rand(360)} 85% 66%)`;
    const a = { name, color, role: base.role, helper: true };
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
    a.lastWork = job.el;
    syncAgent(a); // starting work out of sight (behind the scenes): hidden from the first frame
    // A namesake still lingering from its last job leaves now, so a name is never on screen twice.
    AGENTS.forEach(b => {
      if (b !== a && b.name === a.name && !b.busy) { clearTimeout(b.idleTimer); b.el.classList.add('idle'); b.caret && hideCaret(b); }
    });
    setPinned(a, isPinned(job.el));
    wake(a);
    Promise.resolve()
      .then(() => job.run(a))
      .catch(job.fallback)
      .finally(() => {
        a.busy = false;
        a.job = null;
        a.focus = null;
        if (a.helper && !jobs.some(j => j.role === a.role)) retire(a);
        else a.idleTimer = setTimeout(() => { if (!a.busy) a.el.classList.add('idle'); }, 1200);
        dispatch();
      });
  }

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
  const isPinned = el => !!el.closest('#navbar');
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

  // A press (a click, or a grip while carrying something): only the arrow
  // squeezes, about its tip. Never scale the cursor itself: its position is
  // its transform, and a scale applied with it shrinks the position too, so
  // the whole cursor would jump toward the page's top-left corner.
  const press = (a, scales, opts) =>
    a.el.querySelector('svg').animate(scales.map(k => ({ transform: `scale(${k})` })), opts);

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
  // The first screen gets the full show, at a pace a visitor can follow. Tabs
  // opened after it are built half again as fast, so browsing doesn't mean
  // sitting through the whole act again.
  const FIRST_SCREEN = document.querySelector('[data-screen]:not([hidden])');
  const paceOf = el => {
    const screen = el?.closest?.('[data-screen]') || el?.paceHost?.closest('[data-screen]');
    return screen && screen !== FIRST_SCREEN ? 1 : 1.5;
  };
  // Not laid out at all: inside a closed tab, or detached from the page.
  const hidden = el => !el.isConnected || !el.getClientRects().length;
  const offscreen = el => {
    if (hidden(el)) return true;
    const r = el.getBoundingClientRect();
    return r.bottom < 0 || r.top > innerHeight;
  };
  const wake = a => { clearTimeout(a.idleTimer); a.el.classList.remove('idle'); };

  // Hide a card's text without changing its size: each text node is split into
  // a visible "typed" part (empty for now) and an invisible "ghost" holding the rest.
  // Form controls are not text, so they get parts of their own: an input or
  // textarea stays hidden until the typing reaches it, then its placeholder is
  // typed inside it; a button stays hidden until its label starts.
  // (Hidden with inline opacity, not a class: class changes rebuild the Tailwind CDN's CSS.
  // Until it's built, a control can't be clicked, tabbed to or arrowed to: it
  // carries data-unbuilt (pointer-events off, and the arrow keys skip it) and
  // tabindex -1. An attribute, not a class: class changes rebuild Tailwind's CSS.)
  const UNBUILT = new WeakSet();
  function markUnbuilt(el) {
    UNBUILT.add(el);
    el.style.opacity = '0';
    el.dataset.unbuilt = '';
    if (el.hasAttribute('tabindex')) el.dataset.tabindex = el.getAttribute('tabindex');
    el.tabIndex = -1;
  }
  function markBuilt(el) {
    if (el.dataset.i) el.closest('[id$="-menu"]')?.rowBuilt?.(+el.dataset.i); // a link may be waiting on it
    UNBUILT.delete(el);
    el.style.opacity = '';
    delete el.dataset.unbuilt;
    if ('tabindex' in el.dataset) { el.setAttribute('tabindex', el.dataset.tabindex); delete el.dataset.tabindex; }
    else el.removeAttribute('tabindex');
  }
  const FIELD = 'input[placeholder], textarea[placeholder]';
  const BULLETS = '.detail-list li, .skill-grid li'; // squares stamped in by agents (stampBullet)
  function hideText(card) {
    const mine = el => el.closest('.bp') === card;
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => {
        if (n.nodeType === Node.ELEMENT_NODE) {
          return n.matches(`${FIELD}, button`) && mine(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
        // Skip text inside another piece that gets built separately (e.g. "Breganza" in your name).
        return n.data.trim() && mine(n.parentElement) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    // Collect first, then change: swapping out the node the walker stands on
    // would cut it loose from the page and end the walk after the first one.
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const parts = [];
    let reveal = []; // controls waiting to appear with the next part (a button with its label)
    for (const node of nodes) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        markUnbuilt(node);
        if (!node.matches(FIELD)) { reveal.push(node); continue; }
        const text = node.placeholder;
        node.placeholder = '';
        parts.push({ field: node, home: node, text, n: 0, reveal: [...reveal, node] });
        reveal = [];
        continue;
      }
      const typed = document.createTextNode('');
      const ghost = document.createElement('span');
      ghost.className = 'agent-ghost';
      ghost.textContent = node.data;
      // home: the element the text sits in, to tell when it is out of sight.
      parts.push({ typed, ghost, home: node.parentElement, text: node.data, reveal });
      reveal = [];
      node.replaceWith(typed, ghost);
    }
    reveal.forEach(markBuilt); // a control with nothing after it to type
    // Its rules and bullets are drawn by agents too (typeCard): hidden from the
    // start, with the text, so they never flash up before the card is built.
    card.querySelectorAll('.detail-rule').forEach(rule => { if (mine(rule)) rule.style.clipPath = 'inset(0 100% 0 0)'; });
    card.querySelectorAll(BULLETS).forEach(li => { if (mine(li)) li.style.setProperty('--dot', 0); });
    return parts;
  }

  // Show a part's hidden controls; a field draws itself in from the left.
  function revealPart(p, animate = true) {
    (p.reveal || []).forEach(el => {
      if (!UNBUILT.has(el)) return;
      markBuilt(el);
      if (animate) el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
        { duration: 220, easing: 'ease-out' });
    });
  }

  // How much of a part is still untyped, and typing the next few characters of it.
  const left = p => (p.field ? p.text.length - p.n : p.ghost.firstChild.data.length);
  function typeMore(p, take) {
    if (p.field) { p.n += take; p.field.placeholder = p.text.slice(0, p.n); return; }
    p.typed.data += p.ghost.firstChild.data.slice(0, take);
    p.ghost.firstChild.data = p.ghost.firstChild.data.slice(take); // edit in place so Tailwind CDN doesn't rebuild
  }

  // Where the caret goes for a part: the next untyped letter, or inside a field
  // just after the placeholder typed so far.
  let measure;
  function caretSpot(p) {
    if (!p.field) return p.ghost.isConnected ? p.ghost.getClientRects()[0] : null;
    if (hidden(p.field)) return null; // its panel was swapped out mid-typing
    const r  = p.field.getBoundingClientRect();
    const cs = getComputedStyle(p.field);
    measure ||= document.createElement('canvas').getContext('2d');
    measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; // (Firefox leaves cs.font empty)
    // The text starts inside the border and padding.
    const x = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)
      + measure.measureText(p.text.slice(0, p.n)).width;
    return {
      left: x, right: x,
      top:    r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop),
      height: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4,
    };
  }

  const finishText = parts => parts.forEach(p => {
    revealPart(p, false);
    if (p.field) { p.n = p.text.length; p.field.placeholder = p.text; return; }
    p.typed.data = p.text; p.ghost.remove();
  });

  // Just after the last letter of a finished part. (Measured on the last
  // visible letter: source text often ends in hidden spaces or line breaks.)
  function endSpot(p) {
    if (p.field) return caretSpot(p);
    const endAt = p.typed.data.trimEnd().length;
    if (!endAt || !p.typed.isConnected) return null;
    const range = document.createRange();
    range.setStart(p.typed, endAt - 1);
    range.setEnd(p.typed, endAt);
    return [...range.getClientRects()].pop();
  }

  // A part's field box or button that hasn't been built yet.
  const unbuilt = p => (p.reveal || []).filter(el => UNBUILT.has(el));

  // Build form controls the way a card is built: the agent goes to the
  // control's corner and drags a selection box over it, and it appears.
  // (Out of sight, behind the scenes, it simply appears.)
  async function drawControls(a, els, pace) {
    hideCaret(a);
    for (const el of els) {
      if (!UNBUILT.has(el)) continue; // already shown
      if (hidden(el)) { markBuilt(el); continue; }
      const b = pageRect(el, a);
      await moveTo(a, b.x, b.y, 300 * pace);
      const box = document.createElement('div');
      box.className = 'agent-box';
      box.workEl = el; // hides with its tab
      box.style.cssText = `--agent:${a.color};left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
      stageOf(a).appendChild(box);
      const drag = 380 * pace;
      box.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: drag, easing: 'ease-out' });
      await moveTo(a, b.x + b.w, b.y + b.h, drag);
      markBuilt(el);
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => box.remove());
    }
  }

  // Type the hidden text back in, with the cursor riding along the text.
  // cue, if given, is called once the fraction cueAt of it has been typed.
  async function typeIn(a, card, parts, cue, cueAt = 0.5) {
    if (!parts.length) return;
    wake(a);
    a.focus = parts[0].home;
    const start = caretSpot(parts[0]);
    const pace = paceOf(card);
    if (start) await moveTo(a, start.left + sx(a), start.top + sy(a), 350 * pace);

    const total = parts.reduce((n, p) => n + p.text.length, 0);
    // ~16 ms a character × pace: on the first screen about 40 characters a second,
    // a little faster than people read. Very long cards are capped so they don't drag.
    const duration = Math.min(6000, Math.max(400, total * 16)) * pace;
    let i = 0, typed = 0;
    let t0 = clock();

    await new Promise(resolve => {
      function frame(now) {
        now = clock();
        // Out of sight (its tab closed, or its entry swapped out of the detail
        // panel), the typing carries on behind the scenes; the agent itself
        // steps out of view (see "Out of sight, out of view").
        a.focus = parts[Math.min(i, parts.length - 1)].home;
        // A field box or button comes before the text that goes in it: build
        // it first, then carry on typing (the build doesn't count as typing time).
        const boxes = parts[i] ? unbuilt(parts[i]) : [];
        if (boxes.length) {
          return drawControls(a, boxes, pace).then(() => {
            t0 += clock() - now;
            requestAnimationFrame(frame);
          });
        }
        let want = Math.min(total, Math.ceil(total * (now - t0) / duration)) - typed;
        while (want > 0 && i < parts.length && !unbuilt(parts[i]).length) {
          const p = parts[i];
          const take = Math.min(want, left(p));
          typeMore(p, take);
          typed += take; want -= take;
          if (!left(p)) { p.ghost?.remove(); i++; }
        }
        if (cue && typed >= total * cueAt) { cue(); cue = null; }
        // The caret sits at the next letter to type. If the next part can't take
        // it yet (a field box or button still to be built), it rests just after
        // the part that was just finished, so it never lags a letter behind.
        if (parts[i] && !unbuilt(parts[i]).length) {
          const spot = caretSpot(parts[i]);
          if (spot) placeCaret(a, spot.left + sx(a), spot.top + sy(a), spot.height);
        } else if (i > 0) {
          const end = endSpot(parts[i - 1]);
          if (end) placeCaret(a, end.right + sx(a), end.top + sy(a), end.height);
        }
        if (i < parts.length) return requestAnimationFrame(frame);

        // All typed: the caret rests just after the last letter (placed above), then blinks.
        parkCaret(a);
        a.focus = null;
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

  // Pod 153 (line) draws lines by tracing them end to end.
  async function trace(a, el) {
    const b = pageRect(el, a);
    wake(a);

    const vertical = b.h > b.w;
    const length   = vertical ? b.h : b.w;
    const [sx, sy] = vertical ? [b.x + b.w / 2, b.y] : [b.x, b.y + b.h / 2];
    const [ex, ey] = vertical ? [sx, b.y + b.h] : [b.x + b.w, sy];
    await moveTo(a, sx, sy, 450 * paceOf(el));
    show(el);
    const ms = Math.min(1400, Math.max(500, length * 1.2)) * paceOf(el);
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
    ms *= paceOf(path);
    const len = path.getTotalLength();
    // A point along the path, in the agent's coordinates.
    const at = l => {
      const p = new DOMPoint(path.getPointAtLength(l).x, path.getPointAtLength(l).y)
        .matrixTransform(path.getScreenCTM());
      return [p.x + sx(a), p.y + sy(a)];
    };
    wake(a);
    await moveTo(a, ...at(0), 450 * paceOf(path));
    const t0 = clock();
    await new Promise(resolve => {
      function frame(now) {
        now = clock();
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
    a.focus = el;
    const speed = paceOf(el); // 1 on the first screen, faster on tabs opened later
    const b = pageRect(el, a);

    wake(a);
    await moveTo(a, b.x, b.y, 500 * speed);

    const box = document.createElement('div');
    box.className = 'agent-box';
    box.workEl = el; // hides with its tab
    box.style.cssText = `--agent:${a.color};left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
    stageOf(a).appendChild(box);
    const drag = 450 * speed;
    box.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: drag, easing: 'ease-out' });
    await moveTo(a, b.x + b.w, b.y + b.h, drag);

    // Panels are marked data-build="card" (there is no .card class on the page).
    const isCard = roleOf(el) === 'card';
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
    // A menu list gets a crew of typists, each building about a third of it, in a relay down it.
    // Blocks marked data-typist (like the Profile's lines and paragraphs) get one typist each.
    const lines = el.querySelector('.menu-list') ? splitLines(parts) : [];
    if (lines.length > 1) typeLines(el, lines);
    else typeCard(el, parts);
    // A detail panel's other entries get built behind the scenes at the same time.
    if (el.matches('.menu-detail')) buildBehindScenes(el);
  }

  // Type a card's text: one typist per marked block, or one for the lot.
  // background: build it even while it is out of sight (a detail entry not showing).
  function typeCard(card, parts, background = false) {
    if (parts.length && card.querySelector('[data-typist]')) return typeBlocks(card, parts, background);
    drawRules(card, background);
    if (!parts.length) return;
    card.querySelectorAll(BULLETS).forEach(li => li.style.setProperty('--dot', 1));
    submit({ el: card, role: 'typist', background, run: t => typeIn(t, card, parts), fallback: () => finishText(parts) });
  }

  // A card's green rule (.detail-rule) starts hidden, clipped to nothing (by
  // hideText), and the line agent traces it left to right, the line appearing
  // behind it. ready(rule) says when it may start (typeBlocks: once everything
  // above it is typed). Returns each rule's "drawn" promise.
  function drawRules(card, background, ready = () => Promise.resolve()) {
    const drawn = new Map();
    for (const rule of card.querySelectorAll('.detail-rule')) {
      if (!rule.style.clipPath) continue; // not hidden: not this card's to draw
      let done;
      drawn.set(rule, new Promise(r => { done = r; }));
      ready(rule).then(() => submit({
        el: card, role: 'line', crew: true, background,
        run: async a => {
          const pace = paceOf(card), ms = 700 * pace;
          a.focus = rule;
          const r = pageRect(rule, a);
          await moveTo(a, r.x, r.y, 400 * pace);
          rule.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ms, easing: 'linear' });
          rule.style.clipPath = '';
          await slideTo(a, r.x + r.w, r.y, ms);
          done();
        },
        fallback: () => { rule.style.clipPath = ''; done(); },
      }));
    }
    return drawn;
  }

  // A bullet list's squares (li::before, sized by --dot) start at nothing (set
  // by hideText); each line's typist stamps its square in just before typing
  // the line (typeBlocks). The square is 6px, at the item's left edge: either
  // placed from the top (a role's bullets) or centred in the row (the skills).
  async function stampBullet(a, li) {
    const r = pageRect(li, a), pace = paceOf(li);
    const top = parseFloat(getComputedStyle(li, '::before').top);
    await moveTo(a, r.x + 3, Number.isNaN(top) ? r.y + r.h / 2 : r.y + top + 3, 300 * pace);
    press(a, [1, 0.85, 1], { duration: 160 });
    li.style.setProperty('--dot', 1);
    await sleep(160 * pace);
  }

  // While a detail panel's first entry is built, every other entry is built
  // too, out of sight: its crew types away unseen, and clicking over to it
  // shows the build wherever it has got to.
  function buildBehindScenes(panel) {
    const showing = panel.querySelector('.menu-detail-body > *');
    for (const entry of panel.parentElement.menuNodes?.() || []) {
      if (entry === showing || seenEntries.has(entry)) continue;
      seenEntries.add(entry);
      entry.paceHost = panel; // detached, so it can't find its tab on its own
      entry.classList.add('bp'); // hideText only takes text belonging to a hidden piece
      const parts = hideText(entry);
      show(entry);
      typeCard(entry, parts, true);
    }
  }

  // Group a card's parts by line: the panel's header, then each list entry.
  function splitLines(parts) {
    const lines = new Map();
    for (const p of parts) {
      const node = p.field || p.ghost;
      const key  = node.closest('li') || node.closest('.menu-panel-head') || node.parentElement;
      if (!lines.has(key)) lines.set(key, []);
      lines.get(key).push(p);
    }
    return [...lines.values()];
  }

  // One typist per block marked data-typist, all typing at once. Whatever is
  // marked data-typist-after (a closing note) is left for whichever of them
  // finishes first. Any text outside the marked blocks gets a typist of its own.
  function typeBlocks(card, parts, background = false) {
    const blocks = new Map(), after = [];
    for (const p of parts) {
      const node = p.field || p.ghost;
      if (node.closest('[data-typist-after]')) { after.push(p); continue; }
      const key = node.closest('[data-typist]') || card;
      if (!blocks.has(key)) blocks.set(key, []);
      blocks.get(key).push(p);
    }
    // Blocks inside a data-typist-shared container (like a role's six bullets)
    // share typists, two blocks each: 3 typists start bullets 1, 2, 3 together,
    // then each moves on to 4, 5, 6. Every other block is a typist's only one.
    const shifts = [], shared = new Map();
    const keyOf = new Map([...blocks].map(([key, block]) => [block, key]));
    for (const [key, block] of blocks) {
      const group = key !== card && key.parentElement?.closest('[data-typist-shared]');
      if (!group) { shifts.push([block]); continue; }
      if (!shared.has(group)) shared.set(group, []);
      shared.get(group).push(block);
    }
    for (const group of shared.values()) {
      const crew = Math.ceil(group.length / 2);
      for (let k = 0; k < crew; k++) shifts.push([group[k], group[k + crew]].filter(Boolean));
    }

    // In order down the card: a rule is drawn once everything above it is
    // typed, and nothing below a rule starts until it's drawn (so the header
    // is typed, then underlined, then the body and its bullets come in).
    const done = new Map([...blocks.values()].map(block => {
      let go;
      const p = new Promise(r => { go = r; });
      p.go = go;
      return [block, p];
    }));
    const above = (key, rule) => key !== card && !!(key.compareDocumentPosition(rule) & Node.DOCUMENT_POSITION_FOLLOWING);
    const drawn = drawRules(card, background, rule =>
      Promise.all([...blocks].filter(([key]) => above(key, rule)).map(([, block]) => done.get(block))));
    const gate = block => {
      const key = keyOf.get(block);
      const rule = [...drawn.keys()].filter(r => key !== card && !above(key, r)).pop(); // last rule above it
      return rule ? drawn.get(rule) : null;
    };

    let noteTaken = !after.length;
    for (const shift of shifts) {
      submit({
        el: card, role: 'typist', crew: true, background,
        run: async a => {
          for (const block of shift) {
            const li = keyOf.get(block);
            a.focus = block[0].home; // waiting by its block counts as being there
            await gate(block);
            if (li?.matches(BULLETS)) await stampBullet(a, li);
            try { await typeIn(a, card, block); } catch { finishText(block); }
            done.get(block).go();
          }
          if (noteTaken) return;
          noteTaken = true; // first one done claims the note
          try { await typeIn(a, card, after); } catch { finishText(after); }
        },
        fallback: () => shift.forEach(block => { finishText(block); keyOf.get(block)?.style.setProperty('--dot', 1); done.get(block).go(); }),
      });
    }
    // Nothing marked to type alongside: the note still gets typed.
    if (!blocks.size && after.length) {
      submit({ el: card, role: 'typist', background, run: t => typeIn(t, card, after), fallback: () => finishText(after) });
    }
  }

  // The relay: rows are pulled from one queue in order by a crew sized so each
  // typist builds about a third of the list (10 rows, 4 typists). No row starts
  // until a beat after the row above started, so the build ripples down the list
  // rather than rushing; a typist who finishes a row takes the next untaken one,
  // waiting only for that beat, so nobody stands idle at a line's end.
  function typeLines(card, lines) {
    const crew = Math.ceil(lines.length / 3);
    const beat = 700 * paceOf(card);
    const started = lines.map(() => {
      let go;
      const p = new Promise(r => { go = r; });
      p.go = go;
      return p;
    });
    let next = 0;
    for (let k = 0; k < crew; k++) {
      submit({
        el: card, role: 'typist', crew: true,
        run: async a => {
          while (next < lines.length) {
            const i = next++;
            a.focus = lines[i][0].home; // waiting by its line counts as being there
            if (i > 0) {
              const prev = await started[i - 1]; // when the row above started
              await sleep(Math.max(0, prev + beat - clock()));
            }
            started[i].go(clock());
            try { await typeIn(a, card, lines[i]); }
            catch { finishText(lines[i]); }
          }
        },
        // Something broke: show what's left rather than leave it blank.
        fallback: () => {
          while (next < lines.length) {
            const i = next++;
            finishText(lines[i]); started[i].go(0);
          }
        },
      });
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
        // Icons marked data-draw arrive blank; Pod 153 traces them in once the piece is built.
        if (strokes.length) building.then(() => strokes.forEach(p => submit({
          el: p.ownerSVGElement, role: 'line',
          run: l => drawStroke(l, p, 1200), fallback: () => showStroke(p),
        })));
        // As soon as Pod 042 starts your name, call 2B and 9S in for the Breganza duet.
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
  // right. They meet in the middle and bump into each other, jump back startled
  // ("!?"), then bump again and blow up. Two comets fly out of the blast to
  // become the hero's green and blue orbs.
  const NAME = document.querySelector('#home h1 .gradient-text');
  const ORBS = { left: document.getElementById('orb-green'), right: document.getElementById('orb-blue') };
  const sleep = ms => new Promise(r => setTimeout(r, ms / speed));

  function heroFinale(leadDone) {
    if (!NAME) return Object.values(ORBS).forEach(o => o?.classList.remove('orb-pending'));
    // Two separate jobs, one per agent; the duet starts once both have arrived.
    const joined = {};
    let finished;
    const done = new Promise(r => { finished = r; });
    const join = (side, a) => {
      joined[side] = a;
      if (joined.left && joined.right) duet(joined.left, joined.right, leadDone).catch(revealFinale).finally(finished);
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

  async function duet(L, R, leadDone) {
    if (offscreen(NAME)) return revealFinale();
    const word = NAME.dataset.text;

    // Fly in to either end of the (still hidden) word and stand by there until
    // Pod 042 has finished "Ian Marcus Q.". The word is left untouched until then,
    // so the pod never mistakes it for its own text.
    let g = NAME.getBoundingClientRect();
    await Promise.all([
      moveTo(L, g.left + scrollX - 4, g.top + scrollY, 700),
      moveTo(R, g.right + scrollX + 4, g.top + scrollY, 700),
    ]);
    await leadDone.catch(() => {});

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
    const t0 = clock();
    let typed = 0;
    await new Promise(resolve => {
      function frame(now) {
        now = clock();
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

    // Bump: they edge toward the middle and knock into each other. The word
    // jolts, and both jump back startled, like the crew when a visitor shows up.
    const n  = NAME.getBoundingClientRect();
    const cx = n.left + n.width / 2 + scrollX;
    const cy = n.top + n.height / 2 + scrollY;
    await Promise.all([moveTo(L, cx - 26, cy, 320), moveTo(R, cx + 26, cy, 320)]);
    await Promise.all([slideTo(L, cx - 6, cy, 110), slideTo(R, cx + 6, cy, 110)]);
    // (On the heading: a transform does nothing on an inline span like the word itself.)
    NAME.closest('h1').animate([{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 -1px' }, { translate: '0 0' }],
      { duration: 280, easing: 'ease-out' });
    const startled = await Promise.all([react(L, '!?'), react(R, '!')]);
    await Promise.all([moveTo(L, cx - 36, cy, 280), moveTo(R, cx + 36, cy, 280)]);
    await sleep(500);
    startled.forEach(clearMark);

    // They bump into each other again, and this time it blows.
    await sleep(150);
    await Promise.all([slideTo(L, cx, cy, 140), slideTo(R, cx, cy, 140)]);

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

  // ── Out of sight, out of view ──
  // An agent whose work can't be seen right now (its tab is closed, or its
  // entry was swapped out of a detail panel) steps out of view, caret and all,
  // and comes back when its work does. (Inline visibility, not a class: class
  // changes rebuild the Tailwind CDN's CSS.)
  // On a tab change this runs at once: the old tab's agents vanish with their
  // tab, and the new tab's agents fade and rise in with its entrance animation.
  const TAB_FADE = window.TAB_FADE || { duration: 260, easing: 'ease-out' };
  const ARRIVE   = [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }];
  function syncAgent(a, animate = false) {
    // Busy: what it's working on. Just finished and still fading out: what it last worked on.
    const work = a.busy ? (a.focus || a.job?.el) : !a.el.classList.contains('idle') && a.lastWork;
    const away = !!work && hidden(work);
    if (!!a.away === away) return;
    a.away = away;
    for (const el of [a.el, a.caret]) {
      if (!el) continue;
      el.style.visibility = away ? 'hidden' : '';
      if (!away && animate) el.animate(ARRIVE, TAB_FADE);
    }
  }
  function syncAll(animate = false) {
    AGENTS.forEach(a => syncAgent(a, animate));
    // Selection boxes mid-drag go with their tab too.
    document.querySelectorAll('.agent-box').forEach(box => {
      if (box.workEl) box.style.visibility = hidden(box.workEl) ? 'hidden' : '';
    });
  }
  setInterval(syncAll, 120);

  // The fast-forward button: in the header beside the sound toggle (on wide
  // screens it floats in the margin under it, clear of the page). It shows
  // until the agents have built the whole site. A press (or Space) switches
  // them to 4x, and another back to normal. It never switches itself off, so
  // it holds through later tabs; a page refresh starts over at normal speed.
  const ff = document.createElement('button');
  ff.type = 'button';
  ff.className = 'ff-toggle';
  ff.hidden = true;
  ff.setAttribute('aria-pressed', 'false');
  ff.setAttribute('aria-label', 'Fast-forward the build, 4x (Space)');
  ff.title = 'Fast-forward ×4 (Space)';
  ff.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor"/></svg>
    <span class="ff-label">Fast-forward</span><b>×4</b>`;
  document.getElementById('sfx-toggle')?.before(ff);
  const setFF = on => {
    setSpeed(on ? 4 : 1);
    ff.setAttribute('aria-pressed', String(on));
    ff.querySelector('.ff-label').textContent = on ? 'Fast-forwarding' : 'Fast-forward';
    window.sfx?.play('select');
  };
  const toggleFF = () => setFF(speed === 1);
  ff.addEventListener('click', toggleFF);
  // Working, until the whole site is built: an intro is playing, an agent is
  // busy, a job is waiting, or anything anywhere isn't built yet, on any tab,
  // opened or not (a tab is built the first time it's opened).
  const working = () => !document.documentElement.classList.contains('is-loading') && (
    !!document.querySelector('.decoy')
    || AGENTS.some(a => a.busy)
    || jobs.length > 0
    || !!document.querySelector('.bp, .agent-ghost, [data-unbuilt]'));
  setInterval(() => {
    const show = working();
    if (show === !ff.hidden) return;
    ff.hidden = !show;
    if (show) ff.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }, 250);
  // Space toggles it too (not while typing in the contact form).
  let spaceHandled = false;
  addEventListener('keydown', e => {
    if (e.key !== ' ' || ff.hidden || e.repeat || e.target.closest?.('input, textarea, select')) return;
    e.preventDefault(); // no scrolling, and no "clicking" whatever has focus
    spaceHandled = true;
    toggleFF();
  });
  addEventListener('keyup', e => { if (e.key === ' ' && spaceHandled) { e.preventDefault(); spaceHandled = false; } });
  document.addEventListener('tabchange', e => syncAll(e.detail.animate));

  // ── Detail entries built on first view ──
  // A detail panel shows one entry at a time (js/app.js makes each the first
  // time it is picked). The entry showing when the panel is built comes with
  // it; any other entry is built by agents the first time it appears, like a
  // panel of its own: a card agent drags it out, then typists type it in.
  const seenEntries = new WeakSet();
  document.querySelectorAll('.menu-detail-body > *').forEach(n => seenEntries.add(n));
  const buildEntry = entry => {
    if (seenEntries.has(entry)) return;
    seenEntries.add(entry);
    // Picked before its panel was built: the panel's own build covers it.
    if (entry.closest('.bp')) return;
    entry.dataset.build = 'card';
    entry.classList.add('bp');
    submit({ el: entry, role: 'card', run: a => build(a, entry), fallback: () => show(entry) }, true);
  };
  new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => {
    if (n.nodeType === Node.ELEMENT_NODE && n.parentElement?.matches('.menu-detail-body')) buildEntry(n);
  }))).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

  // Hide every piece now, but only start building once the loading screen is gone.
  const pieces = [...document.querySelectorAll(TARGETS)];
  pieces.forEach(el => el.classList.add('bp'));

  // An entry can't be opened before the agents have built its row in the list:
  // not by click or arrow key (data-unbuilt), and not by a link either
  // (#skills/concepts). A link to one that isn't built yet shows the first
  // entry for now and opens the linked one the moment its row is built
  // (unless another has been picked by then).
  for (const host of document.querySelectorAll('[id$="-menu"]')) {
    if (!host.menuSelect) continue;
    const rows = [...host.querySelectorAll('.menu-list .menu-item[data-i]')];
    const built = i => rows[i] && !rows[i].hasAttribute('data-unbuilt') && !rows[i].closest('.bp');
    const select = host.menuSelect;
    let waiting = null;
    host.menuSelect = (i, animate) => {
      if (built(i)) { waiting = null; return select(i, animate); }
      waiting = i;
    };
    host.rowBuilt = i => {
      if (i !== waiting) return;
      waiting = null;
      queueMicrotask(() => { select(i); host.menuRemember?.(i); });
    };
    // Opened from a link before anything was built: start on the first entry.
    const linked = rows.findIndex(b => b.getAttribute('aria-current') === 'true');
    if (linked > 0) { select(0, false); waiting = linked; }
  }
  document.querySelectorAll('path[data-draw]').forEach(hideStroke);
  // The hero orbs stay hidden until the Breganza duet creates them, and
  // "Breganza" itself is left blank for the duet (Pod 042 types around it).
  Object.values(ORBS).forEach(o => o?.classList.add('orb-pending'));
  if (NAME) { NAME.dataset.text = NAME.textContent; NAME.classList.add('bp'); }
  (window.pageReady || Promise.resolve())
    .then(sideProject)
    .catch(() => document.querySelector('.decoy')?.remove())
    .finally(() => pieces.forEach(el => io.observe(el)));

  // ── Reactions ──
  // A burst of punctuation over an agent's head in its own color, with a little
  // jump. A double take adds a quick head shake first. Returns the mark, which
  // the caller clears away when the moment is over.
  async function react(a, mark, doubleTake = false) {
    wake(a);
    const all = (frames, opts) => Promise.all(bodyOf(a).map(el => el.animate(frames, opts).finished));
    if (doubleTake) {
      await all([
        { transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' },
        { transform: 'rotate(12deg)' }, { transform: 'rotate(0)' },
      ], { duration: 260, easing: 'ease-in-out' });
    }
    const pop = document.createElement('b');
    pop.className = 'agent-react';
    pop.textContent = mark;
    a.el.appendChild(pop);
    window.sfx?.play('surprise');
    all([
      { transform: 'translateY(0)' },
      { transform: 'translateY(-10px)', offset: 0.35 },
      { transform: 'translateY(0)',     offset: 0.7 },
      { transform: 'translateY(-3px)',  offset: 0.85 },
      { transform: 'translateY(0)' },
    ], { duration: 420, easing: 'ease-out' });
    return pop;
  }

  // The arrow and the name tag, which move together (not any mark over its head).
  const bodyOf = a => [...a.el.children].filter(el => !el.classList.contains('agent-react'));

  const clearMark = m => m.animate(
    [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }],
    { duration: 250, fill: 'forwards' },
  ).finished.then(() => m.remove());

  // ── Opening gag: the side project ──
  // When the loader lifts, the agents are caught mid-way through some unrelated
  // side project. They notice the visitor, startled, Pod 042 gets the new job,
  // and the crew gets the project out of the way to make room for the portfolio.
  // There are a dozen projects, each with its own work and its own exit. A
  // visitor sees them in a shuffled order with no repeats until all twelve have
  // played. Plays once per browser session so returning visitors aren't held up.
  // Preview one with ?intro=1 … ?intro=12 in the address bar.
  //
  // kind: list (rows of text; marker says what finishing a row looks like:
  //   check = tick the box, play = start the track, bar = fill the progress bar,
  //   number / none = just the text), pixels (pixel art painted cell by cell),
  //   code (an editor the agents write in, taking turns line by line, then run),
  //   cnn (a leaf-image classifier the agents wire up layer by layer, then run),
  //   llm (a language model picking a sentence's next word, one token at a time),
  //   litho (a stepper exposing a wafer die by die, then develop and etch),
  //   train (a loss chart, train and validation curves growing epoch by epoch),
  //   mines (a game of minesweeper, the agents taking turns on the last columns),
  //   or chess (a quick game, one agent a side, ending in mate).
  // exit: right, left, down, up, fold, minimize or close.
  const PIXEL_COLORS = { '#': '#f87171', G: '#4ade80', g: '#15803d', Y: '#fbbf24' };
  const INTROS = [
    { file: 'recipes / chicken-adobo.md', title: 'Chicken Adobo', kind: 'list', marker: 'number', exit: 'right',
      rows: ['marinate in soy sauce and vinegar', 'sear with garlic and bay leaves', 'simmer for 40 minutes'] },
    { file: 'ml / tiny-lm.ipynb', title: 'Next Token', kind: 'llm', exit: 'left',
      prompt: ['The', ' pod', ' said', ':', ' glory'],
      steps: [[[' to', 88], [' for', 9], [' and', 3]],
              [[' mankind', 93], [' pods', 5], [' cats', 2]]] },
    { file: 'drafts / haiku.txt', title: 'Haiku #12', kind: 'list', marker: 'none', exit: 'fold',
      rows: ['morning fog lifts slow', 'Makiling wakes in green light', 'the cursor blinks on'] },
    { file: 'pod-042 / maintenance.log', title: 'Maintenance Log', kind: 'list', marker: 'none', mono: true, exit: 'down',
      rows: ['[ok] arm servos calibrated', '[ok] fan dust cleared', '[..] firmware 4.2.1'] },
    { file: 'art / pixel-heart.png', title: 'Pixel Heart', kind: 'pixels', exit: 'minimize',
      art: ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'] },
    { file: 'fab / litho-run.recipe', title: 'Photolithography', kind: 'litho', exit: 'up', size: 6, left: 6 },
    { file: 'break-time / chess.pgn', title: 'Chess', kind: 'chess', exit: 'close',
      // After 1. e4 e5 2. Bc4 Nc6. Upper case is white.
      board: ['r.bqkbnr', 'pppp.ppp', '..n.....', '....p...', '..B.P...', '........', 'PPPP.PPP', 'RNBQK.NR'],
      moves: [['d1', 'h5', '3. Qh5'], ['g8', 'f6', 'Nf6??'], ['h5', 'f7', '4. Qxf7#']] },
    { file: 'side-quests / snake.py', title: 'snake.py', kind: 'code', exit: 'left',
      run: ['$ python snake.py --test', '✓ 3 tests passed'],
      code: [
        'def move(snake, step):',
        '    head = snake[0] + step',
        '    if head in snake:',
        '        return "game over"',
        '    snake.insert(0, head)',
        '    snake.pop()',
      ] },
    { file: 'ml / dipterocarp-v2.ipynb', title: 'Training Run', kind: 'train', exit: 'minimize', epochs: 20, start: 10 },
    { file: 'ml / leaf-cnn.ipynb', title: 'Leaf Classifier', kind: 'cnn', exit: 'fold',
      leaf: ['..GG..', '.GGGG.', 'GGgGGG', '.GgGG.', '..gG..', '..g...'],
      layers: [['conv', 34, 34], ['conv', 26, 26], ['pool', 18, 18], ['dense', 8, 40]],
      predict: [['Shorea contorta', 94], ['Hopea plagata', 4], ['Dipterocarpus grandiflorus', 2]] },
    { file: 'bunker / pod_jokes.js', title: 'pod_jokes.js', kind: 'code', exit: 'up',
      run: ['$ node pod_jokes.js', '✓ 2 jokes delivered'],
      code: [
        'const jokes = await pod.jokes();',
        'for (const joke of jokes) {',
        '  if (joke.funny > 0.8) {',
        '    say(joke.text);',
        '  }',
        '}',
      ] },
    { file: 'break-time / mines.exe', title: 'Minesweeper', kind: 'mines', exit: 'close', left: 11,
      grid: ['....*.....',
             '......*...',
             '.*........',
             '......**..',
             '..*......*',
             '.......*..'] },
  ];

  // Which intro plays is decided before the loading screen, in js/intros.js,
  // so the boot log can foreshadow it (none, if one was already seen this session).
  async function sideProject() {
    const intro = INTROS.find(x => x.file === window.SIDE_PROJECT?.file);
    if (!intro) return;
    const team = role => AGENTS.filter(a => a.role === role);
    const [pod] = team('lead'), [writer] = team('writer'), [button] = team('button'), [liner] = team('line');
    const [typist] = team('typist');
    // No name twice in the scene: a panel builder who shares a name with
    // someone already here (A2 is on the checkboxes) sits this one out.
    const others = [pod, writer, button, liner, typist];
    const [mover, mover2] = team('card').filter(a => !others.some(b => b?.name === a.name));
    if (!pod || !mover || !writer) return;

    const win = document.createElement('div');
    win.className = 'decoy';
    win.setAttribute('aria-hidden', 'true');
    win.style.top = `${scrollY + innerHeight / 2}px`;
    win.innerHTML = `
      <div class="decoy-bar"><i></i><i></i><i></i><span>${intro.file}</span></div>
      <h3>${intro.title}</h3>
      <div class="decoy-rule"></div>
      ${{ pixels: pixelsHTML, code: codeHTML, cnn: cnnHTML, llm: llmHTML, litho: lithoHTML, train: trainHTML, mines: minesHTML, chess: chessHTML }[intro.kind]?.(intro) ?? listHTML(intro)}`;
    document.body.appendChild(win);

    // Run a job on a specific agent outside the job board, then let it go idle.
    const work = async (a, fn) => {
      if (!a) return;
      a.busy = true; wake(a);
      try { await fn(a); } finally {
        a.busy = false;
        a.idleTimer = setTimeout(() => { if (!a.busy) a.el.classList.add('idle'); }, 1200);
      }
    };
    const place = (a, x, y) => {
      if (!a) return;
      wake(a);
      // Never so far right that its name tag runs off the screen (on a phone,
      // the window's right edge is close to the screen's).
      x = Math.min(x, sx(a) + document.documentElement.clientWidth - a.el.offsetWidth - 4);
      a.x = x; a.y = y;
      a.el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const at = (el, fx, fy) => { const r = pageRect(el, pod); return [r.x + r.w * fx, r.y + r.h * fy]; };
    const ctx = {
      intro, win, work, place, at, pod, writer, button, liner, mover, mover2,
      typer: typist || writer,
      title: win.querySelector('h3'), rule: win.querySelector('.decoy-rule'),
    };

    // The onlookers: Pod 042 by the title, the line agent on the rule, the
    // panel builders at the window's corners (ready to move it later).
    place(pod, ...at(ctx.title, 1, 0.6));
    place(liner,  ...at(ctx.rule, 0.85, 0));
    place(mover,  ...at(win, 0.92, 0.04));
    place(mover2, ...at(win, 0.1, 0.98));

    // 1. Caught in the act: the project is half done when the loader lifts.
    await ({ pixels: playPixels, code: playCode, cnn: playCnn, llm: playLlm, litho: playLitho, train: playTrain, mines: playMines, chess: playChess }[intro.kind] || playList)(ctx);

    // 2. Someone's here! Pod 042 spots the visitor first, then the rest of the
    //    crew notices one after another: a jump and a mark in each agent's own
    //    color, with a double take from a few of them.
    const crew  = [...new Set([pod, ctx.typer, button, writer, liner, mover, mover2])].filter(Boolean);
    const MARKS = ['!?', '!!', '!', '?!', '!', '!!', '!'];
    await sleep(350);
    const pops = [];
    for (const [i, a] of crew.entries()) {
      pops.push(react(a, MARKS[i % MARKS.length], i % 3 === 1));
      await sleep(110 + Math.random() * 90);
    }
    const marks = await Promise.all(pops);
    await sleep(800);
    marks.forEach(clearMark);

    // 3. Pod 042 reports it, stashes the project, and a new job comes in.
    await sleep(150);
    const ping = document.createElement('div');
    ping.className = 'decoy-ping';
    ping.style.cssText = `--agent:${pod.color};left:${pod.x}px;top:${pod.y + 26}px`;
    stage.appendChild(ping);
    for (const [k, line] of ['visitor detected', `stashing ${intro.file.split(' / ').pop()}…`, 'new job: portfolio.build'].entries()) {
      ping.textContent = line;
      // Keep the bubble on screen: under Pod 042 if it fits, else pulled in
      // from the right edge (on a phone, Pod 042 sits near it).
      const edge = sx(pod) + document.documentElement.clientWidth - 8;
      ping.style.left = `${Math.max(sx(pod) + 8, Math.min(pod.x, edge - ping.offsetWidth))}px`;
      if (k === 2) window.sfx?.play('select');
      await sleep(k === 2 ? 900 : 650);
    }
    ping.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(() => ping.remove());

    // 4. Out of the way it goes.
    await EXITS[intro.exit](ctx);
    win.remove();
    // Whoever was just standing around fades out until the real build needs them.
    AGENTS.forEach(a => { if (!a.busy) a.idleTimer = setTimeout(() => { if (!a.busy) a.el.classList.add('idle'); }, 600); });
  }

  // ── The projects' bodies ──
  function listHTML(intro) {
    const marker = (m, i) => ({
      check:  '<button></button>',
      play:   '<b class="decoy-play">▶</b>',
      number: `<b class="decoy-num">${i + 1}.</b>`,
    })[m] || '';
    const bar = intro.marker === 'bar' ? '<div class="decoy-meter"><i></i></div>' : '';
    return `<ul class="m-${intro.marker}${intro.mono ? ' mono' : ''}">
      ${intro.rows.map((r, i) => `<li>${marker(intro.marker, i)}<span>${r}</span>${bar}</li>`).join('')}
    </ul>`;
  }

  function pixelsHTML(intro) {
    const cols = intro.art[0].length;
    const cells = intro.art.join('').split('')
      .map(ch => `<i${ch === '.' ? '' : ` data-c="${PIXEL_COLORS[ch]}"`}></i>`).join('');
    return `<div class="decoy-pixels" style="--cols:${cols}">${cells}</div>`;
  }

  // A list: the first row is finished, one agent is halfway through typing the
  // second, another is building the third, and one is about to finish row two.
  async function playList({ intro, win, work, place, at, typer, writer, button }) {
    const rows  = [...win.querySelectorAll('li')];
    const items = rows.map(r => r.querySelector('span'));
    const fill  = r => r.querySelector('.decoy-meter i');
    rows[0].classList.add('done');
    if (intro.marker === 'bar') { fill(rows[0]).style.width = '100%'; fill(rows[1]).style.width = '38%'; }

    items[2].classList.add('bp');
    items[1].classList.add('bp'); // hideText only splits text that belongs to a hidden piece
    const parts = hideText(items[1]);
    show(items[1]);
    const half = Math.ceil(parts[0].text.length / 2);
    parts[0].typed.data = parts[0].text.slice(0, half);
    parts[0].ghost.firstChild.data = parts[0].text.slice(half);

    const markerOf = r => r.querySelector('button, .decoy-play, .decoy-num') || r.querySelector('span');
    if (intro.marker === 'bar') place(button, ...at(fill(rows[1]), 1, 0.5));
    else place(button, ...at(markerOf(rows[0]), 0.5, 0.5));
    place(writer === typer ? null : writer, ...at(rows[2], 0.3, 0.5));
    const spot = parts[0].ghost.getClientRects()[0];
    if (spot) placeCaret(typer, spot.left + sx(typer), spot.top + sy(typer), spot.height);

    // Finishing row two, the marker's way: tick, play, or fill the bar.
    const finishRow = async a => {
      if (intro.marker === 'bar') {
        const track = fill(rows[1]).parentElement, r = pageRect(track, a);
        await Promise.all([
          fill(rows[1]).animate([{ width: '38%' }, { width: '100%' }], { duration: 1700, easing: 'ease-in-out', fill: 'forwards' }).finished,
          slideTo(a, r.x + r.w, a.y, 1700),
        ]);
        return;
      }
      await sleep(500);
      const r = pageRect(markerOf(rows[1]), a);
      await moveTo(a, r.x + r.w / 2, r.y + r.h / 2, 350);
    };

    // Let them keep going for a beat once the screen is open.
    await sleep(450);
    await Promise.all([
      work(typer, a => typeIn(a, items[1], parts)),
      writer !== typer && work(writer, a => build(a, items[2])),
      work(button, finishRow),
    ]);
    if (writer === typer) show(items[2]);
    rows[1].classList.add('done');
  }

  // Pixel art: about half painted; the rest gets painted cell by cell by three
  // agents taking turns down the picture.
  async function playPixels({ win, work, place, at, typer, writer, button }) {
    const cells = [...win.querySelectorAll('.decoy-pixels i[data-c]')];
    const paint = c => { c.style.background = c.dataset.c; };
    const split = Math.ceil(cells.length * 0.5);
    cells.slice(0, split).forEach(paint);
    const todo = cells.slice(split);
    const painters = [...new Set([typer, button, writer])].filter(Boolean);
    painters.forEach((a, k) => todo[k] && place(a, ...at(todo[k], 0.5, 0.5)));

    await sleep(450);
    await Promise.all(painters.map((p, k) => work(p, async a => {
      for (const c of todo.filter((_, i) => i % painters.length === k)) {
        const r = pageRect(c, a);
        await moveTo(a, r.x + r.w / 2, r.y + r.h / 2, 120);
        paint(c);
        c.animate([{ transform: 'scale(.3)' }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.3,1.6,.5,1)' });
        await sleep(60);
      }
    })));
  }

  // A code editor: line numbers and syntax colors. The first lines are written;
  // one agent is halfway through the next, and the others take the lines after
  // it in turn, each starting as the line above is finished. Then it runs.
  const TOKENS = /("[^"]*"|'[^']*')|\b(def|if|in|return|const|let|await|for|of|function|import|from|else)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const highlight = line => esc(line).replace(TOKENS, (m, str, kw, num, fn) =>
    `<span class="${str ? 's' : kw ? 'k' : num ? 'n' : 'f'}">${m}</span>`);

  function codeHTML(intro) {
    return `<ol class="decoy-code">
      ${intro.code.map((l, i) => `<li><b>${i + 1}</b><code>${highlight(l)}</code></li>`).join('')}
    </ol>
    <p class="decoy-status" style="opacity:0">${intro.run[0]}<span class="ok"></span></p>`;
  }

  async function playCode({ intro, win, work, place, at, typer, writer, button }) {
    const lines = [...win.querySelectorAll('.decoy-code code')];
    const first = Math.ceil(lines.length / 2) - 1; // the line being typed when we arrive
    const later = lines.slice(first + 1);
    // Hide what isn't written yet: the line in progress (half of it) and the rest.
    const parts = lines.slice(first).map(l => {
      l.classList.add('bp');
      const p = hideText(l);
      show(l);
      return p;
    });
    let half = Math.ceil(parts[0].reduce((n, p) => n + p.text.length, 0) / 2);
    for (const p of parts[0]) {
      const take = Math.min(half, left(p));
      typeMore(p, take);
      half -= take;
      if (!left(p)) p.ghost.remove();
    }

    // Whoever is on the current line types it; the next lines go round the others.
    const coders = [...new Set([typer, writer, button])].filter(Boolean);
    const spot = parts[0].find(p => p.ghost.isConnected)?.ghost.getClientRects()[0];
    if (spot) placeCaret(typer, spot.left + sx(typer), spot.top + sy(typer), spot.height);
    coders.slice(1).forEach((a, k) => later[k] && place(a, ...at(later[k], 0, 0.5)));

    await sleep(450);
    for (const [i, line] of [lines[first], ...later].entries()) {
      const a = coders[i % coders.length];
      await work(a, c => typeIn(c, line, parts[i]));
    }

    // Run it.
    const status = win.querySelector('.decoy-status');
    status.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
    await sleep(600);
    status.querySelector('.ok').textContent = `   ${intro.run[1]}`;
    window.sfx?.play('select');
    await sleep(400);
  }

  // A small CNN: a leaf image feeds a row of feature-map layers, then a list of
  // predictions. The first layer is wired; agents wire the rest left to right
  // (each lights up as it connects), then a forward pass runs through the net
  // and the prediction bars fill.
  function cnnHTML(intro) {
    const leaf = intro.leaf.join('').split('')
      .map(ch => `<i${ch === '.' ? '' : ` style="background:${PIXEL_COLORS[ch]}"`}></i>`).join('');
    const layers = intro.layers
      .map(([label, w, h]) => `<div class="cnn-layer${label === 'dense' ? ' dense' : ''}" data-label="${label}" style="--w:${w}px;--h:${h}px"></div>`).join('');
    return `<div class="cnn-net"><div class="cnn-input" style="--cols:${intro.leaf[0].length}">${leaf}</div>${layers}</div>
      <ul class="cnn-out">
        ${intro.predict.map(([name]) => `<li><span>${name}</span><em>0%</em><div class="decoy-meter"><i></i></div></li>`).join('')}
      </ul>`;
  }

  async function playCnn({ intro, win, work, place, at, typer, writer, button }) {
    const layers = [...win.querySelectorAll('.cnn-layer')];
    const rows = [...win.querySelectorAll('.cnn-out li')];
    layers[0].dataset.on = '';
    const todo = layers.slice(1);
    const wirers = [...new Set([typer, writer, button])].filter(Boolean);
    wirers.forEach((a, k) => todo[k] && place(a, ...at(todo[k], 0.5, 1.6)));

    await sleep(450);
    // The net is wired left to right, the wirers taking the layers in turn.
    for (const [k, layer] of todo.entries()) {
      await work(wirers[k % wirers.length], async a => {
        const r = pageRect(layer, a);
        await moveTo(a, r.x + r.w / 2, r.y + r.h / 2, 480);
        press(a, [1, 0.85, 1], { duration: 220 });
        layer.dataset.on = '';
        layer.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 400, easing: 'ease-out' });
        await sleep(280);
      });
    }

    // Forward pass: the image, then each layer, flashes in turn.
    for (const el of [win.querySelector('.cnn-input'), ...layers]) {
      el.animate([{ filter: 'none' }, { filter: 'brightness(2.4)' }, { filter: 'none' }], { duration: 320 });
      await sleep(150);
    }

    // The predictions come in, the top one pointed out.
    const top = wirers[0];
    const r0 = pageRect(rows[0].querySelector('em'), top);
    work(top, a => moveTo(a, r0.x + r0.w + 6, r0.y + r0.h / 2, 500));
    await Promise.all(rows.map((row, i) => fillBar(row, intro.predict[i][1])));
    await sleep(500);
  }

  // Count a row's percentage (its <em>) and meter up to pct, easing out.
  function fillBar(row, pct, ms = 900) {
    const em = row.querySelector('em'), bar = row.querySelector('.decoy-meter i');
    const t0 = clock();
    return new Promise(done => {
      const tick = now => {
        now = clock();
        const t = Math.min(1, (now - t0) / ms), eased = 1 - (1 - t) ** 3;
        em.textContent = `${Math.round(pct * eased)}%`;
        bar.style.width = `${pct * eased}%`;
        if (t < 1) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
  }

  // How an LLM writes: the sentence so far, as tokens, goes through the model
  // (embed, attention, MLP, softmax light up in turn), out come the likeliest
  // next tokens with their odds, and an agent picks the top one and adds it to
  // the sentence. Then again, with the longer sentence, until it's done.
  const chip = tok => `<span class="llm-tok">${esc(tok).replace(/ /g, '&nbsp;')}</span>`;
  function llmHTML(intro) {
    return `<div class="llm-seq">${intro.prompt.map(chip).join('')}</div>
      <div class="llm-stack">${['embed', 'attention', 'mlp', 'softmax'].map(s => `<span>${s}</span>`).join('<b>→</b>')}</div>
      <ul class="cnn-out llm-next">
        ${intro.steps[0].map(() => `<li><span></span><em>0%</em><div class="decoy-meter"><i></i></div></li>`).join('')}
      </ul>`;
  }

  async function playLlm({ intro, win, work, place, at, typer, writer, button }) {
    const seq = win.querySelector('.llm-seq'), stages = [...win.querySelectorAll('.llm-stack span')];
    const rows = [...win.querySelectorAll('.llm-next li')];
    const runner = writer || typer, picker = button || typer;
    place(runner, ...at(stages[0], 0.5, 1.8));
    place(picker, ...at(rows[0], 1, 0.5));
    await sleep(400);
    for (const step of intro.steps) {
      // Forward pass: the runner walks the stages, each lighting up as it passes.
      rows.forEach(r => { r.style.opacity = '0.35'; });
      await work(runner, async a => {
        for (const s of stages) {
          const r = pageRect(s, a);
          await moveTo(a, r.x + r.w / 2, r.y + r.h + 6, 130);
          s.animate([{ color: '#e2e8f0', background: 'rgba(96,165,250,.35)' }, { color: '', background: '' }], { duration: 400 });
        }
      });
      // Out come the odds for the next token.
      rows.forEach((r, i) => { r.style.opacity = ''; r.querySelector('span').textContent = step[i][0]; });
      await Promise.all(rows.map((r, i) => fillBar(r, step[i][1], 450)));
      // The picker takes the top one and adds it to the sentence.
      await work(picker, async a => {
        const r = pageRect(rows[0].querySelector('span'), a);
        await moveTo(a, r.x + 10, r.y + r.h / 2, 220);
        press(a, [1, 0.85, 1], { duration: 200 });
        seq.insertAdjacentHTML('beforeend', chip(step[0][0]));
        const tok = seq.lastElementChild;
        tok.dataset.new = '';
        tok.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
        const t = pageRect(tok, a);
        await moveTo(a, t.x + t.w + 4, t.y + t.h / 2, 220);
      });
      await sleep(150);
    }
    await sleep(400);
  }

  // Photolithography: a wafer of dies, coated in photoresist. A stepper agent
  // carries the mask (reticle) from die to die, and each one flashes UV and
  // takes the circuit pattern; most are done when we arrive. Then the wafer
  // is developed and etched, the process steps ticked off beside it.
  const LITHO_STEPS = ['spin-coat resist', 'align mask', 'expose UV', 'develop', 'etch'];
  function lithoHTML({ size }) {
    const mid = (size - 1) / 2;
    const dies = Array.from({ length: size * size }, (_, k) => {
      const r = Math.floor(k / size), c = k % size;
      return Math.hypot(r - mid, c - mid) <= mid + 0.35 ? '<i data-die></i>' : '<i></i>';
    }).join('');
    return `<div class="litho">
        <div class="litho-wafer" style="--n:${size}">${dies}</div>
        <ul class="litho-steps">${LITHO_STEPS.map(t => `<li>${t}</li>`).join('')}</ul>
      </div>
      <p class="litho-read">dies exposed <b>0</b>/<span></span></p>`;
  }

  async function playLitho({ intro, win, work, place, at, typer, writer, button }) {
    const dies = [...win.querySelectorAll('.litho-wafer i[data-die]')];
    const steps = [...win.querySelectorAll('.litho-steps li')];
    const wafer = win.querySelector('.litho-wafer');
    const [count, total] = win.querySelectorAll('.litho-read b, .litho-read span');
    total.textContent = dies.length;
    let exposed = 0;
    const expose = die => { die.dataset.exposed = ''; count.textContent = ++exposed; };
    steps.slice(0, 2).forEach(li => { li.dataset.done = ''; });
    steps[2].dataset.now = '';
    const todo = dies.slice(-intro.left);
    dies.slice(0, -intro.left).forEach(expose);

    const stepper = typer, ticker = button || writer;
    // The stepper holds the mask: a small reticle carried in its cursor.
    const reticle = document.createElement('div');
    reticle.className = 'litho-reticle';
    stepper.el.prepend(reticle);
    place(stepper, ...at(todo[0], 0.5, 0.5));
    place(ticker, ...at(steps[2], 1.05, 0.5));
    if (writer !== ticker) place(writer, ...at(win, 0.96, 0.82));
    await sleep(400);

    const tick = (k, a) => work(a, async b => {
      const r = pageRect(steps[k], b);
      await moveTo(b, r.x - 8, r.y + r.h / 2, 300);
      press(b, [1, 0.85, 1], { duration: 160 });
      delete steps[k].dataset.now;
      steps[k].dataset.done = '';
      if (steps[k + 1]) steps[k + 1].dataset.now = '';
    });

    // Step and repeat: the mask over each die, a flash of UV, the pattern in.
    await work(stepper, async a => {
      for (const die of todo) {
        const r = pageRect(die, a);
        await moveTo(a, r.x + r.w / 2, r.y + r.h / 2, 260);
        await sleep(90);
        die.animate([{ boxShadow: '0 0 14px 4px #a78bfa', background: '#ede9fe' }, { boxShadow: 'none' }], { duration: 380, easing: 'ease-out' });
        expose(die);
        await sleep(130);
      }
      reticle.remove();
      const w = pageRect(wafer, a);
      await moveTo(a, w.x + w.w + 12, w.y + 10, 300);
    });
    await tick(2, ticker);

    // Develop: the unexposed resist washes away; etch: the pattern is cut in.
    for (const [k, stage] of [[3, 'developed'], [4, 'etched']]) {
      wafer.dataset.stage = stage;
      wafer.animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], { duration: 450 });
      await sleep(250);
      await tick(k, ticker);
    }
    await sleep(400);
  }

  // A training run: train and validation loss plotted per epoch. Some epochs are
  // in when we arrive; then each epoch adds a point to both curves (validation
  // levels off a little above training, as it does), with one agent riding each
  // curve's tip and a third pushing the epoch bar along.
  const CHART_W = 300, CHART_H = 120, CHART_PAD = 6;
  const lossAt = e => ({
    train: 0.05 + 0.85 * Math.exp(-e / 4.5) + 0.02 * Math.sin(e * 2.1),
    val:   0.13 + 0.80 * Math.exp(-e / 5.5) + 0.025 * Math.sin(e * 1.7 + 1),
  });
  const plot = (e, loss, epochs) => [CHART_PAD + (CHART_W - 2 * CHART_PAD) * (e - 1) / (epochs - 1), CHART_PAD + (CHART_H - 2 * CHART_PAD) * (1 - loss)];

  function trainHTML({ epochs }) {
    const grid = [0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${CHART_W}" y1="${CHART_H * f}" y2="${CHART_H * f}"/>`).join('');
    return `<div class="decoy-train"><div class="train-legend"><span class="t">train</span><span class="v">val</span></div>
      <svg class="train-chart" viewBox="0 0 ${CHART_W} ${CHART_H}">
        <g class="grid">${grid}</g>
        <polyline class="t" points=""/><polyline class="v" points=""/>
        <circle class="t" r="3"/><circle class="v" r="3"/>
      </svg>
      <p class="train-read">epoch <b>0</b>/${epochs} · loss <b class="t">–</b> · val <b class="v">–</b></p>
      <div class="decoy-meter train-bar"><i></i></div></div>`;
  }

  async function playTrain({ intro, win, work, place, at, typer, writer, button }) {
    const { epochs } = intro;
    const [lineT, lineV] = win.querySelectorAll('polyline'), [dotT, dotV] = win.querySelectorAll('circle');
    const [num, readT, readV] = win.querySelectorAll('.train-read b');
    const bar = win.querySelector('.train-bar i');
    const pts = { t: [], v: [] };
    const step = e => {
      const l = lossAt(e);
      pts.t.push(plot(e, l.train, epochs)); pts.v.push(plot(e, l.val, epochs));
      lineT.setAttribute('points', pts.t.join(' ')); lineV.setAttribute('points', pts.v.join(' '));
      dotT.setAttribute('cx', pts.t.at(-1)[0]); dotT.setAttribute('cy', pts.t.at(-1)[1]);
      dotV.setAttribute('cx', pts.v.at(-1)[0]); dotV.setAttribute('cy', pts.v.at(-1)[1]);
      num.textContent = e; readT.textContent = l.train.toFixed(3); readV.textContent = l.val.toFixed(3);
      bar.style.width = `${100 * e / epochs}%`;
    };
    for (let e = 1; e <= intro.start; e++) step(e);

    const riders = [[typer, dotT], [writer, dotV]].filter(([a]) => a);
    const tip = (a, dot) => { const r = pageRect(dot, a); return [r.x + r.w / 2 + 4, r.y + r.h / 2 + 4]; };
    riders.forEach(([a, dot]) => place(a, ...tip(a, dot)));
    place(button, ...at(bar.parentElement, intro.start / epochs, 0.5));
    await sleep(450);

    for (let e = intro.start + 1; e <= epochs; e++) {
      step(e);
      await Promise.all([
        ...riders.map(([a, dot]) => work(a, b => moveTo(b, ...tip(b, dot), 220))),
        work(button, b => { const r = pageRect(bar.parentElement, b); return moveTo(b, r.x + r.w * e / epochs, r.y + r.h / 2, 220); }),
      ]);
      await sleep(80);
    }
    // Done: the final point pulses.
    [dotT, dotV].forEach(d => d.animate([{ r: 3 }, { r: 6 }, { r: 3 }], { duration: 500 }));
    await sleep(700);
  }

  // Minesweeper, on a break. The board is swept left to right; most of it is
  // done when we arrive (its mines already flagged). The agents take turns on
  // the last cells in the same order: a safe cell opens to show how many mines
  // touch it, a mine gets a flag, and the counter runs down to "cleared".
  const MINE_COLORS = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fbbf24'];
  function minesHTML({ grid }) {
    const cols = grid[0].length;
    return `<div class="decoy-mines" style="--cols:${cols}">${'<i></i>'.repeat(cols * grid.length)}</div>
      <p class="mines-status">mines left <b>0</b></p>`;
  }

  async function playMines({ intro, win, work, place, at, typer, writer, button }) {
    const { grid } = intro, rows = grid.length, cols = grid[0].length;
    const cells = [...win.querySelectorAll('.decoy-mines i')];
    const mine = (r, c) => grid[r]?.[c] === '*';
    const near = (r, c) => [-1, 0, 1].flatMap(dr => [-1, 0, 1].map(dc => mine(r + dr, c + dc) ? 1 : 0))
      .reduce((n, m) => n + m, 0);
    const count = win.querySelector('.mines-status b');
    let flagsLeft = grid.join('').split('*').length - 1;
    count.textContent = flagsLeft;

    const open = (k, animate = true) => {
      const r = k % rows, c = Math.floor(k / rows), cell = cells[r * cols + c];
      if (mine(r, c)) {
        cell.dataset.flag = '';
        cell.textContent = '⚑';
        count.textContent = --flagsLeft;
      } else {
        cell.dataset.open = '';
        const n = near(r, c);
        if (n) { cell.textContent = n; cell.style.color = MINE_COLORS[n]; }
      }
      if (animate) cell.animate([{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      return cell;
    };
    // Swept column by column: the first ones are done, the last `left` are the agents'.
    const order = Array.from({ length: rows * cols }, (_, k) => k);
    const todo = order.slice(-intro.left);
    order.slice(0, -intro.left).forEach(k => open(k, false));

    const players = [...new Set([typer, button, writer])].filter(Boolean);
    const cellOf = k => cells[(k % rows) * cols + Math.floor(k / rows)];
    players.forEach((a, j) => todo[j] !== undefined && place(a, ...at(cellOf(todo[j]), 0.5, 0.5)));
    await sleep(400);

    // Each player works its own share of the cells, all at once. Before each
    // click it hovers near the cell, drifting a little as if thinking it over,
    // then commits (no quick darts from cell to cell).
    const jitter = n => (Math.random() * 2 - 1) * n;
    await Promise.all(players.map((p, j) => work(p, async a => {
      await sleep(j * 260);
      for (const k of todo.filter((_, i) => i % players.length === j)) {
        const r = pageRect(cellOf(k), a), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        await moveTo(a, cx + jitter(16), cy + jitter(12), 340);
        await moveTo(a, cx + jitter(8), cy + jitter(6), 220 + Math.random() * 200);
        await moveTo(a, cx, cy, 150);
        press(a, [1, 0.85, 1], { duration: 160 });
        open(k);
        await sleep(120 + Math.random() * 120);
      }
    })));
    const status = win.querySelector('.mines-status');
    status.innerHTML = 'cleared <b class="ok">✓</b>';
    status.animate([{ transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 300 });
    await sleep(800);
  }

  // Chess, on a break: two agents finish a game, one a side. Each move the agent
  // goes to the piece, picks it up, and carries it to its square (taking
  // whatever is there); the moves are written down below, ending in mate.
  // (︎ asks for the plain glyph, so the pawn doesn't turn into an emoji.)
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const squareAt = sq => (8 - +sq[1]) * 8 + (sq.charCodeAt(0) - 97);
  function chessHTML({ board }) {
    const cells = board.join('').split('').map((ch, k) => {
      const dark = (Math.floor(k / 8) + k) % 2;
      const piece = ch === '.' ? '' : `<span data-side="${ch === ch.toUpperCase() ? 'w' : 'b'}">${GLYPH[ch.toLowerCase()]}︎</span>`;
      return `<i${dark ? ' data-dark' : ''}>${piece}</i>`;
    }).join('');
    return `<div class="decoy-chess">${cells}</div><p class="chess-moves">1. e4 e5 2. Bc4 Nc6 <span></span></p>`;
  }

  async function playChess({ intro, win, work, place, at, typer, writer, button }) {
    const squares = [...win.querySelectorAll('.decoy-chess i')];
    const log = win.querySelector('.chess-moves span');
    const white = typer, black = writer !== typer ? writer : button || typer;
    place(white, ...at(squares[squareAt(intro.moves[0][0])], 0.5, 0.5));
    place(black, ...at(squares[squareAt('h8')], 1.7, 0.5));
    await sleep(450);

    for (const [k, [from, to, note]] of intro.moves.entries()) {
      await work(k % 2 ? black : white, async a => {
        const src = squares[squareAt(from)], dst = squares[squareAt(to)], piece = src.firstElementChild;
        const s = pageRect(src, a), d = pageRect(dst, a);
        await moveTo(a, s.x + s.w / 2, s.y + s.h / 2, 380);
        const grip = press(a, [1, 0.85], { duration: 120, fill: 'forwards' });
        // The piece is held: it goes into the cursor itself, centred on the tip
        // and under the arrow, so it moves with the agent exactly. (Out of the
        // board it loses the board's styles, so it takes its look along inline.)
        const look = getComputedStyle(piece);
        piece.style.cssText = `position:absolute;left:0;top:0;transform:translate(-50%,-50%) scale(1.15);
          color:${look.color};text-shadow:${look.textShadow};font-size:${look.fontSize};line-height:1;pointer-events:none`;
        a.el.prepend(piece);
        await moveTo(a, d.x + d.w / 2, d.y + d.h / 2, 600);
        const taken = dst.firstElementChild;
        if (taken) taken.remove();
        dst.appendChild(piece);
        piece.style.cssText = '';
        grip.cancel();
        press(a, [0.85, 1], { duration: 120 });
        squares.forEach(q => delete q.dataset.last);
        src.dataset.last = dst.dataset.last = '';
        log.textContent += (k ? ' ' : '') + note;
        // Step off the board, so its name tag doesn't hide the pieces.
        const b = pageRect(win.querySelector('.decoy-chess'), a);
        await moveTo(a, b.x + b.w + 10, k % 2 ? b.y + 12 : b.y + b.h - 12, 280);
      });
      await sleep(150);
    }
    // Mate: the black king goes red, and the scoresheet says so.
    const king = squares.find(q => q.textContent.startsWith('♚') && q.firstElementChild?.dataset.side === 'b');
    king.dataset.mated = '';
    king.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { duration: 500 });
    log.insertAdjacentHTML('beforeend', ' <b class="ok">checkmate</b>');
    await sleep(900);
  }

  // ── The exits ──
  const WIN_AT = 'translate(-50%, -50%)';
  const EXITS = {
    right: ctx => shove(ctx, 1),
    left:  ctx => shove(ctx, -1),

    // Two agents grab the top edge and drag the window down off the screen.
    async down({ win, work, mover, mover2, pod }) {
      const b = pageRect(win, mover), crew = [mover, mover2 || pod];
      await Promise.all(crew.map((a, i) => work(a, () => moveTo(a, b.x + b.w * (i ? 0.7 : 0.3), b.y - 4, 450))));
      const dist = innerHeight - (b.y - scrollY) + 60;
      await Promise.all([
        win.animate([{ transform: WIN_AT }, { transform: `translate(-50%, calc(-50% + ${dist}px)) rotate(-3deg)` }],
          { duration: 750, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished,
        ...crew.map(a => work(a, () => slideTo(a, a.x, scrollY + innerHeight - 30, 600))),
      ]);
    },

    // Two agents get under the bottom edge, crouch, and toss it up and away.
    async up({ win, work, mover, mover2, pod }) {
      const b = pageRect(win, mover), crew = [mover, mover2 || pod];
      const under = b.y + b.h + 6;
      await Promise.all(crew.map((a, i) => work(a, () => moveTo(a, b.x + b.w * (i ? 0.75 : 0.25), under, 450))));
      await Promise.all(crew.map(a => work(a, () => moveTo(a, a.x, under + 10, 160))));
      const dist = (b.y - scrollY) + b.h + 80;
      await Promise.all([
        win.animate([{ transform: WIN_AT }, { transform: `translate(-50%, calc(-50% - ${dist}px)) rotate(-10deg)` }],
          { duration: 650, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).finished,
        ...crew.map(a => work(a, () => moveTo(a, a.x, under - 40, 300))),
      ]);
    },

    // The line agent grabs the bottom edge and rolls the window up like a blind.
    async fold({ win, work, liner, pod }) {
      const a0 = liner || pod, b = pageRect(win, a0);
      await work(a0, a => moveTo(a, b.x + b.w / 2, b.y + b.h, 450));
      win.style.transformOrigin = 'top center';
      await Promise.all([
        win.animate([{ transform: `${WIN_AT} scaleY(1)`, opacity: 1 }, { transform: `${WIN_AT} scaleY(0)`, opacity: 0.4 }],
          { duration: 650, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' }).finished,
        work(a0, a => slideTo(a, a.x, b.y, 650)),
      ]);
    },

    // Pod 042 clicks the window's middle (yellow) dot: it shrinks into the corner.
    async minimize(ctx) {
      const { win, pod } = ctx;
      await clickDot(ctx, win.querySelectorAll('.decoy-bar i')[1], '#fbbf24');
      const r = win.getBoundingClientRect();
      const dx = innerWidth - 40 - (r.left + r.width / 2), dy = innerHeight - 30 - (r.top + r.height / 2);
      await win.animate([
        { transform: WIN_AT, opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.06)`, opacity: 0 },
      ], { duration: 600, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished;
    },

    // Pod 042 clicks the window's first (red) dot: it pops away in a burst.
    async close(ctx) {
      const { win, pod } = ctx;
      await clickDot(ctx, win.querySelectorAll('.decoy-bar i')[0], '#f87171');
      const r = pageRect(win, pod);
      await win.animate([
        { transform: `${WIN_AT} scale(1)`, opacity: 1 },
        { transform: `${WIN_AT} scale(1.04)`, opacity: 1, offset: 0.3 },
        { transform: `${WIN_AT} scale(.6)`, opacity: 0 },
      ], { duration: 360, easing: 'ease-in', fill: 'forwards' }).finished;
      burst(r.x + r.w / 2, r.y + r.h / 2, pod.color);
    },
  };

  // Two agents grab one edge and shove the window off the other side.
  async function shove({ win, work, mover, mover2, pod }, dir) {
    const b = pageRect(win, mover), crew = [mover, mover2 || pod];
    const edge = dir > 0 ? b.x - 4 : b.x + b.w + 4;
    await Promise.all(crew.map((a, i) => work(a, () => moveTo(a, edge, b.y + b.h * (i ? 0.7 : 0.3), 450))));
    const dist = dir > 0 ? innerWidth - (b.x - scrollX) + 60 : -((b.x - scrollX) + b.w + 60);
    await Promise.all([
      win.animate([{ transform: WIN_AT }, { transform: `translate(calc(-50% + ${dist}px), -50%) rotate(${6 * dir}deg)` }],
        { duration: 700, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished,
      // The pushers ride along and stop just inside the screen edge as the window flies off.
      ...crew.map(a => work(a, () => slideTo(a, scrollX + (dir > 0 ? innerWidth - 30 : 30), a.y, 560))),
    ]);
  }

  // Pod 042 flies to a window dot and clicks it; the dot lights up.
  async function clickDot({ work, pod }, dot, color) {
    const r = pageRect(dot, pod);
    await work(pod, a => moveTo(a, r.x + r.w / 2, r.y + r.h / 2, 450));
    dot.style.background = color;
    dot.style.boxShadow = `0 0 8px ${color}`;
    press(pod, [1, 0.8, 1], { duration: 180 });
    window.sfx?.play('select');
    await sleep(220);
  }
})();
