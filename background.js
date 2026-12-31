async function activeTab(){const [t]=await browser.tabs.query({active:true,currentWindow:true});return t}
async function sendFrames(tabId,msg){let frames=[{frameId:0}];try{frames=await browser.webNavigation.getAllFrames({tabId})||frames}catch(e){}const r=await Promise.allSettled(frames.map(f=>browser.tabs.sendMessage(tabId,msg,{frameId:f.frameId})));return r.some(x=>x.status==="fulfilled")}
browser.browserAction.onClicked.addListener(()=>browser.sidebarAction.open());
browser.runtime.onMessage.addListener((m,s)=>{
 if(m?.type==="QLI_START_PICKER"||m?.type==="QLI_STOP_PICKER")return activeTab().then(async t=>t?.id?({ok:await sendFrames(t.id,m)}):({ok:false,error:"Aba ativa não encontrada."}));
 if(m?.type==="QLI_ELEMENT_SELECTED"||m?.type==="QLI_PICKER_CANCELLED")return browser.runtime.sendMessage({type:m.type,data:m.data||null,frameUrl:s?.url||"",frameId:s?.frameId??0}).catch(()=>undefined);
});