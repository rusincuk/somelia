/**
 * =============================================================================
 * SOMELIA — Динамічне заповнення сторінки результату підбору (pairing-result.html)
 * =============================================================================
 */
(function initPairingResultPage() {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const engine = window.SomeliaPairingEngine;
    if (!engine) return;

    const scoreEl = document.getElementById('result-score-num');
    const summaryEl = document.getElementById('result-summary');
    const cheeseImgEl = document.getElementById('result-cheese-img');
    const cheeseNameEl = document.getElementById('result-cheese-name');
    const cheeseMetaEl = document.getElementById('result-cheese-meta');
    const cheeseLinkEl = document.getElementById('result-cheese-link');
    const wineImgEl = document.getElementById('result-wine-img');
    const wineNameEl = document.getElementById('result-wine-name');
    const wineMetaEl = document.getElementById('result-wine-meta');
    const wineLinkEl = document.getElementById('result-wine-link');
    const tasteTextEl = document.getElementById('result-breakdown-taste');
    const textureTextEl = document.getElementById('result-breakdown-texture');
    const terroirTextEl = document.getElementById('result-breakdown-terroir');
    const saveBtn = document.getElementById('result-save-fav-btn');

    const params = new URLSearchParams(window.location.search);
    const cheeseId = params.get('cheese') || 'hutsul';
    const wineId = params.get('wine') || 'odeskyi-chornyi';
    const scoreParam = params.get('score');

    const hasCustomQuery = params.has('cheese') || params.has('wine') || params.has('score');
    const pair = engine.getPairByIds(cheeseId, wineId, scoreParam);

    if (hasCustomQuery && pair) {
      if (summaryEl) summaryEl.textContent = pair.summary;

      if (cheeseImgEl) {
        cheeseImgEl.src = pair.cheese.image;
        cheeseImgEl.alt = pair.cheese.name;
      }
      if (cheeseNameEl) cheeseNameEl.textContent = pair.cheese.name;
      if (cheeseMetaEl) {
        cheeseMetaEl.textContent = pair.cheese.region + ' • ' + pair.cheese.aging + ' • ' + pair.cheese.flavors.slice(0, 2).join(', ') + '.';
      }
      if (cheeseLinkEl) cheeseLinkEl.href = pair.cheese.url;

      if (wineImgEl) {
        wineImgEl.src = pair.wine.image;
        wineImgEl.alt = pair.wine.name;
      }
      if (wineNameEl) wineNameEl.textContent = pair.wine.name;
      if (wineMetaEl) wineMetaEl.textContent = pair.wine.desc;
      if (wineLinkEl) wineLinkEl.href = pair.wine.url;

      if (tasteTextEl) tasteTextEl.textContent = pair.breakdown.taste.text;
      if (textureTextEl) textureTextEl.textContent = pair.breakdown.texture.text;
      if (terroirTextEl) terroirTextEl.textContent = pair.breakdown.terroir.text;

      document.title = 'SOMELIA — ' + pair.cheese.name + ' та ' + pair.wine.name + ' (' + pair.score + '% Match)';
    }

    // Плавний count-up для відсотка збігу
    if (scoreEl) {
      const targetScore = hasCustomQuery && pair ? pair.score : (parseInt(scoreEl.textContent, 10) || 96);
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        scoreEl.textContent = targetScore + '%';
      } else {
        const duration = 520;
        const start = performance.now();
        const from = Math.max(60, targetScore - 18);
        function step(now) {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const val = Math.round(from + (targetScore - from) * eased);
          scoreEl.textContent = val + '%';
          if (progress < 1) {
            window.requestAnimationFrame(step);
          }
        }
        window.requestAnimationFrame(step);
      }
    }

    // Кнопка збереження в Обрані
    if (saveBtn && pair) {
      function syncSaveState() {
        if (engine.isPairSaved(pair.cheese.id, pair.wine.id)) {
          saveBtn.textContent = 'Збережено в Обрані ✓';
          saveBtn.setAttribute('data-saved', 'true');
        } else {
          saveBtn.textContent = 'Зберегти в Обрані ⭐';
          saveBtn.removeAttribute('data-saved');
        }
      }

      syncSaveState();

      saveBtn.addEventListener('click', function (e) {
        if (saveBtn.getAttribute('data-saved') === 'true') {
          return;
        }
        e.preventDefault();
        engine.savePairToFavorites(pair);
        syncSaveState();
      });
    }
  });
})();
