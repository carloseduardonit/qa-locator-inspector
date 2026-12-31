const $ = (id) => document.getElementById(id);
let currentData = null;

function setStatus(message) { $("status").textContent = message; }
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    const old = button.textContent;
    button.textContent = "Copiado!";
    setTimeout(() => button.textContent = old, 1200);
  } catch { setStatus("Não foi possível copiar automaticamente. Selecione e copie o conteúdo."); }
}
function uniqueLabel(count) {
  if (count === 1) return ["Único", "count"];
  if (count > 1) return [`${count} correspondências`, "count warn"];
  return ["Não encontrado / inválido", "count bad"];
}
function renderSelector(name, value, count) {
  const [label, cls] = uniqueLabel(count);
  return `<div class="selector"><div class="selector-head"><span class="selector-name">${escapeHtml(name)}</span><span class="${cls}">${label}</span></div><code>${escapeHtml(value)}</code><div class="copy-row"><button class="copy" data-copy="${encodeURIComponent(value)}">Copiar</button></div></div>`;
}
function robotSnippets(data, framework) {
  const xpath = data.xpath;
  const css = data.css;
  const lines = [];
  if (framework === "both" || framework === "selenium") {
    lines.push({title:"Robot Framework · SeleniumLibrary", code:`*** Settings ***\nLibrary    SeleniumLibrary\n\n*** Test Cases ***\nValidar elemento\n    Page Should Contain Element    xpath:${xpath}`});
  }
  if (framework === "both" || framework === "browser") {
    lines.push({title:"Robot Framework · Browser", code:`*** Settings ***\nLibrary    Browser\n\n*** Test Cases ***\nValidar elemento\n    Get Element States    ${css}    contains    visible`});
  }
  if (framework === "python") {
    lines.push({title:"Python · Selenium", code:`element = driver.find_element(By.XPATH, ${JSON.stringify(xpath)})`});
    lines.push({title:"Python · Playwright", code:`element = page.locator(${JSON.stringify(css)})\nassert element.count() == 1`});
  }
  if (framework === "both") {
    lines.push({title:"Python · Selenium", code:`element = driver.find_element(By.XPATH, ${JSON.stringify(xpath)})`});
    lines.push({title:"Python · Playwright", code:`element = page.locator(${JSON.stringify(css)})\nassert element.count() == 1`});
  }
  return lines;
}
function render(data) {
  currentData = data;
  $("empty").hidden = true;
  $("results").hidden = false;
  $("tag").textContent = `<${data.tag}>`;
  const rows = [["ID",data.id],["Name",data.name],["Role",data.role],["ARIA",data.aria],["Test ID",data.testId]];
  $("metadata").innerHTML = rows.filter(x => x[1]).map(([k,v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join("") || "<dt>—</dt><dd>Sem atributos identificadores.</dd>";
  $("text-preview").textContent = data.text ? `Texto: ${data.text}` : "Sem texto visível.";
  $("selectors").innerHTML =
    renderSelector("XPath relativo / absoluto", data.xpath, data.xpathCount) +
    renderSelector("CSS Selector", data.css, data.cssCount);
  $("attributes").textContent = JSON.stringify(data.attributes, null, 2);
  renderSnippets();
}
function renderSnippets() {
  if (!currentData) return;
  $("snippets").innerHTML = robotSnippets(currentData, $("framework").value).map((s,i) =>
    `<div class="snippet"><strong>${escapeHtml(s.title)}</strong><button class="copy" data-snippet="${i}">Copiar</button><pre>${escapeHtml(s.code)}</pre></div>`
  ).join("");
  $("snippets").querySelectorAll("[data-snippet]").forEach(button => {
    button.addEventListener("click", () => {
      const snippet = robotSnippets(currentData, $("framework").value)[Number(button.dataset.snippet)];
      copyText(snippet.code, button);
    });
  });
}
$("pick").addEventListener("click", async () => {
  const result = await browser.runtime.sendMessage({type:"QLI_START_PICKER"});
  if (result?.ok) {
    $("pick").disabled = true; $("stop").disabled = false;
    setStatus("Passe o cursor sobre o elemento e clique. Pressione Esc para cancelar.");
  } else setStatus(result?.error || "Não foi possível iniciar a seleção. Recarregue a página.");
});
$("stop").addEventListener("click", async () => {
  await browser.runtime.sendMessage({type:"QLI_STOP_PICKER"});
  $("pick").disabled = false; $("stop").disabled = true;
  setStatus("Seleção cancelada.");
});
$("framework").addEventListener("change", renderSnippets);
$("selectors").addEventListener("click", event => {
  const button = event.target.closest("[data-copy]");
  if (button) copyText(decodeURIComponent(button.dataset.copy), button);
});
$("copy-attrs").addEventListener("click", event => {
  if (currentData) copyText(JSON.stringify(currentData.attributes, null, 2), event.currentTarget);
});
browser.runtime.onMessage.addListener(message => {
  if (message?.type === "QLI_ELEMENT_SELECTED") {
    $("pick").disabled = false; $("stop").disabled = true;
    render(message.data);
    setStatus("Elemento inspecionado. Confira a unicidade antes de usar em testes.");
  }
  if (message?.type === "QLI_PICKER_CANCELLED") {
    $("pick").disabled = false; $("stop").disabled = true;
    setStatus("Seleção cancelada.");
  }
});
