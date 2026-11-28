// ==UserScript==
// @name         Anti-Recommend
// @namespace    https://github.com/RyanStarFox/AntiRecommend
// @version      1.7.8
// @description  Remove recommendations/hot lists, disable autoplay, and redirect distracting entry pages on YouTube, Bilibili, and Zhihu (ad blocking moved to AntiAds)
// @author       ryanstarfox
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://search.bilibili.com/*
// @match        https://www.bilibili.com/*
// @match        https://www.bilibili.com/video/*
// @match        https://www.bilibili.com/bangumi/*
// @match        https://www.zhihu.com/*
// @match        https://zhihu.com/*
// @match        https://zhuanlan.zhihu.com/*
// @match        https://zhida.zhihu.com/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  // ── Blocked "super search" redirects ─────────────────────────────────────
  // Correct Chinese + common mojibake forms:
  // - GBK misread of UTF-8 (Bilibili): 瓒呯骇鎼滅储
  // - Shift-JIS / CP932 misread of UTF-8 (YouTube): 雜�ｺｧ謳懃ｴ｢ / 雜�郤ｧ謳懃ｴ｢
  const BLOCKED_SEARCH_RE = /^(?:%E7%93%92%E5%91%AF%E9%AA%87%E9%8E%BC%E6%BB%85%E5%82%A8|瓒呯骇鎼滅储|%E9%9B%9C%EF%BF%BD%EF%BD%BA%EF%BD%A7%E8%AC%B3%E6%87%83%EF%BD%B4%EF%BD%A2|雜\uFFFDｺｧ謳懃ｴ｢|%E9%9B%9C%EF%BF%BD%E9%83%A4%EF%BD%A7%E8%AC%B3%E6%87%83%EF%BD%B4%EF%BD%A2|雜\uFFFD郤ｧ謳懃ｴ｢|超级搜索|超級搜索)$/i;

  function isBlockedSearchQuery(value) {
    if (!value) return false;
    const raw = value.trim();
    if (BLOCKED_SEARCH_RE.test(raw)) return true;
    try {
      return BLOCKED_SEARCH_RE.test(decodeURIComponent(raw.replace(/\+/g, ' ')).trim());
    } catch (_) {
      return false;
    }
  }

  function maybeRedirectAwayFromSuperSearch() {
    const { hostname, href, pathname, search } = location;

    if (
      hostname === 'www.bilibili.com' &&
      (pathname === '/' || pathname === '' || pathname === '/index.html')
    ) {
      location.replace('https://search.bilibili.com/all');
      return true;
    }

    if (hostname === 'search.bilibili.com' && pathname.startsWith('/all')) {
      const keyword = new URLSearchParams(search).get('keyword') || '';
      if (isBlockedSearchQuery(keyword)) {
        location.replace('https://search.bilibili.com/all');
        return true;
      }
    }

    if (hostname === 'www.youtube.com') {
      if (/^https:\/\/www\.youtube\.com\/?$/.test(href)) {
        location.replace('https://www.youtube.com/feed/playlists');
        return true;
      }
      if (pathname === '/results') {
        const query = new URLSearchParams(search).get('search_query') || '';
        if (isBlockedSearchQuery(query)) {
          location.replace('https://www.youtube.com/feed/playlists');
          return true;
        }
      }
    }

    // Zhihu: homepage feed + hot list → 直达
    if (
      (hostname === 'www.zhihu.com' || hostname === 'zhihu.com') &&
      (pathname === '/' ||
        pathname === '' ||
        pathname === '/index' ||
        pathname === '/index.html' ||
        pathname === '/hot' ||
        pathname.startsWith('/hot/'))
    ) {
      location.replace('https://zhida.zhihu.com');
      return true;
    }

    return false;
  }

  if (maybeRedirectAwayFromSuperSearch()) return;

  // ── Page-level CSS injection ────────────────────────────────────────────

  const STYLE_ID = 'anti-recommend-style';

  const css = `
    /* ===== YouTube ===== */

    /* Sidebar: hide the recommendation list */
    ytd-watch-next-secondary-results-renderer,
    ytm-item-section-renderer#related {
      display: none !important;
    }

    /* Collapse #secondary when it only contains recommendations */
    #secondary:has(ytd-watch-next-secondary-results-renderer):not(:has(ytd-playlist-panel-renderer)):not(:has(ytd-live-chat-frame)) {
      display: none !important;
    }

    /*
     * End-screen — high-specificity selectors to beat YouTube's own !important
     * rules.  Only target the end-screen containers, NOT info-cards or other
     * player elements that might be needed for correct playback.
     */
    .html5-video-player .html5-endscreen,
    .html5-video-player .ytp-endscreen-content,
    #movie_player .html5-endscreen,
    #movie_player .ytp-endscreen-content,
    .html5-endscreen.videowall-endscreen {
      display: none !important;
    }

    /* Pause overlay (the "you might also like" thumbnails while paused) */
    .html5-video-player .ytp-pause-overlay,
    .html5-video-player .ytp-pause-overlay-container {
      display: none !important;
    }

    /* Autoplay countdown overlay + Up-Next panel (near-end recommendations) */
    .html5-video-player .ytp-autonav-endscreen-countdown-overlay,
    .html5-video-player .ytp-autonav-endscreen-countdown-container,
    .html5-video-player .ytp-autonav-endscreen-overlay,
    .html5-video-player .ytp-autonav-endscreen-upnext-container,
    .html5-video-player .ytp-autonav-endscreen-upnext-alternative-header,
    .html5-video-player .ytp-autonav-endscreen-video-info,
    .html5-video-player .ytp-autonav-endscreen-button-container,
    .html5-video-player .ytp-autonav-endscreen-stay-button-container,
    .html5-video-player .ytp-autonav-endscreen,
    .html5-video-player .ytp-autonav-overlay,
    .html5-video-player .ytp-upnext {
      display: none !important;
    }

    /*
     * Delhi modern player — post-video recommendation grid ("更多视频").
     * Separate from classic .html5-endscreen; shown when player is ended-mode.
     */
    .html5-video-player .ytp-fullscreen-grid,
    .html5-video-player .ytp-fullscreen-grid-hover-overlay,
    .html5-video-player .ytp-fullscreen-grid-buttons-container,
    .html5-video-player .ytp-fullscreen-grid-main-content,
    .html5-video-player .ytp-fullscreen-grid-stills-container,
    .html5-video-player .ytp-modern-videowall-still,
    .html5-video-player .ytp-videowall-still,
    .html5-video-player .ytp-endscreen-previous,
    .html5-video-player .ytp-endscreen-next {
      display: none !important;
    }

    /*
     * Info cards (.ytp-ce-element) — these are the clickable cards that pop
     * up in the last ~20 s of a video.  Using visibility:hidden instead of
     * display:none avoids the progress-bar freeze bug because the elements
     * remain in layout (YouTube's JS can still measure them).
     */
    .html5-video-player .ytp-ce-element,
    .html5-video-player .ytp-ce-shadow,
    .html5-video-player .ytp-cards-teaser,
    .html5-video-player .ytp-cards-button {
      visibility: hidden !important;
    }

    /* ===== Bilibili ===== */

    /* Sidebar recommendation panels */
    #reco_list,
    .recommend-list-v1,
    .video-page-special,
    .related-video,
    .rec-list,
    .rec-list-wrap,
    .video-sections,
    #right_panel_wrapper .related-video-panel,
    .bangumi-page .recommend-list,
    .pl__part__list,
    .popular-video-container,
    #popular-video,
    .right-container .video-page-special,
    .right-container .pop-video,
    .video-tag-container + .popular-video-container {
      display: none !important;
    }

    /* End-screen overlay */
    .bpx-player-ending-content,
    .bpx-player-ending-related,
    .bpx-player-ending-panel,
    .bpx-player-ending-cover,
    .bilibili-player-ending-content,
    .bilibili-player-ending-related,
    .bilibili-player-ending-panel,
    .bpx-player-video-ended .bpx-player-ending-content,
    .bpx-player-ending-countdown,
    .bpx-player-upnext,
    .bpx-player-ending-overlay .ending-countdown {
      display: none !important;
    }

    /* Search dropdown: bilibili热搜 (keep 搜索历史) */
    .search-panel .trending,
    .search-panel-popover .trending,
    .nav-search-panel .trending,
    .search-panel .trendings-double,
    .search-panel .trending-item {
      display: none !important;
    }

    /* ===== Zhihu ===== */

    /* Hot-search sidebar ("大家都在搜") — search / question / answer pages */
    .HotSearchCard,
    [class*="HotSearchCard"],
    div:has(> .HotSearchCard),
    [data-smart-sticky-anchor]:has(.HotSearchCard),
    .Search-container [class*="HotSearchCard"],
    .Question-sideColumn .HotSearchCard,
    .Question-sideColumn [class*="HotSearchCard"],
    .Question-sideColumn div:has(> .HotSearchCard),
    .Answer-sideColumn .HotSearchCard,
    .Answer-sideColumn [class*="HotSearchCard"] {
      display: none !important;
      visibility: hidden !important;
      height: 0 !important;
      max-height: 0 !important;
      overflow: hidden !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
    }

    /* Article / answer topic tags */
    .Post-topics,
    .Post-Topics,
    .Post-topicsAndReviewer,
    .TopicList,
    .ContentItem-meta .Popover + .Tag,
    .QuestionHeader-topics,
    .QuestionTopic,
    .Tag.Topic,
    a.TopicLink {
      display: none !important;
    }

    /* Bottom "推荐阅读" and similar recommendation blocks */
    .Recommendations-Main,
    .Recommendations-footer,
    .Post-RelatedReadings,
    [class*="RelatedReadings"],
    [class*="Recommendations-Main"] {
      display: none !important;
    }

    /* Question page sidebar: 相关问题 */
    .SimilarQuestions,
    [class*="SimilarQuestions"],
    .Card:has(.SimilarQuestions-title) {
      display: none !important;
    }

    /* Topstory / hot feed leftovers (if redirect missed) */
    .Topstory-mainColumn .TopstoryItem--advertCard,
    .HotList,
    .HotList-list {
      display: none !important;
    }
  `;

  // ── YouTube Shadow DOM CSS (minimal set — only end-screen, not info-cards) ─
  // Info-card classes (.ytp-ce-*, .ytp-cards-*) are deliberately EXCLUDED —
  // hiding them was the likely cause of the progress bar freezing bug in
  // earlier versions.  They appear during normal playback; we only want to
  // hide the post-video end-screen and pause overlay.
  const PLAYER_SHADOW_CSS = `
    .html5-endscreen,
    .ytp-endscreen-content,
    .ytp-pause-overlay,
    .ytp-pause-overlay-container,
    /* Autoplay countdown overlay */
    .ytp-autonav-endscreen-countdown-overlay,
    .ytp-autonav-endscreen-countdown-container,
    .ytp-autonav-endscreen-overlay,
    .ytp-autonav-endscreen-upnext-container,
    .ytp-autonav-endscreen-upnext-alternative-header,
    .ytp-autonav-endscreen-video-info,
    .ytp-autonav-endscreen-button-container,
    .ytp-autonav-endscreen-stay-button-container,
    .ytp-autonav-endscreen,
    .ytp-autonav-overlay,
    .ytp-upnext,
    .ytp-upnext-header,
    .ytp-upnext-autoplay-icon,
    .ytp-upnext-cancel-button,
    /* Delhi modern post-video grid */
    .ytp-fullscreen-grid,
    .ytp-fullscreen-grid-hover-overlay,
    .ytp-fullscreen-grid-buttons-container,
    .ytp-fullscreen-grid-main-content,
    .ytp-fullscreen-grid-stills-container,
    .ytp-modern-videowall-still,
    .ytp-videowall-still,
    .ytp-endscreen-previous,
    .ytp-endscreen-next {
      display: none !important;
    }
    /*
     * Info cards — visibility:hidden keeps layout intact (no JS crash),
     * but renders cards invisible.
     */
    .ytp-ce-element,
    .ytp-ce-shadow,
    .ytp-cards-teaser,
    .ytp-cards-button {
      visibility: hidden !important;
    }
  `;

  const SHADOW_STYLE_ID = 'anti-recommend-shadow-style';

  function injectStyleIntoShadow(shadowRoot) {
    if (!shadowRoot || shadowRoot.getElementById(SHADOW_STYLE_ID)) return false;
    const style = document.createElement('style');
    style.id = SHADOW_STYLE_ID;
    style.textContent = PLAYER_SHADOW_CSS;
    shadowRoot.appendChild(style);
    return true;
  }

  function injectStyle() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(style);
    }
    if (style.textContent !== css) style.textContent = css;
  }

  injectStyle();

  // ── YouTube replay / auto-advance prevention ────────────────────────────

  let _ytVideoHooked = false;
  let _ytVideoEndedAt = 0;

  function suppressYouTubeEndGrid() {
    const player = document.querySelector('.html5-video-player');
    const video = document.querySelector('#movie_player video');
    if (!player || !video?.ended) return;
    player.classList.remove('ytp-fullscreen-grid-active');
    player.classList.remove('ytp-grid-scrollable');
  }

  function preventYouTubeReplay() {
    if (_ytVideoHooked) return;
    const video = document.querySelector('#movie_player video');
    if (!video) return;
    _ytVideoHooked = true;

    // Ensure loop is off
    video.loop = false;

    // Track when the video ends (for history-interception window)
    video.addEventListener('ended', () => {
      _ytVideoEndedAt = Date.now();
      video.pause();
      video.loop = false;
      video.removeAttribute('loop');
      suppressYouTubeEndGrid();
    }, true);

    // Intercept play() to block replay after the video has finished
    const origPlay = video.play.bind(video);
    video.play = function () {
      if (video.ended || video.currentTime >= video.duration - 0.5) {
        return Promise.reject(new DOMException('Replay blocked', 'AbortError'));
      }
      return origPlay();
    };
  }

  // Shared history-interception state (also used by Bilibili below)
  let _lastUserClick = 0;

  (function _installSharedClickTracker() {
    document.addEventListener('click', () => { _lastUserClick = Date.now(); }, true);
    document.addEventListener('keydown', () => { _lastUserClick = Date.now(); }, true);
  })();

  // History API interception: block programmatic navigation shortly after
  // a video ends on either platform.  This catches playlist/collection
  // auto-advance that the toggle button can't control.
  (function _interceptHistory() {
    const _push = history.pushState;
    const _replace = history.replaceState;

    function blockIfAutoAdvance(method) {
      return function (state, title, url) {
        if (url) {
          const host = location.hostname;
          const isYT = host.includes('youtube.com');
          const isBili = host.includes('bilibili.com');
          const sinceEnded = isYT ? (Date.now() - _ytVideoEndedAt)
                                   : (Date.now() - (_biliLastVideoEnded || 0));
          const sinceClick = Date.now() - _lastUserClick;

          // Block if: video ended < 8s ago, no user click in 2.5s, and URL changed
          if (sinceEnded > 0 && sinceEnded < 8000 && sinceClick > 2500) {
            if (isYT) _ytVideoEndedAt = 0;
            return;
          }
        }
        return method.apply(this, arguments);
      };
    }

    history.pushState = blockIfAutoAdvance(_push);
    history.replaceState = blockIfAutoAdvance(_replace);
  })();

  // ── DOM utilities ────────────────────────────────────────────────────────

  function hideSelector(selector) {
    try {
      document.querySelectorAll(selector).forEach(el => {
        el.style.setProperty('display', 'none', 'important');
      });
    } catch (_) { /* ignore invalid selectors */ }
  }

  // ── Periodic end-screen scanner ──────────────────────────────────────────

  // display:none  — for end-screen containers (safe because they appear post-video)
  const HIDE_DISPLAY_SELECTORS = [
    '.html5-endscreen', '.ytp-endscreen-content',
    '.ytp-pause-overlay', '.ytp-pause-overlay-container',
    '.ytp-autonav-endscreen-countdown-overlay',
    '.ytp-autonav-endscreen-countdown-container',
    '.ytp-autonav-endscreen-overlay',
    '.ytp-autonav-endscreen-upnext-container',
    '.ytp-autonav-endscreen-upnext-alternative-header',
    '.ytp-autonav-endscreen-video-info',
    '.ytp-autonav-endscreen-button-container',
    '.ytp-autonav-endscreen-stay-button-container',
    '.ytp-autonav-endscreen',
    '.ytp-autonav-overlay',
    '.ytp-upnext',
    '.ytp-fullscreen-grid',
    '.ytp-fullscreen-grid-hover-overlay',
    '.ytp-fullscreen-grid-buttons-container',
    '.ytp-fullscreen-grid-main-content',
    '.ytp-fullscreen-grid-stills-container',
    '.ytp-modern-videowall-still',
    '.ytp-videowall-still',
    '.ytp-endscreen-previous',
    '.ytp-endscreen-next'
  ];

  // visibility:hidden — for info cards (keep layout to avoid JS crash / progress-bar freeze)
  const HIDE_VISIBILITY_SELECTORS = [
    '.ytp-ce-element', '.ytp-ce-shadow',
    '.ytp-cards-teaser', '.ytp-cards-button'
  ];

  function hideEndScreensInRoot(root) {
    for (const sel of HIDE_DISPLAY_SELECTORS) {
      try {
        root.querySelectorAll(sel).forEach(el => {
          el.style.setProperty('display', 'none', 'important');
        });
      } catch (_) { /* ignore */ }
    }
    for (const sel of HIDE_VISIBILITY_SELECTORS) {
      try {
        root.querySelectorAll(sel).forEach(el => {
          el.style.setProperty('visibility', 'hidden', 'important');
        });
      } catch (_) { /* ignore */ }
    }
  }

  let _lastTreeScan = 0;
  function scanAndHideEndScreens() {
    const now = Date.now();
    if (now - _lastTreeScan < 800) return; // every 800ms to fight inline !important
    _lastTreeScan = now;

    // Page-level DOM
    hideEndScreensInRoot(document);

    // Known shadow hosts — inject persistent CSS + direct DOM hiding
    for (const id of ['#movie_player', '#player']) {
      const host = document.querySelector(id);
      if (host && host.shadowRoot) {
        injectStyleIntoShadow(host.shadowRoot);
        hideEndScreensInRoot(host.shadowRoot);
      }
    }
    // ytd-player custom element (and any nested player inside it)
    const ytd = document.querySelector('ytd-player');
    if (ytd && ytd.shadowRoot) {
      injectStyleIntoShadow(ytd.shadowRoot);
      hideEndScreensInRoot(ytd.shadowRoot);
      for (const sel of ['#movie_player', '#player', '.html5-video-player']) {
        try {
          const inner = ytd.shadowRoot.querySelector(sel);
          if (inner && inner.shadowRoot) {
            injectStyleIntoShadow(inner.shadowRoot);
            hideEndScreensInRoot(inner.shadowRoot);
          }
        } catch (_) { /* ignore */ }
      }
    }

    // Set up a style-observer on the player to instantly re-hide end-screen
    // elements when YouTube sets an inline !important style to show them.
    suppressYouTubeEndGrid();
    _ensureEndscreenStyleObserver();
  }

  let _endscreenObserverInstalled = false;
  function _ensureEndscreenStyleObserver() {
    if (_endscreenObserverInstalled) return;
    const player = document.querySelector('#movie_player');
    if (!player) return;
    _endscreenObserverInstalled = true;

    const DISPLAY_HIDE_CLASSES = new Set([
      'html5-endscreen',
      'ytp-endscreen-content',
      'ytp-autonav-endscreen-countdown-overlay',
      'ytp-autonav-endscreen-countdown-container',
      'ytp-autonav-endscreen-overlay',
      'ytp-autonav-endscreen-upnext-container',
      'ytp-autonav-endscreen-upnext-alternative-header',
      'ytp-autonav-endscreen-video-info',
      'ytp-autonav-endscreen-button-container',
      'ytp-autonav-endscreen-stay-button-container',
      'ytp-autonav-overlay',
      'ytp-upnext',
      'ytp-fullscreen-grid',
      'ytp-fullscreen-grid-hover-overlay',
      'ytp-fullscreen-grid-buttons-container',
      'ytp-fullscreen-grid-main-content',
      'ytp-fullscreen-grid-stills-container',
      'ytp-modern-videowall-still',
      'ytp-videowall-still',
      'ytp-endscreen-previous',
      'ytp-endscreen-next'
    ]);
    const VISIBILITY_HIDE_CLASSES = new Set([
      'ytp-ce-element',
      'ytp-ce-shadow',
      'ytp-cards-teaser',
      'ytp-cards-button'
    ]);

    function applyEndscreenHide(el) {
      if (!el?.classList) return;
      // Never hide the player root. It can contain state classes such as
      // ytp-autonav-endscreen-cancelled-state during normal playback.
      if (el.classList.contains('html5-video-player')) return;

      for (const cls of DISPLAY_HIDE_CLASSES) {
        if (el.classList.contains(cls)) {
          el.style.setProperty('display', 'none', 'important');
          return;
        }
      }
      for (const cls of VISIBILITY_HIDE_CLASSES) {
        if (el.classList.contains(cls)) {
          el.style.setProperty('visibility', 'hidden', 'important');
          return;
        }
      }
    }

    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            applyEndscreenHide(node);
            // Also check children of added nodes
            try {
              node.querySelectorAll?.('*').forEach(child => {
                applyEndscreenHide(child);
              });
            } catch (_) { /* ignore */ }
          }
        } else if (m.type === 'attributes') {
          applyEndscreenHide(m.target);
        }
      }
    });

    // Watch for style changes AND class changes (YouTube may toggle visibility via classes)
    observer.observe(player, { childList: true, attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
  }

  // ── Recommendation hiding (page-level DOM only) ─────────────────────────

  function hideYouTubeRecommendations() {
    hideSelector('ytd-watch-next-secondary-results-renderer');
    hideSelector('ytm-item-section-renderer#related');
  }

  const BILI_NEUTRAL_SEARCH_PLACEHOLDER = '输入关键字搜索';
  const BILI_EMPTY_DEFAULT_WORD = Object.freeze({
    show: '',
    word: '',
    url: '',
    goto_type: 0,
    seid: ''
  });

  function setMaybeRef(target, key, value) {
    if (!target || !(key in target)) return false;
    try {
      const cur = target[key];
      if (cur && typeof cur === 'object' && 'value' in cur) {
        cur.value = value;
      } else {
        target[key] = value;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearBilibiliVueDefaultWord(root) {
    let el = root;
    for (let i = 0; i < 8 && el; i++) {
      const vue = el.__vueParentComponent || el.__vue__;
      if (vue) {
        const scopes = [vue.setupState, vue.ctx, vue.$data].filter(Boolean);
        for (const scope of scopes) {
          setMaybeRef(scope, 'defaultWord', { ...BILI_EMPTY_DEFAULT_WORD });
          setMaybeRef(scope, 'placeholder', BILI_NEUTRAL_SEARCH_PLACEHOLDER);
        }
      }
      el = el.parentElement;
    }
  }

  function clearBilibiliSearchPlaceholders() {
    document.querySelectorAll(
      '.nav-search-input, input.nav-search-input, .search-input-el, input.search-input-el'
    ).forEach(input => {
      const ph = (input.getAttribute('placeholder') || '').trim();
      if (ph && ph !== BILI_NEUTRAL_SEARCH_PLACEHOLDER) {
        input.setAttribute('placeholder', BILI_NEUTRAL_SEARCH_PLACEHOLDER);
        input.placeholder = BILI_NEUTRAL_SEARCH_PLACEHOLDER;
      }
      const title = (input.getAttribute('title') || '').trim();
      if (title && title !== BILI_NEUTRAL_SEARCH_PLACEHOLDER) {
        input.removeAttribute('title');
      }
      clearBilibiliVueDefaultWord(input);
    });

    document.querySelectorAll('#nav-searchform, .search-input-container, .center-search__bar')
      .forEach(clearBilibiliVueDefaultWord);
  }

  function getNearbyBilibiliSearchInput(fromEl) {
    if (!fromEl || !fromEl.closest) return document.querySelector('.nav-search-input, .search-input-el');
    const wrap = fromEl.closest(
      '#nav-searchform, .center-search__bar, .search-input-container, .nav-search-content, .search-input-wrap'
    );
    if (wrap) {
      return wrap.querySelector('.nav-search-input, .search-input-el, input[type="text"]') || null;
    }
    if (fromEl.matches && fromEl.matches('.nav-search-input, .search-input-el')) return fromEl;
    return document.querySelector('.nav-search-input, .search-input-el');
  }

  function isEmptyBilibiliSearchInput(input) {
    return !input || !(input.value || '').trim();
  }

  function blockEmptyBilibiliSearchEvent(e) {
    const input = getNearbyBilibiliSearchInput(e.target);
    if (!isEmptyBilibiliSearchInput(input)) return;
    // Empty submit would fall back to Vue defaultWord (trending promo keyword).
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
  }

  let _biliSearchBlockInstalled = false;
  function installBilibiliEmptySearchBlock() {
    if (_biliSearchBlockInstalled) return;
    _biliSearchBlockInstalled = true;

    document.addEventListener('submit', e => {
      const form = e.target;
      if (!form || !form.querySelector) return;
      if (!form.matches('#nav-searchform') && !form.querySelector('.nav-search-input, .search-input-el')) return;
      blockEmptyBilibiliSearchEvent(e);
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const t = e.target;
      if (!t || !t.matches) return;
      if (!t.matches('.nav-search-input, .search-input-el')) return;
      if (!isEmptyBilibiliSearchInput(t)) return;
      blockEmptyBilibiliSearchEvent(e);
    }, true);

    document.addEventListener('click', e => {
      const btn = e.target && e.target.closest && e.target.closest(
        '.nav-search-btn, .search-button, button.nav-search-btn'
      );
      if (!btn) return;
      const input = getNearbyBilibiliSearchInput(btn);
      if (!isEmptyBilibiliSearchInput(input)) return;
      blockEmptyBilibiliSearchEvent(e);
    }, true);
  }

  function hideBilibiliSearchTrending() {
    installBilibiliEmptySearchBlock();

    hideSelector('.search-panel .trending');
    hideSelector('.search-panel-popover .trending');
    hideSelector('.nav-search-panel .trending');
    hideSelector('.search-panel .trendings-double');
    hideSelector('.search-panel .trending-item');

    // Text fallback if class names change
    document.querySelectorAll('.search-panel .title, .search-panel-popover .title').forEach(el => {
      const t = (el.textContent || '').replace(/\s+/g, '');
      if (t === 'bilibili热搜' || t === '热搜') {
        const block = el.closest('.trending') || el.parentElement;
        if (block) hideElement(block);
      }
    });

    clearBilibiliSearchPlaceholders();
  }

  // Install as soon as this declaration is evaluated.
  installBilibiliEmptySearchBlock();

  function hideBilibiliRecommendations() {
    hideSelector('#reco_list');
    hideSelector('.recommend-list-v1');
    hideSelector('.video-page-special');
    hideSelector('.related-video');
    hideSelector('.rec-list');
    hideSelector('.rec-list-wrap');
    hideSelector('.video-sections');
    hideSelector('#right_panel_wrapper .related-video-panel');
    hideSelector('.bpx-player-ending-content');
    hideSelector('.bpx-player-ending-related');
    hideSelector('.bpx-player-ending-panel');
    hideSelector('.bpx-player-ending-cover');
    hideSelector('.bilibili-player-ending-content');
    hideSelector('.bilibili-player-ending-related');
    hideSelector('.popular-video-container');
    hideSelector('#popular-video');
    hideSelector('.right-container .pop-video');
    hideBilibiliSearchTrending();
  }

  // ── Zhihu recommendation / hot-list hiding ──────────────────────────────

  function hideElement(el) {
    if (!el || el.nodeType !== 1) return;
    el.style.setProperty('display', 'none', 'important');
  }

  function hideClosestBlock(el, maxDepth = 8) {
    let cur = el;
    for (let i = 0; i < maxDepth && cur && cur !== document.body; i++) {
      const parent = cur.parentElement;
      if (!parent) break;
      // Prefer a card-sized ancestor (not the whole page/main).
      const childCount = parent.children.length;
      if (
        childCount >= 2 &&
        childCount <= 12 &&
        parent !== document.body &&
        parent !== document.documentElement &&
        !(parent.matches && parent.matches('main, #root, body, html'))
      ) {
        hideElement(parent);
        return parent;
      }
      cur = parent;
    }
    hideElement(el);
    return el;
  }

  function findElementsByExactText(text) {
    const out = [];
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      // Prefer leaf-ish nodes whose own text matches (ignore deep descendants).
      if (node.children.length > 6) continue;
      const own = [...node.childNodes]
        .filter(n => n.nodeType === 3)
        .map(n => n.textContent.trim())
        .join('');
      const compact = (own || (node.children.length === 0 ? (node.textContent || '').trim() : '')).replace(/\s+/g, '');
      if (compact === text.replace(/\s+/g, '')) out.push(node);
    }
    return out;
  }

  function findElementsContainingText(substr, maxTextLen = 80) {
    const out = [];
    const needle = substr.replace(/\s+/g, '');
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.children.length > 4) continue;
      const t = (node.textContent || '').replace(/\s+/g, '');
      if (!t || t.length > maxTextLen) continue;
      if (t.includes(needle)) out.push(node);
    }
    return out;
  }

  function hideZhihuNavItems() {
    document.querySelectorAll('header a, .AppHeader a, [role="banner"] a').forEach(a => {
      const t = (a.textContent || '').replace(/\s+/g, '').trim();
      if (t === '推荐' || t === '热榜') hideElement(a);
    });
  }

  function nukeZhihuHotSearch() {
    injectStyle();
    const roots = new Set();

    const isSafeHotSearchRoot = el => {
      if (!el || el === document.body || el === document.documentElement) return false;
      // Never hide the whole side column — it also hosts author cards.
      if (el.classList && (
        el.classList.contains('Question-sideColumn') ||
        el.classList.contains('Answer-sideColumn') ||
        el.classList.contains('App-main')
      )) return false;
      return true;
    };

    document.querySelectorAll('.HotSearchCard').forEach(root => {
      roots.add(root);
      // Only hide the immediate wrapper if it solely wraps this card.
      const parent = root.parentElement;
      if (
        parent &&
        isSafeHotSearchRoot(parent) &&
        parent.children.length === 1 &&
        !parent.classList.contains('Question-sideColumn')
      ) {
        roots.add(parent);
      }
      const sticky = root.closest('[data-smart-sticky-anchor]');
      if (sticky && isSafeHotSearchRoot(sticky)) roots.add(sticky);
    });

    // Title / refresh-button fallbacks when class names hash away
    findElementsByExactText('大家都在搜').forEach(el => {
      const card = el.closest('.HotSearchCard') || hideClosestBlock(el, 4);
      if (card && isSafeHotSearchRoot(card)) roots.add(card);
    });
    document.querySelectorAll('button').forEach(btn => {
      if ((btn.textContent || '').replace(/\s+/g, '') !== '换一换') return;
      const card = btn.closest('.HotSearchCard');
      if (card) roots.add(card);
    });

    roots.forEach(el => {
      if (!isSafeHotSearchRoot(el)) return;
      el.setAttribute('data-anti-recommend-hidden', '1');
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
      el.style.setProperty('height', '0', 'important');
      el.style.setProperty('max-height', '0', 'important');
      el.style.setProperty('overflow', 'hidden', 'important');
      el.style.setProperty('margin', '0', 'important');
      el.style.setProperty('padding', '0', 'important');
    });
  }

  function hideZhihuHotAndTopics() {
    nukeZhihuHotSearch();
    hideSelector('.Post-topics');
    hideSelector('.Post-Topics');
    hideSelector('.Post-topicsAndReviewer');
    hideSelector('.TopicList');
    hideSelector('.QuestionHeader-topics');
    hideSelector('.QuestionTopic');
    hideSelector('.Tag.Topic');
    hideSelector('a.TopicLink');
    hideSelector('.Recommendations-Main');
    hideSelector('.Recommendations-footer');
    hideSelector('.Post-RelatedReadings');
    hideSelector('[class*="RelatedReadings"]');
    hideSelector('.HotList');
    hideSelector('.HotList-list');
    hideSelector('.SimilarQuestions');
    hideSelector('[class*="SimilarQuestions"]');
    hideSelector('.Card:has(.SimilarQuestions-title)');

    // Text fallbacks for hashed/class-unstable blocks
    findElementsByExactText('推荐阅读').forEach(el => hideClosestBlock(el, 8));
    findElementsByExactText('相关问题').forEach(el => {
      const card = el.closest('.Card, [class*="SimilarQuestions"]');
      if (card) hideElement(card);
      else hideClosestBlock(el, 6);
    });
  }

  function hideZhihuZhidaExtras() {
    // Bottom discovery: 推荐知识库 + 想了解点什么?
    const kbTitles = findElementsByExactText('推荐知识库');
    const askTitles = findElementsByExactText('想了解点什么?')
      .concat(findElementsByExactText('想了解点什么？'));

    [...kbTitles, ...askTitles].forEach(el => hideClosestBlock(el, 10));

    // If both titles share a common ancestor, hide that shared section once.
    if (kbTitles[0] && askTitles[0]) {
      let a = kbTitles[0];
      const bSet = new Set();
      let b = askTitles[0];
      for (let i = 0; i < 12 && b; i++) {
        bSet.add(b);
        b = b.parentElement;
      }
      for (let i = 0; i < 12 && a; i++) {
        if (bSet.has(a) && a !== document.body && a !== document.documentElement) {
          hideElement(a);
          break;
        }
        a = a.parentElement;
      }
    }

    // Sidebar promo chip / history entry
    findElementsContainingText('Zhihu CLI', 60).forEach(el => {
      const row = el.closest('a, li, button, [role="listitem"]') || el;
      hideElement(row);
    });
  }

  function hideZhihuRecommendations() {
    hideZhihuNavItems();
    hideZhihuHotAndTopics();
    if (location.hostname.includes('zhida.zhihu.com')) {
      hideZhihuZhidaExtras();
    }
  }

  // ── Autoplay prevention ─────────────────────────────────────────────────

  function isElementOn(el) {
    if (!el || el.disabled) return false;
    try {
      const cls = (typeof el.className === 'string') ? el.className : '';
      return (
        el.getAttribute('aria-pressed') === 'true' ||
        el.getAttribute('aria-checked') === 'true' ||
        el.hasAttribute('checked') ||
        el.hasAttribute('active') ||
        cls.includes('active') ||
        cls.includes('on') && !cls.includes('off') ||
        (el.tagName === 'INPUT' && el.type === 'checkbox' && el.checked)
      );
    } catch (_) { return false; }
  }

  function tryToggleOff(el) {
    if (isElementOn(el)) {
      try { el.click(); } catch (_) { /* ignore */ }
      return true;
    }
    return false;
  }

  function scanAndDisable(nodeList, keywordRegex) {
    let clicked = false;
    for (const el of nodeList) {
      const haystack = [
        el.getAttribute('aria-label') || '',
        el.getAttribute('data-tooltip-text') || '',
        el.getAttribute('title') || '',
        el.getAttribute('data-name') || '',
        el.getAttribute('data-title') || '',
        (el.textContent || '').slice(0, 80)
      ].join(' ');
      if (keywordRegex.test(haystack)) {
        clicked = tryToggleOff(el) || clicked;
      }
    }
    return clicked;
  }

  const AUTOPLAY_RE = /autoplay|自动播放|自动连播|auto.play|auto_play/i;

  function disableYouTubeAutoplay() {
    // YouTube autoplay toggle: <button class="ytp-button ytp-autonav-toggle">
    // Instead of matching every language's "on" text, we check whether the
    // aria-label looks like it's in the OFF state.  If NOT, it must be ON
    // and we click to disable it.
    const OFF_RE = /\b(off|关闭|關閉|désactivé|desactivado|disattivato|desativado|ausgeschaltet|aus\b|выключен|отключен)/i;
    const btn = document.querySelector('button.ytp-autonav-toggle');
    if (btn && !OFF_RE.test(btn.getAttribute('aria-label') || '')) {
      btn.click();
      return true;
    }
    return false;
  }

  const BILI_AUTOPLAY_RE = /autoplay|自动播放|连播|auto.play|playmode|play_mode|order/i;

  function disableBilibiliAutoplay() {
    let clicked = false;

    const selectors = [
      // Player controls
      '.bpx-player-ctrl-playmode',
      '.bpx-player-ctrl-btn',
      '.bpx-player-dpl-toggle',
      '.bpx-player-ctrl-setting-item',
      '.bpx-player-video-info-playmode',
      'button[data-name*="autoplay" i]',
      'button[data-name*="playmode" i]',
      'button[data-name*="order" i]',
      'div[data-name*="autoplay" i]',
      // Player area — broad
      '#bilibili-player button',
      '#bilibili-player [role="switch"]',
      '#playerWrap button',
      '#playerWrap [role="switch"]',
      '.bpx-player-container button',
      '.bpx-player-container [role="switch"]',
      '.bpx-player-primary-area button',
      // Playlist / collection panel
      '.bpx-player-dpl-panel button',
      '.bpx-player-dpl-panel [role="switch"]',
      '.player-auxiliary-playlist button',
      '.base-player-auxiliary-playlist button',
      '.bpx-player-video-info button',
      '.bpx-player-ending-functions button',
      // Universal search
      '.bpx-player-video-info-title button',
      '#multi_page [role="switch"]',
      '.video-pods button',
      '.video-pods [role="switch"]',
    ];

    for (const sel of selectors) {
      try {
        clicked = scanAndDisable(document.querySelectorAll(sel), BILI_AUTOPLAY_RE) || clicked;
      } catch (_) { /* ignore */ }
    }

    return clicked;
  }

  // ── Bilibili autoplay toggle ────────────────────────────────────────────
  //
  // Bilibili has an "自动开播" (auto-play) checkbox inside the player's
  // settings menu.  The element always exists in the DOM (even when the
  // menu is closed), so we can directly uncheck it.
  // For collection videos there may also be a "自动连播" toggle; we target
  // all autoplay-related switches.

  function disableBilibiliAutoplayToggle() {
    let unchecked = false;

    // 1) "自动开播" checkbox inside the player settings menu
    const settingsCheckbox = document.querySelector(
      'input.bui-switch-input[aria-label*="自动开播"]'
    );
    if (settingsCheckbox && settingsCheckbox.checked) {
      // A real click updates the player store; assigning .checked only changes
      // the DOM property and Bilibili may immediately restore it.
      settingsCheckbox.click();
      unchecked = true;
    }

    // 2) "自动连播" toggle in the right-side recommendation/playlist panel.
    //    Current structure is .continuous-btn > .switch-btn.on; retain the
    //    older .auto-play ancestor variant for compatibility.
    const switchBtn = document.querySelector(
      '.continuous-btn .switch-btn.on, .auto-play .switch-btn.on'
    );
    if (switchBtn) {
      const btn = switchBtn.closest('.continuous-btn');
      if (btn) {
        btn.click();
        unchecked = true;
      }
    }

    // 3) Player setting "播放方式": force "播完暂停" instead of "自动切集".
    //    This is a separate state from the right-side autoplay switch.
    const pauseAfterPlaying = document.querySelector(
      '.bpx-player-ctrl-setting-handoff-content input.bui-radio-input[value="2"]'
    );
    if (pauseAfterPlaying && !pauseAfterPlaying.checked) {
      pauseAfterPlaying.click();
      unchecked = true;
    }

    return unchecked;
  }

  // ── Bilibili video-ended tracking (for shared history interception) ─────

  let _biliLastVideoEnded = 0;

  function _hookBiliVideoEvent() {
    const video = document.querySelector('#bilibili-player video, .bpx-player-video-wrap video');
    if (!video || video.dataset.antiRecHooked) return;
    video.dataset.antiRecHooked = '1';
    video.addEventListener('ended', () => {
      _biliLastVideoEnded = Date.now();
    }, true);
  }

  // ── Scheduler ────────────────────────────────────────────────────────────

  let _lastAutoplayDisable = 0;
  const AUTOPLAY_COOLDOWN = 2000;

  function periodicTasks() {
    const now = Date.now();
    const host = location.hostname;
    const isYT = host.includes('youtube.com');
    const isBili = host.includes('bilibili.com');
    const isZhihu = host.includes('zhihu.com');

    if ((isBili || isZhihu) && maybeRedirectAwayFromSuperSearch()) return;

    // End-screen scan (own throttle)
    if (isYT) {
      if (maybeRedirectAwayFromSuperSearch()) return;
      scanAndHideEndScreens();
      preventYouTubeReplay();
    }

    if (isZhihu) hideZhihuRecommendations();

    // Autoplay toggle
    if (now - _lastAutoplayDisable >= AUTOPLAY_COOLDOWN) {
      _lastAutoplayDisable = now;
      if (isYT) disableYouTubeAutoplay();
      if (isBili) {
        disableBilibiliAutoplayToggle();  // primary: uncheck toggles
        disableBilibiliAutoplay();        // fallback: keyword scan
        _hookBiliVideoEvent();
      }
    }
  }

  function schedulePeriodic() {
    periodicTasks();

    // Early shadow-DOM injection attempts (unthrottled, before the 2s scan interval)
    [300, 800, 1600, 3000, 6000].forEach(delay => {
      setTimeout(() => {
        const host = location.hostname;
        if (host.includes('youtube.com')) scanAndHideEndScreens();
        if (
          host.includes('youtube.com') ||
          host.includes('bilibili.com') ||
          host.includes('zhihu.com')
        ) {
          periodicTasks();
        }
      }, delay);
    });
  }

  // ── MutationObserver ─────────────────────────────────────────────────────

  let _lastMutation = 0;

  function handleMutations() {
    const now = Date.now();
    if (now - _lastMutation < 250) return;
    _lastMutation = now;

    const host = location.hostname;
    if (host.includes('youtube.com')) {
      if (maybeRedirectAwayFromSuperSearch()) return;
      hideYouTubeRecommendations();
    } else if (host.includes('bilibili.com')) {
      if (maybeRedirectAwayFromSuperSearch()) return;
      hideBilibiliRecommendations();
    } else if (host.includes('zhihu.com')) {
      if (maybeRedirectAwayFromSuperSearch()) return;
      hideZhihuRecommendations();
    }
  }

  // ── Boot ─────────────────────────────────────────────────────────────────

  function startObserver() {
    handleMutations();
    schedulePeriodic();

    const observer = new MutationObserver(() => { handleMutations(); });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.body) {
    startObserver();
  } else {
    const bodyWatcher = new MutationObserver(() => {
      if (document.body) {
        bodyWatcher.disconnect();
        startObserver();
      }
    });
    bodyWatcher.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
