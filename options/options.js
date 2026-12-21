(function (ns) {
  'use strict';

  const Defaults = ns.Defaults;
  const Keybinds = ns.Keybinds;
  const Settings = ns.Settings;

  let settings = Defaults.createDefaultSettings();
  let recordingActionId = null;
  let recordedTokens = [];
  let recorderError = '';
  let statusTimer = null;

  const statusBanner = document.getElementById('status-banner');
  const conflictsBanner = document.getElementById('conflicts-banner');
  const conflictsList = document.getElementById('conflicts-list');
  const keybindsContainer = document.getElementById('keybinds-container');
  const resetAllBtn = document.getElementById('reset-all-btn');
  const scrollStepRange = document.getElementById('scroll-step-range');
  const scrollStepNumber = document.getElementById('scroll-step-number');
  const smoothScrollToggle = document.getElementById('smooth-scroll-toggle');
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFileInput = document.getElementById('import-file-input');
  const importErrorBox = document.getElementById('import-error');

  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function showStatus(text) {
    if (statusTimer !== null) {
      window.clearTimeout(statusTimer);
    }
    statusBanner.textContent = text;
    statusBanner.hidden = false;
    statusTimer = window.setTimeout(function () {
      statusTimer = null;
      statusBanner.hidden = true;
    }, 2000);
  }

  function showImportErrors(errors) {
    clearChildren(importErrorBox);
    if (!errors || errors.length === 0) {
      importErrorBox.hidden = true;
      return;
    }
    const ul = document.createElement('ul');
    for (let i = 0; i < errors.length; i += 1) {
      const li = document.createElement('li');
      li.textContent = errors[i];
      ul.appendChild(li);
    }
    importErrorBox.appendChild(ul);
    importErrorBox.hidden = false;
  }

  function getActionLabel(actionId) {
    const action = Defaults.ACTION_BY_ID[actionId];
    return action ? action.label : actionId;
  }

  function renderConflicts() {
    clearChildren(conflictsList);
    const conflicts = Keybinds.detectConflicts(settings.keybinds);
    if (conflicts.length === 0) {
      conflictsBanner.hidden = true;
      return;
    }

    for (let i = 0; i < conflicts.length; i += 1) {
      const c = conflicts[i];
      const li = document.createElement('li');
      if (c.type === 'duplicate') {
        const names = c.actions.map(getActionLabel).join(', ');
        li.textContent = '"' + c.sequence + '" is bound to multiple actions: ' + names + '.';
      } else {
        li.textContent =
          '"' +
          c.shorterSeq +
          '" (' +
          getActionLabel(c.shorterAction) +
          ') is a prefix of "' +
          c.longerSeq +
          '" (' +
          getActionLabel(c.longerAction) +
          '), so the longer sequence cannot be reached.';
      }
      conflictsList.appendChild(li);
    }

    conflictsBanner.hidden = false;
  }

  async function persistSettings(statusMessage) {
    try {
      settings = await Settings.saveSettings(settings);
      renderConflicts();
      if (statusMessage) {
        showStatus(statusMessage);
      }
    } catch (err) {
      showImportErrors([err && err.message ? err.message : 'Failed to save settings.']);
    }
  }

  function stopRecording() {
    recordingActionId = null;
    recordedTokens = [];
    recorderError = '';
  }

  function startRecording(actionId) {
    recordingActionId = actionId;
    recordedTokens = [];
    recorderError = '';
    renderKeybinds();
  }

  async function saveRecording() {
    if (!recordingActionId || recordedTokens.length === 0) {
      return;
    }
    const seq = Keybinds.formatSequence(recordedTokens);
    if (!Keybinds.isValidSequence(seq)) {
      recorderError = 'Invalid key sequence (max ' + Defaults.MAX_SEQUENCE_LENGTH + ' keys; Escape is reserved).';
      renderKeybinds();
      return;
    }
    settings.keybinds[recordingActionId] = seq;
    stopRecording();
    renderKeybinds();
    await persistSettings('Saved binding');
  }

  function renderKeybinds() {
    clearChildren(keybindsContainer);

    const groups = new Map();
    for (let i = 0; i < Defaults.ACTIONS.length; i += 1) {
      const action = Defaults.ACTIONS[i];
      if (!groups.has(action.category)) {
        groups.set(action.category, []);
      }
      groups.get(action.category).push(action);
    }

    groups.forEach(function (actions, category) {
      const heading = document.createElement('h3');
      heading.textContent = category;
      keybindsContainer.appendChild(heading);

      const table = document.createElement('table');
      table.className = 'keybinds-table';
      const tbody = document.createElement('tbody');

      for (let i = 0; i < actions.length; i += 1) {
        const action = actions[i];
        const currentKey = settings.keybinds[action.id];
        const tr = document.createElement('tr');

        const infoTd = document.createElement('td');
        const labelDiv = document.createElement('div');
        labelDiv.className = 'action-label';
        labelDiv.textContent = action.label;
        const descDiv = document.createElement('div');
        descDiv.className = 'action-desc';
        descDiv.textContent = action.description;
        infoTd.appendChild(labelDiv);
        infoTd.appendChild(descDiv);

        const keyTd = document.createElement('td');
        keyTd.className = 'key-cell';

        if (recordingActionId === action.id) {
          const wrap = document.createElement('div');
          wrap.className = 'recorder-wrap';

          const preview = document.createElement('div');
          preview.className = 'recorder-preview';
          preview.textContent =
            recordedTokens.length > 0
              ? Keybinds.formatSequence(recordedTokens)
              : 'Press keys...';

          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'btn btn-primary btn-small';
          saveBtn.textContent = 'Save';
          saveBtn.disabled = recordedTokens.length === 0;
          saveBtn.addEventListener('click', function () {
            saveRecording();
          });

          const cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'btn btn-small';
          cancelBtn.textContent = 'Cancel';
          cancelBtn.addEventListener('click', function () {
            stopRecording();
            renderKeybinds();
          });

          wrap.appendChild(preview);
          wrap.appendChild(saveBtn);
          wrap.appendChild(cancelBtn);
          keyTd.appendChild(wrap);

          if (recorderError) {
            const errDiv = document.createElement('div');
            errDiv.className = 'recorder-error';
            errDiv.textContent = recorderError;
            keyTd.appendChild(errDiv);
          }
        } else {
          const keyBtn = document.createElement('button');
          keyBtn.type = 'button';
          keyBtn.className = 'key-btn';
          if (currentKey === '') {
            keyBtn.classList.add('key-btn-unbound');
            keyBtn.textContent = 'Unbound';
          } else {
            keyBtn.textContent = currentKey;
          }
          keyBtn.addEventListener('click', function () {
            startRecording(action.id);
          });
          keyTd.appendChild(keyBtn);
        }

        const controlsTd = document.createElement('td');
        controlsTd.className = 'controls-cell';

        const unbindBtn = document.createElement('button');
        unbindBtn.type = 'button';
        unbindBtn.className = 'btn btn-small';
        unbindBtn.textContent = 'Unbind';
        unbindBtn.disabled = currentKey === '';
        unbindBtn.addEventListener('click', async function () {
          stopRecording();
          settings.keybinds[action.id] = '';
          renderKeybinds();
          await persistSettings('Unbound ' + action.label);
        });

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn btn-small';
        resetBtn.textContent = 'Reset';
        resetBtn.disabled = currentKey === action.defaultKey;
        resetBtn.addEventListener('click', async function () {
          stopRecording();
          settings.keybinds[action.id] = action.defaultKey;
          renderKeybinds();
          await persistSettings('Reset ' + action.label);
        });

        controlsTd.appendChild(unbindBtn);
        controlsTd.appendChild(resetBtn);

        tr.appendChild(infoTd);
        tr.appendChild(keyTd);
        tr.appendChild(controlsTd);
        tbody.appendChild(tr);
      }

      table.appendChild(tbody);
      keybindsContainer.appendChild(table);
    });
  }

  function renderScrollSettings() {
    scrollStepRange.value = String(settings.scrollStep);
    scrollStepNumber.value = String(settings.scrollStep);
    smoothScrollToggle.checked = settings.smoothScroll;
  }

  function renderAll() {
    renderKeybinds();
    renderScrollSettings();
    renderConflicts();
  }

  function clampScrollStep(value) {
    const parsed = parseInt(String(value), 10);
    if (!Number.isInteger(parsed)) {
      return settings.scrollStep;
    }
    return Math.min(
      Defaults.SCROLL_STEP_MAX,
      Math.max(Defaults.SCROLL_STEP_MIN, parsed)
    );
  }

  window.addEventListener('keydown', function (event) {
    if (!recordingActionId) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      stopRecording();
      renderKeybinds();
      return;
    }

    const token = Keybinds.eventToToken(event);
    if (!token) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (token === '<Escape>' || token.endsWith('-Escape>')) {
      recorderError = 'Escape is reserved and cannot be bound.';
      renderKeybinds();
      return;
    }

    if (recordedTokens.length >= Defaults.MAX_SEQUENCE_LENGTH) {
      recorderError = 'Maximum sequence length is ' + Defaults.MAX_SEQUENCE_LENGTH + ' keys.';
      renderKeybinds();
      return;
    }

    recordedTokens.push(token);
    recorderError = '';
    renderKeybinds();
  }, true);

  resetAllBtn.addEventListener('click', async function () {
    stopRecording();
    showImportErrors([]);
    settings = Defaults.createDefaultSettings();
    renderAll();
    await persistSettings('All settings reset to defaults');
  });

  scrollStepRange.addEventListener('input', function () {
    scrollStepNumber.value = scrollStepRange.value;
  });

  scrollStepRange.addEventListener('change', async function () {
    settings.scrollStep = clampScrollStep(scrollStepRange.value);
    renderScrollSettings();
    await persistSettings('Saved scroll step');
  });

  scrollStepNumber.addEventListener('change', async function () {
    settings.scrollStep = clampScrollStep(scrollStepNumber.value);
    renderScrollSettings();
    await persistSettings('Saved scroll step');
  });

  smoothScrollToggle.addEventListener('change', async function () {
    settings.smoothScroll = Boolean(smoothScrollToggle.checked);
    await persistSettings('Saved scroll preference');
  });

  exportBtn.addEventListener('click', function () {
    showImportErrors([]);
    const json = Settings.serializeSettings(settings);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ghetto-vimium-settings.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showStatus('Exported JSON backup');
  });

  importBtn.addEventListener('click', function () {
    showImportErrors([]);
    importFileInput.value = '';
    importFileInput.click();
  });

  importFileInput.addEventListener('change', async function () {
    const file = importFileInput.files && importFileInput.files[0];
    if (!file) {
      return;
    }
    if (file.size > Settings.MAX_IMPORT_BYTES) {
      showImportErrors(['Import file exceeds the 32 KB size limit.']);
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch (_err) {
      showImportErrors(['Could not read the selected file.']);
      return;
    }

    const result = Settings.parseImportJson(text);
    if (!result.ok) {
      showImportErrors(result.errors);
      return;
    }

    stopRecording();
    showImportErrors([]);
    settings = result.settings;
    renderAll();
    await persistSettings('Imported settings');
  });

  Settings.loadSettings().then(function (loaded) {
    settings = loaded;
    renderAll();
  }).catch(function () {
    settings = Defaults.createDefaultSettings();
    renderAll();
  });
})(globalThis.GhettoVimium = globalThis.GhettoVimium || {});
