(function () {
  'use strict';

  const MAX_URL_LENGTH = 2048;

  function isSafeNavigableUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
      return null;
    }
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return null;
    } catch (_err) {
      return null;
    }
  }

  function isValidTabId(tabId) {
    return typeof tabId === 'number' && Number.isInteger(tabId) && tabId >= 0;
  }

  async function switchRelativeTab(senderTab, delta) {
    if (!senderTab || typeof senderTab.windowId !== 'number' || !isValidTabId(senderTab.id)) {
      return { ok: false, error: 'missing_sender_tab' };
    }
    const tabs = await browser.tabs.query({ windowId: senderTab.windowId, hidden: false });
    if (!Array.isArray(tabs) || tabs.length === 0) {
      return { ok: false, error: 'no_tabs' };
    }
    tabs.sort(function (a, b) {
      return a.index - b.index;
    });
    const currentIndex = tabs.findIndex(function (tab) {
      return tab.id === senderTab.id;
    });
    if (currentIndex === -1) {
      return { ok: false, error: 'tab_not_found' };
    }
    const targetIndex = (currentIndex + delta + tabs.length) % tabs.length;
    await browser.tabs.update(tabs[targetIndex].id, { active: true });
    return { ok: true };
  }

  async function handleMessage(message, sender) {
    if (!sender || sender.id !== browser.runtime.id) {
      return { ok: false, error: 'unauthorized_sender' };
    }
    if (!message || typeof message !== 'object' || Array.isArray(message) || typeof message.type !== 'string') {
      return { ok: false, error: 'invalid_message' };
    }

    const senderTab = sender.tab;

    try {
      switch (message.type) {
        case 'tab:prev':
          return await switchRelativeTab(senderTab, -1);

        case 'tab:next':
          return await switchRelativeTab(senderTab, 1);

        case 'tab:close':
          if (!senderTab || !isValidTabId(senderTab.id)) {
            return { ok: false, error: 'missing_sender_tab' };
          }
          await browser.tabs.remove(senderTab.id);
          return { ok: true };

        case 'tab:restore': {
          const sessions = await browser.sessions.getRecentlyClosed({ maxResults: 1 });
          if (!Array.isArray(sessions) || sessions.length === 0) {
            return { ok: false, error: 'no_closed_sessions' };
          }
          const entry = sessions[0];
          const sessionId =
            (entry.tab && entry.tab.sessionId) ||
            (entry.window && entry.window.sessionId) ||
            null;
          if (!sessionId) {
            return { ok: false, error: 'missing_session_id' };
          }
          await browser.sessions.restore(sessionId);
          return { ok: true };
        }

        case 'tab:new':
          await browser.tabs.create({ active: true });
          return { ok: true };

        case 'tab:openUrl': {
          const safeUrl = isSafeNavigableUrl(message.url);
          if (!safeUrl) {
            return { ok: false, error: 'unsafe_url' };
          }
          const createProps = {
            url: safeUrl,
            active: Boolean(message.active)
          };
          if (senderTab && isValidTabId(senderTab.id)) {
            createProps.openerTabId = senderTab.id;
          }
          if (senderTab && typeof senderTab.index === 'number' && Number.isInteger(senderTab.index)) {
            createProps.index = senderTab.index + 1;
          }
          await browser.tabs.create(createProps);
          return { ok: true };
        }

        case 'tabs:list': {
          const tabs = await browser.tabs.query({ hidden: false });
          const sanitized = tabs.map(function (tab) {
            return {
              id: tab.id,
              windowId: tab.windowId,
              title: String(tab.title || ''),
              url: String(tab.url || ''),
              active: Boolean(tab.active),
              pinned: Boolean(tab.pinned)
            };
          });
          return { ok: true, tabs: sanitized };
        }

        case 'tabs:activate': {
          if (!isValidTabId(message.tabId)) {
            return { ok: false, error: 'invalid_tab_id' };
          }
          const tab = await browser.tabs.get(message.tabId);
          await browser.tabs.update(tab.id, { active: true });
          if (typeof tab.windowId === 'number') {
            await browser.windows.update(tab.windowId, { focused: true });
          }
          return { ok: true };
        }

        default:
          return { ok: false, error: 'unknown_action' };
      }
    } catch (_err) {
      return { ok: false, error: 'action_failed' };
    }
  }

  if (typeof browser !== 'undefined') {
    if (browser.action && browser.action.onClicked) {
      browser.action.onClicked.addListener(function () {
        browser.runtime.openOptionsPage();
      });
    }
    if (browser.runtime && browser.runtime.onMessage) {
      browser.runtime.onMessage.addListener(handleMessage);
    }
  }
})();
