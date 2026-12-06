/* The site remains readable without JavaScript; interactions enhance the HTML. */
document.documentElement.classList.add('has-js');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phoneLayout = window.matchMedia('(max-width: 760px)');

// Smooth in-page navigation without appending #hash fragments to the URL bar
let activeScrollRaf = 0;
let stopActiveScroll = null;

function cancelActiveScroll() {
  if (activeScrollRaf) {
    cancelAnimationFrame(activeScrollRaf);
    activeScrollRaf = 0;
  }
  if (stopActiveScroll) {
    stopActiveScroll();
    stopActiveScroll = null;
  }
}

function smoothScrollTo(targetTop) {
  cancelActiveScroll();
  const maxTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const clampedTop = Math.min(Math.max(0, targetTop), maxTop);
  const startY = window.scrollY || window.pageYOffset;
  const delta = clampedTop - startY;

  if (motion.matches || Math.abs(delta) < 2) {
    window.scrollTo({ top: clampedTop, behavior: 'instant' });
    return;
  }

  const duration = Math.min(620, Math.max(260, Math.round(Math.abs(delta) * 0.14)));
  const startTime = performance.now();
  const cancelEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const onUserInput = () => cancelActiveScroll();

  cancelEvents.forEach(evt => window.addEventListener(evt, onUserInput, { passive: true }));
  stopActiveScroll = () => {
    cancelEvents.forEach(evt => window.removeEventListener(evt, onUserInput));
  };

  function step(now) {
    const elapsed = Math.min(1, Math.max(0, (now - startTime) / duration));
    const eased = 1 - Math.pow(1 - elapsed, 3);
    window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'instant' });
    if (elapsed < 1 && activeScrollRaf) {
      activeScrollRaf = requestAnimationFrame(step);
    } else {
      cancelActiveScroll();
    }
  }

  activeScrollRaf = requestAnimationFrame(step);
}

function scrollToSection(target, behavior) {
  const headerEl = document.querySelector('.site-header');
  const clearance = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) + 20 : 96;
  const top = target.id === 'home'
    ? 0
    : Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - clearance));

  if (behavior === 'instant' || motion.matches) {
    cancelActiveScroll();
    window.scrollTo({ top, behavior: 'instant' });
    return;
  }
  smoothScrollTo(top);
}

// Keep fresh page loads anchored at the top unless a deliberate non-home #hash is targeted
let userInteracted = false;
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => { userInteracted = true; }, { once: true, passive: true });
});
function enforceInitialScroll() {
  if (userInteracted) return;
  if (!location.hash || location.hash === '#home') {
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (!location.hash.startsWith('#service-')) {
    try {
      const target = document.querySelector(location.hash);
      if (target) scrollToSection(target, 'instant');
    } catch {}
  }
}
enforceInitialScroll();
window.addEventListener('load', enforceInitialScroll, { once: true });
window.addEventListener('pageshow', enforceInitialScroll);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    if (!userInteracted) enforceInitialScroll();
  });
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  const href = link.getAttribute('href');
  if (!href || href === '#' || link.classList.contains('skip-link')) return;
  link.addEventListener('click', event => {
    let target = null;
    try { target = document.querySelector(href); } catch {}
    if (!target) return;
    event.preventDefault();
    userInteracted = true;

    const modal = document.querySelector('#project-dialog');
    if (modal && modal.open && link.closest('#project-dialog')) {
      if (modal.dataset.service) {
        const select = document.querySelector('#service');
        if (select) {
          select.value = modal.dataset.service;
          select.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      document.body.classList.remove('dialog-open');
      modal.close();
    }

    if (link.closest('#navigation') && typeof closeMenu === 'function') {
      closeMenu();
    }

    if (location.hash) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    }
    const behavior = motion.matches ? 'instant' : 'smooth';
    scrollToSection(target, behavior);
  });
});

// ---------------------------------------------------------------------------
// Theme toggle (dark darkroom <-> warm gallery light mode)
// ---------------------------------------------------------------------------
const themeToggle = document.querySelector('#theme-toggle');
const themeMeta = document.querySelector('#theme-color-meta');
function syncThemeButton() {
  if (!themeToggle) return;
  const isLight = document.documentElement.dataset.theme === 'light';
  themeToggle.setAttribute('aria-pressed', String(isLight));
  themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  if (themeMeta) themeMeta.content = isLight ? '#fbfaf6' : '#111210';
}
syncThemeButton();
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('tcc-theme', next); } catch {}
    syncThemeButton();
  });
}

// ---------------------------------------------------------------------------
// Header elevation, scroll progress hairline & active section nav highlight
// ---------------------------------------------------------------------------
const siteHeader = document.querySelector('.site-header');
const scrollProgress = document.querySelector('.scroll-progress');
let scrollTicking = false;
function updateScrollChrome() {
  scrollTicking = false;
  const y = window.scrollY || window.pageYOffset;
  if (siteHeader) siteHeader.classList.toggle('is-scrolled', y > 40);
  if (scrollProgress) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    scrollProgress.style.transform = `scaleX(${ratio})`;
  }
}
window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    scrollTicking = true;
    requestAnimationFrame(updateScrollChrome);
  }
}, { passive: true });
updateScrollChrome();

const navLinks = [...document.querySelectorAll('#navigation a[href^="#"]')];
if ('IntersectionObserver' in window && navLinks.length) {
  const sections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = '#' + entry.target.id;
      navLinks.forEach(link => {
        if (link.getAttribute('href') === id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach(section => navObserver.observe(section));
}

// ---------------------------------------------------------------------------
// Frosted mobile menu with keyboard and outside-click dismissal
// ---------------------------------------------------------------------------
const menuButton = document.querySelector('.menu-toggle');
const menuLabel = document.querySelector('.menu-label');
const navigation = document.querySelector('#navigation');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  if (menuLabel) menuLabel.textContent = 'Menu';
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
  navigation.classList.toggle('is-open', open);
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
phoneLayout.addEventListener('change', closeMenu);

// ---------------------------------------------------------------------------
// Services: stable-height tabs, sliding rail indicator, and carousels
// ---------------------------------------------------------------------------
const serviceBrowser = document.querySelector('.service-browser');
const serviceTabs = [...document.querySelectorAll('.service-tab')];
const servicePanels = [...document.querySelectorAll('.service-panel')];
const tabList = document.querySelector('.service-tabs');
const tabIndicator = document.querySelector('.tab-indicator');
let activeService = 0;

function moveTabIndicator() {
  if (!tabIndicator || phoneLayout.matches) return;
  const activeTab = serviceTabs[activeService];
  if (!activeTab) return;
  tabIndicator.style.transform = `translateY(${activeTab.offsetTop}px)`;
  tabIndicator.style.height = `${activeTab.offsetHeight}px`;
}

function setServiceOrientation() {
  tabList.setAttribute('aria-orientation', phoneLayout.matches ? 'horizontal' : 'vertical');
}

const carouselRefreshes = new Map();

function selectService(index, { focus = false, history = false, animate = false } = {}) {
  activeService = (index + serviceTabs.length) % serviceTabs.length;
  const selected = serviceTabs[activeService];
  serviceTabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === activeService));
    tab.tabIndex = i === activeService ? 0 : -1;
  });
  servicePanels.forEach(panel => {
    const match = panel.id === selected.getAttribute('aria-controls');
    panel.hidden = !match;
    panel.classList.remove('is-entering');
    if (match) {
      if (animate && !motion.matches) {
        void panel.offsetWidth;
        panel.classList.add('is-entering');
      }
      const refresh = carouselRefreshes.get(panel.id);
      if (refresh) requestAnimationFrame(refresh);
    }
  });
  document.querySelector('#service-count').textContent = `${String(activeService + 1).padStart(2, '0')} / ${serviceTabs.length}`;
  moveTabIndicator();
  if (focus) selected.focus({ preventScroll: true });
  if (phoneLayout.matches) {
    const tab = selected.getBoundingClientRect(), list = tabList.getBoundingClientRect();
    if (tab.left < list.left) tabList.scrollLeft += tab.left - list.left - 8;
    else if (tab.right > list.right) tabList.scrollLeft += tab.right - list.right + 8;
  }
}

serviceTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectService(index, { history: true, animate: true }));
  tab.addEventListener('keydown', event => {
    const forward = phoneLayout.matches ? 'ArrowRight' : 'ArrowDown';
    const backward = phoneLayout.matches ? 'ArrowLeft' : 'ArrowUp';
    let next;
    if (event.key === forward) next = index + 1;
    else if (event.key === backward) next = index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = serviceTabs.length - 1;
    else return;
    event.preventDefault();
    selectService(next, { focus: true, history: true, animate: false });
  });
});

// Initialize horizontal carousels inside multi-item service panels
document.querySelectorAll('[data-carousel]').forEach(carousel => {
  const track = carousel.querySelector('.carousel-track');
  const figures = [...track.querySelectorAll('figure')];
  const countEl = carousel.querySelector('.carousel-count');
  const dotsEl = carousel.querySelector('.carousel-dots');
  const prevBtn = carousel.querySelector('.carousel-prev');
  const nextBtn = carousel.querySelector('.carousel-next');

  dotsEl.innerHTML = '';
  const dots = figures.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', `Slide ${i + 1}`);
    dot.addEventListener('click', () => {
      const step = getStep();
      track.scrollTo({ left: i * step, behavior: motion.matches ? 'instant' : 'smooth' });
    });
    dotsEl.appendChild(dot);
    return dot;
  });

  function getStep() {
    if (!figures[0]) return 300;
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
    return figures[0].getBoundingClientRect().width + gap;
  }

  function updateCarouselUI() {
    const step = getStep();
    if (step <= 0) return;
    const visible = phoneLayout.matches ? 1 : Math.min(2, figures.length);
    const maxIndex = Math.max(0, figures.length - visible);
    const index = Math.min(maxIndex, Math.max(0, Math.round(track.scrollLeft / step)));
    const start = String(index + 1).padStart(2, '0');
    const end = String(Math.min(figures.length, index + visible)).padStart(2, '0');
    const total = String(figures.length).padStart(2, '0');
    countEl.textContent = visible > 1 ? `${start}–${end} / ${total}` : `${start} / ${total}`;
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= maxIndex;
    dots.forEach((d, i) => {
      if (i === index) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
      d.hidden = i > maxIndex;
    });
  }

  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -getStep(), behavior: motion.matches ? 'instant' : 'smooth' });
  });
  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: getStep(), behavior: motion.matches ? 'instant' : 'smooth' });
  });
  let scrollFrame = false;
  track.addEventListener('scroll', () => {
    if (!scrollFrame) {
      scrollFrame = true;
      requestAnimationFrame(() => { scrollFrame = false; updateCarouselUI(); });
    }
  }, { passive: true });
  window.addEventListener('resize', updateCarouselUI, { passive: true });

  const panel = carousel.closest('.service-panel');
  if (panel) carouselRefreshes.set(panel.id, updateCarouselUI);
  updateCarouselUI();
});

function restoreService(scroll = false) {
  const index = serviceTabs.findIndex(tab => '#' + tab.getAttribute('aria-controls') === location.hash);
  if (index < 0) return false;
  selectService(index);
  if (scroll) document.querySelector('#services').scrollIntoView({ behavior: 'instant', block: 'start' });
  return true;
}

selectService(0);
setServiceOrientation();
serviceBrowser.classList.add('is-ready');
restoreService();
requestAnimationFrame(moveTabIndicator);
window.addEventListener('load', () => { restoreService(true); moveTabIndicator(); }, { once: true });
window.addEventListener('resize', moveTabIndicator, { passive: true });
window.addEventListener('hashchange', () => restoreService(true));
window.addEventListener('popstate', () => {
  if (!restoreService(true) && location.hash === '#services') selectService(0);
});
phoneLayout.addEventListener('change', () => {
  setServiceOrientation();
  selectService(activeService);
});
document.querySelector('.service-prev').addEventListener('click', () => selectService(activeService - 1, { history: true, animate: true }));
document.querySelector('.service-next').addEventListener('click', () => selectService(activeService + 1, { history: true, animate: true }));
document.querySelectorAll('.service-inquire').forEach(link => link.addEventListener('click', () => {
  document.querySelector('#service').value = link.dataset.service;
  document.querySelector('#service').dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('#name').focus({ preventScroll: true });
}));

// ---------------------------------------------------------------------------
// Selected Work: Filterable Bento Showcase + Sliding Pill Indicator
// ---------------------------------------------------------------------------
const workFilters = document.querySelector('.work-filters');
const filterTabs = [...document.querySelectorAll('.filter-tab')];
const filterIndicator = document.querySelector('.filter-indicator');
const workBento = document.querySelector('#work-bento');
const workCards = [...document.querySelectorAll('#work-bento .work-card')];
let activeFilterIndex = 0;

function moveFilterIndicator() {
  if (!filterIndicator || !filterTabs[activeFilterIndex]) return;
  const tab = filterTabs[activeFilterIndex];
  filterIndicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  filterIndicator.style.width = `${tab.offsetWidth}px`;
}

function applyWorkFilter(index, { focus = false, animate = false } = {}) {
  activeFilterIndex = (index + filterTabs.length) % filterTabs.length;
  const selected = filterTabs[activeFilterIndex];
  const filter = selected.dataset.filter;
  filterTabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === activeFilterIndex));
    tab.tabIndex = i === activeFilterIndex ? 0 : -1;
  });
  moveFilterIndicator();
  if (focus) selected.focus({ preventScroll: true });

  workBento.classList.toggle('is-filtered', filter !== 'all');
  let stagger = 0;
  workCards.forEach(card => {
    const show = filter === 'all' || card.dataset.cat === filter;
    card.hidden = !show;
    card.classList.remove('is-filter-enter');
    if (show && animate && !motion.matches) {
      card.style.animationDelay = `${Math.min(stagger++, 5) * 35}ms`;
      void card.offsetWidth;
      card.classList.add('is-filter-enter');
    } else {
      card.style.animationDelay = '';
    }
  });
}

if (workFilters && filterTabs.length) {
  filterTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => applyWorkFilter(index, { animate: true }));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = index + 1;
      else if (event.key === 'ArrowLeft') next = index - 1;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = filterTabs.length - 1;
      else return;
      event.preventDefault();
      applyWorkFilter(next, { focus: true, animate: false });
    });
  });
  requestAnimationFrame(moveFilterIndicator);
  window.addEventListener('load', moveFilterIndicator, { once: true });
  window.addEventListener('resize', moveFilterIndicator, { passive: true });
}

// ---------------------------------------------------------------------------
// Choreographed one-shot scroll reveals (non-blocking, crisp, no blur)
// ---------------------------------------------------------------------------
if ('IntersectionObserver' in window && !motion.matches) {
  const staggerMs = [0, 50, 90, 125];
  const observer = new IntersectionObserver(entries => {
    let batch = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const delay = staggerMs[Math.min(batch++, staggerMs.length - 1)];
      entry.target.style.setProperty('--reveal-delay', `${delay}ms`);
      entry.target.classList.remove('is-pending');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.reveal').forEach(el => {
    if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
      el.classList.add('is-pending');
    }
    observer.observe(el);
  });

  motion.addEventListener('change', event => {
    if (!event.matches) return;
    document.querySelectorAll('.is-pending').forEach(el => el.classList.remove('is-pending'));
    observer.disconnect();
  });
}

// ---------------------------------------------------------------------------
// Real TCC Projects, Service Previews & Verified Embeddable YouTube Videos
// ---------------------------------------------------------------------------
const projects = [
  {
    title: 'Black & Gold Evening',
    eyebrow: 'TCC PRODUCTION · EVENTS & STYLING',
    image: 'assets/media/cd-gala-tablescape.webp',
    alt: 'Overhead black, emerald, and gold evening dinner tablescape',
    description: 'Event documentation and creative direction for a black-and-gold dinner reception, balancing overhead tablescape geometry with warm ambient candlelit detail.',
    fit: 'cover',
    position: 'center',
    service: 'Creative Direction'
  },
  {
    title: 'R&R Wedding Celebration',
    eyebrow: 'TCC PRODUCTION · WEDDING & EVENTS',
    image: 'assets/media/video-rr-entrance.webp',
    alt: 'Bride and groom celebrating their grand wedding reception entrance',
    description: 'Full-day wedding photography and event coverage capturing natural emotion, reception energy, and candid celebration moments.',
    fit: 'cover',
    position: '50% 22%',
    service: 'Event Coverage'
  },
  {
    title: 'GammaCare APE Drive',
    eyebrow: 'TCC PRODUCTION · CORPORATE PHOTOGRAPHY',
    image: 'assets/media/event-corporate-ape.webp',
    alt: 'Medical staff conducting a GammaCare corporate annual physical exam',
    description: 'On-site corporate documentation for GammaCare Medical Services during their Annual Physical Exam drive.',
    fit: 'cover',
    position: '50% 28%',
    service: 'Photography'
  },
  {
    title: 'Twins Fitness Campaigns',
    eyebrow: 'TCC PRODUCTION · ADVERTISEMENT & MARKETING',
    image: 'assets/media/ad-twins-treadmill.webp',
    alt: 'Twins Fitness treadmill advertisement graphic design',
    description: 'Promotional graphic design and social media ad campaign created for Twins Fitness to highlight new equipment launches, classes, and coaching programs.',
    fit: 'contain',
    position: 'center',
    service: 'Advertisement'
  },
  {
    title: 'Coralejo Cup Finals',
    eyebrow: 'TCC PRODUCTION · GRAPHIC DESIGN',
    image: 'assets/media/gd-coralejo-finals.webp',
    alt: 'Coralejo Cup Season 1 basketball championship poster',
    description: 'Championship finals key art and tournament poster design for Coralejo Cup Season 1, combining composite athlete photography with bold event typography.',
    fit: 'contain',
    position: 'center',
    service: 'Graphic Design'
  },
  {
    title: 'Stage Presence & Energy',
    eyebrow: 'TCC PRODUCTION · EVENT HOSTING',
    image: 'assets/media/hosting-stage-mc.webp',
    alt: 'Event host on stage energizing a guest under black and gold balloons',
    description: 'Live programme hosting and event coverage, keeping the room engaged with high-energy stage direction and smooth transitions.',
    fit: 'cover',
    position: '50% 18%',
    service: 'Event Hosting'
  }
];

const servicePreviews = {
  'photo-portrait': {
    title: 'Editorial Portrait',
    eyebrow: '01 · PHOTOGRAPHY',
    image: 'assets/media/photo-portrait-flare.webp',
    alt: 'Editorial portrait framed by warm optical light flare',
    description: 'Expressive portrait photography shaped with practical optical flare and clean natural skin tones.',
    fit: 'cover',
    position: '50% 22%',
    service: 'Photography'
  },
  'photo-corporate': {
    title: 'Corporate & Team Photography',
    eyebrow: '01 · PHOTOGRAPHY',
    image: 'assets/media/photo-corporate-team.webp',
    alt: 'Corporate medical team portrait photographed on location',
    description: 'Cohesive group and team portraits photographed cleanly on location for corporate events and partner organizations.',
    fit: 'cover',
    position: '50% 22%',
    service: 'Photography'
  },
  'cd-gala': {
    title: 'Styled Black & Gold Tablescape',
    eyebrow: '03 · CREATIVE DIRECTION',
    image: 'assets/media/cd-gala-tablescape.webp',
    alt: 'Overhead black, emerald, and gold formal dinner tablescape',
    description: 'Visual storytelling and composition balancing dark emerald, metallic gold, and candlelight for formal evening setups.',
    fit: 'cover',
    position: 'center',
    service: 'Creative Direction'
  },
  'cd-prism': {
    title: 'Optical & Atmospheric Framing',
    eyebrow: '03 · CREATIVE DIRECTION',
    image: 'assets/media/cd-prism-table.webp',
    alt: 'Table number four framed through curved optical glass reflections',
    description: 'In-camera prism and glass refraction techniques used to give event details cinematic depth and mood.',
    fit: 'cover',
    position: 'center',
    service: 'Creative Direction'
  },
  'ad-treadmill': {
    title: 'Product Feature Ad — Twins Fitness',
    eyebrow: '04 · ADVERTISEMENT',
    image: 'assets/media/ad-twins-treadmill.webp',
    alt: 'Twins Fitness promotional ad graphic featuring a new treadmill',
    description: 'High-impact social advertisement highlighting new gym equipment features and member benefits for Twins Fitness.',
    fit: 'contain',
    position: 'center',
    service: 'Advertisement'
  },
  'ad-bench': {
    title: 'New Equipment Launch — Twins Fitness',
    eyebrow: '04 · ADVERTISEMENT',
    image: 'assets/media/ad-twins-bench.webp',
    alt: 'Twins Fitness promotional ad graphic featuring a back extension bench',
    description: 'Product callout poster designed for social media feeds to showcase new training gear and targeted benefits.',
    fit: 'contain',
    position: 'center',
    service: 'Advertisement'
  },
  'gd-coralejo': {
    title: 'Championship Poster — Coralejo Cup Finals',
    eyebrow: '05 · GRAPHIC DESIGN',
    image: 'assets/media/gd-coralejo-finals.webp',
    alt: 'Coralejo Cup Season 1 basketball championship finals poster',
    description: 'Custom sports tournament finals poster combining player cutouts, arena lighting, and league branding.',
    fit: 'contain',
    position: 'center',
    service: 'Graphic Design'
  },
  'gd-zumba': {
    title: 'Class Schedule Design — Twins Fitness',
    eyebrow: '05 · GRAPHIC DESIGN',
    image: 'assets/media/gd-twins-zumba.webp',
    alt: 'Twins Fitness Zumba weekly schedule graphic poster',
    description: 'Energetic class schedule poster combining portrait cutout, bold typography, and clear weekly timetable details.',
    fit: 'contain',
    position: 'center',
    service: 'Graphic Design'
  },
  'gd-coach-jerry': {
    title: 'Educational Reel Thumbnail — Twins Fitness',
    eyebrow: '05 · GRAPHIC DESIGN',
    image: 'assets/media/video-coach-jerry.webp',
    alt: 'Twins Fitness educational short-form reel thumbnail with Coach Jerry',
    description: 'High-contrast vertical thumbnail layout designed for Twins Fitness educational reels to stop feed scrolling.',
    fit: 'contain',
    position: 'center',
    service: 'Graphic Design'
  },
  'mkt-coaching': {
    title: 'Coaching Program Promo — Twins Fitness',
    eyebrow: '06 · MARKETING',
    image: 'assets/media/mkt-twins-coaching.webp',
    alt: 'Twins Fitness marketing campaign poster for coaching programs',
    description: 'Conversion-focused promotional creative announcing structured coaching programs for Twins Fitness.',
    fit: 'contain',
    position: 'center',
    service: 'Marketing'
  },
  'mkt-circuit': {
    title: 'Special Class Campaign — Twins Fitness',
    eyebrow: '06 · MARKETING',
    image: 'assets/media/mkt-twins-circuit.webp',
    alt: 'Twins Fitness circuit training special class promo with Coach Natz',
    description: 'Branch-specific special class campaign artwork featuring Coach Natz and clear session call-to-action.',
    fit: 'contain',
    position: 'center',
    service: 'Marketing'
  },
  'event-wedding': {
    title: 'Wedding Ceremony Coverage',
    eyebrow: '07 · EVENT COVERAGE',
    image: 'assets/media/event-wedding-aisle.webp',
    alt: 'Bride escorted down the wedding aisle by her parents',
    description: 'Candid and ceremony documentation preserving milestone moments with natural color and unobtrusive framing.',
    fit: 'cover',
    position: '50% 18%',
    service: 'Event Coverage'
  },
  'event-corporate': {
    title: 'GammaCare APE Corporate Documentation',
    eyebrow: '07 · EVENT COVERAGE',
    image: 'assets/media/event-corporate-ape.webp',
    alt: 'Medical staff assisting an attendee during a GammaCare corporate annual physical exam event',
    description: 'Documentary-style coverage for GammaCare corporate wellness programs and on-site medical drives.',
    fit: 'cover',
    position: '50% 28%',
    service: 'Event Coverage'
  },
  'event-rr-reception': {
    title: 'R&R Reception Entrance',
    eyebrow: '07 · EVENT COVERAGE',
    image: 'assets/media/video-rr-entrance.webp',
    alt: 'Bride and groom making a celebratory wedding reception entrance',
    description: 'Celebratory wedding reception entrance moment captured with crisp action framing and natural color.',
    fit: 'cover',
    position: '50% 22%',
    service: 'Event Coverage'
  },
  'hosting-stage': {
    title: 'Live Stage Hosting & Energy',
    eyebrow: '08 · EVENT HOSTING',
    image: 'assets/media/hosting-stage-mc.webp',
    alt: 'Event host with microphone hyping up a guest on stage under black and gold balloon decor',
    description: 'Engaging on-stage hosting that keeps guests involved and maintains programme momentum throughout the event.',
    fit: 'cover',
    position: '50% 18%',
    service: 'Event Hosting'
  },
  'hosting-crowd': {
    title: 'Audience Engagement & Programme Flow',
    eyebrow: '08 · EVENT HOSTING',
    image: 'assets/media/hosting-crowd.webp',
    alt: 'Guests clapping and cheering together around a candlelit celebration table',
    description: 'Coordinated hosting moments that unite guests, speakers, and celebrants across the room.',
    fit: 'cover',
    position: '50% 22%',
    service: 'Event Hosting'
  },
  'film-macro': {
    title: 'Macro Light & Detail Framing',
    eyebrow: '09 · FILM & CINEMATOGRAPHY',
    image: 'assets/media/film-rings-macro.webp',
    alt: 'Close-up macro shot of gold wedding rings resting on soft white fabric',
    description: 'Deliberate macro framing and soft natural highlights crafted for narrative wedding and brand films.',
    fit: 'cover',
    position: 'center',
    service: 'Film and Cinematography'
  },
  'film-mood': {
    title: 'Color, Depth & Evening Lighting',
    eyebrow: '09 · FILM & CINEMATOGRAPHY',
    image: 'assets/media/film-gala-dessert.webp',
    alt: 'Gold-tiered dessert stand lit warmly against deep teal evening bokeh',
    description: 'Warm practicals paired with rich shadow depth and teal-gold contrast for atmospheric evening cinematography.',
    fit: 'cover',
    position: '50% 35%',
    service: 'Film and Cinematography'
  },
  'equip-cover': {
    title: 'TCC Equipment Rental',
    eyebrow: '10 · EQUIPMENT RENTAL',
    image: 'assets/media/equip-cover.webp',
    alt: 'The Creative Corridor Production Equipment Rental cover card',
    description: 'Production-ready stabilizers, lighting, modifiers, audio gear, and grip equipment available from The Creative Corridor Production.',
    fit: 'contain',
    position: 'center',
    service: 'Equipment Rental'
  },
  'equip-gear': {
    title: 'Available Production Gear',
    eyebrow: '10 · EQUIPMENT RENTAL',
    image: 'assets/media/equip-gear.webp',
    alt: 'Production gear lineup including key lights, gimbal, diffusers, speedlight, wireless microphones, and tripod',
    description: 'Overview of TCC rental equipment including gimbals, key lights, parabolic and lantern diffusers, wireless lavaliers, shotgun mics, speedlights, and tripods. Reach out for availability and a quote.',
    fit: 'contain',
    position: 'center',
    service: 'Equipment Rental'
  },
  'team-corridor': {
    title: 'The Creative Corridor Team',
    eyebrow: '04 · THE PEOPLE',
    image: 'assets/media/team-corridor.webp',
    alt: 'The Creative Corridor Production creative team gathered around a table with laptops, campaign charts, and notebooks',
    description: 'Photographers, filmmakers, designers, hosts, and marketers working under one roof in Caloocan, Philippines.',
    fit: 'cover',
    position: '50% 42%',
    service: 'A little bit of everything'
  }
};

// Only the 5 verified embed-playable YouTube videos (tested via live YT.Player)
const videos = {
  'jrd-ad-1': {
    title: 'JRD Scents Reels Ad 1',
    eyebrow: '04 · ADVERTISEMENT · REEL',
    youtubeId: '9r1-8Da2-Ms',
    duration: '0:50',
    vertical: true,
    description: 'Short-form vertical reel advertisement produced for JRD Scents to drive product attention and social engagement.',
    service: 'Advertisement'
  },
  'flexpress-ad': {
    title: 'Flexpress Video Ad',
    eyebrow: '04 · ADVERTISEMENT · COMMERCIAL',
    youtubeId: 'aPG7YtldHLM',
    duration: '0:14',
    vertical: false,
    description: 'Punchy 14-second commercial food advertisement highlighting texture, sauce pour motion, and brand recall for Flexpress.',
    service: 'Advertisement'
  },
  'twins-merch': {
    title: 'Twins Merch Ad 1',
    eyebrow: '02 · VIDEOGRAPHY · ADVERTISEMENT',
    youtubeId: '7Z1e42ylf-g',
    duration: '0:40',
    vertical: true,
    description: 'Dynamic vertical apparel promotion produced for Twins Fitness combining fast cuts, attitude, and clean product showcase.',
    service: 'Videography'
  },
  'gammacare-ape': {
    title: 'GammaCare APE Highlight 2026',
    eyebrow: '06 · MARKETING · CORPORATE FILM',
    youtubeId: 'BZJC_jJukRY',
    duration: '2:10',
    vertical: false,
    description: 'Corporate event and brand marketing highlight documenting GammaCare Medical Services during their 2026 Annual Physical Exam drive.',
    service: 'Marketing'
  },
  'vincentiments': {
    title: 'Vincentiments Video Highlight',
    eyebrow: '06 · MARKETING · ADVERTISEMENT',
    youtubeId: 'TgkQqHaDAa4',
    duration: '2:25',
    vertical: false,
    description: 'Documentary-style production highlight capturing craft, workspace storytelling, and brand atmosphere for Vincentiments.',
    service: 'Marketing'
  }
};

// ---------------------------------------------------------------------------
// Unified Modal Preview (Images + On-Demand 16:9 / 9:16 YouTube Player)
// ---------------------------------------------------------------------------
const dialog = document.querySelector('#project-dialog');
function openPreview(item) {
  if (!item) return;
  const image = document.querySelector('#project-image');
  const videoHost = document.querySelector('#project-video');
  const externalLink = document.querySelector('#project-external');

  document.querySelector('#project-eyebrow').textContent = item.eyebrow || 'TCC PRODUCTION';
  document.querySelector('#project-title').textContent = item.title;
  document.querySelector('#project-description').textContent = item.description;
  dialog.dataset.service = item.service || '';

  if (item.youtubeId) {
    image.hidden = true;
    image.removeAttribute('src');
    videoHost.hidden = false;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube.com/embed/${item.youtubeId}?autoplay=1&rel=0&playsinline=1`;
    iframe.title = item.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    videoHost.replaceChildren(iframe);
    externalLink.href = `https://www.youtube.com/watch?v=${item.youtubeId}&list=PLTArMIafuv-c`;
    externalLink.hidden = false;
    dialog.classList.remove('is-poster');
    dialog.classList.add('is-video');
    dialog.classList.toggle('is-vertical-video', Boolean(item.vertical));
  } else {
    videoHost.replaceChildren();
    videoHost.hidden = true;
    externalLink.hidden = true;
    externalLink.removeAttribute('href');
    image.hidden = false;
    image.src = item.image;
    image.alt = item.alt;
    image.style.objectPosition = item.position || 'center';
    dialog.classList.remove('is-video', 'is-vertical-video');
    dialog.classList.toggle('is-poster', item.fit === 'contain');
  }

  dialog.showModal();
  document.body.classList.add('dialog-open');
}

document.querySelectorAll('[data-project]').forEach(card => card.addEventListener('click', () => {
  openPreview(projects[Number(card.dataset.project)]);
}));
document.querySelectorAll('[data-preview]').forEach(frame => frame.addEventListener('click', () => {
  openPreview(servicePreviews[frame.dataset.preview]);
}));
document.querySelectorAll('[data-video]').forEach(button => button.addEventListener('click', () => {
  const base = videos[button.dataset.video];
  if (!base) return;
  openPreview(button.dataset.service ? { ...base, service: button.dataset.service } : base);
}));
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
document.querySelector('#project-cta').addEventListener('click', () => {
  if (dialog.dataset.service) {
    const select = document.querySelector('#service');
    select.value = dialog.dataset.service;
    select.dispatchEvent(new Event('input', { bubbles: true }));
  }
  document.body.classList.remove('dialog-open');
  if (dialog.open) dialog.close();
  document.querySelector('#name').focus({ preventScroll: true });
});
document.querySelector('#project-external').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  document.querySelector('#project-video').replaceChildren();
  dialog.classList.remove('is-video', 'is-vertical-video');
});

// ---------------------------------------------------------------------------
// Results Chart Interaction & One-Shot Reveal + Reviews Reel Toggle
// ---------------------------------------------------------------------------
const resultsSection = document.querySelector('#results');
if (resultsSection) {
  if (motion.matches || !('IntersectionObserver' in window)) {
    resultsSection.classList.add('is-in-view');
  } else {
    const resultsObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        resultsSection.classList.add('is-in-view');
        resultsObserver.disconnect();
      }
    }, { threshold: 0.18 });
    resultsObserver.observe(resultsSection);
  }
}

const chartReadout = document.querySelector('#chart-readout');
const chartGroups = [...document.querySelectorAll('.chart-group[data-campaign]')];
const campaignDetails = [
  'Campaign 01 — 7,714 impressions · 6,310 unique reach · 81.8% unique rate',
  'Campaign 02 — 36,367 impressions · 15,974 unique reach · 43.9% unique rate',
  'Peak Run · Campaign 03 — 46,221 impressions · 40,877 unique reach · 88.4% unique'
];
function selectCampaignBar(idx) {
  chartGroups.forEach((group, i) => group.classList.toggle('is-active', i === idx));
  if (chartReadout && campaignDetails[idx]) chartReadout.textContent = campaignDetails[idx];
}
chartGroups.forEach((group, idx) => {
  group.addEventListener('mouseenter', () => selectCampaignBar(idx));
  group.addEventListener('focus', () => selectCampaignBar(idx));
  group.addEventListener('click', () => selectCampaignBar(idx));
  group.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectCampaignBar(idx);
    }
  });
});

const reviewsMarquee = document.querySelector('#reviews-marquee');
const reviewsTrack = reviewsMarquee?.querySelector('.reviews-track');
const reviewsGroup = reviewsTrack?.querySelector('.reviews-group');
if (reviewsMarquee && reviewsTrack && reviewsGroup) {
  let loopWidth = reviewsGroup.offsetWidth;
  let offset = 0;
  let velocity = 0;
  let isDown = false;
  let axis = null;
  let isHovered = false;
  let isFocused = false;
  let isVisible = true;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let startOffset = 0;
  let lastX = 0;
  let lastTime = 0;
  let prevFrameTime = performance.now();

  const wrapOffset = v => (loopWidth > 0 ? ((v % loopWidth) + loopWidth) % loopWidth : 0);
  const measureLoop = () => {
    loopWidth = reviewsGroup.offsetWidth;
    offset = wrapOffset(offset);
  };

  if ('ResizeObserver' in window) {
    new ResizeObserver(measureLoop).observe(reviewsGroup);
  }
  window.addEventListener('resize', measureLoop, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.01 }).observe(reviewsMarquee);
  }

  function stepReviews(now) {
    const dt = Math.min(48, Math.max(0, now - prevFrameTime));
    prevFrameTime = now;

    if (!motion.matches && isVisible && !document.hidden && loopWidth > 0) {
      if (isDown && axis === 'x') {
        // offset updates 1:1 inside pointermove
      } else if (Math.abs(velocity) > 0.02) {
        offset = wrapOffset(offset - velocity * dt);
        velocity *= Math.pow(0.92, dt / 16);
      } else if (!isHovered && !isFocused) {
        velocity = 0;
        const speed = phoneLayout.matches ? 28 : 34;
        offset = wrapOffset(offset + (speed * dt) / 1000);
      }
      reviewsTrack.style.transform = `translate3d(${-offset}px, 0, 0)`;
    } else if (motion.matches) {
      reviewsTrack.style.transform = '';
    }

    requestAnimationFrame(stepReviews);
  }
  requestAnimationFrame(stepReviews);

  reviewsMarquee.addEventListener('pointerdown', e => {
    if (motion.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
    isDown = true;
    axis = null;
    activePointerId = e.pointerId;
    startX = lastX = e.clientX;
    startY = e.clientY;
    startOffset = offset;
    lastTime = performance.now();
    velocity = 0;
  });

  reviewsMarquee.addEventListener('pointermove', e => {
    if (!isDown || e.pointerId !== activePointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!axis) {
      if (Math.hypot(dx, dy) < 5) return;
      axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (axis === 'y') {
        isDown = false;
        activePointerId = null;
        return;
      }
      reviewsMarquee.classList.add('is-dragging');
      try { reviewsMarquee.setPointerCapture(e.pointerId); } catch {}
    }

    const now = performance.now();
    const dt = Math.max(8, now - lastTime);
    const instantV = (e.clientX - lastX) / dt;
    velocity = velocity * 0.4 + instantV * 0.6;
    lastX = e.clientX;
    lastTime = now;
    offset = wrapOffset(startOffset - dx);
  });

  function endDrag(e) {
    if (!isDown || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
    isDown = false;
    axis = null;
    reviewsMarquee.classList.remove('is-dragging');
    velocity = Math.max(-1.6, Math.min(1.6, velocity));
    if (activePointerId !== null) {
      try {
        if (reviewsMarquee.hasPointerCapture(activePointerId)) {
          reviewsMarquee.releasePointerCapture(activePointerId);
        }
      } catch {}
    }
    activePointerId = null;
  }

  reviewsMarquee.addEventListener('pointerup', endDrag);
  reviewsMarquee.addEventListener('pointercancel', endDrag);
  reviewsMarquee.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') isHovered = true;
  });
  reviewsMarquee.addEventListener('pointerleave', () => {
    isHovered = false;
  });
  reviewsMarquee.addEventListener('focusin', () => { isFocused = true; });
  reviewsMarquee.addEventListener('focusout', e => {
    if (!reviewsMarquee.contains(e.relatedTarget)) isFocused = false;
  });
  reviewsMarquee.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      offset = wrapOffset(offset + 320);
      reviewsTrack.style.transform = `translate3d(${-offset}px, 0, 0)`;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      offset = wrapOffset(offset - 320);
      reviewsTrack.style.transform = `translate3d(${-offset}px, 0, 0)`;
    }
  });
}

// ---------------------------------------------------------------------------
// Contact form: client validation + mailto draft handoff
// ---------------------------------------------------------------------------
const form = document.querySelector('#contact-form');
const draftLink = document.querySelector('#email-draft');
const formStatus = document.querySelector('#form-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = form.elements.name, message = form.elements.message;
  name.setCustomValidity(name.value.trim() ? '' : 'Please enter your name.');
  message.setCustomValidity(message.value.trim() ? '' : 'Please tell us a little about your project.');
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const subject = `Project inquiry: ${data.get('service')}`;
  const body = `Hi TCC,\n\n${String(data.get('message')).trim()}\n\nName: ${String(data.get('name')).trim()}\nEmail: ${data.get('email')}\nService: ${data.get('service')}\n`;
  draftLink.href = `mailto:thecreativecorridor2@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  draftLink.hidden = false;
  formStatus.textContent = 'Your draft is ready. Open it in your email app to review and send. You can also email thecreativecorridor2@gmail.com directly.';
  draftLink.focus({ preventScroll: true });
});
form.addEventListener('input', event => {
  if (event.target.setCustomValidity) event.target.setCustomValidity('');
  draftLink.hidden = true;
  draftLink.removeAttribute('href');
  formStatus.textContent = '';
});
document.querySelector('#year').textContent = new Date().getFullYear();
