function guestPanel(){
  clubTab("profile");
  if(!club.open)club.showModal();
  clubView.innerHTML='<section class="welcome">'+avatarMarkup("nam")+'<h2>Đăng nhập để mở khóa tính năng</h2><p>Khách có thể chơi màn mở đầu Cốt truyện với Thầy Lương Vũ Nam. Đăng nhập để lưu tiến độ, nhận quà và chơi các chế độ khác.</p><div class="club-actions"><button data-do="guest">Chơi mở đầu</button><button class="gold" data-do="login">Đăng nhập</button></div></section>';
}
function welcomePanel(){
  clubTab("bag");
  clubView.innerHTML='<section class="welcome"><h2>Chào mừng đến Tahano!</h2><div class="club-actions">'+STARTERS.map(id=>'<div>'+avatarMarkup(id)+'<p>'+ROSTER[id].name+'</p></div>').join("")+'</div><h3>+300 FP · 2 hộp thường</h3><button class="gold" data-do="bag">Mở kho đồ</button></section>';
}
function flyCoin(){
  const coin=document.createElement("span");
  coin.className="reward-coin";
  club.append(coin);
  setTimeout(()=>coin.remove(),850);
}
function showTasks(){
  if(!player)return guestPanel();
  const {items,changed,day}=player.tasks;
  const ready=items.some(x=>!x.claimed&&x.value>=QUESTS[x.id].goal);
  clubView.innerHTML='<div class="club-row"><h2>Nhiệm vụ ngày</h2><span id="countdown"></span><button class="gold" id="claim-all" '+(ready?"":"disabled")+'>Nhận tất cả</button></div>'+
    items.map(({id,value,claimed})=>{
      const q=QUESTS[id],done=value>=q.goal;
      return '<div class="mission"><div><b>'+q.name+'</b> · '+q.detail+'<br><progress value="'+value+'" max="'+q.goal+'"></progress> '+value+'/'+q.goal+'</div><strong>+'+q.fp+' FP</strong>'+
        (done?'<button '+(claimed?'disabled>Đã nhận':'class="gold" data-claim="'+id+'">Nhận')+'</button>':
        '<div class="club-actions"><button data-go="'+q.mode+'">Đi đấu</button>'+(changed?'':'<button data-swap="'+id+'">Đổi</button>')+'</div>')+'</div>';
    }).join("");
  bankNote((changed?"Đã đổi nhiệm vụ.":"Được đổi 1 lần mỗi ngày.")+" Chỉ tính trận hoàn tất ngoài Phòng tập. Nhận quà trước 0h giờ Việt Nam.");
  byId("claim-all").onclick=()=>perform({op:"claim",id:"all",day});
  for(const b of clubView.querySelectorAll(".mission button"))b.onclick=()=>{
    const {claim,swap,go}=b.dataset;
    if(go){club.close();if(go==="story")byId("choose-story").click();else chooseMode(go);return}
    perform({op:claim?"claim":"swap",id:Number(claim??swap),day});
  };
  questClock();
}
function questClock(){
  const clock=document.getElementById("countdown");
  if(!clock||!player)return;
  const now=Date.now()+7*3600000;
  clock.textContent="Còn "+new Date(86400000-now%86400000).toISOString().slice(11,19);
  if(!clubBusy&&player.day!==prizeDay()&&Date.now()>nextQuestSync){
    nextQuestSync=Date.now()+30000;
    perform({op:"me"});
  }
}
let nextQuestSync=0;
setInterval(questClock,1000);

let startingRun=false,settlement=Promise.resolve();
function newProof(r){
  return {run:r.id,seed:r.seed,user:player.id,ticks:0,frames:[],otherPad:{ticks:0,frames:[]}};
}
async function registerRun(cast,settings,tower){
  const user=player.id;
  await settlement;
  const {run}=await requestAccount({op:"begin",user,mode,hero:cast[0].id,enemy:cast[1].id,
    index:settings.storyIndex,challenge:settings.challenge,floor:tower?.checkpoint.floor,
    bars:settings.bars,bestOf:settings.bestOf,seconds:settings.seconds,difficulty:settings.difficulty});
  if(tower){
    tower.checkpoint=run.checkpoint;
    tower.progress=towerProgress[mode];
    settings.pickup=run.settings.pickup;
  }
  return run;
}
function submitResult(duel,proof){
  if(!proof||proof.sent)return;
  proof.sent=true;
  const line=byId("quest-progress");
  line.textContent="Đang lưu kết quả…";
  const {user,run,ticks,frames,otherPad}=proof;
  settlement=requestAccount({op:"finish",user,run,proof:{ticks,frames,other:otherPad.frames}}).then(p=>{
    if(game===duel)line.textContent=p.updates?.join(" · ")||"Đã lưu kết quả";
  }).catch(e=>{
    if(game===duel)line.textContent=e.message;
    if(player?.id===user)return requestAccount({op:"me"}).catch(()=>{});
  });
}
