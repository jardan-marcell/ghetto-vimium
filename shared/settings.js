(function (ns) {
  'use strict';

  const STORAGE_KEY = 'settings';
  const MAX_IMPORT_BYTES = 32 * 1024;
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const ALLOWED_TOP_KEYS = new Set(['version', 'scrollStep', 'smoothScroll', 'keybinds']);

  function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }

  function hasForbiddenKeyDeep(value, seen) {
    if (value === null || typeof value !== 'object') {
      return false;
    }
    if (!seen) {
      seen = new Set();
    }
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);

    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) {
        if (hasForbiddenKeyDeep(value[i], seen)) {
          return true;
        }
      }
      return false;
    }

    const keys = Object.getOwnPropertyNames(value);
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      if (FORBIDDEN_KEYS.has(key)) {
        return true;
      }
      if (hasForbiddenKeyDeep(value[key], seen)) {
        return true;
      }
    }
    return false;
  }

  function validateSettings(obj) {
    const Defaults = ns.Defaults;
    const Keybinds = ns.Keybinds;
    const errors = [];

    if (!isPlainObject(obj)) {
      return { ok: false, errors: ['Settings must be a JSON object.'] };
    }

    const topKeys = Object.getOwnPropertyNames(obj);
    for (let i = 0; i < topKeys.length; i += 1) {
      const key = topKeys[i];
      if (FORBIDDEN_KEYS.has(key)) {
        errors.push('Forbidden property "' + key + '" is not allowed.');
      } else if (!ALLOWED_TOP_KEYS.has(key)) {
        errors.push('Unknown property "' + key + '".');
      }
    }

    if (obj.version !== Defaults.SETTINGS_VERSION) {
      errors.push('Unsupported settings version (expected ' + Defaults.SETTINGS_VERSION + ').');
    }

    if (
      typeof obj.scrollStep !== 'number' ||
      !Number.isInteger(obj.scrollStep) ||
      obj.scrollStep < Defaults.SCROLL_STEP_MIN ||
      obj.scrollStep > Defaults.SCROLL_STEP_MAX
    ) {
      errors.push(
        'scrollStep must be an integer between ' +
          Defaults.SCROLL_STEP_MIN +
          ' and ' +
          Defaults.SCROLL_STEP_MAX +
          '.'
      );
    }

    if (typeof obj.smoothScroll !== 'boolean') {
      errors.push('smoothScroll must be a boolean.');
    }

    const defaults = Defaults.createDefaultSettings();
    const cleanKeybinds = {};
    for (let i = 0; i < Defaults.ACTION_IDS.length; i += 1) {
      const id = Defaults.ACTION_IDS[i];
      cleanKeybinds[id] = defaults.keybinds[id];
    }

    if (!isPlainObject(obj.keybinds)) {
      errors.push('keybinds must be an object.');
    } else {
      const bindKeys = Object.getOwnPropertyNames(obj.keybinds);
      for (let i = 0; i < bindKeys.length; i += 1) {
        const key = bindKeys[i];
        if (FORBIDDEN_KEYS.has(key)) {
          errors.push('Forbidden keybind property "' + key + '" is not allowed.');
          continue;
        }
        if (!Defaults.ACTION_ID_SET.has(key)) {
          errors.push('Unknown keybind action "' + key + '".');
          continue;
        }
        const value = obj.keybinds[key];
        if (typeof value !== 'string' || !Keybinds.isValidSequence(value)) {
          errors.push('Invalid keybind sequence for "' + key + '".');
          continue;
        }
        cleanKeybinds[key] = value;
      }
    }

    if (errors.length > 0) {
      return { ok: false, errors: errors };
    }

    return {
      ok: true,
      settings: {
        version: Defaults.SETTINGS_VERSION,
        scrollStep: obj.scrollStep,
        smoothScroll: obj.smoothScroll,
        keybinds: cleanKeybinds
      }
    };
  }

  function getUtf8ByteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).byteLength;
    }
    return str.length * 3;
  }

  function parseImportJson(rawText) {
    if (typeof rawText !== 'string') {
      return { ok: false, errors: ['Import data must be text.'] };
    }
    if (rawText.trim().length === 0) {
      return { ok: false, errors: ['Import file is empty.'] };
    }
    if (getUtf8ByteLength(rawText) > MAX_IMPORT_BYTES) {
      return { ok: false, errors: ['Import file exceeds the 32 KB size limit.'] };
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_err) {
      return { ok: false, errors: ['File is not valid JSON.'] };
    }

    if (hasForbiddenKeyDeep(parsed)) {
      return { ok: false, errors: ['File contains forbidden prototype keys.'] };
    }

    return validateSettings(parsed);
  }

  function normalizeStoredSettings(raw) {
    const Defaults = ns.Defaults;
    const Keybinds = ns.Keybinds;
    const fallback = Defaults.createDefaultSettings();

    if (!isPlainObject(raw) || hasForbiddenKeyDeep(raw)) {
      return fallback;
    }

    const strict = validateSettings(raw);
    if (strict.ok) {
      return strict.settings;
    }

    if (
      typeof raw.scrollStep === 'number' &&
      Number.isInteger(raw.scrollStep) &&
      raw.scrollStep >= Defaults.SCROLL_STEP_MIN &&
      raw.scrollStep <= Defaults.SCROLL_STEP_MAX
    ) {
      fallback.scrollStep = raw.scrollStep;
    }

    if (typeof raw.smoothScroll === 'boolean') {
      fallback.smoothScroll = raw.smoothScroll;
    }

    if (isPlainObject(raw.keybinds)) {
      for (let i = 0; i < Defaults.ACTION_IDS.length; i += 1) {
        const id = Defaults.ACTION_IDS[i];
        if (Object.prototype.hasOwnProperty.call(raw.keybinds, id)) {
          const val = raw.keybinds[id];
          if (typeof val === 'string' && Keybinds.isValidSequence(val)) {
            fallback.keybinds[id] = val;
          }
        }
      }
    }

    return fallback;
  }

  function serializeSettings(settings) {
    const result = validateSettings(settings);
    const data = result.ok ? result.settings : ns.Defaults.createDefaultSettings();
    return JSON.stringify(data, null, 2) + '\n';
  }

  async function loadSettings() {
    if (
      typeof browser === 'undefined' ||
      !browser.storage ||
      !browser.storage.local
    ) {
      return ns.Defaults.createDefaultSettings();
    }
    const stored = await browser.storage.local.get(STORAGE_KEY);
    return normalizeStoredSettings(stored ? stored[STORAGE_KEY] : undefined);
  }

  async function saveSettings(settings) {
    const result = validateSettings(settings);
    if (!result.ok) {
      throw new Error(result.errors.join(' '));
    }
    if (
      typeof browser !== 'undefined' &&
      browser.storage &&
      browser.storage.local
    ) {
      const payload = {};
      payload[STORAGE_KEY] = result.settings;
      await browser.storage.local.set(payload);
    }
    return result.settings;
  }

  ns.Settings = Object.freeze({
    STORAGE_KEY: STORAGE_KEY,
    MAX_IMPORT_BYTES: MAX_IMPORT_BYTES,
    validateSettings: validateSettings,
    parseImportJson: parseImportJson,
    normalizeStoredSettings: normalizeStoredSettings,
    serializeSettings: serializeSettings,
    loadSettings: loadSettings,
    saveSettings: saveSettings
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
