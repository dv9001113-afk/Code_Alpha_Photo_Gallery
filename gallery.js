/* ============================================================
   gallery.js  — Image Gallery: filters, lightbox, nav, keyboard
   ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
     1. DATA — collect all gallery items once
  ---------------------------------------------------------- */
  const grid        = document.getElementById('galleryGrid');
  const noResults   = document.getElementById('noResults');
  const allItems    = Array.from(document.querySelectorAll('.gallery-item'));

  /* Build an array of image data from the DOM */
  const imageData = allItems.map(item => ({
    src      : item.querySelector('img').src,
    alt      : item.querySelector('img').alt,
    title    : item.querySelector('.overlay-title').textContent,
    category : item.dataset.category,
    index    : parseInt(item.dataset.index, 10),
  }));

  /* Tracks which items are currently visible (after filtering) */
  let visibleData = [...imageData];

  /* ----------------------------------------------------------
     2. CATEGORY FILTER
  ---------------------------------------------------------- */
  const filterBtns = document.querySelectorAll('.filter-btn');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active state
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      let delay = 0;

      allItems.forEach(item => {
        const match = filter === 'all' || item.dataset.category === filter;
        if (match) {
          item.classList.remove('hidden');
          item.classList.remove('fade-in');
          // Stagger fade-in animation
          setTimeout(() => item.classList.add('fade-in'), delay);
          delay += 60;
        } else {
          item.classList.add('hidden');
          item.classList.remove('fade-in');
        }
      });

      // Update visibleData for lightbox navigation
      visibleData = imageData.filter(d =>
        filter === 'all' || d.category === filter
      );

      // Show "no results" if none match
      const anyVisible = allItems.some(i => !i.classList.contains('hidden'));
      noResults.classList.toggle('hidden', anyVisible);
    });
  });

  /* ----------------------------------------------------------
     3. LIGHTBOX — elements
  ---------------------------------------------------------- */
  const lightbox  = document.getElementById('lightbox');
  const backdrop  = document.getElementById('lightboxBackdrop');
  const lbClose   = document.getElementById('lbClose');
  const lbImg     = document.getElementById('lbImg');
  const lbTitle   = document.getElementById('lbTitle');
  const lbCounter = document.getElementById('lbCounter');
  const lbPrev    = document.getElementById('lbPrev');
  const lbNext    = document.getElementById('lbNext');

  let currentIndex = 0;   // index within visibleData
  let activeFilter = 'none';

  /* ----------------------------------------------------------
     4. OPEN LIGHTBOX
  ---------------------------------------------------------- */
  function openLightbox(globalIndex) {
    // Find position in visibleData
    const pos = visibleData.findIndex(d => d.index === globalIndex);
    currentIndex = pos !== -1 ? pos : 0;
    activeFilter = 'none';
    resetCSSFilter();
    renderLightbox();
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ----------------------------------------------------------
     5. RENDER CURRENT IMAGE IN LIGHTBOX
  ---------------------------------------------------------- */
  function renderLightbox(direction = 0) {
    const data = visibleData[currentIndex];
    if (!data) return;

    // Animate swap
    lbImg.classList.add('swapping');
    setTimeout(() => {
      lbImg.src = data.src;
      lbImg.alt = data.alt;
      lbTitle.textContent = data.title;
      lbCounter.textContent = `${currentIndex + 1} / ${visibleData.length}`;
      lbImg.style.filter = activeFilter === 'none' ? '' : activeFilter;
      lbImg.classList.remove('swapping');
    }, 220);

    // Disable nav at boundaries
    lbPrev.disabled = currentIndex === 0;
    lbNext.disabled = currentIndex === visibleData.length - 1;
    lbPrev.style.opacity = currentIndex === 0 ? '0.3' : '1';
    lbNext.style.opacity = currentIndex === visibleData.length - 1 ? '0.3' : '1';
  }

  /* ----------------------------------------------------------
     6. NAVIGATION
  ---------------------------------------------------------- */
  function goNext() {
    if (currentIndex < visibleData.length - 1) {
      currentIndex++;
      renderLightbox(1);
    }
  }

  function goPrev() {
    if (currentIndex > 0) {
      currentIndex--;
      renderLightbox(-1);
    }
  }

  lbNext.addEventListener('click', goNext);
  lbPrev.addEventListener('click', goPrev);
  lbClose.addEventListener('click', closeLightbox);
  backdrop.addEventListener('click', closeLightbox);

  /* Keyboard navigation */
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    switch (e.key) {
      case 'ArrowRight': goNext(); break;
      case 'ArrowLeft':  goPrev(); break;
      case 'Escape':     closeLightbox(); break;
    }
  });

  /* ----------------------------------------------------------
     7. ATTACH OPEN HANDLER TO EACH CARD
  ---------------------------------------------------------- */
  allItems.forEach(item => {
    // Click on card or zoom button opens lightbox
    item.addEventListener('click', (e) => {
      openLightbox(parseInt(item.dataset.index, 10));
    });

    // Prevent double-firing when clicking zoom button (it's inside the item)
    item.querySelector('.zoom-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(parseInt(item.dataset.index, 10));
    });
  });

  /* ----------------------------------------------------------
     8. CSS IMAGE FILTERS (Bonus feature)
  ---------------------------------------------------------- */
  const lbFilterBtns = document.querySelectorAll('.lb-filter-btn');

  function resetCSSFilter() {
    lbFilterBtns.forEach(b => b.classList.remove('active'));
    lbFilterBtns[0].classList.add('active');
    activeFilter = 'none';
  }

  lbFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      lbFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filterCss;
      lbImg.style.filter = activeFilter === 'none' ? '' : activeFilter;
    });
  });

  /* ----------------------------------------------------------
     9. TOUCH / SWIPE SUPPORT
  ---------------------------------------------------------- */
  let touchStartX = 0;

  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    const diff = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(diff) > 50) {
      diff < 0 ? goNext() : goPrev();
    }
  }, { passive: true });

  /* ----------------------------------------------------------
     10. BACK TO TOP BUTTON
  ---------------------------------------------------------- */
  const backToTop = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    backToTop.classList.toggle('visible', window.scrollY > 300);
  }, { passive: true });

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ----------------------------------------------------------
     11. INITIAL FADE-IN for all cards on page load
  ---------------------------------------------------------- */
  allItems.forEach((item, i) => {
    item.classList.add('fade-in');
    item.style.animationDelay = `${i * 60}ms`;
  });

})();
