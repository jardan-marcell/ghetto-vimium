(function (ns) {
  'use strict';

  const SCROLLABLE_OVERFLOW = new Set(['auto', 'scroll', 'overlay']);

  function isScrollableOnAxis(el, axis) {
    if (!el) {
      return false;
    }
    if (axis === 'x') {
      return el.scrollWidth > el.clientWidth + 2;
    }
    return el.scrollHeight > el.clientHeight + 2;
  }

  function getVisibleArea(rect) {
    const left = Math.max(0, rect.left);
    const right = Math.min(window.innerWidth, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    if (right <= left || bottom <= top) {
      return 0;
    }
    return (right - left) * (bottom - top);
  }

  function findScrollContainer(axis) {
    const root = document.scrollingElement || document.documentElement || document.body;
    if (isScrollableOnAxis(root, axis)) {
      return window;
    }

    if (!document.body) {
      return window;
    }

    let bestEl = null;
    let bestArea = 0;
    const candidates = document.body.querySelectorAll('*');
    for (let i = 0; i < candidates.length; i += 1) {
      const el = candidates[i];
      if (!isScrollableOnAxis(el, axis)) {
        continue;
      }
      const style = window.getComputedStyle(el);
      const overflow = axis === 'x' ? style.overflowX : style.overflowY;
      if (!SCROLLABLE_OVERFLOW.has(overflow)) {
        continue;
      }
      if (style.display === 'none' || style.visibility === 'hidden') {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 100 || rect.height < 100) {
        continue;
      }
      const area = getVisibleArea(rect);
      if (area > bestArea) {
        bestArea = area;
        bestEl = el;
      }
    }

    return bestEl || window;
  }

  function scrollBy(dx, dy, smooth) {
    const axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    const target = findScrollContainer(axis);
    const behavior = smooth ? 'smooth' : 'instant';
    target.scrollBy({ left: dx, top: dy, behavior: behavior });
  }

  function scrollHalfPage(direction, smooth) {
    const target = findScrollContainer('y');
    const height = target === window ? window.innerHeight : target.clientHeight;
    const delta = Math.round(height * 0.5) * (direction >= 0 ? 1 : -1);
    const behavior = smooth ? 'smooth' : 'instant';
    target.scrollBy({ left: 0, top: delta, behavior: behavior });
  }

  function scrollToEdge(edge, smooth) {
    const target = findScrollContainer('y');
    const behavior = smooth ? 'smooth' : 'instant';
    if (edge === 'top') {
      target.scrollTo({ top: 0, behavior: behavior });
    } else {
      const maxTop =
        target === window
          ? (document.scrollingElement || document.documentElement || document.body).scrollHeight
          : target.scrollHeight;
      target.scrollTo({ top: maxTop, behavior: behavior });
    }
  }

  ns.Scroll = Object.freeze({
    findScrollContainer: findScrollContainer,
    scrollBy: scrollBy,
    scrollHalfPage: scrollHalfPage,
    scrollToEdge: scrollToEdge
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
