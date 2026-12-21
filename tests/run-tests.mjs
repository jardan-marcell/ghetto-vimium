import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadExtensionModules(files, extraGlobals = {}) {
  const context = {
    console,
    URL,
    TextEncoder,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    JSON,
    Math,
    Error,
    ...extraGlobals
  };
  context.globalThis = context;
  vm.createContext(context);

  for (const relPath of files) {
    const fullPath = path.join(ROOT, relPath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInContext(code, context, { filename: relPath });
  }

  return context.GhettoVimium;
}

const ns = loadExtensionModules([
  'shared/defaults.js',
  'shared/keybinds.js',
  'shared/settings.js',
  'content/hints.js',
  'content/search.js'
]);

const { Defaults, Keybinds, Settings, Hints, Search } = ns;

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('Keybinds.eventToToken converts typed characters and modifier combos', () => {
  assert.equal(Keybinds.eventToToken({ key: 'j', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), 'j');
  assert.equal(Keybinds.eventToToken({ key: 'J', ctrlKey: false, altKey: false, shiftKey: true, metaKey: false }), 'J');
  assert.equal(Keybinds.eventToToken({ key: '/', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), '/');
  assert.equal(Keybinds.eventToToken({ key: ' ', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), '<Space>');
  assert.equal(Keybinds.eventToToken({ key: 'Enter', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), '<Enter>');
  assert.equal(Keybinds.eventToToken({ key: 'd', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), '<C-d>');
  assert.equal(Keybinds.eventToToken({ key: 'f', ctrlKey: false, altKey: true, shiftKey: false, metaKey: false }), '<A-f>');
  assert.equal(Keybinds.eventToToken({ key: 'D', ctrlKey: true, altKey: false, shiftKey: true, metaKey: false }), '<C-S-d>');
  assert.equal(Keybinds.eventToToken({ key: 'k', ctrlKey: true, altKey: true, shiftKey: false, metaKey: false }), '<C-A-k>');
  assert.equal(Keybinds.eventToToken({ key: 'Shift', ctrlKey: false, altKey: false, shiftKey: true, metaKey: false }), null);
  assert.equal(Keybinds.eventToToken({ key: 'Control', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), null);
  assert.equal(Keybinds.eventToToken({ key: 'Alt', ctrlKey: false, altKey: true, shiftKey: false, metaKey: false }), null);
  assert.equal(Keybinds.eventToToken({ key: 'Meta', ctrlKey: false, altKey: false, shiftKey: false, metaKey: true }), null);
  assert.equal(Keybinds.eventToToken({ key: 'Dead', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), null);
  assert.equal(Keybinds.eventToToken({ key: 'Unidentified', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), null);
  assert.equal(Keybinds.eventToToken({ key: 'k', ctrlKey: false, altKey: false, shiftKey: false, metaKey: true }), null);
});

test('Keybinds.parseSequence, formatSequence, and isValidSequence validate sequences', () => {
  assert.deepEqual(plain(Keybinds.parseSequence('')), []);
  assert.deepEqual(plain(Keybinds.parseSequence('gg')), ['g', 'g']);
  assert.deepEqual(plain(Keybinds.parseSequence('af')), ['a', 'f']);
  assert.deepEqual(plain(Keybinds.parseSequence('<C-d>')), ['<C-d>']);
  assert.deepEqual(plain(Keybinds.parseSequence('g<Space>')), ['g', '<Space>']);
  assert.equal(Keybinds.formatSequence(['g', 'g']), 'gg');
  assert.equal(Keybinds.formatSequence(['<C-d>']), '<C-d>');

  assert.equal(Keybinds.isValidSequence(''), true);
  assert.equal(Keybinds.isValidSequence('j'), true);
  assert.equal(Keybinds.isValidSequence('gg'), true);
  assert.equal(Keybinds.isValidSequence('abcd'), true);
  assert.equal(Keybinds.isValidSequence('<C-d>'), true);
  assert.equal(Keybinds.isValidSequence('<C-S-d>'), true);
  assert.equal(Keybinds.isValidSequence('<Space>'), true);

  assert.equal(Keybinds.isValidSequence('<Escape>'), false);
  assert.equal(Keybinds.isValidSequence('g<Escape>'), false);
  assert.equal(Keybinds.isValidSequence('<C-Escape>'), false);
  assert.equal(Keybinds.isValidSequence('abcde'), false);
  assert.equal(Keybinds.isValidSequence('<C-d'), false);
  assert.equal(Keybinds.isValidSequence('d>'), false);
  assert.equal(Keybinds.isValidSequence('<>'), false);
  assert.equal(Keybinds.isValidSequence('<S-a>'), false);
  assert.equal(Keybinds.isValidSequence('<C-D>'), false);
  assert.equal(Keybinds.isValidSequence('g g'), false);
});

test('Keybinds.createMatcher matches defaults cleanly with zero conflicts', () => {
  const defaults = Defaults.createDefaultSettings();
  const conflicts = Keybinds.detectConflicts(defaults.keybinds);
  assert.equal(conflicts.length, 0);

  const matcher = Keybinds.createMatcher(defaults.keybinds);
  assert.deepEqual(plain(matcher.match(['g'])), { status: 'prefix' });
  assert.deepEqual(plain(matcher.match(['g', 'g'])), { status: 'exact', actionId: 'scrollTop' });
  assert.deepEqual(plain(matcher.match(['G'])), { status: 'exact', actionId: 'scrollBottom' });
  assert.deepEqual(plain(matcher.match(['a'])), { status: 'prefix' });
  assert.deepEqual(plain(matcher.match(['a', 'f'])), { status: 'exact', actionId: 'hintNewTabFg' });
  assert.deepEqual(plain(matcher.match(['f'])), { status: 'exact', actionId: 'hintClick' });
  assert.deepEqual(plain(matcher.match(['F'])), { status: 'exact', actionId: 'hintNewTabBg' });
  assert.deepEqual(plain(matcher.match(['/'])), { status: 'exact', actionId: 'searchStart' });
  assert.deepEqual(plain(matcher.match(['z'])), { status: 'none' });
});

test('Keybinds.detectConflicts finds duplicates and prefix collisions, ignores unbound', () => {
  const keybinds = {
    scrollDown: 'j',
    scrollUp: 'j',
    scrollTop: 'gg',
    scrollLeft: 'g',
    scrollRight: '',
    scrollHalfDown: ''
  };
  const conflicts = Keybinds.detectConflicts(keybinds);
  const dup = conflicts.find((c) => c.type === 'duplicate');
  assert.ok(dup);
  assert.equal(dup.sequence, 'j');
  assert.deepEqual(plain(dup.actions).sort(), ['scrollDown', 'scrollUp']);

  const pref = conflicts.find((c) => c.type === 'prefix');
  assert.ok(pref);
  assert.equal(pref.shorterAction, 'scrollLeft');
  assert.equal(pref.longerAction, 'scrollTop');
  assert.equal(pref.shorterSeq, 'g');
  assert.equal(pref.longerSeq, 'gg');
});

test('Hints.generateHintCodes produces unique, prefix-free codes using only HINT_CHARS', () => {
  const allowed = new Set(Defaults.HINT_CHARS.split(''));
  for (const count of [0, 1, 14, 15, 50, 200, 500]) {
    const codes = Hints.generateHintCodes(count, Defaults.HINT_CHARS);
    assert.equal(codes.length, count);
    assert.equal(new Set(codes).size, count);

    for (const code of codes) {
      assert.ok(code.length >= 1);
      for (const ch of code) {
        assert.ok(allowed.has(ch), `Unexpected char "${ch}" in code "${code}"`);
      }
    }

    const sorted = codes.slice().sort();
    for (let i = 1; i < sorted.length; i += 1) {
      assert.equal(
        sorted[i].startsWith(sorted[i - 1]),
        false,
        `Prefix collision between "${sorted[i - 1]}" and "${sorted[i]}" for count=${count}`
      );
    }
  }
});

test('Hints.isSafeNavigableUrl accepts only http/https URLs up to 2048 chars', () => {
  assert.equal(Hints.isSafeNavigableUrl('https://example.com/path?a=1'), true);
  assert.equal(Hints.isSafeNavigableUrl('http://localhost:8080/'), true);

  assert.equal(Hints.isSafeNavigableUrl('javascript:alert(1)'), false);
  assert.equal(Hints.isSafeNavigableUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(Hints.isSafeNavigableUrl('file:///etc/passwd'), false);
  assert.equal(Hints.isSafeNavigableUrl('about:config'), false);
  assert.equal(Hints.isSafeNavigableUrl('blob:https://example.com/123'), false);
  assert.equal(Hints.isSafeNavigableUrl('not-a-url'), false);
  assert.equal(Hints.isSafeNavigableUrl(''), false);
  assert.equal(Hints.isSafeNavigableUrl(null), false);
  assert.equal(Hints.isSafeNavigableUrl('https://example.com/' + 'a'.repeat(2048)), false);
});

test('Search.isCaseSensitive uses smart-case', () => {
  assert.equal(Search.isCaseSensitive('hello'), false);
  assert.equal(Search.isCaseSensitive('hello world 123'), false);
  assert.equal(Search.isCaseSensitive('Hello'), true);
  assert.equal(Search.isCaseSensitive('fooBar'), true);
});

test('Settings.parseImportJson round-trips valid settings and rejects hostile/malformed inputs', () => {
  const defaults = Defaults.createDefaultSettings();
  const exported = Settings.serializeSettings(defaults);
  const roundTrip = Settings.parseImportJson(exported);
  assert.equal(roundTrip.ok, true);
  assert.deepEqual(roundTrip.settings, defaults);

  // Subset of keybinds allowed and fills omitted known actions from defaults
  const partialJson = JSON.stringify({
    version: 1,
    scrollStep: 120,
    smoothScroll: true,
    keybinds: { scrollDown: '<C-j>' }
  });
  const partial = Settings.parseImportJson(partialJson);
  assert.equal(partial.ok, true);
  assert.equal(partial.settings.scrollStep, 120);
  assert.equal(partial.settings.smoothScroll, true);
  assert.equal(partial.settings.keybinds.scrollDown, '<C-j>');
  assert.equal(partial.settings.keybinds.scrollUp, 'k');

  const rejectCases = [
    ['empty', ''],
    ['malformed json', '{invalid'],
    ['array root', '[]'],
    ['oversized', '{"x":"' + 'a'.repeat(33 * 1024) + '"}'],
    ['top-level __proto__', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{},"__proto__":{"polluted":true}}'],
    ['top-level constructor', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{},"constructor":{}}'],
    ['top-level prototype', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{},"prototype":{}}'],
    ['nested __proto__', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{"__proto__":"x"}}'],
    ['nested constructor', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{"constructor":"x"}}'],
    ['unknown top key', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{},"extra":1}'],
    ['unknown action', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{"hackBrowser":"x"}}'],
    ['wrong version', '{"version":2,"scrollStep":80,"smoothScroll":false,"keybinds":{}}'],
    ['scrollStep too low', '{"version":1,"scrollStep":10,"smoothScroll":false,"keybinds":{}}'],
    ['scrollStep too high', '{"version":1,"scrollStep":500,"smoothScroll":false,"keybinds":{}}'],
    ['scrollStep float', '{"version":1,"scrollStep":80.5,"smoothScroll":false,"keybinds":{}}'],
    ['smoothScroll non-bool', '{"version":1,"scrollStep":80,"smoothScroll":"yes","keybinds":{}}'],
    ['invalid keybind Escape', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{"scrollDown":"<Escape>"}}'],
    ['invalid keybind non-string', '{"version":1,"scrollStep":80,"smoothScroll":false,"keybinds":{"scrollDown":123}}']
  ];

  for (const [label, payload] of rejectCases) {
    const res = Settings.parseImportJson(payload);
    assert.equal(res.ok, false, `Expected rejection for case: ${label}`);
    assert.ok(Array.isArray(res.errors) && res.errors.length > 0);
  }
});

test('Background message handler rejects unauthorized senders and unsafe URLs', async () => {
  let messageListener = null;
  const createdTabs = [];
  const fakeBrowser = {
    runtime: {
      id: 'ghetto-vimium@jardan-marcell.local',
      onMessage: {
        addListener(fn) {
          messageListener = fn;
        }
      },
      openOptionsPage() {}
    },
    action: {
      onClicked: {
        addListener() {}
      }
    },
    tabs: {
      async create(props) {
        createdTabs.push(props);
        return { id: 99, ...props };
      },
      async query() {
        return [
          { id: 1, index: 0, windowId: 10, title: 'One', url: 'https://one.test', active: true, pinned: false },
          { id: 2, index: 1, windowId: 10, title: 'Two', url: 'https://two.test', active: false, pinned: false }
        ];
      },
      async update() {},
      async remove() {},
      async get(id) {
        return { id, windowId: 10 };
      }
    },
    windows: {
      async update() {}
    },
    sessions: {
      async getRecentlyClosed() {
        return [];
      },
      async restore() {}
    }
  };

  loadExtensionModules(['background/background.js'], { browser: fakeBrowser });
  assert.ok(typeof messageListener === 'function');

  const badSender = await messageListener({ type: 'tab:new' }, { id: 'evil-extension' });
  assert.equal(badSender.ok, false);
  assert.equal(badSender.error, 'unauthorized_sender');

  const goodSender = {
    id: fakeBrowser.runtime.id,
    tab: { id: 1, windowId: 10, index: 0 }
  };

  const badShape = await messageListener('not-an-object', goodSender);
  assert.equal(badShape.ok, false);

  const unknownAction = await messageListener({ type: 'eval:code' }, goodSender);
  assert.equal(unknownAction.ok, false);
  assert.equal(unknownAction.error, 'unknown_action');

  const jsUrl = await messageListener({ type: 'tab:openUrl', url: 'javascript:alert(1)', active: true }, goodSender);
  assert.equal(jsUrl.ok, false);
  assert.equal(jsUrl.error, 'unsafe_url');

  const dataUrl = await messageListener({ type: 'tab:openUrl', url: 'data:text/html,hi', active: false }, goodSender);
  assert.equal(dataUrl.ok, false);
  assert.equal(dataUrl.error, 'unsafe_url');

  const safeUrl = await messageListener({ type: 'tab:openUrl', url: 'https://example.com', active: false }, goodSender);
  assert.equal(safeUrl.ok, true);
  assert.equal(createdTabs.length, 1);
  assert.equal(createdTabs[0].url, 'https://example.com/');
  assert.equal(createdTabs[0].active, false);

  const badTabId = await messageListener({ type: 'tabs:activate', tabId: -5 }, goodSender);
  assert.equal(badTabId.ok, false);
  assert.equal(badTabId.error, 'invalid_tab_id');
});

test('Manifest V3 audit: minimal permissions, strict CSP, no data collection, valid file refs', () => {
  const manifestPath = path.join(ROOT, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions.slice().sort(), ['sessions', 'storage', 'tabs']);
  assert.equal(manifest.web_accessible_resources, undefined);
  assert.deepEqual(
    manifest.browser_specific_settings.gecko.data_collection_permissions.required,
    ['none']
  );

  const csp = manifest.content_security_policy.extension_pages;
  assert.ok(csp.includes("default-src 'none'"));
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(csp.includes("object-src 'none'"));

  const referenced = [
    manifest.action.default_icon,
    manifest.options_ui.page,
    ...Object.values(manifest.icons),
    ...manifest.background.scripts,
    ...manifest.content_scripts.flatMap((cs) => cs.js)
  ];
  for (const rel of referenced) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing manifest reference: ${rel}`);
  }
});

test('Static security audit: zero dangerous sinks, network APIs, or inline handlers', () => {
  const dirs = ['shared', 'background', 'content', 'options'];
  const forbiddenPatterns = [
    /\binnerHTML\b/,
    /\bouterHTML\b/,
    /\binsertAdjacentHTML\b/,
    /\bdocument\.write\b/,
    /\beval\s*\(/,
    /\bnew\s+Function\b/,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bstorage\.sync\b/
  ];

  const htmlForbidden = [
    /<script(?![^>]*\bsrc=)[^>]*>/i,
    /\son[a-z]+\s*=/i,
    /\sstyle\s*=/i
  ];

  for (const dir of dirs) {
    const fullDir = path.join(ROOT, dir);
    for (const entry of fs.readdirSync(fullDir)) {
      const fullPath = path.join(fullDir, entry);
      const content = fs.readFileSync(fullPath, 'utf8');
      if (entry.endsWith('.js')) {
        for (const pattern of forbiddenPatterns) {
          assert.equal(pattern.test(content), false, `Forbidden pattern ${pattern} in ${dir}/${entry}`);
        }
      } else if (entry.endsWith('.html')) {
        for (const pattern of htmlForbidden) {
          assert.equal(pattern.test(content), false, `Forbidden HTML pattern ${pattern} in ${dir}/${entry}`);
        }
      }
    }
  }
});
