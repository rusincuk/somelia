/**
 * =============================================================================
 * SOMELIA — Інтерактивне фільтрування та керування обраними позиціями (favorites.html)
 * =============================================================================
 */
document.addEventListener('DOMContentLoaded', function () {
  const STORAGE_KEY = 'somelia_saved_pairs';
  const chips = document.querySelectorAll('#favorites-filters .chip');
  const grid = document.getElementById('favorites-grid');
  const emptyState = document.getElementById('favorites-empty');
  const restoreBtn = document.getElementById('favorites-restore-btn');
  const heroTotalLabel = document.getElementById('favorites-hero-count');

  let activeFilter = 'all';

  function getCards() {
    return Array.from(document.querySelectorAll('#favorites-grid .pair-card'));
  }

  function normalizeTitle(str) {
    return String(str || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function readSavedPairs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function removeSavedPairFromStorage(cheeseId, wineId) {
    try {
      const filtered = readSavedPairs().filter(function (item) {
        return !(item.cheeseId === cheeseId && item.wineId === wineId);
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    } catch (err) {
      // ignore storage errors
    }
  }

  function buildSavedCardElement(item) {
    const article = document.createElement('article');
    article.className = 'pair-card';
    article.setAttribute('data-category', 'pair');
    article.setAttribute('data-cheese-id', item.cheeseId || '');
    article.setAttribute('data-wine-id', item.wineId || '');

    const imgWrap = document.createElement('div');
    imgWrap.className = 'pair-card-img-wrap';

    const img = document.createElement('img');
    img.src = item.image || 'assets/images/cheese_hutsul.png';
    img.alt = (item.cheeseName || '') + ' та ' + (item.wineName || '');
    img.className = 'pair-card-img';

    const badge = document.createElement('span');
    badge.className = 'match-badge';
    badge.textContent = (item.score || 95) + '% збіг';

    imgWrap.appendChild(img);
    imgWrap.appendChild(badge);

    const body = document.createElement('div');
    body.className = 'pair-card-body';

    const tags = document.createElement('div');
    tags.className = 'pair-tags';

    const tagCheese = document.createElement('span');
    tagCheese.className = 'tag-light';
    tagCheese.textContent = item.cheeseMeta || 'Крафтовий сир';

    const tagWine = document.createElement('span');
    tagWine.className = 'tag-gold';
    tagWine.textContent = item.wineStyle || 'Вино';

    tags.appendChild(tagCheese);
    tags.appendChild(tagWine);

    const title = document.createElement('h3');
    title.className = 'pair-card-title';
    title.textContent = (item.cheeseName || '') + ' & ' + (item.wineName || '');

    const desc = document.createElement('p');
    desc.className = 'pair-card-desc';
    desc.textContent = item.desc || '';

    const footerRow = document.createElement('div');
    footerRow.style.display = 'flex';
    footerRow.style.justifyContent = 'space-between';
    footerRow.style.alignItems = 'center';
    footerRow.style.marginTop = '14px';

    const detailsLink = document.createElement('a');
    detailsLink.href = item.url || 'pairing-result.html';
    detailsLink.className = 'btn btn-card-details';
    detailsLink.style.margin = '0';
    detailsLink.textContent = 'Деталі пари →';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove-fav';
    removeBtn.style.color = '#A04040';
    removeBtn.style.fontSize = '0.8rem';
    removeBtn.style.cursor = 'pointer';
    removeBtn.style.background = 'none';
    removeBtn.style.border = 'none';
    removeBtn.title = 'Видалити з обраних';
    removeBtn.textContent = '✕ Видалити';

    footerRow.appendChild(detailsLink);
    footerRow.appendChild(removeBtn);

    body.appendChild(tags);
    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(footerRow);

    article.appendChild(imgWrap);
    article.appendChild(body);
    return article;
  }

  function hydrateSavedPairs() {
    if (!grid) return;
    const saved = readSavedPairs();
    if (!saved.length) return;

    const existingTitles = new Set(
      getCards().map(function (card) {
        const h3 = card.querySelector('.pair-card-title');
        return normalizeTitle(h3 ? h3.textContent : '');
      })
    );

    saved.forEach(function (item) {
      const candidateTitle = normalizeTitle((item.cheeseName || '') + ' & ' + (item.wineName || ''));
      if (!candidateTitle || existingTitles.has(candidateTitle)) return;
      existingTitles.add(candidateTitle);
      const cardEl = buildSavedCardElement(item);
      grid.insertBefore(cardEl, grid.firstChild);
    });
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

  hydrateSavedPairs();

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      activeFilter = chip.dataset.filter || 'all';
      updateCountsAndVisibility();
    });
  });

  if (grid) {
    grid.addEventListener('click', function (e) {
      const btn = e.target.closest('.btn-remove-fav');
      if (!btn) return;
      const card = btn.closest('.pair-card');
      if (!card) return;

      const cheeseId = card.getAttribute('data-cheese-id');
      const wineId = card.getAttribute('data-wine-id');
      if (cheeseId && wineId) {
        removeSavedPairFromStorage(cheeseId, wineId);
      }

      card.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(0.96)';
      setTimeout(function () {
        card.dataset.removed = 'true';
        updateCountsAndVisibility();
      }, 220);
    });
  }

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
