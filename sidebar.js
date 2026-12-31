const $ = id => document.getElementById(id);
let currentData = null;
let currentSnippet = "";
let currentSearchTabId = null;

function bestCandidate(data) {
  return data.candidates.find(item => item.matches === 1) ||
    data.candidates.find(item => item.strategy === "css") || data.candidates[0];
}
function locator(data) {
  const item = bestCandidate(data);
  return item ? { selector: item.selector, strategy: item.strategy } : { selector: "SELETOR_AQUI", strategy: "css" };
}
function makeSnippet(data, framework) {
  const loc = locator(data);
  const s = loc.selector;
  const xp = loc.strategy === "xpath" ? s : null;
  const q = value => JSON.stringify(value);
  switch (framework) {
    case "seleniumlibrary": return `*** Test Cases ***\nValidar elemento\n    Wait Until Element Is Visible    ${xp ? "xpath:" + s : "css:" + s}\n`;
    case "robotbrowser": return `*** Test Cases ***\nValidar elemento\n    Wait For Elements State    ${xp ? "xpath=" + s : "css=" + s}    visible\n`;
    case "cypress": return `// Cypress\ncy.${xp ? `xpath(${q(s)})` : `get(${q(s)})`}.should('be.visible');`;
    case "playwright-js": return `// Playwright — JavaScript\nawait page.locator(${q(xp ? "xpath=" + s : s)}).waitFor({ state: 'visible' });`;
    case "playwright-python": return `# Playwright — Python\nawait page.locator(${q(xp ? "xpath=" + s : s)}).wait_for(state="visible")`;
    case "selenium-python": return `# Selenium WebDriver — Python\nfrom selenium.webdriver.common.by import By\n\nlocator = (By.XPATH, ${q(s)}) if ${Boolean(xp)} else (By.CSS_SELECTOR, ${q(s)})\nelement = driver.find_element(*locator)\n`;
    case "selenium-java": return `// Selenium WebDriver — Java\nWebElement element = driver.findElement(${xp ? `By.xpath(${q(s)})` : `By.cssSelector(${q(s)})`});`;
    case "webdriverio": return `// WebdriverIO\nconst element = await ${xp ? `$(${q("xpath/" + s)})` : `$(${q(s)})`};\nawait element.waitForDisplayed();`;
    case "puppeteer": return `// Puppeteer\nconst element = await page.waitForSelector(${q(xp ? "xpath/" + s : s)});`;
    case "appium-web": return `// Appium — contexto Web\nconst element = await driver.findElement(${xp ? `'-xpath', ${q(s)}` : `'-css selector', ${q(s)}`});`;
    default: return "// Selecione um framework.";
  }
}
function render(data) {
  currentData = data;
  $("status").textContent = "Elemento inspecionado.";
  $("result").hidden = false;
  $("tag").textContent = `<${data.tag}>`;
  const best = bestCandidate(data);
  $("summary").textContent = best
    ? `Melhor candidato: ${best.kind} — ${best.matches} correspondência(s).`
    : "Nenhum seletor candidato encontrado.";
  $("selectors").replaceChildren();
  data.candidates.forEach(candidate => {
    const card = document.createElement("div");
    card.className = "candidate";
    const title = document.createElement("strong");
    title.textContent = `${candidate.kind} — ${candidate.matches < 0 ? "não validado" : candidate.matches + " correspondência(s)"}`;
    const code = document.createElement("div");
    code.textContent = candidate.selector;
    const detail = document.createElement("small");
    detail.textContent = candidate.description;
    const copy = document.createElement("button");
    copy.textContent = "Copiar seletor";
    copy.addEventListener("click", () => navigator.clipboard.writeText(candidate.selector));
    card.append(title, code, detail, copy);
    $("selectors").append(card);
  });
  $("attrs").textContent = JSON.stringify(data.attributes, null, 2);
  $("classes").textContent = data.classes.join(" ") || "(sem classes)";
  $("dynamic").textContent = data.dynamicClasses.length
    ? "Classes potencialmente dinâmicas: " + data.dynamicClasses.join(" ")
    : "Nenhuma classe suspeita detectada pela heurística.";
  $("hierarchy").textContent = JSON.stringify(data.ancestors, null, 2);
  $("text").textContent = data.text || "(sem texto)";
  $("html").textContent = data.outerHTML;
  updateSnippet();
}
function updateSnippet() {
  if (!currentData) return;
  currentSnippet = makeSnippet(currentData, $("framework").value);
  $("snippet").textContent = currentSnippet;
}
function focusSearch() {
  $("elementSearch").focus();
  $("elementSearch").select();
}
async function runElementSearch() {
  const query = $("elementSearch").value.trim();
  if (!query) {
    $("searchSummary").textContent = "Digite um texto, tag, atributo ou seletor.";
    $("searchResults").replaceChildren();
    return;
  }
  $("searchSummary").textContent = "Pesquisando na página…";
  $("searchResults").replaceChildren();
  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs[0]) throw new Error("Não foi possível identificar a aba ativa.");
    currentSearchTabId = tabs[0].id;
    const response = await browser.tabs.sendMessage(currentSearchTabId, { type: "QLI_SEARCH_ELEMENTS", query });
    if (!response) throw new Error("Sem resposta da página. Recarregue a aba e tente novamente.");
    if (response.error) {
      $("searchSummary").textContent = response.error;
      return;
    }
    const shown = response.results.length;
    $("searchSummary").textContent = `${response.total} elemento(s) encontrado(s)${response.total > shown ? ` — exibindo os primeiros ${shown}` : ""}. Clique em um resultado para inspecionar.`;
    response.results.forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "searchResult";
      const title = document.createElement("strong");
      title.textContent = `<${item.tag}> ${item.identity}`.trim();
      const detail = document.createElement("small");
      detail.textContent = `${item.text} · ${item.reason}${item.visible ? "" : " · oculto"}`;
      button.append(title, detail);
      button.addEventListener("click", () => selectSearchResult(item.index));
      $("searchResults").append(button);
    });
    if (!shown) $("searchSummary").textContent = "Nenhum elemento encontrado. Tente outro termo ou use css: ou xpath:.";
  } catch (error) {
    $("searchSummary").textContent = `Falha na pesquisa: ${error.message}`;
  }
}
async function selectSearchResult(index) {
  if (currentSearchTabId === null) return;
  try {
    const response = await browser.tabs.sendMessage(currentSearchTabId, { type: "QLI_SELECT_SEARCH_RESULT", index });
    if (response && response.ok === false) $("searchSummary").textContent = response.error;
    else $("searchSummary").textContent = "Elemento selecionado e enviado para inspeção.";
  } catch (error) {
    $("searchSummary").textContent = `Não foi possível selecionar: ${error.message}`;
  }
}

$("framework").addEventListener("change", updateSnippet);
$("copySnippet").addEventListener("click", () => {
  if (currentSnippet) navigator.clipboard.writeText(currentSnippet);
});
$("pick").addEventListener("click", async () => {
  $("status").textContent = "Clique no elemento desejado na página. Esc cancela.";
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) return;
  browser.tabs.sendMessage(tabs[0].id, { type: "QLI_START_PICKER" }).catch(() => {
    $("status").textContent = "Não foi possível iniciar. Recarregue a página e tente novamente.";
  });
});
$("searchButton").addEventListener("click", runElementSearch);
$("elementSearch").addEventListener("keydown", event => {
  if (event.key === "Enter") runElementSearch();
  if (event.key === "Escape") $("elementSearch").blur();
});
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === "f" && !event.altKey) {
    event.preventDefault();
    focusSearch();
  }
});
browser.runtime.onMessage.addListener(message => {
  if (message?.type === "QLI_INSPECTION_UPDATED") render(message.data);
  if (message?.type === "QLI_FOCUS_SEARCH") focusSearch();
});
browser.storage.local.get(["lastInspection", "focusElementSearch"]).then(result => {
  if (result.lastInspection) render(result.lastInspection);
  if (result.focusElementSearch) {
    focusSearch();
    browser.storage.local.set({ focusElementSearch: false });
  }
});
