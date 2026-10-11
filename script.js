/* The site remains readable without JavaScript; interactions enhance the HTML. */
document.documentElement.classList.add('has-js');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phoneLayout = window.matchMedia('(max-width: 760px)');

// A frosted mobile menu with keyboard and outside-click dismissal.
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu(); menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
phoneLayout.addEventListener('change', closeMenu);

// Each discipline has a shareable URL, a complete panel, and an enquiry action.
const serviceBrowser = document.querySelector('.service-browser');
const serviceTabs = [...document.querySelectorAll('.service-tab')];
const servicePanels = [...document.querySelectorAll('.service-panel')];
const tabList = document.querySelector('.service-tabs');
let activeService = 0;
function setServiceOrientation() {
  tabList.setAttribute('aria-orientation', phoneLayout.matches ? 'horizontal' : 'vertical');
}
function selectService(index, {focus = false, history = false} = {}) {
  activeService = (index + serviceTabs.length) % serviceTabs.length;
  const selected = serviceTabs[activeService];
  serviceTabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === activeService));
    tab.tabIndex = i === activeService ? 0 : -1;
  });
  servicePanels.forEach(panel => { panel.hidden = panel.id !== selected.getAttribute('aria-controls'); });
  document.querySelector('#service-count').textContent = `${String(activeService + 1).padStart(2, '0')} / ${serviceTabs.length}`;
  if (focus) selected.focus({preventScroll: true});
  if (phoneLayout.matches) {
    const tab = selected.getBoundingClientRect(), list = tabList.getBoundingClientRect();
    if (tab.left < list.left) tabList.scrollLeft += tab.left - list.left - 8;
    else if (tab.right > list.right) tabList.scrollLeft += tab.right - list.right + 8;
  }
  const hash = '#' + selected.getAttribute('aria-controls');
  if (history && location.hash !== hash) window.history.pushState(null, '', hash);
}
serviceTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectService(index, {history: true}));
  tab.addEventListener('keydown', event => {
    const forward = phoneLayout.matches ? 'ArrowRight' : 'ArrowDown';
    const backward = phoneLayout.matches ? 'ArrowLeft' : 'ArrowUp';
    let next;
    if (event.key === forward) next = index + 1;
    else if (event.key === backward) next = index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = serviceTabs.length - 1;
    else return;
    event.preventDefault(); selectService(next, {focus: true, history: true});
  });
});
function restoreService(scroll = false) {
  const index = serviceTabs.findIndex(tab => '#' + tab.getAttribute('aria-controls') === location.hash);
  if (index < 0) return false;
  selectService(index);
  if (scroll) document.querySelector('#services').scrollIntoView({behavior: 'instant', block: 'start'});
  return true;
}
selectService(0); setServiceOrientation();
serviceBrowser.classList.add('is-ready');
restoreService();
window.addEventListener('load', () => restoreService(true), {once: true});
window.addEventListener('hashchange', () => restoreService(true));
window.addEventListener('popstate', () => {
  if (!restoreService(true) && location.hash === '#services') selectService(0);
});
phoneLayout.addEventListener('change', () => {setServiceOrientation(); selectService(activeService);});
document.querySelector('.service-prev').addEventListener('click', () => selectService(activeService - 1, {history: true}));
document.querySelector('.service-next').addEventListener('click', () => selectService(activeService + 1, {history: true}));
document.querySelectorAll('.service-inquire').forEach(link => link.addEventListener('click', () => {
  document.querySelector('#service').value = link.dataset.service;
  document.querySelector('#service').dispatchEvent(new Event('input', {bubbles: true}));
  document.querySelector('#name').focus({preventScroll: true});
}));

// Blur-to-focus reveals run once using a shared observer.
if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('is-pending');
      entry.target.classList.add('fr-active');
      observer.unobserve(entry.target);
    });
  }, {threshold: 0.08});
  document.querySelectorAll('.focus-reveal').forEach(heading => {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(word => {
        if (!word || /^\s+$/.test(word)) fragment.append(document.createTextNode(word));
        else {
          const span = document.createElement('span');
          span.className = 'fr-word'; span.textContent = word;
          span.style.transitionDelay = `${index++ * 55}ms`;
          fragment.append(span);
        }
      });
      node.replaceWith(fragment);
    });
    observer.observe(heading);
  });
  document.querySelectorAll('.reveal').forEach(element => {
    if (element.getBoundingClientRect().top > window.innerHeight) element.classList.add('is-pending');
    observer.observe(element);
  });
  motion.addEventListener('change', event => {
    if (!event.matches) return;
    document.querySelectorAll('.is-pending').forEach(el => el.classList.remove('is-pending'));
    document.querySelectorAll('.focus-reveal').forEach(el => el.classList.add('fr-active'));
    observer.disconnect();
  });
}

// Existing images are visual references, not claimed TCC client work.
const projects = [
  {title: 'In the frame', image: 'assets/editorial.jpg', alt: 'Editorial portrait reference', description: 'A visual direction for an editorial portrait series, exploring personality, light, and composition. This is reference imagery only, not a completed TCC client project.'},
  {title: 'The finer details', image: 'assets/product.jpg', alt: 'Product photography reference', description: 'A placeholder for a considered brand campaign, bringing product photography and art direction together. This reference image illustrates a possible creative direction, not completed TCC work.'},
  {title: 'After the lights', image: 'assets/event.jpg', alt: 'Live concert reference', description: 'A preview of the energy and atmosphere an event story can capture. This is a photographic placeholder; no TCC event coverage or video is represented here.'},
  {title: 'Behind the story', image: 'assets/hero.jpg', alt: 'Film production reference', description: 'A behind-the-scenes visual reference for film and cinematography. Replace this placeholder with a TCC production, its credits, and a finished film when available.'}
];
const dialog = document.querySelector('#project-dialog');
document.querySelectorAll('[data-project]').forEach(card => card.addEventListener('click', () => {
  const project = projects[Number(card.dataset.project)];
  document.querySelector('#project-title').textContent = project.title;
  document.querySelector('#project-description').textContent = project.description;
  const image = document.querySelector('#project-image');
  image.src = project.image; image.alt = project.alt;
  dialog.showModal(); document.body.classList.add('dialog-open');
}));
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.querySelector('a').addEventListener('click', () => {
  dialog.close(); document.querySelector('#name').focus({preventScroll: true});
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));

// Prepare a reviewable mailto draft. There is no server and no automatic sending.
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
  draftLink.focus({preventScroll: true});
});
form.addEventListener('input', event => {
  if (event.target.setCustomValidity) event.target.setCustomValidity('');
  draftLink.hidden = true; draftLink.removeAttribute('href'); formStatus.textContent = '';
});
document.querySelector('#year').textContent = new Date().getFullYear();
