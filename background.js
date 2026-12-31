const sidebar = browser.sidebarAction;
browser.browserAction.onClicked.addListener(async () => {
  try { await sidebar.open(); } catch (e) { }
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) browser.tabs.sendMessage(tabs[0].id, { type: "QLI_START_PICKER" }).catch(() => { });
});
browser.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg && msg.type === "QLI_ELEMENT_SELECTED") {
    await browser.storage.local.set({ lastInspection: msg.data, sourceTabId: sender.tab ? sender.tab.id : null });
    browser.runtime.sendMessage({ type: "QLI_INSPECTION_UPDATED", data: msg.data }).catch(() => { });
  }
});
