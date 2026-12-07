// ── Which side project the agents are caught on ─────────────────────
// Picked here, before the loading screen, so the loader's boot log can
// foreshadow it: one system check, Pod 042's status and the crew count all
// hint at what the agents are up to when the site opens. js/agents.js then
// plays the intro picked here (matched by file name, so keep each `file`
// the same as its intro in INTROS there).
//
// ?intro=N forces intro N (1 to 12), every time. Otherwise the next one comes
// from a shuffled bag kept in localStorage, so all twelve play before any
// comes round again, and only once a session: later page loads in the same
// session get no intro, and an ordinary boot log.
(() => {
  // [file, foreshadowing check [label, [status, tone]], Pod 042's status [status, tone]]
  const INTROS = [
    ['recipes / chicken-adobo.md',  ['kitchen sensors', ['soy sauce detected', 'warn']],  ['smells vinegar', 'info']],
    ['ml / tiny-lm.ipynb',          ['next-token model', ['warming up', 'info']],         ['proposal: autocomplete', 'warn']],
    ['drafts / haiku.txt',          ['syllable counter', ['5 · 7 · 5', 'info']],          ['feeling poetic', 'info']],
    ['pod-042 / maintenance.log',   ['self-diagnostics', ['log open', 'warn']],           ['writing things down', 'info']],
    ['art / pixel-heart.png',       ['framebuffer', ['heart-shaped region', 'info']],     ['proposal: art break', 'warn']],
    ['fab / litho-run.recipe',      ['UV source', ['193 nm, stable', 'info']],           ['proposal: clean room', 'warn']],
    ['break-time / chess.pgn',      ['opening book', ['e4 e5 loaded', 'info']],           ['proposal: Qh5', 'warn']],
    ['side-quests / snake.py',      ['python env', ['tests pending', 'warn']],            ['standing by', 'info']],
    ['ml / dipterocarp-v2.ipynb',   ['GPU memory', ['training job found', 'warn']],       ['watching the loss', 'info']],
    ['ml / leaf-cnn.ipynb',         ['vision model', ['leaf in frame', 'info']],          ['classifying', 'info']],
    ['bunker / pod_jokes.js',       ['humor module', ['2 jokes queued', 'warn']],         ['has a joke ready', 'warn']],
    ['break-time / mines.exe',      ['proximity scan', ['8 mines nearby', 'warn']],       ['proposal: tread carefully', 'warn']],
  ];

  const pick = () => {
    const forced = +new URLSearchParams(location.search).get('intro');
    if (forced >= 1 && forced <= INTROS.length) return forced - 1;
    try {
      if (sessionStorage.getItem('sideProjectSeen')) return -1;
      sessionStorage.setItem('sideProjectSeen', '1');
    } catch {}
    let bag = [];
    try { bag = JSON.parse(localStorage.getItem('introBag')) || []; } catch {}
    bag = bag.filter(i => i >= 0 && i < INTROS.length);
    if (!bag.length) {
      bag = INTROS.map((_, i) => i);
      for (let k = bag.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [bag[k], bag[j]] = [bag[j], bag[k]];
      }
    }
    const i = bag.shift();
    try { localStorage.setItem('introBag', JSON.stringify(bag)); } catch {}
    return i;
  };

  const i = pick();
  window.SIDE_PROJECT = i < 0 ? null : (([file, check, pod]) => ({ file, check, pod }))(INTROS[i]);
})();
