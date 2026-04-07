/* ============================================================
   JAMES PLANT PHOTOGRAPHY — main.js
   Shared: nav overlay, background slideshow, page transitions
   ============================================================ */

// ---- Nav overlay ------------------------------------------------

const navTrigger = document.getElementById('nav-trigger');
const navOverlay = document.getElementById('nav-overlay');

function openNav() {
  navOverlay.classList.add('open');
  navTrigger.classList.add('open');
  navTrigger.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeNav() {
  navOverlay.classList.remove('open');
  navTrigger.classList.remove('open');
  navTrigger.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

function toggleNav() {
  navOverlay.classList.contains('open') ? closeNav() : openNav();
}

navTrigger.addEventListener('click', toggleNav);

// Close on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navOverlay.classList.contains('open')) closeNav();
});

// Close when a nav link is clicked (navigation will follow href)
navOverlay.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeNav);
});

// Highlight active nav item
const currentPath = window.location.pathname.replace(/\/$/, '') || '/index.html';
navOverlay.querySelectorAll('a').forEach((link) => {
  const href = link.getAttribute('href').replace(/\/$/, '');
  if (
    href === currentPath ||
    (href === '/index.html' && (currentPath === '' || currentPath === '/'))
  ) {
    link.classList.add('active');
  }
});

// ---- Background slideshow --------------------------------------

const slideshowEl = document.getElementById('bg-slideshow');

if (slideshowEl) {
  fetch('/data/collections.json')
    .then((r) => r.json())
    .then(({ slideshow }) => {
      if (!slideshow || slideshow.length === 0) return;

      // Shuffle
      const shuffled = slideshow
        .map((v) => ({ v, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map(({ v }) => v);

      // Build slide elements
      shuffled.forEach((src, i) => {
        const div = document.createElement('div');
        div.className = 'bg-slide' + (i === 0 ? ' active' : '');
        div.style.backgroundImage = `url('/img/photos/${src}')`;
        slideshowEl.appendChild(div);
      });

      const slides = slideshowEl.querySelectorAll('.bg-slide');
      let current = 0;

      setInterval(() => {
        slides[current].classList.remove('active');
        current = (current + 1) % slides.length;
        slides[current].classList.add('active');
      }, 10000);
    })
    .catch(() => {
      // Silently fail — page still works without slideshow
    });
}
