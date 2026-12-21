(function (ns) {
  'use strict';

  const IGNORED_KEYS = new Set([
    'Shift',
    'Control',
    'Alt',
    'Meta',
    'CapsLock',
    'NumLock',
    'ScrollLock',
    'AltGraph',
    'OS',
    'Dead',
    'Unidentified',
    'Process'
  ]);

  const NAMED_KEYS = new Set([
    'Space',
    'Escape',
    'Enter',
    'Tab',
    'Backspace',
    'Delete',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'PageUp',
    'PageDown',
    'Home',
    'End',
    'Insert',
    'F1',
    'F2',
    'F3',
    'F4',
    'F5',
    'F6',
    'F7',
    'F8',
    'F9',
    'F10',
    'F11',
    'F12'
  ]);

  function isPrintableChar(ch) {
    if (typeof ch !== 'string' || ch.length !== 1) {
      return false;
    }
    const code = ch.charCodeAt(0);
    return code >= 0x21 && code !== 0x7f;
  }

  function eventToToken(event) {
    if (!event || typeof event.key !== 'string') {
      return null;
    }
    if (event.metaKey) {
      return null;
    }
    const rawKey = event.key;
    if (IGNORED_KEYS.has(rawKey)) {
      return null;
    }

    const hasCtrl = Boolean(event.ctrlKey);
    const hasAlt = Boolean(event.altKey);
    const hasShift = Boolean(event.shiftKey);

    let baseKey = null;
    let isNamed = false;

    if (rawKey === ' ') {
      baseKey = 'Space';
      isNamed = true;
    } else if (NAMED_KEYS.has(rawKey)) {
      baseKey = rawKey;
      isNamed = true;
    } else if (isPrintableChar(rawKey)) {
      baseKey = rawKey;
    } else {
      return null;
    }

    if (hasCtrl || hasAlt) {
      const mods = [];
      if (hasCtrl) {
        mods.push('C');
      }
      if (hasAlt) {
        mods.push('A');
      }
      if (hasShift) {
        mods.push('S');
      }
      let normalizedBase = baseKey;
      if (!isNamed && /^[A-Za-z]$/.test(baseKey)) {
        normalizedBase = baseKey.toLowerCase();
      }
      return '<' + mods.join('-') + '-' + normalizedBase + '>';
    }

    if (isNamed) {
      return '<' + baseKey + '>';
    }

    return baseKey;
  }

  function isValidBracketToken(inner) {
    if (!inner || inner.length === 0) {
      return false;
    }
    if (NAMED_KEYS.has(inner)) {
      return true;
    }

    const match = /^(?:(C-)?(A-)?(S-)?)(.+)$/.exec(inner);
    if (!match) {
      return false;
    }
    const hasCtrl = Boolean(match[1]);
    const hasAlt = Boolean(match[2]);
    const hasShift = Boolean(match[3]);
    const base = match[4];

    if (!hasCtrl && !hasAlt) {
      return false;
    }
    if (base.includes('<') || base.includes('>') || /\s/.test(base)) {
      return false;
    }
    if (NAMED_KEYS.has(base)) {
      return true;
    }
    if (isPrintableChar(base)) {
      if (/^[A-Z]$/.test(base)) {
        return false;
      }
      return true;
    }
    if (hasShift && isPrintableChar(base)) {
      return true;
    }
    return false;
  }

  function parseSequence(str) {
    if (typeof str !== 'string') {
      return null;
    }
    if (str.length === 0) {
      return [];
    }

    const tokens = [];
    let i = 0;
    while (i < str.length) {
      const ch = str[i];
      if (ch === '<') {
        const end = str.indexOf('>', i + 1);
        if (end === -1) {
          return null;
        }
        const inner = str.slice(i + 1, end);
        if (inner.includes('<') || /\s/.test(inner) || !isValidBracketToken(inner)) {
          return null;
        }
        tokens.push('<' + inner + '>');
        i = end + 1;
      } else if (ch === '>') {
        return null;
      } else if (isPrintableChar(ch)) {
        tokens.push(ch);
        i += 1;
      } else {
        return null;
      }
    }

    return tokens;
  }

  function formatSequence(tokens) {
    if (!Array.isArray(tokens)) {
      return '';
    }
    return tokens.join('');
  }

  function isValidSequence(str) {
    if (typeof str !== 'string') {
      return false;
    }
    if (str === '') {
      return true;
    }
    const tokens = parseSequence(str);
    const maxLen = ns.Defaults ? ns.Defaults.MAX_SEQUENCE_LENGTH : 4;
    if (!tokens || tokens.length < 1 || tokens.length > maxLen) {
      return false;
    }
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i] === '<Escape>' || tokens[i].endsWith('-Escape>')) {
        return false;
      }
    }
    return true;
  }

  function isPrefixTokens(shorter, longer) {
    if (shorter.length >= longer.length) {
      return false;
    }
    for (let i = 0; i < shorter.length; i += 1) {
      if (shorter[i] !== longer[i]) {
        return false;
      }
    }
    return true;
  }

  function createMatcher(keybinds) {
    const exactMap = new Map();
    const prefixSet = new Set();

    if (keybinds && typeof keybinds === 'object') {
      const actionIds = Object.keys(keybinds);
      for (let i = 0; i < actionIds.length; i += 1) {
        const actionId = actionIds[i];
        const seq = keybinds[actionId];
        if (!seq || !isValidSequence(seq)) {
          continue;
        }
        const tokens = parseSequence(seq);
        if (!tokens || tokens.length === 0) {
          continue;
        }
        const canonical = formatSequence(tokens);
        if (!exactMap.has(canonical)) {
          exactMap.set(canonical, actionId);
        }
        for (let len = 1; len < tokens.length; len += 1) {
          prefixSet.add(formatSequence(tokens.slice(0, len)));
        }
      }
    }

    return {
      match: function (bufferTokens) {
        if (!Array.isArray(bufferTokens) || bufferTokens.length === 0) {
          return { status: 'none' };
        }
        const key = formatSequence(bufferTokens);
        if (exactMap.has(key)) {
          return { status: 'exact', actionId: exactMap.get(key) };
        }
        if (prefixSet.has(key)) {
          return { status: 'prefix' };
        }
        return { status: 'none' };
      }
    };
  }

  function detectConflicts(keybinds) {
    const entries = [];
    const bySeq = new Map();

    if (!keybinds || typeof keybinds !== 'object') {
      return [];
    }

    const actionIds = Object.keys(keybinds);
    for (let i = 0; i < actionIds.length; i += 1) {
      const actionId = actionIds[i];
      const seq = keybinds[actionId];
      if (!seq || !isValidSequence(seq)) {
        continue;
      }
      const tokens = parseSequence(seq);
      if (!tokens || tokens.length === 0) {
        continue;
      }
      const canonical = formatSequence(tokens);
      entries.push({ actionId: actionId, seq: canonical, tokens: tokens });
      if (!bySeq.has(canonical)) {
        bySeq.set(canonical, []);
      }
      bySeq.get(canonical).push(actionId);
    }

    const conflicts = [];

    bySeq.forEach(function (actions, sequence) {
      if (actions.length > 1) {
        conflicts.push({
          type: 'duplicate',
          actions: actions.slice(),
          sequence: sequence
        });
      }
    });

    for (let i = 0; i < entries.length; i += 1) {
      for (let j = 0; j < entries.length; j += 1) {
        if (i === j) {
          continue;
        }
        const a = entries[i];
        const b = entries[j];
        if (isPrefixTokens(a.tokens, b.tokens)) {
          conflicts.push({
            type: 'prefix',
            shorterAction: a.actionId,
            longerAction: b.actionId,
            shorterSeq: a.seq,
            longerSeq: b.seq
          });
        }
      }
    }

    return conflicts;
  }

  ns.Keybinds = Object.freeze({
    eventToToken: eventToToken,
    parseSequence: parseSequence,
    formatSequence: formatSequence,
    isValidSequence: isValidSequence,
    createMatcher: createMatcher,
    detectConflicts: detectConflicts
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
