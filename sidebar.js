const $ = id => document.getElementById(id);
let currentData = null;
let currentSnippet = "";

function bestCandidate(data) {
  return data.candidates.find(item => item.matches === 1) ||
         data.candidates.find(item => item.strategy === "css") ||
         data.candidates[0];
}
function locator(data) {
  const item = bestCandidate(data);
  return item ? {selector: item.selector, strategy: item.strategy} : {selector: "SELETOR_AQUI", strategy: "css"};
}
function makeSnippet(data, framework) {
  const loc = locator(data);
  const s = loc.selector;
  const css = loc.strategy === "xpath" ? null : s;
  const xp = loc.strategy === "xpath" ? s : null;
  const q = value => JSON.stringify(value);
  switch (framework) {
    case "seleniumlibrary":
      return `*** Test Cases ***\nValidar elemento\n    Wait Until Element Is Visible    ${xp ? "xpath:" + s : "css:" + s}\n`;
    case "robotbrowser":
      return `*** Test Cases ***\nValidar elemento\n    Wait For Elements State    ${xp ? "xpath=" + s : "css=" + s}    visible\n`;
    case "cypress":
      return `// Cypress\ncy.${xp ? `xpath(${q(s)})` : `get(${q(s)})`}.should('be.visible');`;
    case "playwright-js":
      return `// Playwright — JavaScript\nawait page.locator(${q(xp ? "xpath=" + s : s)}).waitFor({ state: 'visible' });`;
    case "playwright-python":
      return `# Playwright — Python\nawait page.locator(${q(xp ? "xpath=" + s : s)}).wait_for(state="visible")`;
    case "selenium-python":
      return `# Selenium WebDriver — Python\nfrom selenium.webdriver.common.by import By\n\nlocator = (By.XPATH, ${q(s)}) if ${Boolean(xp)} else (By.CSS_SELECTOR, ${q(s)})\nelement = driver.find_element(*locator)\n`;
    case "selenium-java":
      return `// Selenium WebDriver — Java\nWebElement element = driver.findElement(${xp ? `By.xpath(${q(s)})` : `By.cssSelector(${q(s)})`});`;
    case "webdriverio":
      return `// WebdriverIO\nconst element = await ${xp ? `$(${q("xpath/" + s)})` : `$(${q(s)})`};\nawait element.waitForDisplayed();`;
    case "puppeteer":
      return `// Puppeteer\nconst element = await page.waitForSelector(${q(xp ? "xpath/" + s : s)});`;
    case "appium-web":
      return `// Appium — contexto Web\nconst element = await driver.findElement(${xp ? `'-xpath', ${q(s)}` : `'-css selector', ${q(s)}`});`;
    default:
      return "// Selecione um framework.";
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
$("framework").addEventListener("change", updateSnippet);
$("copySnippet").addEventListener("click", () => {
  if (currentSnippet) navigator.clipboard.writeText(currentSnippet);
});
$("pick").addEventListener("click", async () => {
  $("status").textContent = "Clique no elemento desejado na página. Esc cancela.";
  const tabs = await browser.tabs.query({active: true, currentWindow: true});
  if (!tabs[0]) return;
  browser.tabs.sendMessage(tabs[0].id, {type: "QLI_START_PICKER"}).catch(() => {
    $("status").textContent = "Não foi possível iniciar. Recarregue a página e tente novamente.";
  });
});
browser.runtime.onMessage.addListener(message => {
  if (message?.type === "QLI_INSPECTION_UPDATED") render(message.data);
});
browser.storage.local.get("lastInspection").then(result => {
  if (result.lastInspection) render(result.lastInspection);
});
