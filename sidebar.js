const $ = id => document.getElementById(id);
function render(d) {
  $("status").textContent = "Elemento inspecionado.";
  $("result").hidden = false;
  $("tag").textContent = "<" + d.tag + ">";
  $("selectors").innerHTML = "";
  d.candidates.forEach(c => {
    const div = document.createElement("div"); div.className = "candidate";
    const strong = document.createElement("strong"); strong.textContent = `${c.kind} — ${c.matches} correspondência(s)`;
    const code = document.createElement("div"); code.textContent = c.selector;
    const small = document.createElement("small"); small.textContent = c.value || "";
    const btn = document.createElement("button"); btn.textContent = "Copiar seletor";
    btn.onclick = () => navigator.clipboard.writeText(c.selector);
    div.append(strong, code, small, btn); $("selectors").append(div);
  });
  $("attrs").textContent = JSON.stringify(d.attributes, null, 2);
  $("classes").textContent = d.classes.join(" ");
  $("dynamic").textContent = d.dynamicClasses.length ? "Classes possivelmente dinâmicas: " + d.dynamicClasses.join(" ") : "Nenhuma classe suspeita detectada.";
  $("text").textContent = d.text || "(sem texto)";
  $("html").textContent = d.outerHTML;
  const best = d.candidates.find(c => c.matches === 1) || d.candidates[0];
  const loc = best ? best.selector : "SELETOR_AQUI";
  const type = best && best.kind === "XPath" ? "xpath=" : "css=";
  $("selenium").textContent = `*** Test Cases ***\nInspecionar elemento\n    Wait Until Element Is Visible    ${type}${loc}\n`;
  $("browser").textContent = `*** Test Cases ***\nInspecionar elemento\n    Wait For Elements State    ${type}${loc}    visible\n`;
}
$("pick").addEventListener("click", async () => {
  $("status").textContent = "Ative a página e clique no elemento desejado.";
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) browser.tabs.sendMessage(tabs[0].id, { type: "QLI_START_PICKER" }).catch(() => { $("status").textContent = "Não foi possível iniciar. Recarregue a página e tente novamente."; });
});
browser.runtime.onMessage.addListener(msg => { if (msg && msg.type === "QLI_INSPECTION_UPDATED") render(msg.data); });
browser.storage.local.get("lastInspection").then(r => { if (r.lastInspection) render(r.lastInspection); });
