/**
 * =============================================================================
 * SOMELIA — Інтерактивна логіка Майстра підбору пари (pairing-wizard.html)
 * Забезпечує плавну роботу карток вибору, кнопок-пігулок та повзунка інтенсивності
 * =============================================================================
 */
document.addEventListener('DOMContentLoaded', function () {
  // 1. Картки кроку 1 («З чого починаємо?»)
  const choiceCards = document.querySelectorAll('.wizard-choice-card');
  choiceCards.forEach(function (card) {
    card.addEventListener('click', function () {
      choiceCards.forEach(function (item) {
        item.classList.remove('selected');
        const radio = item.querySelector('input[type="radio"]');
        if (radio) radio.checked = false;
      });
      card.classList.add('selected');
      const currentRadio = card.querySelector('input[type="radio"]');
      if (currentRadio) currentRadio.checked = true;
    });
  });

  // 2. Кнопки вибору смакового профілю (крок 2 — мульти-вибір)
  const flavorButtons = document.querySelectorAll('#wizard-flavors .btn-filter-pill');
  flavorButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isActive = btn.classList.toggle('active');
      btn.setAttribute('aria-pressed', String(isActive));
    });
  });

  // 3. Кнопки вибору регіону (крок 3 — розумне перемикання)
  const regionButtons = document.querySelectorAll('#wizard-regions .btn-filter-pill');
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

        // Якщо жоден регіон не залишився активним — повертаємо «Будь-який український терруар»
        const hasAnyActive = Array.from(regionButtons).some(function (item) {
          return item.classList.contains('active');
        });
        if (!hasAnyActive && anyBtn) {
          anyBtn.classList.add('active');
          anyBtn.setAttribute('aria-pressed', 'true');
        }
      }
    });
  });

  // 4. Плавний повзунок інтенсивності смаку
  const slider = document.getElementById('intensity-slider');
  const badge = document.getElementById('intensity-label-badge');

  function updateSliderVisual(val) {
    if (!slider) return;
    const min = parseFloat(slider.min) || 1;
    const max = parseFloat(slider.max) || 5;
    const numeric = parseFloat(val);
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
    });
  }
});
