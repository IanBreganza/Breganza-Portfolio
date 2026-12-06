// ── Breganza gradient synced to orb float ───────────────────────
function syncBreganzaToOrbs() {
  const textEl = document.querySelector('#hero .gradient-text');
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

    // Green is at top:0, left:-180px → center y≈260px; text≈520px
    //   raw1=+1 (bottom, y≈290): closer to text → more green
    // Blue is at top:45%, right:-180px → center y≈726px; text≈520px
    //   raw2=-1 (top, y≈696): closer to text → more blue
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

// ── Auto-scroll with edge-fade ───────────────────────────────────
function initAutoScroll(outerEl, scrollEl) {
  const SPEED      = 0.5;  // px per frame (~30 px/s at 60 fps)
  const EDGE_PAUSE = 150;  // frames to hold at each end (~2.5 s)
  let direction = 1;       // 1 = down, -1 = up
  let edgeHold  = EDGE_PAUSE; // start with a hold so content is readable first
  let paused    = false;

  function updateFade() {
    const { scrollTop, scrollHeight, clientHeight } = scrollEl;
    outerEl.classList.remove('no-scroll', 'at-bottom', 'scrolled-middle');
    if (scrollHeight <= clientHeight + 5) { outerEl.classList.add('no-scroll'); return; }
    if (scrollTop + clientHeight >= scrollHeight - 10) outerEl.classList.add('at-bottom');
    else if (scrollTop > 10)                           outerEl.classList.add('scrolled-middle');
  }

  function tick() {
    if (!paused) {
      if (edgeHold > 0) {
        edgeHold--;
      } else {
        const { scrollTop, scrollHeight, clientHeight } = scrollEl;
        const atBottom = scrollTop + clientHeight >= scrollHeight - 1;
        const atTop    = scrollTop <= 0;
        if (direction === 1 && atBottom)      { direction = -1; edgeHold = EDGE_PAUSE; }
        else if (direction === -1 && atTop)   { direction =  1; edgeHold = EDGE_PAUSE; }
        else scrollEl.scrollTop += direction * SPEED;
      }
      updateFade();
    }
    requestAnimationFrame(tick);
  }

  const pause        = () => { paused = true; };
  const resume       = () => { paused = false; };
  const resumeDelay  = () => { setTimeout(resume, 2000); };

  scrollEl.addEventListener('mouseenter', pause);
  scrollEl.addEventListener('mouseleave', resume);
  scrollEl.addEventListener('touchstart', pause,        { passive: true });
  scrollEl.addEventListener('touchend',   resumeDelay,  { passive: true });
  scrollEl.addEventListener('scroll',     updateFade);

  requestAnimationFrame(() => { updateFade(); requestAnimationFrame(tick); });
}

// ── Mobile menu ─────────────────────────────────────────────────
document.getElementById('mobile-menu-btn').addEventListener('click', () => {
  document.getElementById('mobile-menu').classList.toggle('hidden');
});
function closeMobileMenu() {
  document.getElementById('mobile-menu').classList.add('hidden');
}

// ── Collapsible story ───────────────────────────────────────────
function toggleStory() {
  const body    = document.getElementById('story-body');
  const chevron = document.getElementById('story-chevron');
  const btn     = document.getElementById('story-toggle');
  const isOpen  = body.classList.contains('open');

  body.classList.toggle('open', !isOpen);
  chevron.classList.toggle('open', !isOpen);
  btn.setAttribute('aria-expanded', String(!isOpen));
}

// ── Scroll reveal ────────────────────────────────────────────────
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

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

// ── PROJECTS ─────────────────────────────────────────────────────
function loadProjects() {
  const container = document.getElementById('projects-container');
  document.getElementById('projects-skeleton')?.remove();

  if (!PROJECTS.length) {
    container.innerHTML = '<p class="text-text-muted text-sm">No projects to display yet.</p>';
    return;
  }

  const html = PROJECTS.map(p => {
    const isFeat  = p.priority_score >= 8;
    const colSpan = isFeat ? 'md:col-span-2' : '';
    const tags    = (p.tech_stack || []).map(t => `<span class="tag">${t}</span>`).join('');
    const link    = p.external_link
      ? `<a href="${p.external_link}" target="_blank" rel="noopener noreferrer"
           class="inline-flex items-center gap-1 text-xs text-accent hover:underline mt-4">
           View Project
           <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
           </svg>
         </a>`
      : '';
    const badge = [
      isFeat                        ? `<span class="tag tag-green mb-3 inline-block">Featured</span>`        : '',
      p.status === 'live'           ? `<span class="tag tag-green mb-3 inline-block"><span class="live-dot"></span>In Production</span>` : '',
      p.status === 'in-development' ? `<span class="tag tag-amber mb-3 inline-block">In Development</span>` : '',
    ].join(' ');

    return `
      <div class="card p-6 flex flex-col ${colSpan}">
        ${badge}
        <h3 class="font-display text-base font-bold text-text-primary mb-3">${p.title}</h3>
        <p class="text-text-secondary text-sm leading-relaxed flex-1">${p.description}</p>
        <div class="flex flex-wrap gap-2 mt-4">${tags}</div>
        ${link}
      </div>`;
  }).join('');

  const grid = document.createElement('div');
  // Dense flow on 2-column screens fills the gap a wide card leaves beside a narrow one.
  grid.className = 'grid md:grid-cols-2 lg:grid-cols-3 md:grid-flow-row-dense lg:grid-flow-row gap-6';
  grid.innerHTML = html;

  const scrollEl = document.createElement('div');
  scrollEl.className = 'section-scroll-wrapper';
  scrollEl.appendChild(grid);

  const outerEl = document.createElement('div');
  outerEl.className = 'scroll-fade-outer';
  outerEl.appendChild(scrollEl);

  container.appendChild(outerEl);
  initAutoScroll(outerEl, scrollEl);
}

// ── EXPERIENCE ───────────────────────────────────────────────────
function loadExperience() {
  const container = document.getElementById('experience-container');
  document.getElementById('experience-skeleton')?.remove();

  if (!EXPERIENCE.length) {
    container.innerHTML = '<p class="text-text-muted text-sm">No experience entries yet.</p>';
    return;
  }

  const html = EXPERIENCE.map(exp => {
    const duties = (exp.responsibilities || [])
      .map(r => `<li class="flex items-start gap-2 text-text-secondary text-sm">
                   <span class="text-accent shrink-0">▸</span>
                   <span>${r}</span>
                 </li>`)
      .join('');
    return `
      <div class="relative mb-10 pl-12">
        <div class="timeline-dot"></div>
        <div class="card p-6">
          <div class="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 class="font-display text-base font-bold text-text-primary">${exp.role}</h3>
              <p class="text-accent text-sm font-medium">${exp.company}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="text-text-secondary text-xs">${exp.date_range}</p>
              ${exp.location ? `<p class="text-text-muted text-xs">${exp.location}</p>` : ''}
            </div>
          </div>
          ${duties ? `<ul class="space-y-1.5 mt-3">${duties}</ul>` : ''}
        </div>
      </div>`;
  }).join('');

  const scrollEl = document.createElement('div');
  scrollEl.className = 'section-scroll-wrapper experience-scroll';
  scrollEl.innerHTML = `<div class="timeline-line"></div>${html}`;

  const outerEl = document.createElement('div');
  outerEl.className = 'scroll-fade-outer';
  outerEl.appendChild(scrollEl);

  container.innerHTML = '';
  container.appendChild(outerEl);
  initAutoScroll(outerEl, scrollEl);
}

// ── SKILLS ───────────────────────────────────────────────────────
function loadSkills() {
  const container = document.getElementById('skills-container');
  document.getElementById('skills-skeleton')?.remove();

  const grouped = SKILLS.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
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

  const html = Object.entries(grouped).map(([cat, items]) => {
    const color = categoryColors[cat] || 'text-accent';
    const tags  = items.map(s => `<span class="tag">${s.name}</span>`).join('');
    return `
      <div class="card p-6">
        <h3 class="text-xs font-display tracking-widest uppercase ${color} mb-4">${cat}</h3>
        <div class="flex flex-wrap gap-2">${tags}</div>
      </div>`;
  }).join('');

  const grid = document.createElement('div');
  grid.className = 'grid md:grid-cols-2 gap-6';
  grid.innerHTML = html;
  container.appendChild(grid);
}

// ── CERTIFICATES ─────────────────────────────────────────────────
function loadCertificates() {
  const container = document.getElementById('certificates-container');
  document.getElementById('certificates-skeleton')?.remove();

  if (!CERTIFICATES.length) {
    container.innerHTML = `
      <div class="card p-10 text-center max-w-md mx-auto">
        <div class="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4">
          <svg class="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path data-draw stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/>
          </svg>
        </div>
        <p class="text-text-secondary text-sm">Certifications in progress. Check back soon.</p>
      </div>`;
    return;
  }

  const html = CERTIFICATES.map(cert => {
    const link = cert.credential_url
      ? `<a href="${cert.credential_url}" target="_blank" rel="noopener noreferrer"
           class="text-xs text-accent hover:underline mt-3 inline-block">View Credential →</a>`
      : '';
    const expiry = cert.expiration
      ? `<p class="text-text-muted text-xs">Expires ${cert.expiration}</p>`
      : '';
    return `
      <div class="card p-6 flex flex-col">
        <h3 class="font-semibold text-text-primary text-sm mb-1">${cert.name}</h3>
        <p class="text-accent text-xs font-medium mb-2">${cert.organization}</p>
        <p class="text-text-secondary text-xs">Issued ${cert.date_issued}</p>
        ${expiry}
        ${link}
      </div>`;
  }).join('');

  const grid = document.createElement('div');
  grid.className = 'grid md:grid-cols-2 lg:grid-cols-3 gap-6';
  grid.innerHTML = html;
  container.appendChild(grid);
}

// ── Contact form ─────────────────────────────────────────────────
document.getElementById('contact-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  const btn    = document.getElementById('contact-submit');
  const status = document.getElementById('form-status');
  const data   = new FormData(this);
  const obj    = Object.fromEntries(data.entries());

  btn.disabled = true;
  btn.textContent = 'Sending…';
  status.classList.add('hidden');

  try {
    const res = await fetch(this.action, {
      method: 'POST',
      body: JSON.stringify(obj),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    if (res.ok) {
      status.textContent = '✓ Message sent! I\'ll get back to you soon.';
      status.className   = 'mt-3 text-sm text-center text-accent';
      this.reset();
    } else {
      const errorData = await res.json();
      if (errorData.errors) {
        status.textContent = '✗ ' + errorData.errors.map(err => err.message).join(', ');
      } else {
        status.textContent = '✗ Submission failed. Please try again.';
      }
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

// ── Back to top ──────────────────────────────────────────────────
// Shown while the Contact section or the footer is on screen.
(() => {
  const btn = document.getElementById('to-top');
  const zones = ['#contact', 'footer'].map(s => document.querySelector(s)).filter(Boolean);
  if (!btn || !zones.length) return;

  const visible = new Set();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    const show = visible.size > 0;
    btn.classList.toggle('show', show);
    btn.tabIndex = show ? 0 : -1; // keep it out of keyboard focus while hidden
  }, { threshold: 0.15 });
  zones.forEach(z => io.observe(z));

  btn.addEventListener('click', () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
})();

// ── Init ─────────────────────────────────────────────────────────
syncBreganzaToOrbs();
loadProjects();
loadExperience();
loadSkills();
loadCertificates();
