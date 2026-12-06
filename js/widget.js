/**
 * =============================================================================
 * SOMELIA — Інтерактивний калькулятор-конфігуратор дегустаційного сету
 * Лабораторна робота №11: Розробка інтерактивних віджетів та обробка Edge Cases
 * Архітектура: Vanilla JavaScript (ES6+), Defensive Programming, Fail-Safe
 * =============================================================================
 */

(function initTastingCalculatorWidget() {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    console.log('[SOMELIA QA Widget]: Ініціалізація калькулятора дегустації...');

    // 1. Безпечне отримання посилань на DOM-елементи (Safe Querying)
    const guestsInput = document.getElementById('guests-count');
    const guestsInputWrap = document.getElementById('guests-input-wrap');
    const formatSelect = document.getElementById('tasting-format');
    const optSommelier = document.getElementById('opt-sommelier');
    const optOakBox = document.getElementById('opt-oak-box');
    const optDelivery = document.getElementById('opt-delivery');

    const totalPriceEl = document.getElementById('total-price');
    const perGuestPriceEl = document.getElementById('per-guest-price');
    const cheeseWeightEl = document.getElementById('calc-cheese-weight');
    const wineBottlesEl = document.getElementById('calc-wine-bottles');
    const guestsErrorEl = document.getElementById('guests-error');
    const orderBtn = document.getElementById('order-tasting-btn');
    const extrasWrap = document.getElementById('calc-selected-extras-wrap');
    const extrasListEl = document.getElementById('calc-selected-extras-list');

    // Елементи дати, часу, доставки на дім та модального вікна
    const dateInput = document.getElementById('tasting-date');
    const dateInputWrap = document.getElementById('date-input-wrap');
    const dateErrorEl = document.getElementById('date-error');
    const timeSlotBtns = document.querySelectorAll('#tasting-time-slots [data-time-slot]');
    const deliveryDatetimeEl = document.getElementById('calc-delivery-datetime');
    const deliverySummaryEl = document.getElementById('calc-delivery-summary');

    const pickupBtn = document.getElementById('delivery-mode-pickup');
    const homeBtn = document.getElementById('delivery-mode-home');
    const pickupNoteEl = document.getElementById('pickup-info-note');
    const homeFieldsWrap = document.getElementById('home-delivery-fields');
    const deliveryCitySelect = document.getElementById('delivery-city');
    const deliveryStreetInput = document.getElementById('delivery-street');
    const deliveryStreetError = document.getElementById('delivery-street-error');
    const deliveryAptInput = document.getElementById('delivery-apt');
    const deliveryAptError = document.getElementById('delivery-apt-error');
    const deliveryNameInput = document.getElementById('delivery-name');
    const deliveryNameError = document.getElementById('delivery-name-error');
    const deliveryPhoneInput = document.getElementById('delivery-phone');
    const deliveryPhoneError = document.getElementById('delivery-phone-error');
    const deliveryCommentInput = document.getElementById('delivery-comment');
    const deliveryCommentError = document.getElementById('delivery-comment-error');
    const deliveryContactlessInput = document.getElementById('delivery-contactless');

    const orderModal = document.getElementById('tasting-order-modal');
    const orderModalClose = document.getElementById('order-modal-close');
    const modalDoneBtn = document.getElementById('modal-done-btn');
    const modalCopyBtn = document.getElementById('modal-copy-btn');
    const modalOrderNumberEl = document.getElementById('modal-order-number');
    const modalReceiptSetEl = document.getElementById('modal-receipt-set');
    const modalReceiptGuestsEl = document.getElementById('modal-receipt-guests');
    const modalReceiptDatetimeEl = document.getElementById('modal-receipt-datetime');
    const modalReceiptDeliveryEl = document.getElementById('modal-receipt-delivery');
    const modalReceiptExtrasEl = document.getElementById('modal-receipt-extras');
    const modalReceiptNoteRowEl = document.getElementById('modal-receipt-note-row');
    const modalReceiptNoteEl = document.getElementById('modal-receipt-note');
    const modalReceiptTotalEl = document.getElementById('modal-receipt-total');

    // Перевірка наявності критичних елементів (Fail-Safe: запобігання TypeError)
    if (!guestsInput || !formatSelect || !totalPriceEl || !guestsErrorEl) {
      console.warn('[SOMELIA QA]: Елементи віджета не знайдено на сторінці. Вихід.');
      return;
    }

    // Константи бізнес-правил
    const MAX_GUESTS = 50;
    const CHEESE_PER_GUEST_GRAMS = 150;
    const WINE_PER_GUEST_BOTTLES = 0.5;
    const ORDERS_STORAGE_KEY = 'somelia_tasting_orders';

    const EXTRA_PRICES = {
      sommelier: 1500,
      oakBox: 600,
      delivery: 250
    };

    const EXTRA_META = [
      { key: 'sommelier', input: optSommelier, label: 'Послуги сомельє (2 год)', price: EXTRA_PRICES.sommelier },
      { key: 'oakBox', input: optOakBox, label: 'Дубовий бокс та ніж', price: EXTRA_PRICES.oakBox },
      { key: 'delivery', input: optDelivery, label: 'Експрес-доставка (термобокс)', price: EXTRA_PRICES.delivery }
    ];

    const formatter = new Intl.NumberFormat('uk-UA');
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isFirstRun = true;
    let lastErrorMessage = '';
    let lastDateErrorMessage = '';
    let isGuestsValid = true;
    let isDateValid = true;
    let selectedTimeSlot = '18:00–21:00';
    let deliveryMode = 'pickup';
    let displayedTotal = null;
    let displayedPerGuest = null;
    let lastFormattedReceiptText = '';
    const rafHandles = new Map();

    // =========================================================================
    // ЛОКАЛЬНІ ДАТИ (без зсуву UTC)
    // =========================================================================
    function formatLocalISO(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function addDays(baseDate, days) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
      d.setDate(d.getDate() + days);
      return d;
    }

    function formatUkrainianDate(isoStr) {
      if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '—';
      const parts = isoStr.split('-').map(Number);
      const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
      try {
        return new Intl.DateTimeFormat('uk-UA', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }).format(localDate);
      } catch (err) {
        return isoStr;
      }
    }

    function syncOrderButtonAvailability() {
      if (!orderBtn) return;
      const canOrder = isGuestsValid && isDateValid;
      orderBtn.disabled = !canOrder;
      orderBtn.classList.toggle('opacity-50', !canOrder);
      orderBtn.classList.toggle('cursor-not-allowed', !canOrder);
    }

    function triggerElementShake(el) {
      if (!el || prefersReducedMotion) return;
      el.classList.remove('input-shake');
      void el.offsetWidth;
      el.classList.add('input-shake');
    }

    // =========================================================================
    // АНІМАЦІЯ ЧИСЕЛ ТА СПИСКУ ОПЦІЙ
    // =========================================================================
    function cancelAnimation(el) {
      if (!el) return;
      const existingId = rafHandles.get(el);
      if (existingId) {
        window.cancelAnimationFrame(existingId);
        rafHandles.delete(el);
      }
    }

    function triggerFlash(el) {
      if (!el || prefersReducedMotion) return;
      el.classList.remove('calc-price-flash');
      void el.offsetWidth;
      el.classList.add('calc-price-flash');
    }

    function animateNumber(el, fromVal, toVal, onUpdate) {
      if (!el) return;
      cancelAnimation(el);

      if (prefersReducedMotion || isFirstRun || fromVal === null || fromVal === toVal) {
        el.textContent = formatter.format(toVal);
        onUpdate(toVal);
        return;
      }

      const duration = 380;
      const startTime = performance.now();
      triggerFlash(el);

      function step(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(fromVal + (toVal - fromVal) * eased);
        el.textContent = formatter.format(current);
        onUpdate(current);

        if (progress < 1) {
          const handle = window.requestAnimationFrame(step);
          rafHandles.set(el, handle);
        } else {
          rafHandles.delete(el);
          el.textContent = formatter.format(toVal);
          onUpdate(toVal);
        }
      }

      const handle = window.requestAnimationFrame(step);
      rafHandles.set(el, handle);
    }

    function syncOptionCardsAndExtras() {
      EXTRA_META.forEach((meta) => {
        if (!meta.input) return;
        const card = meta.input.closest('.calc-option-card');
        if (card) {
          card.classList.toggle('is-checked', meta.input.checked);
        }
      });

      if (!extrasWrap || !extrasListEl) return;

      let activeCount = 0;

      EXTRA_META.forEach((meta) => {
        const isChecked = Boolean(meta.input && meta.input.checked);
        const existingItem = extrasListEl.querySelector('[data-extra-key="' + meta.key + '"]');

        if (isChecked) {
          activeCount++;
          if (existingItem) {
            existingItem.classList.remove('is-leaving');
          } else {
            const li = document.createElement('li');
            li.className = 'calc-extra-item';
            li.setAttribute('data-extra-key', meta.key);

            const nameSpan = document.createElement('span');
            nameSpan.className = 'calc-extra-name';

            const dotSpan = document.createElement('span');
            dotSpan.className = 'calc-extra-dot';
            dotSpan.setAttribute('aria-hidden', 'true');

            const textSpan = document.createElement('span');
            textSpan.textContent = meta.label;

            nameSpan.appendChild(dotSpan);
            nameSpan.appendChild(textSpan);

            const priceSpan = document.createElement('span');
            priceSpan.className = 'calc-extra-price';
            priceSpan.textContent = '+' + formatter.format(meta.price) + ' грн';

            li.appendChild(nameSpan);
            li.appendChild(priceSpan);
            extrasListEl.appendChild(li);
          }
        } else if (existingItem && !existingItem.classList.contains('is-leaving')) {
          if (prefersReducedMotion) {
            existingItem.remove();
          } else {
            existingItem.classList.add('is-leaving');
            window.setTimeout(() => {
              if (existingItem.parentNode && !(meta.input && meta.input.checked)) {
                existingItem.remove();
                if (!extrasListEl.children.length) {
                  extrasWrap.classList.add('is-empty');
                }
              }
            }, 180);
          }
        }
      });

      if (activeCount > 0) {
        extrasWrap.classList.remove('is-empty');
      } else if (!extrasListEl.children.length) {
        extrasWrap.classList.add('is-empty');
      }
    }

    // =========================================================================
    // ВАЛІДАЦІЯ ГОСТЕЙ ТА РОЗРАХУНОК
    // =========================================================================
    function showInputError(message) {
      const shouldShake = !isFirstRun && message !== lastErrorMessage;
      lastErrorMessage = message;
      isGuestsValid = false;

      guestsErrorEl.textContent = message;
      guestsErrorEl.classList.remove('hidden');
      guestsInput.classList.remove('border-stone-300', 'focus:ring-amber-600', 'focus:border-amber-600');
      guestsInput.classList.add('border-red-500', 'focus:ring-red-500', 'focus:border-red-500', 'bg-red-50/40');
      guestsInput.setAttribute('aria-invalid', 'true');

      if (shouldShake) {
        triggerElementShake(guestsInputWrap || guestsInput);
      }

      cancelAnimation(totalPriceEl);
      cancelAnimation(perGuestPriceEl);
      displayedTotal = null;
      displayedPerGuest = null;

      totalPriceEl.textContent = '—';
      if (perGuestPriceEl) perGuestPriceEl.textContent = '—';
      if (cheeseWeightEl) cheeseWeightEl.textContent = '—';
      if (wineBottlesEl) wineBottlesEl.textContent = '—';
      syncOrderButtonAvailability();
    }

    function clearInputError() {
      lastErrorMessage = '';
      isGuestsValid = true;
      guestsErrorEl.textContent = '';
      guestsErrorEl.classList.add('hidden');
      guestsInput.classList.remove('border-red-500', 'focus:ring-red-500', 'focus:border-red-500', 'bg-red-50/40');
      guestsInput.classList.add('border-stone-300', 'focus:ring-amber-600', 'focus:border-amber-600');
      guestsInput.setAttribute('aria-invalid', 'false');
      syncOrderButtonAvailability();
    }

    function calculateTastingTotal() {
      syncOptionCardsAndExtras();

      const rawValue = guestsInput.value;

      if (rawValue === null || rawValue.trim() === '') {
        showInputError('Введіть кількість гостей (від 1 до 50 осіб).');
        isFirstRun = false;
        return;
      }

      const parsedFloat = parseFloat(rawValue);

      if (Number.isNaN(parsedFloat) || !Number.isFinite(parsedFloat)) {
        showInputError('Некоректне значення. Введіть число від 1 до 50.');
        isFirstRun = false;
        return;
      }

      if (!Number.isInteger(parsedFloat)) {
        const rounded = Math.round(parsedFloat);
        console.warn(`[QA Warning]: Дробове число ${parsedFloat} нормалізовано до ${rounded}`);
        guestsInput.value = rounded;
        calculateTastingTotal();
        return;
      }

      const guests = parsedFloat;

      if (guests < 0) {
        showInputError('Кількість гостей не може бути від\'ємною. Допустимо: 1–50.');
        isFirstRun = false;
        return;
      }

      if (guests === 0) {
        showInputError('Мінімальна кількість гостей для замовлення — 1 особа.');
        isFirstRun = false;
        return;
      }

      if (guests > MAX_GUESTS) {
        showInputError(`Максимум ${MAX_GUESTS} гостей для онлайн-калькулятора. Для великих банкетів замовте консультацію.`);
        isFirstRun = false;
        return;
      }

      clearInputError();

      const formatPricePerGuest = parseFloat(formatSelect.value) || 590;

      let extrasTotal = 0;
      if (optSommelier && optSommelier.checked) extrasTotal += EXTRA_PRICES.sommelier;
      if (optOakBox && optOakBox.checked) extrasTotal += EXTRA_PRICES.oakBox;
      if (optDelivery && optDelivery.checked) extrasTotal += EXTRA_PRICES.delivery;

      const totalAmount = Math.round((guests * formatPricePerGuest) + extrasTotal);
      const perGuestAmount = Math.round(totalAmount / guests);

      const totalCheeseGrams = guests * CHEESE_PER_GUEST_GRAMS;
      const totalWineBottles = Math.ceil(guests * WINE_PER_GUEST_BOTTLES);

      animateNumber(totalPriceEl, displayedTotal, totalAmount, (val) => {
        displayedTotal = val;
      });

      if (perGuestPriceEl) {
        animateNumber(perGuestPriceEl, displayedPerGuest, perGuestAmount, (val) => {
          displayedPerGuest = val;
        });
      }

      if (cheeseWeightEl) {
        if (totalCheeseGrams >= 1000) {
          cheeseWeightEl.textContent = `${(totalCheeseGrams / 1000).toFixed(1)} кг (${CHEESE_PER_GUEST_GRAMS} г/ос.)`;
        } else {
          cheeseWeightEl.textContent = `${totalCheeseGrams} г (${CHEESE_PER_GUEST_GRAMS} г/ос.)`;
        }
      }

      if (wineBottlesEl) {
        const bottleWord = (totalWineBottles === 1) ? 'пляшка' : (totalWineBottles < 5 ? 'пляшки' : 'пляшок');
        wineBottlesEl.textContent = `${totalWineBottles} ${bottleWord} (~0.5 пл./ос.)`;
      }

      isFirstRun = false;
      console.log(`[SOMELIA QA Log]: Розраховано: гостей=${guests}, формат=${formatPricePerGuest} грн, допи=${extrasTotal} грн, сума=${totalAmount} грн`);
    }

    // =========================================================================
    // ДАТА ТА ЧАС ПОДАЧІ
    // =========================================================================
    function getDateBounds() {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return {
        today: formatLocalISO(today),
        tomorrow: formatLocalISO(addDays(today, 1)),
        max: formatLocalISO(addDays(today, 90))
      };
    }

    function updateDatetimeSummary() {
      if (!deliveryDatetimeEl) return;
      if (!isDateValid || !dateInput || !dateInput.value) {
        deliveryDatetimeEl.textContent = 'Оберіть дату';
        return;
      }
      deliveryDatetimeEl.textContent = `${formatUkrainianDate(dateInput.value)}, ${selectedTimeSlot}`;
    }

    function showDateError(message) {
      const shouldShake = message !== lastDateErrorMessage;
      lastDateErrorMessage = message;
      isDateValid = false;

      if (dateErrorEl) {
        dateErrorEl.textContent = message;
        dateErrorEl.classList.remove('hidden');
      }
      if (dateInput) {
        dateInput.classList.remove('border-stone-300', 'focus:ring-amber-600', 'focus:border-amber-600');
        dateInput.classList.add('border-red-500', 'focus:ring-red-500', 'focus:border-red-500', 'bg-red-50/40');
        dateInput.setAttribute('aria-invalid', 'true');
      }
      if (shouldShake) {
        triggerElementShake(dateInputWrap || dateInput);
      }
      updateDatetimeSummary();
      syncOrderButtonAvailability();
    }

    function clearDateError() {
      lastDateErrorMessage = '';
      isDateValid = true;
      if (dateErrorEl) {
        dateErrorEl.textContent = '';
        dateErrorEl.classList.add('hidden');
      }
      if (dateInput) {
        dateInput.classList.remove('border-red-500', 'focus:ring-red-500', 'focus:border-red-500', 'bg-red-50/40');
        dateInput.classList.add('border-stone-300', 'focus:ring-amber-600', 'focus:border-amber-600');
        dateInput.setAttribute('aria-invalid', 'false');
      }
      updateDatetimeSummary();
      syncOrderButtonAvailability();
    }

    function validateAndSyncDate() {
      if (!dateInput) return true;
      const bounds = getDateBounds();
      const val = (dateInput.value || '').trim();

      if (!val) {
        showDateError('Оберіть бажану дату дегустації.');
        return false;
      }
      if (val < bounds.today) {
        showDateError('Дата не може бути в минулому. Оберіть сьогоднішню або майбутню дату.');
        return false;
      }
      if (val > bounds.max) {
        showDateError('Бронювання доступне на найближчі 90 днів.');
        return false;
      }

      clearDateError();
      return true;
    }

    if (dateInput) {
      const initialBounds = getDateBounds();
      dateInput.min = initialBounds.today;
      dateInput.max = initialBounds.max;
      dateInput.value = initialBounds.tomorrow;

      dateInput.addEventListener('input', validateAndSyncDate);
      dateInput.addEventListener('change', validateAndSyncDate);
      validateAndSyncDate();
    }

    timeSlotBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedTimeSlot = btn.getAttribute('data-time-slot') || '18:00–21:00';
        timeSlotBtns.forEach((item) => {
          const active = item === btn;
          item.classList.toggle('active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        updateDatetimeSummary();
      });
    });

    // =========================================================================
    // ДОСТАВКА НА ДІМ, ПЕРЕВІРКА ДАНИХ ТА СИНХРОНІЗАЦІЯ З +250 ГРН
    // =========================================================================
    function updateDeliverySummary() {
      if (!deliverySummaryEl) return;
      if (deliveryMode === 'pickup') {
        deliverySummaryEl.textContent = 'Самовивіз (Київ)';
        return;
      }

      const city = deliveryCitySelect ? deliveryCitySelect.value : 'Київ';
      const street = deliveryStreetInput ? deliveryStreetInput.value.trim() : '';
      if (street) {
        deliverySummaryEl.textContent = `На дім: ${city}, ${street}`;
      } else {
        deliverySummaryEl.textContent = `Доставка на дім (${city})`;
      }
    }

    function validateStreet(raw) {
      const val = (raw || '').trim();
      if (!val) {
        return { valid: false, message: 'Вкажіть вулицю та номер будинку (напр. вул. Хрещатик, 22).' };
      }
      if (!/^[А-Яа-яІіЇїЄєҐґA-Za-z0-9\s.,'\-№/]+$/u.test(val)) {
        return { valid: false, message: 'Адреса містить недопустимі символи.' };
      }
      const letterCount = (val.match(/[А-Яа-яІіЇїЄєҐґA-Za-z]/gu) || []).length;
      const startsWithLetter = /^[А-Яа-яІіЇїЄєҐґA-Za-z]/u.test(val);
      const hasBuildingNumber = /(?:[\s.,№/]+)\d+[А-Яа-яІіЇїЄєҐґA-Za-z]?/u.test(val);
      const hasRepeatedChars = /(.)\1{3,}/iu.test(val);

      if (!startsWithLetter || letterCount < 3 || !hasBuildingNumber || hasRepeatedChars) {
        return { valid: false, message: 'Введіть назву вулиці та номер будинку через пробіл (напр. вул. Хрещатик, 22).' };
      }
      return { valid: true, message: '' };
    }

    function validateApt(raw) {
      const val = (raw || '').trim();
      if (!val) return { valid: true, message: '' };

      if (!/^[А-Яа-яІіЇїЄєҐґA-Za-z0-9\s.,\-/]+$/u.test(val)) {
        return { valid: false, message: 'Поле містить недопустимі символи.' };
      }
      if (!/\d/.test(val) || /\d{5,}/.test(val) || /(.)\1{3,}/iu.test(val)) {
        return { valid: false, message: 'Вкажіть коректну квартиру або поверх (напр. кв. 14, 3 поверх).' };
      }
      return { valid: true, message: '' };
    }

    function validateName(raw) {
      const val = (raw || '').trim();
      if (!val) {
        return { valid: false, message: "Вкажіть ім'я та прізвище отримувача." };
      }
      if (!/^[А-Яа-яІіЇїЄєҐґA-Za-z\s'\-]+$/u.test(val)) {
        return { valid: false, message: "Ім'я та прізвище можуть містити лише літери (без цифр і спецсимволів)." };
      }
      const words = val.split(/\s+/).filter(Boolean);
      if (words.length < 2 || words.length > 4) {
        return { valid: false, message: "Вкажіть і ім'я, і прізвище через пробіл (напр. Олена Коваленко)." };
      }
      const wordEdgePattern = /^[А-Яа-яІіЇїЄєҐґA-Za-z].*[А-Яа-яІіЇїЄєҐґA-Za-z]$/u;
      const vowelPattern = /[аеєиіїоуюяaeiouy]/iu;
      for (let i = 0; i < words.length; i += 1) {
        const word = words[i];
        const letters = (word.match(/[А-Яа-яІіЇїЄєҐґA-Za-z]/gu) || []).length;
        if (!wordEdgePattern.test(word) || letters < 2 || !vowelPattern.test(word) || /(.)\1{2,}/iu.test(word)) {
          return { valid: false, message: 'Перевірте написання імені та прізвища (мін. 2 літери в кожному слові).' };
        }
      }
      return { valid: true, message: '' };
    }

    function validatePhone(raw) {
      const val = (raw || '').trim();
      if (!val) {
        return { valid: false, message: 'Введіть номер телефону.' };
      }
      if (!/^[+\d\s\-()]+$/.test(val)) {
        return { valid: false, message: 'Телефон може містити лише цифри та символи + ( ) -' };
      }
      const digits = val.replace(/\D/g, '');
      const isValidUa = (digits.length === 12 && digits.startsWith('380')) || (digits.length === 10 && digits.startsWith('0'));
      if (!isValidUa || /(.)\1{6,}/.test(digits)) {
        return { valid: false, message: 'Введіть коректний український номер (напр. +380 67 123 45 67 або 067 123 45 67).' };
      }
      return { valid: true, message: '' };
    }

    function validateComment(raw) {
      const val = (raw || '').trim();
      if (!val) return { valid: true, message: '' };

      if (val.length < 4) {
        return { valid: false, message: 'Коментар занадто короткий (мінімум 4 символи) або залиште поле порожнім.' };
      }
      if (/(.)\1{3,}/iu.test(val)) {
        return { valid: false, message: 'Перевірте текст коментаря — занадто багато повторень символів.' };
      }
      return { valid: true, message: '' };
    }

    const DELIVERY_FIELD_CONFIGS = [
      { input: deliveryStreetInput, errorEl: deliveryStreetError, validator: validateStreet, required: true },
      { input: deliveryAptInput, errorEl: deliveryAptError, validator: validateApt, required: false },
      { input: deliveryNameInput, errorEl: deliveryNameError, validator: validateName, required: true },
      { input: deliveryPhoneInput, errorEl: deliveryPhoneError, validator: validatePhone, required: true },
      { input: deliveryCommentInput, errorEl: deliveryCommentError, validator: validateComment, required: false }
    ];

    function resetFieldState(inputEl, errorEl) {
      if (inputEl) {
        inputEl.classList.remove('is-invalid', 'is-valid');
        inputEl.setAttribute('aria-invalid', 'false');
      }
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
      }
    }

    function setFieldError(inputEl, errorEl, message, shouldShake) {
      if (inputEl) {
        inputEl.classList.remove('is-valid');
        inputEl.classList.add('is-invalid');
        inputEl.setAttribute('aria-invalid', 'true');
        if (shouldShake) triggerElementShake(inputEl);
      }
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
      }
    }

    function setFieldValid(inputEl, errorEl, markGreen) {
      if (inputEl) {
        inputEl.classList.remove('is-invalid');
        inputEl.classList.toggle('is-valid', Boolean(markGreen));
        inputEl.setAttribute('aria-invalid', 'false');
      }
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
      }
    }

    function validateSingleDeliveryField(cfg, options) {
      if (!cfg || !cfg.input) return true;
      const opts = options || {};
      const val = (cfg.input.value || '').trim();

      if (!val && !opts.showEmptyError) {
        resetFieldState(cfg.input, cfg.errorEl);
        return !cfg.required;
      }

      const res = cfg.validator(cfg.input.value);
      if (!res.valid) {
        setFieldError(cfg.input, cfg.errorEl, res.message, Boolean(opts.shake));
        return false;
      }

      setFieldValid(cfg.input, cfg.errorEl, val.length > 0);
      return true;
    }

    function clearAllDeliveryFieldErrors() {
      DELIVERY_FIELD_CONFIGS.forEach((cfg) => resetFieldState(cfg.input, cfg.errorEl));
    }

    function setDeliveryMode(mode, options) {
      const opts = options || {};
      const syncCheckbox = opts.syncCheckbox !== false;
      deliveryMode = mode === 'home' ? 'home' : 'pickup';

      if (pickupBtn) {
        const isPickup = deliveryMode === 'pickup';
        pickupBtn.classList.toggle('active', isPickup);
        pickupBtn.setAttribute('aria-pressed', String(isPickup));
      }
      if (homeBtn) {
        const isHome = deliveryMode === 'home';
        homeBtn.classList.toggle('active', isHome);
        homeBtn.setAttribute('aria-pressed', String(isHome));
      }
      if (homeFieldsWrap) {
        homeFieldsWrap.classList.toggle('is-open', deliveryMode === 'home');
      }
      if (pickupNoteEl) {
        pickupNoteEl.classList.toggle('hidden', deliveryMode === 'home');
      }
      if (deliveryMode === 'pickup') {
        clearAllDeliveryFieldErrors();
      }

      if (syncCheckbox && optDelivery) {
        optDelivery.checked = (deliveryMode === 'home');
        calculateTastingTotal();
      }

      updateDeliverySummary();
    }

    function validateHomeDeliveryFields() {
      if (deliveryMode !== 'home') return true;
      let firstInvalid = null;
      let allValid = true;

      DELIVERY_FIELD_CONFIGS.forEach((cfg) => {
        if (!cfg.input) return;
        const ok = validateSingleDeliveryField(cfg, { shake: true, showEmptyError: true });
        if (!ok) {
          allValid = false;
          if (!firstInvalid) firstInvalid = cfg.input;
        }
      });

      if (!allValid && firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
        firstInvalid.focus({ preventScroll: true });
      }
      return allValid;
    }

    if (pickupBtn) {
      pickupBtn.addEventListener('click', () => setDeliveryMode('pickup', { syncCheckbox: true }));
    }
    if (homeBtn) {
      homeBtn.addEventListener('click', () => setDeliveryMode('home', { syncCheckbox: true }));
    }

    if (deliveryCitySelect) deliveryCitySelect.addEventListener('change', updateDeliverySummary);

    DELIVERY_FIELD_CONFIGS.forEach((cfg) => {
      if (!cfg.input) return;
      cfg.input.addEventListener('input', () => {
        validateSingleDeliveryField(cfg, { shake: false, showEmptyError: false });
        if (cfg.input === deliveryStreetInput) updateDeliverySummary();
      });
      cfg.input.addEventListener('blur', () => {
        if (deliveryMode !== 'home') return;
        validateSingleDeliveryField(cfg, { shake: false, showEmptyError: true });
      });
    });

    // =========================================================================
    // МОДАЛЬНЕ ВІКНО ПІДТВЕРДЖЕННЯ ЗАМОВЛЕННЯ
    // =========================================================================
    function openOrderModal() {
      if (!orderModal) return;
      orderModal.classList.add('is-open');
      orderModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (orderModalClose) orderModalClose.focus();
    }

    function closeOrderModal() {
      if (!orderModal) return;
      orderModal.classList.remove('is-open');
      orderModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (modalCopyBtn) modalCopyBtn.textContent = 'Скопіювати чек';
    }

    function persistOrder(orderObj) {
      try {
        const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(existing) ? existing : [];
        list.unshift(orderObj);
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
      } catch (err) {
        // ignore storage restrictions
      }
    }

    if (orderModal) {
      orderModal.addEventListener('click', (e) => {
        if (e.target === orderModal) closeOrderModal();
      });
    }
    if (orderModalClose) orderModalClose.addEventListener('click', closeOrderModal);
    if (modalDoneBtn) modalDoneBtn.addEventListener('click', closeOrderModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && orderModal && orderModal.classList.contains('is-open')) {
        closeOrderModal();
      }
    });

    if (modalCopyBtn) {
      modalCopyBtn.addEventListener('click', () => {
        if (!lastFormattedReceiptText) return;
        const markCopied = () => {
          modalCopyBtn.textContent = 'Скопіювано ✓';
          window.setTimeout(() => {
            modalCopyBtn.textContent = 'Скопіювати чек';
          }, 2000);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lastFormattedReceiptText).then(markCopied).catch(() => {});
        } else {
          const temp = document.createElement('textarea');
          temp.value = lastFormattedReceiptText;
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          try {
            document.execCommand('copy');
            markCopied();
          } catch (err) {
            // ignore
          }
          document.body.removeChild(temp);
        }
      });
    }

    // 2. Плавна поява карток при скролі (IntersectionObserver)
    const revealEls = document.querySelectorAll('.somelia-reveal');
    if (revealEls.length) {
      if (prefersReducedMotion || typeof window.IntersectionObserver !== 'function') {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      } else {
        const observer = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        }, { threshold: 0.1 });

        revealEls.forEach((el) => observer.observe(el));
      }
    }

    // 3. Додавання слухачів подій (Events: input та change для миттєвого перерахунку)
    guestsInput.addEventListener('input', calculateTastingTotal);
    guestsInput.addEventListener('change', calculateTastingTotal);
    formatSelect.addEventListener('change', calculateTastingTotal);

    if (optSommelier) optSommelier.addEventListener('change', calculateTastingTotal);
    if (optOakBox) optOakBox.addEventListener('change', calculateTastingTotal);
    if (optDelivery) {
      optDelivery.addEventListener('change', () => {
        setDeliveryMode(optDelivery.checked ? 'home' : 'pickup', { syncCheckbox: false });
        calculateTastingTotal();
      });
    }

    // Інтеграція з Майстром підбору пари (синхронізація рекомендованого рівня сету)
    window.addEventListener('somelia:apply-tier', (e) => {
      if (!e || !e.detail || !e.detail.tier) return;
      const tier = String(e.detail.tier);
      const hasOption = Array.from(formatSelect.options).some((opt) => opt.value === tier);
      if (hasOption) {
        formatSelect.value = tier;
        calculateTastingTotal();
        formatSelect.classList.add('ring-2', 'ring-amber-500');
        window.setTimeout(() => {
          formatSelect.classList.remove('ring-2', 'ring-amber-500');
        }, 1200);
      }
    });

    // Кнопка замовлення дегустаційного сету -> валідація дати та доставки -> модальний чек
    if (orderBtn) {
      orderBtn.addEventListener('click', () => {
        if (orderBtn.disabled) return;
        if (!validateAndSyncDate()) return;
        if (!validateHomeDeliveryFields()) return;

        const orderCode = 'SML-' + String(Math.floor(1000 + Math.random() * 9000));
        const selectedOption = formatSelect.options[formatSelect.selectedIndex];
        const setLabel = selectedOption ? selectedOption.textContent.split('—')[0].trim() : 'Преміум сет';
        const guestsVal = guestsInput.value.trim();
        const cheeseNorm = cheeseWeightEl ? cheeseWeightEl.textContent : '';
        const wineNorm = wineBottlesEl ? wineBottlesEl.textContent : '';
        const datetimeLabel = `${formatUkrainianDate(dateInput ? dateInput.value : '')}, ${selectedTimeSlot}`;
        const totalStr = totalPriceEl.textContent;
        const perGuestStr = perGuestPriceEl ? perGuestPriceEl.textContent : '';

        const activeExtras = EXTRA_META
          .filter((m) => m.input && m.input.checked)
          .map((m) => `${m.label} (+${formatter.format(m.price)} грн)`);
        const extrasText = activeExtras.length ? activeExtras.join(', ') : 'Без додаткових опцій';

        let deliveryText = 'Самовивіз: Київ, вул. Смаку, 12';
        let noteText = '';

        if (deliveryMode === 'home') {
          const city = deliveryCitySelect ? deliveryCitySelect.value : 'Київ';
          const street = deliveryStreetInput ? deliveryStreetInput.value.trim() : '';
          const apt = deliveryAptInput ? deliveryAptInput.value.trim() : '';
          const recipient = deliveryNameInput ? deliveryNameInput.value.trim() : '';
          const phone = deliveryPhoneInput ? deliveryPhoneInput.value.trim() : '';
          const comment = deliveryCommentInput ? deliveryCommentInput.value.trim() : '';
          const isContactless = Boolean(deliveryContactlessInput && deliveryContactlessInput.checked);

          const addressParts = [city, street];
          if (apt) addressParts.push(apt);
          deliveryText = `Доставка на дім: ${addressParts.join(', ')} • ${recipient} (${phone})`;

          const noteParts = [];
          if (isContactless) noteParts.push('Безконтактна доставка (біля дверей)');
          if (comment) noteParts.push(comment);
          noteText = noteParts.join(' • ');
        }

        if (modalOrderNumberEl) modalOrderNumberEl.textContent = orderCode;
        if (modalReceiptSetEl) modalReceiptSetEl.textContent = setLabel;
        if (modalReceiptGuestsEl) modalReceiptGuestsEl.textContent = `${guestsVal} ос. • ${cheeseNorm}, ${wineNorm}`;
        if (modalReceiptDatetimeEl) modalReceiptDatetimeEl.textContent = datetimeLabel;
        if (modalReceiptDeliveryEl) modalReceiptDeliveryEl.textContent = deliveryText;
        if (modalReceiptExtrasEl) modalReceiptExtrasEl.textContent = extrasText;
        if (modalReceiptTotalEl) modalReceiptTotalEl.textContent = `${totalStr} грн`;

        if (modalReceiptNoteRowEl && modalReceiptNoteEl) {
          if (noteText) {
            modalReceiptNoteEl.textContent = noteText;
            modalReceiptNoteRowEl.classList.remove('hidden');
          } else {
            modalReceiptNoteEl.textContent = '';
            modalReceiptNoteRowEl.classList.add('hidden');
          }
        }

        lastFormattedReceiptText = [
          `SOMELIA — Замовлення ${orderCode}`,
          `Сет: ${setLabel}`,
          `Гості: ${guestsVal} (${cheeseNorm}, ${wineNorm})`,
          `Дата та час: ${datetimeLabel}`,
          `Отримання: ${deliveryText}`,
          `Опції: ${extrasText}`,
          noteText ? `Коментар: ${noteText}` : '',
          `Разом: ${totalStr} грн (${perGuestStr} грн/ос.)`
        ].filter(Boolean).join('\n');

        persistOrder({
          orderCode,
          setLabel,
          guests: guestsVal,
          datetime: datetimeLabel,
          delivery: deliveryText,
          extras: extrasText,
          note: noteText,
          total: `${totalStr} грн`
        });

        openOrderModal();
      });
    }

    // Первинний розрахунок при завантаженні (Happy Path за замовчуванням)
    setDeliveryMode(optDelivery && optDelivery.checked ? 'home' : 'pickup', { syncCheckbox: false });
    calculateTastingTotal();
  });
})();
