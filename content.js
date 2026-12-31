(()=>{if(window.__qliInstalled)return;window.__qliInstalled=true;let picking=false,hovered=null,overlay=null;
const unstable=/^(g1z|css-|sc-|jsx-|_[a-z0-9]{5,}|[a-f0-9]{8,})/i;
const attrs=["data-testid","data-test","data-qa","data-cy","name","aria-label","title","placeholder"];
const generated=c=>unstable.test(c)||/\d{5,}/.test(c)||c.length>32;
const esc=s=>CSS.escape?CSS.escape(s):String(s).replace(/([^a-zA-Z0-9_-])/g,"\\$1");
const q=s=>`"${String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"')}"`;
const lit=s=>!s.includes("'")?`'${s}'`:!s.includes('"')?`"${s}"`:`concat(${s.split("'").map((p,i)=>(i?',"\',"':'')+`'${p}'`).join("")})`;
const cssCount=(s,r=document)=>{try{return r.querySelectorAll(s).length}catch(e){return -1}};
const xpCount=(s,r=document)=>{try{return r.evaluate(s,r,null,XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,null).snapshotLength}catch(e){return -1}};
function overlayBox(){if(overlay?.isConnected)return;overlay=document.createElement("div");overlay.id="__qli_overlay";Object.assign(overlay.style,{position:"fixed",zIndex:"2147483647",pointerEvents:"none",border:"2px solid #2563eb",background:"rgba(37,99,235,.12)",boxSizing:"border-box",display:"none"});document.documentElement.appendChild(overlay)}
function deepPoint(x,y){let e=document.elementFromPoint(x,y);while(e?.shadowRoot){const n=e.shadowRoot.elementFromPoint?.(x,y);if(!n||n===e)break;e=n}return e}
function mark(e){overlayBox();if(!e)return;const r=e.getBoundingClientRect();Object.assign(overlay.style,{display:"block",left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"})}
function stop(){picking=false;hovered=null;if(overlay)overlay.style.display="none";document.removeEventListener("mousemove",move,true);document.removeEventListener("click",click,true);document.removeEventListener("keydown",key,true)}
function move(e){if(!picking)return;hovered=deepPoint(e.clientX,e.clientY);mark(hovered)}
function click(e){if(!picking)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const p=e.composedPath?.()||[];const el=p.find(n=>n?.nodeType===1&&n!==overlay)||hovered||e.target;stop();browser.runtime.sendMessage({type:"QLI_ELEMENT_SELECTED",data:inspect(el)})}
function key(e){if(e.key==="Escape"){stop();browser.runtime.sendMessage({type:"QLI_PICKER_CANCELLED"})}}
function start(){if(picking)return;picking=true;overlayBox();document.addEventListener("mousemove",move,true);document.addEventListener("click",click,true);document.addEventListener("keydown",key,true)}
function absoluteXPath(el){let a=[],n=el;while(n?.nodeType===1){let s=n.localName,p=n.parentElement;if(p){let same=[...p.children].filter(x=>x.localName===n.localName);if(same.length>1)s+=`[${same.indexOf(n)+1}]`}a.unshift(s);n=p}return "/"+a.join("/")}
function inspect(el){const tag=el.localName, candidates=[], add=(type,selector,note)=>{if(!selector||candidates.some(c=>c.type===type&&c.selector===selector))return;const count=type==="xpath"?xpCount(selector):cssCount(selector);candidates.push({type,selector,note,count,unique:count===1})};
 if(el.id&&!/^[a-f0-9-]{20,}$/i.test(el.id)){add("css","#"+esc(el.id),"ID");add("xpath",`//*[@id=${lit(el.id)}]`,"ID")}
 for(const a of attrs){const v=el.getAttribute(a);if(v){add("css",`${tag}[${a}=${q(v)}]`,a);add("xpath",`//${tag}[@${a}=${lit(v)}]`,a)}}
 for(const a of ["role","type"]){const v=el.getAttribute(a);if(v)add("css",`${tag}[${a}=${q(v)}]`,a)}
 const role=el.getAttribute("role");if(role)add("xpath",`//${tag}[@role=${lit(role)}]`,"role");
 const stable=[...el.classList].filter(c=>!generated(c));if(stable.length)add("css",tag+stable.slice(0,2).map(c=>"."+esc(c)).join(""),"classes não classificadas como geradas");
 // Para ícones/SVG internos, procurar um ancestral semântico (button, link, label etc.).
 let ancestor=el.parentElement;
 while(ancestor && ancestor!==document.documentElement){
   const at=attrs.find(a=>ancestor.hasAttribute(a));
   const av=at?ancestor.getAttribute(at):"";
   if(at && av){
     const aTag=ancestor.localName;
     add("css",`${aTag}[${at}=${q(av)}] ${tag}`,`ancestral ${at}`);
     add("xpath",`//${aTag}[@${at}=${lit(av)}]//*[local-name()=${lit(tag)}]`,`ancestral ${at}`);
     break;
   }
   ancestor=ancestor.parentElement;
 }
 const text=(el.innerText||el.textContent||"").trim().replace(/\s+/g," ");if(text&&text.length<=100){add("xpath",`//${tag}[normalize-space(.)=${lit(text)}]`,"texto exato");if(text.length>4)add("xpath",`//${tag}[contains(normalize-space(.), ${lit(text.slice(0,60))})]`,"texto parcial")}
 let n=el,parts=[];while(n?.nodeType===1&&n!==document.documentElement){let s=n.localName,sc=[...n.classList].filter(c=>!generated(c)).slice(0,1);if(sc.length)s+="."+esc(sc[0]);const p=n.parentElement;if(p){const peers=[...p.children].filter(x=>x.localName===n.localName);if(peers.length>1&&!sc.length)s+=`:nth-of-type(${peers.indexOf(n)+1})`}parts.unshift(s);const candidate=parts.join(" > ");if(cssCount(candidate)===1){add("css",candidate,"estrutura reduzida");break}n=p}
 const abs=absoluteXPath(el);add("xpath",abs,"XPath absoluto — frágil");
 const attributes={};for(const a of el.attributes||[])attributes[a.name]=a.value;
 const classes=[...el.classList],dyn=classes.filter(generated),stableClasses=classes.filter(c=>!generated(c));
 const rootType=el.getRootNode() instanceof ShadowRoot?"shadow-root-aberto":"document";
 const recommended=candidates.find(c=>c.unique&&c.note!=="XPath absoluto — frágil")||candidates.find(c=>c.unique);
 const warnings=[];if(classes.length&&dyn.length===classes.length)warnings.push("Classes parecem geradas/dinâmicas. Evite usá-las como locator.");else if(dyn.length)warnings.push("Há mistura de classes estáveis e possivelmente geradas.");
 if(!candidates.some(c=>c.unique&&["ID",...attrs].includes(c.note)))warnings.push("Nenhum atributo identificador estável e único foi encontrado. Considere adicionar data-testid ou data-qa.");
 if(rootType==="shadow-root-aberto")warnings.push("Elemento em Shadow DOM aberto: CSS/XPath do documento não atravessa automaticamente esta fronteira.");
 return {tag,id:el.id||"",name:el.getAttribute("name")||"",role:el.getAttribute("role")||"",aria:el.getAttribute("aria-label")||"",testId:el.getAttribute("data-testid")||el.getAttribute("data-test")||el.getAttribute("data-qa")||"",text:text.slice(0,220),attributes,candidates,recommended,classInfo:{classes,generatedClasses:dyn,stableClasses,classRisk:!classes.length?"none":dyn.length===classes.length?"high":dyn.length?"medium":"low"},warnings,rootType,framePath:window===window.top?"documento principal":"iframe",absoluteXPath:abs}}
browser.runtime.onMessage.addListener(m=>{if(m?.type==="QLI_START_PICKER")start();if(m?.type==="QLI_STOP_PICKER")stop()});
})();