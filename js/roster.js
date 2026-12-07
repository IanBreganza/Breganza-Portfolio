// The agents who build the page. They come online in the loading screen
// (js/loader.js), then get to work in js/agents.js.
// They are named after the cast of Nier: Automata, the game that started all
// this (see the About screen). Each one has one job; the cursor shows the name.
// Busy jobs (panels and the text inside them) get two agents.
window.AGENT_ROSTER = [
  { name: 'Pod 042', color: '#fbbf24', role: 'lead'   }, // your name, screen titles, IMQB logo
  { name: '6O',      color: '#a3e635', role: 'navbar' }, // the operator: menu tabs and the sound toggle
  { name: '2B',      color: '#4ade80', role: 'photo'  }, // profile photos; becomes the green hero orb
  { name: '9S',      color: '#60a5fa', role: 'writer' }, // taglines and screen labels; becomes the blue hero orb
  { name: 'A2',      color: '#c084fc', role: 'button' }, // title-screen menu entries
  { name: '2B',      color: '#f87171', role: 'card'   }, // list and detail panels (a second 2B and A2 work as a pair)
  { name: 'A2',      color: '#2dd4bf', role: 'card'   },
  { name: 'Pascal',  color: '#f472b6', role: 'typist' }, // the text inside panels
  { name: 'Emil',    color: '#e879f9', role: 'typist' },
  { name: 'Anemone', color: '#fb923c', role: 'footer' }, // help bar
  { name: 'Pod 153', color: '#e2e8f0', role: 'line'   }, // traces rules and edge lines, draws icons
];

// Backups get made-up names, drawn at random each visit (js/agents.js):
// Pod 042's backups are spare pods ("Pod 217"); everyone else's, like Pascal's
// typing crews, alternate between a YoRHa unit and a pod. A YoRHa name is a
// number and a class: B battle, S scanner, D defender, H healer, G gunner, O operator.
window.YORHA_CLASSES = 'BSDHGO';
// Never drawn: the game's named units and pods, so a made-up backup is never mistaken for one.
window.CANON_NAMES = ['2B', '9S', 'A2', '6O', '21O', '11B', '4S', '1D', '7E', '16D', '64B', '12H', '4B', '3D',
  'Pod 042', 'Pod 153', 'Pod 006'];
