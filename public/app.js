/* ==========================================================================
   No Longer In Backlog — Client Application
   ========================================================================== */

(function () {
  'use strict';

  const LOCAL_STORAGE_KEY = 'no_longer_in_backlog_games_v2';
  const HANDLE_STORAGE_KEY = 'nlib_social_handle';
  const GOAL_STORAGE_KEY = 'nlib_annual_goals';
  const PERIOD_VIEW_STORAGE_KEY = 'nlib_period_view_mode';
  const GROUP_VIEW_STORAGE_KEY = 'nlib_group_view_mode';
  const ABOUT_PROFILE_STORAGE_KEY = 'nlib_about_profile';
  const FALLBACK_COVER = 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%22%20height%3D%22100%22%20viewBox%3D%220%200%2024%2024%22%3E%3Crect%20fill%3D%22%23101013%22%20width%3D%2224%22%20height%3D%2224%22%2F%3E%3C%2Fsvg%3E';

  // App State
  let games = [];
  let nowPlaying = [];
  let aboutProfileCache = null;
  let isReadOnlyMode = false;
  let currentView = 'home'; // 'home' | 'year' | 'decade' | 'stats'
  let activeYear = null;
  let activeDecade = null;
  let rawgDebounceTimer = null;
  let activeAddMethod = 'api'; // 'api' | 'manual'
  let currentFormRating = 8;
  let currentDetailGame = null;
  let detailExportFormat = 'story'; // 'story' (9:16 default!) | 'horizontal'
  let detailAccentMode = 'auto'; // 'auto' (extracted from cover) | 'orange'
  let currentDetailAccent = { hex: '#ff6a00', soft: 'rgba(255, 106, 0, 0.14)', border: 'rgba(255, 106, 0, 0.5)', ink: '#09090b' };
  let currentActiveGroup = 'Favoritos de toda la vida';
  let periodViewMode = localStorage.getItem(PERIOD_VIEW_STORAGE_KEY) === 'list' ? 'list' : 'grid';
  const savedGroupView = localStorage.getItem(GROUP_VIEW_STORAGE_KEY);
  let groupViewMode = (savedGroupView === 'grid' || savedGroupView === 'list' || savedGroupView === 'bounce') ? savedGroupView : 'bounce';

  // Year/Decade Filter State
  let filterSearchQuery = '';
  let filterPlatform = 'all';
  let filterSort = 'order-desc';

  // Social Studio State
  let socialFormat = 'horizontal'; // 'horizontal' | 'feed' | 'story'
  let socialSort = 'order-asc';
  let socialShowRatings = true;
  let socialShowOrder = true;
  let socialPeriodContext = null; // { mode: 'year'|'decade', value: string }

  // DOM Elements
  const btnMenuToggle = document.getElementById('btn-menu-toggle');
  const btnDrawerClose = document.getElementById('btn-drawer-close');
  const navDrawer = document.getElementById('nav-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');

  const btnLogoHome = document.getElementById('btn-logo-home');
  const navTabHome = document.getElementById('nav-tab-home');
  const navTabCurrentYear = document.getElementById('nav-tab-current-year');
  const navTabYearLabel = document.getElementById('nav-tab-year-label');
  const navTabCollections = document.getElementById('nav-tab-collections');
  const navTabStats = document.getElementById('nav-tab-stats');
  const navTabAbout = document.getElementById('nav-tab-about');

  const btnQuickAdd = document.getElementById('btn-quick-add');
  const btnHomeAdd = document.getElementById('btn-home-add');
  const btnCollectionsBack = document.getElementById('btn-collections-back');
  const btnYearBack = document.getElementById('btn-year-back');
  const btnStatsBack = document.getElementById('btn-stats-back');
  const btnAboutBack = document.getElementById('btn-about-back');

  const viewHome = document.getElementById('view-home');
  const viewCollections = document.getElementById('view-collections');
  const viewYear = document.getElementById('view-year');
  const viewStats = document.getElementById('view-stats');
  const viewAbout = document.getElementById('view-about');

  const recentGamesList = document.getElementById('recent-games-list');
  const yearGamesList = document.getElementById('year-games-list');

  // Drawer Year & Decade Elements
  const drawerBtnViewYears = document.getElementById('drawer-btn-view-years');
  const drawerBtnViewDecades = document.getElementById('drawer-btn-view-decades');
  const drawerYearsContainer = document.getElementById('drawer-years-container');
  const drawerDecadesContainer = document.getElementById('drawer-decades-container');
  const drawerYearsList = document.getElementById('drawer-years-list');
  const drawerDecadesList = document.getElementById('drawer-decades-list');
  const drawerSocialHandle = document.getElementById('drawer-social-handle');

  // Year/Decade Toolbar Elements
  const yearSearchInput = document.getElementById('year-search-input');
  const yearPlatformFilter = document.getElementById('year-platform-filter');
  const yearSortSelect = document.getElementById('year-sort-select');
  const yearFilterStatus = document.getElementById('year-filter-status');

  // Modal Game Form Elements
  const modalGame = document.getElementById('modal-game');
  const btnModalClose = document.getElementById('btn-modal-close');
  const btnModalCancel = document.getElementById('btn-modal-cancel');
  const gameForm = document.getElementById('game-form');
  const modalGameTitle = document.getElementById('modal-game-title');

  const tabBtnApi = document.getElementById('tab-btn-api');
  const tabBtnManual = document.getElementById('tab-btn-manual');
  const methodApiSection = document.getElementById('method-api-section');
  const methodManualSection = document.getElementById('method-manual-section');

  const formGameId = document.getElementById('form-game-id');
  const formRawgId = document.getElementById('form-rawg-id');
  const formCoverHidden = document.getElementById('form-cover-hidden');
  const formTitleApi = document.getElementById('form-title-api');
  const formTitleManual = document.getElementById('form-title-manual');
  const formCoverUrl = document.getElementById('form-cover-url');
  const formFileInput = document.getElementById('form-file-input');
  const formPlatform = document.getElementById('form-platform');
  const formDate = document.getElementById('form-date');
  const formDecade = document.getElementById('form-decade');
  const formComment = document.getElementById('form-comment');

  const ratingNumberDisplay = document.getElementById('rating-number-display');
  const ratingStarsContainer = document.getElementById('rating-stars-container');

  // RAWG Search Elements
  const btnRawgSearch = document.getElementById('btn-rawg-search');
  const rawgSuggestions = document.getElementById('rawg-suggestions');
  const rawgSuggestionsLoading = document.getElementById('rawg-suggestions-loading');
  const rawgSuggestionsList = document.getElementById('rawg-suggestions-list');

  const apiSelectedBadge = document.getElementById('api-selected-badge');
  const apiSelectedCoverImg = document.getElementById('api-selected-cover-img');
  const apiSelectedTitle = document.getElementById('api-selected-title');
  const btnClearApiSelection = document.getElementById('btn-clear-api-selection');

  const manualPreviewContainer = document.getElementById('manual-preview-container');
  const manualPreviewImg = document.getElementById('manual-preview-img');
  const manualPreviewStatus = document.getElementById('manual-preview-status');
  const btnClearManualImg = document.getElementById('btn-clear-manual-img');

  // Social Studio Modal Elements
  const btnGenerateSocialImage = document.getElementById('btn-generate-social-image');
  const modalSocial = document.getElementById('modal-social');
  const btnSocialClose = document.getElementById('btn-social-close');
  const btnSocialCancel = document.getElementById('btn-social-cancel');
  const btnDownloadSocialImg = document.getElementById('btn-download-social-img');
  const btnCopySocialImg = document.getElementById('btn-copy-social-img');
  const btnOpenSocialImg = document.getElementById('btn-open-social-img');
  const socialSavedInfo = document.getElementById('social-saved-info');
  const savedServerLink = document.getElementById('saved-server-link');
  const socialShowcaseCard = document.getElementById('social-showcase-card');
  const socialGamesGrid = document.getElementById('social-games-grid');
  const socialSortSelect = document.getElementById('social-sort-select');
  const socialHandleInput = document.getElementById('social-handle-input');
  const socialToggleRatings = document.getElementById('social-toggle-ratings');
  const socialToggleOrder = document.getElementById('social-toggle-order');

  // Backup Elements
  const btnExportJson = document.getElementById('btn-export-json');
  const importFileInput = document.getElementById('import-file-input');

  /* ==========================================================================
     UTILITIES & PREFERENCES
     ========================================================================== */

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function normalizeGroup(name) {
    if (!name) return '';
    const lower = name.toLowerCase();
    if (lower.includes('favoritos')) return 'Favoritos de toda la vida';
    if (lower.includes('soundtrack')) return 'Mejores soundtrack';
    return name;
  }

  function getSocialHandle() {
    return (localStorage.getItem(HANDLE_STORAGE_KEY) || '').trim();
  }

  function setSocialHandle(val) {
    const clean = (val || '').trim();
    localStorage.setItem(HANDLE_STORAGE_KEY, clean);
    if (drawerSocialHandle && drawerSocialHandle.value !== clean) drawerSocialHandle.value = clean;
    if (socialHandleInput && socialHandleInput.value !== clean) socialHandleInput.value = clean;
    updateExportHandles();
  }

  function updateExportHandles() {
    const handle = getSocialHandle();
    const gHandle = document.getElementById('group-render-handle');
    const sHandle = document.getElementById('social-handle-display');
    const dHandle = document.getElementById('detail-handle-tag');
    if (gHandle) gHandle.textContent = handle;
    if (sHandle) sHandle.textContent = handle;
    if (dHandle) dHandle.textContent = handle;
  }

  function getAnnualGoal(year) {
    try {
      const map = JSON.parse(localStorage.getItem(GOAL_STORAGE_KEY) || '{}');
      const val = parseInt(map[year], 10);
      return !isNaN(val) && val > 0 ? val : 20;
    } catch {
      return 20;
    }
  }

  function setAnnualGoal(year, goal) {
    try {
      const map = JSON.parse(localStorage.getItem(GOAL_STORAGE_KEY) || '{}');
      map[year] = goal;
      localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  function getPlatformTheme(platformName) {
    if (!platformName) {
      return { brand: 'other', class: 'platform-other', badgeClass: 'badge-other', label: 'Otros', color: '#ff6a00' };
    }

    const p = platformName.toLowerCase();

    if (p.includes('xbox') || p.includes('series x') || p.includes('series s') || p.includes('360')) {
      return { brand: 'xbox', class: 'platform-xbox', badgeClass: 'badge-xbox', label: platformName, color: '#22c55e' };
    }
    if (p.includes('playstation') || p.includes('ps5') || p.includes('ps4') || p.includes('ps3') || p.includes('ps2') || p.includes('ps1') || p.includes('vita') || p.includes('psp')) {
      return { brand: 'playstation', class: 'platform-playstation', badgeClass: 'badge-playstation', label: platformName, color: '#3b82f6' };
    }
    if (p.includes('nintendo') || p.includes('switch') || p.includes('wii') || p.includes('snes') || p.includes('nes') || p.includes('gamecube') || p.includes('3ds') || p.includes('ds') || p.includes('game boy') || p.includes('gba')) {
      return { brand: 'nintendo', class: 'platform-nintendo', badgeClass: 'badge-nintendo', label: platformName, color: '#ef4444' };
    }
    if (p.includes('pc') || p.includes('steam') || p.includes('windows') || p.includes('epic') || p.includes('gog') || p.includes('mac') || p.includes('linux')) {
      return { brand: 'pc', class: 'platform-pc', badgeClass: 'badge-pc', label: platformName, color: '#a1a1aa' };
    }

    return { brand: 'other', class: 'platform-other', badgeClass: 'badge-other', label: platformName, color: '#ff6a00' };
  }

  const PLATFORM_ICON_MAP = {
    xbox: './icons/xbox.jpg',
    playstation: './icons/playstation.jpg',
    nintendo: './icons/nintendo.jpg',
    pc: './icons/pc.jpg',
  };

  function getPlatformIconHtml(platformOrBrand, sizeClass = '') {
    if (!platformOrBrand) return '';
    const key = PLATFORM_ICON_MAP[platformOrBrand]
      ? platformOrBrand
      : getPlatformTheme(platformOrBrand).brand;
    const src = PLATFORM_ICON_MAP[key];
    if (!src) return '';
    return `<img class="platform-brand-icon ${sizeClass}" src="${src}" alt="" aria-hidden="true">`;
  }

  function shortenPlatform(name) {
    return (name || '')
      .replace('PlayStation 5', 'PS5')
      .replace('PlayStation 4', 'PS4')
      .replace('PlayStation 3', 'PS3')
      .replace('Nintendo Switch 2', 'Switch 2')
      .replace('Nintendo Switch', 'Switch')
      .replace('Xbox Series X/S', 'Xbox X/S')
      .replace('Xbox One', 'Xbox One')
      .replace('Retro (NES/SNES/PS1/etc)', 'Retro')
      .replace('Mobile (iOS/Android)', 'Mobile');
  }

  function getHighResOriginalUrl(url) {
    if (!url || typeof url !== 'string') return url;
    // Strip RAWG resize/crop path segments to fetch full native HD artwork
    if (url.includes('media.rawg.io/media/')) {
      return url
        .replace(/\/media\/resize\/\d+\/-\//, '/media/')
        .replace(/\/media\/crop\/\d+\/\d+\//, '/media/');
    }
    return url;
  }

  function getDisplayImageUrl(url) {
    if (!url || url.trim() === '') return FALLBACK_COVER;
    const clean = url.trim();
    if (clean.startsWith('/uploads/')) return `.${clean}`;
    return clean;
  }

  function getSafeImageUrl(url) {
    if (!url || url.trim() === '') return FALLBACK_COVER;
    const clean = url.trim();
    if (clean.startsWith('data:') || clean.startsWith('blob:')) {
      return clean;
    }
    if (clean.startsWith('/')) {
      return isReadOnlyMode ? `.${clean}` : clean;
    }
    const hdUrl = getHighResOriginalUrl(clean);
    if (isReadOnlyMode) {
      return hdUrl;
    }
    return `/api/proxy-image?url=${encodeURIComponent(hdUrl)}`;
  }

  function clampRating(val) {
    return Math.min(10, Math.max(1, Number(val) || 8));
  }

  function getGameDecade(game) {
    if (!game) return null;
    if (game.releaseYear && /^\d{4}s$/i.test(String(game.releaseYear).trim())) {
      return String(game.releaseYear).trim();
    }
    if (game.decade && /^\d{4}s$/i.test(String(game.decade).trim())) {
      return String(game.decade).trim();
    }
    if (game.dateCompleted && String(game.dateCompleted).length >= 4) {
      const yr = parseInt(String(game.dateCompleted).substring(0, 4), 10);
      if (!isNaN(yr) && yr >= 1950 && yr <= 2099) {
        return `${Math.floor(yr / 10) * 10}s`;
      }
    }
    if (game.releaseYear && !isNaN(parseInt(game.releaseYear, 10))) {
      const yr = parseInt(game.releaseYear, 10);
      if (yr >= 1950 && yr <= 2099) {
        return `${Math.floor(yr / 10) * 10}s`;
      }
    }
    return null;
  }

  function getGameYear(game) {
    if (!game || game.isDecadeOnly) return null;
    if (!game.dateCompleted || String(game.dateCompleted).trim() === '') return null;
    const yr = parseInt(String(game.dateCompleted).substring(0, 4), 10);
    if (!isNaN(yr) && yr >= 1970 && yr <= 2099) {
      return String(yr);
    }
    return null;
  }

  function getLatestTrackingYear() {
    const years = new Set();
    games.forEach(g => {
      const yr = getGameYear(g);
      if (yr) years.add(yr);
    });
    if (years.size === 0) return String(new Date().getFullYear());
    const sorted = Array.from(years).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
    return sorted[0];
  }

  function getGameYearOrder(game) {
    if (!game) return null;
    const yr = getGameYear(game);
    if (!yr) return null;
    const yearGames = games.filter(g => getGameYear(g) === yr);
    yearGames.sort((a, b) => {
      const dateA = a.dateCompleted || '';
      const dateB = b.dateCompleted || '';
      if (dateA !== dateB) {
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateA.localeCompare(dateB);
      }
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;
      if (idA !== idB) return idA - idB;
      return String(a.title || '').localeCompare(String(b.title || ''));
    });
    const idx = yearGames.findIndex(g => String(g.id) === String(game.id));
    return idx >= 0 ? idx + 1 : 1;
  }

  /* ==========================================================================
     INIT & DATA LOADING
     ========================================================================== */

  async function init() {
    setupEventListeners();
    renderInteractiveRating(8);

    const savedHandle = getSocialHandle();
    if (drawerSocialHandle) drawerSocialHandle.value = savedHandle;
    if (socialHandleInput) socialHandleInput.value = savedHandle;

    await loadGamesData();
    await loadNowPlayingData();
    await loadAboutProfileData();
    refreshUI();
    initLandingGridMotion();
    initBackgroundMusic();
    initLandingMetrics();
  }

  /* ==========================================================================
     BACKGROUND MUSIC (MP3 LOOP WITH GENTLE FADE-IN & TOGGLE)
     ========================================================================== */

  const MUSIC_MUTED_KEY = 'nlib_music_muted';
  let bgMusicStarted = false;

  function syncMusicPlayerUI() {
    const audio = document.getElementById('bg-music-audio');
    const player = document.getElementById('rail-music-player');
    const btn = document.getElementById('btn-music-toggle');
    if (!audio || !player || !btn) return;

    const playing = !audio.paused && !audio.ended;
    player.classList.toggle('is-playing', playing);
    btn.textContent = playing ? 'Detener' : 'Reproducir';
  }

  function startBackgroundMusicWithFade() {
    const audio = document.getElementById('bg-music-audio');
    if (!audio) return;

    const targetVol = 0.28;
    audio.volume = 0.02;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        bgMusicStarted = true;
        syncMusicPlayerUI();
        let vol = 0.02;
        const fadeTimer = setInterval(() => {
          if (audio.paused) {
            clearInterval(fadeTimer);
            return;
          }
          vol = Math.min(targetVol, vol + 0.03);
          audio.volume = vol;
          if (vol >= targetVol) clearInterval(fadeTimer);
        }, 70);
      }).catch(() => {
        syncMusicPlayerUI();
      });
    }
  }

  function tryAutoStartMusic() {
    if (bgMusicStarted) return;
    if (localStorage.getItem(MUSIC_MUTED_KEY) === '1') return;
    startBackgroundMusicWithFade();
  }

  function initBackgroundMusic() {
    const audio = document.getElementById('bg-music-audio');
    const btn = document.getElementById('btn-music-toggle');
    if (!audio || !btn || btn.dataset.bound) return;
    btn.dataset.bound = '1';

    audio.addEventListener('play', syncMusicPlayerUI);
    audio.addEventListener('pause', syncMusicPlayerUI);

    btn.addEventListener('click', () => {
      if (audio.paused) {
        localStorage.removeItem(MUSIC_MUTED_KEY);
        startBackgroundMusicWithFade();
      } else {
        audio.pause();
        localStorage.setItem(MUSIC_MUTED_KEY, '1');
        syncMusicPlayerUI();
      }
    });

    syncMusicPlayerUI();
  }

  /* ==========================================================================
     LANDING METRICS — SUBTLE VISITS COUNTER & OUTLINE HEART (MAX 5 / VISIT)
     ========================================================================== */

  const MAX_HEARTS_PER_VISIT = 5;
  const PUBLIC_COUNTER_BASE = 'https://countapi.mileshilliard.com/api/v1';
  const PUBLIC_VISITS_KEY = 'nachogrindsilva_nlib_visits';
  const PUBLIC_HEARTS_KEY = 'nachogrindsilva_nlib_hearts';

  async function initLandingMetrics() {
    const visitsEl = document.getElementById('landing-visits-count');
    const heartsEl = document.getElementById('landing-hearts-count');
    const heartBtn = document.getElementById('btn-landing-heart');
    const burstLayer = document.getElementById('heart-burst-layer');

    const renderCounts = (data) => {
      if (!data) return;
      if (visitsEl && typeof data.visits === 'number') visitsEl.textContent = String(data.visits);
      if (heartsEl && typeof data.hearts === 'number') heartsEl.textContent = String(data.hearts);
    };

    const parseCounterVal = (json) => {
      const val = Number(json?.value);
      return Number.isFinite(val) ? val : null;
    };

    const alreadyCounted = sessionStorage.getItem('nlib_visit_counted') === '1';

    if (isReadOnlyMode) {
      const cachedVisits = parseInt(localStorage.getItem('nlib_public_visits') || '0', 10) || 0;
      const cachedHearts = parseInt(localStorage.getItem('nlib_public_hearts') || '0', 10) || 0;
      renderCounts({ visits: cachedVisits, hearts: cachedHearts });

      try {
        const visitUrl = alreadyCounted
          ? `${PUBLIC_COUNTER_BASE}/get/${PUBLIC_VISITS_KEY}`
          : `${PUBLIC_COUNTER_BASE}/hit/${PUBLIC_VISITS_KEY}`;
        const [vRes, hRes] = await Promise.all([
          fetch(visitUrl, { cache: 'no-store' }),
          fetch(`${PUBLIC_COUNTER_BASE}/get/${PUBLIC_HEARTS_KEY}`, { cache: 'no-store' }).catch(() => null),
        ]);
        if (vRes && vRes.ok) {
          const vVal = parseCounterVal(await vRes.json());
          if (vVal !== null) {
            renderCounts({ visits: vVal });
            localStorage.setItem('nlib_public_visits', String(vVal));
          }
          if (!alreadyCounted) sessionStorage.setItem('nlib_visit_counted', '1');
        }
        if (hRes && hRes.ok) {
          const hVal = parseCounterVal(await hRes.json());
          if (hVal !== null) {
            renderCounts({ hearts: hVal });
            localStorage.setItem('nlib_public_hearts', String(hVal));
          }
        } else if (hRes && hRes.status === 404) {
          renderCounts({ hearts: 0 });
          localStorage.setItem('nlib_public_hearts', '0');
        }
      } catch {
        // Keep cached values if offline
      }
    } else {
      try {
        const endpoint = alreadyCounted ? '/api/metrics' : '/api/metrics/visit';
        const res = await fetch(endpoint, { method: alreadyCounted ? 'GET' : 'POST' });
        if (res.ok) {
          const data = await res.json();
          renderCounts(data);
          if (!alreadyCounted) sessionStorage.setItem('nlib_visit_counted', '1');
        }
      } catch {
        // Offline fallback
      }
    }

    if (!heartBtn || heartBtn.dataset.bound) return;
    heartBtn.dataset.bound = '1';

    let givenThisVisit = parseInt(sessionStorage.getItem('nlib_visit_hearts') || '0', 10) || 0;

    const syncHeartLimitState = () => {
      const maxed = givenThisVisit >= MAX_HEARTS_PER_VISIT;
      heartBtn.classList.toggle('is-liked', givenThisVisit > 0);
      heartBtn.classList.toggle('is-maxed', maxed);
      heartBtn.title = maxed
        ? `Máximo de ${MAX_HEARTS_PER_VISIT} corazones en esta visita`
        : `Dejar un corazón (${MAX_HEARTS_PER_VISIT - givenThisVisit} disponibles)`;
    };
    syncHeartLimitState();

    const spawnFloatingHeart = () => {
      if (!burstLayer) return;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', 'heart-float-particle');
      const dx = Math.round((Math.random() - 0.5) * 32);
      const rot = Math.round((Math.random() - 0.5) * 30);
      svg.style.setProperty('--hx', `${dx}px`);
      svg.style.setProperty('--hr', `${rot}deg`);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M12 20.5s-7.5-4.7-9.5-9.2C1.1 8.1 2.9 4.5 6.6 4.5c2.2 0 3.9 1.2 5.4 3 1.5-1.8 3.2-3 5.4-3 3.7 0 5.5 3.6 4.1 6.8-2 4.5-9.5 9.2-9.5 9.2z');
      svg.appendChild(path);
      burstLayer.appendChild(svg);
      setTimeout(() => svg.remove(), 750);
    };

    heartBtn.addEventListener('click', async () => {
      if (givenThisVisit >= MAX_HEARTS_PER_VISIT) return;

      givenThisVisit += 1;
      sessionStorage.setItem('nlib_visit_hearts', String(givenThisVisit));
      syncHeartLimitState();

      // Optimistic +1 & pop animation
      if (heartsEl) {
        const cur = parseInt(heartsEl.textContent || '0', 10) || 0;
        const next = cur + 1;
        heartsEl.textContent = String(next);
        if (isReadOnlyMode) localStorage.setItem('nlib_public_hearts', String(next));
      }
      heartBtn.classList.remove('is-beating');
      void heartBtn.offsetWidth;
      heartBtn.classList.add('is-beating');
      spawnFloatingHeart();

      try {
        if (isReadOnlyMode) {
          const res = await fetch(`${PUBLIC_COUNTER_BASE}/hit/${PUBLIC_HEARTS_KEY}`, { cache: 'no-store' });
          if (res.ok) {
            const hVal = parseCounterVal(await res.json());
            if (hVal !== null) {
              renderCounts({ hearts: hVal });
              localStorage.setItem('nlib_public_hearts', String(hVal));
            }
          }
        } else {
          const res = await fetch('/api/metrics/heart', { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            renderCounts(data);
          }
        }
      } catch {
        // Keep optimistic count
      }
    });
  }

  /* ==========================================================================
     LANDING SPLASH — 3D GRID MOTION
     ========================================================================== */

  let gmRafId = null;
  let gmPointerHandler = null;

  function stopLandingGridMotion() {
    if (gmRafId !== null) {
      cancelAnimationFrame(gmRafId);
      gmRafId = null;
    }
    if (gmPointerHandler) {
      window.removeEventListener('pointermove', gmPointerHandler);
      gmPointerHandler = null;
    }
  }

  function dismissLandingSplash(onAfterEnter) {
    const splash = document.getElementById('landing-splash');
    stopLandingGridMotion();
    tryAutoStartMusic();
    document.body.classList.remove('landing-open');

    if (typeof onAfterEnter === 'function') {
      onAfterEnter();
    }

    if (!splash) return;
    splash.classList.add('is-leaving');
    setTimeout(() => {
      splash.classList.add('hidden');
      splash.classList.remove('is-leaving');
    }, 390);
  }

  function initLandingGridMotion() {
    const splash = document.getElementById('landing-splash');
    const rowsContainer = document.getElementById('gm-rows');
    const planeEl = document.getElementById('gm-plane');
    const spotlightEl = document.getElementById('gm-spotlight');
    const metaEl = document.getElementById('landing-2026-meta');
    const btn2026 = document.getElementById('btn-landing-2026');
    const btnCollections = document.getElementById('btn-landing-collections');
    const btnFull = document.getElementById('btn-landing-full');

    if (!splash || !rowsContainer) return;

    const targetYear = '2026';
    const games2026 = games.filter(g => getGameYear(g) === targetYear);
    const covers2026 = games2026.map(g => g.coverImage).filter(Boolean).map(getDisplayImageUrl);
    const fallbackCovers = games.map(g => g.coverImage).filter(Boolean).map(getDisplayImageUrl);
    const pool = covers2026.length > 0 ? covers2026 : fallbackCovers;

    if (metaEl) {
      const count = games2026.length;
      metaEl.textContent = count > 0
        ? `${count} ${count === 1 ? 'juego finalizado' : 'juegos finalizados'} en ${targetYear}`
        : `${games.length} juegos registrados`;
    }

    if (btn2026 && !btn2026.dataset.bound) {
      btn2026.dataset.bound = '1';
      btn2026.addEventListener('click', () => {
        dismissLandingSplash(() => showYearView(targetYear));
      });
    }
    if (btnCollections && !btnCollections.dataset.bound) {
      btnCollections.dataset.bound = '1';
      btnCollections.addEventListener('click', () => {
        openLandingCollectionsPreview();
      });
    }
    if (btnFull && !btnFull.dataset.bound) {
      btnFull.dataset.bound = '1';
      btnFull.addEventListener('click', () => {
        dismissLandingSplash(() => showHomeView());
      });
    }

    const landingTitleBtn = document.getElementById('landing-title-enter');
    if (landingTitleBtn && !landingTitleBtn.dataset.bound) {
      landingTitleBtn.dataset.bound = '1';
      landingTitleBtn.addEventListener('click', () => {
        dismissLandingSplash(() => showHomeView());
      });
      landingTitleBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dismissLandingSplash(() => showHomeView());
        }
      });
    }

    const btnColBack = document.getElementById('btn-landing-col-back');
    const btnEnterSite = document.getElementById('btn-landing-enter-site');
    if (btnColBack && !btnColBack.dataset.bound) {
      btnColBack.dataset.bound = '1';
      btnColBack.addEventListener('click', closeLandingCollectionsPreview);
    }
    if (btnEnterSite && !btnEnterSite.dataset.bound) {
      btnEnterSite.dataset.bound = '1';
      btnEnterSite.addEventListener('click', () => {
        dismissLandingSplash(() => showCollectionsView());
      });
    }

    document.querySelectorAll('.landing-col-tab').forEach(tab => {
      if (tab.dataset.bound) return;
      tab.dataset.bound = '1';
      tab.addEventListener('click', () => {
        const grp = tab.getAttribute('data-landing-group') || 'Favoritos de toda la vida';
        currentActiveGroup = grp;
        document.querySelectorAll('.landing-col-tab').forEach(t => {
          t.classList.toggle('active', t.getAttribute('data-landing-group') === grp);
        });
        renderLandingCollectionsBounce(grp);
      });
    });

    // Build 6 rows with duplicated tracks for seamless infinite alternate scrolling
    const ROWS = 6;
    const TILES_PER_HALF = 8;
    const SPEED = 30; // px per second
    const PARALLAX = 0.5;
    const BASE_TILT = 50;
    const BASE_ANGLE = -28;

    rowsContainer.innerHTML = '';
    const rowElements = [];

    for (let r = 0; r < ROWS; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'gm-row';

      const halfItems = [];
      for (let c = 0; c < TILES_PER_HALF; c++) {
        const idx = pool.length > 0 ? (r * 5 + c) % pool.length : -1;
        const src = idx >= 0 ? pool[idx] : FALLBACK_COVER;
        halfItems.push(src);
      }

      // Duplicate track so translateX wraps invisibly at halfWidth
      const fullItems = halfItems.concat(halfItems);
      fullItems.forEach((src) => {
        const tile = document.createElement('div');
        tile.className = 'gm-tile';
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.decoding = 'async';
        img.loading = 'eager';
        img.onerror = () => { img.src = FALLBACK_COVER; };
        tile.appendChild(img);
        rowEl.appendChild(tile);
      });

      rowsContainer.appendChild(rowEl);
      rowElements.push(rowEl);
    }

    // Respect reduced motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    // Pointer parallax & spotlight tracking
    stopLandingGridMotion();

    let targetNx = 0;
    let targetNy = 0;
    let currNx = 0;
    let currNy = 0;
    let spotX = 50;
    let spotY = 50;
    let targetSpotX = 50;
    let targetSpotY = 50;

    gmPointerHandler = (e) => {
      if (e.pointerType === 'touch') return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetNx = (e.clientX / vw - 0.5) * 2;
      targetNy = (e.clientY / vh - 0.5) * 2;
      targetSpotX = (e.clientX / vw) * 100;
      targetSpotY = (e.clientY / vh) * 100;
    };
    window.addEventListener('pointermove', gmPointerHandler, { passive: true });

    let startTime = null;

    const tick = (ts) => {
      if (!startTime) startTime = ts;
      const elapsedSec = (ts - startTime) / 1000;

      // Smooth lerp for parallax & spotlight
      currNx += (targetNx - currNx) * 0.06;
      currNy += (targetNy - currNy) * 0.06;
      spotX += (targetSpotX - spotX) * 0.1;
      spotY += (targetSpotY - spotY) * 0.1;

      if (spotlightEl) {
        spotlightEl.style.setProperty('--spot-x', `${spotX.toFixed(2)}%`);
        spotlightEl.style.setProperty('--spot-y', `${spotY.toFixed(2)}%`);
      }

      if (planeEl) {
        const tiltDeg = BASE_TILT - currNy * 5 * PARALLAX;
        const angleDeg = BASE_ANGLE + currNx * 4 * PARALLAX;
        const shiftX = -currNx * 44 * PARALLAX;
        const shiftY = -currNy * 32 * PARALLAX;
        planeEl.style.transform = `translate(calc(-50% + ${shiftX.toFixed(1)}px), calc(-50% + ${shiftY.toFixed(1)}px)) rotateX(${tiltDeg.toFixed(2)}deg) rotateZ(${angleDeg.toFixed(2)}deg)`;
      }

      // Alternate row marquee (even -> left, odd -> right)
      const gapPx = 16;
      for (let r = 0; r < rowElements.length; r++) {
        const rowEl = rowElements[r];
        const halfW = (rowEl.scrollWidth + gapPx) / 2;
        if (halfW > 0) {
          const phase = (elapsedSec * SPEED + r * 90) % halfW;
          const x = (r % 2 === 0) ? -phase : (-halfW + phase);
          rowEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
        }
      }

      gmRafId = requestAnimationFrame(tick);
    };

    gmRafId = requestAnimationFrame(tick);
  }

  function normalizeGameRecord(g) {
    return {
      id: g.id || String(Date.now() + Math.random()),
      rawgId: g.rawgId || g.rawg_id || null,
      title: g.title || 'Sin título',
      coverImage: g.coverImage || g.cover_image || null,
      platform: g.platform || 'PC',
      category: g.category || 'Terminado',
      dateCompleted: g.dateCompleted || g.date_completed || null,
      rating: clampRating(g.rating),
      recommendation: g.recommendation || 'yes',
      comment: g.comment || '',
      releaseYear: g.releaseYear || g.release_year || '',
      availablePlatforms: Array.isArray(g.availablePlatforms)
        ? g.availablePlatforms
        : (typeof g.available_platforms === 'string'
            ? JSON.parse(g.available_platforms || '[]')
            : [g.platform || 'PC']),
      genre: g.genre || '',
      isYearFavorite: Boolean(g.isYearFavorite || g.is_year_favorite),
      isDecadeFavorite: Boolean(g.isDecadeFavorite || g.is_decade_favorite),
      isDecadeOnly: Boolean(g.isDecadeOnly || g.is_decade_only),
      groups: Array.isArray(g.groups) ? g.groups.map(normalizeGroup) : []
    };
  }

  async function loadGamesData() {
    // 1. Backend SQLite API (Local editable mode)
    try {
      const response = await fetch('/api/games');
      if (response.ok) {
        const ct = response.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await response.json();
          if (Array.isArray(data)) {
            isReadOnlyMode = false;
            document.body.classList.remove('read-only-mode');
            games = data.map(normalizeGameRecord);
            saveToLocalStorage();
            return;
          }
        }
      }
    } catch {
      // Static / GitHub Pages mode below
    }

    // 2. Static JSON (GitHub Pages public read-only mode)
    try {
      const staticRes = await fetch('./data/site-data.json');
      if (staticRes.ok) {
        const staticData = await staticRes.json();
        isReadOnlyMode = true;
        document.body.classList.add('read-only-mode');
        if (staticData && Array.isArray(staticData.games)) {
          games = staticData.games.map(normalizeGameRecord);
        }
        if (staticData && Array.isArray(staticData.nowPlaying)) {
          nowPlaying = staticData.nowPlaying;
        }
        if (staticData && staticData.aboutProfile) {
          aboutProfileCache = staticData.aboutProfile;
        }
        return;
      }
    } catch {
      // Fallback below
    }

    // 3. LocalStorage fallback
    const localData = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (Array.isArray(parsed) && parsed.length > 0) {
          games = parsed.map(normalizeGameRecord);
          return;
        }
      } catch (e) {
        console.error('Error parsing localStorage games:', e);
      }
    }

    games = [];
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(games));
    } catch (e) {
      console.error('LocalStorage save error:', e);
    }
  }

  /* ==========================================================================
     UI REFRESH & RENDERING
     ========================================================================== */

  function refreshUI() {
    renderDrawerYears();
    renderDrawerDecades();
    updateQuickCounters();
    updateHeaderNavTabs();
    updateExportHandles();
    renderStickyProfileRail();

    if (currentView === 'home') {
      renderAnnualTracker();
      renderNowPlayingOrbit();
      renderHomeRecentGames();
    } else {
      stopNowPlayingOrbit();
      if (currentView === 'collections') {
        renderGroup3x3();
      } else if (currentView === 'year') {
        renderYearGames(activeYear);
      } else if (currentView === 'decade') {
        renderDecadeGames(activeDecade);
      } else if (currentView === 'stats') {
        renderStatsView();
      } else if (currentView === 'about') {
        renderAboutView();
      }
    }

    if (window.lucide) {
      lucide.createIcons();
    }
    if (window.reapplySiteLanguage) {
      window.reapplySiteLanguage();
    }
  }

  function updateQuickCounters() {
    const totalPill = document.getElementById('pill-total-games');
    const headerBadge = document.getElementById('header-total-badge');
    if (totalPill) totalPill.textContent = games.length;
    if (headerBadge) {
      headerBadge.textContent = `${games.length} ${games.length === 1 ? 'juego' : 'juegos'}`;
    }

    const latestYear = getLatestTrackingYear();
    if (navTabYearLabel) navTabYearLabel.textContent = latestYear;
  }

  function updateHeaderNavTabs() {
    if (navTabHome) navTabHome.classList.toggle('active', currentView === 'home');
    if (navTabCurrentYear) navTabCurrentYear.classList.toggle('active', currentView === 'year' || currentView === 'decade');
    if (navTabCollections) navTabCollections.classList.toggle('active', currentView === 'collections');
    if (navTabStats) navTabStats.classList.toggle('active', currentView === 'stats');
    if (navTabAbout) navTabAbout.classList.toggle('active', currentView === 'about');
  }

  /* --------------------------------------------------------------------------
     HOME: ANNUAL TRACKER SUMMARY WINDOW
     -------------------------------------------------------------------------- */

  function renderAnnualTracker() {
    const trackYear = getLatestTrackingYear();
    const yearGames = games.filter(g => getGameYear(g) === trackYear);
    const goal = getAnnualGoal(trackYear);
    const pct = goal > 0 ? Math.min(100, Math.round((yearGames.length / goal) * 100)) : 0;

    const yearEl = document.getElementById('home-tracker-year');
    const finishedEl = document.getElementById('home-year-finished');
    const goalEl = document.getElementById('home-year-goal');
    const pctEl = document.getElementById('home-goal-pct');
    const fillEl = document.getElementById('home-goal-progress-fill');
    const perfectEl = document.getElementById('home-year-perfect');
    const gotyEl = document.getElementById('home-year-goty');
    const platEl = document.getElementById('home-year-platform');
    const openBtnText = document.getElementById('btn-home-open-year-text');

    if (yearEl) yearEl.textContent = trackYear;
    if (finishedEl) finishedEl.textContent = yearGames.length;
    if (goalEl) goalEl.textContent = goal;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (openBtnText) {
      openBtnText.textContent = yearGames.length === 1 ? `Ver el de ${trackYear}` : `Ver los ${yearGames.length}`;
    }

    const perfectCount = yearGames.filter(g => clampRating(g.rating) === 10).length;
    if (perfectEl) perfectEl.textContent = perfectCount;

    const goty = yearGames.find(g => g.isYearFavorite);
    if (gotyEl) {
      gotyEl.textContent = goty ? goty.title : 'Sin elegir';
      gotyEl.title = goty ? goty.title : 'Elige un favorito en cualquier juego de este año';
    }

    if (platEl) {
      if (yearGames.length > 0) {
        const counts = {};
        yearGames.forEach(g => { counts[g.platform] = (counts[g.platform] || 0) + 1; });
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        platEl.innerHTML = top
          ? `<span class="platform-with-icon">${getPlatformIconHtml(top[0])}<span>${escapeHtml(shortenPlatform(top[0]))}</span></span>`
          : '—';
      } else {
        platEl.textContent = '—';
      }
    }
  }

  /* --------------------------------------------------------------------------
     DRAWER NAVIGATION - AÑOS & DÉCADAS
     -------------------------------------------------------------------------- */

  function renderDrawerYears() {
    if (!drawerYearsList) return;

    const yearSet = new Set();
    games.forEach(g => {
      const yr = getGameYear(g);
      if (yr) yearSet.add(yr);
    });

    const sortedYears = Array.from(yearSet).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));

    if (sortedYears.length === 0) {
      drawerYearsList.innerHTML = `<div class="text-dim" style="padding: 8px 0; font-size: 0.8rem;">No hay años registrados aún</div>`;
      return;
    }

    drawerYearsList.innerHTML = sortedYears.map(yr => {
      const count = games.filter(g => getGameYear(g) === yr).length;
      const isActive = currentView === 'year' && activeYear === yr;
      return `
        <button class="drawer-btn drawer-btn-year ${isActive ? 'active' : ''}" data-year="${yr}">
          <span>${yr}</span>
          <span class="year-count-badge">${count}</span>
        </button>
      `;
    }).join('');

    drawerYearsList.querySelectorAll('.drawer-btn-year').forEach(btn => {
      btn.addEventListener('click', () => {
        showYearView(btn.getAttribute('data-year'));
        closeDrawer();
      });
    });
  }

  function renderDrawerDecades() {
    if (!drawerDecadesList) return;

    const decadeSet = new Set();
    games.forEach(g => {
      const dec = getGameDecade(g);
      if (dec) decadeSet.add(dec);
    });

    const sortedDecades = Array.from(decadeSet).sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0));

    if (sortedDecades.length === 0) {
      drawerDecadesList.innerHTML = `<div class="text-dim" style="padding: 8px 0; font-size: 0.8rem;">No hay décadas registradas aún</div>`;
      return;
    }

    drawerDecadesList.innerHTML = sortedDecades.map(dec => {
      const count = games.filter(g => getGameDecade(g) === dec).length;
      const isActive = currentView === 'decade' && activeDecade === dec;
      return `
        <button class="drawer-btn drawer-btn-year ${isActive ? 'active' : ''}" data-decade="${dec}">
          <span>${dec}</span>
          <span class="year-count-badge">${count}</span>
        </button>
      `;
    }).join('');

    drawerDecadesList.querySelectorAll('.drawer-btn-year').forEach(btn => {
      btn.addEventListener('click', () => {
        showDecadeView(btn.getAttribute('data-decade'));
        closeDrawer();
      });
    });
  }

  /* --------------------------------------------------------------------------
     HOME: NOW PLAYING ORBIT (MAX 6 — OrbitImages)
     -------------------------------------------------------------------------- */

  let orbitRafId = null;
  let orbitAngleOffset = 0;
  let orbitTargetOffset = null;
  let orbitSelectedId = null;
  let orbitHoveredId = null;
  let orbitDragBound = false;
  let orbitIsDragging = false;
  let orbitDragStartX = 0;
  let orbitDragStartAngle = 0;
  let orbitDragMoved = false;

  async function loadNowPlayingData() {
    if (isReadOnlyMode) return;
    try {
      const res = await fetch('/api/now-playing');
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data)) {
            nowPlaying = data;
            return;
          }
        }
      }
    } catch {
      // Static mode already loaded nowPlaying from site-data.json
    }
  }

  let orbitShuffleTimer = null;
  let orbitShuffleIdx = 0;
  let orbitShuffleBound = false;
  const ORBIT_SHUFFLE_WORDS = ['JUGANDO', 'NOW PLAYING'];

  function stopNowPlayingOrbit() {
    if (orbitRafId !== null) {
      cancelAnimationFrame(orbitRafId);
      orbitRafId = null;
    }
    if (orbitShuffleTimer !== null) {
      clearInterval(orbitShuffleTimer);
      orbitShuffleTimer = null;
    }
  }

  function runShuffleSlide(el, nextText) {
    if (!el) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      el.textContent = nextText;
      el.setAttribute('aria-label', nextText);
      return;
    }

    el.setAttribute('aria-label', nextText);
    el.innerHTML = '';

    const chars = Array.from(nextText);
    const items = [];

    chars.forEach((ch, idx) => {
      const slot = document.createElement('span');
      slot.className = ch === ' ' ? 'shuffle-char-slot is-space' : 'shuffle-char-slot';
      if (ch === ' ') {
        slot.innerHTML = '&nbsp;';
        el.appendChild(slot);
        return;
      }

      const glyph = document.createElement('span');
      glyph.className = 'shuffle-char-in';
      glyph.textContent = ch;
      slot.appendChild(glyph);
      el.appendChild(slot);
      items.push({ glyph, idx });
    });

    // Force reflow before slide transition
    void el.offsetWidth;

    // animationMode="evenodd" with stagger=30ms
    const ordered = items.filter(s => s.idx % 2 === 0).concat(items.filter(s => s.idx % 2 === 1));
    ordered.forEach((item, orderIdx) => {
      item.glyph.style.transitionDelay = `${orderIdx * 30}ms`;
      item.glyph.classList.add('is-sliding');
    });
  }

  function startOrbitShuffleTitle() {
    const el = document.getElementById('orbit-shuffle-title');
    if (!el) return;

    if (!orbitShuffleBound) {
      orbitShuffleBound = true;
      el.addEventListener('pointerenter', () => {
        orbitShuffleIdx = (orbitShuffleIdx + 1) % ORBIT_SHUFFLE_WORDS.length;
        runShuffleSlide(el, ORBIT_SHUFFLE_WORDS[orbitShuffleIdx]);
      });
    }

    runShuffleSlide(el, ORBIT_SHUFFLE_WORDS[orbitShuffleIdx]);

    if (orbitShuffleTimer !== null) clearInterval(orbitShuffleTimer);
    orbitShuffleTimer = setInterval(() => {
      if (currentView !== 'home') return;
      orbitShuffleIdx = (orbitShuffleIdx + 1) % ORBIT_SHUFFLE_WORDS.length;
      runShuffleSlide(el, ORBIT_SHUFFLE_WORDS[orbitShuffleIdx]);
    }, 4500);
  }

  function updateOrbitCaption(item) {
    const bar = document.getElementById('orbit-caption-bar');
    const titleEl = document.getElementById('orbit-caption-title');
    const platEl = document.getElementById('orbit-caption-platform');

    if (!item) {
      if (bar) bar.classList.add('is-empty');
      return;
    }

    if (titleEl) titleEl.textContent = item.title;
    if (platEl) {
      platEl.innerHTML = `<span class="platform-with-icon">${getPlatformIconHtml(item.platform, 'is-sm')}<span>${escapeHtml(shortenPlatform(item.platform))}</span></span>`;
    }
    if (bar) bar.classList.remove('is-empty');
  }

  function renderNowPlayingOrbit() {
    const addBtn = document.getElementById('btn-add-now-playing');
    const stage = document.getElementById('now-playing-orbit-stage');
    const layer = document.getElementById('now-playing-orbit-items');

    if (addBtn) {
      addBtn.disabled = nowPlaying.length >= 6;
      addBtn.style.opacity = nowPlaying.length >= 6 ? '0.4' : '1';
      addBtn.textContent = nowPlaying.length >= 6 ? 'Lleno (6)' : '+ Agregar juego';
    }

    if (!stage || !layer) return;

    stopNowPlayingOrbit();
    startOrbitShuffleTitle();
    layer.innerHTML = '';

    if (nowPlaying.length === 0) {
      orbitSelectedId = null;
      updateOrbitCaption(null);
      return;
    }

    if (orbitSelectedId && !nowPlaying.some(g => String(g.id) === String(orbitSelectedId))) {
      orbitSelectedId = null;
    }
    const selectedItem = nowPlaying.find(g => String(g.id) === String(orbitSelectedId)) || null;
    updateOrbitCaption(selectedItem);

    const n = nowPlaying.length;
    const isMobile = window.innerWidth <= 720;
    const cardSpacing = isMobile ? 202 : 282;
    const stageW = stage.clientWidth || 1060;
    const minSlots = Math.max(n, Math.ceil((stageW + cardSpacing * 3) / cardSpacing));
    const repeatCount = Math.ceil(minSlots / n);
    const virtualItems = [];
    for (let r = 0; r < repeatCount; r++) {
      for (let i = 0; i < n; i++) {
        virtualItems.push(nowPlaying[i]);
      }
    }

    const totalTrackW = virtualItems.length * cardSpacing;
    const itemEls = [];
    const introStart = performance.now();

    virtualItems.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'orbit-item';
      if (String(item.id) === String(orbitSelectedId)) el.classList.add('is-selected');
      el.title = `${item.title} (${shortenPlatform(item.platform)})`;

      const frame = document.createElement('div');
      frame.className = 'orbit-item-frame';
      const img = document.createElement('img');
      img.src = getSafeImageUrl(item.coverImage);
      img.alt = item.title;
      img.onerror = () => { img.src = FALLBACK_COVER; };
      frame.appendChild(img);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'orbit-item-title';
      titleSpan.textContent = item.title;

      el.appendChild(frame);
      el.appendChild(titleSpan);

      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        orbitHoveredId = item.id;
        updateOrbitCaption(item);
      });

      el.addEventListener('pointerleave', () => {
        if (orbitHoveredId === item.id) orbitHoveredId = null;
        const sel = nowPlaying.find(g => String(g.id) === String(orbitSelectedId)) || null;
        updateOrbitCaption(sel);
      });

      el.addEventListener('click', (e) => {
        if (orbitDragMoved) return;
        e.stopPropagation();
        orbitSelectedId = item.id;
        itemEls.forEach((node, idx) => {
          node.classList.toggle('is-selected', String(virtualItems[idx].id) === String(orbitSelectedId));
        });
        updateOrbitCaption(item);
      });

      layer.appendChild(el);
      itemEls.push(el);
    });

    if (!orbitDragBound) {
      orbitDragBound = true;
      stage.addEventListener('pointerdown', (e) => {
        orbitIsDragging = true;
        orbitDragMoved = false;
        orbitDragStartX = e.clientX;
        orbitDragStartAngle = orbitAngleOffset;
        stage.classList.add('is-dragging');
      });
      window.addEventListener('pointermove', (e) => {
        if (!orbitIsDragging) return;
        const dx = e.clientX - orbitDragStartX;
        if (Math.abs(dx) > 4) orbitDragMoved = true;
        orbitAngleOffset = orbitDragStartAngle + dx;
      }, { passive: true });
      window.addEventListener('pointerup', () => {
        if (!orbitIsDragging) return;
        orbitIsDragging = false;
        stage.classList.remove('is-dragging');
        setTimeout(() => { orbitDragMoved = false; }, 40);
      });
    }

    // Concave 3D panoramic gallery: continuous right-to-left scroll, edges curve inward & closer
    const SCROLL_SPEED = isMobile ? 34 : 46; // px per second
    const HOVER_SPEED = 0.22;
    const CURVE_DEPTH = isMobile ? 115 : 175;
    const MAX_ROT_Y = isMobile ? 24 : 30;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!orbitIsDragging && !reducedMotion) {
        const speedMult = orbitHoveredId !== null ? HOVER_SPEED : 1;
        orbitAngleOffset -= SCROLL_SPEED * dt * speedMult;
      }

      const curStageW = stage.clientWidth || 1060;
      const halfSpan = Math.max(260, curStageW * 0.54);
      const halfTrack = totalTrackW / 2;
      const introElapsed = (now - introStart) / 1000;

      for (let i = 0; i < itemEls.length; i++) {
        const el = itemEls[i];
        const item = virtualItems[i];

        // Wrap x seamlessly into [-halfTrack, +halfTrack)
        let x = ((i * cardSpacing + orbitAngleOffset) % totalTrackW + totalTrackW) % totalTrackW;
        if (x > halfTrack) x -= totalTrackW;

        const u = Math.max(-1.35, Math.min(1.35, x / halfSpan));
        // Concave arc: edges (|u| -> 1) are closer (+z) and angled inward (-u * MAX_ROT_Y)
        const z = (u * u) * CURVE_DEPTH - CURVE_DEPTH * 0.55;
        const rotY = -u * MAX_ROT_Y;
        const isHovered = orbitHoveredId !== null && String(item.id) === String(orbitHoveredId);
        const scale = isHovered ? 1.04 : 1;
        const persp = isMobile ? 720 : 920;

        const introProg = Math.min(1, Math.max(0, (introElapsed - (i % n) * 0.05) / 0.35));
        const edgeFade = Math.abs(u) > 1.08 ? Math.max(0, 1 - (Math.abs(u) - 1.08) / 0.28) : 1;
        const opacity = edgeFade * introProg;

        // Edges are closer in a concave curve so they naturally layer above center
        const zIdx = Math.round(10 + Math.abs(u) * 20) + (isHovered ? 30 : 0);

        el.style.zIndex = String(zIdx);
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = opacity > 0.2 ? 'auto' : 'none';
        el.style.transform = `perspective(${persp}px) translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale})`;
      }

      orbitRafId = requestAnimationFrame(tick);
    };

    orbitRafId = requestAnimationFrame(tick);
  }

  let npRawgTimer = null;
  let npActiveMethod = 'api';
  let pendingFinishNowPlayingId = null;

  function switchNowPlayingMethod(method) {
    npActiveMethod = method === 'manual' ? 'manual' : 'api';
    const tabApi = document.getElementById('np-tab-api');
    const tabManual = document.getElementById('np-tab-manual');
    const secApi = document.getElementById('np-method-api');
    const secManual = document.getElementById('np-method-manual');
    if (tabApi) tabApi.classList.toggle('active', npActiveMethod === 'api');
    if (tabManual) tabManual.classList.toggle('active', npActiveMethod === 'manual');
    if (secApi) secApi.classList.toggle('hidden', npActiveMethod !== 'api');
    if (secManual) secManual.classList.toggle('hidden', npActiveMethod !== 'manual');
  }

  function openNowPlayingModal() {
    if (isReadOnlyMode) return;
    if (nowPlaying.length >= 6) {
      showToast('Ya tienes el máximo de 6 juegos en curso.', 'warning');
      return;
    }
    const modal = document.getElementById('modal-now-playing');
    const form = document.getElementById('now-playing-form');
    const preview = document.getElementById('np-preview-badge');
    const manualPreview = document.getElementById('np-manual-preview');
    const sugg = document.getElementById('np-rawg-suggestions');
    const coverHidden = document.getElementById('np-cover-hidden');
    const rawgIdHidden = document.getElementById('np-rawg-id-hidden');
    if (form) form.reset();
    if (coverHidden) coverHidden.value = '';
    if (rawgIdHidden) rawgIdHidden.value = '';
    if (preview) preview.classList.add('hidden');
    if (manualPreview) manualPreview.classList.add('hidden');
    if (sugg) sugg.classList.add('hidden');
    switchNowPlayingMethod('api');
    if (modal) modal.classList.remove('hidden');
    const input = document.getElementById('np-title-input');
    if (input) input.focus();
    if (window.lucide) lucide.createIcons();
  }

  function closeNowPlayingModal() {
    const modal = document.getElementById('modal-now-playing');
    if (modal) modal.classList.add('hidden');
  }

  async function removeMatchingNowPlaying(finishedGame) {
    const titleLower = String(finishedGame.title || '').trim().toLowerCase();
    const rawgIdStr = finishedGame.rawgId ? String(finishedGame.rawgId) : null;

    const toRemove = nowPlaying.filter(item => {
      if (pendingFinishNowPlayingId && String(item.id) === String(pendingFinishNowPlayingId)) return true;
      if (rawgIdStr && item.rawgId && String(item.rawgId) === rawgIdStr) return true;
      if (titleLower && String(item.title || '').trim().toLowerCase() === titleLower) return true;
      return false;
    });

    pendingFinishNowPlayingId = null;
    if (toRemove.length === 0) return;

    const removeIds = new Set(toRemove.map(x => String(x.id)));
    for (const item of toRemove) {
      try {
        await fetch(`/api/now-playing/${item.id}`, { method: 'DELETE' });
      } catch {
        // ignore offline
      }
    }

    nowPlaying = nowPlaying.filter(item => !removeIds.has(String(item.id)));
    if (orbitSelectedId && removeIds.has(String(orbitSelectedId))) {
      orbitSelectedId = null;
    }
  }

  async function searchNowPlayingRawg(query) {
    const sugg = document.getElementById('np-rawg-suggestions');
    if (!sugg || !query || query.length < 2) return;
    sugg.classList.remove('hidden');
    sugg.innerHTML = `<div class="rawg-suggestions-loading">Buscando "${escapeHtml(query)}"...</div>`;

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const results = (data && Array.isArray(data.results)) ? data.results.slice(0, 6) : [];
      if (results.length === 0) {
        sugg.innerHTML = `<div class="rawg-suggestions-loading">Sin resultados. Usa la pestaña "Agregar manual".</div>`;
        return;
      }

      sugg.innerHTML = results.map(g => {
        const img = g.background_image || FALLBACK_COVER;
        const yr = g.released ? g.released.substring(0, 4) : '';
        return `
          <div class="rawg-suggestion-item" data-rawg-id="${escapeHtml(String(g.id || ''))}" data-title="${escapeHtml(g.name)}" data-img="${escapeHtml(img)}">
            <img src="${escapeHtml(img)}" alt="" class="suggestion-thumb">
            <div class="suggestion-info">
              <span class="suggestion-title">${escapeHtml(g.name)}</span>
              <span class="suggestion-meta">${escapeHtml(yr)}</span>
            </div>
          </div>
        `;
      }).join('');

      sugg.querySelectorAll('.rawg-suggestion-item').forEach(row => {
        row.addEventListener('click', () => {
          const rawgId = row.getAttribute('data-rawg-id') || '';
          const title = row.getAttribute('data-title') || '';
          const img = row.getAttribute('data-img') || '';
          const titleInput = document.getElementById('np-title-input');
          const coverHidden = document.getElementById('np-cover-hidden');
          const rawgIdHidden = document.getElementById('np-rawg-id-hidden');
          const preview = document.getElementById('np-preview-badge');
          const previewImg = document.getElementById('np-preview-img');
          const previewTitle = document.getElementById('np-preview-title');
          if (titleInput) titleInput.value = title;
          if (coverHidden) coverHidden.value = img;
          if (rawgIdHidden) rawgIdHidden.value = rawgId;
          if (previewImg) previewImg.src = img;
          if (previewTitle) previewTitle.textContent = title;
          if (preview) preview.classList.remove('hidden');
          sugg.classList.add('hidden');
        });
      });
    } catch {
      sugg.innerHTML = `<div class="rawg-suggestions-loading">No se encontraron resultados. Usa "Agregar manual".</div>`;
    }
  }

  /* --------------------------------------------------------------------------
     HOME: RECENT GAMES (TOP 6)
     -------------------------------------------------------------------------- */

  function renderHomeRecentGames() {
    if (!recentGamesList) return;

    if (games.length === 0) {
      recentGamesList.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-title">Todavía no hay juegos</h3>
          <p class="empty-desc">Anota los que vayas terminando para llevar tu archivo por año y armar tarjetas para compartir.</p>
          <button id="btn-empty-add" class="btn btn-primary">Agregar el primero</button>
        </div>
      `;
      const emptyAdd = document.getElementById('btn-empty-add');
      if (emptyAdd) emptyAdd.addEventListener('click', () => openGameModal());
      return;
    }

    const sorted = [...games].sort((a, b) => {
      const dateA = a.dateCompleted || '1970-01-01';
      const dateB = b.dateCompleted || '1970-01-01';
      if (dateB !== dateA) return dateB.localeCompare(dateA);
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });

    const recent12 = sorted.slice(0, 12);
    recentGamesList.innerHTML = recent12.map(g => createFullArtGameCardHtml(g)).join('');
    attachCardActionListeners(recentGamesList);
  }

  /* --------------------------------------------------------------------------
     YEAR & DECADE VIEWS (WITH SEARCH, FILTER & SORT)
     -------------------------------------------------------------------------- */

  function applyFiltersAndSort(list) {
    let result = [...list];

    if (filterSearchQuery) {
      const q = filterSearchQuery.toLowerCase();
      result = result.filter(g => (g.title || '').toLowerCase().includes(q));
    }

    if (filterPlatform !== 'all') {
      result = result.filter(g => getPlatformTheme(g.platform).brand === filterPlatform);
    }

    if (filterSort === 'order-asc') {
      result.sort((a, b) => {
        const dA = a.dateCompleted || '9999-99-99';
        const dB = b.dateCompleted || '9999-99-99';
        if (dA !== dB) return dA.localeCompare(dB);
        return (Number(a.id) || 0) - (Number(b.id) || 0);
      });
    } else if (filterSort === 'order-desc') {
      result.sort((a, b) => {
        const dA = a.dateCompleted || '0000-00-00';
        const dB = b.dateCompleted || '0000-00-00';
        if (dB !== dA) return dB.localeCompare(dA);
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      });
    } else if (filterSort === 'rating-desc') {
      result.sort((a, b) => clampRating(b.rating) - clampRating(a.rating));
    } else if (filterSort === 'title-asc') {
      result.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    }

    return result;
  }

  function renderPeriodGrid(baseGames, mode, label) {
    const yearPerfectCount = document.getElementById('year-perfect-count');
    const perfectCount = baseGames.filter(g => clampRating(g.rating) === 10).length;
    if (yearPerfectCount) yearPerfectCount.textContent = perfectCount;

    if (baseGames.length === 0) {
      if (yearFilterStatus) yearFilterStatus.classList.add('hidden');
      const actionAttr = mode === 'year'
        ? `window.appOpenAddGameWithYear('${escapeHtml(label)}')`
        : `window.appOpenAddGameWithDecade('${escapeHtml(label)}')`;
      yearGamesList.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-title">Sin juegos en ${escapeHtml(label)}</h3>
          <p class="empty-desc">Todavía no registraste juegos terminados en este período.</p>
          <button class="btn btn-primary" onclick="${actionAttr}">Agregar juego en ${escapeHtml(label)}</button>
        </div>
      `;
      return;
    }

    const filtered = applyFiltersAndSort(baseGames);
    const isFiltered = Boolean(filterSearchQuery || filterPlatform !== 'all');

    if (yearFilterStatus) {
      if (isFiltered) {
        yearFilterStatus.classList.remove('hidden');
        yearFilterStatus.innerHTML = `
          <span>Mostrando <strong>${filtered.length}</strong> de ${baseGames.length} juegos</span>
          <button type="button" class="btn-inline-link" id="btn-reset-filters">Limpiar filtros</button>
        `;
        const resetBtn = document.getElementById('btn-reset-filters');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            resetYearFilters();
            refreshUI();
          });
        }
      } else {
        yearFilterStatus.classList.add('hidden');
      }
    }

    if (filtered.length === 0) {
      yearGamesList.classList.remove('view-mode-list');
      yearGamesList.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-title">Sin coincidencias</h3>
          <p class="empty-desc">Ningún juego coincide con el filtro actual.</p>
        </div>
      `;
      return;
    }

    const isList = periodViewMode === 'list';
    yearGamesList.classList.toggle('view-mode-list', isList);
    yearGamesList.innerHTML = filtered.map(g => isList ? createTextListRowHtml(g) : createFullArtGameCardHtml(g)).join('');
    attachCardActionListeners(yearGamesList);
  }

  function renderYearGames(year) {
    if (!yearGamesList) return;
    const yearViewTitle = document.getElementById('year-view-title');
    const yearViewSubtitle = document.getElementById('year-view-subtitle');
    const currentYearBreadcrumb = document.getElementById('current-year-breadcrumb');

    const baseGames = games.filter(g => getGameYear(g) === year);

    if (yearViewTitle) yearViewTitle.textContent = `Juegos de ${year}`;
    if (currentYearBreadcrumb) currentYearBreadcrumb.textContent = year;
    if (yearViewSubtitle) {
      yearViewSubtitle.textContent = `${baseGames.length} ${baseGames.length === 1 ? 'juego terminado' : 'juegos terminados'}`;
    }

    renderPeriodGrid(baseGames, 'year', year);
  }

  function renderDecadeGames(decade) {
    if (!yearGamesList) return;
    const yearViewTitle = document.getElementById('year-view-title');
    const yearViewSubtitle = document.getElementById('year-view-subtitle');
    const currentYearBreadcrumb = document.getElementById('current-year-breadcrumb');

    const baseGames = games.filter(g => getGameDecade(g) === decade);

    if (yearViewTitle) yearViewTitle.textContent = `Década ${decade}`;
    if (currentYearBreadcrumb) currentYearBreadcrumb.textContent = decade;
    if (yearViewSubtitle) {
      yearViewSubtitle.textContent = `${baseGames.length} ${baseGames.length === 1 ? 'juego terminado' : 'juegos terminados'}`;
    }

    renderPeriodGrid(baseGames, 'decade', decade);
  }

  function resetYearFilters() {
    filterSearchQuery = '';
    filterPlatform = 'all';
    if (yearSearchInput) yearSearchInput.value = '';
    if (yearPlatformFilter) yearPlatformFilter.value = 'all';
  }

  window.appOpenAddGameWithYear = function (prefilledYear) {
    openGameModal(null, prefilledYear, null);
  };

  window.appOpenAddGameWithDecade = function (prefilledDecade) {
    openGameModal(null, null, prefilledDecade);
  };

  /* --------------------------------------------------------------------------
     FULL-ART GAME CARD GENERATOR
     -------------------------------------------------------------------------- */

  function createFullArtGameCardHtml(game) {
    const theme = getPlatformTheme(game.platform);
    const rating = clampRating(game.rating);
    const coverUrl = getDisplayImageUrl(game.coverImage);
    const gameYear = getGameYear(game);
    const gameDecade = getGameDecade(game);

    const formattedDate = formatTicketDate(game.dateCompleted, gameDecade);
    const orderNum = getGameYearOrder(game);
    const orderTagText = orderNum ? `#${orderNum}` : '';

    const hasHonors = (game.isYearFavorite && gameYear) || (game.isDecadeFavorite && gameDecade);

    return `
      <article class="game-card ${theme.class}" data-id="${escapeHtml(String(game.id))}">
        <div class="card-art-viewport">
          <div class="card-fullart-bg" style="background-image: url('${escapeHtml(coverUrl)}');"></div>
          <div class="card-fullart-overlay"></div>
        </div>

        <div class="card-fullart-content">
          <div class="card-top-bar">
            <div class="card-top-left">
              ${orderTagText ? `<span class="order-chip">${orderTagText}</span>` : ''}
            </div>

            <div class="card-rating-container ${rating === 10 ? 'is-perfect' : ''}" title="Calificación: ${rating}/10">
              <span>${rating}</span><small>/10</small>
            </div>
          </div>

          <div class="card-title-box">
            ${hasHonors ? `
              <div class="card-honor-row">
                ${game.isYearFavorite && gameYear ? `
                  <span class="badge-fav-year" title="Favorito del Año ${escapeHtml(gameYear)}">★ ${escapeHtml(gameYear)}</span>
                ` : ''}
                ${game.isDecadeFavorite && gameDecade ? `
                  <span class="badge-fav-decade" title="Favorito de la Década ${escapeHtml(gameDecade)}">♛ ${escapeHtml(gameDecade)}</span>
                ` : ''}
              </div>
            ` : ''}

            <h3 class="game-title-text" title="${escapeHtml(game.title)}">${escapeHtml(game.title)}</h3>

            <div class="card-bottom-meta-row">
              <div class="game-meta-line">
                ${getPlatformIconHtml(game.platform, 'is-sm') || `<span class="platform-dot" style="background-color: ${theme.color};"></span>`}
                <span>${escapeHtml(shortenPlatform(game.platform).toUpperCase())}</span>
                <span class="meta-dot-sep">·</span>
                <span>${escapeHtml(formattedDate)}</span>
              </div>
              <div class="card-action-bar">
                ${gameYear ? `
                  <button class="card-action-btn fav-year-btn ${game.isYearFavorite ? 'active-gold' : ''}" data-id="${escapeHtml(String(game.id))}" title="${game.isYearFavorite ? 'Favorito del Año ' + gameYear + ' (Clic para quitar)' : 'Elegir como Favorito del Año ' + gameYear}">
                    <i data-lucide="trophy" style="width: 12px; height: 12px;"></i>
                  </button>
                ` : ''}
                ${gameDecade ? `
                  <button class="card-action-btn fav-decade-btn ${game.isDecadeFavorite ? 'active-purple' : ''}" data-id="${escapeHtml(String(game.id))}" title="${game.isDecadeFavorite ? 'Favorito de los ' + gameDecade + ' (Clic para quitar)' : 'Elegir como Favorito de los ' + gameDecade}">
                    <i data-lucide="crown" style="width: 12px; height: 12px;"></i>
                  </button>
                ` : ''}
                <button class="card-action-btn edit-game-btn" data-id="${escapeHtml(String(game.id))}" title="Editar videojuego">
                  <i data-lucide="pencil" style="width: 12px; height: 12px;"></i>
                </button>
                <button class="card-action-btn delete-btn delete-game-btn" data-id="${escapeHtml(String(game.id))}" title="Eliminar videojuego">
                  <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function createTextListRowHtml(game) {
    const theme = getPlatformTheme(game.platform);
    const rating = clampRating(game.rating);
    const gameYear = getGameYear(game);
    const gameDecade = getGameDecade(game);
    const formattedDate = formatTicketDate(game.dateCompleted, gameDecade);
    const orderNum = getGameYearOrder(game);
    const orderTagText = orderNum ? `#${orderNum}` : '—';

    return `
      <article class="game-list-row" data-id="${escapeHtml(String(game.id))}">
        <span class="list-col-order">${escapeHtml(orderTagText)}</span>
        <div class="list-col-title">
          <span class="list-title-text" title="${escapeHtml(game.title)}">${escapeHtml(game.title)}</span>
          ${game.isYearFavorite && gameYear ? `<span class="list-honor-tag is-year" title="Favorito ${escapeHtml(gameYear)}">★ ${escapeHtml(gameYear)}</span>` : ''}
          ${game.isDecadeFavorite && gameDecade ? `<span class="list-honor-tag is-decade" title="Favorito ${escapeHtml(gameDecade)}">♛ ${escapeHtml(gameDecade)}</span>` : ''}
        </div>
        <span class="list-col-platform">
          ${getPlatformIconHtml(game.platform, 'is-sm') || `<span class="platform-dot" style="background-color: ${theme.color};"></span>`}
          <span>${escapeHtml(shortenPlatform(game.platform))}</span>
        </span>
        <span class="list-col-date">${escapeHtml(formattedDate)}</span>
        <span class="list-col-rating ${rating === 10 ? 'is-perfect' : ''}">${rating}/10</span>
        <div class="list-col-actions">
          ${gameYear ? `
            <button class="card-action-btn fav-year-btn ${game.isYearFavorite ? 'active-gold' : ''}" data-id="${escapeHtml(String(game.id))}" title="${game.isYearFavorite ? 'Quitar favorito ' + gameYear : 'Favorito ' + gameYear}">
              <i data-lucide="trophy" style="width: 12px; height: 12px;"></i>
            </button>
          ` : ''}
          ${gameDecade ? `
            <button class="card-action-btn fav-decade-btn ${game.isDecadeFavorite ? 'active-purple' : ''}" data-id="${escapeHtml(String(game.id))}" title="${game.isDecadeFavorite ? 'Quitar favorito ' + gameDecade : 'Favorito ' + gameDecade}">
              <i data-lucide="crown" style="width: 12px; height: 12px;"></i>
            </button>
          ` : ''}
          <button class="card-action-btn edit-game-btn" data-id="${escapeHtml(String(game.id))}" title="Editar">
            <i data-lucide="pencil" style="width: 12px; height: 12px;"></i>
          </button>
          <button class="card-action-btn delete-btn delete-game-btn" data-id="${escapeHtml(String(game.id))}" title="Eliminar">
            <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i>
          </button>
        </div>
      </article>
    `;
  }

  function attachCardActionListeners(container) {
    if (!container) return;

    container.querySelectorAll('.fav-year-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleYearFavorite(btn.getAttribute('data-id'));
      });
    });

    container.querySelectorAll('.fav-decade-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDecadeFavorite(btn.getAttribute('data-id'));
      });
    });

    container.querySelectorAll('.edit-game-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const game = games.find(g => String(g.id) === String(id));
        if (game) openGameModal(game);
      });
    });

    container.querySelectorAll('.delete-game-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const game = games.find(g => String(g.id) === String(id));
        if (!game) return;
        if (confirm(`¿Seguro que deseas eliminar "${game.title}" de tu lista?`)) {
          await deleteGame(id);
        }
      });
    });

    container.querySelectorAll('.game-card, .game-list-row').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.card-action-btn')) return;
        const id = card.getAttribute('data-id');
        const game = games.find(g => String(g.id) === String(id));
        if (game) openGameDetailModal(game);
      });
    });
  }

  /* --------------------------------------------------------------------------
     VIEW 3: ESTADÍSTICAS
     -------------------------------------------------------------------------- */

  function renderStatsView() {
    const statTotal = document.getElementById('stat-total-games');
    const statAvg = document.getElementById('stat-avg-rating');
    const statYears = document.getElementById('stat-total-years');
    const statPerfect = document.getElementById('stat-perfect-scores');
    const platformBreakdown = document.getElementById('stats-platform-breakdown');
    const ratingBreakdown = document.getElementById('stats-rating-breakdown');
    const yearsBreakdown = document.getElementById('stats-years-breakdown');

    const total = games.length;
    if (statTotal) statTotal.textContent = total;

    if (total === 0) {
      if (statAvg) statAvg.textContent = '0.0';
      if (statYears) statYears.textContent = '0';
      if (statPerfect) statPerfect.textContent = '0';
      if (platformBreakdown) platformBreakdown.innerHTML = '<p class="text-muted">Sin datos.</p>';
      if (ratingBreakdown) ratingBreakdown.innerHTML = '<p class="text-muted">Sin datos.</p>';
      if (yearsBreakdown) yearsBreakdown.innerHTML = '<p class="text-muted">Sin datos.</p>';
      return;
    }

    const totalScore = games.reduce((acc, g) => acc + clampRating(g.rating), 0);
    if (statAvg) statAvg.textContent = (totalScore / total).toFixed(1);

    const perfectCount = games.filter(g => clampRating(g.rating) === 10).length;
    if (statPerfect) statPerfect.textContent = perfectCount;

    // Years count (exclude null decade-only entries from numeric years)
    const yearCounts = {};
    let decadeOnlyCount = 0;
    games.forEach(g => {
      const yr = getGameYear(g);
      if (yr) {
        yearCounts[yr] = (yearCounts[yr] || 0) + 1;
      } else {
        decadeOnlyCount++;
      }
    });

    const distinctYears = Object.keys(yearCounts);
    if (statYears) statYears.textContent = distinctYears.length;

    // Platform Breakdown
    const platformCounts = {};
    games.forEach(g => {
      const theme = getPlatformTheme(g.platform);
      const key = theme.brand;
      platformCounts[key] = platformCounts[key] || { count: 0, label: theme.label, color: theme.color };
      platformCounts[key].count += 1;
    });

    if (platformBreakdown) {
      const sortedPlatforms = Object.entries(platformCounts).sort((a, b) => b[1].count - a[1].count);
      platformBreakdown.innerHTML = sortedPlatforms.map(([key, data]) => {
        const pct = Math.round((data.count / total) * 100);
        let displayName = data.label;
        if (key === 'xbox') displayName = 'Xbox';
        else if (key === 'playstation') displayName = 'PlayStation';
        else if (key === 'nintendo') displayName = 'Nintendo';
        else if (key === 'pc') displayName = 'PC';
        else displayName = 'Otros';

        return `
          <div class="platform-bar-row">
            <div class="platform-bar-header">
              <span class="platform-with-icon" style="color: ${data.color};">${getPlatformIconHtml(key, 'is-lg')}<span>${displayName}</span></span>
              <span>${data.count} (${pct}%)</span>
            </div>
            <div class="platform-progress-bg">
              <div class="platform-progress-fill" style="width: ${pct}%; background-color: ${data.color};"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Rating Distribution Histogram (1..10)
    if (ratingBreakdown) {
      const buckets = Array(10).fill(0);
      games.forEach(g => {
        const r = clampRating(g.rating);
        buckets[r - 1] += 1;
      });
      const maxBucket = Math.max(...buckets, 1);

      ratingBreakdown.innerHTML = buckets.map((count, idx) => {
        const score = idx + 1;
        const heightPct = Math.round((count / maxBucket) * 100);
        return `
          <div class="histogram-col" title="Nota ${score}/10: ${count} ${count === 1 ? 'juego' : 'juegos'}">
            <span class="histogram-count">${count > 0 ? count : ''}</span>
            <div class="histogram-bar-wrap">
              <div class="histogram-bar ${count === 0 ? 'is-zero' : ''}" style="height: ${heightPct}%;"></div>
            </div>
            <span class="histogram-label">${score}</span>
          </div>
        `;
      }).join('');
    }

    // Years Breakdown
    if (yearsBreakdown) {
      const sortedYears = distinctYears.sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
      let html = sortedYears.map(yr => `
        <div class="year-stat-box" onclick="window.appGoToYear('${yr}')">
          <div class="year-stat-title">${yr}</div>
          <div class="year-stat-count">${yearCounts[yr]} ${yearCounts[yr] === 1 ? 'juego' : 'juegos'}</div>
        </div>
      `).join('');

      if (decadeOnlyCount > 0) {
        html += `
          <div class="year-stat-box" style="cursor: default; opacity: 0.85;">
            <div class="year-stat-title">Por década</div>
            <div class="year-stat-count">${decadeOnlyCount} ${decadeOnlyCount === 1 ? 'juego' : 'juegos'}</div>
          </div>
        `;
      }
      yearsBreakdown.innerHTML = html;
    }
  }

  window.appGoToYear = function (yr) {
    showYearView(yr);
  };

  /* ==========================================================================
     SOCIAL MEDIA SHOWCASE STUDIO ("Librería Digital")
     ========================================================================== */

  function openSocialImageGenerator(explicitPeriod = null) {
    if (!modalSocial || !socialShowcaseCard || !socialGamesGrid) return;

    if (explicitPeriod) {
      socialPeriodContext = explicitPeriod;
    } else if (currentView === 'decade' && activeDecade) {
      socialPeriodContext = { mode: 'decade', value: activeDecade };
    } else {
      socialPeriodContext = { mode: 'year', value: activeYear || getLatestTrackingYear() };
    }

    if (socialSavedInfo) socialSavedInfo.classList.add('hidden');
    if (socialHandleInput) socialHandleInput.value = getSocialHandle();

    const ok = renderSocialShowcaseCard();
    if (!ok) {
      showToast('No hay juegos para generar la imagen en esta sección.', 'info');
      return;
    }

    modalSocial.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  function renderSocialShowcaseCard() {
    if (!socialPeriodContext || !socialShowcaseCard || !socialGamesGrid) return false;

    const isDecade = socialPeriodContext.mode === 'decade';
    const periodVal = socialPeriodContext.value;
    const targetGames = games.filter(g => isDecade ? getGameDecade(g) === periodVal : getGameYear(g) === periodVal);

    if (targetGames.length === 0) return false;

    // Apply format class
    socialShowcaseCard.classList.remove('format-horizontal', 'format-feed', 'format-story');
    socialShowcaseCard.classList.add(`format-${socialFormat}`);

    // Update header & summary
    const socialSummaryYear = document.getElementById('social-summary-year');
    const socialGamesCount = document.getElementById('social-games-count');
    const socialPerfectCount = document.getElementById('social-perfect-count');
    const socialTopPlatform = document.getElementById('social-top-platform');
    const socialTimestampTag = document.getElementById('social-timestamp-tag');

    if (socialSummaryYear) socialSummaryYear.textContent = periodVal;
    if (socialGamesCount) socialGamesCount.textContent = targetGames.length;
    if (socialPerfectCount) socialPerfectCount.textContent = targetGames.filter(g => clampRating(g.rating) === 10).length;

    const platformCounts = {};
    targetGames.forEach(g => {
      platformCounts[g.platform] = (platformCounts[g.platform] || 0) + 1;
    });
    const topPlatform = Object.entries(platformCounts).sort((a, b) => b[1] - a[1])[0];
    if (socialTopPlatform) socialTopPlatform.textContent = topPlatform ? shortenPlatform(topPlatform[0]) : '—';
    if (socialTimestampTag) socialTimestampTag.textContent = new Date().getFullYear();

    updateExportHandles();

    // Sort games according to studio control
    const sorted = [...targetGames];
    if (socialSort === 'order-asc') {
      sorted.sort((a, b) => {
        const dA = a.dateCompleted || '9999-99-99';
        const dB = b.dateCompleted || '9999-99-99';
        if (dA !== dB) return dA.localeCompare(dB);
        return (Number(a.id) || 0) - (Number(b.id) || 0);
      });
    } else if (socialSort === 'order-desc') {
      sorted.sort((a, b) => {
        const dA = a.dateCompleted || '0000-00-00';
        const dB = b.dateCompleted || '0000-00-00';
        if (dB !== dA) return dB.localeCompare(dA);
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      });
    } else {
      sorted.sort((a, b) => clampRating(b.rating) - clampRating(a.rating));
    }

    socialGamesGrid.innerHTML = sorted.map(game => {
      const theme = getPlatformTheme(game.platform);
      const rating = clampRating(game.rating);
      const coverUrl = getSafeImageUrl(game.coverImage);
      const orderNum = getGameYearOrder(game);
      const isFav = isDecade ? game.isDecadeFavorite : game.isYearFavorite;

      return `
        <div class="shelf-game-card" style="border-color: ${isFav ? '#ff6a00' : '#2c2c35'};">
          <div class="shelf-artwork-box" style="background-image: url('${escapeHtml(coverUrl)}');">
            ${socialShowOrder && orderNum ? `<span class="shelf-order-tag">#${orderNum}</span>` : ''}
            ${isFav ? `<span class="shelf-fav-tag">GOTY</span>` : ''}
          </div>
          <div class="shelf-info-box">
            <div class="shelf-game-title">${escapeHtml(game.title)}</div>
            <div class="shelf-game-footer">
              <span class="shelf-platform-tag" style="color: ${theme.color};">${escapeHtml(shortenPlatform(game.platform))}</span>
              ${socialShowRatings ? `<span class="shelf-rating-stars">${rating}/10</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    return true;
  }

  async function preloadBackgroundImages(container) {
    const boxes = container.querySelectorAll('[style*="background-image"]');
    const promises = Array.from(boxes).map(box => {
      const bg = box.style.backgroundImage;
      if (!bg || bg === 'none') return Promise.resolve();
      const match = bg.match(/url\(['"]?(.*?)['"]?\)/);
      if (!match || !match[1]) return Promise.resolve();
      return new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = match[1];
      });
    });
    await Promise.all(promises);
  }

  async function captureElementToCanvas(element, bgColor = '#0b0b0e') {
    if (!element) return null;
    if (typeof html2canvas === 'undefined') {
      showToast('Error: Librería de captura html2canvas no disponible.', 'error');
      return null;
    }

    await preloadBackgroundImages(element);
    await new Promise(res => setTimeout(res, 180));

    return await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: bgColor,
      logging: false
    });
  }

  async function saveShowcaseToServer(base64Data, filename) {
    try {
      const res = await fetch('/api/save-showcase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, filename })
      });
      if (res.ok) {
        const result = await res.json();
        return result.url;
      }
    } catch (e) {
      console.warn('Could not save showcase to server:', e);
    }
    return null;
  }

  async function copyCanvasToClipboard(canvas, fallbackDownloadFn) {
    return new Promise((resolve) => {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          showToast('No se pudo generar el formato de imagen.', 'error');
          return resolve(false);
        }
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          showToast('Imagen copiada al portapapeles.', 'success');
          resolve(true);
        } catch (clipErr) {
          console.warn('Clipboard failed, falling back to download:', clipErr);
          if (fallbackDownloadFn) fallbackDownloadFn();
          resolve(false);
        }
      }, 'image/png');
    });
  }

  async function downloadSocialImage() {
    if (!socialShowcaseCard) return;
    try {
      showToast('Generando imagen en alta resolución...', 'info');
      const canvas = await captureElementToCanvas(socialShowcaseCard);
      if (!canvas) return;

      const periodSlug = (socialPeriodContext && socialPeriodContext.value) || activeYear || 'coleccion';
      const filename = `backlog-${periodSlug}-${socialFormat}.png`;
      const base64Data = canvas.toDataURL('image/png');
      const serverUrl = await saveShowcaseToServer(base64Data, filename);

      canvas.toBlob((blob) => {
        if (!blob) {
          showToast('No se pudo generar el archivo.', 'error');
          return;
        }
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = filename;
        link.href = blobUrl;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          document.body.removeChild(link);
          URL.revokeObjectURL(blobUrl);
        }, 1500);

        if (socialSavedInfo && savedServerLink) {
          savedServerLink.href = serverUrl || blobUrl;
          savedServerLink.textContent = serverUrl ? `Abrir archivo (${serverUrl})` : 'Abrir imagen';
          socialSavedInfo.classList.remove('hidden');
        }

        showImageResultModal(base64Data, filename, serverUrl, `Resumen ${periodSlug}`);
        showToast('Imagen descargada.', 'success');
      }, 'image/png');
    } catch (err) {
      console.error('Error generating showcase image:', err);
      showToast('Error al generar la imagen.', 'error');
    }
  }

  async function openSocialImageInNewTab() {
    if (!socialShowcaseCard) return;
    try {
      showToast('Preparando imagen...', 'info');
      const canvas = await captureElementToCanvas(socialShowcaseCard);
      if (!canvas) return;

      const periodSlug = (socialPeriodContext && socialPeriodContext.value) || activeYear || 'coleccion';
      const filename = `backlog-${periodSlug}-${socialFormat}.png`;
      const base64Data = canvas.toDataURL('image/png');
      const openUrl = await saveShowcaseToServer(base64Data, filename);

      if (openUrl) {
        window.open(openUrl, '_blank');
        showToast('Imagen abierta en nueva pestaña.', 'success');
      } else {
        canvas.toBlob((blob) => {
          window.open(URL.createObjectURL(blob), '_blank');
          showToast('Imagen abierta en nueva pestaña.', 'success');
        }, 'image/png');
      }
    } catch (err) {
      console.error('Error opening image:', err);
      showToast('Error al abrir la imagen.', 'error');
    }
  }

  async function copySocialImageToClipboard() {
    if (!socialShowcaseCard) return;
    try {
      showToast('Copiando al portapapeles...', 'info');
      const canvas = await captureElementToCanvas(socialShowcaseCard);
      if (!canvas) return;
      await copyCanvasToClipboard(canvas, downloadSocialImage);
    } catch (err) {
      console.error('Copy failed:', err);
      showToast('No se pudo copiar al portapapeles.', 'error');
    }
  }

  /* ==========================================================================
     CRUD OPERATIONS: SAVE & DELETE GAMES
     ========================================================================== */

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (isReadOnlyMode) return;

    const title = activeAddMethod === 'api' ? formTitleApi.value.trim() : formTitleManual.value.trim();
    if (!title) {
      showToast('Por favor, ingresa el título del videojuego.', 'error');
      (activeAddMethod === 'api' ? formTitleApi : formTitleManual).focus();
      return;
    }

    const platform = formPlatform.value;
    const coverImage = formCoverHidden.value.trim();
    const rating = clampRating(currentFormRating || document.getElementById('form-rating-value')?.value);
    const noExactDateChk = document.getElementById('form-no-exact-date');
    const isNoExactDate = Boolean(noExactDateChk && noExactDateChk.checked);
    const rawDate = isNoExactDate ? '' : formDate.value.trim();
    const selectedDecade = formDecade.value.trim();
    const comment = formComment ? formComment.value.trim() : '';

    if (!rawDate && !selectedDecade) {
      showToast('Por favor ingresa la fecha de finalización o selecciona una década.', 'error');
      formDate.focus();
      return;
    }

    const dateCompleted = isNoExactDate ? null : (rawDate || null);
    let finalDecade = selectedDecade;
    if (!finalDecade && dateCompleted) {
      const yr = parseInt(dateCompleted.substring(0, 4), 10);
      if (!isNaN(yr)) finalDecade = `${Math.floor(yr / 10) * 10}s`;
    }

    const isDecadeOnly = isNoExactDate || (!dateCompleted && Boolean(finalDecade));
    const releaseYear = finalDecade || '';
    const id = formGameId.value || String(Date.now());
    const rawgId = formRawgId.value || null;

    const selectedGroups = Array.from(document.querySelectorAll('input[name="game-group"]:checked')).map(cb => cb.value);

    for (const grp of selectedGroups) {
      const currentCount = games.filter(g => (!formGameId.value || String(g.id) !== String(formGameId.value)) && Array.isArray(g.groups) && g.groups.includes(grp)).length;
      if (currentCount >= 9) {
        showToast(`La colección "${grp}" ya tiene el límite de 9 juegos.`, 'error');
        return;
      }
    }

    const formChkYearFav = document.getElementById('form-chk-year-fav');
    const formChkDecadeFav = document.getElementById('form-chk-decade-fav');
    const isYearFav = Boolean(formChkYearFav && formChkYearFav.checked && dateCompleted);
    const isDecadeFav = Boolean(formChkDecadeFav && formChkDecadeFav.checked);

    if (isYearFav && dateCompleted) {
      const gYear = dateCompleted.substring(0, 4);
      games.forEach(g => {
        if (String(g.id) !== String(id) && getGameYear(g) === gYear) {
          g.isYearFavorite = false;
        }
      });
    }

    if (isDecadeFav) {
      const gDecade = finalDecade || (dateCompleted ? `${Math.floor(parseInt(dateCompleted.substring(0, 4), 10) / 10) * 10}s` : null);
      if (gDecade) {
        games.forEach(g => {
          if (String(g.id) !== String(id) && getGameDecade(g) === gDecade) {
            g.isDecadeFavorite = false;
          }
        });
      }
    }

    const gamePayload = {
      id,
      rawgId,
      title,
      coverImage: coverImage || null,
      platform,
      category: 'Terminado',
      dateCompleted,
      rating,
      recommendation: 'yes',
      comment,
      releaseYear,
      availablePlatforms: [platform],
      genre: '',
      isYearFavorite: isYearFav,
      isDecadeFavorite: isDecadeFav,
      isDecadeOnly,
      groups: selectedGroups
    };

    try {
      const saveRes = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gamePayload)
      });
      if (!saveRes.ok) {
        const errBody = await saveRes.json().catch(() => ({}));
        showToast(errBody.error || 'Error al guardar en el servidor.', 'error');
        return;
      }
    } catch (err) {
      console.warn('Backend not accessible, saved locally:', err);
    }

    const existingIndex = games.findIndex(g => String(g.id) === String(id));
    if (existingIndex >= 0) {
      games[existingIndex] = gamePayload;
      showToast(`"${title}" actualizado.`, 'success');
    } else {
      games.unshift(gamePayload);
      showToast(`"${title}" registrado.`, 'success');
    }

    await removeMatchingNowPlaying(gamePayload);

    saveToLocalStorage();
    closeGameModal();
    refreshUI();
  }

  async function deleteGame(id) {
    if (isReadOnlyMode) return;
    try {
      const delRes = await fetch(`/api/games/${id}`, { method: 'DELETE' });
      if (!delRes.ok) {
        const errBody = await delRes.json().catch(() => ({}));
        showToast(errBody.error || 'Error al eliminar en el servidor.', 'error');
        return;
      }
    } catch (err) {
      console.warn('Backend delete request failed:', err);
    }

    games = games.filter(g => String(g.id) !== String(id));
    saveToLocalStorage();
    showToast('Videojuego eliminado.', 'info');
    refreshUI();
  }

  async function toggleYearFavorite(gameId) {
    const targetGame = games.find(g => String(g.id) === String(gameId));
    if (!targetGame) return;

    const gameYear = getGameYear(targetGame);
    if (!gameYear) {
      showToast('Este juego necesita una fecha exacta para ser Favorito del Año.', 'warning');
      return;
    }

    const newFav = !Boolean(targetGame.isYearFavorite);
    if (newFav) {
      games.forEach(g => {
        if (getGameYear(g) === gameYear) g.isYearFavorite = false;
      });
      targetGame.isYearFavorite = true;
      showToast(`"${targetGame.title}" es tu Favorito del Año ${gameYear}.`, 'success');
    } else {
      targetGame.isYearFavorite = false;
      showToast(`"${targetGame.title}" ya no es Favorito del Año ${gameYear}.`, 'info');
    }

    saveToLocalStorage();
    refreshUI();
    if (currentDetailGame && String(currentDetailGame.id) === String(gameId)) {
      currentDetailGame.isYearFavorite = targetGame.isYearFavorite;
      updateDetailFavButtons();
      renderDetailHonorBadges();
    }

    try {
      await fetch(`/api/games/${targetGame.id}/year-favorite`, { method: 'PUT' });
    } catch {
      // Offline ok
    }
  }

  async function toggleDecadeFavorite(gameId) {
    const targetGame = games.find(g => String(g.id) === String(gameId));
    if (!targetGame) return;

    const gameDecade = getGameDecade(targetGame);
    if (!gameDecade) {
      showToast('Este juego debe pertenecer a una década válida.', 'warning');
      return;
    }

    const newFav = !Boolean(targetGame.isDecadeFavorite);
    if (newFav) {
      games.forEach(g => {
        if (getGameDecade(g) === gameDecade) g.isDecadeFavorite = false;
      });
      targetGame.isDecadeFavorite = true;
      showToast(`"${targetGame.title}" es tu Favorito de los ${gameDecade}.`, 'success');
    } else {
      targetGame.isDecadeFavorite = false;
      showToast(`"${targetGame.title}" ya no es Favorito de los ${gameDecade}.`, 'info');
    }

    saveToLocalStorage();
    refreshUI();
    if (currentDetailGame && String(currentDetailGame.id) === String(gameId)) {
      currentDetailGame.isDecadeFavorite = targetGame.isDecadeFavorite;
      updateDetailFavButtons();
      renderDetailHonorBadges();
    }

    try {
      await fetch(`/api/games/${targetGame.id}/decade-favorite`, { method: 'PUT' });
    } catch {
      // Offline ok
    }
  }

  /* ==========================================================================
     MODAL TABS, RAWG SEARCH & MANUAL UPLOAD
     ========================================================================== */

  function switchAddMethod(method) {
    activeAddMethod = method;
    const isApi = method === 'api';
    tabBtnApi.classList.toggle('active', isApi);
    tabBtnManual.classList.toggle('active', !isApi);
    methodApiSection.classList.toggle('hidden', !isApi);
    methodManualSection.classList.toggle('hidden', isApi);
  }

  function handleApiTitleInput(e) {
    const query = e.target.value.trim();
    clearTimeout(rawgDebounceTimer);
    if (query.length < 2) {
      hideRawgSuggestions();
      return;
    }
    rawgDebounceTimer = setTimeout(() => performRawgSearch(query), 350);
  }

  async function performRawgSearch(query) {
    if (!rawgSuggestions || !rawgSuggestionsList) return;

    rawgSuggestions.classList.remove('hidden');
    if (rawgSuggestionsLoading) rawgSuggestionsLoading.classList.remove('hidden');
    rawgSuggestionsList.innerHTML = '';

    let results = [];
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.results) results = data.results;
      }
    } catch {
      // ignore network error
    }

    if (rawgSuggestionsLoading) rawgSuggestionsLoading.classList.add('hidden');

    if (results.length === 0) {
      rawgSuggestionsList.innerHTML = `<div class="rawg-suggestion-item text-muted" style="cursor: default;">No se encontraron resultados</div>`;
      return;
    }

    rawgSuggestionsList.innerHTML = results.map(item => {
      const thumb = item.background_image || '';
      const year = item.released ? item.released.substring(0, 4) : 'Año desc.';
      const platformsStr = (item.platforms || []).map(p => p.platform.name).slice(0, 3).join(', ');
      return `
        <div class="rawg-suggestion-item" data-id="${item.id}" data-title="${escapeHtml(item.name)}" data-image="${escapeHtml(thumb)}" data-year="${year}">
          <img src="${thumb || FALLBACK_COVER}" class="suggestion-thumb" alt="${escapeHtml(item.name)}">
          <div class="suggestion-info">
            <span class="suggestion-title">${escapeHtml(item.name)}</span>
            <span class="suggestion-meta">${year} • ${escapeHtml(platformsStr)}</span>
          </div>
        </div>
      `;
    }).join('');

    rawgSuggestionsList.querySelectorAll('.rawg-suggestion-item').forEach(el => {
      el.addEventListener('click', () => {
        const title = el.getAttribute('data-title');
        const img = el.getAttribute('data-image');
        const rawgId = el.getAttribute('data-id');
        const year = el.getAttribute('data-year');

        formTitleApi.value = title;
        formTitleManual.value = title;
        formCoverHidden.value = img;
        formRawgId.value = rawgId;

        apiSelectedTitle.textContent = title;
        apiSelectedCoverImg.src = img || FALLBACK_COVER;
        apiSelectedBadge.classList.remove('hidden');

        if (year && !isNaN(parseInt(year, 10))) {
          const dec = `${Math.floor(parseInt(year, 10) / 10) * 10}s`;
          if (formDecade.querySelector(`option[value="${dec}"]`)) {
            formDecade.value = dec;
          }
        }
        hideRawgSuggestions();
      });
    });
  }

  function hideRawgSuggestions() {
    if (rawgSuggestions) rawgSuggestions.classList.add('hidden');
  }

  function clearApiSelection() {
    formTitleApi.value = '';
    formCoverHidden.value = '';
    formRawgId.value = '';
    apiSelectedBadge.classList.add('hidden');
  }

  function handleFileInputChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Selecciona un archivo de imagen válido.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64Data = evt.target.result;
      formCoverHidden.value = base64Data;
      formCoverUrl.value = '';
      manualPreviewImg.src = base64Data;
      manualPreviewStatus.textContent = `Archivo: ${file.name}`;
      manualPreviewContainer.classList.remove('hidden');
      showToast('Imagen cargada.', 'success');
    };
    reader.readAsDataURL(file);
  }

  function handleManualUrlInput(e) {
    const url = e.target.value.trim();
    if (url) {
      formCoverHidden.value = url;
      manualPreviewImg.src = url;
      manualPreviewStatus.textContent = 'Enlace de imagen listo';
      manualPreviewContainer.classList.remove('hidden');
    } else if (!formFileInput.files || formFileInput.files.length === 0) {
      clearManualImage();
    }
  }

  function clearManualImage() {
    formCoverHidden.value = '';
    formCoverUrl.value = '';
    formFileInput.value = '';
    manualPreviewContainer.classList.add('hidden');
  }

  /* ==========================================================================
     PEEK RATING (1-10) — lift=8, magnify=1.15, riseDuration=320, popScale=1.3
     ========================================================================== */

  const RATING_LABELS = [
    'Pésimo',
    'Muy malo',
    'Malo',
    'Flojo',
    'Regular',
    'Entretenido',
    'Bueno',
    'Muy bueno',
    'Excelente',
    'Obra maestra'
  ];

  function getRatingLabel(score) {
    const idx = clampRating(score) - 1;
    return RATING_LABELS[idx] || '';
  }

  function renderInteractiveRating(initialScore) {
    if (!ratingStarsContainer) return;
    currentFormRating = clampRating(initialScore);

    ratingStarsContainer.innerHTML = Array.from({ length: 10 }, (_, i) => {
      const score = i + 1;
      const label = RATING_LABELS[i];
      return `
        <button type="button" class="peek-star-btn ${score <= currentFormRating ? 'filled' : 'empty'}" data-score="${score}" role="radio" aria-checked="${score === currentFormRating}" aria-label="${score} de 10: ${label}">
          <span class="peek-star-tip">${label}</span>
          <span class="peek-star-icon-wrap">
            <svg viewBox="0 0 24 24" class="peek-star-svg" aria-hidden="true">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </span>
          <span class="peek-star-num">${score}</span>
        </button>
      `;
    }).join('');

    const btns = Array.from(ratingStarsContainer.querySelectorAll('.peek-star-btn'));

    btns.forEach(btn => {
      const score = parseInt(btn.getAttribute('data-score'), 10);

      btn.addEventListener('click', () => {
        setRatingValue(score);
        btn.classList.remove('is-popping');
        void btn.offsetWidth; // restart pop animation
        btn.classList.add('is-popping');
      });

      btn.addEventListener('mouseenter', () => {
        updateRatingStarsVisual(score, score);
      });

      btn.addEventListener('focus', () => {
        updateRatingStarsVisual(score, score);
      });
    });

    ratingStarsContainer.onmouseleave = () => updateRatingStarsVisual(currentFormRating, null);
    setRatingValue(currentFormRating);
  }

  function updateRatingStarsVisual(highlightScore, hoveredScore = null) {
    if (!ratingStarsContainer) return;
    const labelDisplay = document.getElementById('rating-label-display');
    if (labelDisplay) labelDisplay.textContent = getRatingLabel(highlightScore);

    ratingStarsContainer.querySelectorAll('.peek-star-btn').forEach(btn => {
      const starScore = parseInt(btn.getAttribute('data-score'), 10);
      btn.classList.toggle('filled', starScore <= highlightScore);
      btn.classList.toggle('empty', starScore > highlightScore);
      btn.classList.toggle('is-hovered', hoveredScore !== null && starScore === hoveredScore);
      btn.classList.toggle('is-neighbor', hoveredScore !== null && Math.abs(starScore - hoveredScore) === 1);
      btn.setAttribute('aria-checked', String(starScore === currentFormRating));
    });
  }

  function setRatingValue(score) {
    currentFormRating = clampRating(score);
    const hiddenRating = document.getElementById('form-rating-value');
    if (hiddenRating) hiddenRating.value = currentFormRating;
    if (ratingNumberDisplay) ratingNumberDisplay.textContent = currentFormRating;
    updateRatingStarsVisual(currentFormRating, null);
  }

  /* ==========================================================================
     OPEN / CLOSE MODALS
     ========================================================================== */

  function setFormPlatformValue(rawPlatform) {
    if (!formPlatform) return;
    let target = (rawPlatform || 'PC').trim();
    const lower = target.toLowerCase();

    // Map legacy platform spellings to current options
    if (lower === 'xbox series s/x') target = 'Xbox Series X/S';
    else if (['snes', 'nes', 'n64', 'gamecube', 'gba', 'ds', '3ds', 'wii', 'nintendo'].includes(lower)) target = 'Nintendo Retro';
    else if (['ps1', 'ps2', 'psp', 'ps vita', 'playstation'].includes(lower)) target = 'PlayStation Retro';
    else if (lower === 'xbox') target = 'Xbox Retro';
    else if (lower.startsWith('retro')) target = 'Otros';

    const hasExact = Array.from(formPlatform.options).some(opt => opt.value === target);
    if (!hasExact && target) {
      const extra = document.createElement('option');
      extra.value = target;
      extra.textContent = target;
      formPlatform.appendChild(extra);
    }
    formPlatform.value = target || 'PC';
  }

  function openGameModal(gameToEdit = null, prefilledYear = null, prefilledDecade = null, prefilledGroup = null) {
    if (isReadOnlyMode) return;
    if (!modalGame || !gameForm) return;

    gameForm.reset();
    hideRawgSuggestions();
    clearApiSelection();
    clearManualImage();

    const chkFavoritos = document.getElementById('chk-group-favoritos');
    const chkSoundtrack = document.getElementById('chk-group-soundtrack');
    const labelFavoritos = document.getElementById('label-group-favoritos');
    const labelSoundtrack = document.getElementById('label-group-soundtrack');
    const countFavEl = document.getElementById('count-group-favoritos');
    const countSndEl = document.getElementById('count-group-soundtrack');

    const currentGroups = gameToEdit && Array.isArray(gameToEdit.groups)
      ? gameToEdit.groups.map(normalizeGroup)
      : (prefilledGroup ? [normalizeGroup(prefilledGroup)] : []);

    const favTotal = games.filter(g => (!gameToEdit || String(g.id) !== String(gameToEdit.id)) && Array.isArray(g.groups) && g.groups.map(normalizeGroup).includes('Favoritos de toda la vida')).length;
    const sndTotal = games.filter(g => (!gameToEdit || String(g.id) !== String(gameToEdit.id)) && Array.isArray(g.groups) && g.groups.map(normalizeGroup).includes('Mejores soundtrack')).length;

    if (chkFavoritos) {
      const isFav = currentGroups.includes('Favoritos de toda la vida');
      chkFavoritos.checked = isFav;
      const isFull = favTotal >= 9 && !isFav;
      chkFavoritos.disabled = isFull;
      if (labelFavoritos) labelFavoritos.classList.toggle('disabled', isFull);
      if (countFavEl) countFavEl.textContent = `${favTotal + (isFav ? 1 : 0)}/9 juegos${isFull ? ' (Lleno)' : ''}`;
    }

    if (chkSoundtrack) {
      const isSnd = currentGroups.includes('Mejores soundtrack');
      chkSoundtrack.checked = isSnd;
      const isFull = sndTotal >= 9 && !isSnd;
      chkSoundtrack.disabled = isFull;
      if (labelSoundtrack) labelSoundtrack.classList.toggle('disabled', isFull);
      if (countSndEl) countSndEl.textContent = `${sndTotal + (isSnd ? 1 : 0)}/9 juegos${isFull ? ' (Lleno)' : ''}`;
    }

    const formChkYearFav = document.getElementById('form-chk-year-fav');
    const formChkDecadeFav = document.getElementById('form-chk-decade-fav');
    if (formChkYearFav) formChkYearFav.checked = Boolean(gameToEdit && gameToEdit.isYearFavorite);
    if (formChkDecadeFav) formChkDecadeFav.checked = Boolean(gameToEdit && gameToEdit.isDecadeFavorite);

    const noExactDateChk = document.getElementById('form-no-exact-date');
    const applyNoExactDateUI = (checked) => {
      if (noExactDateChk) noExactDateChk.checked = checked;
      if (formDate) {
        formDate.disabled = checked;
        if (checked) formDate.value = '';
      }
    };

    if (gameToEdit) {
      modalGameTitle.textContent = 'Editar juego';
      formGameId.value = gameToEdit.id || '';
      formRawgId.value = gameToEdit.rawgId || '';
      formCoverHidden.value = gameToEdit.coverImage || '';
      setFormPlatformValue(gameToEdit.platform || 'PC');
      const decadeOnlyEdit = Boolean(gameToEdit.isDecadeOnly || !gameToEdit.dateCompleted);
      applyNoExactDateUI(decadeOnlyEdit);
      if (!decadeOnlyEdit) formDate.value = gameToEdit.dateCompleted || '';
      formDecade.value = getGameDecade(gameToEdit) || '2020s';
      if (formComment) formComment.value = gameToEdit.comment || '';
      renderInteractiveRating(gameToEdit.rating || 8);

      if (gameToEdit.rawgId || (gameToEdit.coverImage && gameToEdit.coverImage.includes('rawg.io'))) {
        switchAddMethod('api');
        formTitleApi.value = gameToEdit.title || '';
        apiSelectedTitle.textContent = gameToEdit.title || '';
        apiSelectedCoverImg.src = gameToEdit.coverImage || FALLBACK_COVER;
        apiSelectedBadge.classList.remove('hidden');
      } else {
        switchAddMethod('manual');
        formTitleManual.value = gameToEdit.title || '';
        if (gameToEdit.coverImage) {
          manualPreviewImg.src = gameToEdit.coverImage;
          manualPreviewStatus.textContent = 'Portada guardada';
          manualPreviewContainer.classList.remove('hidden');
        }
      }
    } else {
      modalGameTitle.textContent = 'Nuevo juego';
      formGameId.value = '';
      formRawgId.value = '';
      formCoverHidden.value = '';
      if (formComment) formComment.value = '';

      if (prefilledDecade) {
        applyNoExactDateUI(true);
        formDecade.value = prefilledDecade;
      } else if (prefilledYear && !isNaN(parseInt(prefilledYear, 10))) {
        applyNoExactDateUI(false);
        formDate.value = `${prefilledYear}-01-01`;
        formDecade.value = `${Math.floor(parseInt(prefilledYear, 10) / 10) * 10}s`;
      } else {
        applyNoExactDateUI(false);
        const today = new Date().toISOString().substring(0, 10);
        formDate.value = today;
        const curYr = new Date().getFullYear();
        formDecade.value = `${Math.floor(curYr / 10) * 10}s`;
      }

      formPlatform.value = 'PC';
      renderInteractiveRating(8);
      switchAddMethod('api');
    }

    modalGame.classList.remove('hidden');
    (activeAddMethod === 'api' ? formTitleApi : formTitleManual).focus();
    if (window.lucide) lucide.createIcons();
  }

  function closeGameModal() {
    if (modalGame) modalGame.classList.add('hidden');
    pendingFinishNowPlayingId = null;
    hideRawgSuggestions();
  }

  function closeSocialModal() {
    if (modalSocial) modalSocial.classList.add('hidden');
  }

  /* --------------------------------------------------------------------------
     GAME DETAIL & EXPANDED SHARE CARD
     -------------------------------------------------------------------------- */

  function renderDetailHonorBadges() {
    const wrap = document.getElementById('detail-honor-badges');
    if (!wrap || !currentDetailGame) return;

    const yr = getGameYear(currentDetailGame);
    const dec = getGameDecade(currentDetailGame);
    let html = '';

    if (currentDetailGame.isYearFavorite && yr) {
      html += `<span class="badge-fav-year">★ FAVORITO DEL AÑO ${escapeHtml(yr)}</span>`;
    }
    if (currentDetailGame.isDecadeFavorite && dec) {
      html += `<span class="badge-fav-decade">♛ FAVORITO ${escapeHtml(dec.toUpperCase())}</span>`;
    }
    wrap.innerHTML = html;
  }

  /* --------------------------------------------------------------------------
     ADAPTIVE ACCENT EXTRACTION, TICKET BARCODE & SERIAL HELPERS
     -------------------------------------------------------------------------- */

  const CLASSIC_ORANGE_ACCENT = {
    hex: '#ff6a00',
    soft: 'rgba(255, 106, 0, 0.14)',
    border: 'rgba(255, 106, 0, 0.5)',
    ink: '#09090b'
  };

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s, l];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function extractDominantAccent(img) {
    try {
      if (!img || !img.naturalWidth || !img.naturalHeight) return CLASSIC_ORANGE_ACCENT;
      const size = 48;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      // 36 hue buckets of 10 degrees
      const buckets = Array.from({ length: 36 }, () => ({ weight: 0, hSum: 0, sSum: 0, lSum: 0, count: 0 }));

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
        // Skip near-black, near-white, and dull greys
        if (l < 0.14 || l > 0.86 || s < 0.22) continue;
        const idx = Math.floor(h / 10) % 36;
        // Weight vibrant mid-tone pixels highest
        const w = (s * s) * (1 - Math.abs(l - 0.5) * 1.1);
        buckets[idx].weight += w;
        buckets[idx].hSum += h * w;
        buckets[idx].sSum += s * w;
        buckets[idx].lSum += l * w;
        buckets[idx].count += 1;
      }

      let best = null;
      for (const b of buckets) {
        if (b.weight > 0 && (!best || b.weight > best.weight)) best = b;
      }

      if (!best || best.count < 4) return CLASSIC_ORANGE_ACCENT;

      const avgH = best.hSum / best.weight;
      const avgS = Math.min(0.84, Math.max(0.56, best.sSum / best.weight));
      // Keep lightness in a rich, high-contrast editorial sweet spot
      const avgL = Math.min(0.60, Math.max(0.48, best.lSum / best.weight));
      const [r, g, b] = hslToRgb(avgH, avgS, avgL);
      const hex = rgbToHex(r, g, b);

      // Relative luminance for crisp dark vs white text contrast on the score block
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const ink = lum > 0.48 ? '#09090b' : '#ffffff';

      return {
        hex,
        soft: `rgba(${r}, ${g}, ${b}, 0.15)`,
        border: `rgba(${r}, ${g}, ${b}, 0.52)`,
        ink
      };
    } catch {
      return CLASSIC_ORANGE_ACCENT;
    }
  }

  function getActiveDetailAccent() {
    return detailAccentMode === 'orange' ? CLASSIC_ORANGE_ACCENT : currentDetailAccent;
  }

  function applyDetailAccentToDOM() {
    const shareCard = document.getElementById('detail-share-card');
    const swatch = document.getElementById('detail-accent-swatch');
    const accent = getActiveDetailAccent();

    if (swatch) swatch.style.background = currentDetailAccent.hex;
    if (shareCard) {
      shareCard.style.setProperty('--card-accent', accent.hex);
      shareCard.style.setProperty('--card-accent-soft', accent.soft);
      shareCard.style.setProperty('--card-accent-border', accent.border);
      shareCard.style.setProperty('--card-accent-ink', accent.ink);
    }

    document.querySelectorAll('.detail-accent-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-detail-accent') === detailAccentMode);
    });
  }

  function formatTicketDate(dateStr, gameDecade) {
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${d}.${m}.${y}`;
    }
    if (dateStr) return dateStr;
    return gameDecade || 'Sin fecha';
  }

  function formatOrderTag(orderNum) {
    if (!orderNum) return '—';
    return `#${orderNum}`;
  }

  function applyDetailFormatUI() {
    const shareCard = document.getElementById('detail-share-card');
    const resBadge = document.getElementById('detail-res-badge');
    const isStory = detailExportFormat === 'story';

    if (shareCard) {
      shareCard.classList.toggle('format-story', isStory);
      shareCard.classList.toggle('format-horizontal', !isStory);
    }
    if (resBadge) {
      resBadge.textContent = isStory ? '1080 × 1920' : '1600 × 900';
    }

    document.querySelectorAll('.detail-format-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-detail-format') === detailExportFormat);
    });
  }

  function openGameDetailModal(game) {
    if (!game) return;
    currentDetailGame = game;
    if (isReadOnlyMode) {
      detailExportFormat = window.innerWidth <= 768 ? 'story' : 'horizontal';
    }

    const modalDetail = document.getElementById('modal-game-detail');
    const modalHeading = document.getElementById('detail-modal-heading');
    const detailGameTitle = document.getElementById('detail-game-title');
    const detailCoverImg = document.getElementById('detail-cover-img');
    const detailShareCard = document.getElementById('detail-share-card');
    const detailPlatformBadge = document.getElementById('detail-platform-badge');
    const detailDateValue = document.getElementById('detail-date-value');
    const detailRealDate = document.getElementById('detail-real-date');
    const detailShareBadge = document.getElementById('detail-share-badge');
    const detailRatingNum = document.getElementById('detail-rating-num');
    const detailScoreSegments = document.getElementById('detail-score-segments');
    const detailTimestampTag = document.getElementById('detail-timestamp-tag');
    const detailCommentBox = document.getElementById('detail-comment-box');
    const detailCommentText = document.getElementById('detail-comment-text');

    if (!modalDetail) return;

    const rating = clampRating(game.rating);
    const coverUrl = getSafeImageUrl(game.coverImage);
    const gameDecade = getGameDecade(game);
    const formattedDate = formatTicketDate(game.dateCompleted, gameDecade);
    const yearCompleted = game.dateCompleted ? game.dateCompleted.substring(0, 4) : (gameDecade || String(new Date().getFullYear()));
    const orderNum = getGameYearOrder(game);
    const orderTag = formatOrderTag(orderNum);
    const hasComment = Boolean(game.comment && game.comment.trim());

    currentDetailAccent = CLASSIC_ORANGE_ACCENT;

    if (modalHeading) modalHeading.textContent = game.title;
    if (detailGameTitle) detailGameTitle.textContent = game.title;
    if (detailPlatformBadge) {
      detailPlatformBadge.innerHTML = `<span class="platform-with-icon">${getPlatformIconHtml(game.platform, 'is-sm')}<span>${escapeHtml(shortenPlatform(game.platform))}</span></span>`;
    }
    if (detailRealDate) detailRealDate.textContent = formattedDate;
    if (detailDateValue) detailDateValue.textContent = orderTag;
    if (detailShareBadge) detailShareBadge.textContent = orderNum ? `Completado · ${orderTag}` : 'Completado';
    if (detailRatingNum) detailRatingNum.textContent = rating;
    if (detailTimestampTag) detailTimestampTag.textContent = yearCompleted;

    if (detailShareCard) {
      detailShareCard.classList.remove('art-portrait');
      detailShareCard.classList.toggle('no-comment', !hasComment);
    }

    if (detailCoverImg) {
      let retriedRaw = false;
      if (isReadOnlyMode) {
        detailCoverImg.removeAttribute('crossorigin');
      } else {
        detailCoverImg.crossOrigin = 'anonymous';
      }
      detailCoverImg.onload = () => {
        if (detailShareCard && detailCoverImg.naturalWidth && detailCoverImg.naturalHeight) {
          const ratio = detailCoverImg.naturalWidth / detailCoverImg.naturalHeight;
          detailShareCard.classList.toggle('art-portrait', ratio < 1.05);
        }
        currentDetailAccent = extractDominantAccent(detailCoverImg);
        applyDetailAccentToDOM();
      };
      detailCoverImg.onerror = () => {
        if (!retriedRaw) {
          retriedRaw = true;
          detailCoverImg.removeAttribute('crossorigin');
          const rawUrl = getDisplayImageUrl(game.coverImage);
          if (rawUrl && rawUrl !== detailCoverImg.src) {
            detailCoverImg.src = rawUrl;
            return;
          }
        }
        if (detailCoverImg.src !== FALLBACK_COVER) detailCoverImg.src = FALLBACK_COVER;
        currentDetailAccent = CLASSIC_ORANGE_ACCENT;
        applyDetailAccentToDOM();
      };
      detailCoverImg.src = coverUrl;
      detailCoverImg.alt = game.title;
    }

    if (detailScoreSegments) {
      detailScoreSegments.innerHTML = Array.from({ length: 10 }, (_, idx) =>
        `<span class="detail-score-seg ${idx < rating ? 'filled' : ''}"></span>`
      ).join('');
    }

    if (detailCommentBox && detailCommentText) {
      if (hasComment) {
        detailCommentText.textContent = `“${game.comment.trim()}”`;
        detailCommentBox.classList.remove('hidden');
      } else {
        detailCommentBox.classList.add('hidden');
      }
    }

    applyDetailFormatUI();
    applyDetailAccentToDOM();
    updateExportHandles();
    renderDetailHonorBadges();
    updateDetailFavButtons();

    modalDetail.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  /* --------------------------------------------------------------------------
     CANVAS 2D CARD EXPORTER (9:16 & 16:9)
     -------------------------------------------------------------------------- */

  function loadImageForCanvas(src, fallbackRawUrl = null) {
    return new Promise((resolve) => {
      if (!src || src === FALLBACK_COVER) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (fallbackRawUrl && fallbackRawUrl !== src) {
          const img2 = new Image();
          img2.crossOrigin = 'anonymous';
          img2.onload = () => resolve(img2);
          img2.onerror = () => resolve(null);
          img2.src = fallbackRawUrl;
        } else {
          resolve(null);
        }
      };
      img.src = src;
    });
  }

  function createGrainPattern(ctx) {
    const nc = document.createElement('canvas');
    nc.width = 128;
    nc.height = 128;
    const nctx = nc.getContext('2d');
    const imgData = nctx.createImageData(128, 128);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 11; // ~4.3% subtle tactile film grain
    }
    nctx.putImageData(imgData, 0, 0);
    return ctx.createPattern(nc, 'repeat');
  }

  function drawCoverImageHD(ctx, img, dx, dy, dw, dh) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();

    ctx.fillStyle = '#09090b';
    ctx.fillRect(dx, dy, dw, dh);

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = dw / dh;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;

      if (imgRatio > boxRatio) {
        sw = img.naturalHeight * boxRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxRatio;
        sy = (img.naturalHeight - sh) / 2;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSlantedSegments(ctx, x, y, totalW, segH, rating, inkColor) {
    const gap = 12;
    const skew = Math.round(segH * 0.42);
    const segW = (totalW - gap * 9 - skew) / 10;

    for (let s = 0; s < 10; s++) {
      const sx = x + s * (segW + gap);
      ctx.beginPath();
      ctx.moveTo(sx + skew, y);
      ctx.lineTo(sx + skew + segW, y);
      ctx.lineTo(sx + segW, y + segH);
      ctx.lineTo(sx, y + segH);
      ctx.closePath();

      if (s < rating) {
        ctx.fillStyle = inkColor;
        ctx.globalAlpha = 0.92;
        ctx.fill();
      } else {
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.36;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let current = '';

    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
        if (lines.length === maxLines - 1) {
          let rest = words.slice(i).join(' ');
          while (rest.length > 3 && ctx.measureText(rest + '…').width > maxWidth) {
            rest = rest.slice(0, -1);
          }
          lines.push(ctx.measureText(words.slice(i).join(' ')).width <= maxWidth ? words.slice(i).join(' ') : rest + '…');
          return lines;
        }
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  }

  async function renderDetailCardToCanvas(game, format) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const coverUrl = getSafeImageUrl(game.coverImage);
    const rawProxyFallback = game.coverImage && game.coverImage.startsWith('http')
      ? `/api/proxy-image?url=${encodeURIComponent(game.coverImage)}`
      : null;
    const img = await loadImageForCanvas(coverUrl, rawProxyFallback);

    const accent = detailAccentMode === 'orange'
      ? CLASSIC_ORANGE_ACCENT
      : (img ? extractDominantAccent(img) : currentDetailAccent);

    const rating = clampRating(game.rating);
    const orderNum = getGameYearOrder(game);
    const orderTag = formatOrderTag(orderNum);
    const gameYear = getGameYear(game);
    const gameDecade = getGameDecade(game);
    const formattedDate = formatTicketDate(game.dateCompleted, gameDecade);
    const yearCompleted = game.dateCompleted ? game.dateCompleted.substring(0, 4) : (gameDecade || String(new Date().getFullYear()));
    const handle = getSocialHandle();
    const comment = (game.comment || '').trim();
    const platShort = shortenPlatform(game.platform);

    const BG = '#0c0c0e';
    const BORDER = '#232329';

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (format === 'story') {
      // EXACT FULL HD 9:16 STORY (1080 × 1920)
      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;

      // 1. Clean solid obsidian background
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, W, H);

      // 2. Full-bleed Hero Artwork
      const natRatio = img && img.naturalHeight ? (img.naturalWidth / img.naturalHeight) : 1.77;
      let artH = comment ? 900 : 1040;
      if (natRatio < 1.05) artH = comment ? 1000 : 1120;

      drawCoverImageHD(ctx, img, 0, 0, W, artH);

      // Smooth bottom gradient fade melting art into charcoal background
      const artGrad = ctx.createLinearGradient(0, 0, 0, artH);
      artGrad.addColorStop(0, 'rgba(12, 12, 14, 0.2)');
      artGrad.addColorStop(0.24, 'rgba(12, 12, 14, 0)');
      artGrad.addColorStop(0.62, 'rgba(12, 12, 14, 0)');
      artGrad.addColorStop(0.88, 'rgba(12, 12, 14, 0.8)');
      artGrad.addColorStop(1, BG);
      ctx.fillStyle = artGrad;
      ctx.fillRect(0, 0, W, artH + 2);

      // Floating status stamp (top-right over artwork)
      const stampText = orderNum ? `Completado · ${orderTag}` : 'Completado';
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      const stampTextW = ctx.measureText(stampText).width;
      const stampW = stampTextW + 52;
      const stampH = 46;
      const stampX = W - 36 - stampW;
      const stampY = 36;
      ctx.fillStyle = 'rgba(12, 12, 14, 0.84)';
      ctx.fillRect(stampX, stampY, stampW, stampH);
      ctx.strokeStyle = accent.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(stampX, stampY, stampW, stampH);
      ctx.fillStyle = accent.hex;
      ctx.beginPath();
      ctx.arc(stampX + 20, stampY + stampH / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2f2f4';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, stampX + 36, stampY + stampH / 2 + 1);

      // 3. Content Area
      const padX = 64;
      const contentW = W - padX * 2;
      let cursorY = artH + 14;

      // Bold Condensed Game Title
      const titleLen = (game.title || '').length;
      const titleFontSize = titleLen > 34 ? 82 : titleLen > 20 ? 96 : 112;
      ctx.font = `700 ${titleFontSize}px "Barlow Condensed", sans-serif`;
      ctx.fillStyle = '#f4f4f6';
      ctx.textBaseline = 'top';
      const titleLines = wrapCanvasText(ctx, game.title, contentW, 2);
      const lineH = Math.round(titleFontSize * 0.96);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, padX, cursorY + idx * lineH);
      });
      cursorY += titleLines.length * lineH + 26;

      // Honor badges (GOTY / Decade)
      const badges = [];
      if (game.isYearFavorite && gameYear) badges.push({ text: `★ Favorito ${gameYear}`, bg: accent.soft, border: accent.hex, color: accent.hex });
      if (game.isDecadeFavorite && gameDecade) badges.push({ text: `♛ Favorito ${gameDecade}`, bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.4)', color: '#f2f2f4' });

      if (badges.length > 0) {
        let bx = padX;
        ctx.font = '600 22px "IBM Plex Mono", monospace';
        ctx.textBaseline = 'middle';
        badges.forEach(b => {
          const bw = ctx.measureText(b.text).width + 34;
          drawRoundedRectPath(ctx, bx, cursorY, bw, 44, 3);
          ctx.fillStyle = b.bg;
          ctx.fill();
          ctx.strokeStyle = b.border;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = b.color;
          ctx.fillText(b.text, bx + 17, cursorY + 23);
          bx += bw + 14;
        });
        cursorY += 70;
      }

      // Unified Hairline Metadata Strip
      const stripH = 108;
      drawRoundedRectPath(ctx, padX, cursorY, contentW, stripH, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fill();
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.stroke();

      const col1W = Math.round(contentW * 0.42);
      const col2W = Math.round(contentW * 0.36);
      const col3W = contentW - col1W - col2W;

      ctx.fillStyle = BORDER;
      ctx.fillRect(padX + col1W, cursorY + 20, 1.5, stripH - 40);
      ctx.fillRect(padX + col1W + col2W, cursorY + 20, 1.5, stripH - 40);

      const drawMetaCol = (cx, cw, label, value, color, alignRight = false) => {
        ctx.textBaseline = 'top';
        ctx.font = '400 18px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#8b8b96';
        const lblW = ctx.measureText(label).width;
        ctx.fillText(label, alignRight ? cx + cw - 28 - lblW : cx + 28, cursorY + 20);

        let vSize = 27;
        ctx.font = `600 ${vSize}px "IBM Plex Mono", monospace`;
        while (vSize > 18 && ctx.measureText(value).width > cw - 52) {
          vSize -= 2;
          ctx.font = `600 ${vSize}px "IBM Plex Mono", monospace`;
        }
        ctx.fillStyle = color;
        const valW = ctx.measureText(value).width;
        ctx.fillText(value, alignRight ? cx + cw - 28 - valW : cx + 28, cursorY + 54);
      };

      drawMetaCol(padX, col1W, 'Plataforma', platShort, '#f2f2f4', false);
      drawMetaCol(padX + col1W, col2W, 'Terminado', formattedDate, '#f2f2f4', false);
      drawMetaCol(padX + col1W + col2W, col3W, 'Orden', orderTag, accent.hex, true);

      cursorY += stripH + 28;

      // Footer & Score Block Coordinates
      const footerH = 104;
      const footerY = H - footerH;
      const scoreBoxH = 192;
      const scoreBoxY = footerY - 36 - scoreBoxH;

      // Optional Quote Box (IBM Plex Mono italic)
      if (comment && (scoreBoxY - cursorY) >= 110) {
        const availH = scoreBoxY - cursorY - 26;
        ctx.font = 'italic 400 30px "IBM Plex Mono", monospace';
        const maxQuoteLines = Math.min(3, Math.max(1, Math.floor((availH - 46) / 44)));
        const qLines = wrapCanvasText(ctx, `“${comment}”`, contentW - 68, maxQuoteLines);
        const qBoxH = qLines.length * 44 + 52;
        const qY = cursorY + Math.max(0, Math.round((availH - qBoxH) / 2));

        drawRoundedRectPath(ctx, padX, qY, contentW, qBoxH, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fill();
        ctx.strokeStyle = BORDER;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = accent.hex;
        ctx.fillRect(padX, qY, 6, qBoxH);

        ctx.textBaseline = 'top';
        ctx.font = 'italic 400 30px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#e4e4e7';
        qLines.forEach((line, idx) => {
          ctx.fillText(line, padX + 34, qY + 26 + idx * 44);
        });
      }

      // 4. Score Block + Slanted Segments
      drawRoundedRectPath(ctx, padX, scoreBoxY, contentW, scoreBoxH, 6);
      ctx.fillStyle = accent.hex;
      ctx.fill();

      ctx.fillStyle = accent.ink;
      ctx.textBaseline = 'top';
      ctx.font = '700 30px "IBM Plex Mono", monospace';
      ctx.fillText('Nota personal', padX + 36, scoreBoxY + 40);

      // Right-aligned score display
      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 36px "IBM Plex Mono", monospace';
      const maxTxt = ' / 10';
      const maxW = ctx.measureText(maxTxt).width;
      ctx.font = '800 98px "Barlow Condensed", sans-serif';
      const numTxt = String(rating);
      const numW = ctx.measureText(numTxt).width;

      ctx.fillStyle = accent.ink;
      ctx.fillText(numTxt, padX + contentW - 36 - maxW - numW, scoreBoxY + 98);
      ctx.font = '600 36px "IBM Plex Mono", monospace';
      ctx.globalAlpha = 0.72;
      ctx.fillText(maxTxt, padX + contentW - 36 - maxW, scoreBoxY + 96);
      ctx.globalAlpha = 1;

      drawSlantedSegments(ctx, padX + 36, scoreBoxY + 134, contentW - 72, 24, rating, accent.ink);

      // 5. Clean Minimal Footer
      ctx.fillStyle = BORDER;
      ctx.fillRect(padX, footerY, contentW, 1.5);

      ctx.textBaseline = 'middle';
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#8b8b96';
      ctx.fillText('No Longer In Backlog', padX, footerY + footerH / 2);

      const rightSub = handle ? `${handle} · ${yearCompleted}` : yearCompleted;
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      const subW = ctx.measureText(rightSub).width;
      ctx.fillStyle = handle ? accent.hex : '#8b8b96';
      ctx.fillText(rightSub, padX + contentW - subW, footerY + footerH / 2);

      // Subtle paper grain overlay on exported PNG only
      const grain = createGrainPattern(ctx);
      if (grain) {
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, W - 4, H - 4);
    } else {
      // EXACT FULL HD 16:9 HORIZONTAL POST (1600 × 900)
      const W = 1600;
      const H = 900;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, W, H);

      const footerH = 74;
      const bodyH = H - footerH;
      const leftW = 800;
      const rightW = W - leftW;

      // Full-bleed Right Artwork with left gradient melt into BG
      drawCoverImageHD(ctx, img, leftW, 0, rightW, bodyH);
      const artFade = ctx.createLinearGradient(leftW, 0, leftW + rightW * 0.45, 0);
      artFade.addColorStop(0, BG);
      artFade.addColorStop(0.35, 'rgba(12, 12, 14, 0.35)');
      artFade.addColorStop(1, 'rgba(12, 12, 14, 0)');
      ctx.fillStyle = artFade;
      ctx.fillRect(leftW, 0, rightW * 0.45, bodyH);

      // Floating status stamp (top-right over artwork)
      const stampText = orderNum ? `Completado · ${orderTag}` : 'Completado';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      const stampW = ctx.measureText(stampText).width + 44;
      const stampH = 38;
      const stampX = W - 28 - stampW;
      const stampY = 26;
      ctx.fillStyle = 'rgba(12, 12, 14, 0.84)';
      ctx.fillRect(stampX, stampY, stampW, stampH);
      ctx.strokeStyle = accent.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(stampX, stampY, stampW, stampH);
      ctx.fillStyle = accent.hex;
      ctx.beginPath();
      ctx.arc(stampX + 16, stampY + stampH / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2f2f4';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, stampX + 30, stampY + stampH / 2 + 1);

      // Left Content
      const padX = 56;
      const colW = leftW - padX * 2;
      let cursorY = 52;

      const titleLen = (game.title || '').length;
      const titleSize = titleLen > 32 ? 68 : 82;
      ctx.font = `700 ${titleSize}px "Barlow Condensed", sans-serif`;
      ctx.fillStyle = '#f4f4f6';
      ctx.textBaseline = 'top';
      const titleLines = wrapCanvasText(ctx, game.title, colW, 2);
      const lineH = Math.round(titleSize * 0.96);
      titleLines.forEach((line, idx) => ctx.fillText(line, padX, cursorY + idx * lineH));
      cursorY += titleLines.length * lineH + 20;

      // Honor badges
      const badges = [];
      if (game.isYearFavorite && gameYear) badges.push({ text: `★ Favorito ${gameYear}`, bg: accent.soft, border: accent.hex, color: accent.hex });
      if (game.isDecadeFavorite && gameDecade) badges.push({ text: `♛ Favorito ${gameDecade}`, bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.4)', color: '#f2f2f4' });
      if (badges.length > 0) {
        let bx = padX;
        ctx.font = '600 17px "IBM Plex Mono", monospace';
        ctx.textBaseline = 'middle';
        badges.forEach(b => {
          const bw = ctx.measureText(b.text).width + 26;
          drawRoundedRectPath(ctx, bx, cursorY, bw, 36, 3);
          ctx.fillStyle = b.bg; ctx.fill();
          ctx.strokeStyle = b.border; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = b.color;
          ctx.fillText(b.text, bx + 13, cursorY + 19);
          bx += bw + 12;
        });
        cursorY += 54;
      }

      // Unified Hairline Metadata Strip
      const stripH = 90;
      drawRoundedRectPath(ctx, padX, cursorY, colW, stripH, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fill();
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const c1 = Math.round(colW * 0.42);
      const c2 = Math.round(colW * 0.36);
      const c3 = colW - c1 - c2;
      ctx.fillStyle = BORDER;
      ctx.fillRect(padX + c1, cursorY + 18, 1.5, stripH - 36);
      ctx.fillRect(padX + c1 + c2, cursorY + 18, 1.5, stripH - 36);

      const drawMeta = (cx, cw, label, val, color, alignRight = false) => {
        ctx.textBaseline = 'top';
        ctx.font = '400 14px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#8b8b96';
        const lw = ctx.measureText(label).width;
        ctx.fillText(label, alignRight ? cx + cw - 20 - lw : cx + 20, cursorY + 18);

        let vs = 22;
        ctx.font = `600 ${vs}px "IBM Plex Mono", monospace`;
        while (vs > 15 && ctx.measureText(val).width > cw - 38) {
          vs -= 1;
          ctx.font = `600 ${vs}px "IBM Plex Mono", monospace`;
        }
        ctx.fillStyle = color;
        const vw = ctx.measureText(val).width;
        ctx.fillText(val, alignRight ? cx + cw - 20 - vw : cx + 20, cursorY + 46);
      };

      drawMeta(padX, c1, 'Plataforma', platShort, '#f2f2f4', false);
      drawMeta(padX + c1, c2, 'Terminado', formattedDate, '#f2f2f4', false);
      drawMeta(padX + c1 + c2, c3, 'Orden', orderTag, accent.hex, true);
      cursorY += stripH + 22;

      // Score Card anchored cleanly at bottom of left column
      const scoreBoxH = 148;
      const scoreBoxY = bodyH - 34 - scoreBoxH;

      // Optional Quote Box (IBM Plex Mono italic)
      if (comment && (scoreBoxY - cursorY) >= 84) {
        const availH = scoreBoxY - cursorY - 20;
        ctx.font = 'italic 400 22px "IBM Plex Mono", monospace';
        const maxQL = Math.min(3, Math.max(1, Math.floor((availH - 36) / 32)));
        const qLines = wrapCanvasText(ctx, `“${comment}”`, colW - 52, maxQL);
        const qH = qLines.length * 32 + 38;
        const qY = cursorY + Math.max(0, Math.round((availH - qH) / 2));

        drawRoundedRectPath(ctx, padX, qY, colW, qH, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fill();
        ctx.strokeStyle = BORDER;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = accent.hex;
        ctx.fillRect(padX, qY, 5, qH);

        ctx.textBaseline = 'top';
        ctx.font = 'italic 400 22px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#e4e4e7';
        qLines.forEach((line, idx) => ctx.fillText(line, padX + 24, qY + 18 + idx * 32));
      }

      // Score Block
      drawRoundedRectPath(ctx, padX, scoreBoxY, colW, scoreBoxH, 5);
      ctx.fillStyle = accent.hex;
      ctx.fill();

      ctx.fillStyle = accent.ink;
      ctx.textBaseline = 'top';
      ctx.font = '700 24px "IBM Plex Mono", monospace';
      ctx.fillText('Nota personal', padX + 28, scoreBoxY + 30);

      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 28px "IBM Plex Mono", monospace';
      const maxTxt = ' / 10';
      const maxW = ctx.measureText(maxTxt).width;
      ctx.font = '800 76px "Barlow Condensed", sans-serif';
      const numTxt = String(rating);
      const numW = ctx.measureText(numTxt).width;
      ctx.fillStyle = accent.ink;
      ctx.fillText(numTxt, padX + colW - 28 - maxW - numW, scoreBoxY + 76);
      ctx.font = '600 28px "IBM Plex Mono", monospace';
      ctx.globalAlpha = 0.72;
      ctx.fillText(maxTxt, padX + colW - 28 - maxW, scoreBoxY + 74);
      ctx.globalAlpha = 1;

      drawSlantedSegments(ctx, padX + 28, scoreBoxY + 104, colW - 56, 18, rating, accent.ink);

      // Clean Minimal Footer
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, bodyH, W, footerH);
      ctx.fillStyle = BORDER;
      ctx.fillRect(0, bodyH, W, 1.5);

      ctx.textBaseline = 'middle';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#8b8b96';
      ctx.fillText('No Longer In Backlog', padX, bodyH + footerH / 2);

      const rightSub = handle ? `${handle} · ${yearCompleted}` : yearCompleted;
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      const subW = ctx.measureText(rightSub).width;
      ctx.fillStyle = handle ? accent.hex : '#8b8b96';
      ctx.fillText(rightSub, W - padX - subW, bodyH + footerH / 2);

      const grain = createGrainPattern(ctx);
      if (grain) {
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, W - 4, H - 4);
    }

    return canvas;
  }

  function updateDetailFavButtons() {
    if (!currentDetailGame) return;
    const btnFavYear = document.getElementById('btn-detail-fav-year');
    const textFavYear = document.getElementById('detail-fav-year-text');
    const btnFavDecade = document.getElementById('btn-detail-fav-decade');
    const textFavDecade = document.getElementById('detail-fav-decade-text');

    const yr = getGameYear(currentDetailGame);
    const dec = getGameDecade(currentDetailGame);

    if (btnFavYear) {
      if (yr) {
        btnFavYear.style.display = 'inline-flex';
        btnFavYear.classList.toggle('active-gold', Boolean(currentDetailGame.isYearFavorite));
        if (textFavYear) {
          textFavYear.textContent = currentDetailGame.isYearFavorite ? `Favorito ${yr} (Activo)` : `Elegir Favorito ${yr}`;
        }
      } else {
        btnFavYear.style.display = 'none';
      }
    }

    if (btnFavDecade) {
      if (dec) {
        btnFavDecade.style.display = 'inline-flex';
        btnFavDecade.classList.toggle('active-purple', Boolean(currentDetailGame.isDecadeFavorite));
        if (textFavDecade) {
          textFavDecade.textContent = currentDetailGame.isDecadeFavorite ? `Favorito ${dec} (Activo)` : `Elegir Favorito ${dec}`;
        }
      } else {
        btnFavDecade.style.display = 'none';
      }
    }
  }

  function closeGameDetailModal() {
    const modalDetail = document.getElementById('modal-game-detail');
    if (modalDetail) modalDetail.classList.add('hidden');
    currentDetailGame = null;
  }

  async function downloadGameDetailImage() {
    if (!currentDetailGame) return;

    try {
      const labelFmt = detailExportFormat === 'story' ? '9:16 Full HD (1080×1920)' : '16:9 HD (1600×900)';
      showToast(`Generando tarjeta ${labelFmt}...`, 'info');
      const canvas = await renderDetailCardToCanvas(currentDetailGame, detailExportFormat);
      if (!canvas) return;

      const safeTitle = (currentDetailGame.title || 'juego').toLowerCase().replace(/[^a-z0-9]/gi, '-');
      const suffix = detailExportFormat === 'story' ? '9x16' : '16x9';
      const filename = `ficha-${safeTitle}-${suffix}.png`;
      const base64Data = canvas.toDataURL('image/png');
      const serverUrl = await saveShowcaseToServer(base64Data, filename);

      const link = document.createElement('a');
      link.download = filename;
      link.href = serverUrl || base64Data;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => document.body.removeChild(link), 1200);

      showImageResultModal(base64Data, filename, serverUrl, `Tarjeta ${labelFmt} · ${currentDetailGame.title}`);
      showToast('Imagen generada.', 'success');
    } catch (err) {
      console.error('Error exporting game card image:', err);
      showToast('Error al generar la imagen de la ficha.', 'error');
    }
  }

  async function copyGameDetailImage() {
    if (!currentDetailGame) return;
    try {
      showToast('Generando y copiando imagen HD...', 'info');
      const canvas = await renderDetailCardToCanvas(currentDetailGame, detailExportFormat);
      if (!canvas) return;
      await copyCanvasToClipboard(canvas, downloadGameDetailImage);
    } catch (err) {
      console.error('Error copying game card:', err);
      showToast('No se pudo copiar la tarjeta.', 'error');
    }
  }

  function showImageResultModal(imgDataUrl, filename, serverUrl, titleText = 'IMAGEN GENERADA') {
    const modal = document.getElementById('modal-image-result');
    const previewImg = document.getElementById('result-preview-image');
    const openTabBtn = document.getElementById('btn-result-open-tab');
    const downloadDirectBtn = document.getElementById('btn-result-download-direct');
    const titleEl = document.getElementById('result-modal-title');

    if (!modal) return;
    if (titleEl) titleEl.textContent = titleText;
    if (previewImg) previewImg.src = imgDataUrl;

    const directLink = serverUrl || imgDataUrl;
    if (openTabBtn) openTabBtn.href = directLink;
    if (downloadDirectBtn) {
      downloadDirectBtn.href = directLink;
      downloadDirectBtn.download = filename;
    }

    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  function closeImageResultModal() {
    const modal = document.getElementById('modal-image-result');
    if (modal) modal.classList.add('hidden');
  }

  /* ==========================================================================
     FAVORITE PICKER MODAL
     ========================================================================== */

  function openFavPickerModal(type) {
    const modal = document.getElementById('modal-picker-fav');
    const title = document.getElementById('picker-fav-title');
    const badge = document.getElementById('picker-fav-badge');
    const desc = document.getElementById('picker-fav-desc');
    const list = document.getElementById('picker-fav-list');

    if (!modal || !list) return;

    const isYear = type === 'year';
    if (title) title.textContent = isYear ? 'Favorito del año' : 'Favorito de la década';
    if (badge) badge.textContent = isYear ? 'Por año' : 'Por década';
    if (desc) {
      desc.textContent = isYear
        ? 'Selecciona un videojuego para representarlo como favorito de su año:'
        : 'Selecciona un videojuego para representarlo como favorito de su década:';
    }

    const eligibleGames = games.filter(g => isYear ? Boolean(getGameYear(g)) : Boolean(getGameDecade(g)));

    if (eligibleGames.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding: 20px;"><p class="text-dim">No tienes juegos elegibles aún.</p></div>`;
      modal.classList.remove('hidden');
      return;
    }

    eligibleGames.sort((a, b) => {
      const valA = isYear ? parseInt(getGameYear(a), 10) : parseInt(getGameDecade(a), 10);
      const valB = isYear ? parseInt(getGameYear(b), 10) : parseInt(getGameDecade(b), 10);
      if (valB !== valA) return valB - valA;
      return clampRating(b.rating) - clampRating(a.rating);
    });

    list.innerHTML = eligibleGames.map(g => {
      const tag = isYear ? getGameYear(g) : getGameDecade(g);
      const isCurrent = isYear ? Boolean(g.isYearFavorite) : Boolean(g.isDecadeFavorite);
      const coverUrl = getSafeImageUrl(g.coverImage);

      return `
        <div class="picker-fav-card ${isCurrent ? 'selected-fav' : ''}" data-game-id="${escapeHtml(String(g.id))}">
          <img src="${coverUrl}" alt="${escapeHtml(g.title)}" class="picker-fav-thumb" crossorigin="anonymous">
          <div class="picker-fav-info">
            <div class="picker-fav-top">
              <span class="picker-fav-tag">${escapeHtml(tag)}</span>
              <span class="badge">${escapeHtml(shortenPlatform(g.platform))}</span>
            </div>
            <h4 class="picker-fav-title">${escapeHtml(g.title)}</h4>
            <span class="picker-fav-rating">${clampRating(g.rating)}/10</span>
          </div>
          <div>
            <span class="btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}">
              ${isCurrent ? 'Activo' : 'Elegir'}
            </span>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.picker-fav-card').forEach(card => {
      card.addEventListener('click', async () => {
        const gId = card.getAttribute('data-game-id');
        if (isYear) await toggleYearFavorite(gId);
        else await toggleDecadeFavorite(gId);
        closeFavPickerModal();
        renderGroup3x3();
      });
    });

    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  function closeFavPickerModal() {
    const modal = document.getElementById('modal-picker-fav');
    if (modal) modal.classList.add('hidden');
  }

  /* ==========================================================================
     COLECCIONES 3x3
     ========================================================================== */

  function initGroupCollections() {
    const tabs = [
      { el: document.getElementById('tab-group-favoritos'), name: 'Favoritos de toda la vida' },
      { el: document.getElementById('tab-group-soundtrack'), name: 'Mejores soundtrack' },
      { el: document.getElementById('tab-group-year-favs'), name: 'Favoritos por Año' },
      { el: document.getElementById('tab-group-decade-favs'), name: 'Favoritos por Década' }
    ];

    tabs.forEach(t => {
      if (t.el) {
        t.el.addEventListener('click', () => {
          currentActiveGroup = t.name;
          tabs.forEach(item => {
            if (item.el) item.el.classList.toggle('active', item.name === t.name);
          });
          renderGroup3x3();
        });
      }
    });

    const btnDownloadGroup = document.getElementById('btn-download-group-3x3');
    const btnCopyGroup = document.getElementById('btn-copy-group-3x3');
    if (btnDownloadGroup) btnDownloadGroup.addEventListener('click', downloadGroup3x3Image);
    if (btnCopyGroup) btnCopyGroup.addEventListener('click', copyGroup3x3Image);

    document.querySelectorAll('.group-view-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-group-view') === groupViewMode);
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-group-view');
        groupViewMode = (mode === 'grid' || mode === 'list' || mode === 'bounce') ? mode : 'bounce';
        localStorage.setItem(GROUP_VIEW_STORAGE_KEY, groupViewMode);
        document.querySelectorAll('.group-view-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-group-view') === groupViewMode);
        });
        renderGroup3x3();
      });
    });

    const btnBounceAdd = document.getElementById('btn-bounce-add');
    if (btnBounceAdd) {
      btnBounceAdd.addEventListener('click', () => {
        if (currentActiveGroup === 'Favoritos por Año') openFavPickerModal('year');
        else if (currentActiveGroup === 'Favoritos por Década') openFavPickerModal('decade');
        else openGameModal(null, null, null, currentActiveGroup);
      });
    }
  }

  function getCollectionDisplayName(groupName) {
    if (groupName === 'Favoritos de toda la vida') return 'De toda la vida';
    if (groupName === 'Mejores soundtrack') return 'Soundtracks';
    if (groupName === 'Favoritos por Año') return 'Por año';
    if (groupName === 'Favoritos por Década') return 'Década';
    return groupName;
  }

  function getCollectionGames(groupName) {
    if (groupName === 'Mejores soundtrack') {
      return games.filter(g => Array.isArray(g.groups) && g.groups.map(normalizeGroup).includes('Mejores soundtrack'));
    }
    if (groupName === 'Favoritos por Año') {
      // 1 juego por año desde los 90s en adelante (sin límite de 9)
      return games
        .filter(g => {
          if (!g.isYearFavorite) return false;
          const yr = parseInt(getGameYear(g), 10);
          return !isNaN(yr) && yr >= 1990;
        })
        .sort((a, b) => parseInt(getGameYear(b), 10) - parseInt(getGameYear(a), 10));
    }
    if (groupName === 'Favoritos por Década') {
      return games
        .filter(g => Boolean(g.isDecadeFavorite) && getGameDecade(g))
        .sort((a, b) => (parseInt(getGameDecade(b), 10) || 0) - (parseInt(getGameDecade(a), 10) || 0));
    }
    return games.filter(g => Array.isArray(g.groups) && g.groups.map(normalizeGroup).includes('Favoritos de toda la vida'));
  }

  function openLandingCollectionsPreview() {
    const mainPanel = document.getElementById('landing-main-panel');
    const colPanel = document.getElementById('landing-collections-panel');
    if (mainPanel) mainPanel.classList.add('hidden');
    if (colPanel) colPanel.classList.remove('hidden');

    document.querySelectorAll('.landing-col-tab').forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-landing-group') === currentActiveGroup);
    });
    renderLandingCollectionsBounce(currentActiveGroup);
  }

  function closeLandingCollectionsPreview() {
    const mainPanel = document.getElementById('landing-main-panel');
    const colPanel = document.getElementById('landing-collections-panel');
    if (colPanel) colPanel.classList.add('hidden');
    if (mainPanel) mainPanel.classList.remove('hidden');
  }

  function renderLandingCollectionsBounce(groupName) {
    const stage = document.getElementById('landing-bounce-stage');
    const capTitle = document.getElementById('landing-bounce-title');
    const capMeta = document.getElementById('landing-bounce-meta');
    const fullList = getCollectionGames(groupName);
    const list = (groupName === 'Favoritos por Año' || groupName === 'Favoritos por Década')
      ? fullList
      : fullList.slice(0, 9);
    mountBounceCards(stage, list, { capTitleEl: capTitle, capMetaEl: capMeta, groupName });
  }

  function mountBounceCards(stage, activeGames, { capTitleEl, capMetaEl, groupName }) {
    if (!stage) return;

    if (activeGames.length === 0) {
      const emptyDescHtml = isReadOnlyMode ? '' : '<p class="empty-desc">Añade juegos para verlos en abanico.</p>';
      stage.innerHTML = `<div class="empty-state" style="width: 100%; border: none;"><h3 class="empty-title">Esta colección está vacía</h3>${emptyDescHtml}</div>`;
      if (capTitleEl) capTitleEl.textContent = '';
      if (capMetaEl) capMetaEl.textContent = '';
      return;
    }

    const getDefaultCaption = () => (
      window.getSiteLanguage && window.getSiteLanguage() === 'en'
        ? 'Hover a cover or click to view details'
        : 'Pasa el cursor sobre una portada o haz clic para ver la ficha'
    );
    if (capTitleEl) capTitleEl.textContent = getDefaultCaption();
    if (capMetaEl) capMetaEl.textContent = '';

    const n = activeGames.length;
    const isMobile = window.innerWidth <= 720;
    const baseSpread = isMobile
      ? Math.min(54, Math.floor(260 / Math.max(1, n - 1)))
      : Math.min(85, Math.floor(680 / Math.max(1, n - 1)));
    const pushDistance = isMobile ? 88 : 160;
    const maxRot = 10;
    const hoverScale = 1.06;

    const centerIdx = (n - 1) / 2;
    const baseStates = activeGames.map((_, i) => {
      const offset = i - centerIdx;
      const x = offset * baseSpread;
      const rot = n === 1 ? 0 : (offset / Math.max(1, centerIdx)) * maxRot;
      return { x, y: 0, rot, z: i + 1 };
    });

    stage.innerHTML = '';
    const cardEls = [];

    activeGames.forEach((game, idx) => {
      const card = document.createElement('div');
      card.className = 'bounce-card';
      card.setAttribute('data-idx', String(idx));
      card.style.zIndex = String(baseStates[idx].z);
      card.style.setProperty('--bc-x', `${baseStates[idx].x.toFixed(1)}px`);
      card.style.setProperty('--bc-y', '0px');
      card.style.setProperty('--bc-rot', `${baseStates[idx].rot.toFixed(2)}deg`);
      card.style.setProperty('--bc-scale', '1');

      const img = document.createElement('img');
      img.src = getSafeImageUrl(game.coverImage);
      img.alt = game.title;
      img.onerror = () => { img.src = FALLBACK_COVER; };
      card.appendChild(img);

      if (groupName === 'Favoritos por Año' || groupName === 'Favoritos por Década') {
        const era = groupName === 'Favoritos por Año' ? getGameYear(game) : getGameDecade(game);
        if (era) {
          const badge = document.createElement('span');
          badge.className = 'bounce-card-era';
          badge.textContent = era;
          card.appendChild(badge);
        }
      }

      stage.appendChild(card);
      cardEls.push(card);

      const delayMs = 120 + idx * 60;
      setTimeout(() => {
        card.classList.add('is-entered');
      }, delayMs);

      card.addEventListener('click', () => openGameDetailModal(game));
    });

    const applyHover = (hoveredIdx) => {
      cardEls.forEach((card, i) => {
        const base = baseStates[i];
        if (hoveredIdx === null) {
          card.classList.remove('is-hovered');
          card.style.zIndex = String(base.z);
          card.style.setProperty('--bc-x', `${base.x.toFixed(1)}px`);
          card.style.setProperty('--bc-rot', `${base.rot.toFixed(2)}deg`);
          card.style.setProperty('--bc-scale', '1');
        } else if (i === hoveredIdx) {
          card.classList.add('is-hovered');
          card.style.zIndex = String(n + 20);
          card.style.setProperty('--bc-x', `${base.x.toFixed(1)}px`);
          card.style.setProperty('--bc-rot', '0deg');
          card.style.setProperty('--bc-scale', String(hoverScale));
        } else {
          card.classList.remove('is-hovered');
          const dist = i - hoveredIdx;
          const dir = dist < 0 ? -1 : 1;
          const push = dir * (pushDistance / Math.max(1, Math.abs(dist) * 0.72));
          card.style.zIndex = String(base.z);
          card.style.setProperty('--bc-x', `${(base.x + push).toFixed(1)}px`);
          card.style.setProperty('--bc-rot', `${base.rot.toFixed(2)}deg`);
          card.style.setProperty('--bc-scale', '0.98');
        }
      });

      if (hoveredIdx !== null && activeGames[hoveredIdx]) {
        const g = activeGames[hoveredIdx];
        const era = groupName === 'Favoritos por Año'
          ? getGameYear(g)
          : groupName === 'Favoritos por Década'
            ? getGameDecade(g)
            : '';
        if (capTitleEl) capTitleEl.textContent = g.title;
        if (capMetaEl) {
          const parts = [shortenPlatform(g.platform), `${clampRating(g.rating)}/10`];
          if (era) parts.unshift(era);
          capMetaEl.textContent = parts.join(' · ');
        }
      } else {
        if (capTitleEl) capTitleEl.textContent = getDefaultCaption();
        if (capMetaEl) capMetaEl.textContent = '';
      }
    };

    cardEls.forEach((card, idx) => {
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        applyHover(idx);
      });
    });

    stage.onpointerleave = () => applyHover(null);
  }

  function renderBounceCards(activeGames) {
    const stage = document.getElementById('bounce-cards-stage');
    const titleEl = document.getElementById('bounce-collection-title');
    const countEl = document.getElementById('bounce-collection-count');
    const capTitle = document.getElementById('bounce-caption-title');
    const capMeta = document.getElementById('bounce-caption-meta');

    if (titleEl) titleEl.textContent = getCollectionDisplayName(currentActiveGroup);
    if (countEl) countEl.textContent = `${activeGames.length} ${activeGames.length === 1 ? 'juego' : 'juegos'}`;

    mountBounceCards(stage, activeGames, {
      capTitleEl: capTitle,
      capMetaEl: capMeta,
      groupName: currentActiveGroup
    });
  }

  function renderGroup3x3() {
    const favGames = getCollectionGames('Favoritos de toda la vida');
    const sndGames = getCollectionGames('Mejores soundtrack');
    const yearFavGames = getCollectionGames('Favoritos por Año');
    const decadeFavGames = getCollectionGames('Favoritos por Década');

    const badgeCountFav = document.getElementById('badge-count-favoritos');
    const badgeCountSnd = document.getElementById('badge-count-soundtrack');
    const badgeCountYear = document.getElementById('badge-count-year-favs');
    const badgeCountDecade = document.getElementById('badge-count-decade-favs');

    if (badgeCountFav) badgeCountFav.textContent = String(favGames.length);
    if (badgeCountSnd) badgeCountSnd.textContent = String(sndGames.length);
    if (badgeCountYear) badgeCountYear.textContent = String(yearFavGames.length);
    if (badgeCountDecade) badgeCountDecade.textContent = String(decadeFavGames.length);

    const fullGroupGames = getCollectionGames(currentActiveGroup);
    const addBtn = document.getElementById('btn-bounce-add');
    if (addBtn) {
      let label = '+ Añadir juego';
      if (currentActiveGroup === 'Favoritos por Año') label = '+ Elegir favorito de año';
      else if (currentActiveGroup === 'Favoritos por Década') label = '+ Elegir favorito de década';
      addBtn.textContent = label;
      const canAdd = (currentActiveGroup === 'Favoritos por Año' || currentActiveGroup === 'Favoritos por Década') || fullGroupGames.length < 9;
      addBtn.classList.toggle('hidden', !canAdd);
    }

    const isBounce = groupViewMode === 'bounce';
    const isList = groupViewMode === 'list';

    const bounceWrap = document.getElementById('group-bounce-wrap');
    const gamesListEl = document.getElementById('collections-games-list');

    if (bounceWrap) bounceWrap.classList.toggle('hidden', !isBounce);
    if (gamesListEl) gamesListEl.classList.toggle('hidden', isBounce);

    if (isBounce) {
      const bounceGames = (currentActiveGroup === 'Favoritos por Año' || currentActiveGroup === 'Favoritos por Década')
        ? fullGroupGames
        : fullGroupGames.slice(0, 9);
      renderBounceCards(bounceGames);
      return;
    }

    if (!gamesListEl) return;

    if (fullGroupGames.length === 0) {
      gamesListEl.classList.remove('view-mode-list');
      gamesListEl.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-title">Esta colección está vacía</h3>
          <p class="empty-desc">Agrega juegos a "${escapeHtml(getCollectionDisplayName(currentActiveGroup))}" para verlos aquí.</p>
        </div>
      `;
      return;
    }

    gamesListEl.classList.toggle('view-mode-list', isList);
    gamesListEl.innerHTML = fullGroupGames.map(g => isList ? createTextListRowHtml(g) : createFullArtGameCardHtml(g)).join('');
    attachCardActionListeners(gamesListEl);
    if (window.lucide) lucide.createIcons();
  }

  async function downloadGroup3x3Image() {
    const card = document.getElementById('group-3x3-card');
    if (!card) return;
    try {
      showToast('Generando cuadrícula 3×3...', 'info');
      const canvas = await captureElementToCanvas(card);
      if (!canvas) return;

      const safeSlug = currentActiveGroup.toLowerCase().replace(/[^a-z0-9]/gi, '-');
      const filename = `coleccion-${safeSlug}.png`;
      const base64Data = canvas.toDataURL('image/png');
      const serverUrl = await saveShowcaseToServer(base64Data, filename);

      const link = document.createElement('a');
      link.download = filename;
      link.href = serverUrl || base64Data;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => document.body.removeChild(link), 1200);

      showImageResultModal(base64Data, filename, serverUrl, `Colección · ${currentActiveGroup}`);
      showToast('Imagen 3×3 generada.', 'success');
    } catch (err) {
      console.error('Error generando 3x3:', err);
      showToast('Error al generar la imagen.', 'error');
    }
  }

  async function copyGroup3x3Image() {
    const card = document.getElementById('group-3x3-card');
    if (!card) return;
    try {
      showToast('Copiando cuadrícula 3×3...', 'info');
      const canvas = await captureElementToCanvas(card);
      if (!canvas) return;
      await copyCanvasToClipboard(canvas, downloadGroup3x3Image);
    } catch (err) {
      console.error('Error copying 3x3:', err);
      showToast('No se pudo copiar la imagen.', 'error');
    }
  }

  /* ==========================================================================
     VIEW 4: ACERCA DE MÍ (3D HOLOGRAPHIC PROFILE CARD)
     ========================================================================== */

  async function loadAboutProfileData() {
    if (isReadOnlyMode) return;
    try {
      const res = await fetch('/api/about-profile');
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (data && (data.name || data.bio || data.avatarUrl || data.heading)) {
            aboutProfileCache = data;
          }
        }
      }
    } catch {
      // Fallback to localStorage
    }
  }

  function getAboutProfile() {
    const savedHandle = getSocialHandle();
    const defaults = {
      name: 'Tu Nombre',
      title: 'Jugador & Coleccionista',
      handle: savedHandle || '@usuario',
      status: 'Jugando',
      contactText: 'Contacto',
      contactUrl: '',
      avatarUrl: 'logo.png',
      heading: 'Sobre este diario',
      bio: 'Este es mi registro personal de videojuegos terminados. Guardo cada título que cierro, su fecha, mi nota y las colecciones que mejor representan lo que juego.'
    };
    if (aboutProfileCache) {
      return {
        ...defaults,
        ...aboutProfileCache,
        name: aboutProfileCache.name || defaults.name,
        title: aboutProfileCache.title || defaults.title,
        handle: aboutProfileCache.handle || savedHandle || defaults.handle,
        status: aboutProfileCache.status || defaults.status,
        contactText: aboutProfileCache.contactText || defaults.contactText,
        avatarUrl: aboutProfileCache.avatarUrl || defaults.avatarUrl,
        heading: aboutProfileCache.heading || defaults.heading,
        bio: aboutProfileCache.bio || defaults.bio
      };
    }
    try {
      const raw = localStorage.getItem(ABOUT_PROFILE_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed, handle: parsed.handle || savedHandle || defaults.handle };
    } catch {
      return defaults;
    }
  }

  async function saveAboutProfile(profile) {
    let finalProfile = { ...profile };
    try {
      const res = await fetch('/api/about-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
      if (res.ok) {
        finalProfile = await res.json();
      }
    } catch {
      // Offline fallback
    }
    aboutProfileCache = finalProfile;
    try {
      localStorage.setItem(ABOUT_PROFILE_STORAGE_KEY, JSON.stringify(finalProfile));
      if (finalProfile.handle && finalProfile.handle !== '@usuario') {
        setSocialHandle(finalProfile.handle);
      }
    } catch {
      // Ignore storage quota if avatar is large
    }
    return finalProfile;
  }

  function bindProfileCardTilt(card) {
    if (!card || card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';

    const TILT_STRENGTH = 12;
    const PARALLAX = 8;

    let targetRx = 0, targetRy = 0;
    let currRx = 0, currRy = 0;
    let targetPx = 50, targetPy = 50;
    let currPx = 50, currPy = 50;
    let rafId = null;
    let isHovering = false;

    const animate = () => {
      currRx += (targetRx - currRx) * 0.12;
      currRy += (targetRy - currRy) * 0.12;
      currPx += (targetPx - currPx) * 0.14;
      currPy += (targetPy - currPy) * 0.14;

      const tx = ((currPx - 50) / 50) * PARALLAX;
      const ty = ((currPy - 50) / 50) * PARALLAX;

      card.style.setProperty('--pc-rx', `${currRx.toFixed(2)}deg`);
      card.style.setProperty('--pc-ry', `${currRy.toFixed(2)}deg`);
      card.style.setProperty('--pc-px', `${currPx.toFixed(2)}%`);
      card.style.setProperty('--pc-py', `${currPy.toFixed(2)}%`);
      card.style.setProperty('--pc-tx', `${tx.toFixed(2)}px`);
      card.style.setProperty('--pc-ty', `${ty.toFixed(2)}px`);

      const settled =
        !isHovering &&
        Math.abs(currRx) < 0.05 &&
        Math.abs(currRy) < 0.05 &&
        Math.abs(currPx - 50) < 0.2 &&
        Math.abs(currPy - 50) < 0.2;

      if (settled) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (!rafId) rafId = requestAnimationFrame(animate);
    };

    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      isHovering = true;
      card.classList.add('is-tilting');
      card.style.setProperty('--pc-active', '1');
      startLoop();
    });

    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      targetRy = (x - 0.5) * 2 * TILT_STRENGTH;
      targetRx = -(y - 0.5) * 2 * TILT_STRENGTH;
      targetPx = x * 100;
      targetPy = y * 100;
      startLoop();
    });

    card.addEventListener('pointerleave', () => {
      isHovering = false;
      card.classList.remove('is-tilting');
      card.style.setProperty('--pc-active', '0');
      targetRx = 0;
      targetRy = 0;
      targetPx = 50;
      targetPy = 50;
      startLoop();
    });
  }

  function initProfileCardTilt() {
    bindProfileCardTilt(document.getElementById('about-profile-card'));
  }

  function renderStickyProfileRail() {
    const rail = document.getElementById('site-profile-rail');
    if (!rail) return;

    // Hide left rail on the dedicated "Acerca de mí" view to avoid duplicating the card
    rail.classList.toggle('hidden', currentView === 'about');
    if (currentView === 'about') return;

    const profile = getAboutProfile();
    const rawAvatar = profile.avatarUrl || 'logo.png';
    const avatarSrc = rawAvatar === 'logo.png' ? './logo.png' : getSafeImageUrl(rawAvatar);

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt('rail-pc-name', profile.name);
    setTxt('rail-pc-title', profile.title);
    setTxt('rail-pc-handle', profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`);
    setTxt('rail-pc-status-text', profile.status);
    setTxt('rail-pc-contact-btn', profile.contactText || 'Contacto');
    setTxt('rail-stat-total', String(games.length));
    setTxt('rail-bio-text', profile.bio || '');

    const av = document.getElementById('rail-pc-avatar-img');
    const mini = document.getElementById('rail-pc-mini-avatar-img');
    if (av) {
      av.onerror = () => { av.src = './logo.png'; };
      av.src = avatarSrc;
    }
    if (mini) {
      mini.onerror = () => { mini.src = './logo.png'; };
      mini.src = avatarSrc;
    }

    bindProfileCardTilt(document.getElementById('rail-profile-card'));
  }

  function renderAboutView() {
    const profile = getAboutProfile();
    const rawAvatar = profile.avatarUrl || 'logo.png';
    const avatarSrc = rawAvatar === 'logo.png' ? './logo.png' : getSafeImageUrl(rawAvatar);

    const nameEl = document.getElementById('pc-name');
    const titleEl = document.getElementById('pc-title');
    const handleEl = document.getElementById('pc-handle');
    const statusEl = document.getElementById('pc-status-text');
    const contactBtn = document.getElementById('pc-contact-btn');
    const avatarImg = document.getElementById('pc-avatar-img');
    const miniAvatarImg = document.getElementById('pc-mini-avatar-img');
    const bioHeadingEl = document.getElementById('about-bio-heading');
    const bioTextEl = document.getElementById('about-bio-text');

    if (nameEl) nameEl.textContent = profile.name;
    if (titleEl) titleEl.textContent = profile.title;
    if (handleEl) handleEl.textContent = profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`;
    if (statusEl) statusEl.textContent = profile.status;
    if (contactBtn) contactBtn.textContent = profile.contactText || 'Contacto';
    if (bioHeadingEl) bioHeadingEl.textContent = profile.heading || 'Sobre este diario';
    if (bioTextEl) bioTextEl.textContent = profile.bio;

    if (avatarImg) {
      avatarImg.onerror = () => { avatarImg.src = './logo.png'; };
      avatarImg.src = avatarSrc;
    }
    if (miniAvatarImg) {
      miniAvatarImg.onerror = () => { miniAvatarImg.src = './logo.png'; };
      miniAvatarImg.src = avatarSrc;
    }

    // Live gaming stats
    const latestYear = getLatestTrackingYear();
    const yearGames = games.filter(g => getGameYear(g) === latestYear);
    const perfectCount = games.filter(g => clampRating(g.rating) === 10).length;

    const platCounts = {};
    games.forEach(g => {
      const p = shortenPlatform(g.platform);
      platCounts[p] = (platCounts[p] || 0) + 1;
    });
    const topPlat = Object.entries(platCounts).sort((a, b) => b[1] - a[1])[0];

    const statTotal = document.getElementById('about-stat-total');
    const statYear = document.getElementById('about-stat-year');
    const statYearLbl = document.getElementById('about-stat-year-label');
    const statPerfect = document.getElementById('about-stat-perfect');
    const statPlatform = document.getElementById('about-stat-platform');

    if (statTotal) statTotal.textContent = games.length;
    if (statYear) statYear.textContent = yearGames.length;
    if (statYearLbl) statYearLbl.textContent = `en ${latestYear}`;
    if (statPerfect) statPerfect.textContent = perfectCount;
    if (statPlatform) statPlatform.textContent = topPlat ? topPlat[0] : '—';

    // Replay intro animation cleanly
    const card = document.getElementById('about-profile-card');
    if (card) {
      card.classList.remove('is-intro');
      void card.offsetWidth;
      card.classList.add('is-intro');
    }

    initProfileCardTilt();
  }

  function updateAboutAvatarStatusUI(avatarVal) {
    const hidden = document.getElementById('about-input-avatar-value');
    const thumb = document.getElementById('about-avatar-preview-thumb');
    const title = document.getElementById('about-avatar-status-title');
    const sub = document.getElementById('about-avatar-status-sub');
    const clearBtn = document.getElementById('btn-about-clear-avatar');

    const hasCustom = Boolean(avatarVal && avatarVal !== 'logo.png' && avatarVal !== './logo.png');
    if (hidden) hidden.value = hasCustom ? avatarVal : '';
    if (thumb) thumb.src = hasCustom ? getSafeImageUrl(avatarVal) : './logo.png';
    if (title) title.textContent = hasCustom ? 'Archivo cargado' : 'Sin foto personalizada';
    if (sub) sub.textContent = hasCustom ? 'Foto de perfil activa' : 'Usando imagen por defecto';
    if (clearBtn) clearBtn.classList.toggle('hidden', !hasCustom);
  }

  function populateAboutEditorForm() {
    const profile = getAboutProfile();
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val || '';
    };
    setVal('about-input-name', profile.name);
    setVal('about-input-title', profile.title);
    setVal('about-input-handle', profile.handle);
    setVal('about-input-status', profile.status);
    setVal('about-input-contact-text', profile.contactText);
    setVal('about-input-contact-url', profile.contactUrl);
    updateAboutAvatarStatusUI(profile.avatarUrl);
    setVal('about-input-heading', profile.heading);
    setVal('about-input-bio', profile.bio);
  }

  /* ==========================================================================
     NAVIGATION & VIEWS
     ========================================================================== */

  function showHomeView() {
    currentView = 'home';
    activeYear = null;
    activeDecade = null;

    viewHome.classList.remove('hidden');
    if (viewCollections) viewCollections.classList.add('hidden');
    viewYear.classList.add('hidden');
    viewStats.classList.add('hidden');
    if (viewAbout) viewAbout.classList.add('hidden');

    refreshUI();
  }

  function showCollectionsView() {
    currentView = 'collections';
    activeYear = null;
    activeDecade = null;

    viewHome.classList.add('hidden');
    if (viewCollections) viewCollections.classList.remove('hidden');
    viewYear.classList.add('hidden');
    viewStats.classList.add('hidden');
    if (viewAbout) viewAbout.classList.add('hidden');

    refreshUI();
  }

  function showYearView(year) {
    currentView = 'year';
    activeYear = year;
    activeDecade = null;
    resetYearFilters();

    viewHome.classList.add('hidden');
    if (viewCollections) viewCollections.classList.add('hidden');
    viewYear.classList.remove('hidden');
    viewStats.classList.add('hidden');
    if (viewAbout) viewAbout.classList.add('hidden');

    refreshUI();
  }

  function showDecadeView(decade) {
    currentView = 'decade';
    activeDecade = decade;
    activeYear = null;
    resetYearFilters();

    viewHome.classList.add('hidden');
    if (viewCollections) viewCollections.classList.add('hidden');
    viewYear.classList.remove('hidden');
    viewStats.classList.add('hidden');
    if (viewAbout) viewAbout.classList.add('hidden');

    refreshUI();
  }

  function showStatsView() {
    currentView = 'stats';
    activeYear = null;
    activeDecade = null;

    viewHome.classList.add('hidden');
    if (viewCollections) viewCollections.classList.add('hidden');
    viewYear.classList.add('hidden');
    viewStats.classList.remove('hidden');
    if (viewAbout) viewAbout.classList.add('hidden');

    refreshUI();
  }

  function showAboutView() {
    currentView = 'about';
    activeYear = null;
    activeDecade = null;

    viewHome.classList.add('hidden');
    if (viewCollections) viewCollections.classList.add('hidden');
    viewYear.classList.add('hidden');
    viewStats.classList.add('hidden');
    if (viewAbout) viewAbout.classList.remove('hidden');

    refreshUI();
  }

  function openDrawer() {
    navDrawer.classList.add('open');
    drawerBackdrop.classList.add('active');
  }

  function closeDrawer() {
    navDrawer.classList.remove('open');
    drawerBackdrop.classList.remove('active');
  }

  /* ==========================================================================
     JSON BACKUP EXPORT & IMPORT
     ========================================================================== */

  function exportJsonBackup() {
    const backupData = {
      app: 'NoLongerInBacklog',
      version: 2,
      exportDate: new Date().toISOString(),
      totalGames: games.length,
      games
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backlog_juegos_backup_${new Date().toISOString().substring(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada.', 'success');
  }

  function handleImportJson(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        const importedGames = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.games) ? parsed.games : null);

        if (!importedGames || importedGames.length === 0) {
          showToast('El archivo no contiene un listado válido de juegos.', 'error');
          return;
        }

        if (confirm(`Se encontraron ${importedGames.length} juegos. ¿Deseas importarlos a tu colección?`)) {
          games = importedGames.map(normalizeGameRecord);
          saveToLocalStorage();

          for (const g of games) {
            try {
              await fetch('/api/games', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(g)
              });
            } catch {
              // Offline ok
            }
          }

          showToast(`${games.length} juegos importados.`, 'success');
          refreshUI();
          closeDrawer();
        }
      } catch (err) {
        console.error('Import parse error:', err);
        showToast('Error al leer el archivo JSON.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  /* ==========================================================================
     TOAST NOTIFICATIONS
     ========================================================================== */

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  /* ==========================================================================
     EVENT LISTENERS SETUP
     ========================================================================== */

  function setupEventListeners() {
    // Drawer
    btnMenuToggle.addEventListener('click', openDrawer);
    btnDrawerClose.addEventListener('click', closeDrawer);
    drawerBackdrop.addEventListener('click', closeDrawer);

    // Header Navigation
    btnLogoHome.addEventListener('click', () => { showHomeView(); closeDrawer(); });

    if (navTabHome) navTabHome.addEventListener('click', showHomeView);
    if (navTabCurrentYear) navTabCurrentYear.addEventListener('click', () => showYearView(getLatestTrackingYear()));
    if (navTabCollections) navTabCollections.addEventListener('click', showCollectionsView);
    if (navTabStats) navTabStats.addEventListener('click', showStatsView);
    if (navTabAbout) navTabAbout.addEventListener('click', showAboutView);
    if (btnCollectionsBack) btnCollectionsBack.addEventListener('click', showHomeView);
    if (btnAboutBack) btnAboutBack.addEventListener('click', showHomeView);

    // About Me — ProfileCard Contact & Inline Editor
    const pcContactBtn = document.getElementById('pc-contact-btn');
    const btnToggleAboutEditor = document.getElementById('btn-toggle-about-editor');
    const aboutEditorForm = document.getElementById('about-editor-form');
    const btnAboutEditorCancel = document.getElementById('btn-about-editor-cancel');
    const aboutAvatarFile = document.getElementById('about-input-avatar-file');

    const triggerProfileContact = async () => {
      const profile = getAboutProfile();
      const url = (profile.contactUrl || '').trim();
      if (url) {
        if (url.includes('@') && !url.startsWith('http') && !url.startsWith('mailto:')) {
          window.location.href = `mailto:${url}`;
        } else {
          window.open(url.startsWith('http') || url.startsWith('mailto:') ? url : `https://${url}`, '_blank', 'noopener,noreferrer');
        }
      } else {
        const handleText = profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`;
        try {
          await navigator.clipboard.writeText(handleText);
          showToast(`Copiado: ${handleText}`, 'success');
        } catch {
          showToast(`Usuario: ${handleText}`, 'info');
        }
      }
    };

    if (pcContactBtn) pcContactBtn.addEventListener('click', triggerProfileContact);
    const railContactBtn = document.getElementById('rail-pc-contact-btn');
    if (railContactBtn) railContactBtn.addEventListener('click', triggerProfileContact);

    if (btnToggleAboutEditor && aboutEditorForm) {
      btnToggleAboutEditor.addEventListener('click', () => {
        const willShow = aboutEditorForm.classList.contains('hidden');
        if (willShow) populateAboutEditorForm();
        aboutEditorForm.classList.toggle('hidden');
      });
    }

    if (btnAboutEditorCancel && aboutEditorForm) {
      btnAboutEditorCancel.addEventListener('click', () => {
        aboutEditorForm.classList.add('hidden');
      });
    }

    const btnAboutClearAvatar = document.getElementById('btn-about-clear-avatar');
    if (btnAboutClearAvatar) {
      btnAboutClearAvatar.addEventListener('click', () => {
        updateAboutAvatarStatusUI('');
      });
    }

    if (aboutAvatarFile) {
      aboutAvatarFile.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 420;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const dataUrl = c.toDataURL('image/jpeg', 0.86);
            updateAboutAvatarStatusUI(dataUrl);
            showToast('Foto cargada. Guarda cambios para aplicar.', 'info');
          };
          img.src = evt.target.result;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
      });
    }

    if (aboutEditorForm) {
      aboutEditorForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const getVal = (id) => ((document.getElementById(id) && document.getElementById(id).value) || '').trim();
        const updated = {
          name: getVal('about-input-name') || 'Tu Nombre',
          title: getVal('about-input-title') || 'Jugador & Coleccionista',
          handle: getVal('about-input-handle') || '@usuario',
          status: getVal('about-input-status') || 'Jugando',
          contactText: getVal('about-input-contact-text') || 'Contacto',
          contactUrl: getVal('about-input-contact-url'),
          avatarUrl: getVal('about-input-avatar-value') || 'logo.png',
          heading: getVal('about-input-heading') || 'Sobre este diario',
          bio: getVal('about-input-bio') || ''
        };
        await saveAboutProfile(updated);
        aboutEditorForm.classList.add('hidden');
        renderAboutView();
        renderStickyProfileRail();
        showToast('Perfil guardado.', 'success');
      });
    }

    // Home Annual Tracker Actions
    const btnHomeOpenYear = document.getElementById('btn-home-open-year');
    const btnHomeSocialYear = document.getElementById('btn-home-social-year');
    const btnEditGoal = document.getElementById('btn-edit-goal');

    if (btnHomeOpenYear) {
      btnHomeOpenYear.addEventListener('click', () => showYearView(getLatestTrackingYear()));
    }
    if (btnHomeSocialYear) {
      btnHomeSocialYear.addEventListener('click', () => {
        openSocialImageGenerator({ mode: 'year', value: getLatestTrackingYear() });
      });
    }
    if (btnEditGoal) {
      btnEditGoal.addEventListener('click', () => {
        const yr = getLatestTrackingYear();
        const current = getAnnualGoal(yr);
        const input = prompt(`Meta de juegos finalizados para ${yr}:`, String(current));
        if (input === null) return;
        const parsed = parseInt(input, 10);
        if (isNaN(parsed) || parsed < 1 || parsed > 999) {
          showToast('Ingresa un número válido entre 1 y 999.', 'warning');
          return;
        }
        setAnnualGoal(yr, parsed);
        renderAnnualTracker();
        showToast(`Meta de ${yr} actualizada a ${parsed} juegos.`, 'success');
      });
    }

    // Drawer Accordions
    if (drawerBtnViewYears) {
      drawerBtnViewYears.addEventListener('click', () => {
        const isHidden = drawerYearsContainer.classList.toggle('hidden');
        drawerBtnViewYears.classList.toggle('open', !isHidden);
        drawerBtnViewYears.classList.toggle('active', !isHidden);
        drawerBtnViewYears.setAttribute('aria-expanded', String(!isHidden));
        const ind = drawerBtnViewYears.querySelector('.drawer-toggle-indicator');
        if (ind) ind.textContent = isHidden ? '+' : '−';
      });
    }

    if (drawerBtnViewDecades) {
      drawerBtnViewDecades.addEventListener('click', () => {
        const isHidden = drawerDecadesContainer.classList.toggle('hidden');
        drawerBtnViewDecades.classList.toggle('open', !isHidden);
        drawerBtnViewDecades.classList.toggle('active', !isHidden);
        drawerBtnViewDecades.setAttribute('aria-expanded', String(!isHidden));
        const ind = drawerBtnViewDecades.querySelector('.drawer-toggle-indicator');
        if (ind) ind.textContent = isHidden ? '+' : '−';
      });
    }

    // Social Handle Sync
    if (drawerSocialHandle) {
      drawerSocialHandle.addEventListener('input', (e) => setSocialHandle(e.target.value));
    }
    if (socialHandleInput) {
      socialHandleInput.addEventListener('input', (e) => setSocialHandle(e.target.value));
    }

    // Year / Decade Filter & Sort Toolbar
    if (yearSearchInput) {
      yearSearchInput.addEventListener('input', (e) => {
        filterSearchQuery = e.target.value.trim();
        refreshUI();
      });
    }
    if (yearPlatformFilter) {
      yearPlatformFilter.addEventListener('change', (e) => {
        filterPlatform = e.target.value;
        refreshUI();
      });
    }
    if (yearSortSelect) {
      yearSortSelect.addEventListener('change', (e) => {
        filterSort = e.target.value;
        refreshUI();
      });
    }

    document.querySelectorAll('.period-view-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-period-view') === periodViewMode);
      btn.addEventListener('click', () => {
        periodViewMode = btn.getAttribute('data-period-view') === 'list' ? 'list' : 'grid';
        localStorage.setItem(PERIOD_VIEW_STORAGE_KEY, periodViewMode);
        document.querySelectorAll('.period-view-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-period-view') === periodViewMode);
        });
        refreshUI();
      });
    });

    // Auto-sync decade dropdown when date changes + toggle "Sin fecha exacta"
    const formNoExactDate = document.getElementById('form-no-exact-date');
    if (formNoExactDate) {
      formNoExactDate.addEventListener('change', () => {
        if (formNoExactDate.checked) {
          formDate.value = '';
          formDate.disabled = true;
        } else {
          formDate.disabled = false;
          if (!formDate.value) {
            formDate.value = new Date().toISOString().substring(0, 10);
          }
        }
      });
    }

    formDate.addEventListener('change', () => {
      if (formDate.value && formDate.value.length >= 4) {
        const yr = parseInt(formDate.value.substring(0, 4), 10);
        if (!isNaN(yr) && yr >= 1950 && yr <= 2099) {
          const dec = `${Math.floor(yr / 10) * 10}s`;
          if (formDecade.querySelector(`option[value="${dec}"]`)) {
            formDecade.value = dec;
          }
        }
      }
    });

    btnYearBack.addEventListener('click', showHomeView);
    btnStatsBack.addEventListener('click', showHomeView);

    // Now Playing Orbit Controls & Modal
    const btnAddNowPlaying = document.getElementById('btn-add-now-playing');
    const modalNowPlaying = document.getElementById('modal-now-playing');
    const btnNpClose = document.getElementById('btn-np-close');
    const btnNpCancel = document.getElementById('btn-np-cancel');
    const npForm = document.getElementById('now-playing-form');
    const npTitleInput = document.getElementById('np-title-input');
    const btnNpRawgSearch = document.getElementById('btn-np-rawg-search');
    const btnNpClearCover = document.getElementById('btn-np-clear-cover');
    const npCoverUrl = document.getElementById('np-cover-url');
    const npCoverFile = document.getElementById('np-cover-file');
    const npTabApi = document.getElementById('np-tab-api');
    const npTabManual = document.getElementById('np-tab-manual');
    const npTitleManual = document.getElementById('np-title-manual');
    const btnNpClearManual = document.getElementById('btn-np-clear-manual');
    const btnOrbitRemove = document.getElementById('btn-orbit-remove');
    const btnOrbitFinish = document.getElementById('btn-orbit-finish');

    if (npTabApi) npTabApi.addEventListener('click', () => switchNowPlayingMethod('api'));
    if (npTabManual) npTabManual.addEventListener('click', () => switchNowPlayingMethod('manual'));
    if (btnAddNowPlaying) btnAddNowPlaying.addEventListener('click', openNowPlayingModal);
    if (btnNpClose) btnNpClose.addEventListener('click', closeNowPlayingModal);
    if (btnNpCancel) btnNpCancel.addEventListener('click', closeNowPlayingModal);
    if (modalNowPlaying) {
      modalNowPlaying.addEventListener('click', (e) => {
        if (e.target === modalNowPlaying) closeNowPlayingModal();
      });
    }
    if (npTitleInput) {
      npTitleInput.addEventListener('input', () => {
        clearTimeout(npRawgTimer);
        const q = npTitleInput.value.trim();
        const sugg = document.getElementById('np-rawg-suggestions');
        if (q.length < 2) {
          if (sugg) sugg.classList.add('hidden');
          return;
        }
        npRawgTimer = setTimeout(() => searchNowPlayingRawg(q), 360);
      });
    }
    if (btnNpRawgSearch) {
      btnNpRawgSearch.addEventListener('click', () => {
        const q = (npTitleInput && npTitleInput.value.trim()) || '';
        if (q) searchNowPlayingRawg(q);
      });
    }
    if (btnNpClearCover) {
      btnNpClearCover.addEventListener('click', () => {
        const coverHidden = document.getElementById('np-cover-hidden');
        const preview = document.getElementById('np-preview-badge');
        if (coverHidden) coverHidden.value = '';
        if (preview) preview.classList.add('hidden');
      });
    }
    if (btnNpClearManual) {
      btnNpClearManual.addEventListener('click', () => {
        const coverHidden = document.getElementById('np-cover-hidden');
        const preview = document.getElementById('np-manual-preview');
        if (coverHidden) coverHidden.value = '';
        if (npCoverUrl) npCoverUrl.value = '';
        if (preview) preview.classList.add('hidden');
      });
    }
    if (npCoverUrl) {
      npCoverUrl.addEventListener('input', () => {
        const val = npCoverUrl.value.trim();
        const coverHidden = document.getElementById('np-cover-hidden');
        const preview = document.getElementById('np-manual-preview');
        const previewImg = document.getElementById('np-manual-preview-img');
        if (coverHidden) coverHidden.value = val;
        if (val && preview && previewImg) {
          previewImg.src = val;
          preview.classList.remove('hidden');
        }
      });
    }
    if (npCoverFile) {
      npCoverFile.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 600;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const dataUrl = c.toDataURL('image/jpeg', 0.86);
            const coverHidden = document.getElementById('np-cover-hidden');
            const preview = document.getElementById('np-manual-preview');
            const previewImg = document.getElementById('np-manual-preview-img');
            if (coverHidden) coverHidden.value = dataUrl;
            if (previewImg) previewImg.src = dataUrl;
            if (preview) preview.classList.remove('hidden');
          };
          img.src = evt.target.result;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
      });
    }
    if (npForm) {
      npForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isManual = npActiveMethod === 'manual';
        const title = isManual
          ? ((npTitleManual && npTitleManual.value.trim()) || '')
          : ((npTitleInput && npTitleInput.value.trim()) || '');
        const coverImage = (document.getElementById('np-cover-hidden')?.value || '').trim();
        const rawgId = isManual ? null : ((document.getElementById('np-rawg-id-hidden')?.value || '').trim() || null);
        const source = (!isManual && (rawgId || coverImage.includes('rawg.io'))) ? 'api' : 'manual';
        const platform = (document.getElementById('np-platform')?.value) || 'PC';
        if (!title) {
          showToast('Ingresa el título del juego.', 'error');
          return;
        }

        try {
          const res = await fetch('/api/now-playing', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, rawgId, source, coverImage: coverImage || null, platform })
          });
          const data = await res.json();
          if (!res.ok) {
            showToast(data.error || 'No se pudo agregar.', 'error');
            return;
          }
          nowPlaying.push(data);
          orbitSelectedId = data.id;
          closeNowPlayingModal();
          renderNowPlayingOrbit();
          showToast(`"${title}" agregado.`, 'success');
        } catch {
          showToast('Error al conectar con el servidor.', 'error');
        }
      });
    }
    if (btnOrbitRemove) {
      btnOrbitRemove.addEventListener('click', async () => {
        if (!orbitSelectedId) return;
        const target = nowPlaying.find(g => String(g.id) === String(orbitSelectedId));
        if (!target) return;
        try {
          await fetch(`/api/now-playing/${target.id}`, { method: 'DELETE' });
        } catch {
          // ignore
        }
        nowPlaying = nowPlaying.filter(g => String(g.id) !== String(target.id));
        orbitSelectedId = null;
        renderNowPlayingOrbit();
        showToast(`"${target.title}" quitado.`, 'info');
      });
    }
    if (btnOrbitFinish) {
      btnOrbitFinish.addEventListener('click', () => {
        if (!orbitSelectedId) return;
        const target = nowPlaying.find(g => String(g.id) === String(orbitSelectedId));
        if (!target) return;

        // Track pending finish so it disappears from Now Playing once actually saved
        pendingFinishNowPlayingId = target.id;
        openGameModal(null);
        setFormPlatformValue(target.platform || 'PC');

        const cameFromApi = target.source === 'api' || Boolean(target.rawgId) || Boolean(target.coverImage && target.coverImage.includes('rawg.io'));
        if (cameFromApi) {
          switchAddMethod('api');
          if (formTitleApi) formTitleApi.value = target.title;
          if (formRawgId) formRawgId.value = target.rawgId || '';
          if (formCoverHidden) formCoverHidden.value = target.coverImage || '';
          if (apiSelectedTitle) apiSelectedTitle.textContent = target.title;
          if (apiSelectedCoverImg) apiSelectedCoverImg.src = target.coverImage || FALLBACK_COVER;
          if (apiSelectedBadge) apiSelectedBadge.classList.remove('hidden');
          performRawgSearch(target.title);
        } else {
          switchAddMethod('manual');
          if (formTitleManual) formTitleManual.value = target.title;
          if (formCoverHidden) formCoverHidden.value = target.coverImage || '';
          if (target.coverImage && manualPreviewImg && manualPreviewContainer) {
            manualPreviewImg.src = target.coverImage;
            if (manualPreviewStatus) manualPreviewStatus.textContent = 'Portada lista';
            manualPreviewContainer.classList.remove('hidden');
          }
        }
      });
    }

    // Add Game Triggers
    btnQuickAdd.addEventListener('click', () => openGameModal());
    btnHomeAdd.addEventListener('click', () => openGameModal());

    // Method Tabs
    tabBtnApi.addEventListener('click', () => switchAddMethod('api'));
    tabBtnManual.addEventListener('click', () => switchAddMethod('manual'));

    // Game Modal
    btnModalClose.addEventListener('click', closeGameModal);
    btnModalCancel.addEventListener('click', closeGameModal);
    modalGame.addEventListener('click', (e) => { if (e.target === modalGame) closeGameModal(); });
    gameForm.addEventListener('submit', handleFormSubmit);

    // Live RAWG Search
    formTitleApi.addEventListener('input', handleApiTitleInput);
    btnRawgSearch.addEventListener('click', () => {
      const q = formTitleApi.value.trim();
      if (q) performRawgSearch(q);
    });
    btnClearApiSelection.addEventListener('click', clearApiSelection);

    // Manual Upload
    formFileInput.addEventListener('change', handleFileInputChange);
    formCoverUrl.addEventListener('input', handleManualUrlInput);
    btnClearManualImg.addEventListener('click', clearManualImage);

    // Social Studio Modal & Controls
    btnGenerateSocialImage.addEventListener('click', () => openSocialImageGenerator());
    btnSocialClose.addEventListener('click', closeSocialModal);
    btnSocialCancel.addEventListener('click', closeSocialModal);
    btnDownloadSocialImg.addEventListener('click', downloadSocialImage);
    btnCopySocialImg.addEventListener('click', copySocialImageToClipboard);
    if (btnOpenSocialImg) btnOpenSocialImg.addEventListener('click', openSocialImageInNewTab);
    modalSocial.addEventListener('click', (e) => { if (e.target === modalSocial) closeSocialModal(); });

    document.querySelectorAll('.studio-format-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        socialFormat = btn.getAttribute('data-format') || 'horizontal';
        document.querySelectorAll('.studio-format-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderSocialShowcaseCard();
      });
    });

    if (socialSortSelect) {
      socialSortSelect.addEventListener('change', (e) => {
        socialSort = e.target.value;
        renderSocialShowcaseCard();
      });
    }
    if (socialToggleRatings) {
      socialToggleRatings.addEventListener('change', (e) => {
        socialShowRatings = e.target.checked;
        renderSocialShowcaseCard();
      });
    }
    if (socialToggleOrder) {
      socialToggleOrder.addEventListener('change', (e) => {
        socialShowOrder = e.target.checked;
        renderSocialShowcaseCard();
      });
    }

    // Image Result Modal
    const modalImageResult = document.getElementById('modal-image-result');
    const btnResultClose = document.getElementById('btn-result-close');
    const btnResultModalClose = document.getElementById('btn-result-modal-close');
    if (btnResultClose) btnResultClose.addEventListener('click', closeImageResultModal);
    if (btnResultModalClose) btnResultModalClose.addEventListener('click', closeImageResultModal);
    if (modalImageResult) {
      modalImageResult.addEventListener('click', (e) => { if (e.target === modalImageResult) closeImageResultModal(); });
    }

    // Game Detail Modal
    const btnDetailClose = document.getElementById('btn-detail-close');
    const btnDetailCancel = document.getElementById('btn-detail-cancel');
    const btnDetailEdit = document.getElementById('btn-detail-edit');
    const btnDetailDownloadImg = document.getElementById('btn-detail-download-img');
    const btnDetailCopyImg = document.getElementById('btn-detail-copy-img');
    const modalGameDetail = document.getElementById('modal-game-detail');

    if (btnDetailClose) btnDetailClose.addEventListener('click', closeGameDetailModal);
    if (btnDetailCancel) btnDetailCancel.addEventListener('click', closeGameDetailModal);
    if (modalGameDetail) {
      modalGameDetail.addEventListener('click', (e) => { if (e.target === modalGameDetail) closeGameDetailModal(); });
    }
    if (btnDetailEdit) {
      btnDetailEdit.addEventListener('click', () => {
        if (currentDetailGame) {
          const g = currentDetailGame;
          closeGameDetailModal();
          openGameModal(g);
        }
      });
    }
    if (btnDetailDownloadImg) btnDetailDownloadImg.addEventListener('click', downloadGameDetailImage);
    if (btnDetailCopyImg) btnDetailCopyImg.addEventListener('click', copyGameDetailImage);

    document.querySelectorAll('.detail-format-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        detailExportFormat = btn.getAttribute('data-detail-format') || 'story';
        applyDetailFormatUI();
      });
    });

    document.querySelectorAll('.detail-accent-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        detailAccentMode = btn.getAttribute('data-detail-accent') || 'auto';
        applyDetailAccentToDOM();
      });
    });

    const btnDetailFavYear = document.getElementById('btn-detail-fav-year');
    const btnDetailFavDecade = document.getElementById('btn-detail-fav-decade');
    if (btnDetailFavYear) {
      btnDetailFavYear.addEventListener('click', async () => {
        if (currentDetailGame) await toggleYearFavorite(currentDetailGame.id);
      });
    }
    if (btnDetailFavDecade) {
      btnDetailFavDecade.addEventListener('click', async () => {
        if (currentDetailGame) await toggleDecadeFavorite(currentDetailGame.id);
      });
    }

    // Fav Picker Modal
    const btnPickerClose = document.getElementById('btn-picker-fav-close');
    const btnPickerCancel = document.getElementById('btn-picker-fav-cancel');
    const modalPickerFav = document.getElementById('modal-picker-fav');
    if (btnPickerClose) btnPickerClose.addEventListener('click', closeFavPickerModal);
    if (btnPickerCancel) btnPickerCancel.addEventListener('click', closeFavPickerModal);
    if (modalPickerFav) {
      modalPickerFav.addEventListener('click', (e) => { if (e.target === modalPickerFav) closeFavPickerModal(); });
    }

    // 3x3 Collections
    initGroupCollections();

    // Backup & Restore
    btnExportJson.addEventListener('click', exportJsonBackup);
    importFileInput.addEventListener('change', handleImportJson);

    // Click outside RAWG suggestions
    document.addEventListener('click', (e) => {
      if (rawgSuggestions && !rawgSuggestions.contains(e.target) && e.target !== formTitleApi && e.target !== btnRawgSearch) {
        hideRawgSuggestions();
      }
    });

    // Keyboard Shortcuts: Escape closes modals/drawer; '/' focuses search in Year/Decade view
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeImageResultModal();
        closeFavPickerModal();
        closeGameDetailModal();
        closeSocialModal();
        closeGameModal();
        closeDrawer();
      } else if (e.key === '/' && (currentView === 'year' || currentView === 'decade')) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          if (yearSearchInput) yearSearchInput.focus();
        }
      }
    });
  }

  // Boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
