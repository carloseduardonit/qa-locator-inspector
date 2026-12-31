const $ = id => document.getElementById(id);

function setStatus(text) { $("status").textContent = text; }

function locator(candidate) {
    return candidate.kind === "XPath"
        ? `xpath=${candidate.selector}`
        : `css=${candidate.selector}`;
}

function bestCandidate(candidates) {
    const unique = candidates.filter(c => c.matches === 1);
    const preferred = unique.find(c =>
        c.source.includes("data-testid") ||
        c.source.includes("data-qa") ||
        c.source.includes("componentkey") ||
        c.source.includes("id") ||
        c.source.includes("name")
    );
    return preferred || unique.find(c =>
        c.kind === "CSS" && !c.source.includes("absoluto")
    ) || unique[0] || candidates[0];
}

function render(data) {
    $("result").hidden = false;
    $("tag").textContent = `<${data.tag}>`;
    $("context").textContent =
        `${data.parentTag ? "Pai: <" + data.parentTag + "> · " : ""}` +
        (data.shadowDOM ? "Shadow DOM aberto" : "DOM principal");

    $("attrs").textContent = JSON.stringify(data.attributes, null, 2);
    $("classes").textContent = data.stableClasses.join(" ") || "(nenhuma)";
    $("dynamic").textContent = data.dynamicClasses.join(" ") || "(nenhuma detectada)";
    $("children").textContent = data.childTags.map(x => `<${x}>`).join("\\n") || "(sem filhos)";
    $("text").textContent = data.text || "(sem texto)";
    $("html").textContent = data.outerHTML || "(indisponível)";

    const box = $("selectors");
    box.replaceChildren();

    data.candidates.forEach(candidate => {
        const card = document.createElement("div");
        card.className = "candidate " +
            (candidate.matches === 1 ? "unique" :
             candidate.matches > 1 ? "multiple" : "");

        const heading = document.createElement("strong");
        heading.textContent = `${candidate.kind} — ${
            candidate.matches < 0 ? "contagem indisponível" :
            candidate.matches + " correspondência(s)"
        }`;

        const code = document.createElement("pre");
        code.textContent = candidate.selector;

        const note = document.createElement("small");
        note.textContent = candidate.source || "";

        const copy = document.createElement("button");
        copy.textContent = "Copiar seletor";
        copy.addEventListener("click", async () => {
            await navigator.clipboard.writeText(candidate.selector);
            setStatus("Seletor copiado.");
        });

        card.append(heading, code, note, copy);
        box.appendChild(card);
    });

    const best = bestCandidate(data.candidates);
    if (!best) return;

    const selected = locator(best);

    $("selenium").textContent =
`*** Test Cases ***
Validar elemento HTML
    Wait Until Element Is Visible    ${selected}
`;

    $("browserCode").textContent =
`*** Test Cases ***
Validar elemento HTML
    Wait For Elements State    ${selected}    visible
`;

    setStatus(`Elemento <${data.tag}> inspecionado. Seletor sugerido: ${best.kind}.`);
}

async function startPicker() {
    try {
        const [tab] = await browser.tabs.query({active: true, currentWindow: true});
        if (!tab || !tab.id) throw new Error("Aba ativa não encontrada.");

        await browser.tabs.sendMessage(
            tab.id,
            {type: "QLI_START_PICKER"},
            {frameId: 0}
        );

        setStatus("Clique no elemento HTML desejado. ESC cancela.");
    } catch (error) {
        setStatus("Não foi possível iniciar. Recarregue a página e tente novamente.");
    }
}

async function copyCode(id) {
    await navigator.clipboard.writeText($(id).textContent);
    setStatus("Código copiado.");
}

$("pick").addEventListener("click", startPicker);
$("copySelenium").addEventListener("click", () => copyCode("selenium"));
$("copyBrowser").addEventListener("click", () => copyCode("browserCode"));

browser.runtime.onMessage.addListener(message => {
    if (message && message.type === "QLI_INSPECTION_UPDATED") render(message.data);
    if (message && message.type === "QLI_PICKER_STATUS") setStatus(message.status);
});

browser.storage.local.get("lastInspection").then(result => {
    if (result.lastInspection) render(result.lastInspection);
});
