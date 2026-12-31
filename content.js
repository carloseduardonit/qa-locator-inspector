(() => {
    if (window.__qliInstalled) return;
    window.__qliInstalled = true;

    let picking = false;
    let highlighted = null;
    let oldOutline = "";
    let oldOffset = "";

    const PRIORITY = [
        "data-testid", "data-test", "data-qa", "data-cy",
        "componentkey", "id", "name", "aria-label", "role",
        "title", "placeholder", "alt", "href", "type"
    ];

    const DYNAMIC = [
        /^(g1z|css-|sc-|jsx-|_)[\w-]{3,}$/i,
        /^[a-f0-9]{8,}$/i,
        /__[a-f0-9]{5,}$/i,
        /-\d{5,}$/i,
        /\d{6,}/
    ];

    const norm = value => String(value || "").replace(/\s+/g, " ").trim();
    const tag = el => el.localName ? el.localName.toLowerCase() : el.tagName.toLowerCase();
    const dynamicClass = value => value.length > 32 || DYNAMIC.some(rx => rx.test(value));

    function cssString(value) {
        return '"' + String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')
            .replace(/\n/g, "\\a ").replace(/\r/g, "\\d ") + '"';
    }

    function xpathLiteral(value) {
        const s = String(value);
        if (!s.includes("'")) return `'${s}'`;
        if (!s.includes('"')) return `"${s}"`;
        return "concat('" + s.split("'").join("',\"'\",'") + "')";
    }

    function rootOf(el) { return el.getRootNode(); }

    function cssCount(selector, root) {
        try { return root.querySelectorAll(selector).length; }
        catch (e) { return -1; }
    }

    function xpathCount(selector, root) {
        if (root instanceof ShadowRoot) return -1;
        try {
            return document.evaluate(
                selector, root, null,
                XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null
            ).snapshotLength;
        } catch (e) { return -1; }
    }

    function add(list, root, kind, selector, source, value = "") {
        if (!selector || list.some(x => x.kind === kind && x.selector === selector)) return;
        const matches = kind === "XPath"
            ? xpathCount(selector, root)
            : cssCount(selector, root);
        list.push({kind, selector, source, value, matches, unique: matches === 1});
    }

    function stableAnchor(el, root) {
        for (const attr of PRIORITY) {
            const value = el.getAttribute(attr);
            if (!value) continue;
            const selector = `${tag(el)}[${attr}=${cssString(value)}]`;
            if (cssCount(selector, root) === 1) return selector;
        }
        return null;
    }

    function segment(el) {
        const name = tag(el);
        const parent = el.parentElement;
        if (!parent) return name;
        const same = [...parent.children].filter(x => tag(x) === name);
        return same.length > 1 ? `${name}:nth-of-type(${same.indexOf(el) + 1})` : name;
    }

    function structuralCSS(el, root) {
        const parts = [];
        let current = el;
        while (current && current.nodeType === 1) {
            const parent = current.parentElement;
            if (parent) {
                const anchor = stableAnchor(parent, root);
                if (anchor) return `${anchor} > ${[...parts, segment(current)].join(" > ")}`;
            }
            parts.unshift(segment(current));
            current = parent;
        }
        return parts.join(" > ");
    }

    function absoluteXPath(el) {
        const parts = [];
        let current = el;
        while (current && current.nodeType === 1) {
            const name = tag(current);
            const parent = current.parentElement;
            const same = parent
                ? [...parent.children].filter(x => tag(x) === name)
                : [];
            const index = same.length > 1 ? `[${same.indexOf(current) + 1}]` : "";
            parts.unshift(name + index);
            current = parent;
        }
        return "/" + parts.join("/");
    }

    function inspect(el) {
        const root = rootOf(el);
        const name = tag(el);
        const attrs = {};
        for (const a of el.attributes) attrs[a.name] = a.value.slice(0, 1000);

        const candidates = [];

        for (const attr of PRIORITY) {
            const value = el.getAttribute(attr);
            if (!value) continue;
            add(candidates, root, "CSS",
                `${name}[${attr}=${cssString(value)}]`,
                `Atributo HTML: ${attr}`, value);
            add(candidates, root, "XPath",
                `//${name}[@${attr}=${xpathLiteral(value)}]`,
                `XPath com atributo: ${attr}`, value);
        }

        for (const attr of el.attributes) {
            if (!attr.name.startsWith("data-")) continue;
            add(candidates, root, "CSS",
                `${name}[${attr.name}=${cssString(attr.value)}]`,
                `Atributo personalizado: ${attr.name}`, attr.value);
        }

        const stable = [...el.classList].filter(c => !dynamicClass(c));
        const dynamic = [...el.classList].filter(dynamicClass);

        for (const cls of stable) {
            add(candidates, root, "CSS",
                `${name}.${CSS.escape(cls)}`,
                "Classe CSS aparentemente estável", cls);
        }

        if (stable.length > 1) {
            add(candidates, root, "CSS",
                name + stable.map(c => "." + CSS.escape(c)).join(""),
                "Combinação de classes estáveis", stable.join(" "));
        }

        if (el.id) {
            add(candidates, root, "CSS", `#${CSS.escape(el.id)}`, "ID do elemento", el.id);
        }

        add(candidates, root, "CSS", name, "Seletor pela tag HTML", name);

        const text = norm(el.innerText || el.textContent);
        if (text && text.length <= 150) {
            add(candidates, root, "XPath",
                `//${name}[normalize-space(.)=${xpathLiteral(text)}]`,
                "Texto visível do elemento", text);
        }

        add(candidates, root, "CSS", structuralCSS(el, root),
            "Estrutura DOM com âncora estável");
        add(candidates, root, "XPath", absoluteXPath(el),
            "XPath absoluto — último recurso");

        return {
            tag: name,
            attributes: attrs,
            classes: [...el.classList],
            stableClasses: stable,
            dynamicClasses: dynamic,
            text: text.slice(0, 1000),
            outerHTML: el.outerHTML.slice(0, 8000),
            parentTag: el.parentElement ? tag(el.parentElement) : null,
            childTags: [...el.children].map(tag),
            shadowDOM: root instanceof ShadowRoot,
            candidates
        };
    }

    function restore() {
        if (!highlighted) return;
        highlighted.style.outline = oldOutline;
        highlighted.style.outlineOffset = oldOffset;
        highlighted = null;
    }

    function highlight(el) {
        if (!el || el === highlighted) return;
        restore();
        highlighted = el;
        oldOutline = el.style.outline;
        oldOffset = el.style.outlineOffset;
        el.style.setProperty("outline", "2px solid #e67e22", "important");
        el.style.setProperty("outline-offset", "2px", "important");
    }

    function eventElement(event) {
        const path = event.composedPath ? event.composedPath() : [];
        return path.find(x => x && x.nodeType === 1) ||
            (event.target && event.target.nodeType === 1 ? event.target : null);
    }

    function stop(status) {
        picking = false;
        document.removeEventListener("mousemove", onMove, true);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("keydown", onKey, true);
        restore();
        browser.runtime.sendMessage({type: "QLI_PICKER_STATUS", status}).catch(() => {});
    }

    function onMove(event) {
        if (picking) highlight(eventElement(event));
    }

    function onClick(event) {
        if (!picking) return;
        const el = eventElement(event);
        if (!el) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        const data = inspect(el);
        stop("Elemento inspecionado.");
        browser.runtime.sendMessage({type: "QLI_ELEMENT_SELECTED", data}).catch(() => {});
    }

    function onKey(event) {
        if (event.key === "Escape" && picking) {
            event.preventDefault();
            stop("Seleção cancelada.");
        }
    }

    function start() {
        if (picking) stop("Seleção reiniciada.");
        picking = true;
        document.addEventListener("mousemove", onMove, true);
        document.addEventListener("click", onClick, true);
        document.addEventListener("keydown", onKey, true);
        browser.runtime.sendMessage({
            type: "QLI_PICKER_STATUS",
            status: "Selecione uma tag HTML. Pressione ESC para cancelar."
        }).catch(() => {});
    }

    browser.runtime.onMessage.addListener(message => {
        if (message && message.type === "QLI_START_PICKER") start();
    });
})();
