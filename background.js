const sidebar = browser.sidebarAction;

browser.browserAction.onClicked.addListener(async () => {
  try { await sidebar.open(); } catch (_) {}
  const tabs = await browser.tabs.query({active: true, currentWindow: true});
  if (tabs[0]) {
    browser.tabs.sendMessage(tabs[0].id, {type: "QLI_START_PICKER"}).catch(() => {});
  }
});

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === "QLI_OPEN_SEARCH") {
    browser.storage.local.set({focusElementSearch: true})
      .then(() => sidebar.open())
      .then(() => browser.runtime.sendMessage({type: "QLI_FOCUS_SEARCH"}).catch(() => {}))
      .catch(() => {});
    return;
  }

  if (msg?.type === "QLI_ELEMENT_SELECTED") {
    browser.storage.local.set({
      lastInspection: msg.data,
      sourceTabId: sender.tab?.id ?? null
    }).then(() => {
      browser.runtime.sendMessage({
        type: "QLI_INSPECTION_UPDATED",
        data: msg.data
      }).catch(() => {});
    });
  }
});
