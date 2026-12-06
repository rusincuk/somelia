// SOMELIA — YouTube Media Controller (Click-to-load Facade + file:// safe fallback)
(function() {
  'use strict';
  function initYouTubePlayer() {
    var cover = document.getElementById('ytLocalCover');
    var container = document.getElementById('videoContainer');
    if (!cover || !container) return;

    cover.style.display = 'flex';

    // Keep native YouTube link behavior on file:// to avoid Error 153
    if (window.location.protocol === 'file:') {
      return;
    }

    cover.addEventListener('click', function(e) {
      e.preventDefault();
      if (document.getElementById('mainVideoPlayer')) return;

      var videoId = cover.getAttribute('data-video-id') || '55B1mvQuGBI';
      var iframe = document.createElement('iframe');
      iframe.id = 'mainVideoPlayer';
      iframe.src = 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0';
      iframe.title = 'Відео-презентація культури українського виноробства та крафтового сироваріння SOMELIA';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.className = 'w-full h-full border-0 block';
      iframe.allowFullscreen = true;

      container.appendChild(iframe);
      cover.remove();
    });
  }

  function initGoogleMapFacade() {
    var btn = document.getElementById('loadGoogleMapBtn');
    var container = document.getElementById('mapContainer');
    var facade = document.getElementById('mapFacade');
    if (!btn || !container) return;

    btn.addEventListener('click', function() {
      if (document.getElementById('googleMapFrame')) return;

      var mapSrc = btn.getAttribute('data-map-src');
      if (!mapSrc) return;

      var iframe = document.createElement('iframe');
      iframe.id = 'googleMapFrame';
      iframe.src = mapSrc;
      iframe.title = 'Інтерактивна Google-карта розташування дегустаційного залу SOMELIA (Київ, вул. Спаська, 12)';
      iframe.className = 'w-full h-full border-0 block';
      iframe.style.minHeight = '420px';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      iframe.allowFullscreen = true;

      container.appendChild(iframe);
      if (facade) facade.remove();
    });
  }

  function initMediaHandlers() {
    initYouTubePlayer();
    initGoogleMapFacade();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMediaHandlers);
  } else {
    initMediaHandlers();
  }
})();
