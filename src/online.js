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
  byId("net-room-code").textContent=net?"Phòng "+net.board.num+" · "+net.board.scores.join(" – "):"";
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
    el.querySelector("small").textContent="P"+(side+1)+" "+(s.board.members[side]?.name||"")+(i?"":" · Bạn")+(ready?" · Sẵn sàng":" · Đang chọn");
  }
}
function sendPick(s){
  if(s.locked)return;
  s.id=selectedFighter(0);
  s.channel.send({pick:s.id});
  updatePicks(s);
}
document.getElementById("net-leave").onclick=()=>leaveOnline();
function leaveOnline(reason="",silent=false,navigating=false){
  const s=net;
  if(!s)return;
  net=null;
  if(!silent)releaseRoom(s);
  if(s.channel?.open && !reason)s.channel.send({leave:true});
  clearInterval(s.timer);
  s.socket?.close();
  s.peer?.destroy();
  for(const id of ["net-return","net-again","net-exit"])byId(id).hidden=true;
  netCode.value="";
  byId("battle-help").hidden=byId("pause").hidden=false;
  netPing.hidden=true;
  if(download.open){loadSequence++;cancelUnused([]);download.close();}
  if(game&&!navigating)show("setup");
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
        onlineSetup("Đang chờ người chơi thứ hai…");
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
    else if(s.side||s.directFailed)s.fail("Không nối được phòng. Hãy thử lại.");
    else if(s.phase==="waiting" && s.retries++<3)setTimeout(()=>openRelay(s),1200);
  };
}
function acceptChannel(s,channel){
  s.channel=channel;
  s.phase="hello";
  s.last=performance.now();
  channel.send({version:netVersion,id:s.id});
}
function lostChannel(s){
  if(net!==s)return;
  clearInterval(s.timer);
  s.disconnected=true;
  if(game?.phase==="matchEnd"){netPing.textContent="Đối thủ đã rời phòng";return}
  if(game){s.phase="lobby";show("setup")}
  if(download.open){loadSequence++;download.close()}
  onlineSetup("Đang kết nối lại phòng…");
  setTimeout(refreshRooms,800);
}
async function openOnline(board){
  if(net||!artwork)return;
  const {code:room,side}=board;
  const s=net={side,room,board,retries:0,id:selectedFighter(0),phase:"connecting",last:performance.now()};
  const fail=s.fail=reason=>{if(net===s)leaveOnline(reason);};
  onlineSetup("Đang kết nối…");
  const fallback=()=>{
    if(net!==s||s.usingRelay||s.channel?.open)return;
    s.directFailed=true;
    if(!s.side && s.relayReady && s.phase==="connecting"){
      s.phase="waiting";
      onlineSetup("Đang chờ người chơi thứ hai…");
    }
    openRelay(s);
  };
  if(!side)openRelay(s);
  s.timer=setInterval(()=>{
    const now=performance.now();
    if(s.phase==="connecting" && now-s.last>5000)fallback();
    if(s.phase==="playing" && game?.phase!=="matchEnd" && now-s.lastInput>12000)
      return fail("Không nhận được thao tác trong 12 giây. Hãy tạo lại phòng.");
    if(s.phase!=="waiting"&&game?.phase!=="matchEnd"&&now-s.last>({waiting:300000,lobby:300000,loading:90000,playing:12000}[s.phase]??25000))return fail("Kết nối quá hạn. Hãy tạo phòng mới hoặc đổi mạng.");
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
      else {s.phase="waiting";onlineSetup("Đang chờ người chơi thứ hai…");}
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
  if(m.wake){if(s.phase!=="playing")refreshRooms();return}
  if(s.phase==="hello"){
    if(m.version!==netVersion)return s.fail("Hai máy khác phiên bản. Hãy tải lại game.");
    if(typeof m.id!=="string"||!Object.hasOwn(ASSETS.fighters,m.id))throw Error();
    s.other=m.id;
    s.phase="lobby";
    s.last=performance.now();
    onlineSetup(s.side?"Chủ phòng chọn sân và luật":"Bạn chọn sân và luật");
    document.querySelector(".setup-grid").scrollTop=0;
    updatePicks(s);
    refreshRooms();
  }else if(s.phase==="lobby"&&m.pick&&Object.hasOwn(ROSTER,m.pick)&&!s.otherLocked){
    s.other=m.pick;
    updatePicks(s);
  }else if(s.phase==="loading"&&m.go){
    s.remoteGame=m.go;
    beginOnline(s);
  }else if(s.phase==="playing"&&Number.isInteger(m.n)){
    if(m.n<s.received)return;
    if(m.n>s.tick+netLimit)throw Error();
    if(Number.isInteger(m.h)&&m.h>=0&&m.h<(1<<netKeys.length))m.p=[netKeys.filter((k,i)=>m.h&(1<<i)),[],0,[]];
    if(!validControls(m.p))throw Error();
    s.remote.set(m.n,m.p);
    while(s.remote.has(s.received))s.received++;
    s.lastInput=s.last=performance.now();
  }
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
    setAvatar(img,s.cast[i].id);
    img.nextElementSibling.textContent=ROSTER[s.cast[i].id].name;
  });
  prepareDuel(assets,s.cast,()=>{
    if(net!==s||s.phase!=="loading")return;
    s.ready=true;
    netStatus.textContent="Đã tải xong · Chờ đối thủ tải trận";
    refreshRooms();
  });
}
function beginOnline(s){
  const g=s.board.game;
  if(s.phase!=="loading"||!s.ready||!g||s.remoteGame!==g.id)return;
  s.seed=g.seed;
  s.rejoin=s.room;
  s.proof=newProof(g);
  Object.assign(s,{phase:"playing",sent:new Map(),queue:[],lastInput:performance.now(),tick:0,received:0,confirmed:0,remote:new Map(),history:new Map(),held:[],last:performance.now()});
  startDuel(s.cast,s.settings,s.stage);
  netPing.hidden=false;
  netPing.textContent="Online · P"+(s.side+1);
  byId("battle-help").hidden=byId("pause").hidden=true;
  for(const id of ["net-return","net-again","net-exit"])byId(id).hidden=false;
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
  for(const key of Object.keys(value)){
    const item=value[key];
    if(item===null||typeof item!=="object")out[key]=item;
    else if(key==="particles"&&value===game)out[key]=item.map(p=>({...p}));
    else out[key]=copySimulation(item,seen);
  }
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
    if(s.proof&&!s.proof.sent){
      recordControls(s.proof,unpackControls(s.sent.get(s.confirmed)));
      recordControls(s.proof.otherPad,unpackControls(s.remote.get(s.confirmed)));
    }
    s.held=s.remote.get(s.confirmed)[0];
    s.history.delete(s.confirmed);
    s.remote.delete(s.confirmed);
  }
  if(s.proof&&game.phase==="matchEnd"&&s.confirmed===s.tick)submitResult(game,s.proof);
  if(game.phase==="matchEnd"||s.tick-s.received>=netLimit||!s.channel.open||s.resuming)return false;
  if(game.phase!=="fight"&&s.queue)s.queue.length=0;
  if(s.queue?.length)bufferOnline(s);
  const local=s.queue?.shift()??packControls(pad);
  // Very short touches can start and end between two display callbacks.
  for(const key of local[1])if(["left","right","block","crouch","high"].includes(key)&&!local[0].includes(key))local[0].push(key);
  if(s.sent){
    s.sent.set(s.tick,local);
    s.sent.delete(s.tick-netLimit*2);
  }
  // Movement and idle ticks need only a bit mask. Keep full edge and combo data on action ticks.
  if(s.proof&&!local[1].length&&!local[2]&&!local[3].length){
    const h=local[0].reduce((bits,key)=>bits|1<<netKeys.indexOf(key),0);
    s.channel.send({n:s.tick,h});
  }else s.channel.send({n:s.tick,p:local});
  simulateOnline(s,s.tick,local,s.held);
  s.tick++;
  return true;
}
