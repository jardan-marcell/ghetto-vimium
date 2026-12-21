(function (ns) {
  'use strict';

  const MAX_MATCHES = 2000;
  const HIGHLIGHT_NAME = 'ghetto-vimium-search';
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA']);

  let lastQuery = '';
  let matches = [];
  let activeIndex = -1;

  function isCaseSensitive(query) {
    return typeof query === 'string' && /[A-Z]/.test(query);
  }

  function isNodeVisible(node) {
    const el = node.parentElement;
    if (!el) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
    const rects = el.getClientRects();
    return rects.length > 0;
  }

  function updateHighlights() {
    try {
      if (typeof CSS === 'undefined' || !CSS.highlights || typeof Highlight === 'undefined') {
        return;
      }
      if (matches.length === 0) {
        CSS.highlights.delete(HIGHLIGHT_NAME);
        return;
      }
      const highlight = new Highlight();
      for (let i = 0; i < matches.length; i += 1) {
        highlight.add(matches[i]);
      }
      CSS.highlights.set(HIGHLIGHT_NAME, highlight);
    } catch (_err) {
      // Ignore if page CSP or browser environment restricts CSS.highlights.
    }
  }

  function clearHighlights() {
    try {
      if (typeof CSS !== 'undefined' && CSS.highlights) {
        CSS.highlights.delete(HIGHLIGHT_NAME);
      }
    } catch (_err) {
      // Ignore cleanup errors.
    }
  }

  function scrollRangeIntoView(range) {
    const el = range.startContainer && range.startContainer.parentElement;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
  }

  function selectRange(range) {
    const selection = window.getSelection();
    if (!selection) {
      return;
    }
    selection.removeAllRanges();
    selection.addRange(range.cloneRange());
  }

  function collectMatches(query) {
    const results = [];
    if (!document.body || typeof query !== 'string' || query.length === 0) {
      return results;
    }

    const caseSensitive = isCaseSensitive(query);
    const needle = caseSensitive ? query : query.toLowerCase();

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function (node) {
          const parent = node.parentElement;
          if (!parent) {
            return NodeFilter.FILTER_REJECT;
          }
          if (SKIP_TAGS.has(parent.tagName)) {
            return NodeFilter.FILTER_REJECT;
          }
          if (ns.UI && ns.UI.isUiHost(parent)) {
            return NodeFilter.FILTER_REJECT;
          }
          if (!node.nodeValue || node.nodeValue.length < needle.length) {
            return NodeFilter.FILTER_SKIP;
          }
          if (!isNodeVisible(node)) {
            return NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let node;
    while ((node = walker.nextNode()) !== null && results.length < MAX_MATCHES) {
      const rawText = node.nodeValue;
      const haystack = caseSensitive ? rawText : rawText.toLowerCase();
      let fromIndex = 0;

      while (results.length < MAX_MATCHES) {
        const idx = haystack.indexOf(needle, fromIndex);
        if (idx === -1) {
          break;
        }
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + query.length);
        results.push(range);
        fromIndex = idx + query.length;
      }
    }

    return results;
  }

  function getStatus() {
    if (matches.length === 0 || activeIndex < 0) {
      return { current: 0, total: matches.length };
    }
    return { current: activeIndex + 1, total: matches.length };
  }

  function search(query, options) {
    const opts = options || {};
    lastQuery = typeof query === 'string' ? query : '';
    matches = collectMatches(lastQuery);
    activeIndex = matches.length > 0 ? 0 : -1;
    updateHighlights();

    if (matches.length > 0) {
      scrollRangeIntoView(matches[activeIndex]);
      if (opts.selectActive) {
        selectRange(matches[activeIndex]);
      }
    }

    return getStatus();
  }

  function commit() {
    if (matches.length === 0) {
      return { current: 0, total: 0 };
    }
    if (activeIndex < 0 || activeIndex >= matches.length) {
      activeIndex = 0;
    }
    scrollRangeIntoView(matches[activeIndex]);
    selectRange(matches[activeIndex]);
    return getStatus();
  }

  function step(delta) {
    if (matches.length === 0) {
      if (lastQuery.length > 0) {
        search(lastQuery, { selectActive: false });
      }
      if (matches.length === 0) {
        return { current: 0, total: 0 };
      }
    }
    activeIndex = (activeIndex + delta + matches.length) % matches.length;
    scrollRangeIntoView(matches[activeIndex]);
    selectRange(matches[activeIndex]);
    return getStatus();
  }

  function next() {
    return step(1);
  }

  function prev() {
    return step(-1);
  }

  function clear() {
    lastQuery = '';
    matches = [];
    activeIndex = -1;
    clearHighlights();
  }

  function getLastQuery() {
    return lastQuery;
  }

  ns.Search = Object.freeze({
    isCaseSensitive: isCaseSensitive,
    search: search,
    commit: commit,
    next: next,
    prev: prev,
    clear: clear,
    getStatus: getStatus,
    getLastQuery: getLastQuery
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
