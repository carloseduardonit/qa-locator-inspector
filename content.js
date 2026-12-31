(() => {
  if (window.__qliInstalled) return;
  window.__qliInstalled = true;

  let picking = false;
  let hovered = null;
  let oldOutline = "";
  let lastSearchElements = [];

  const suspiciousClass = value =>
    /^(g1z|css-|sc-|jsx-|_)[\w-]{3,}$/i.test(value) ||
    /^[a-f0-9]{7,}$/i.test(value) ||
    value.length > 28 ||
    /\d{4,}/.test(value);

  const cssString = value => String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const cssEscape = value => {
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(value);
    return String(value).replace(/([^a-zA-Z0-9_-])/g, "\\$1");
  };
  const cssCount = selector => {
    try { return document.querySelectorAll(selector).length; }
    catch (_) { return -1; }
  };
  const xpathCount = xpath => {
    try {
      return document.evaluate(xpath, document, null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null).snapshotLength;
    } catch (_) { return -1; }
  };
  const xpathLiteral = value => {
    const s = String(value);
    if (!s.includes("'")) return "'" + s + "'";
    if (!s.includes('"')) return '"' + s + '"';
    const parts = s.split("'");
    const args = [];
    parts.forEach((part, index) => {
      if (index) args.push('"\'"');
      if (part) args.push("'" + part + "'");
    });
    return "concat(" + args.join(", ") + ")";
  };

  function elementPath(el) {
    const chain = [];
    let node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      let part = node.tagName.toLowerCase();
      if (node.id && cssCount("#" + cssEscape(node.id)) === 1) {
        part += "#" + cssEscape(node.id);
        chain.unshift(part);
        break;
      }
      const siblings = node.parentElement
        ? [...node.parentElement.children].filter(item => item.tagName === node.tagName)
        : [];
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
      chain.unshift(part);
      node = node.parentElement;
    }
    return chain.join(" > ");
  }

  function absoluteXPath(el) {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1) {
      let index = 1;
      let sibling = node.previousElementSibling;
      while (sibling) {
        if (sibling.tagName === node.tagName) index++;
        sibling = sibling.previousElementSibling;
      }
      const sameTag = node.parentElement
        ? [...node.parentElement.children].filter(item => item.tagName === node.tagName).length
        : 1;
      parts.unshift(node.tagName.toLowerCase() + (sameTag > 1 ? `[${index}]` : ""));
      node = node.parentElement;
    }
    return "/" + parts.join("/");
  }

  function inspect(el) {
    const tag = el.tagName.toLowerCase();
    const attributes = {};
    [...el.attributes].forEach(attr => { attributes[attr.name] = attr.value; });
    const candidates = [];
    const add = (kind, selector, description, strategy = "css") => {
      if (!selector || candidates.some(item => item.strategy === strategy && item.selector === selector)) return;
      const matches = strategy === "xpath" ? xpathCount(selector) : cssCount(selector);
      candidates.push({ kind, selector, description, strategy, matches });
    };

    const preferred = [
      "data-testid", "data-test", "data-qa", "data-cy", "data-test-id",
      "componentkey", "id", "name", "aria-label", "title", "placeholder",
      "alt", "role", "type", "href"
    ];
    preferred.forEach(name => {
      const value = el.getAttribute(name);
      if (!value) return;
      const selector = name === "id" ? "#" + cssEscape(value) : `${tag}[${name}="${cssString(value)}"]`;
      add(name, selector, `Atributo ${name}`);
    });

    const stableClasses = [...el.classList].filter(name => !suspiciousClass(name));
    if (stableClasses.length) {
      add("Classes estáveis", tag + stableClasses.map(name => "." + cssEscape(name)).join(""),
        "Classes sem padrão dinâmico aparente");
    }

    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 250);
    if (text && text.length <= 80) {
      add("Texto (XPath)", `//${tag}[normalize-space(.)=${xpathLiteral(text)}]`,
        "Texto visível; pode mudar com idioma ou conteúdo", "xpath");
    }

    const structural = elementPath(el);
    if (structural) add("CSS estrutural", structural, "Caminho estrutural; pode mudar com o DOM");
    add("XPath absoluto", absoluteXPath(el), "Último recurso; sensível a alterações no DOM", "xpath");

    candidates.sort((a, b) => (a.matches === 1 ? 0 : 1) - (b.matches === 1 ? 0 : 1));

    const parent = el.parentElement;
    const ancestors = [];
    let current = parent;
    while (current && ancestors.length < 5) {
      ancestors.push({ tag: current.tagName.toLowerCase(), id: current.id || "", classes: [...current.classList].slice(0, 8) });
      current = current.parentElement;
    }

    return {
      tag, attributes, classes: [...el.classList],
      dynamicClasses: [...el.classList].filter(suspiciousClass), text,
      outerHTML: el.outerHTML.slice(0, 6000),
      parent: parent ? parent.tagName.toLowerCase() : null,
      ancestors, candidates
    };
  }

  function restoreHover() {
    if (hovered) {
      hovered.style.outline = oldOutline;
      hovered = null;
      oldOutline = "";
    }
  }

  function onMove(event) {
    if (!picking) return;
    const target = event.composedPath ? event.composedPath().find(item => item instanceof Element) : event.target;
    if (!(target instanceof Element) || target === hovered) return;
    restoreHover();
    hovered = target;
    oldOutline = target.style.outline;
    target.style.outline = "2px solid #e67e22";
    target.style.outlineOffset = "2px";
  }

  function stopPicker() {
    picking = false;
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKey, true);
    restoreHover();
  }

  function onClick(event) {
    if (!picking) return;
    const target = event.composedPath ? event.composedPath().find(item => item instanceof Element) : event.target;
    if (!(target instanceof Element)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const data = inspect(target);
    stopPicker();
    browser.runtime.sendMessage({ type: "QLI_ELEMENT_SELECTED", data }).catch(() => { });
  }

  function onKey(event) {
    if (event.key === "Escape" && picking) stopPicker();
  }

  function isVisible(el) {
    if (!el.getClientRects().length) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== "hidden" && style.display !== "none";
  }

  function searchElements(rawQuery) {
    const query = String(rawQuery || "").trim();
    lastSearchElements = [];
    if (!query) return { total: 0, results: [], error: "Digite um termo para pesquisar." };

    let mode = "text/atributos";
    let value = query;
    let exactNodes = null;
    const prefix = query.match(/^(tag|id|class|name|text|placeholder|role|attr):([\s\S]+)$/i);

    try {
      if (/^css:/i.test(query)) {
        mode = "seletor CSS";
        exactNodes = [...document.querySelectorAll(query.slice(4).trim())];
      } else if (/^xpath:/i.test(query)) {
        mode = "XPath";
        const expression = query.slice(6).trim();
        const snapshot = document.evaluate(expression, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        exactNodes = [];
        for (let i = 0; i < snapshot.snapshotLength; i++) {
          const node = snapshot.snapshotItem(i);
          if (node instanceof Element) exactNodes.push(node);
        }
      } else if (prefix) {
        mode = prefix[1].toLowerCase();
        value = prefix[2].trim().toLowerCase();
      } else if (/^[#.\[]/.test(query) || query.includes(">") || query.includes("[")) {
        try {
          mode = "seletor CSS";
          exactNodes = [...document.querySelectorAll(query)];
        } catch (_) {
          mode = "text/atributos";
        }
      }
    } catch (error) {
      return { total: 0, results: [], error: `Consulta inválida: ${error.message}` };
    }

    const scored = [];
    if (exactNodes) {
      exactNodes.forEach((el, index) => scored.push({ el, score: index, reason: mode }));
    } else {
      const elements = [...document.querySelectorAll("*")];
      const ignored = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "META", "LINK", "HEAD"]);
      const q = value.toLowerCase();

      elements.forEach(el => {
        if (ignored.has(el.tagName)) return;
        const attrs = [...el.attributes].map(attr => [attr.name.toLowerCase(), String(attr.value).toLowerCase()]);
        const text = String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        let score = 999;
        let reason = "";
        const attrMatch = (name, val) => {
          if (val === q) { score = Math.min(score, 1); reason = `atributo ${name} exato`; }
          else if (val.includes(q)) { score = Math.min(score, 3); reason = `atributo ${name}`; }
        };

        if (mode === "tag") {
          if (el.tagName.toLowerCase() === q) { score = 1; reason = "tag HTML"; }
          else if (el.tagName.toLowerCase().includes(q)) { score = 3; reason = "tag HTML"; }
        } else if (mode === "id") {
          if (el.id) attrMatch("id", el.id.toLowerCase());
        } else if (mode === "class") {
          [...el.classList].forEach(cls => attrMatch("class", cls.toLowerCase()));
        } else if (mode === "name" || mode === "placeholder" || mode === "role") {
          const v = el.getAttribute(mode);
          if (v) attrMatch(mode, v.toLowerCase());
        } else if (mode === "text") {
          if (text === q) { score = 1; reason = "texto exato"; }
          else if (text.includes(q)) { score = 4 + Math.min(text.length / 1000, 2); reason = "texto"; }
        } else if (mode === "attr") {
          const equalsAt = q.indexOf("=");
          if (equalsAt > 0) {
            const attrName = q.slice(0, equalsAt).trim();
            const expected = q.slice(equalsAt + 1).trim().replace(/^(["'])(.*)\1$/, "$2");
            attrs.forEach(([name, val]) => {
              if (name === attrName && val === expected) { score = 1; reason = `atributo ${name} exato`; }
              else if (name === attrName && val.includes(expected)) { score = 3; reason = `atributo ${name}`; }
            });
          } else {
            attrs.forEach(([name, val]) => {
              if (name.includes(q)) { score = Math.min(score, 2); reason = `nome do atributo ${name}`; }
              else if (val.includes(q)) attrMatch(name, val);
            });
          }
        } else {
          if (el.tagName.toLowerCase() === q) { score = 2; reason = "tag HTML"; }
          attrs.forEach(([name, val]) => {
            const priority = /^(id|name|data-testid|data-test|data-qa|data-cy|aria-label)$/.test(name);
            if (val === q) { score = Math.min(score, priority ? 0 : 1); reason = `atributo ${name}`; }
            else if (val.includes(q)) { score = Math.min(score, priority ? 2 : 4); reason = `atributo ${name}`; }
          });
          if (text === q) { score = Math.min(score, 3); reason = "texto exato"; }
          else if (text.includes(q)) { score = Math.min(score, 6 + Math.min(text.length / 1000, 2)); reason = "texto"; }
        }
        if (score < 999) scored.push({ el, score, reason });
      });
    }

    scored.sort((a, b) => a.score - b.score || Number(isVisible(b.el)) - Number(isVisible(a.el)) ||
      String(a.el.innerText || a.el.textContent || "").length - String(b.el.innerText || b.el.textContent || "").length);

    const total = scored.length;
    const limited = scored.slice(0, 50);
    lastSearchElements = limited.map(item => item.el);
    const results = limited.map((item, index) => {
      const el = item.el;
      const rawText = String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
      const text = rawText.length > 105 ? rawText.slice(0, 102) + "…" : rawText;
      const classes = [...el.classList].slice(0, 3).join(".");
      const identity = el.id ? `#${el.id}` : (classes ? `.${classes}` : "");
      return {
        index,
        tag: el.tagName.toLowerCase(),
        identity,
        text: text || "(sem texto)",
        reason: item.reason,
        visible: isVisible(el)
      };
    });
    return { total, results, mode };
  }

  function selectSearchResult(index) {
    const el = lastSearchElements[Number(index)];
    if (!el || !el.isConnected) return { ok: false, error: "O elemento não está mais disponível. Faça a pesquisa novamente." };
    el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    const previousOutline = el.style.outline;
    const previousOffset = el.style.outlineOffset;
    el.style.outline = "3px solid #e67e22";
    el.style.outlineOffset = "2px";
    window.setTimeout(() => {
      if (el.isConnected) {
        el.style.outline = previousOutline;
        el.style.outlineOffset = previousOffset;
      }
    }, 1800);
    const data = inspect(el);
    browser.runtime.sendMessage({ type: "QLI_ELEMENT_SELECTED", data }).catch(() => { });
    return { ok: true };
  }

  function onGlobalShortcut(event) {
    const key = String(event.key || "").toLowerCase();
    if (!picking && (event.ctrlKey || event.metaKey) && key === "f" && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      browser.runtime.sendMessage({ type: "QLI_OPEN_SEARCH" }).catch(() => { });
    }
  }

  function onMessage(message) {
    if (message?.type === "QLI_START_PICKER") {
      stopPicker();
      picking = true;
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("click", onClick, true);
      document.addEventListener("keydown", onKey, true);
      return { ok: true };
    }
    if (message?.type === "QLI_SEARCH_ELEMENTS") {
      return searchElements(message.query);
    }
    if (message?.type === "QLI_SELECT_SEARCH_RESULT") {
      return selectSearchResult(message.index);
    }
    return undefined;
  }

  document.addEventListener("keydown", onGlobalShortcut, true);
  browser.runtime.onMessage.addListener(onMessage);
})();
