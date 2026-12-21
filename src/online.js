"use strict";
let net=null;
const netCode=document.getElementById("net-code");
const netStatus=document.getElementById("net-status");
const netPing=document.getElementById("net-ping");
const netVersion=document.querySelector('meta[name="build"]').content;
const netLimit=9;
function onlineSetup(message=""){
  byId("setup-mode").textContent="Online 1v1";
  byId("setup-title").textContent="Chọn võ sĩ của bạn";
  byId("roster1").hidden=byId("lineup1").hidden=true;
  byId("difficulty").parentElement.hidden=true;
  netCode.readOnly=!!net;
  byId("net-leave").hidden=!net;
  byId("net-copy").hidden=!net || !!net.side;
  netStatus.textContent=message;
  if(message)document.querySelector(".setup-grid").scrollTop=0;
  const joining=netCode.value.trim()!=="";
  byId("net-panel").classList.toggle("joining",net ? !!net.side : joining);
  for(const id of ["stage-options","match-rules"]) byId(id).hidden=net ? !!net.side : joining;
  for(const el of document.querySelectorAll(".setup-grid > :not(#net-panel)")) el.inert=!!net;
  const label=net?"Đang chờ…":joining?"Vào phòng":"Tạo phòng";
  byId("start").querySelector("span").textContent=label;
  labelButton(byId("start"),label);
  byId("start").disabled=!!net || !artwork;
}
netCode.onkeydown=event=>{
  if(event.key==="Enter" && !net && netCode.value.trim()){
    event.preventDefault();
    netCode.blur();
    start();
  }
};
netCode.oninput=()=>onlineSetup();
document.getElementById("net-copy").onclick=async()=>{
  try{await navigator.clipboard.writeText(netCode.value);netStatus.textContent="Đã sao chép mã · Chờ đối thủ";}
  catch{netCode.select();}
};
document.getElementById("net-leave").onclick=()=>leaveOnline();
function leaveOnline(reason=""){
  const s=net;
  if(!s)return;
  net=null;
  clearInterval(s.timer);
  s.peer?.destroy();
  byId("net-return").hidden=true;
  netCode.value="";
  byId("battle-help").hidden=byId("pause").hidden=false;
  netPing.hidden=true;
  if(download.open){loadSequence++;cancelUnused([]);download.close();}
  if(game && reason)show("setup");
  onlineSetup(reason);
}
let peerLibrary;
function loadPeer(){
  if(!peerLibrary)peerLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="./peerjs-1.5.5.min.js";
    script.onload=resolve;
    script.onerror=()=>{peerLibrary=null;reject(Error("PeerJS"));};
    document.head.append(script);
  });
  return peerLibrary;
}
async function openOnline(){
  if(net||!artwork)return;
  if(!window.RTCPeerConnection)return onlineSetup("Thiết bị chưa hỗ trợ WebRTC. Hãy cập nhật trình duyệt hoặc WebView.");
  const code=netCode.value.trim().toUpperCase();
  if(code&&!/^[A-Z0-9]{8}$/.test(code))return onlineSetup("Mã phòng gồm 8 chữ hoặc số.");
  const side=code?1:0;
  const room=code||Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v%32]).join("");
  const s=net={side,id:selectedFighter(0),phase:"connecting",last:performance.now()};
  const fail=reason=>{if(net===s)leaveOnline(reason);};
  s.fail=fail;
  netCode.value=room;
  onlineSetup("Đang kết nối…");
  byId("net-copy").hidden=true;
  s.timer=setInterval(()=>{
    const now=performance.now();
    if(s.phase==="playing" && game?.phase!=="matchEnd" && now-s.lastInput>12000)
      return fail("Không nhận được thao tác trong 12 giây. Hãy tạo lại phòng.");
    if(now-s.last>({waiting:300000,loading:90000,playing:12000}[s.phase]??25000))return fail("Kết nối quá hạn. Hãy tạo phòng mới hoặc đổi mạng.");
    if(s.channel?.open && s.phase==="playing")s.channel.send({ping:now});
  },1000);
  try{
    await loadPeer();
    if(net!==s)return;
    const target="tahano-"+room;
    // Generate the guest ID locally too. The Android wrapper blocks third-party HTTP requests.
    const guestId="guest-"+Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join("-");
    const peer=s.peer=new Peer(side?guestId:target,{secure:true,config:{
      iceServers:[{urls:"stun:stun.l.google.com:19302"}]
    }});
    peer.on("disconnected",()=>{if(!s.channel?.open)fail("Mất kết nối ghép phòng. Vui lòng thử lại.");});
    peer.on("error",e=>{
      if(s.channel?.open && ["network","server-error","disconnected","socket-error"].includes(e.type))return;
      fail(e.type==="peer-unavailable"?"Không tìm thấy phòng. Kiểm tra mã và thử lại.":"Không thể kết nối trực tiếp. Thử lại hoặc đổi mạng.");
    });
    peer.on("open",()=>{
      if(net!==s||s.channel)return;
      if(side)bind(peer.connect(target,{serialization:"json",reliable:true}));
      else {s.phase="waiting";onlineSetup("Phòng đã mở · Gửi mã cho đối thủ");}
    });
    peer.on("connection",c=>{
      if(side||net!==s||s.channel||c.serialization!=="json")return c.close();
      bind(c);
    });
    function bind(c){
      s.channel=c;
      s.phase="connecting";
      s.last=performance.now();
      c.on("open",()=>{
        if(net!==s)return;
        s.phase="hello";
        c.send({version:netVersion,id:s.id});
      });
      c.on("data",msg=>{
        if(net!==s)return;
        try{receiveOnline(s,msg);}
        catch{fail("Dữ liệu trận không hợp lệ. Hãy tạo lại phòng.");}
      });
      c.on("error",()=>fail("Đường truyền bị gián đoạn."));
      c.on("close",()=>{
        if(net!==s)return;
        if(game?.phase==="matchEnd"){clearInterval(s.timer);netPing.textContent="Đối thủ đã rời phòng";}
        else fail("Đối thủ đã rời phòng hoặc mất kết nối.");
      });
    }
  }catch{fail("Không tải được WebRTC. Kiểm tra kết nối và thử lại.");}
}
function receiveOnline(s,m){
  const c=s.channel;
  if(!m||typeof m!=="object")throw Error();
  if(Number.isFinite(m.ping)){c.send({pong:m.ping});return;}
  if(Number.isFinite(m.pong)){
    s.last=performance.now();
    const rtt=Math.max(0,s.last-m.pong);
    s.rtt=s.rtt==null?rtt:s.rtt*.75+rtt*.25;
    netPing.textContent="P"+(s.side+1)+" · "+(game?.phase!=="matchEnd"&&s.last-s.lastInput>800?"Chờ đối thủ":Math.round(s.rtt)+" ms");
    return;
  }
  if(s.phase==="hello"){
    if(m.version!==netVersion)return s.fail("Hai máy khác phiên bản. Hãy tải lại game.");
    if(typeof m.id!=="string"||!Object.hasOwn(ASSETS.fighters,m.id))throw Error();
    s.cast=(s.side?[m.id,s.id]:[s.id,m.id]).map(id=>ASSETS.fighters[id]);
    s.phase="rules";
    if(!s.side){
      const rules={stage:document.querySelector('input[name=stage]:checked').value,
        seconds:+byId("seconds").value,bars:+byId("bars").value,bestOf:+byId("best").value,
        seed:crypto.getRandomValues(new Uint32Array(1))[0]};
      c.send(rules);
      loadOnline(s,rules);
    }
  }else if(s.phase==="rules"&&s.side)loadOnline(s,m);
  else if(s.phase==="loading"&&m.ready===true){s.remoteReady=true;beginOnline(s);}
  else if(s.phase==="playing"){
    if(m.n!==s.received||m.n>s.tick+netLimit||!validControls(m.p))throw Error();
    s.remote.set(s.received++,m.p);
    s.lastInput=performance.now();
    s.last=performance.now();
  }else throw Error();
}
function loadOnline(s,{stage,seconds,bars,bestOf,seed}){
  s.stage=ASSETS.stages.find(a=>a.id===stage);
  if(!s.stage||![60,90,99,120,0].includes(seconds)||![1,3,5,7,10].includes(bars)||
    ![1,3,5].includes(bestOf)||seed!==(seed>>>0))throw Error();
  s.settings={seconds,bars,bestOf};
  s.seed=seed;
  s.random=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296);
  s.phase="loading";
  s.last=performance.now();
  clearTimeout(warmTimer);
  const assets=duelArt(s.cast,s.stage);
  cancelUnused(assets);
  byId("duel-load-title").textContent="Online · "+s.stage.name;
  download.querySelectorAll("img").forEach((img,i)=>{
    img.src=s.cast[i].face;
    img.nextElementSibling.textContent=ROSTER[s.cast[i].id].name;
  });
  prepareDuel(assets,()=>{
    if(net!==s)return;
    s.ready=true;
    netStatus.textContent="Đã tải xong · Chờ đối thủ tải trận";
    s.channel.send({ready:true});
    beginOnline(s);
  });
}
function beginOnline(s){
  if(!s.ready||!s.remoteReady)return;
  Object.assign(s,{phase:"playing",lastInput:performance.now(),tick:0,received:0,confirmed:0,remote:new Map(),history:new Map(),held:[],last:performance.now()});
  startDuel(s.cast,s.settings,s.stage);
  netPing.hidden=false;
  netPing.textContent="Online · P"+(s.side+1);
  byId("battle-help").hidden=byId("pause").hidden=true;
  byId("net-return").hidden=false;
  byId("local-player-label").hidden=false;
  byId("local-player-label").textContent=s.side?"P1":"P1 · Bạn";
  byId("cpu-label").textContent=s.side?"P2 · Bạn":"P2";
}

const netKeys=["left","right","high","crouch","jump","punch","kick","power","block","skill","blast","rage-skill","rage-blast","throw"];
function validControls(p){
  const keys=v=>Array.isArray(v)&&v.length<=netKeys.length&&v.every(k=>netKeys.includes(k));
  return Array.isArray(p)&&p.length===4&&keys(p[0])&&keys(p[1])&&[-1,0,1].includes(p[2])&&
    Array.isArray(p[3])&&p[3].length<=32&&p[3].every(v=>Array.isArray(v)&&netKeys.includes(v[0])&&keys(v[1]));
}
function packControls(input){
  return [[...input.held],[...input.tap],input.dash,input.chainInputs.slice(0,32).map(v=>[v.action,[...v.held??[]]])];
}
function unpackControls([held,tap,dash,chain]){
  return {held:new Set(held),tap:new Set(tap),dash,chainInputs:chain.map(([action,h])=>
    action==="punch"||action==="kick"?{action,held:new Set(h)}:{action})};
}
// Preserve cycles between fighters, assists and effects. Decoded atlases stay shared.
const netArt=new Set(Object.values(ASSETS.fighters));
function copySimulation(value,seen=new Map()){
  if(!value||typeof value!=="object"||netArt.has(value))return value;
  if(seen.has(value))return seen.get(value);
  if(value instanceof Set)return new Set(value);
  const out=Array.isArray(value)?[]:Object.create(Object.getPrototypeOf(value));
  seen.set(value,out);
  for(const key of Object.keys(value))out[key]=copySimulation(value[key],seen);
  return out;
}
function simulateOnline(s,n,local,held){
  const remote=s.remote.get(n)??[held,[],0,[]];
  const pads=[unpackControls(local),unpackControls(remote)];
  if(s.side)pads.reverse();
  if(n>=s.received)s.history.set(n,{before:copySimulation(game),seed:s.seed,local,remote});
  game.step(1000/60,pads);
  return remote[0];
}
function onlineStep(s){
  // Ordered data channel: only speculative frames need checkpoints.
  const end=Math.min(s.received,s.tick);
  for(let n=s.confirmed;n<end;n++){
    const old=s.history.get(n),actual=s.remote.get(n);
    if(old&&JSON.stringify(old.remote)!==JSON.stringify(actual)){
      game=old.before;
      s.seed=old.seed;
      let held=actual[0];
      for(let k=n;k<s.tick;k++){
        held=simulateOnline(s,k,s.history.get(k).local,held);
        game.soundEvents.length=0;
      }
      break;
    }
  }
  for(;s.confirmed<end;s.confirmed++){
    s.held=s.remote.get(s.confirmed)[0];
    s.history.delete(s.confirmed);
    s.remote.delete(s.confirmed);
  }
  if(game.phase==="matchEnd"||s.tick-s.received>=netLimit||!s.channel.open)return false;
  const local=packControls(pad);
  s.channel.send({n:s.tick,p:local});
  simulateOnline(s,s.tick,local,s.held);
  s.tick++;
  return true;
}
