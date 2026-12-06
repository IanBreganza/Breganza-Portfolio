// The agents who build the page. They come online in the loading screen
// (js/loader.js), then get to work in js/agents.js.
// Every agent has one job, and its name says what it is.
// Busy jobs (cards and the text inside them) get two agents.
window.AGENT_ROSTER = [
  { name: 'Jarvis',         color: '#fbbf24', role: 'lead'   }, // your name, section titles, IMQB logo
  { name: 'navbar.agent',   color: '#a3e635', role: 'navbar' }, // navbar links and menu button
  { name: 'photo.agent',    color: '#4ade80', role: 'photo'  }, // profile photos; becomes the green hero orb
  { name: 'writer.agent',   color: '#60a5fa', role: 'writer' }, // paragraphs; becomes the blue hero orb
  { name: 'button.agent',   color: '#c084fc', role: 'button' }, // buttons and links
  { name: 'card.agent',     color: '#f87171', role: 'card'   }, // empty card shells
  { name: 'card.agent-2',   color: '#2dd4bf', role: 'card'   },
  { name: 'typist.agent',   color: '#f472b6', role: 'typist' }, // the text inside cards
  { name: 'typist.agent-2', color: '#e879f9', role: 'typist' },
  { name: 'footer.agent',   color: '#fb923c', role: 'footer' }, // footer lines
  { name: 'line.agent',     color: '#e2e8f0', role: 'line'   }, // traces dividers, the timeline and its dots
];
