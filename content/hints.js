(function (ns) {
  'use strict';

  const MAX_URL_LENGTH = 2048;

  const CLICK_SELECTOR = [
    'a[href]',
    'button',
    'input:not([type="hidden"])',
    'textarea',
    'select',
    'summary',
    '[contenteditable]:not([contenteditable="false"])',
    '[role="button"]',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="tab"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="option"]',
    '[tabindex]:not([tabindex="-1"])',
    '[onclick]',
    'label[for]'
  ].join(',');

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

  function generateHintCodes(count, charset) {
    const chars =
      typeof charset === 'string' && charset.length > 0
        ? charset
        : ns.Defaults
          ? ns.Defaults.HINT_CHARS
          : 'sadfjklewcmpgh';

    if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) {
      return [];
    }

    if (chars.length === 1) {
      return count === 1 ? [chars] : [];
    }

    const queue = chars.split('');
    while (queue.length < count) {
      const prefix = queue.shift();
      for (let i = 0; i < chars.length; i += 1) {
        queue.push(prefix + chars[i]);
      }
    }

    return queue.slice(0, count);
  }

  function isSafeNavigableUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
      return false;
    }
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_err) {
      return false;
    }
  }

  function isVisibleRect(rect) {
    if (!rect || rect.width < 2 || rect.height < 2) {
      return false;
    }
    if (
      rect.bottom <= 0 ||
      rect.right <= 0 ||
      rect.top >= window.innerHeight ||
      rect.left >= window.innerWidth
    ) {
      return false;
    }
    return true;
  }

  function isElementVisible(el, rect) {
    if (el.disabled) {
      return false;
    }
    if (el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.pointerEvents === 'none' ||
      parseFloat(style.opacity) === 0
    ) {
      return false;
    }
    if (!isVisibleRect(rect)) {
      return false;
    }
    return true;
  }

  function isDuplicateRect(rects, rect) {
    for (let i = 0; i < rects.length; i += 1) {
      const prev = rects[i];
      if (Math.abs(prev.left - rect.left) < 4 && Math.abs(prev.top - rect.top) < 4) {
        return true;
      }
    }
    return false;
  }

  function collectHints(mode) {
    const isLinkOnly = mode === 'newTabBg' || mode === 'newTabFg';
    const selector = isLinkOnly ? 'a[href]' : CLICK_SELECTOR;
    const nodeList = document.querySelectorAll(selector);
    const seenElements = new Set();
    const targets = [];
    const seenRects = [];

    for (let i = 0; i < nodeList.length; i += 1) {
      const el = nodeList[i];
      if (seenElements.has(el)) {
        continue;
      }
      if (ns.UI && ns.UI.isUiHost(el)) {
        continue;
      }
      if (isLinkOnly && !isSafeNavigableUrl(el.href)) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (!isElementVisible(el, rect)) {
        continue;
      }
      if (isDuplicateRect(seenRects, rect)) {
        continue;
      }
      seenElements.add(el);
      seenRects.push(rect);
      targets.push({ element: el, rect: rect });
    }

    targets.sort(function (a, b) {
      const dy = Math.round(a.rect.top) - Math.round(b.rect.top);
      if (Math.abs(dy) > 4) {
        return dy;
      }
      return Math.round(a.rect.left) - Math.round(b.rect.left);
    });

    const codes = generateHintCodes(
      targets.length,
      ns.Defaults ? ns.Defaults.HINT_CHARS : 'sadfjklewcmpgh'
    );

    const items = [];
    for (let i = 0; i < targets.length && i < codes.length; i += 1) {
      items.push({
        code: codes[i],
        element: targets[i].element,
        rect: targets[i].rect
      });
    }
    return items;
  }

  function isTextFocusable(el) {
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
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

  function activate(element, mode) {
    if (!element) {
      return;
    }

    if (mode === 'newTabBg' || mode === 'newTabFg') {
      const url = element.href;
      if (!isSafeNavigableUrl(url)) {
        return;
      }
      if (typeof browser !== 'undefined' && browser.runtime && browser.runtime.sendMessage) {
        browser.runtime.sendMessage({
          type: 'tab:openUrl',
          url: url,
          active: mode === 'newTabFg'
        });
      }
      return;
    }

    if (typeof element.focus === 'function') {
      element.focus();
    }
    if (!isTextFocusable(element) && typeof element.click === 'function') {
      element.click();
    }
  }

  ns.Hints = Object.freeze({
    generateHintCodes: generateHintCodes,
    isSafeNavigableUrl: isSafeNavigableUrl,
    collectHints: collectHints,
    activate: activate
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
