// AETHERIS Interactive Studio Experience

const GAMES_DATA = {
  solstice: {
    kicker: 'Sci-Fi Action RPG • Est. 2027',
    title: 'Solstice: Zero',
    image: 'assets/game-solstice.jpg',
    synopsis:
      'Set aboard a silent megastructure orbiting a collapsing blue supergiant, Solstice: Zero blends deliberate, weighty traversal with kinetic zero-gravity combat and an intimate mystery spanning millennia.',
    specs: [
      { label: 'Engine', value: 'Aether Engine 4' },
      { label: 'Target Spec', value: '4K / 60-120 FPS' },
      { label: 'Platforms', value: 'PC, PlayStation 5, Xbox Series X' },
    ],
  },
  veil: {
    kicker: 'Atmospheric Adventure • Fall 2026',
    title: 'Veil of Ancients',
    image: 'assets/game-veil.jpg',
    synopsis:
      'Explore vast sunken obsidian vaults and acoustic cathedrals in a meditative third-person odyssey. Manipulate resonance, light shafts, and memory echoes to reconstruct a vanished civilization.',
    specs: [
      { label: 'Engine', value: 'Aether Engine 4' },
      { label: 'Audio', value: 'Binaural Spatial Ray-Audio' },
      { label: 'Platforms', value: 'PC, PlayStation 5' },
    ],
  },
  chronicle: {
    kicker: 'Tactical Odyssey • Available Now',
    title: 'Chronicle IX',
    image: 'assets/game-chronicle.jpg',
    synopsis:
      'Lead an elite reconnaissance unit across a rain-drenched vertical arcology. Every decision reshapes city power grids, faction loyalties, and tactical sightlines in real time.',
    specs: [
      { label: 'Engine', value: 'Aether Engine 3.8' },
      { label: 'Acclaim', value: '93 Metacritic • Best Art Direction' },
      { label: 'Platforms', value: 'PC, PS5, Xbox Series X' },
    ],
  },
};

const NEWS_DATA = {
  engine: {
    kicker: 'Engineering Monograph • Nov 18, 2026',
    title: 'Inside Aether Engine 4: Real-Time Volumetric Light Transport',
    body:
      'Our Zurich graphics architecture group has published its whitepaper detailing unified single-pass volumetric scattering and specular wet-surface reflections. By decoupling temporal light caching from screen-space artifacts, Aetheris worlds preserve razor-sharp clarity even inside dense fog volumes.',
    specs: [
      { label: 'Author', value: 'Sora Takahashi, CTO' },
      { label: 'Studio', value: 'Zurich Rendering Lab' },
      { label: 'Frame Budget', value: '1.8 ms Volumetric Pass' },
    ],
  },
  'veil-update': {
    kicker: 'Production Dispatch • Oct 29, 2026',
    title: 'Veil of Ancients Enters Final Acoustic & Orchestral Mixing',
    body:
      'Recorded with a 64-piece chamber ensemble and custom glass-harp percussion, the score for Veil of Ancients adapts dynamically to cavern height, water depth, and player stillness—turning architecture itself into an instrument.',
    specs: [
      { label: 'Recording', value: 'Zurich & Reykjavik' },
      { label: 'Release Window', value: 'Fall 2026' },
      { label: 'Audio Format', value: 'Dolby Atmos & Binaural' },
    ],
  },
  tokyo: {
    kicker: 'Studio Expansion • Sep 14, 2026',
    title: 'Expanding Our Tokyo Combat & Animation Research Lab',
    body:
      'Our Shibuya studio now houses an optical motion-capture volume dedicated to micro-expressive performance capture and physical melee kinematics for Solstice: Zero.',
    specs: [
      { label: 'Location', value: 'Shibuya, Tokyo' },
      { label: 'Team Growth', value: '+35 Senior Specialists' },
      { label: 'Focus', value: 'Solstice: Zero' },
    ],
  },
};

// 1. Volumetric Hero Particle Canvas
function initParticles() {
  const canvas = document.getElementById('volumetric-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let particles = [];

  function resize() {
    width = canvas.width = canvas.offsetWidth;
    height = canvas.height = canvas.offsetHeight;
    const count = Math.min(70, Math.floor((width * height) / 24000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.4,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -Math.random() * 0.32 - 0.08,
      alpha: Math.random() * 0.45 + 0.12,
      cyan: Math.random() > 0.32,
    }));
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.cyan
        ? `rgba(103, 232, 249, ${p.alpha})`
        : `rgba(196, 181, 253, ${p.alpha * 0.75})`;
      ctx.fill();
    }
    requestAnimationFrame(render);
  }

  resize();
  window.addEventListener('resize', resize);
  render();
}

// 2. Subtle Mouse Parallax on Hero & Ray-Traced Card Specular Glow
function initInteractiveLighting() {
  const heroBg = document.getElementById('hero-parallax');
  const glassCards = document.querySelectorAll('.glass-surface');

  window.addEventListener('mousemove', (e) => {
    if (heroBg && window.scrollY < window.innerHeight) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      heroBg.style.transform = `scale(1.06) translate3d(${-nx}px, ${-ny}px, 0)`;
    }
  });

  glassCards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });
}

// 3. Navbar Scroll State & Scroll Reveal
function initScrollEffects() {
  const navbar = document.getElementById('navbar');
  const revealEls = document.querySelectorAll('.reveal');

  const onScroll = () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 36);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: '80px 0px 80px 0px' }
  );

  // Immediately reveal anything already in or above the initial viewport (e.g., hash navigation)
  const revealVisibleNow = () => {
    const vh = window.innerHeight || 900;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 120) {
        el.classList.add('is-visible');
        observer.unobserve(el);
      }
    });
  };

  revealEls.forEach((el) => observer.observe(el));
  requestAnimationFrame(revealVisibleNow);
  window.addEventListener('load', revealVisibleNow);
  window.addEventListener('scroll', revealVisibleNow, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(revealVisibleNow, 50));
}

// 4. Interactive Modal System
function initModals() {
  const modal = document.getElementById('detail-modal');
  const modalContent = document.getElementById('modal-content');
  const closeBtn = document.getElementById('modal-close-btn');

  function openModal(html) {
    modalContent.innerHTML = html;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
  });

  document.querySelectorAll('[data-open-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = GAMES_DATA[btn.getAttribute('data-open-game')];
      if (!data) return;
      openModal(`
        <p class="modal-kicker">${data.kicker}</p>
        <h2 class="modal-heading" id="modal-title">${data.title}</h2>
        <img src="${data.image}" alt="${data.title}" class="modal-hero-img" />
        <p class="modal-body-text">${data.synopsis}</p>
        <div class="modal-specs">
          ${data.specs
            .map(
              (s) =>
                `<div class="spec-box"><span class="spec-label">${s.label}</span><span class="spec-val">${s.value}</span></div>`
            )
            .join('')}
        </div>
      `);
    });
  });

  document.querySelectorAll('[data-open-news]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = NEWS_DATA[btn.getAttribute('data-open-news')];
      if (!data) return;
      openModal(`
        <p class="modal-kicker">${data.kicker}</p>
        <h2 class="modal-heading" id="modal-title">${data.title}</h2>
        <p class="modal-body-text">${data.body}</p>
        <div class="modal-specs">
          ${data.specs
            .map(
              (s) =>
                `<div class="spec-box"><span class="spec-label">${s.label}</span><span class="spec-val">${s.value}</span></div>`
            )
            .join('')}
        </div>
      `);
    });
  });

  document.getElementById('open-reel-btn')?.addEventListener('click', () => {
    openModal(`
      <p class="modal-kicker">Studio Showreel &bull; 2026</p>
      <h2 class="modal-heading" id="modal-title">Aetheris: Engineering Tomorrow's Worlds</h2>
      <img src="assets/hero-world.jpg" alt="Aetheris Studio Showreel Still" class="modal-hero-img" />
      <p class="modal-body-text">
        A three-minute real-time technical showcase captured entirely inside Aether Engine 4, featuring live path-traced reflections across Solstice: Zero, Veil of Ancients, and Chronicle IX.
      </p>
      <div class="modal-specs">
        <div class="spec-box"><span class="spec-label">Capture</span><span class="spec-val">Real-Time Engine</span></div>
        <div class="spec-box"><span class="spec-label">Resolution</span><span class="spec-val">3840 &times; 2160 @ 60fps</span></div>
        <div class="spec-box"><span class="spec-label">Audio</span><span class="spec-val">Spatial Atmos Mix</span></div>
      </div>
    `);
  });

  document.getElementById('open-careers-btn')?.addEventListener('click', () => {
    openModal(`
      <p class="modal-kicker">Careers &bull; Zurich &middot; Montreal &middot; Tokyo</p>
      <h2 class="modal-heading" id="modal-title">Open Disciplines</h2>
      <p class="modal-body-text">
        We operate small, senior-led pods with full creative autonomy and competitive institutional equity.
      </p>
      <div class="role-list">
        <div class="role-row">
          <div><strong>Principal Graphics Programmer (Vulkan / DX12)</strong><span>Zurich &bull; Rendering</span></div>
          <span>Full-Time</span>
        </div>
        <div class="role-row">
          <div><strong>Senior Environment Concept Artist</strong><span>Montreal &bull; Art Direction</span></div>
          <span>Full-Time</span>
        </div>
        <div class="role-row">
          <div><strong>Lead Combat Kinematics Animator</strong><span>Tokyo &bull; Gameplay</span></div>
          <span>Full-Time</span>
        </div>
        <div class="role-row">
          <div><strong>Senior Spatial Audio Designer</strong><span>Zurich &bull; Sound</span></div>
          <span>Full-Time</span>
        </div>
      </div>
    `);
  });

  document.querySelectorAll('[data-modal-notice]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const topic = el.getAttribute('data-modal-notice');
      openModal(`
        <p class="modal-kicker">Aetheris Concierge</p>
        <h2 class="modal-heading" id="modal-title">${topic}</h2>
        <p class="modal-body-text">
          Our dedicated ${topic} portal connects players, journalists, and security researchers directly with our studio teams in Zurich, Montreal, and Tokyo. Average response time is under 4 hours.
        </p>
        <div class="modal-specs">
          <div class="spec-box"><span class="spec-label">Channel</span><span class="spec-val">support@aetheris.studio</span></div>
          <div class="spec-box"><span class="spec-label">Press</span><span class="spec-val">press@aetheris.studio</span></div>
          <div class="spec-box"><span class="spec-label">Status</span><span class="spec-val">All Systems Nominal</span></div>
        </div>
      `);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initInteractiveLighting();
  initScrollEffects();
  initModals();
});
