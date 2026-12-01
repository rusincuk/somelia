/**
 * =============================================================================
 * SOMELIA — Інтерактивне фільтрування та керування обраними позиціями (favorites.html)
 * =============================================================================
 */
document.addEventListener('DOMContentLoaded', function () {
  const chips = document.querySelectorAll('#favorites-filters .chip');
  const grid = document.getElementById('favorites-grid');
  const emptyState = document.getElementById('favorites-empty');
  const restoreBtn = document.getElementById('favorites-restore-btn');
  const heroTotalLabel = document.getElementById('favorites-hero-count');

  let activeFilter = 'all';

  function getCards() {
    return Array.from(document.querySelectorAll('#favorites-grid .pair-card'));
  }

  function updateCountsAndVisibility() {
    const cards = getCards();
    const visibleAll = cards.filter(function (c) { return !c.dataset.removed; });
    const pairCount = visibleAll.filter(function (c) { return c.dataset.category === 'pair'; }).length;
    const cheeseCount = visibleAll.filter(function (c) { return c.dataset.category === 'cheese'; }).length;

    chips.forEach(function (chip) {
      const type = chip.dataset.filter;
      if (type === 'all') chip.textContent = 'Всі збережені (' + visibleAll.length + ')';
      if (type === 'pair') chip.textContent = 'Готові пари (' + pairCount + ')';
      if (type === 'cheese') chip.textContent = 'Сири (' + cheeseCount + ')';
    });

    if (heroTotalLabel) {
      heroTotalLabel.textContent = 'Збережено позицій: ' + visibleAll.length;
    }

    let shownCount = 0;
    cards.forEach(function (card) {
      if (card.dataset.removed === 'true') {
        card.style.display = 'none';
        return;
      }
      const matches = activeFilter === 'all' || card.dataset.category === activeFilter;
      card.style.display = matches ? '' : 'none';
      if (matches) shownCount++;
    });

    if (emptyState && grid) {
      emptyState.style.display = shownCount === 0 ? 'block' : 'none';
      grid.style.display = shownCount === 0 ? 'none' : '';
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      activeFilter = chip.dataset.filter || 'all';
      updateCountsAndVisibility();
    });
  });

  document.querySelectorAll('.btn-remove-fav').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = btn.closest('.pair-card');
      if (!card) return;
      card.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(0.96)';
      setTimeout(function () {
        card.dataset.removed = 'true';
        updateCountsAndVisibility();
      }, 220);
    });
  });

  if (restoreBtn) {
    restoreBtn.addEventListener('click', function () {
      getCards().forEach(function (card) {
        delete card.dataset.removed;
        card.style.opacity = '1';
        card.style.transform = '';
      });
      activeFilter = 'all';
      chips.forEach(function (c) {
        c.classList.toggle('active', c.dataset.filter === 'all');
      });
      updateCountsAndVisibility();
    });
  }

  updateCountsAndVisibility();
});
