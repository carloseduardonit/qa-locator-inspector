(() => {
  if (window.__qliInstalled) return;
  window.__qliInstalled = true;

  let picking = false;
  let hovered = null;
  let oldOutline = "";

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
      return document.evaluate(
        xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null
      ).snapshotLength;
    } catch (_) { return -1; }
  };
  const xpathLiteral = value => {
    const s = String(value);
    if (!s.includes("'")) return "'" + s + "'";
    if (!s.includes('"')) return '"' + s + '"';
    const parts = s.split("'");
    const args = [];
    parts.forEach((part, index) => {
      if (index) args.push("\"'\"");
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
      candidates.push({kind, selector, description, strategy, matches});
    };

    const preferred = [
      "data-testid", "data-test", "data-qa", "data-cy", "data-test-id",
      "componentkey", "id", "name", "aria-label", "title", "placeholder",
      "alt", "role", "type", "href"
    ];
    preferred.forEach(name => {
      const value = el.getAttribute(name);
      if (!value) return;
      let selector;
      if (name === "id") selector = "#" + cssEscape(value);
      else selector = `${tag}[${name}="${cssString(value)}"]`;
      add(name, selector, `Atributo ${name}`);
    });

    const stableClasses = [...el.classList].filter(name => !suspiciousClass(name));
    if (stableClasses.length) {
      const selector = tag + stableClasses.map(name => "." + cssEscape(name)).join("");
      add("Classes estáveis", selector, "Classes sem padrão dinâmico aparente");
    }

    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 250);
    if (text && text.length <= 80) {
      add("Texto (XPath)", `//${tag}[normalize-space(.)=${xpathLiteral(text)}]`,
          "Texto visível; pode mudar com idioma ou conteúdo", "xpath");
    }

    const structural = elementPath(el);
    if (structural) add("CSS estrutural", structural, "Caminho estrutural; pode mudar com o DOM");
    add("XPath absoluto", absoluteXPath(el), "Último recurso; sensível a alterações no DOM", "xpath");

    candidates.sort((a, b) => {
      const au = a.matches === 1 ? 0 : 1;
      const bu = b.matches === 1 ? 0 : 1;
      return au - bu;
    });

    const parent = el.parentElement;
    const ancestors = [];
    let current = parent;
    while (current && ancestors.length < 5) {
      ancestors.push({
        tag: current.tagName.toLowerCase(),
        id: current.id || "",
        classes: [...current.classList].slice(0, 8)
      });
      current = current.parentElement;
    }

    return {
      tag,
      attributes,
      classes: [...el.classList],
      dynamicClasses: [...el.classList].filter(suspiciousClass),
      text,
      outerHTML: el.outerHTML.slice(0, 6000),
      parent: parent ? parent.tagName.toLowerCase() : null,
      ancestors,
      candidates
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
    browser.runtime.sendMessage({type: "QLI_ELEMENT_SELECTED", data}).catch(() => {});
  }

  function onKey(event) {
    if (event.key === "Escape" && picking) stopPicker();
  }

  browser.runtime.onMessage.addListener(message => {
    if (message?.type === "QLI_START_PICKER") {
      stopPicker();
      picking = true;
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("click", onClick, true);
      document.addEventListener("keydown", onKey, true);
    }
  });
})();
