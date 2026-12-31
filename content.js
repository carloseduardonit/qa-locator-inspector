(() => {
  if (window.__qliInstalled) return;
  window.__qliInstalled = true;
  let picking = false, previous = null;

  const suspicious = c => /^(g1z|css-|sc-|jsx-|_)[\w-]{3,}$/i.test(c) ||
    /^[a-f0-9]{7,}$/i.test(c) || c.length > 28 || /\d{4,}/.test(c);

  const esc = s => (window.CSS && CSS.escape) ? CSS.escape(s) : s.replace(/[^\w-]/g, "\\$&");
  const count = selector => { try { return document.querySelectorAll(selector).length; } catch(e) { return -1; } };
  const xpathCount = xp => {
    try { return document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null).snapshotLength; }
    catch(e) { return -1; }
  };
  const xpLiteral = s => {
    if (!s.includes("'")) return "'" + s + "'";
    if (!s.includes('"')) return '"' + s + '"';
    return "concat('" + s.split("'").join("',\"'\",'") + "')";
  };
  function build(el) {
    const tag = el.tagName.toLowerCase();
    const attrs = {};
    for (const a of el.attributes) attrs[a.name] = a.value;
    const candidates = [];
    const add = (kind, selector, value) => {
      if (!selector || candidates.some(x => x.selector === selector)) return;
      candidates.push({kind, selector, matches: kind === "XPath" ? xpathCount(selector) : count(selector), value});
    };
    ["data-testid","data-test","data-qa","data-cy","id","name","aria-label","title","placeholder","componentkey"].forEach(a => {
      const v = el.getAttribute(a);
      if (v) {
        const css = `[${a}="${CSS.escape ? CSS.escape(v) : v.replace(/"/g,'\\"')}"]`;
        add("CSS", css, a + "=" + v);
        add("XPath", `//${tag}[@${a}=${xpLiteral(v)}]`, a + "=" + v);
      }
    });
    const stableClasses = [...el.classList].filter(c => !suspicious(c));
    if (stableClasses.length) add("CSS", tag + stableClasses.map(c => "." + esc(c)).join(""), "classes não suspeitas");
    if (tag === "a" && el.getAttribute("href")) add("CSS", `a[href="${(el.getAttribute("href")||"").replace(/"/g,'\\"')}"]`, "href");
    if (el.textContent.trim() && el.textContent.trim().length < 90 && !el.children.length) {
      const t = el.textContent.trim();
      add("XPath", `//${tag}[normalize-space(.)=${xpLiteral(t)}]`, "texto exato");
    }
    let chain = [], node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      let part = node.tagName.toLowerCase();
      if (node.id) { part += "#" + esc(node.id); chain.unshift(part); break; }
      const siblings = node.parentElement ? [...node.parentElement.children].filter(x => x.tagName === node.tagName) : [];
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node)+1})`;
      chain.unshift(part); node = node.parentElement;
    }
    add("CSS", chain.join(" > "), "estrutura DOM (fallback)");
    let xp = "", n = el;
    while (n && n.nodeType === 1) {
      let idx = 1, sib = n.previousElementSibling;
      while (sib) { if (sib.tagName === n.tagName) idx++; sib = sib.previousElementSibling; }
      xp = "/" + n.tagName.toLowerCase() + (n.parentElement && [...n.parentElement.children].filter(x=>x.tagName===n.tagName).length>1 ? `[${idx}]` : "") + xp;
      n = n.parentElement;
    }
    add("XPath", xp, "XPath absoluto (último recurso)");
    return {
      tag, attributes: attrs, classes: [...el.classList],
      dynamicClasses: [...el.classList].filter(suspicious),
      text: (el.innerText || el.textContent || "").trim().slice(0,500),
      outerHTML: el.outerHTML.slice(0,5000), candidates
    };
  }
  function clear() {
    if (previous) { previous.style.outline = ""; previous.style.outlineOffset = ""; }
    previous = null;
  }
  function onMove(e) {
    if (!picking) return;
    if (previous && previous !== e.target) previous.style.outline = "";
    previous = e.target;
    previous.style.outline = "2px solid #e67e22";
    previous.style.outlineOffset = "2px";
  }
  function onClick(e) {
    if (!picking) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    picking = false; document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    const data = build(e.target); clear();
    browser.runtime.sendMessage({type:"QLI_ELEMENT_SELECTED", data}).catch(()=>{});
  }
  browser.runtime.onMessage.addListener(msg => {
    if (msg && msg.type === "QLI_START_PICKER") {
      picking = true;
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("click", onClick, true);
    }
  });
})();
