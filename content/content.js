(function (ns) {
  'use strict';

  const PREFIX_TIMEOUT_MS = 1200;
  const HUD_FLASH_MS = 1400;

  const NON_TEXT_INPUT_TYPES = new Set([
    'button',
    'submit',
    'reset',
    'checkbox',
    'radio',
    'image',
    'file',
    'range',
    'color'
  ]);

  const Defaults = ns.Defaults;
  const Keybinds = ns.Keybinds;
  const Settings = ns.Settings;
  const UI = ns.UI;
  const Scroll = ns.Scroll;
  const Hints = ns.Hints;
  const Search = ns.Search;

  let settings = Defaults.createDefaultSettings();
  let matcher = Keybinds.createMatcher(settings.keybinds);

  let mode = 'NORMAL';
  let keyBuffer = [];
  let prefixTimer = null;
  let hudFlashTimer = null;

  let hintMode = null;
  let hintItems = [];
  let hintBuffer = '';

  function clearPrefixTimer() {
    if (prefixTimer !== null) {
      window.clearTimeout(prefixTimer);
      prefixTimer = null;
    }
  }

  function clearHudFlashTimer() {
    if (hudFlashTimer !== null) {
      window.clearTimeout(hudFlashTimer);
      hudFlashTimer = null;
    }
  }

  function flashHud(text) {
    clearHudFlashTimer();
    UI.showHud(text);
    hudFlashTimer = window.setTimeout(function () {
      hudFlashTimer = null;
      if (mode === 'NORMAL' && keyBuffer.length === 0) {
        UI.hideHud();
      }
    }, HUD_FLASH_MS);
  }

  function resetKeyBuffer(hideHudIfNormal) {
    clearPrefixTimer();
    keyBuffer = [];
    if (hideHudIfNormal && mode === 'NORMAL' && hudFlashTimer === null) {
      UI.hideHud();
    }
  }

  function getDeepActiveElement() {
    let active = document.activeElement;
    while (active && active.shadowRoot && active.shadowRoot.activeElement) {
      active = active.shadowRoot.activeElement;
    }
    return active;
  }

  function isEditable(el) {
    if (!el || !el.tagName) {
      return false;
    }
    const tag = el.tagName.toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    if (el.isContentEditable) {
      return true;
    }
    if (tag === 'INPUT') {
      const type = (el.type || 'text').toLowerCase();
      return !NON_TEXT_INPUT_TYPES.has(type);
    }
    return false;
  }

  function enterNormalMode() {
    mode = 'NORMAL';
    clearHudFlashTimer();
    resetKeyBuffer(false);
    hintMode = null;
    hintItems = [];
    hintBuffer = '';
    UI.clearHints();
    UI.closeSearchBar();
    UI.closeTabSwitcher();
    UI.hideHud();
  }

  function exitHintMode() {
    mode = 'NORMAL';
    hintMode = null;
    hintItems = [];
    hintBuffer = '';
    UI.clearHints();
    UI.hideHud();
  }

  function enterHintMode(nextHintMode) {
    resetKeyBuffer(false);
    const items = Hints.collectHints(nextHintMode);
    if (items.length === 0) {
      flashHud('No links found');
      return;
    }
    mode = 'HINT';
    hintMode = nextHintMode;
    hintItems = items;
    hintBuffer = '';
    UI.renderHints(hintItems, '');
    UI.showHud(hintMode === 'click' ? '-- HINT --' : '-- HINT TAB --');
  }

  function handleHintKey(event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (event.key === 'Escape') {
      exitHintMode();
      return;
    }

    if (event.key === 'Backspace') {
      if (hintBuffer.length === 0) {
        exitHintMode();
        return;
      }
      hintBuffer = hintBuffer.slice(0, -1);
      UI.renderHints(hintItems, hintBuffer);
      UI.showHud(hintBuffer.length > 0 ? hintBuffer.toUpperCase() : '-- HINT --');
      return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) {
      exitHintMode();
      return;
    }

    const ch = event.key.toLowerCase();
    if (!Defaults.HINT_CHARS.includes(ch)) {
      exitHintMode();
      return;
    }

    hintBuffer += ch;
    const matches = hintItems.filter(function (item) {
      return item.code.startsWith(hintBuffer);
    });

    if (matches.length === 0) {
      exitHintMode();
      return;
    }

    const exact = matches.find(function (item) {
      return item.code === hintBuffer;
    });

    if (exact && matches.length === 1) {
      const targetElement = exact.element;
      const targetMode = hintMode;
      exitHintMode();
      Hints.activate(targetElement, targetMode);
      return;
    }

    UI.renderHints(hintItems, hintBuffer);
    UI.showHud(hintBuffer.toUpperCase());
  }

  function openSearchMode() {
    resetKeyBuffer(false);
    clearHudFlashTimer();
    UI.hideHud();
    mode = 'SEARCH';

    const initial = Search.getLastQuery();
    UI.openSearchBar({
      initialQuery: initial,
      onInput: function (query) {
        const status = Search.search(query, { selectActive: false });
        UI.updateSearchCount(status.current, status.total);
      },
      onSubmit: function (query) {
        const status = Search.search(query, { selectActive: false });
        UI.closeSearchBar();
        mode = 'NORMAL';
        if (query.length === 0) {
          Search.clear();
          return;
        }
        const committed = Search.commit();
        flashHud(committed.total > 0 ? committed.current + ' / ' + committed.total : 'No matches');
      },
      onCancel: function () {
        Search.clear();
        enterNormalMode();
      }
    });

    if (initial.length > 0) {
      const status = Search.search(initial, { selectActive: false });
      UI.updateSearchCount(status.current, status.total);
    }
  }

  async function openTabSwitcherMode() {
    resetKeyBuffer(false);
    clearHudFlashTimer();
    UI.hideHud();

    let response;
    try {
      response = await browser.runtime.sendMessage({ type: 'tabs:list' });
    } catch (_err) {
      flashHud('Failed to load tabs');
      return;
    }

    if (!response || !response.ok || !Array.isArray(response.tabs)) {
      flashHud('Failed to load tabs');
      return;
    }

    mode = 'TAB_SWITCHER';
    UI.openTabSwitcher({
      tabs: response.tabs,
      onSelect: function (tabId) {
        enterNormalMode();
        browser.runtime.sendMessage({ type: 'tabs:activate', tabId: tabId });
      },
      onCancel: function () {
        enterNormalMode();
      }
    });
  }

  function executeAction(actionId) {
    const step = settings.scrollStep;
    const smooth = settings.smoothScroll;

    switch (actionId) {
      case 'hintClick':
        enterHintMode('click');
        break;
      case 'hintNewTabBg':
        enterHintMode('newTabBg');
        break;
      case 'hintNewTabFg':
        enterHintMode('newTabFg');
        break;
      case 'scrollDown':
        Scroll.scrollBy(0, step, smooth);
        break;
      case 'scrollUp':
        Scroll.scrollBy(0, -step, smooth);
        break;
      case 'scrollLeft':
        Scroll.scrollBy(-step, 0, smooth);
        break;
      case 'scrollRight':
        Scroll.scrollBy(step, 0, smooth);
        break;
      case 'scrollHalfDown':
        Scroll.scrollHalfPage(1, smooth);
        break;
      case 'scrollHalfUp':
        Scroll.scrollHalfPage(-1, smooth);
        break;
      case 'scrollTop':
        Scroll.scrollToEdge('top', smooth);
        break;
      case 'scrollBottom':
        Scroll.scrollToEdge('bottom', smooth);
        break;
      case 'tabPrev':
        browser.runtime.sendMessage({ type: 'tab:prev' });
        break;
      case 'tabNext':
        browser.runtime.sendMessage({ type: 'tab:next' });
        break;
      case 'tabClose':
        browser.runtime.sendMessage({ type: 'tab:close' });
        break;
      case 'tabRestore':
        browser.runtime.sendMessage({ type: 'tab:restore' });
        break;
      case 'tabNew':
        browser.runtime.sendMessage({ type: 'tab:new' });
        break;
      case 'tabSwitcher':
        openTabSwitcherMode();
        break;
      case 'historyBack':
        window.history.back();
        break;
      case 'historyForward':
        window.history.forward();
        break;
      case 'reload':
        window.location.reload();
        break;
      case 'insertMode':
        clearHudFlashTimer();
        mode = 'INSERT';
        UI.showHud('-- INSERT --');
        break;
      case 'searchStart':
        openSearchMode();
        break;
      case 'searchNext': {
        const nextStatus = Search.next();
        flashHud(nextStatus.total > 0 ? nextStatus.current + ' / ' + nextStatus.total : 'No matches');
        break;
      }
      case 'searchPrev': {
        const prevStatus = Search.prev();
        flashHud(prevStatus.total > 0 ? prevStatus.current + ' / ' + prevStatus.total : 'No matches');
        break;
      }
      default:
        break;
    }
  }

  function handleNormalKey(event) {
    const token = Keybinds.eventToToken(event);
    if (!token) {
      return;
    }

    if (token === '<Escape>') {
      if (keyBuffer.length > 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
        resetKeyBuffer(true);
      }
      return;
    }

    keyBuffer.push(token);
    let result = matcher.match(keyBuffer);

    if (result.status === 'none' && keyBuffer.length > 1) {
      keyBuffer = [token];
      result = matcher.match(keyBuffer);
    }

    if (result.status === 'exact') {
      event.preventDefault();
      event.stopImmediatePropagation();
      resetKeyBuffer(true);
      executeAction(result.actionId);
      return;
    }

    if (result.status === 'prefix') {
      event.preventDefault();
      event.stopImmediatePropagation();
      clearHudFlashTimer();
      clearPrefixTimer();
      UI.showHud(Keybinds.formatSequence(keyBuffer));
      prefixTimer = window.setTimeout(function () {
        resetKeyBuffer(true);
      }, PREFIX_TIMEOUT_MS);
      return;
    }

    resetKeyBuffer(true);
  }

  function onKeyDown(event) {
    if (!event.isTrusted || event.isComposing) {
      return;
    }
    if (UI.isEventFromUi(event)) {
      return;
    }

    if (mode === 'HINT') {
      handleHintKey(event);
      return;
    }

    if (mode === 'INSERT') {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        enterNormalMode();
      }
      return;
    }

    if (mode === 'SEARCH') {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        Search.clear();
        enterNormalMode();
      }
      return;
    }

    if (mode === 'TAB_SWITCHER') {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        enterNormalMode();
      }
      return;
    }

    const activeEl = getDeepActiveElement();
    if (isEditable(activeEl)) {
      if (event.key === 'Escape' && typeof activeEl.blur === 'function') {
        event.preventDefault();
        event.stopImmediatePropagation();
        activeEl.blur();
      }
      return;
    }

    handleNormalKey(event);
  }

  function applySettings(nextSettings) {
    settings = Settings.normalizeStoredSettings(nextSettings);
    matcher = Keybinds.createMatcher(settings.keybinds);
    resetKeyBuffer(true);
  }

  function dismissHintsOnLayoutChange() {
    if (mode === 'HINT') {
      exitHintMode();
    }
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('scroll', dismissHintsOnLayoutChange, { passive: true, capture: true });
  window.addEventListener('resize', dismissHintsOnLayoutChange, { passive: true });
  window.addEventListener('blur', dismissHintsOnLayoutChange);

  Settings.loadSettings().then(applySettings).catch(function () {
    // Keep defaults if storage cannot be read.
  });

  if (typeof browser !== 'undefined' && browser.storage && browser.storage.onChanged) {
    browser.storage.onChanged.addListener(function (changes, areaName) {
      if (areaName !== 'local' || !changes[Settings.STORAGE_KEY]) {
        return;
      }
      applySettings(changes[Settings.STORAGE_KEY].newValue);
    });
  }
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
