// QA Locator Inspector - background script (Firefox WebExtensions)
const SIDEBAR_URL = "sidebar.html";

browser.browserAction.onClicked.addListener(async () => {
  try {
    await browser.sidebarAction.open();
  } catch (error) {
    console.error("Não foi possível abrir o painel:", error);
  }
});

browser.runtime.onMessage.addListener(async (message) => {
  if (message?.type === "QLI_GET_ACTIVE_TAB") {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    return tab ? { tabId: tab.id, url: tab.url, title: tab.title } : null;
  }
  if (message?.type === "QLI_START_PICKER" || message?.type === "QLI_STOP_PICKER") {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return { ok: false, error: "Aba ativa não encontrada." };
    try {
      await browser.tabs.sendMessage(tab.id, message);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: "Não foi possível acessar esta página. Recarregue a aba e tente novamente." };
    }
  }
  if (message?.type === "QLI_EVALUATE_SELECTOR") {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return { count: 0, error: "Aba ativa não encontrada." };
    try {
      return await browser.tabs.sendMessage(tab.id, message);
    } catch (error) {
      return { count: 0, error: "Recarregue a página para ativar o inspetor." };
    }
  }
});