let roomQueue=Promise.resolve(),polling=false,lastRoomPoll=0;
function roomCall(action,details={},s=net){
  const body={op:"room",user:player?.id,action,code:s?.room,rev:s?.board.rev,...details};
  const result=roomQueue.then(()=>requestAccount(body));
  roomQueue=result.catch(()=>{});
  return result;
}
function releaseRoom(s){roomCall("leave",{},s).finally(refreshRooms).catch(()=>{})}
function roomRules(){
  const stage=ASSETS.stages.find(x=>x.id===document.querySelector('input[name=stage]:checked')?.value&&!x.unlock);
  return {stage:(stage||ASSETS.stages[0]).id,seconds:+byId("seconds").value,bars:+byId("bars").value,bestOf:+byId("best").value};
}
function renderRooms(list){
  const root=byId("room-list");
  root.replaceChildren();
  byId("net-host").disabled=list.length>=10||!artwork;
  netStatus.textContent=list.length+"/10 phòng · "+(list.length?"Chọn một phòng còn chỗ":"Tạo phòng để mời đối thủ");
  for(const r of list.sort((a,b)=>a.num-b.num)){
    const row=document.createElement("div"),join=document.createElement("button");
    const {stage,bars,bestOf,seconds}=r.rules;
    const title=document.createElement("b"),detail=document.createElement("small");
    title.textContent="P."+r.num+" · "+r.host+" · "+r.count+"/2"+(r.private?" · Riêng":"");
    detail.textContent=ASSETS.stages.find(a=>a.id===stage)?.name+" · "+bars+" HP ×100 · BO"+bestOf+" · "+(seconds?seconds+"s":"∞");
    join.append(title,detail);
    join.disabled=r.count>=2;
    join.onclick=()=>enterRoom("join",r.num);
    row.append(join);
    if(player.admin){
      const close=document.createElement("button");
      close.textContent="Đóng";
      close.onclick=()=>{if(confirm("Đóng phòng "+r.num+"?"))roomCall("close",{num:r.num,ref:r.ref}).then(refreshRooms).catch(roomError)};
      row.append(close);
    }
    root.append(row);
  }
  if(!list.length)root.textContent="Chưa có phòng mở";
}
function roomError(e){netStatus.textContent=e.message;lastRoomPoll=Date.now()}
async function enterRoom(action,num){
  if(net||!artwork||!player)return;
  panel.inert=true;
  try{
    await settlement;
    const {room}=await roomCall(action,{num,...roomRules(),fighter:selectedFighter(0),password:netCode.value});
    netCode.value="";
    if(screen!=="setup"||mode!=="online")return roomCall("leave",{code:room.code});
    openOnline(room);
  }catch(e){roomError(e)}
  finally{panel.inert=false}
}
function applyBoard(s,data){
  if(net!==s)return;
  const r=data.room;
  if(data.trials&&player){player.trials=data.trials;player.version=data.version}
  if(!r)return leaveOnline("Phòng đã đóng.",true);
  if(s.phase==="playing"&&game?.phase==="matchEnd")return;
  if(r.code!==s.room||s.disconnected){
    leaveOnline("",true);
    if(r.game)return roomCall("back",{code:r.code,game:r.game.id}).then(refreshRooms).catch(roomError);
    return openOnline(r);
  }
  const changed=s.board.rev!==r.rev;
  s.board=r;
  if(s.phase!=="lobby"&&s.phase!=="loading")return;
  if(changed&&s.phase==="loading"){
    if(download.open){loadSequence++;download.close()}
    s.phase="lobby";s.ready=false;s.remoteGame=null;
  }
  const me=r.members[s.side],other=r.members[1-s.side];
  if(!other)return;
  s.locked=me.ready;s.otherLocked=other.ready;
  if(!s.side&&!s.updating){
    const radio=Array.from(document.querySelectorAll("input[name=stage]")).find(x=>x.value===r.rules.stage);
    if(radio)radio.checked=true;
    byId("best").value=r.rules.bestOf;byId("bars").value=r.rules.bars;byId("seconds").value=r.rules.seconds;
  }
  if(me.ready)s.id=me.fighter;
  if(other.ready)s.other=other.fighter;
  if(s.phase==="lobby"){
    const {stage,bars,seconds,bestOf}=r.rules;
    onlineSetup(ASSETS.stages.find(x=>x.id===stage)?.name+" · "+bars+" thanh · "+(seconds?seconds+"s":"∞")+" · BO"+bestOf);
    updatePicks(s);
    if(me.ready&&other.ready){
      s.cast=r.members.map(m=>ASSETS.fighters[m.fighter]);
      loadOnline(s,{...r.rules,seed:0});
    }
  }
  if(r.game&&s.ready&&s.phase==="loading"){
    s.channel.send({go:r.game.id});
    beginOnline(s);
  }
}
async function refreshRooms(){
  if(polling||!player||mode!=="online"||!["setup","battle"].includes(screen))return;
  const s=net;
  polling=true;
  lastRoomPoll=Date.now();
  try{
    const loaded=s?.phase==="loading"&&s.ready&&!s.board.members[s.side].loaded;
    const data=await roomCall(!s?"list":loaded?"loaded":"pulse");
    if(net!==s||mode!=="online"||screen==="home")return;
    if(s){
      if(loaded&&s.channel?.open)s.channel.send({wake:true});
      applyBoard(s,data);
    }else if(data.room){
      if(data.room.game)await roomCall("back",{code:data.room.code,game:data.room.game.id});
      else openOnline(data.room);
    }else renderRooms(data.list);
  }catch(e){roomError(e)}
  finally{polling=false}
}
setInterval(()=>{
  if(!player||mode!=="online"||screen==="home")return;
  const gap=net?.phase==="playing"?21000:net?.locked?1100:net?5000:6500;
  if(Date.now()-lastRoomPoll>gap&&!document.hidden&&!panel.inert)refreshRooms();
},500);
document.getElementById("net-host").onclick=()=>enterRoom("create");
document.getElementById("net-join").onclick=refreshRooms;
async function commitRoom(action,body){
  const s=net;
  if(!s||s.phase!=="lobby"||s.locked)return;
  if(s.updating){if(action==="rules")s.newRules=body;return}
  byId("start").disabled=true;
  s.updating=true;
  try{
    const data=await roomCall(action,body);
    s.updating=false;
    if(net!==s)return;
    s.channel.send({wake:true});
    applyBoard(s,data);
  }catch(e){s.updating=false;roomError(e);refreshRooms()}
  finally{if(net===s&&s.newRules){const next=s.newRules;s.newRules=null;commitRoom("rules",next)}}
}
function lockPick(){
  if(!permitted(selectedFighter(0))||net?.updating)return;
  return commitRoom("ready",{fighter:selectedFighter(0)});
}
document.addEventListener("change",e=>{
  if(net?.phase==="lobby"&&!net.side&&e.target.matches('input[name=stage],#seconds,#bars,#best'))commitRoom("rules",roomRules());
});

async function backToRoom(again=false){
  const s=net;
  if(!s||s.returning||game?.phase!=="matchEnd")return;
  s.returning=true;
  try{
    if(!s.proof.sent)submitResult(game,s.proof);
    await settlement;
    const data=await roomCall("back",{game:s.proof.run});
    if(net!==s)return;
    Object.assign(s,{phase:"lobby",locked:false,ready:false,otherLocked:false,remoteGame:null,last:performance.now()});
    netPing.hidden=true;
    byId("battle-help").hidden=byId("pause").hidden=false;
    show("setup");
    applyBoard(s,data);
    if(again&&net===s)lockPick();
  }catch(e){if(net===s)leaveOnline(e.message)}
  finally{s.returning=false}
}
document.getElementById("net-return").onclick=()=>backToRoom();
document.getElementById("net-again").onclick=()=>backToRoom(true);
document.getElementById("net-exit").onclick=async()=>{await settlement;leaveOnline()};
