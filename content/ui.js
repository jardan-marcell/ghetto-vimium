(function (ns) {
  'use strict';

  const UI_CSS = [
    ':host {',
    '  all: initial;',
    '}',
    '.gv-root {',
    '  all: initial;',
    '  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
    '  font-size: 13px;',
    '  line-height: 1.4;',
    '  --gv-bg: #ffffff;',
    '  --gv-bg-muted: #f4f4f5;',
    '  --gv-fg: #18181b;',
    '  --gv-fg-muted: #52525b;',
    '  --gv-border: #d4d4d8;',
    '  --gv-accent: #2563eb;',
    '  --gv-accent-bg: #eff6ff;',
    '  --gv-hint-bg: #18181b;',
    '  --gv-hint-fg: #fafafa;',
    '  --gv-hint-border: #3f3f46;',
    '  --gv-hint-matched: #93c5fd;',
    '  --gv-backdrop: rgba(15, 23, 42, 0.35);',
    '  --gv-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);',
    '}',
    '@media (prefers-color-scheme: dark) {',
    '  .gv-root {',
    '    --gv-bg: #18181b;',
    '    --gv-bg-muted: #27272a;',
    '    --gv-fg: #f4f4f5;',
    '    --gv-fg-muted: #a1a1aa;',
    '    --gv-border: #3f3f46;',
    '    --gv-accent: #60a5fa;',
    '    --gv-accent-bg: #1e293b;',
    '    --gv-hint-bg: #f4f4f5;',
    '    --gv-hint-fg: #18181b;',
    '    --gv-hint-border: #d4d4d8;',
    '    --gv-hint-matched: #2563eb;',
    '    --gv-backdrop: rgba(0, 0, 0, 0.55);',
    '    --gv-shadow: 0 10px 32px rgba(0, 0, 0, 0.55);',
    '  }',
    '}',
    '.gv-hints-layer {',
    '  position: fixed;',
    '  inset: 0;',
    '  pointer-events: none;',
    '  z-index: 2147483645;',
    '}',
    '.gv-hint {',
    '  position: fixed;',
    '  box-sizing: border-box;',
    '  padding: 1px 5px;',
    '  border-radius: 4px;',
    '  background: var(--gv-hint-bg);',
    '  color: var(--gv-hint-fg);',
    '  border: 1px solid var(--gv-hint-border);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-size: 11px;',
    '  font-weight: 700;',
    '  letter-spacing: 0.04em;',
    '  line-height: 1.35;',
    '  text-transform: uppercase;',
    '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);',
    '  white-space: nowrap;',
    '  pointer-events: none;',
    '}',
    '.gv-hint-matched {',
    '  color: var(--gv-hint-matched);',
    '}',
    '.gv-hud {',
    '  position: fixed;',
    '  right: 14px;',
    '  bottom: 14px;',
    '  z-index: 2147483646;',
    '  padding: 5px 10px;',
    '  border-radius: 6px;',
    '  background: var(--gv-bg);',
    '  color: var(--gv-fg);',
    '  border: 1px solid var(--gv-border);',
    '  box-shadow: var(--gv-shadow);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-size: 12px;',
    '  font-weight: 600;',
    '  pointer-events: none;',
    '}',
    '.gv-hud[hidden] {',
    '  display: none;',
    '}',
    '.gv-search-bar {',
    '  position: fixed;',
    '  right: 14px;',
    '  bottom: 14px;',
    '  z-index: 2147483647;',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '  padding: 5px 10px;',
    '  border-radius: 8px;',
    '  background: var(--gv-bg);',
    '  color: var(--gv-fg);',
    '  border: 1px solid var(--gv-border);',
    '  box-shadow: var(--gv-shadow);',
    '}',
    '.gv-search-prefix {',
    '  color: var(--gv-accent);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-weight: 700;',
    '}',
    '.gv-search-input {',
    '  all: unset;',
    '  width: 220px;',
    '  color: var(--gv-fg);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-size: 13px;',
    '  line-height: 1.4;',
    '}',
    '.gv-search-count {',
    '  color: var(--gv-fg-muted);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-size: 11px;',
    '  min-width: 46px;',
    '  text-align: right;',
    '}',
    '.gv-switcher-backdrop {',
    '  position: fixed;',
    '  inset: 0;',
    '  z-index: 2147483647;',
    '  display: flex;',
    '  align-items: flex-start;',
    '  justify-content: center;',
    '  padding-top: 12vh;',
    '  background: var(--gv-backdrop);',
    '}',
    '.gv-switcher-modal {',
    '  width: min(640px, 90vw);',
    '  max-height: 70vh;',
    '  display: flex;',
    '  flex-direction: column;',
    '  overflow: hidden;',
    '  border-radius: 10px;',
    '  background: var(--gv-bg);',
    '  color: var(--gv-fg);',
    '  border: 1px solid var(--gv-border);',
    '  box-shadow: var(--gv-shadow);',
    '}',
    '.gv-switcher-header {',
    '  padding: 10px 14px;',
    '  border-bottom: 1px solid var(--gv-border);',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '}',
    '.gv-switcher-input {',
    '  all: unset;',
    '  flex: 1;',
    '  color: var(--gv-fg);',
    '  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
    '  font-size: 14px;',
    '  line-height: 1.5;',
    '}',
    '.gv-switcher-input::placeholder {',
    '  color: var(--gv-fg-muted);',
    '}',
    '.gv-switcher-list {',
    '  overflow-y: auto;',
    '  padding: 6px;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 2px;',
    '}',
    '.gv-switcher-item {',
    '  padding: 8px 10px;',
    '  border-radius: 6px;',
    '  cursor: pointer;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 2px;',
    '}',
    '.gv-switcher-item-selected {',
    '  background: var(--gv-accent-bg);',
    '  outline: 1px solid var(--gv-accent);',
    '}',
    '.gv-switcher-title-row {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '  min-width: 0;',
    '}',
    '.gv-switcher-title {',
    '  font-size: 13px;',
    '  font-weight: 600;',
    '  color: var(--gv-fg);',
    '  overflow: hidden;',
    '  text-overflow: ellipsis;',
    '  white-space: nowrap;',
    '}',
    '.gv-switcher-badge {',
    '  flex-shrink: 0;',
    '  padding: 0 5px;',
    '  border-radius: 4px;',
    '  font-size: 10px;',
    '  font-weight: 600;',
    '  background: var(--gv-bg-muted);',
    '  color: var(--gv-fg-muted);',
    '  border: 1px solid var(--gv-border);',
    '}',
    '.gv-switcher-url {',
    '  font-size: 11px;',
    '  color: var(--gv-fg-muted);',
    '  overflow: hidden;',
    '  text-overflow: ellipsis;',
    '  white-space: nowrap;',
    '}',
    '.gv-switcher-empty {',
    '  padding: 18px 12px;',
    '  text-align: center;',
    '  color: var(--gv-fg-muted);',
    '  font-size: 13px;',
    '}'
  ].join('\n');

  let host = null;
  let shadow = null;
  let root = null;
  let hintsLayer = null;
  let hudEl = null;
  let searchBarEl = null;
  let searchCountEl = null;
  let switcherBackdropEl = null;

  function ensureMounted() {
    if (host && host.isConnected) {
      return true;
    }
    if (!document.documentElement) {
      return false;
    }

    host = document.createElement('div');
    host.setAttribute('data-ghetto-vimium', '');
    shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = UI_CSS;

    root = document.createElement('div');
    root.className = 'gv-root';

    hintsLayer = document.createElement('div');
    hintsLayer.className = 'gv-hints-layer';

    hudEl = document.createElement('div');
    hudEl.className = 'gv-hud';
    hudEl.hidden = true;

    root.appendChild(hintsLayer);
    root.appendChild(hudEl);
    shadow.appendChild(style);
    shadow.appendChild(root);
    document.documentElement.appendChild(host);
    return true;
  }

  function clearChildren(el) {
    if (!el) {
      return;
    }
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function renderHints(items, typedPrefix) {
    if (!ensureMounted()) {
      return;
    }
    clearChildren(hintsLayer);
    const prefix = typeof typedPrefix === 'string' ? typedPrefix : '';
    const fragment = document.createDocumentFragment();
    const maxW = Math.max(0, window.innerWidth - 28);
    const maxH = Math.max(0, window.innerHeight - 20);

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item.code.startsWith(prefix)) {
        continue;
      }

      const badge = document.createElement('div');
      badge.className = 'gv-hint';
      const left = Math.min(Math.max(2, Math.round(item.rect.left)), maxW);
      const top = Math.min(Math.max(2, Math.round(item.rect.top)), maxH);
      badge.style.left = left + 'px';
      badge.style.top = top + 'px';

      if (prefix.length > 0) {
        const matched = document.createElement('span');
        matched.className = 'gv-hint-matched';
        matched.textContent = prefix;
        badge.appendChild(matched);
      }

      const rest = document.createElement('span');
      rest.textContent = item.code.slice(prefix.length);
      badge.appendChild(rest);

      fragment.appendChild(badge);
    }

    hintsLayer.appendChild(fragment);
  }

  function clearHints() {
    clearChildren(hintsLayer);
  }

  function showHud(text) {
    if (!ensureMounted()) {
      return;
    }
    hudEl.textContent = String(text || '');
    hudEl.hidden = hudEl.textContent.length === 0;
  }

  function hideHud() {
    if (!hudEl) {
      return;
    }
    hudEl.hidden = true;
    hudEl.textContent = '';
  }

  function closeSearchBar() {
    if (searchBarEl && searchBarEl.parentNode) {
      searchBarEl.parentNode.removeChild(searchBarEl);
    }
    searchBarEl = null;
    searchCountEl = null;
  }

  function updateSearchCount(current, total) {
    if (!searchCountEl) {
      return;
    }
    if (total === 0) {
      searchCountEl.textContent = '0 / 0';
    } else {
      searchCountEl.textContent = String(current) + ' / ' + String(total);
    }
  }

  function openSearchBar(options) {
    if (!ensureMounted()) {
      return;
    }
    closeSearchBar();

    const opts = options || {};
    const bar = document.createElement('div');
    bar.className = 'gv-search-bar';

    const prefix = document.createElement('span');
    prefix.className = 'gv-search-prefix';
    prefix.textContent = '/';

    const input = document.createElement('input');
    input.className = 'gv-search-input';
    input.type = 'text';
    input.setAttribute('aria-label', 'In-page search');
    input.value = typeof opts.initialQuery === 'string' ? opts.initialQuery : '';

    const count = document.createElement('span');
    count.className = 'gv-search-count';
    count.textContent = '';

    input.addEventListener('input', function () {
      if (typeof opts.onInput === 'function') {
        opts.onInput(input.value);
      }
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof opts.onCancel === 'function') {
          opts.onCancel();
        }
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof opts.onSubmit === 'function') {
          opts.onSubmit(input.value);
        }
        return;
      }
      event.stopPropagation();
    });

    bar.appendChild(prefix);
    bar.appendChild(input);
    bar.appendChild(count);

    searchBarEl = bar;
    searchCountEl = count;
    root.appendChild(bar);
    input.focus();
    input.select();
  }

  function closeTabSwitcher() {
    if (switcherBackdropEl && switcherBackdropEl.parentNode) {
      clearChildren(switcherBackdropEl);
      switcherBackdropEl.parentNode.removeChild(switcherBackdropEl);
    }
    switcherBackdropEl = null;
  }

  function filterTabs(tabs, query) {
    const trimmed = String(query || '').trim().toLowerCase();
    if (trimmed.length === 0) {
      return tabs.slice();
    }
    const terms = trimmed.split(/\s+/);
    return tabs.filter(function (tab) {
      const haystack = (tab.title + ' ' + tab.url).toLowerCase();
      for (let i = 0; i < terms.length; i += 1) {
        if (!haystack.includes(terms[i])) {
          return false;
        }
      }
      return true;
    });
  }

  function openTabSwitcher(options) {
    if (!ensureMounted()) {
      return;
    }
    closeTabSwitcher();

    const opts = options || {};
    const allTabs = Array.isArray(opts.tabs) ? opts.tabs : [];
    let filtered = allTabs.slice();
    let selectedIndex = 0;

    const backdrop = document.createElement('div');
    backdrop.className = 'gv-switcher-backdrop';

    const modal = document.createElement('div');
    modal.className = 'gv-switcher-modal';

    const header = document.createElement('div');
    header.className = 'gv-switcher-header';

    const input = document.createElement('input');
    input.className = 'gv-switcher-input';
    input.type = 'text';
    input.placeholder = 'Search open tabs by title or URL...';
    input.setAttribute('aria-label', 'Search open tabs');

    const list = document.createElement('div');
    list.className = 'gv-switcher-list';

    function selectCurrent() {
      const chosen = filtered[selectedIndex];
      if (chosen && typeof opts.onSelect === 'function') {
        opts.onSelect(chosen.id);
      }
    }

    function renderList() {
      clearChildren(list);
      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gv-switcher-empty';
        empty.textContent = 'No matching open tabs.';
        list.appendChild(empty);
        return;
      }

      if (selectedIndex >= filtered.length) {
        selectedIndex = filtered.length - 1;
      }
      if (selectedIndex < 0) {
        selectedIndex = 0;
      }

      let selectedEl = null;
      const fragment = document.createDocumentFragment();

      for (let i = 0; i < filtered.length; i += 1) {
        const tab = filtered[i];
        const row = document.createElement('div');
        row.className = 'gv-switcher-item';
        if (i === selectedIndex) {
          row.classList.add('gv-switcher-item-selected');
          selectedEl = row;
        }

        const titleRow = document.createElement('div');
        titleRow.className = 'gv-switcher-title-row';

        const title = document.createElement('span');
        title.className = 'gv-switcher-title';
        title.textContent = tab.title || tab.url || 'Untitled tab';
        titleRow.appendChild(title);

        if (tab.active) {
          const activeBadge = document.createElement('span');
          activeBadge.className = 'gv-switcher-badge';
          activeBadge.textContent = 'active';
          titleRow.appendChild(activeBadge);
        }

        const url = document.createElement('div');
        url.className = 'gv-switcher-url';
        url.textContent = tab.url;

        row.appendChild(titleRow);
        row.appendChild(url);

        row.addEventListener('click', function () {
          if (typeof opts.onSelect === 'function') {
            opts.onSelect(tab.id);
          }
        });

        fragment.appendChild(row);
      }

      list.appendChild(fragment);
      if (selectedEl && typeof selectedEl.scrollIntoView === 'function') {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }

    input.addEventListener('input', function () {
      filtered = filterTabs(allTabs, input.value);
      selectedIndex = 0;
      renderList();
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof opts.onCancel === 'function') {
          opts.onCancel();
        }
        return;
      }
      if (event.key === 'ArrowDown' || (event.ctrlKey && !event.altKey && !event.metaKey && event.key.toLowerCase() === 'j')) {
        event.preventDefault();
        event.stopPropagation();
        if (filtered.length > 0) {
          selectedIndex = (selectedIndex + 1) % filtered.length;
          renderList();
        }
        return;
      }
      if (event.key === 'ArrowUp' || (event.ctrlKey && !event.altKey && !event.metaKey && event.key.toLowerCase() === 'k')) {
        event.preventDefault();
        event.stopPropagation();
        if (filtered.length > 0) {
          selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
          renderList();
        }
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        selectCurrent();
        return;
      }
      event.stopPropagation();
    });

    backdrop.addEventListener('mousedown', function (event) {
      if (event.target === backdrop && typeof opts.onCancel === 'function') {
        opts.onCancel();
      }
    });

    header.appendChild(input);
    modal.appendChild(header);
    modal.appendChild(list);
    backdrop.appendChild(modal);

    switcherBackdropEl = backdrop;
    root.appendChild(backdrop);
    renderList();
    input.focus();
  }

  function isEventFromUi(event) {
    return Boolean(host && event && event.target === host);
  }

  function isUiHost(node) {
    return Boolean(host && node === host);
  }

  ns.UI = Object.freeze({
    renderHints: renderHints,
    clearHints: clearHints,
    showHud: showHud,
    hideHud: hideHud,
    openSearchBar: openSearchBar,
    updateSearchCount: updateSearchCount,
    closeSearchBar: closeSearchBar,
    openTabSwitcher: openTabSwitcher,
    closeTabSwitcher: closeTabSwitcher,
    isEventFromUi: isEventFromUi,
    isUiHost: isUiHost
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
