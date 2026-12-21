(function (ns) {
  'use strict';

  const HINT_CHARS = 'sadfjklewcmpgh';
  const SCROLL_STEP_MIN = 20;
  const SCROLL_STEP_MAX = 400;
  const SCROLL_STEP_DEFAULT = 80;
  const SETTINGS_VERSION = 1;
  const MAX_SEQUENCE_LENGTH = 4;

  const ACTIONS = Object.freeze([
    Object.freeze({
      id: 'hintClick',
      category: 'Link Hints',
      label: 'Click / focus element',
      description: 'Show hint badges to click or focus visible interactive elements.',
      defaultKey: 'f'
    }),
    Object.freeze({
      id: 'hintNewTabBg',
      category: 'Link Hints',
      label: 'Open link in background tab',
      description: 'Show hint badges on links and open the selected link in a new background tab.',
      defaultKey: 'F'
    }),
    Object.freeze({
      id: 'hintNewTabFg',
      category: 'Link Hints',
      label: 'Open link in active tab',
      description: 'Show hint badges on links and open the selected link in a new foreground tab.',
      defaultKey: 'af'
    }),
    Object.freeze({
      id: 'scrollDown',
      category: 'Scrolling',
      label: 'Scroll down',
      description: 'Scroll down by one configured step.',
      defaultKey: 'j'
    }),
    Object.freeze({
      id: 'scrollUp',
      category: 'Scrolling',
      label: 'Scroll up',
      description: 'Scroll up by one configured step.',
      defaultKey: 'k'
    }),
    Object.freeze({
      id: 'scrollLeft',
      category: 'Scrolling',
      label: 'Scroll left',
      description: 'Scroll left by one configured step.',
      defaultKey: 'h'
    }),
    Object.freeze({
      id: 'scrollRight',
      category: 'Scrolling',
      label: 'Scroll right',
      description: 'Scroll right by one configured step.',
      defaultKey: 'l'
    }),
    Object.freeze({
      id: 'scrollHalfDown',
      category: 'Scrolling',
      label: 'Half-page down',
      description: 'Scroll down by half of the viewport height.',
      defaultKey: 'd'
    }),
    Object.freeze({
      id: 'scrollHalfUp',
      category: 'Scrolling',
      label: 'Half-page up',
      description: 'Scroll up by half of the viewport height.',
      defaultKey: 'u'
    }),
    Object.freeze({
      id: 'scrollTop',
      category: 'Scrolling',
      label: 'Jump to top',
      description: 'Jump to the top of the page.',
      defaultKey: 'gg'
    }),
    Object.freeze({
      id: 'scrollBottom',
      category: 'Scrolling',
      label: 'Jump to bottom',
      description: 'Jump to the bottom of the page.',
      defaultKey: 'G'
    }),
    Object.freeze({
      id: 'tabPrev',
      category: 'Tabs & History',
      label: 'Previous tab',
      description: 'Switch to the previous tab in the current window.',
      defaultKey: 'J'
    }),
    Object.freeze({
      id: 'tabNext',
      category: 'Tabs & History',
      label: 'Next tab',
      description: 'Switch to the next tab in the current window.',
      defaultKey: 'K'
    }),
    Object.freeze({
      id: 'tabClose',
      category: 'Tabs & History',
      label: 'Close current tab',
      description: 'Close the active tab.',
      defaultKey: 'x'
    }),
    Object.freeze({
      id: 'tabRestore',
      category: 'Tabs & History',
      label: 'Reopen closed tab',
      description: 'Restore the most recently closed tab or window.',
      defaultKey: 'X'
    }),
    Object.freeze({
      id: 'tabNew',
      category: 'Tabs & History',
      label: 'Open new tab',
      description: 'Open a new blank tab.',
      defaultKey: 't'
    }),
    Object.freeze({
      id: 'tabSwitcher',
      category: 'Tabs & History',
      label: 'Open-tab switcher',
      description: 'Search and jump to any open tab across all windows.',
      defaultKey: 'T'
    }),
    Object.freeze({
      id: 'historyBack',
      category: 'Tabs & History',
      label: 'History back',
      description: 'Go back one page in tab history.',
      defaultKey: 'H'
    }),
    Object.freeze({
      id: 'historyForward',
      category: 'Tabs & History',
      label: 'History forward',
      description: 'Go forward one page in tab history.',
      defaultKey: 'L'
    }),
    Object.freeze({
      id: 'reload',
      category: 'Tabs & History',
      label: 'Reload page',
      description: 'Reload the current page.',
      defaultKey: 'r'
    }),
    Object.freeze({
      id: 'insertMode',
      category: 'Modes & Search',
      label: 'Insert / pass-through mode',
      description: 'Ignore all extension shortcuts until Escape is pressed.',
      defaultKey: 'i'
    }),
    Object.freeze({
      id: 'searchStart',
      category: 'Modes & Search',
      label: 'In-page search',
      description: 'Open the smart-case wrapping search bar.',
      defaultKey: '/'
    }),
    Object.freeze({
      id: 'searchNext',
      category: 'Modes & Search',
      label: 'Next search match',
      description: 'Jump to the next search match.',
      defaultKey: 'n'
    }),
    Object.freeze({
      id: 'searchPrev',
      category: 'Modes & Search',
      label: 'Previous search match',
      description: 'Jump to the previous search match.',
      defaultKey: 'N'
    })
  ]);

  const ACTION_IDS = Object.freeze(ACTIONS.map(function (action) {
    return action.id;
  }));

  const ACTION_ID_SET = new Set(ACTION_IDS);

  const ACTION_BY_ID = Object.create(null);
  for (let i = 0; i < ACTIONS.length; i += 1) {
    ACTION_BY_ID[ACTIONS[i].id] = ACTIONS[i];
  }

  function createDefaultSettings() {
    const keybinds = {};
    for (let i = 0; i < ACTIONS.length; i += 1) {
      keybinds[ACTIONS[i].id] = ACTIONS[i].defaultKey;
    }
    return {
      version: SETTINGS_VERSION,
      scrollStep: SCROLL_STEP_DEFAULT,
      smoothScroll: false,
      keybinds: keybinds
    };
  }

  ns.Defaults = Object.freeze({
    HINT_CHARS: HINT_CHARS,
    SCROLL_STEP_MIN: SCROLL_STEP_MIN,
    SCROLL_STEP_MAX: SCROLL_STEP_MAX,
    SCROLL_STEP_DEFAULT: SCROLL_STEP_DEFAULT,
    SETTINGS_VERSION: SETTINGS_VERSION,
    MAX_SEQUENCE_LENGTH: MAX_SEQUENCE_LENGTH,
    ACTIONS: ACTIONS,
    ACTION_IDS: ACTION_IDS,
    ACTION_ID_SET: ACTION_ID_SET,
    ACTION_BY_ID: ACTION_BY_ID,
    createDefaultSettings: createDefaultSettings
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
