/**
 * =============================================================================
 * SOMELIA — Інтерактивна логіка Майстра підбору пари (pairing-wizard.html)
 * Забезпечує вибір сиру/вина, фільтри смаку, живий прогноз та інлайн-результат
 * =============================================================================
 */
document.addEventListener('DOMContentLoaded', function () {
  const engine = window.SomeliaPairingEngine;

  const wizardForm = document.getElementById('pairing-wizard-form');
  const choiceCards = document.querySelectorAll('.wizard-choice-card');
  const pickerWrap = document.getElementById('wizard-item-picker-wrap');
  const flavorButtons = document.querySelectorAll('#wizard-flavors .btn-filter-pill');
  const regionButtons = document.querySelectorAll('#wizard-regions .btn-filter-pill');
  const slider = document.getElementById('intensity-slider');
  const badge = document.getElementById('intensity-label-badge');
  const livePreviewEl = document.getElementById('wizard-live-preview');
  const inlineResultEl = document.getElementById('wizard-inline-result');

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    mode: 'cheese',
    selectedCheeseId: 'hutsul',
    selectedWineId: 'odeskyi-chornyi',
    flavors: [],
    intensity: slider ? parseFloat(slider.value) || 4 : 4,
    regions: []
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function syncFlavorsAndRegionsFromDOM() {
    state.flavors = Array.from(flavorButtons)
      .filter(function (b) { return b.classList.contains('active'); })
      .map(function (b) { return b.textContent.trim(); });

    state.regions = Array.from(regionButtons)
      .filter(function (b) { return b.classList.contains('active'); })
      .map(function (b) {
        return b.dataset.region === 'any' ? 'any' : b.textContent.trim();
      });
  }

  function renderItemPicker() {
    if (!pickerWrap || !engine) return;
    pickerWrap.textContent = '';

    if (state.mode === 'free') {
      const banner = el('div', 'wizard-free-banner');
      const pill = el('span', 'wizard-free-badge', '36 комбінацій');
      const msg = el(
        'p',
        '',
        'Режим повної свободи: наш алгоритм проаналізує всі 6 крафтових сирів та 6 українських вин під ваші смакові ноти й інтенсивність.'
      );
      banner.appendChild(pill);
      banner.appendChild(msg);
      pickerWrap.appendChild(banner);
      return;
    }

    const isCheeseMode = state.mode === 'cheese';
    const items = isCheeseMode ? engine.CHEESES : engine.WINES;
    const selectedId = isCheeseMode ? state.selectedCheeseId : state.selectedWineId;

    const header = el('div', 'wizard-picker-header');
    header.appendChild(
      el('span', 'wizard-picker-label', isCheeseMode ? 'Оберіть ваш сир для підбору:' : 'Оберіть вашу пляшку вина:')
    );
    header.appendChild(
      el('span', 'wizard-picker-sub', isCheeseMode ? 'Підберемо найкраще вино' : 'Підберемо ідеальний сир')
    );
    pickerWrap.appendChild(header);

    const grid = el('div', 'wizard-picker-grid');
    items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wizard-item-card' + (item.id === selectedId ? ' selected' : '');
      btn.setAttribute('aria-pressed', String(item.id === selectedId));

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.name;
      img.className = 'wizard-item-thumb';
      img.loading = 'lazy';

      const info = el('div', 'wizard-item-info');
      info.appendChild(el('div', 'wizard-item-name', item.name));
      info.appendChild(
        el(
          'div',
          'wizard-item-meta',
          isCheeseMode ? (item.region + ' • ' + item.aging) : (item.region + ' • ' + item.style)
        )
      );

      btn.appendChild(img);
      btn.appendChild(info);

      btn.addEventListener('click', function () {
        if (isCheeseMode) state.selectedCheeseId = item.id;
        else state.selectedWineId = item.id;

        renderItemPicker();
        updateLivePreview();
      });

      grid.appendChild(btn);
    });

    pickerWrap.appendChild(grid);
  }

  function updateLivePreview() {
    if (!livePreviewEl || !engine) return;
    syncFlavorsAndRegionsFromDOM();
    const result = engine.calculatePairing(state);
    if (!result || !result.best) return;

    const best = result.best;
    livePreviewEl.textContent = '';

    const label = el('span', '', 'Прогноз алгоритму: ');
    const strong = el('strong', '', best.cheese.name + ' + ' + best.wine.name);
    const scorePill = el('span', 'wizard-live-score', best.score + '% Match');

    livePreviewEl.appendChild(label);
    livePreviewEl.appendChild(strong);
    livePreviewEl.appendChild(scorePill);
  }

  function animateScoreRing(ringEl, valueEl, targetScore) {
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const targetOffset = circumference * (1 - targetScore / 100);

    if (ringEl) {
      ringEl.style.strokeDasharray = String(circumference);
      ringEl.style.strokeDashoffset = String(circumference);
    }

    if (prefersReducedMotion) {
      if (ringEl) ringEl.style.strokeDashoffset = String(targetOffset);
      if (valueEl) valueEl.textContent = targetScore + '%';
      return;
    }

    window.requestAnimationFrame(function () {
      if (ringEl) {
        ringEl.style.strokeDashoffset = String(targetOffset);
      }
    });

    if (valueEl) {
      const start = performance.now();
      const duration = 680;
      const from = Math.max(55, targetScore - 24);
      function tick(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        valueEl.textContent = Math.round(from + (targetScore - from) * eased) + '%';
        if (p < 1) {
          window.requestAnimationFrame(tick);
        }
      }
      window.requestAnimationFrame(tick);
    }
  }

  function buildDuoCard(badgeClass, badgeText, item, metaText, ctaLabel) {
    const card = el('div', 'pair-duo-card');

    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.name;
    img.className = 'pair-duo-img';

    const content = el('div', 'pair-duo-content');
    const badgeSpan = el('span', badgeClass, badgeText);
    badgeSpan.style.marginBottom = '6px';

    const title = el('h3', '', item.name);
    title.style.fontFamily = 'var(--font-serif)';
    title.style.fontSize = '1.25rem';
    title.style.color = '#FFFFFF';
    title.style.marginBottom = '4px';

    const meta = el('p', '', metaText);
    meta.style.fontSize = '0.84rem';
    meta.style.color = 'var(--color-text-light-muted)';
    meta.style.marginBottom = '12px';

    const link = el('a', 'btn btn-outline-light', ctaLabel);
    link.href = item.url;
    link.style.width = '100%';
    link.style.fontSize = '0.84rem';
    link.style.padding = '6px 12px';

    content.appendChild(badgeSpan);
    content.appendChild(title);
    content.appendChild(meta);
    content.appendChild(link);

    card.appendChild(img);
    card.appendChild(content);
    return card;
  }

  function buildBreakdownRow(item) {
    const wrapper = el('div', '');

    const row = el('div', 'breakdown-item');
    const badgeSpan = el('span', 'breakdown-badge', item.label);
    const textSpan = el('span', '', item.text);
    row.appendChild(badgeSpan);
    row.appendChild(textSpan);

    const bar = el('div', 'inline-breakdown-bar');
    const fill = el('div', 'inline-breakdown-fill');
    bar.appendChild(fill);

    wrapper.appendChild(row);
    wrapper.appendChild(bar);

    if (prefersReducedMotion) {
      fill.style.width = item.pct + '%';
    } else {
      window.requestAnimationFrame(function () {
        window.setTimeout(function () {
          fill.style.width = item.pct + '%';
        }, 60);
      });
    }

    return wrapper;
  }

  function renderInlineResult(allCandidates, activeIndex) {
    if (!inlineResultEl || !engine || !allCandidates.length) return;
    const activePair = allCandidates[activeIndex] || allCandidates[0];

    inlineResultEl.textContent = '';
    inlineResultEl.classList.remove('hidden');

    // Top Score Banner with SVG Ring
    const top = el('div', 'inline-result-top');
    const ringWrap = el('div', 'score-ring-wrap');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 108 108');
    svg.setAttribute('class', 'score-ring-svg');
    svg.setAttribute('aria-hidden', 'true');

    const track = document.createElementNS(svgNS, 'circle');
    track.setAttribute('cx', '54');
    track.setAttribute('cy', '54');
    track.setAttribute('r', '46');
    track.setAttribute('class', 'score-ring-track');

    const progress = document.createElementNS(svgNS, 'circle');
    progress.setAttribute('cx', '54');
    progress.setAttribute('cy', '54');
    progress.setAttribute('r', '46');
    progress.setAttribute('class', 'score-ring-progress');

    svg.appendChild(track);
    svg.appendChild(progress);

    const ringVal = el('span', 'score-ring-value', activePair.score + '%');
    const ringLbl = el('span', 'score-ring-label', 'Match');

    ringWrap.appendChild(svg);
    ringWrap.appendChild(ringVal);
    ringWrap.appendChild(ringLbl);

    const headingWrap = el('div', '');
    headingWrap.appendChild(el('span', 'eyebrow-gold', 'ПЕРСОНАЛЬНА РЕКОМЕНДАЦІЯ SOMELIA'));

    const h2 = el('h2', 'page-header-title', activePair.cheese.name + ' & ' + activePair.wine.name);
    h2.style.color = '#FFFFFF';
    h2.style.textAlign = 'left';
    h2.style.fontSize = '1.9rem';
    h2.style.marginBottom = '6px';

    const summary = el('p', '', activePair.summary);
    summary.style.color = 'var(--color-text-light-muted)';
    summary.style.fontSize = '0.96rem';
    summary.style.lineHeight = '1.55';

    headingWrap.appendChild(h2);
    headingWrap.appendChild(summary);

    top.appendChild(ringWrap);
    top.appendChild(headingWrap);
    inlineResultEl.appendChild(top);

    // Alternative Pairs Switcher
    if (allCandidates.length > 1) {
      const altRow = el('div', 'alt-pairs-row');
      const altLabel = el('span', '', 'Варіанти підбору:');
      altLabel.style.fontSize = '0.78rem';
      altLabel.style.color = 'rgba(255,255,255,0.65)';
      altLabel.style.marginRight = '4px';
      altRow.appendChild(altLabel);

      allCandidates.forEach(function (pairItem, idx) {
        const altBtn = el(
          'button',
          'alt-pair-btn' + (idx === activeIndex ? ' active' : ''),
          (idx === 0 ? '★ ' : '') + pairItem.cheese.name + ' + ' + pairItem.wine.name + ' (' + pairItem.score + '%)'
        );
        altBtn.type = 'button';
        altBtn.addEventListener('click', function () {
          renderInlineResult(allCandidates, idx);
        });
        altRow.appendChild(altBtn);
      });

      inlineResultEl.appendChild(altRow);
    }

    // Duo Cards
    const duo = el('div', 'result-pair-duo');
    duo.style.marginBottom = 'var(--spacing-xl)';

    duo.appendChild(
      buildDuoCard(
        'badge-ivory',
        'Крафтовий сир',
        activePair.cheese,
        activePair.cheese.region + ' • ' + activePair.cheese.aging + ' • ' + activePair.cheese.flavors.slice(0, 2).join(', '),
        'Детальніше про сир →'
      )
    );
    duo.appendChild(el('div', 'pair-duo-plus', '+'));
    duo.appendChild(
      buildDuoCard(
        'badge-amber',
        'Крафтове вино',
        activePair.wine,
        activePair.wine.desc,
        'Винний каталог →'
      )
    );
    inlineResultEl.appendChild(duo);

    // Breakdown Box with Animated Bars
    const breakdownBox = el('div', 'breakdown-box');
    breakdownBox.appendChild(el('h3', 'breakdown-title', 'Чому ця пара працює на ' + activePair.score + '%'));

    const breakdownList = el('div', 'breakdown-list');
    breakdownList.appendChild(buildBreakdownRow(activePair.breakdown.taste));
    breakdownList.appendChild(buildBreakdownRow(activePair.breakdown.texture));
    breakdownList.appendChild(buildBreakdownRow(activePair.breakdown.terroir));
    breakdownBox.appendChild(breakdownList);
    inlineResultEl.appendChild(breakdownBox);

    // Action Buttons
    const actionsRow = el('div', '');
    actionsRow.style.display = 'flex';
    actionsRow.style.gap = '12px';
    actionsRow.style.justifyContent = 'center';
    actionsRow.style.flexWrap = 'wrap';

    const saveBtn = el(
      'button',
      'btn btn-gold btn-shimmer',
      engine.isPairSaved(activePair.cheese.id, activePair.wine.id) ? 'Збережено в Обрані ✓' : 'Зберегти в Обрані ⭐'
    );
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      engine.savePairToFavorites(activePair);
      saveBtn.textContent = 'Збережено в Обрані ✓';
    });

    const calcSyncBtn = el('button', 'btn btn-outline-light', 'Розрахувати сет для цієї пари ↓');
    calcSyncBtn.type = 'button';
    calcSyncBtn.addEventListener('click', function () {
      window.dispatchEvent(new CustomEvent('somelia:apply-tier', { detail: { tier: activePair.cheese.tier } }));
      const calcEl = document.getElementById('tasting-calculator');
      if (calcEl) {
        calcEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });

    const fullPageLink = el('a', 'btn btn-outline-light', 'Повна картка результату →');
    fullPageLink.href = engine.buildResultUrl(activePair);

    actionsRow.appendChild(saveBtn);
    actionsRow.appendChild(calcSyncBtn);
    actionsRow.appendChild(fullPageLink);
    inlineResultEl.appendChild(actionsRow);

    animateScoreRing(progress, ringVal, activePair.score);
  }

  // 1. Картки кроку 1 («З чого починаємо?»)
  choiceCards.forEach(function (card) {
    card.addEventListener('click', function () {
      choiceCards.forEach(function (item) {
        item.classList.remove('selected');
        const radio = item.querySelector('input[type="radio"]');
        if (radio) radio.checked = false;
      });
      card.classList.add('selected');
      const currentRadio = card.querySelector('input[type="radio"]');
      if (currentRadio) {
        currentRadio.checked = true;
        state.mode = currentRadio.value || 'cheese';
      }
      renderItemPicker();
      updateLivePreview();
    });
  });

  // 2. Кнопки вибору смакового профілю (крок 2 — мульти-вибір)
  flavorButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isActive = btn.classList.toggle('active');
      btn.setAttribute('aria-pressed', String(isActive));
      updateLivePreview();
    });
  });

  // 3. Кнопки вибору регіону (крок 3 — розумне перемикання)
  regionButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isAnyTerroir = btn.dataset.region === 'any';
      if (isAnyTerroir) {
        regionButtons.forEach(function (item) {
          const active = item === btn;
          item.classList.toggle('active', active);
          item.setAttribute('aria-pressed', String(active));
        });
      } else {
        const anyBtn = document.querySelector('#wizard-regions .btn-filter-pill[data-region="any"]');
        if (anyBtn) {
          anyBtn.classList.remove('active');
          anyBtn.setAttribute('aria-pressed', 'false');
        }
        const isActive = btn.classList.toggle('active');
        btn.setAttribute('aria-pressed', String(isActive));

        const hasAnyActive = Array.from(regionButtons).some(function (item) {
          return item.classList.contains('active');
        });
        if (!hasAnyActive && anyBtn) {
          anyBtn.classList.add('active');
          anyBtn.setAttribute('aria-pressed', 'true');
        }
      }
      updateLivePreview();
    });
  });

  // 4. Плавний повзунок інтенсивності смаку
  function updateSliderVisual(val) {
    if (!slider) return;
    const min = parseFloat(slider.min) || 1;
    const max = parseFloat(slider.max) || 5;
    const numeric = parseFloat(val);
    state.intensity = numeric;
    const percent = Math.min(100, Math.max(0, ((numeric - min) / (max - min)) * 100));

    slider.style.setProperty('--slider-progress', percent + '%');

    if (badge) {
      let labelText = 'Збалансований';
      if (numeric < 1.8) labelText = 'Делікатний';
      else if (numeric < 2.6) labelText = "М'який";
      else if (numeric < 3.4) labelText = 'Збалансований';
      else if (numeric < 4.3) labelText = 'Виразний';
      else labelText = 'Насичений';

      badge.textContent = labelText;
    }
  }

  if (slider) {
    updateSliderVisual(slider.value);
    slider.addEventListener('input', function () {
      updateSliderVisual(this.value);
      updateLivePreview();
    });
  }

  // 5. Сабміт форми: миттєвий розрахунок і анімований інлайн-результат
  if (wizardForm && engine) {
    wizardForm.addEventListener('submit', function (e) {
      e.preventDefault();
      syncFlavorsAndRegionsFromDOM();
      const result = engine.calculatePairing(state);
      const candidates = [result.best].concat(result.alternatives || []).filter(Boolean);
      renderInlineResult(candidates, 0);

      if (inlineResultEl) {
        inlineResultEl.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }
    });
  }

  // Ініціалізація стану за замовчуванням
  const initialRadio = document.querySelector('.wizard-choice-card input[type="radio"]:checked');
  if (initialRadio) state.mode = initialRadio.value || 'cheese';
  renderItemPicker();
  updateLivePreview();
});
