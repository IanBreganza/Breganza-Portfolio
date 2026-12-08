// ── Breganza gradient synced to orb float ───────────────────────
function syncBreganzaToOrbs() {
  const textEl = document.querySelector('#home .gradient-text');
  if (!textEl) return;

  let startTime = null;
  const PERIOD = 8000; // matches orbFloat CSS duration (8s)

  function tick(timestamp) {
    if (!startTime) startTime = timestamp;
    const t = timestamp - startTime;

    // CSS orbFloat: 0%/100% = translateY(+30px) bottom, 50% = translateY(-30px) top
    // Cosine maps this: raw=+1 at bottom (0%,100%), raw=-1 at top (50%)
    const raw1 = Math.cos((t / PERIOD) * Math.PI * 2);             // green orb
    const raw2 = Math.cos(((t - 2000) / PERIOD) * Math.PI * 2);   // blue orb (2s delay)

    const greenEnd  = 38 + raw1 * 8;    // 30–46%: wider when green is close
    const blueStart = 62 + raw2 * 12;   // 50–74%: narrower when blue is close (raw2=-1 → 50)
    const angle     = 135 - raw2 * 15 + raw1 * 10;

    textEl.style.backgroundImage =
      `linear-gradient(${angle.toFixed(1)}deg, #4ade80 0%, #4ade80 ${greenEnd.toFixed(1)}%, #60a5fa ${blueStart.toFixed(1)}%, #60a5fa 100%)`;
    textEl.style.webkitBackgroundClip = 'text';
    textEl.style.backgroundClip      = 'text';
    textEl.style.webkitTextFillColor  = 'transparent';

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// ── Hardcoded data ───────────────────────────────────────────────
const PROJECTS = [
  {
    title:          'TAB Scroller',
    description:    'A hands-free PDF tab viewer for fingerstyle guitarists. After a 3-second countdown, the tab scrolls by itself at the speed saved for each song, and a single key jumps forward a screenful or rewinds exactly one tab row. Rewind is row-aware because of a small computer-vision pass, with no ML library, that finds tab staves by scanning the rendered page for six evenly spaced lines while skipping 5-line notation staves. Playback runs on one tested state machine, folders are linked from disk without uploading or copying anything, and the core logic was built test-first.',
    tech_stack:     ['TypeScript', 'Vite', 'pdf.js', 'File System Access API', 'IndexedDB', 'Vitest'],
    priority_score: 6,
    external_link:  null,
  },
  {
    title:          'U-BIOMS: Ultramafic Biodiversity Inventory and Observation Monitoring System',
    description:    'A full-stack research data platform built solo for a UPLB research team, replacing their Word-document and spreadsheet workflow for botanical monitoring across four mining rehabilitation sites. It covers phenology reports with species matching and a flagged-import review queue; vegetation-plot censuses that compute importance values and diversity indices (Shannon, Simpson, Brillouin, Fisher\'s alpha, Chao-1) validated against PAST, the standard professional ecology software; a propagation and nursery module with germination trials and a computed Maguire speed index; a herbarium inventory; and a PostGIS-backed occurrence map. Two installable, offline-capable PWAs handle field capture with GPS, an in-app camera and photo compression, syncing safely once back online. The diversity math also runs on the device, through a JavaScript port that the test suite checks against the PHP version. It is backed by a fail-closed four-role access gate and 2,150+ automated tests.',
    tech_stack:     ['Laravel', 'PHP', 'Livewire', 'Alpine.js', 'PostgreSQL', 'PostGIS', 'Tailwind CSS', 'Leaflet', 'Progressive Web Apps', 'PhpSpreadsheet', 'PhpWord', 'Dompdf', 'RBAC', 'IUCN Red List API'],
    priority_score: 9,
    status:         'live',
    external_link:  null,
  },
  {
    title:          'Dipterocarp Species Classifier',
    description:    'A deep-learning system for automated identification of Philippine Dipterocarp tree species from leaf imagery. Built as an undergraduate thesis, it uses a CNN trained on a custom dataset sourced from Mount Makiling\'s forest reserve, achieving high classification accuracy and leveraging Grad-CAM for explainable AI visualizations that turn field photography into a non-invasive alternative to manual tree inventory.',
    tech_stack:     ['Python', 'TensorFlow', 'Keras', 'CNN', 'OpenCV', 'Grad-CAM'],
    priority_score: 9,
    external_link:  null,
  },
  {
    title:          'ArcLight: Edge-AI Face Recognition',
    description:    'A real-time face recognition system designed for resource-constrained environments. Combines YOLOv5 for fast face detection with ArcFace embeddings for high-accuracy identity verification, deployed on a Raspberry Pi. Built as a freelance engagement to bring biometric access control to settings without cloud connectivity.',
    tech_stack:     ['Python', 'YOLOv5', 'ArcFace', 'Raspberry Pi', 'Edge AI'],
    priority_score: 7,
    external_link:  null,
  },
  {
    title:          'QS ImpACT',
    description:    'An award-winning educational game built in Unity where players experience the ecological and economic consequences of invasive species in Philippine forests. Designed to make environmental science tangible and emotionally resonant for a general audience.',
    tech_stack:     ['Unity', 'C#', 'Game Dev'],
    priority_score: 5,
    external_link:  null,
  },
  {
    title:          'PMS: Project Management System',
    description:    'A web-based project management system built during a software development internship at DOST-FPRDI. Streamlines internal project tracking with features including digital signature integration, certificate validation, and PDF export. Built with Laravel and MySQL, it replaced manual document workflows for a government research institution.',
    tech_stack:     ['Laravel', 'PHP', 'MySQL', 'Bootstrap', 'OpenSSL', 'PNPKI', 'Dompdf'],
    priority_score: 8,
    external_link:  null,
  },
];

const EXPERIENCE = [
  {
    role:             'Full-Stack Developer (Contract)',
    company:          'UPLB Metallophytes Research Team',
    location:         'Los Baños, Laguna',
    date_range:       'July 2026 – October 2026',
    responsibilities: [
      'Designed and built U-BIOMS as sole full-stack developer for a UPLB research team, replacing their Word-document and spreadsheet field workflow with a Laravel 12 / Livewire 3 platform on PostgreSQL and PostGIS that is deployed and in use by the team (about 270 commits, 66 migrations).',
      'Engineered a vegetation-plot analytics module for nested 20×20 m, 5×5 m and 1×1 m censuses, computing importance values and Shannon, Simpson, Brillouin, Fisher\'s alpha and Chao-1 indices in biased and unbiased modes, validated against PAST and matching the team\'s reference values exactly.',
      'Built two installable, offline-capable PWAs for phenology entries and whole-plot censuses, with an IndexedDB sync queue, GPS, an in-app camera and in-browser photo compression, syncing idempotently via client-generated UUIDs; diversity indices run on-device through a JavaScript port tested against the PHP implementation.',
      'Built a propagation and nursery module tracking seeds, cuttings and wildlings through germination trials and nursery checks with a computed Maguire speed index, plus a herbarium inventory, a PostGIS occurrence map with radius and bounding-box filters, and Excel, Word, PDF and KML exports.',
      'Implemented a fail-closed role gate across four roles (viewer, field staff, researcher, administrator) enforced at both route and component level, plus a trusted-proxy fix, immediate sign-out of deactivated users, scheduled backups with password-gated restore, and a full activity log.',
      'Maintained 2,150+ passing automated tests (27,000+ assertions) with CI running Pint and composer audit, and put every build task through an independent verification pass that re-runs the checks, catching bugs that passing tests missed, such as an edit form that silently wiped plot coordinates on save.',
    ],
  },
  {
    role:             'Freelance AI/ML Developer',
    company:          'Freelance',
    location:         'Los Baños, Laguna',
    date_range:       'March 2026 – May 2026',
    responsibilities: [
      'Engaged by a team of Electrical Engineering students as the freelance developer for their undergraduate thesis, delivering the system ahead of their thesis defense.',
      'Built and deployed an end-to-end face recognition attendance system on a Raspberry Pi 4, delivering a working production tool that logs attendance automatically via live camera feed.',
      'Achieved 100% face detection rate (3,941/3,941 test images, 0 misses) using YOLOv5n-Face, and 96.5% face recognition accuracy (99.74% precision, 96.74% recall) across 20 individuals using ArcFace embeddings, validated under varied lighting and occlusion conditions.',
      'Refactored the pipeline architecture to expose face recognition through backend APIs, enabling integration with a web-based attendance interface requested by the client.',
    ],
  },
  {
    role:             'IT & Systems Development Intern',
    company:          'DOST-FPRDI',
    location:         'UPLB, Los Baños, Laguna',
    date_range:       'Dec 2025 – Feb 2026',
    responsibilities: [
      'Built the PNPKI digital certificate management module for ~50 employees, tracking PEM/CERT/P12 expiration dates and automating signature insertion into PDF reports, eliminating manual signing across a 4-signatory approval chain per quarterly report.',
      'Implemented password security enhancements for the internal project monitoring system.',
      'Designed and delivered a system onboarding workshop for ~50 senior stakeholders including department heads, executives, and scientists.',
    ],
  },
  {
    role:             'Student Research Lead',
    company:          'National University Laguna',
    location:         'Calamba, Laguna',
    date_range:       'April 2024 – May 2026',
    responsibilities: [
      'Designed and trained a dual-branch VGG16 CNN with a custom self-attention mechanism, fusing leaf venation and bark texture modalities to classify six Dipterocarp species from a 6,160-image field-collected dataset.',
      'Achieved 99.65% test accuracy (macro F1 0.9964) on the leaf branch and 99.62% (macro F1 0.9965) on the bark branch, using two-stage fine-tuning with class-weighted loss to address dataset imbalance.',
      'Implemented an energy-based out-of-distribution (OOD) detection module calibrated via Youden\'s J-statistic, validated against domain-adjacent reference sets (BarkVN-50, Leaf Disease Dataset).',
    ],
  },
];

const SKILLS = [
  { name: 'PHP',                       category: 'Languages' },
  { name: 'Python',                    category: 'Languages' },
  { name: 'JavaScript',                category: 'Languages' },
  { name: 'TypeScript',                category: 'Languages' },
  { name: 'SQL',                       category: 'Languages' },
  { name: 'HTML',                      category: 'Languages' },
  { name: 'CSS',                       category: 'Languages' },
  { name: 'Laravel',                   category: 'Frameworks & Libraries' },
  { name: 'Livewire',                  category: 'Frameworks & Libraries' },
  { name: 'Alpine.js',                 category: 'Frameworks & Libraries' },
  { name: 'Tailwind CSS',              category: 'Frameworks & Libraries' },
  { name: 'Blade',                     category: 'Frameworks & Libraries' },
  { name: 'Leaflet',                   category: 'Frameworks & Libraries' },
  { name: 'pdf.js',                    category: 'Frameworks & Libraries' },
  { name: 'Bootstrap',                 category: 'Frameworks & Libraries' },
  { name: 'PhpSpreadsheet',            category: 'Frameworks & Libraries' },
  { name: 'PhpWord',                   category: 'Frameworks & Libraries' },
  { name: 'Dompdf',                    category: 'Frameworks & Libraries' },
  { name: 'Composer',                  category: 'Frameworks & Libraries' },
  { name: 'Artisan',                   category: 'Frameworks & Libraries' },
  { name: 'PostgreSQL',                category: 'Databases' },
  { name: 'PostGIS',                   category: 'Databases' },
  { name: 'MySQL',                     category: 'Databases' },
  { name: 'IndexedDB',                 category: 'Databases' },
  { name: 'REST APIs',                 category: 'APIs & Security' },
  { name: 'IUCN Red List API',         category: 'APIs & Security' },
  { name: 'RBAC',                      category: 'APIs & Security' },
  { name: 'OpenSSL',                   category: 'APIs & Security' },
  { name: 'PNPKI',                     category: 'APIs & Security' },
  { name: 'File System Access API',    category: 'APIs & Security' },
  { name: 'Git',                       category: 'Developer Tools' },
  { name: 'Linux',                     category: 'Developer Tools' },
  { name: 'VS Code',                   category: 'Developer Tools' },
  { name: 'PHPUnit',                   category: 'Developer Tools' },
  { name: 'Vitest',                    category: 'Developer Tools' },
  { name: 'Vite',                      category: 'Developer Tools' },
  { name: 'Database Design',           category: 'Concepts' },
  { name: 'MVC',                       category: 'Concepts' },
  { name: 'REST API Design',           category: 'Concepts' },
  { name: 'Event-Driven Architecture', category: 'Concepts' },
  { name: 'GIS',                       category: 'Concepts' },
  { name: 'Spatial SQL',               category: 'Concepts' },
  { name: 'Full-Stack Development',    category: 'Concepts' },
  { name: 'Progressive Web Apps',      category: 'Concepts' },
  { name: 'Offline-First Sync',        category: 'Concepts' },
  { name: 'Automated Testing',         category: 'Concepts' },
];

const CERTIFICATES = [];

// The About screen: the bio, then the story behind the work, one chapter per entry.
const ABOUT = [
  {
    label: 'Profile',
    bio: true,
  },
  {
    label: 'The Seed of Curiosity',
    text: 'It started with a video game. <em class="text-text-primary">Nier: Automata</em> posed a question I couldn\'t shake: what actually separates a machine from a human? That question became an obsession, and eventually a compass pointing me toward artificial intelligence, not as a career choice, but as a genuine search for an answer.',
  },
  {
    label: 'The Influence of Family',
    text: 'My father, Edwin, is a UPLB-trained forester whose work involves tree inventory: walking through dense forest with a clipboard, manually recording species data. My mother, Mary Grace, is a food scientist whose career was similarly built on meticulous, hands-on fieldwork. I grew up watching people I admired do extraordinary work by hand that I believed machines could help with.',
  },
  {
    label: 'The Influence of Environment',
    text: 'Los Baños isn\'t just where I\'m from; it\'s a place defined by UPLB\'s culture of scientific inquiry. Growing up surrounded by researchers, laboratories, and the biodiversity of Mount Makiling gave me an intuition that technology and nature aren\'t opposites. They\'re collaborators.',
  },
  {
    label: 'The Catalyst for Change',
    text: 'In high school, I joined my father on a fieldwork survey deep in Makiling\'s forest reserve. I watched him spend hours recording tree species on paper forms: data that would later be transcribed by hand into spreadsheets. The inefficiency wasn\'t his fault; it was just how it had always been done. I knew, even then, that there had to be a better way.',
  },
  {
    label: 'The Journey of Discovery',
    text: 'When ChatGPT launched in late 2022, I recognized it as a turning point, not just a product, but a signal that the AI boom was here. I had been studying computer vision for two years at that point, and suddenly the tools, the talent, and the cultural moment aligned. It was the right time to build something meaningful. My thesis was that something.',
  },
  {
    label: 'The Power of Collaboration',
    text: 'Leading a 4-member thesis team toward a project that would eventually compete globally taught me that the best systems aren\'t built alone. The Dipterocarp classifier was more than a model; it was the result of shared curiosity, late nights, and a belief that four CS students from a provincial campus could contribute something real to the world.',
  },
  {
    label: 'Building for Others',
    text: 'Alongside my own thesis, I took on freelance work during college, writing the software behind other students\' theses. Each one meant learning a new field fast enough to build for it, and delivering before a defense date that would not move. The biggest was <em class="text-text-primary">ArcLight</em>, a face recognition attendance system I built on a Raspberry Pi for a team of Electrical Engineering students. It taught me what working for a client really means: their deadline, their requirements, and a system that has to work in front of a panel.',
  },
  {
    label: 'Closing the Loop',
    text: 'I graduated from NU Laguna on July 3, 2026, and that same month I joined UPLB\'s Metallophytes Research Team. Their field data still lived in Word documents and spreadsheets, the same kind of paperwork I had watched my father fill out in Makiling years before. So I built <em class="text-text-primary">U-BIOMS</em>: a platform with offline field apps that capture records, photos and GPS points on site and sync them once back online. The "better way" I had imagined in high school was finally something I could hand to a research team and watch them use.',
  },
  {
    label: 'The Next Chapter',
    text: 'Building U-BIOMS showed me how much research work is still waiting for the right tools, so I started proposing new projects to the team. That is when I learned that to lead a project, and to have the work credited to me as its project leader, I would need a master\'s degree. So I applied to the Master of Science in Computer Science program at UPLB, and I got in, as a <em class="text-text-primary">DOST-ASTHRDP</em> scholar. The scholarship requires full-time study, so in October 2026 I stepped away from the team to become a full-time student again. Classes start on January 18, 2027, and I am coming back to build the projects I proposed, and lead them this time.',
  },
];

const ICONS = {
  email:    '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>',
  github:   '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clip-rule="evenodd"/></svg>',
  linkedin: '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  facebook: '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>',
  whatsapp: '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>',
};

const CONTACT = [
  { label: 'Send a Message', meta: 'FORM', form: true },
  { label: 'Email',    meta: 'MAIL', icon: 'email',    href: 'mailto:ianmarcusbreganza@gmail.com',      handle: 'ianmarcusbreganza@gmail.com' },
  { label: 'GitHub',   meta: 'LINK', icon: 'github',   href: 'https://github.com/IanBreganza',          handle: 'github.com/IanBreganza' },
  { label: 'LinkedIn', meta: 'LINK', icon: 'linkedin', href: 'https://linkedin.com/in/ianbreganza',     handle: 'linkedin.com/in/ianbreganza' },
  { label: 'Facebook', meta: 'LINK', icon: 'facebook', href: 'https://www.facebook.com/ianmarcus.breganza', handle: 'facebook.com/ianmarcus.breganza' },
  { label: 'WhatsApp', meta: 'LINK', icon: 'whatsapp', href: 'https://wa.me/qr/QBUJDTDD5BYNB1',         handle: 'Chat on WhatsApp' },
];

// ── Menu screen: entry list + detail panel ───────────────────────
// Clicking an entry (or moving to it with ↑/↓) shows its details on the right.
// Each detail is built once and kept, so a half-filled form survives switching away.
const pad = n => String(n).padStart(2, '0');
// "U-BIOMS" → "u-bioms", "Full-Stack Developer (Contract)" → "full-stack-developer-contract"
const slugify = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function menuScreen(hostId, { head, entries, detail, empty = '— No data —' }) {
  const host = document.getElementById(hostId);
  const list = entries.length
    ? entries.map((e, i) => `
        <li><button type="button" class="menu-item" data-i="${i}" aria-current="false">
          <span class="menu-item-label">${e.label}</span>
          ${e.meta ? `<span class="menu-item-meta">${e.meta}</span>` : ''}
        </button></li>`).join('')
    : `<li><span class="menu-item is-empty"><span class="menu-item-label">${empty}</span></span></li>`;

  host.innerHTML = `
    <div class="menu-panel menu-list-panel" data-build="card">
      <p class="menu-panel-head"><span>${head}</span><span>${pad(entries.length)}</span></p>
      <ul class="menu-list">${list}</ul>
    </div>
    <div class="menu-panel menu-detail" data-build="card">
      <div class="menu-detail-body"></div>
    </div>`;

  const body  = host.querySelector('.menu-detail-body');
  const items = [...host.querySelectorAll('.menu-item[data-i]')];
  const cache = [];
  const slugs = entries.map(e => slugify(e.label));
  const tab   = host.closest('[data-screen]').id;
  const nodeFor = i => {
    if (!cache[i]) {
      cache[i] = document.createElement('div');
      cache[i].innerHTML = detail(entries[i], i);
    }
    return cache[i];
  };

  host.menuSelect = (i, animate = true) => {
    // aria-current, not a class: class changes make the Tailwind CDN rebuild its CSS.
    items.forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
    body.replaceChildren(nodeFor(i));
    body.scrollTop = 0;
    if (animate) {
      body.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 220, easing: 'ease-out' });
    }
  };

  // Every entry's detail, made now if not yet: the agents build the ones not
  // showing behind the scenes while the first is built (js/agents.js).
  host.menuNodes = () => entries.map((_, i) => nodeFor(i));

  // Pick an entry by its slug (from a link like #projects/u-bioms). Returns false if there is none.
  host.menuSelectSlug = (slug, animate = true) => {
    const i = slugs.indexOf(slug);
    if (i >= 0) host.menuSelect(i, animate);
    return i >= 0;
  };
  // Put the open entry in the address bar, so the link you copy opens right here.
  // (replaceState: no history entry per click, and no hashchange event.)
  host.menuRemember = i => history.replaceState(null, '', `#${tab}/${slugs[i]}`);

  items.forEach((b, i) => b.addEventListener('click', () => {
    host.menuSelect(i);
    host.menuRemember(i);
    // On phones the detail sits below the list; bring it into view.
    if (matchMedia('(max-width: 767px)').matches) {
      host.querySelector('.menu-detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }));

  if (entries.length) host.menuSelect(0, false);
  else body.innerHTML = detail(null);
}

const tags = list => (list || []).map(t => `<span class="tag">${t}</span>`).join('');

// "July 2026 – October 2026" → "2026", "April 2024 – May 2026" → "24–26"
function yearSpan(range) {
  const years = [...new Set(range.match(/\d{4}/g) || [])];
  return years.length > 1 ? `${years[0].slice(2)}–${years[years.length - 1].slice(2)}` : (years[0] || '');
}

function loadAbout() {
  menuScreen('about-menu', {
    head: 'Records',
    entries: ABOUT.map((a, i) => ({ ...a, meta: a.bio ? 'BIO' : pad(i) })),
    detail: (a, i) => a.bio ? `
      <div class="flex flex-col sm:flex-row gap-6 items-start">
        <div class="avatar-placeholder w-36 h-36 shrink-0 overflow-hidden" data-build="photo">
          <img src="./Breganza_grad11.png" alt="Ian Marcus Q. Breganza" class="w-full h-full object-cover">
        </div>
        <div>
          <p class="detail-kicker" data-typist>Profile</p>
          <h3 class="detail-title" data-typist>Ian Marcus Q. Breganza</h3>
          <p class="text-accent text-sm" data-typist>CS Graduate · Incoming MSCS, UPLB · Los Baños, Laguna</p>
        </div>
      </div>
      <div class="detail-rule"></div>
      <!-- data-typist: each block gets its own typist, all at once (js/agents.js);
           data-typist-after: typed by whichever of them finishes first;
           data-typist-shared (on a container): its blocks share typists, two each -->
      <p class="detail-text" data-typist>
        I'm a Computer Science graduate from <span class="text-text-primary font-medium">National University Laguna</span>,
        with a focus on ML/AI engineering and full-stack web development, and an incoming
        <span class="text-text-primary font-medium">MS Computer Science</span> student and DOST-ASTHRDP scholar at UPLB, starting January 2027.
        I grew up in <span class="text-text-primary font-medium">Los Baños, Laguna</span>, a town at the foot of
        Mount Makiling, known for its blend of nature, research, and the culture shaped by UPLB.
      </p>
      <p class="detail-text" data-typist>
        That same mountain became the dataset source for my undergraduate thesis and the setting for an
        award-winning game. My work is driven by a desire to automate the inefficiencies I witnessed firsthand
        in my father's forestry fieldwork, and by a belief that the right technology, applied thoughtfully,
        can make science more accessible.
      </p>
      <p class="detail-note" data-typist-after>Select a chapter on the left for the story behind the work.</p>` : `
      <div data-typist>
        <p class="detail-kicker">The Story Behind the Work · Chapter ${pad(i)}</p>
        <h3 class="detail-title">${a.label}</h3>
      </div>
      <div class="detail-rule"></div>
      <p class="detail-text" data-typist>${a.text}</p>`,
  });
}

function loadProjects() {
  menuScreen('projects-menu', {
    head: 'Projects',
    entries: PROJECTS.map(p => ({
      ...p,
      label: p.title.split(':')[0],
      meta: p.status === 'live' ? 'LIVE' : p.priority_score >= 8 ? '★' : '',
    })),
    detail: p => {
      const badges = [
        p.priority_score >= 8         ? `<span class="tag tag-green">Featured</span>` : '',
        p.status === 'live'           ? `<span class="tag tag-green"><span class="live-dot"></span>In Production</span>` : '',
        p.status === 'in-development' ? `<span class="tag tag-amber">In Development</span>` : '',
      ].join(' ');
      const link = p.external_link
        ? `<a href="${p.external_link}" target="_blank" rel="noopener noreferrer" class="menu-item detail-action" data-typist-after>
             <span class="menu-item-label">View Project</span><span class="menu-item-meta">↗</span></a>`
        : '';
      // data-typist: one typist each for the title, each paragraph, and the stack (js/agents.js).
      return `
        <div data-typist>
          ${badges.trim() ? `<div class="flex flex-wrap gap-2 mb-4">${badges}</div>` : ''}
          <h3 class="detail-title">${p.title}</h3>
        </div>
        <div class="detail-rule"></div>
        ${p.description.split('\n\n').map(d => `<p class="detail-text" data-typist>${d}</p>`).join('')}
        <div data-typist>
          <p class="detail-label">Stack</p>
          <div class="flex flex-wrap gap-2">${tags(p.tech_stack)}</div>
        </div>
        ${link}`;
    },
  });
}

function loadExperience() {
  menuScreen('experience-menu', {
    head: 'Roles',
    entries: EXPERIENCE.map(e => ({ ...e, label: e.role, meta: yearSpan(e.date_range) })),
    detail: e => `
      <div data-typist>
        <p class="detail-kicker">${e.date_range}${e.location ? ` · ${e.location}` : ''}</p>
        <h3 class="detail-title">${e.role}</h3>
        <p class="text-accent text-sm font-medium">${e.company}</p>
      </div>
      <div class="detail-rule"></div>
      <ul class="detail-list" data-typist-shared>${(e.responsibilities || []).map(r => `<li data-typist>${r}</li>`).join('')}</ul>`,
  });
}

function loadSkills() {
  const grouped = SKILLS.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s.name);
    return acc;
  }, {});
  const categoryColors = {
    'Languages':              'text-accent',
    'Frameworks & Libraries': 'text-purple-400',
    'Databases':              'text-blue',
    'APIs & Security':        'text-orange-400',
    'Developer Tools':        'text-yellow-400',
    'Concepts':               'text-pink-400',
  };
  menuScreen('skills-menu', {
    head: 'Categories',
    entries: Object.entries(grouped).map(([cat, names]) => ({ label: cat, meta: pad(names.length), names })),
    detail: c => `
      <div data-typist>
        <p class="detail-kicker ${categoryColors[c.label] || 'text-accent'}">Category · ${pad(c.names.length)} entries</p>
        <h3 class="detail-title">${c.label}</h3>
      </div>
      <div class="detail-rule"></div>
      <ul class="skill-grid" data-typist-shared>${c.names.map(n => `<li data-typist>${n}</li>`).join('')}</ul>`,
  });
}

function loadCertificates() {
  menuScreen('certificates-menu', {
    head: 'Credentials',
    entries: CERTIFICATES.map(c => ({ ...c, label: c.name, meta: (c.date_issued || '').match(/\d{4}/)?.[0] || '' })),
    detail: c => c ? `
      <div data-typist>
        <p class="detail-kicker">${c.organization}</p>
        <h3 class="detail-title">${c.name}</h3>
      </div>
      <div class="detail-rule"></div>
      <p class="detail-text" data-typist>Issued ${c.date_issued}${c.expiration ? ` · Expires ${c.expiration}` : ''}</p>
      ${c.credential_url ? `<a href="${c.credential_url}" target="_blank" rel="noopener noreferrer" class="menu-item detail-action" data-typist-after>
        <span class="menu-item-label">View Credential</span><span class="menu-item-meta">↗</span></a>` : ''}` : `
      <div class="detail-empty">
        <svg class="w-10 h-10 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path data-draw stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/>
        </svg>
        <p class="detail-text">Certifications in progress. Check back soon.</p>
      </div>`,
  });
}

function loadContact() {
  menuScreen('contact-menu', {
    head: 'Channels',
    entries: CONTACT,
    detail: c => c.form ? `
      <div data-typist>
        <p class="detail-kicker">Direct Line</p>
        <h3 class="detail-title">Send a Message</h3>
      </div>
      <div class="detail-rule"></div>
      <p class="detail-text" data-typist>Whether it's a project idea, a collaboration, or just a hello, I'd love to hear from you.</p>
      <form id="contact-form" action="https://formspree.io/f/xjgdozga" method="POST" class="space-y-4 mt-2" data-typist>
        <div>
          <label for="contact-name" class="detail-label">Name</label>
          <input id="contact-name" type="text" name="name" required placeholder="Your name" class="form-input" />
        </div>
        <div>
          <label for="contact-email" class="detail-label">Email</label>
          <input id="contact-email" type="email" name="email" required placeholder="your@email.com" class="form-input" />
        </div>
        <div>
          <label for="contact-message" class="detail-label">Message</label>
          <textarea id="contact-message" name="message" rows="4" required placeholder="What's on your mind?" class="form-input resize-none"></textarea>
        </div>
        <div>
          <button id="contact-submit" type="submit" class="btn-primary w-full text-center">Send Message</button>
          <p id="form-status" class="mt-3 text-sm text-center hidden"></p>
        </div>
      </form>` : `
      <div data-typist>
        <p class="detail-kicker">Channel</p>
        <h3 class="detail-title flex items-center gap-3"><span class="text-accent">${ICONS[c.icon]}</span>${c.label}</h3>
      </div>
      <div class="detail-rule"></div>
      <p class="detail-text text-text-primary" data-typist>${c.handle}</p>
      <a href="${c.href}" ${c.href.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="menu-item detail-action" data-typist-after>
        <span class="menu-item-label">Open ${c.label}</span><span class="menu-item-meta">↗</span>
      </a>`,
  });
}

// ── Home highlights ──────────────────────────────────────────────
// The title screen also shows the latest role and the featured work, each a
// deep link straight to its details, so the best of the portfolio is one click away.
function loadHighlights() {
  const host = document.getElementById('home-highlights');
  if (!host) return;
  const link = (href, label, meta) => `
    <li><a href="${href}" class="menu-item">
      <span class="menu-item-label">${label}</span>
      ${meta ? `<span class="menu-item-meta">${meta}</span>` : ''}
    </a></li>`;
  const role     = EXPERIENCE[0];
  const featured = PROJECTS.filter(p => p.priority_score >= 8 || p.status === 'live');
  host.innerHTML = `
    <div class="menu-panel" data-build="card">
      <p class="menu-panel-head"><span>Highlights</span><span>${pad(featured.length + 1)}</span></p>
      <ul class="menu-list">
        <li class="menu-list-label">Latest role</li>
        ${role ? link(`#experience/${slugify(role.role)}`, role.role, yearSpan(role.date_range)) : ''}
        <li class="menu-list-label">Featured work</li>
        ${featured.map(p => link(`#projects/${slugify(p.title.split(':')[0])}`, p.title.split(':')[0], p.status === 'live' ? 'LIVE' : '★')).join('')}
      </ul>
    </div>`;
}

// ── Contact form (delegated: the form lives in a detail panel) ───
document.addEventListener('submit', async function (e) {
  const form = e.target;
  if (form.id !== 'contact-form') return;
  e.preventDefault();
  const btn    = form.querySelector('#contact-submit');
  const status = form.querySelector('#form-status');
  const obj    = Object.fromEntries(new FormData(form).entries());

  btn.disabled = true;
  btn.textContent = 'Sending…';
  status.classList.add('hidden');

  try {
    const res = await fetch(form.action, {
      method: 'POST',
      body: JSON.stringify(obj),
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    });

    if (res.ok) {
      status.textContent = '✓ Message sent! I\'ll get back to you soon.';
      status.className   = 'mt-3 text-sm text-center text-accent';
      form.reset();
    } else {
      const errorData = await res.json();
      status.textContent = errorData.errors
        ? '✗ ' + errorData.errors.map(err => err.message).join(', ')
        : '✗ Submission failed. Please try again.';
      status.className = 'mt-3 text-sm text-center text-red-400';
    }
  } catch (err) {
    status.textContent = '✗ Connection error. Please email me directly.';
    status.className   = 'mt-3 text-sm text-center text-red-400';
  } finally {
    status.classList.remove('hidden');
    btn.disabled    = false;
    btn.textContent = 'Send Message';
  }
});

// ── Tabs: one screen at a time, driven by the URL hash ───────────
const TABS    = [...document.querySelectorAll('.menu-tab')];
const SCREENS = [...document.querySelectorAll('[data-screen]')];
const TAB_IDS = TABS.map(t => t.dataset.tab);
let currentTab = null;

function showTab(id, animate = true) {
  if (!TAB_IDS.includes(id)) id = 'home';
  if (id === currentTab) return;
  currentTab = id;
  SCREENS.forEach(s => { s.hidden = s.id !== id; });
  TABS.forEach(t => t.setAttribute('aria-current', t.dataset.tab === id ? 'page' : 'false'));
  // Keep the active tab visible when the tab bar scrolls sideways (phones).
  TABS[TAB_IDS.indexOf(id)].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const screen = document.getElementById(id);
  if (animate) {
    scrollTo(0, 0);
    screen.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: TAB_FADE.duration, easing: TAB_FADE.easing });
  }
  // The agents building each tab leave and arrive with it (js/agents.js).
  document.dispatchEvent(new CustomEvent('tabchange', { detail: { screen, animate } }));
}
// The new tab's entrance; the agents working on it arrive with the same timing.
const TAB_FADE = window.TAB_FADE = { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' };

// #projects opens a tab; #projects/u-bioms also opens that entry.
function route(animate = true) {
  const [tab, slug] = decodeURIComponent(location.hash.slice(1)).split('/');
  showTab(tab, animate);
  if (slug) document.getElementById(`${currentTab}-menu`)?.menuSelectSlug(slug, animate);
}
addEventListener('hashchange', () => route());

// ── Burger (phones): the tabs fold into a drawer under the header ─
// Open state is an attribute, not a class: class changes rebuild the Tailwind CDN's CSS.
const NAVBAR = document.getElementById('navbar');
const BURGER = document.getElementById('menu-toggle');
const SCRIM  = document.querySelector('.menu-scrim');
function setMenu(open) {
  if (NAVBAR.hasAttribute('data-open') === open) return;
  NAVBAR.toggleAttribute('data-open', open);
  SCRIM.hidden = !open;
  BURGER.setAttribute('aria-expanded', String(open));
  BURGER.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
BURGER.addEventListener('click', () => setMenu(!NAVBAR.hasAttribute('data-open'))); // sfx.js plays the click
SCRIM.addEventListener('click', () => setMenu(false));
document.getElementById('menu-tabs').addEventListener('click', e => { if (e.target.closest('.menu-tab')) setMenu(false); });
document.addEventListener('tabchange', () => setMenu(false));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && NAVBAR.hasAttribute('data-open')) { setMenu(false); BURGER.focus(); }
});
matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

// ── Keyboard: ←/→ (or Q/E) switch tabs, ↑/↓ move the cursor, M toggles sound ─
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, select')) return;
  if (document.documentElement.classList.contains('is-loading')) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

  if (key === 'm') { window.sfx?.toggle(); return; }

  if (['ArrowLeft', 'ArrowRight', 'q', 'e'].includes(key)) {
    e.preventDefault();
    const step = key === 'ArrowLeft' || key === 'q' ? -1 : 1;
    const next = TAB_IDS[(TAB_IDS.indexOf(currentTab) + step + TAB_IDS.length) % TAB_IDS.length];
    location.hash = next;
    window.sfx?.play('tab');
    return;
  }

  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const screen = document.getElementById(currentTab);
    // Rows the agents haven't built yet (data-unbuilt) can't be landed on.
    const items  = [...screen.querySelectorAll('.menu-list .menu-item[data-i], .home-menu .menu-item, #home-highlights .menu-item')]
      .filter(b => !b.hasAttribute('data-unbuilt'));
    if (!items.length) return;
    e.preventDefault();
    // Count from the selected entry if there is one (focus can lag behind it),
    // else from whatever has focus.
    let at = items.findIndex(b => b.getAttribute('aria-current') === 'true');
    if (at < 0) at = items.indexOf(document.activeElement);
    const next = at < 0 ? 0 : (at + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    const item = items[next];
    item.focus();
    // In a list, the cursor is the selection: its details follow it.
    if (item.dataset.i) {
      const grid = item.closest('.menu-grid');
      grid.menuSelect(+item.dataset.i);
      grid.menuRemember(+item.dataset.i);
    }
    window.sfx?.play('move');
  }
});

// ── Init ─────────────────────────────────────────────────────────
syncBreganzaToOrbs();
loadHighlights();
loadAbout();
loadProjects();
loadExperience();
loadSkills();
loadCertificates();
loadContact();
route(false);
