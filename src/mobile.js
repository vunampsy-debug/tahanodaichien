"use strict";

// Use the same edge events as direction + power. The engine owns all costs and chains.
const defaults={size:100,opacity:78,quick:true,reverse:false,buzz:false,light:false};
const controlsKey="tahano.mobile.v1";
const preview=byId("preview");
const groups=[touch.querySelector(".touch-movement"),touch.querySelector(".touch-actions")];
let options={...defaults,x0:0,x1:0,y0:0,y1:0};
try { Object.assign(options,JSON.parse(localStorage.getItem(controlsKey))); } catch {}
function positionControls() {
  const width=touch.clientWidth;
  for (const [i,group] of groups.entries()) {
    const right=Boolean(i)!==options.reverse;
    const x=clamp(Number(options["x"+i])||0,0,1);
    const y=clamp(Number(options["y"+i])||0,0,1);
    const dx=Math.max(0,width/2-group.offsetWidth-4)*x;
    const dy=Math.max(0,touch.clientHeight*.78-group.offsetHeight-10)*y;
    group.style.transform="translate("+(right?-dx:dx)+"px,"+(-dy)+"px)";
    const handle=preview.children[i];
    handle.style.left=((right?68:0)+(right?-17:17)*x)+"%";
    handle.style.bottom=(5+48*y)+"%";
  }
}
function applyControls() {
  for (const name of Object.keys(defaults)) {
    const el=byId(name);
    if (el.type==="checkbox") {
      el.checked=!!options[name];
      touch.classList.toggle(name,el.checked);
    } else {
      el.value=options[name];
      touch.style.setProperty("--"+name,Number(el.value)/100);
    }
  }
  preview.style.setProperty("--size",Number(byId("size").value)/100);
  preview.style.setProperty("--opacity",Number(byId("opacity").value)/100);
  positionControls();
  try { localStorage.setItem(controlsKey,JSON.stringify(options)); } catch {}
}
for(const name of Object.keys(defaults)) byId(name).oninput=({target})=>{
  options[name]=target.type==="checkbox"?target.checked:Number(target.value);
  applyControls();
};
byId("reset-touch").onclick=()=>{
  options={...defaults,x0:0,x1:0,y0:0,y1:0};
  selectTouchMode("arrows");
  applyControls();
};
[...preview.children].forEach((button,i)=>{
  button.onpointerdown=e=>button.setPointerCapture(e.pointerId);
  button.onpointermove=e=>{
    if (!button.hasPointerCapture(e.pointerId)) return;
    const r=preview.getBoundingClientRect();
    const pos=(e.clientX-r.left)/r.width;
    const right=Boolean(i)!==options.reverse;
    options["x"+i]=clamp(((right?1-pos:pos)-.16)/.17,0,1);
    options["y"+i]=clamp(((r.bottom-e.clientY)/r.height-.23)/.48,0,1);
    applyControls();
  };
});
applyControls();
const observeLayout=new ResizeObserver(positionControls);
for(const el of [touch,...groups]) observeLayout.observe(el);

window.tahanoPause=()=>{
  clearPad();
  resumePracticeOnClose=false;
  if (game && !paused) setPause(true);
};
window.tahanoBack=()=>{
  if (needsLandscape()) return false;
  const dialog=document.querySelector("dialog[open]");
  if (download.open) byId("cancel-art").click();
  else if (dialog) dialog.close();
  else if (screen==="setup") show("home");
  else if(net&&game?.phase==="matchEnd")backToRoom();
  else if (net || game?.phase==="matchEnd") show("setup");
  else if (game) setPause(!paused);
  else return false;
  return true;
};
if(navigator.userAgent.includes("TahanoAndroid/")) {
  fullscreenButton.hidden=battleFullscreen.hidden=true;
}
const currentBuild=document.querySelector('meta[name="build"]').content;
byId("build-id").textContent=byId("home-build").textContent=currentBuild.slice(0,8);
let checkedAt=-Infinity, checking=false;
window.checkTahanoVersion=async()=>{
  if (screen!=="home" || document.hidden || checking || performance.now()-checkedAt<15000) return;
  checking=true;
  const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),6500);
  try {
    const response=await fetch("/version.json",{cache:"no-store",signal:abort.signal});
    if (!response.ok) return;
    const {version}=await response.json();
    if (!/^[a-f0-9]{16}$/.test(version)) return;
    if (version===currentBuild) {
      checkedAt=performance.now();
      sessionStorage.removeItem("tahano.reload");
      return;
    }
    const safe=()=>screen==="home" && !document.hidden && !document.querySelector("dialog[open]");
    if (!safe()) return;
    checkedAt=performance.now();
    const previous=sessionStorage.getItem("tahano.reload");
    if (previous===version) return;
    // Avoid reloading into a different deployment while the CDN is switching.
    const index=await fetch("/",{cache:"no-store",signal:abort.signal});
    if (!index.ok || !(await index.text()).includes('name="build" content="'+version+'"') || !safe()) return;
    const message=byId("update-message");
    message.textContent="Đang cập nhật trò chơi…";
    message.hidden=false;
    setTimeout(()=>{
      message.hidden=true;
      if (!safe()) return;
      try { sessionStorage.setItem("tahano.reload",version); } catch { return; }
      location.reload();
    },700);
  } catch { /* A network error must not interrupt play. */ }
  finally { checking=false; clearTimeout(timer); }
};
document.addEventListener("visibilitychange",window.checkTahanoVersion);
window.addEventListener("pageshow",window.checkTahanoVersion);
window.addEventListener("focus",window.checkTahanoVersion);
const rotateGate=byId("rotate");
rotateGate.oncancel=e=>e.preventDefault();
function syncOrientation() {
  if (needsLandscape()) {
    window.tahanoPause();
    if (!rotateGate.open) rotateGate.showModal();
  } else if (rotateGate.open) {
    rotateGate.close();
    window.checkTahanoVersion();
  }
}
portraitMode.addEventListener("change",syncOrientation);
touchScreen.addEventListener("change",syncOrientation);
byId("rotate-action").onclick=async()=>{
  byId("rotate-note").textContent="Nếu màn hình chưa xoay, hãy tắt khóa xoay và cầm điện thoại theo chiều ngang.";
  if (navigator.userAgent.includes("TahanoAndroid/")) {
    location.href="tahano://landscape";
    return;
  }
  if (!fullscreenElement()) await fullscreenButton.onclick();
  await lockLandscape();
};
syncOrientation();
window.addEventListener("online",window.checkTahanoVersion);
setInterval(window.checkTahanoVersion,60000);
