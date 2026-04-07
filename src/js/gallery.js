/* ============================================================
   JAMES PLANT PHOTOGRAPHY — gallery.js
   Hydrates statically-rendered gallery grid.
   Photos are pre-rendered at build time (SEO-friendly).
   JS adds: collection filtering + lightbox + touch swipe.
   ============================================================ */

const grid     = document.getElementById('gallery-grid');
const tabs     = document.querySelectorAll('.tab-btn');
const lightbox = document.getElementById('lightbox');
const lbImg    = document.getElementById('lightbox-img');
const lbClose  = document.getElementById('lightbox-close');
const lbPrev   = document.getElementById('lightbox-prev');
const lbNext   = document.getElementById('lightbox-next');
const lbCounter = document.getElementById('lightbox-counter');

// All items — read from pre-rendered DOM, no fetch needed
const allItems = Array.from(grid.querySelectorAll('.gallery-item'));

let filteredItems = allItems;
let currentIndex  = 0;

// ---- Collection filtering --------------------------------------

function filterCollection(collection) {
  filteredItems = collection === 'all'
    ? allItems
    : allItems.filter((el) => el.dataset.collection === collection);

  allItems.forEach((el) => {
    const visible = filteredItems.includes(el);
    el.style.display = visible ? '' : 'none';
    el.setAttribute('aria-hidden', visible ? 'false' : 'true');
  });
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    filterCollection(tab.dataset.collection);
  });
});

// ---- Wire up lightbox click handlers --------------------------

allItems.forEach((item, i) => {
  item.addEventListener('click', () => {
    // Index within the current filtered set
    const filteredIndex = filteredItems.indexOf(item);
    if (filteredIndex === -1) return;
    openLightbox(filteredIndex);
  });
});

// ---- Lightbox -------------------------------------------------

function openLightbox(index) {
  currentIndex = index;
  showLightboxImage(currentIndex);
  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
  lbClose.focus();
}

function closeLightbox() {
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
}

function showLightboxImage(index) {
  const item = filteredItems[index];
  const src  = item.dataset.src;
  const alt  = item.dataset.alt;

  lbImg.classList.add('loading');
  const tmp   = new Image();
  tmp.onload  = () => {
    lbImg.src = src;
    lbImg.alt = alt;
    lbImg.classList.remove('loading');
  };
  tmp.src = src;

  lbCounter.textContent = `${index + 1} / ${filteredItems.length}`;
}

function prevImage() {
  currentIndex = (currentIndex - 1 + filteredItems.length) % filteredItems.length;
  showLightboxImage(currentIndex);
}

function nextImage() {
  currentIndex = (currentIndex + 1) % filteredItems.length;
  showLightboxImage(currentIndex);
}

lbClose.addEventListener('click', closeLightbox);
lbPrev.addEventListener('click', prevImage);
lbNext.addEventListener('click', nextImage);

lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('open')) return;
  if (e.key === 'Escape')     closeLightbox();
  if (e.key === 'ArrowLeft')  prevImage();
  if (e.key === 'ArrowRight') nextImage();
});

// Touch swipe
let touchStartX = 0;
lightbox.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
}, { passive: true });
lightbox.addEventListener('touchend', (e) => {
  const delta = touchStartX - e.changedTouches[0].clientX;
  if (Math.abs(delta) > 50) delta > 0 ? nextImage() : prevImage();
}, { passive: true });
