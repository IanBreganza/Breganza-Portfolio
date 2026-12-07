// ── Menu sound effects ───────────────────────────────────────────
// Short UI blips made on the fly with the Web Audio API (no audio files).
// Off by default; the speaker button in the tab bar (or the M key) turns them
// on, and the choice is remembered in localStorage.
//   window.sfx.play('move' | 'select' | 'tab' | 'on' | 'off' | 'surprise')
(() => {
  const KEY = 'sfx';
  let enabled = false;
  try { enabled = localStorage.getItem(KEY) === 'on'; } catch {}

  let ctx = null, out = null;

  // Browsers only allow audio after a click or key press, so the audio
  // context is created (or resumed) lazily from inside one.
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Square waves are harsh on their own; a low-pass filter rounds them off.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 4200;
      out = ctx.createGain();
      out.gain.value = 0.9;
      out.connect(filter).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One blip: a quick attack, then an exponential fade. `to` slides the pitch.
  function tone({ freq, to, type = 'square', dur = 0.05, gain = 0.04, delay = 0 }) {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    move:   () => tone({ freq: 2600, type: 'triangle', dur: 0.025, gain: 0.05 }),
    select: () => { tone({ freq: 880, dur: 0.05, gain: 0.025 }); tone({ freq: 1320, dur: 0.08, gain: 0.025, delay: 0.045 }); },
    tab:    () => tone({ freq: 1100, to: 1700, type: 'triangle', dur: 0.07, gain: 0.06 }),
    on:     () => { tone({ freq: 660, dur: 0.05, gain: 0.025 }); tone({ freq: 990, dur: 0.05, gain: 0.025, delay: 0.05 }); tone({ freq: 1320, dur: 0.09, gain: 0.025, delay: 0.1 }); },
    off:    () => tone({ freq: 900, to: 380, type: 'triangle', dur: 0.12, gain: 0.06 }),
    // An agent's startled chirp; each one a little different in pitch.
    surprise: () => { const f = 1200 + Math.random() * 500; tone({ freq: f, to: f * 1.6, type: 'triangle', dur: 0.07, gain: 0.045 }); },
  };

  // Hovering across a list fires many events; space blips out a little.
  let last = 0;
  function play(name, force = false) {
    if ((!enabled && !force) || !SOUNDS[name]) return;
    const now = performance.now();
    if (name === 'move' && now - last < 35) return;
    last = now;
    if (audio()) SOUNDS[name]();
  }

  const button = document.getElementById('sfx-toggle');
  function set(on) {
    enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
    button?.setAttribute('aria-pressed', String(on));
    play(on ? 'on' : 'off', true);
  }
  button?.setAttribute('aria-pressed', String(enabled));
  button?.addEventListener('click', e => { e.stopPropagation(); set(!enabled); });

  // Hover: a tick each time the pointer lands on a new menu entry (mouse only;
  // on touch screens the tap's click sound is enough).
  const HOVER = '.menu-item, .menu-tab, .sfx-hover';
  let hovered = null;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest(HOVER);
    if (el && el !== hovered) play('move');
    hovered = el;
  });

  // Clicks: tabs swoosh, everything else confirms.
  document.addEventListener('click', e => {
    const el = e.target.closest('a, button');
    if (!el || el === button) return;
    play(el.classList.contains('menu-tab') ? 'tab' : 'select');
  });

  window.sfx = { play, toggle: () => set(!enabled), get enabled() { return enabled; } };
})();
