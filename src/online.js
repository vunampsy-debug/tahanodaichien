"use strict";
let net=null;
const netCode=document.getElementById("net-code");
const netStatus=document.getElementById("net-status");
const netPing=document.getElementById("net-ping");
const netVersion=document.querySelector('meta[name="build"]').content;
const netLimit=15;
const panel=document.getElementById("net-panel");
function onlineSetup(message=""){
  byId("wallet").hidden=!!net;
  const lobby=net?.phase==="lobby", selecting=lobby || net?.phase==="loading";
  const setup=byId("setup");
  setup.classList.toggle("net-active",!!net);
  setup.classList.toggle("net-select",!!selecting);
  setup.classList.toggle("net-guest-side",!!net?.side);
  byId("setup-mode").textContent="Online 1v1";
  byId("setup-title").textContent=selecting?"Chọn võ sĩ":net?"Chờ đối thủ":"Đấu Online";
  byId("roster1").hidden=byId("lineup1").hidden=byId("lineup0").hidden=true;
  byId("difficulty").parentElement.hidden=true;
  byId("net-leave").hidden=!net;
  byId("net-copy").hidden=net?.phase!=="waiting";
  byId("net-room-code").textContent=net && net.phase!=="connecting"?"Mã phòng  "+net.room:"";
  netStatus.textContent=message;
  panel.querySelector(".duel-picks").hidden=!selecting;
  for(const id of ["stage-options","match-rules"])byId(id).hidden=!selecting||!!net?.side;
  for(const el of document.querySelectorAll(".setup-grid > :not(#net-panel)"))el.inert=!!net?.locked;
  const label=net?.locked?"Đã sẵn sàng":"Sẵn sàng";
  byId("start").hidden=!selecting;
  byId("start").disabled=!lobby||!!net?.locked||!artwork;
  byId("start").querySelector("span").textContent=label;
  labelButton(byId("start"),label);
  if(!selecting) document.querySelector(".setup-grid").scrollTop=0;
  if(!net)netCode.value="";
  byId("player-label").textContent=net?.side?"Võ sĩ của bạn · P2":"Võ sĩ của bạn · P1";
}
function updatePicks(s){
  const picks=panel.querySelectorAll(".duel-picks > div");
  for(const [i,id] of [s.id,s.other].entries()){
    const side=i?1-s.side:s.side,el=picks[side];
    const img=el.querySelector("img");
    img.hidden=!id;
    if(id) setAvatar(img,id);
    el.querySelector("b").textContent=id?ROSTER[id].name:"Đang kết nối";
    const ready=i?s.otherLocked:s.locked;
    el.classList.toggle("is-ready",!!ready);
    el.querySelector("small").textContent="P"+(side+1)+(i?"":" · Bạn")+(ready?" · Sẵn sàng":" · Đang chọn");
  }
}
function sendPick(s){
  if(s.locked)return;
  s.id=selectedFighter(0);
  s.channel.send({pick:s.id});
  updatePicks(s);
}
async function checkPick(body) {
  const reply=await fetch("/api/account",{method:"POST",headers:body.op==="pick"?await bankHeaders():{"Content-Type":"application/json"},
    body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(!reply.ok)throw Error();
  return reply.json();
}
async function lockPick(){
  const s=net;
  if(!s||s.phase!=="lobby"||s.locked||!permitted(s.id))return;
  s.locked=true;
  onlineSetup("Đang xác nhận võ sĩ…");
  try {
    const ticket=STARTERS.includes(s.id)?null:(await checkPick({op:"pick",challenge:s.peerChallenge,id:s.id})).ticket;
    if(net!==s)return;
    s.channel.send({lock:s.id,ticket});
  } catch {
    if(net!==s)return;
    s.locked=false;
    onlineSetup("Chưa xác nhận được võ sĩ. Kiểm tra tài khoản hoặc chọn võ sĩ khởi đầu.");
    return;
  }
  onlineSetup("Chờ đối thủ sẵn sàng");
  updatePicks(s);
  startIfReady(s);
}
function startIfReady(s){
  if(s.phase!=="lobby"||!s.locked||!s.otherLocked||!s.accepted)return;
  s.cast=(s.side?[s.other,s.id]:[s.id,s.other]).map(id=>ASSETS.fighters[id]);
  s.phase="rules";
  if(!s.side){
    const rules={stage:document.querySelector('input[name=stage]:checked').value,
      seconds:+byId("seconds").value,bars:+byId("bars").value,bestOf:+byId("best").value,
      seed:crypto.getRandomValues(new Uint32Array(1))[0]};
    s.channel.send(rules);
    loadOnline(s,rules);
  }
}
document.getElementById("net-host").onclick=()=>openOnline("");
document.getElementById("net-join").onclick=()=>openOnline(netCode.value.trim().toUpperCase()||"?");
netCode.onkeydown=event=>{
  if(event.key==="Enter"){event.preventDefault();netCode.blur();byId("net-join").click();}
};
document.getElementById("net-copy").onclick=async()=>{
  if(!net)return;
  try{await navigator.clipboard.writeText(net.room);netStatus.textContent="Đã sao chép mã · Chờ đối thủ";}
  catch{netStatus.textContent="Gửi mã phía trên cho đối thủ.";}
};
document.getElementById("net-leave").onclick=()=>leaveOnline();
function leaveOnline(reason=""){
  const s=net;
  if(!s)return;
  net=null;
  if(s.channel?.open && !reason)s.channel.send({leave:true});
  clearInterval(s.timer);
  s.socket?.close();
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
// A waiting host reserves the same code on the relay. Guests use it only
// when ICE cannot connect. Ignore callbacks from the losing transport.
function openRelay(s){
  if(net!==s||s.socket||s.channel?.open)return;
  if(s.side){
    s.usingRelay=true;
    s.peer?.destroy();
    netStatus.textContent="Đang thử kết nối qua máy chủ…";
  }
  const url=new URL("/api/relay",location.href);
  url.protocol=location.protocol==="https:"?"wss:":"ws:";
  const ws=s.socket=new WebSocket(url);
  ws.onopen=()=>ws.send(String(s.side)+(s.resuming?s.rejoin:s.room));
  ws.onmessage=({data})=>{
    if(net!==s||s.socket!==ws)return;
    if(data==="waiting"){
      s.relayReady=true;
      if(s.phase==="connecting"&&!s.channel&&s.directFailed){
        s.phase="waiting";
        onlineSetup("Gửi mã phòng cho đối thủ");
      }
      return;
    }
    if(data==="paired"&&!s.channel?.open){
      s.usingRelay=true;
      s.peer?.destroy();
      const transport={get open(){return ws.readyState===1;},send:m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));}};
      if(s.resuming){
        s.channel=transport;
        transport.send({resume:s.received});
      }else acceptChannel(s,transport);
      return;
    }
    if(s.usingRelay){
      try{receiveOnline(s,JSON.parse(data));}catch{s.fail("Dữ liệu phòng không hợp lệ.");}
    }
  };
  ws.onclose=()=>{
    if(net!==s||s.socket!==ws)return;
    s.socket=null;
    s.relayReady=false;
    if(s.usingRelay && s.phase==="playing" && game?.phase!=="matchEnd"){
      s.resuming=true;
      netPing.textContent="Đang nối lại…";
      if(s.retries++<8)setTimeout(()=>openRelay(s),s.side?700:150);
      else lostChannel(s);
      return;
    }
    if(s.usingRelay && s.phase!=="connecting")return lostChannel(s);
    if(s.side && s.retries++<3)setTimeout(()=>openRelay(s),650);
    else if(s.side||s.directFailed)s.fail("Không tìm thấy phòng. Kiểm tra mã hoặc tạo phòng mới.");
    else if(s.phase==="waiting" && s.retries++<3)setTimeout(()=>openRelay(s),1200);
  };
}
function acceptChannel(s,channel){
  s.channel=channel;
  s.phase="hello";
  s.last=performance.now();
  s.challenge=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
  channel.send({version:netVersion,id:s.id,challenge:s.challenge});
}
function lostChannel(s){
  if(net!==s)return;
  if(game?.phase==="matchEnd"){clearInterval(s.timer);netPing.textContent="Đối thủ đã rời phòng";}
  else s.fail("Đối thủ đã rời phòng hoặc mất kết nối.");
}
async function openOnline(code){
  if(net||!artwork)return;
  if(code&&!/^[A-Z2-9]{8}$/.test(code)){
    netStatus.textContent="Mã phòng có 8 ký tự. Kiểm tra lại mã.";
    netCode.focus();
    return;
  }
  const side=code?1:0;
  const room=code||Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v%32]).join("");
  const s=net={side,room,retries:0,id:selectedFighter(0),phase:"connecting",last:performance.now()};
  const fail=s.fail=reason=>{if(net===s)leaveOnline(reason);};
  onlineSetup("Đang kết nối…");
  const fallback=()=>{
    if(net!==s||s.usingRelay||s.channel?.open)return;
    s.directFailed=true;
    if(!s.side && s.relayReady && s.phase==="connecting"){
      s.phase="waiting";
      onlineSetup("Gửi mã phòng cho đối thủ");
    }
    openRelay(s);
  };
  if(!side)openRelay(s);
  s.timer=setInterval(()=>{
    const now=performance.now();
    if(s.phase==="connecting" && now-s.last>5000)fallback();
    if(s.phase==="playing" && game?.phase!=="matchEnd" && now-s.lastInput>12000)
      return fail("Không nhận được thao tác trong 12 giây. Hãy tạo lại phòng.");
    if(now-s.last>({waiting:300000,lobby:300000,loading:90000,playing:12000}[s.phase]??25000))return fail("Kết nối quá hạn. Hãy tạo phòng mới hoặc đổi mạng.");
    if(s.channel?.open && ["lobby","playing"].includes(s.phase))s.channel.send({ping:now});
  },1000);
  if(!window.RTCPeerConnection)return fallback();
  try{
    await loadPeer();
    if(net!==s||s.usingRelay)return;
    const target="tahano-"+room;
    const guestId="guest-"+Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join("-");
    const peer=s.peer=new Peer(side?guestId:target,{secure:true,config:{
      iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]
    }});
    peer.on("disconnected",fallback);
    peer.on("error",fallback);
    peer.on("open",()=>{
      if(net!==s||s.channel||s.usingRelay)return;
      s.directFailed=false;
      if(side)bind(peer.connect(target,{serialization:"json",reliable:true}));
      else {s.phase="waiting";onlineSetup("Gửi mã phòng cho đối thủ");}
    });
    peer.on("connection",c=>{
      if(side||net!==s||s.pending||s.channel||c.serialization!=="json"||s.usingRelay)return c.close();
      bind(c);
    });
    function bind(c){
      s.pending=c;
      c.on("open",()=>{
        if(net!==s||s.usingRelay||s.channel)return c.close();
        const socket=s.socket;
        s.socket=null;
        socket?.close();
        acceptChannel(s,c);
      });
      c.on("data",msg=>{
        if(net!==s||s.channel!==c)return;
        try{receiveOnline(s,msg);}
        catch{fail("Dữ liệu trận không hợp lệ. Hãy tạo lại phòng.");}
      });
      const disconnected=()=>{
        if(net!==s||s.usingRelay)return;
        if(s.channel===c)lostChannel(s);
        else {s.pending=null;fallback();}
      };
      c.on("error",disconnected);
      c.on("close",disconnected);
    }
  }catch{fallback();}
}
function receiveOnline(s,m){
  const c=s.channel;
  if(!m||typeof m!=="object")throw Error();
  if(m.leave===true)return lostChannel(s);
  if(s.resuming && Number.isInteger(m.resume)){
    if(m.resume<Math.max(0,s.tick-netLimit*2)||m.resume>s.tick)throw Error();
    for(let n=m.resume;n<s.tick;n++)c.send({n,p:s.sent.get(n)});
    s.resuming=false;
    s.retries=0;
    s.lastInput=performance.now();
    return;
  }
  if(Number.isFinite(m.ping)){c.send({pong:m.ping});return;}
  if(Number.isFinite(m.pong)){
    s.last=performance.now();
    const rtt=Math.max(0,s.last-m.pong);
    s.rtt=s.rtt==null?rtt:s.rtt*.75+rtt*.25;
    netPing.textContent=(s.usingRelay?"Máy chủ · ":"")+"P"+(s.side+1)+" · "+(game?.phase!=="matchEnd"&&s.last-s.lastInput>800?"Chờ đối thủ":Math.round(s.rtt)+" ms");
    return;
  }
  if(s.phase==="hello"){
    if(m.version!==netVersion)return s.fail("Hai máy khác phiên bản. Hãy tải lại game.");
    if(typeof m.id!=="string"||!Object.hasOwn(ASSETS.fighters,m.id))throw Error();
    if(typeof m.challenge!=="string"||!/^[a-f0-9]{32}$/.test(m.challenge))throw Error();
    s.peerChallenge=m.challenge;
    s.other=m.id;
    s.phase="lobby";
    s.last=performance.now();
    onlineSetup(s.side?"Chủ phòng chọn sân và luật":"Bạn chọn sân và luật");
    document.querySelector(".setup-grid").scrollTop=0;
    updatePicks(s);
  }else if(s.phase==="lobby"){
    if(m.accepted===true){
      if(!s.locked||s.accepted)throw Error();
      s.accepted=true;
      return startIfReady(s);
    }
    const id=m.pick??m.lock;
    if(s.checking||s.otherLocked||typeof id!=="string"||!Object.hasOwn(ASSETS.fighters,id))throw Error();
    s.other=id;
    updatePicks(s);
    if(!m.lock)return;
    if(m.pick!==undefined)throw Error();
    s.checking=true;
    const accept=()=>{
      if(net!==s)return;
      s.checking=false;
      s.otherLocked=true;
      s.channel.send({accepted:true});
      updatePicks(s);
      startIfReady(s);
    };
    if(STARTERS.includes(id))accept();
    else checkPick({op:"verify",id,ticket:m.ticket,challenge:s.challenge}).then(result=>{
      if(!result.valid)throw Error();
      accept();
    }).catch(()=>s.fail("Không xác minh được võ sĩ của đối thủ."));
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
  // New room namespace for a replacement socket after the function lifetime.
  s.rejoin=Array.from({length:8},(_,i)=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[(seed>>>(4*i))&15]).join("");
  s.random=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296);
  s.phase="loading";
  s.last=performance.now();
  clearTimeout(warmTimer);
  const assets=duelArt(s.cast,s.stage);
  cancelUnused(assets);
  byId("duel-load-title").textContent="Online · "+s.stage.name;
  download.querySelectorAll("img").forEach((img,i)=>{
    setAvatar(img,s.cast[i].id);
    img.nextElementSibling.textContent=ROSTER[s.cast[i].id].name;
  });
  prepareDuel(assets,s.cast,()=>{
    if(net!==s)return;
    s.ready=true;
    netStatus.textContent="Đã tải xong · Chờ đối thủ tải trận";
    s.channel.send({ready:true});
    beginOnline(s);
  });
}
function beginOnline(s){
  if(!s.ready||!s.remoteReady)return;
  Object.assign(s,{phase:"playing",sent:new Map(),queue:[],lastInput:performance.now(),tick:0,received:0,confirmed:0,remote:new Map(),history:new Map(),held:[],last:performance.now()});
  startDuel(s.cast,s.settings,s.stage);
  netPing.hidden=false;
  netPing.textContent="Online · P"+(s.side+1);
  byId("battle-help").hidden=byId("pause").hidden=true;
  byId("net-return").hidden=false;
  byId("local-player-label").hidden=false;
  byId("local-player-label").textContent=s.side?"P1":"P1 · Bạn";
  byId("cpu-label").textContent=s.side?"P2 · Bạn":"P2";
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
// Store independent edges during a stalled tick, including repeated quick taps.
// Do not build up seconds of stale movement while waiting for the peer.
function bufferOnline(s){
  if(game.phase!=="fight" || !s.queue || (!pad.tap.size&&!pad.dash&&!pad.chainInputs.length))return;
  if(s.queue.length>=12)s.queue.shift();
  s.queue.push(packControls(pad));
  clearInputEdges(pad);
}
function onlineStep(s){
  // Ordered data channel: only speculative frames need checkpoints.
  const end=Math.min(s.received,s.tick);
  for(let n=s.confirmed;n<end;n++){
    const old=s.history.get(n),actual=s.remote.get(n);
    if(old&&(actual[1].length||actual[2]||actual[3].length||old.remote[0].length!==actual[0].length||actual[0].some((k,i)=>old.remote[0][i]!==k))){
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
  if(game.phase==="matchEnd"||s.tick-s.received>=netLimit||!s.channel.open||s.resuming)return false;
  if(game.phase!=="fight"&&s.queue)s.queue.length=0;
  if(s.queue?.length)bufferOnline(s);
  const local=s.queue?.shift()??packControls(pad);
  // Very short touches can start and end between two display callbacks.
  for(const key of local[1])if(["left","right","block","crouch","high"].includes(key)&&!local[0].includes(key))local[0].push(key);
  if(s.usingRelay){
    s.sent.set(s.tick,local);
    s.sent.delete(s.tick-netLimit*2);
  }
  s.channel.send({n:s.tick,p:local});
  simulateOnline(s,s.tick,local,s.held);
  s.tick++;
  return true;
}
