/**
 * =============================================================================
 * SOMELIA — Інтерактивна фільтрація каталогів (wine-catalog.html, cheese-catalog.html)
 * Забезпечує плавне перемикання кнопок-пігулок, фасетну фільтрацію та скидання
 * =============================================================================
 */
document.addEventListener('DOMContentLoaded', function () {
  const form = document.querySelector('.cheese-filter-form');
  if (!form) return;

  const fieldsets = Array.from(form.querySelectorAll('fieldset.filter-group'));
  const pills = Array.from(form.querySelectorAll('.btn-filter-pill'));
  const applyBtn = form.querySelector('.btn-primary-dark');
  const resetBtn = form.querySelector('button[type="reset"]');
  const collectionSection = document.querySelector('.collection-section');
  const cardsGrid = document.querySelector('.collection-section .cards-grid');
  const cards = Array.from(document.querySelectorAll('.collection-section .cheese-craft-card'));

  if (!cardsGrid || cards.length === 0) return;

  // Створюємо блок порожнього стану, якщо жодна картка не підходить під фільтр
  let emptyState = document.getElementById('catalog-empty-state');
  if (!emptyState) {
    emptyState = document.createElement('div');
    emptyState.id = 'catalog-empty-state';
    emptyState.style.cssText =
      'display:none; text-align:center; padding:48px 24px; background:rgba(255,255,255,0.06); border:1px dashed rgba(235,213,155,0.35); border-radius:16px; margin-bottom:24px;';
    emptyState.innerHTML =
      '<p style="font-family:var(--font-serif); font-size:1.35rem; color:#FFFFFF; margin-bottom:8px;">За обраними параметрами позицій не знайдено</p>' +
      '<p style="font-size:0.9rem; color:#D6CFC3; margin-bottom:20px;">Спробуйте обрати іншу комбінацію фільтрів або перегляньте всю колекцію.</p>' +
      '<button type="button" id="catalog-show-all-btn" class="btn btn-gold">Показати всю колекцію</button>';
    cardsGrid.parentNode.insertBefore(emptyState, cardsGrid);
  }

  // Текстовий індикатор результату біля кнопок
  let statusEl = form.querySelector('.filter-status-note');
  if (!statusEl) {
    statusEl = document.createElement('p');
    statusEl.className = 'filter-status-note';
    statusEl.setAttribute('aria-live', 'polite');
    form.appendChild(statusEl);
  }

  function applyFilters(shouldScroll) {
    // Збираємо активні фільтри по групах (OR всередині групи, AND між групами)
    const activeByGroup = fieldsets
      .map(function (fs) {
        return Array.from(fs.querySelectorAll('.btn-filter-pill.active')).map(function (b) {
          return b.textContent.trim().toLowerCase();
        });
      })
      .filter(function (group) {
        return group.length > 0;
      });

    let visibleCount = 0;

    cards.forEach(function (card) {
      const rawTags = (card.dataset.tags || '').toLowerCase();
      const cardTags = rawTags.split(',').map(function (t) { return t.trim(); });

      const matches =
        activeByGroup.length === 0 ||
        activeByGroup.every(function (groupTags) {
          return groupTags.some(function (tag) {
            return cardTags.includes(tag);
          });
        });

      card.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      if (matches) {
        card.style.display = '';
        requestAnimationFrame(function () {
          card.style.opacity = '1';
          card.style.transform = '';
        });
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    cardsGrid.style.display = visibleCount === 0 ? 'none' : '';
    emptyState.style.display = visibleCount === 0 ? 'block' : 'none';

    const totalSelected = pills.filter(function (p) { return p.classList.contains('active'); }).length;
    if (totalSelected === 0) {
      statusEl.textContent = 'Показано всю колекцію (' + cards.length + ' позиції).';
    } else {
      statusEl.textContent = 'Активних фільтрів: ' + totalSelected + ' • Знайдено позицій: ' + visibleCount;
    }

    if (shouldScroll && collectionSection) {
      collectionSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Плавне перемикання пігулок
  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      const isActive = pill.classList.toggle('active');
      pill.setAttribute('aria-pressed', String(isActive));
      applyFilters(false);
    });
  });

  // Кнопка «Застосувати фільтри»
  if (applyBtn) {
    applyBtn.addEventListener('click', function () {
      applyFilters(true);
    });
  }

  // Кнопка «Скинути»
  function resetAllFilters() {
    pills.forEach(function (pill) {
      pill.classList.remove('active');
      pill.setAttribute('aria-pressed', 'false');
    });
    applyFilters(false);
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function (e) {
      e.preventDefault();
      resetAllFilters();
    });
  }

  const showAllBtn = document.getElementById('catalog-show-all-btn');
  if (showAllBtn) {
    showAllBtn.addEventListener('click', resetAllFilters);
  }
});
