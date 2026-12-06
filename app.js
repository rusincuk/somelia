/**
 * =============================================================================
 * SOMELIA — Скрипт ініціалізації зовнішніх динамічних JS-бібліотек
 * Лабораторна робота №10: Інтеграція динамічних медіакомпонентів та JS-бібліотек
 * Архітектура: Vanilla JS (без jQuery), відкладений Typed.js + ліниве підвантаження
 * Fancybox v5 та Swiper.js v11 при наближенні до секції (IntersectionObserver)
 * =============================================================================
 */

document.addEventListener('DOMContentLoaded', function () {
  var loadedStyles = {};
  var loadedScripts = {};

  function loadStyleOnce(href) {
    if (loadedStyles[href]) return loadedStyles[href];
    loadedStyles[href] = new Promise(function (resolve, reject) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    });
    return loadedStyles[href];
  }

  function loadScriptOnce(src) {
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
    return loadedScripts[src];
  }

  // ===========================================================================
  // 1. ВІДКЛАДЕНИЙ TYPED.JS (не блокує початкове малювання і TBT на телефоні)
  // ===========================================================================
  var typedTarget = document.getElementById('typed-somelia');
  var typedStarted = false;
  var typedTimer = null;
  var interactionEvents = ['pointerdown', 'keydown', 'touchstart', 'scroll'];

  function startTypedAnimation() {
    if (typedStarted || !typedTarget) return;
    typedStarted = true;

    if (typedTimer) {
      clearTimeout(typedTimer);
      typedTimer = null;
    }
    interactionEvents.forEach(function (evt) {
      window.removeEventListener(evt, startTypedAnimation, { passive: true });
    });

    loadScriptOnce('https://cdn.jsdelivr.net/npm/typed.js@2.0.12').then(function () {
      if (typeof Typed === 'undefined') return;
      typedTarget.textContent = '';
      new Typed('#typed-somelia', {
        strings: [
          'крафтових сирів та шляхетного вина.',
          'ідеальних дегустаційних пар.',
          'українських локальних теруарів.',
          'вишуканого гастрономічного задоволення.'
        ],
        typeSpeed: 55,
        backSpeed: 30,
        backDelay: 2000,
        startDelay: 0,
        loop: true,
        showCursor: true,
        cursorChar: '|'
      });
    });
  }

  if (typedTarget) {
    interactionEvents.forEach(function (evt) {
      window.addEventListener(evt, startTypedAnimation, { once: true, passive: true });
    });

    function scheduleTypedFallback() {
      typedTimer = setTimeout(startTypedAnimation, 3500);
    }

    if (document.readyState === 'complete') {
      scheduleTypedFallback();
    } else {
      window.addEventListener('load', scheduleTypedFallback, { once: true });
    }
  }

  // ===========================================================================
  // 2. ЛІНИВЕ ПІДВАНТАЖЕННЯ FANCYBOX V5 (Модальна галерея + QR)
  // ===========================================================================
  var fancyboxPromise = null;
  var fancyboxBound = false;

  function ensureFancybox() {
    if (fancyboxBound && typeof Fancybox !== 'undefined') {
      return Promise.resolve();
    }
    if (fancyboxPromise) return fancyboxPromise;

    fancyboxPromise = Promise.all([
      loadStyleOnce('https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.css'),
      loadScriptOnce('https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.umd.js')
    ]).then(function () {
      if (typeof Fancybox !== 'undefined' && !fancyboxBound) {
        Fancybox.bind('[data-fancybox="somelia-gallery"]', {
          Carousel: {
            transition: 'fade',
            friction: 0.8
          },
          Images: {
            zoom: true,
            Panzoom: {
              maxScale: 3
            }
          },
          Toolbar: {
            display: {
              left: ['infobar'],
              middle: ['zoomIn', 'zoomOut', 'toggle1to1', 'rotateCCW', 'rotateCW'],
              right: ['slideshow', 'thumbs', 'close']
            }
          },
          showClass: 'fancybox-fadeIn',
          hideClass: 'fancybox-fadeOut'
        });
        Fancybox.bind('[data-fancybox="somelia-qr"]', {});
        fancyboxBound = true;
      }
    });

    return fancyboxPromise;
  }

  // Delegated fallback: якщо користувач клікнув до того, як секція підвантажилась
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[data-fancybox]') : null;
    if (!link || (fancyboxBound && typeof Fancybox !== 'undefined')) return;

    e.preventDefault();
    ensureFancybox().then(function () {
      if (typeof Fancybox !== 'undefined') {
        link.click();
      }
    });
  });

  // ===========================================================================
  // 3. ЛІНИВЕ ПІДВАНТАЖЕННЯ SWIPER.JS V11 (Слайдер відгуків сомельє)
  // ===========================================================================
  var swiperPromise = null;
  var swiperInstance = null;

  function ensureSwiper() {
    if (swiperInstance) return Promise.resolve(swiperInstance);
    if (swiperPromise) return swiperPromise;

    var swiperTarget = document.querySelector('.reviews-swiper');
    if (!swiperTarget) return Promise.resolve(null);

    swiperPromise = Promise.all([
      loadStyleOnce('https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css'),
      loadScriptOnce('https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js')
    ]).then(function () {
      if (typeof Swiper !== 'undefined' && !swiperInstance) {
        swiperInstance = new Swiper('.reviews-swiper', {
          loop: true,
          speed: 700,
          spaceBetween: 25,
          grabCursor: true,
          autoplay: {
            delay: 3500,
            disableOnInteraction: false,
            pauseOnMouseEnter: true
          },
          pagination: {
            el: '.swiper-pagination',
            clickable: true,
            dynamicBullets: true
          },
          navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev'
          },
          breakpoints: {
            320: {
              slidesPerView: 1,
              spaceBetween: 16
            },
            768: {
              slidesPerView: 2,
              spaceBetween: 20
            },
            1024: {
              slidesPerView: 3,
              spaceBetween: 24
            }
          }
        });
      }
      return swiperInstance;
    });

    return swiperPromise;
  }

  // ===========================================================================
  // 4. INTERSECTION OBSERVER (Завантаження за ~400px до появи секції)
  // ===========================================================================
  var gallerySection = document.getElementById('gallery');
  var reviewsSection = document.getElementById('reviews') || document.querySelector('.reviews-swiper');

  if ('IntersectionObserver' in window) {
    var pluginObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (entry.target === gallerySection) {
          ensureFancybox();
          observer.unobserve(entry.target);
        } else if (entry.target === reviewsSection) {
          ensureSwiper();
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '400px 0px' });

    if (gallerySection) pluginObserver.observe(gallerySection);
    if (reviewsSection) pluginObserver.observe(reviewsSection);
  } else {
    if (gallerySection) ensureFancybox();
    if (reviewsSection) ensureSwiper();
  }
});
