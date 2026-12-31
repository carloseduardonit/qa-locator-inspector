browser.browserAction.onClicked.addListener(async tab => {
    try { await browser.sidebarAction.open(); } catch (e) {}
    if (!tab || !tab.id) return;
    try {
        await browser.tabs.sendMessage(tab.id, {type: "QLI_START_PICKER"}, {frameId: 0});
    } catch (e) {
        console.error("Não foi possível iniciar o seletor:", e);
    }
});

browser.runtime.onMessage.addListener((message, sender) => {
    if (!message || !message.type) return;

    if (message.type === "QLI_ELEMENT_SELECTED") {
        const data = {
            ...message.data,
            frameId: sender.frameId || 0,
            tabId: sender.tab ? sender.tab.id : null,
            inspectedAt: new Date().toISOString()
        };

        return browser.storage.local.set({lastInspection: data}).then(() =>
            browser.runtime.sendMessage({
                type: "QLI_INSPECTION_UPDATED",
                data
            }).catch(() => {})
        );
    }

    if (message.type === "QLI_PICKER_STATUS") {
        browser.runtime.sendMessage({
            type: "QLI_PICKER_STATUS",
            status: message.status
        }).catch(() => {});
    }
});
