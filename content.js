(() => {
  if (window.__qliInstalled) return;
  window.__qliInstalled = true;

  let picking = false;
  let hovered = null;
  let overlay = null;

  const cssEscape = (value) => {
    if (window.CSS?.escape) return CSS.escape(value);
    return String(value).replace(/([^a-zA-Z0-9_-])/g, "\\$1");
  };

  function ensureOverlay() {
    if (overlay?.isConnected) return;
    overlay = document.createElement("div");
    overlay.id = "__qli_highlight_overlay__";
    Object.assign(overlay.style, {
      position: "fixed", zIndex: "2147483647", pointerEvents: "none",
      border: "2px solid #2563eb", background: "rgba(37,99,235,.12)",
      boxSizing: "border-box", display: "none"
    });
    document.documentElement.appendChild(overlay);
  }

  function highlight(el) {
    ensureOverlay();
    if (!el || el === overlay) return;
    const r = el.getBoundingClientRect();
    Object.assign(overlay.style, {
      display: "block", left: `${r.left}px`, top: `${r.top}px`,
      width: `${r.width}px`, height: `${r.height}px`
    });
  }

  function stopPicker() {
    picking = false;
    hovered = null;
    if (overlay) overlay.style.display = "none";
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKey, true);
  }

  function onMove(event) {
    if (!picking) return;
    const el = document.elementFromPoint(event.clientX, event.clientY);
    if (!el || el === overlay) return;
    hovered = el;
    highlight(el);
  }

  function onClick(event) {
    if (!picking) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const el = hovered || event.target;
    stopPicker();
    browser.runtime.sendMessage({ type: "QLI_ELEMENT_SELECTED", data: inspectElement(el) });
  }

  function onKey(event) {
    if (event.key === "Escape") {
      stopPicker();
      browser.runtime.sendMessage({ type: "QLI_PICKER_CANCELLED" });
    }
  }

  function startPicker() {
    if (picking) return;
    picking = true;
    ensureOverlay();
    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
  }

  function xpathLiteral(value) {
    if (!value.includes("'")) return `'${value}'`;
    if (!value.includes('"')) return `"${value}"`;
    return `concat(${value.split("'").map((part, i) => (i ? `,"'",` : "") + `'${part}'`).join("")})`;
  }

  function getXPath(el) {
    if (el.id) {
      const byId = `//*[@id=${xpathLiteral(el.id)}]`;
      try { if (document.evaluate(byId, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null).snapshotLength === 1) return byId; } catch {}
    }
    const parts = [];
    let node = el;
    while (node && node.nodeType === Node.ELEMENT_NODE) {
      let part = node.localName;
      if (node.id) {
        part += `[@id=${xpathLiteral(node.id)}]`;
        parts.unshift(part);
        break;
      }
      const parent = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter(x => x.localName === node.localName);
        if (same.length > 1) part += `[${same.indexOf(node) + 1}]`;
      }
      parts.unshift(part);
      node = parent;
    }
    return "/" + parts.join("/");
  }

  function getCss(el) {
    if (el.id) {
      const selector = `#${cssEscape(el.id)}`;
      try { if (document.querySelectorAll(selector).length === 1) return selector; } catch {}
    }
    const attrs = ["data-testid", "data-test", "data-qa", "name", "aria-label"];
    for (const attr of attrs) {
      const value = el.getAttribute(attr);
      if (value) {
        const selector = `${el.localName}[${attr}="${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`;
        try { if (document.querySelectorAll(selector).length === 1) return selector; } catch {}
      }
    }
    const parts = [];
    let node = el;
    while (node && node.nodeType === Node.ELEMENT_NODE && node !== document.documentElement) {
      let part = node.localName;
      const classes = [...node.classList].filter(Boolean).slice(0, 2);
      if (classes.length) part += classes.map(c => `.${cssEscape(c)}`).join("");
      const parent = node.parentElement;
      if (parent) {
        const peers = [...parent.children].filter(x => x.localName === node.localName);
        if (peers.length > 1 && !classes.length) part += `:nth-of-type(${peers.indexOf(node) + 1})`;
      }
      parts.unshift(part);
      const candidate = parts.join(" > ");
      try { if (document.querySelectorAll(candidate).length === 1) return candidate; } catch {}
      node = parent;
    }
    return parts.join(" > ") || el.localName;
  }

  function countXPath(xpath) {
    try {
      return document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null).snapshotLength;
    } catch { return -1; }
  }

  function inspectElement(el) {
    const attributes = {};
    for (const attr of el.attributes || []) attributes[attr.name] = attr.value;
    const xpath = getXPath(el);
    const css = getCss(el);
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 180);
    const tag = el.localName;
    const id = el.id || "";
    const name = el.getAttribute("name") || "";
    const role = el.getAttribute("role") || "";
    const aria = el.getAttribute("aria-label") || "";
    const testId = el.getAttribute("data-testid") || el.getAttribute("data-test") || el.getAttribute("data-qa") || "";
    return {
      tag, id, name, role, aria, testId, text, attributes,
      xpath, css,
      xpathCount: countXPath(xpath),
      cssCount: (() => { try { return document.querySelectorAll(css).length; } catch { return -1; } })()
    };
  }

  browser.runtime.onMessage.addListener((message) => {
    if (message?.type === "QLI_START_PICKER") startPicker();
    if (message?.type === "QLI_STOP_PICKER") stopPicker();
    if (message?.type === "QLI_EVALUATE_SELECTOR") {
      if (message.strategy === "xpath") return { count: countXPath(message.selector) };
      try { return { count: document.querySelectorAll(message.selector).length }; }
      catch (error) { return { count: -1, error: "CSS inválido." }; }
    }
  });

  window.addEventListener("scroll", () => { if (picking && hovered) highlight(hovered); }, true);
})();