// Chapter 1. Story events use simulation time, independent of rendering and pauses.
const ROOTS = [
  {
    fighter:"zephyr", stage:"campus", bars:5, difficulty:"easy",
    hint:"Đỡ rồi đánh trả trong 3 giây để nhận 30 Nộ lần đầu.",
    intro:[
      ["17 giờ 12 phút","Tiếng chuông tan học vừa dứt. Quả bóng trên sân đứng im giữa trời. Dưới chân bạn, cái bóng vẫn đang đấm."],
      ["Zephyr","Đếm cùng tôi. Mười một… mười hai… Nghe thấy tiếng thứ mười ba chứ?"],
      ["Zephyr","Tôi đã viết lời cảnh báo lên tường 43 lần. Mỗi lần chuông kêu, chữ lại biến mất. Lần này, hãy nhớ bằng đôi tay."],
      ["Zephyr","Ba đòn. Đỡ lấy, rồi đánh vào khoảng trống tôi để lại!"]
    ],
    outro:[
      ["Sân trường","Ba vết nứt từ gót chân Zephyr nối lại thành mũi tên. Đầu mũi tên chỉ thẳng xuống đất."],
      ["Zephyr","Bên dưới có một nhà kính. Tìm Sylvia. Nếu cô ấy vẫn nhớ tên tôi, ta còn kịp."]
    ]
  },
  {
    fighter:"sylvia", stage:"glasshouse", bars:5, difficulty:"normal",
    hint:"Hạt mầm · Rời Vườn Địa Đàng rồi đánh trúng Sylvia từ bên ngoài trong 3 giây.",
    intro:[
      ["Nhà kính ngược","Bên dưới lớp kính là cả bầu trời. Một hạt giống phát sáng giữa những rễ cây trắng."],
      ["Sylvia","Zephyr à? Tôi không nhớ cái tên ấy. Nhưng hạt giống này rung lên khi bạn nhắc đến anh ta."],
      ["Sylvia","Mỗi lần chuông vang, tôi mất đi một ký ức. Đây là ký ức cuối cùng. Lùi lại!"]
    ],
    outro:[
      ["Sylvia","Hạt giống vẫn còn… Bạn đã có thể lấy nó. Tại sao lại dừng tay?"],
      ["Sylvia","Đi theo rễ cây trắng. Tận cùng bộ rễ là đôi vai của người đang gánh cả ngôi trường."]
    ]
  },
  {
    fighter:"titan", stage:"bellvault", bars:8, difficulty:"hard",
    hint:"Titan mở Thạch Giáp khi còn 400 HP. Né trụ cuối rồi phản công trong 3 giây để phá giáp.",
    intro:[
      ["Hầm móng khổng lồ","Vụn đá rơi như mưa. Titan tì vai vào cột đá đang nứt. Phía sau anh là một quả chuông đồng treo ngược."],
      ["Titan","Mỗi lần chuông rung, móng trường lún thêm một gang. Ta không thể buông tay."],
      ["Titan","Muốn đến gần quả chuông ư? Cho ta thấy ngươi đứng vững qua ba đợt Địa Chấn đã!"]
    ],
    outro:[
      ["Titan","Ta đập móng để chôn cái chuông. Vậy mà nó vẫn kêu. Nhìn kỹ đi, bên trong còn chẳng có dùi."],
      ["17 giờ 12 phút","Một tia điện chạy dọc sợi dây đồng, xuyên qua trần đá về phía đài kiểm soát sân bay."],
      ["Zephyr","Nút thắt trên sợi dây đó… Chính tay tôi buộc nó. Nhưng tôi chưa từng xuống đây."],
      ["Hết chương 1","Trên bảng điện sân bay, 43 chuyến cùng giờ khởi hành. Dòng thứ 44 vừa sáng lên. Ô điểm đến để trống."]
    ]
  }
];
ROOTS.push(...NEXT_EPISODES);
class RootsBattle {
  constructor(index, retryMemory=false) {
    this.index=index;
    this.retryMemory=retryMemory;
    this.beatUntil=this.counterUntil=this.breakUntil=0;
    this.strikes=0;
    this.pauseUntil=this.nextCast=0;
    this.mission=ROOTS[index];
  }
  guard(f,timing) {
    if (f.i!==0) return;
    if (!this.index && !this.reward) this.counterUntil=f.now+3000;
    if (timing<=180 && !this.usedBeat) this.beatUntil=f.now+500;
  }
  breakBeat(duel,f,other,pad) {
    if (f.i || f.assistOwner || f.now>this.beatUntil || !edge(pad,"power") || rageChord(pad) ||
        f.action || f.y>0 || f.now<f.rootUntil || (f.reaction && f.reaction.type!=="parry")) return false;
    this.usedBeat=true;
    this.beatUntil=0;
    f.powerAt=f.reaction=null;
    f.block=false;
    const gap=other.x-f.x;
    f.x+=Math.sign(gap)*clamp(Math.abs(gap)-RULES.minimumGap,0,96);
    f.vx=0;
    duel.addRage(f,25);
    duel.dust(f,5);
    duel.cue("dash",f);
    duel.notify("BẺ NHỊP +25",f,"#a5f6ff","ability");
    return true;
  }
  hit(duel,player,foe) {
    if (player.i || foe.i!==1) return;
    if (!this.index && !this.reward && player.now<=this.counterUntil && this.counterUntil) {
      this.reward=true;
      duel.addRage(player,30);
      duel.notify("PHẢN CÔNG +30",player,"#ffe386","ability");
    }
    if (this.index===1 && !this.seed && this.counterUntil && player.now<=this.counterUntil && !insideGarden(foe,player)) {
      this.seed=true;
      duel.notify("HẠT MẦM",player,"#baff95","ability");
    }
    if (this.index===2 && this.breakUntil && player.now<=this.breakUntil) {
      this.breakUntil=0;
      foe.brokenUntil=foe.now+3000;
      foe.rocks=0;
      duel.notify("VỠ GIÁP",foe,"#ffce63","ability");
      duel.cue("guard-break",foe);
      duel.shake=Math.max(duel.shake,160);
    }
  }
  garden(player,foe) {
    if (this.index!==1 || this.seed) return;
    const garden=foe.garden;
    if (!garden || !garden.active) return;
    if (insideGarden(foe,player)) {
      this.entered=garden;
      this.counterUntil=0;
    } else if (this.entered===garden) {
      this.entered=null;
      this.counterUntil=player.now+3000;
    }
  }
  tick(duel) {
    const [player,foe]=duel.fighters;
    if (!foe.hp) return;
    this.garden(player,foe);
    if (this.index===1 && !this.awake && (this.retryMemory || foe.hp<=350 || foe.now>=8000)) {
      this.awake=true;
      foe.rage=RULES.rageMax;
    }
    if (this.index===2 && !this.awake && foe.hp<=foe.maxHp/2) {
      this.awake=true;
      foe.rage=RULES.rageMax;
      foe.enraged=true;
      duel.notify("THẠCH GIÁP",foe,"#ffce63","ability");
      duel.cue("rage",foe);
    }
  }
  // Script short openings, otherwise delegate to the normal CPU.
  cpu(duel,pad,gap) {
    const foe=duel.fighters[1];
    if (duel.hitstop>0) return true;
    if (foe.action || foe.reaction || foe.y>.1) return false;
    if (!this.index) {
      if (foe.now<this.pauseUntil) return true;
      if (gap>96) {
        pad.held.add(foe.x>duel.fighters[0].x?"left":"right");
        return true;
      }
      if (foe.now>=this.nextCast) {
        pad.tap.add(++this.strikes===3 ? "kick" : "punch");
        this.nextCast=foe.now+530;
        if (this.strikes===3) {
          this.pauseUntil=foe.now+1500;
          this.strikes=0;
        }
      }
      return true;
    }
    if (this.index===2 && !this.awake) {
      if (foe.rage>=RULES.rageMax) foe.rage=RULES.rageMax-1;
      return false;
    }
    if (this.index===1 && this.awake && !foe.enraged && foe.rage>=RULES.rageMax) {
      if (foe.powerAt===null) pad.tap.add("power");
      return true;
    }
    if (foe.enraged && foe.rage>=MOVES.blast.cost && !foe.garden && gap<=420 && foe.now>=this.nextCast) {
      pad.tap.add("blast");
      this.nextCast=foe.now+5600;
      return true;
    }
    return false;
  }
  status(p,q) {
    if (this.beatUntil>p.now) return "Nộ · Bẻ nhịp";
    if (!this.index) return this.reward ? "Phản công thành công" : this.counterUntil>p.now ? "Đánh trả ngay!" : "Đỡ rồi đánh trả  +30 Nộ";
    if (this.index===1) return this.seed ? "◆  Đã tìm thấy Hạt mầm" :
      this.counterUntil>p.now ? "Đánh từ ngoài vườn · "+Math.ceil((this.counterUntil-p.now)/1000)+"s" :
      insideGarden(q,p) ? "Ra khỏi vườn!" : "◇  Rời vườn rồi đánh trả";
    return q.brokenUntil>q.now ? "Vỡ giáp · "+Math.ceil((q.brokenUntil-q.now)/1000)+"s" :
      this.breakUntil>p.now ? "Đánh trả để phá giáp!" : this.awake ? "Né trụ đá cuối rồi phản công" : "Thạch Giáp ở 400 HP";
  }
}

const STORY_SAVE="tahano.roots.v1";
function readRoots() {
  if(typeof window==="undefined")return {cleared:0,bits:0,endings:0};
  try {
    const s=JSON.parse(localStorage.getItem(STORY_SAVE));
    if (s && Number.isInteger(s.cleared) && s.cleared>=0 && s.cleared<=ROOTS.length)
      return {cleared:s.cleared,bits:(s.bits&63)|(s.seed===true?1:0),fighter:s.fighter,endings:s.endings&3};
  } catch {}
  return {cleared:0,bits:0,endings:0};
}
const roots=readRoots();
let storyIndex=Math.min(roots.cleared,ROOTS.length-1);
function saveRoots() {
  try {localStorage.setItem(STORY_SAVE,JSON.stringify(roots))}
  catch {byId("story-save").hidden=false}
}
function rootStage(index) {
  return ASSETS.stages.find(s=>s.id===ROOTS[index].stage);
}
function refreshStageLocks() {
  for (const stage of ASSETS.stages) {
    if (!stage.unlock) continue;
    const radio=byId("stage-picks").querySelector('input[value="'+stage.id+'"]');
    const locked=mode==="online" || roots.cleared<stage.unlock;
    radio.disabled=radio.parentElement.hidden=locked;
    if (radio.checked && locked) byId("stage-picks").querySelector("input").checked=true;
  }
}
const chapterOf=index=>Math.floor(index/3);
const hasMemory=ch=>Boolean(roots.bits & 1<<ch);
function renderRoots() {
  const chapter=chapterOf(storyIndex), first=chapter*3;
  byId("setup-title").textContent="Chương "+(chapter+1)+" · "+CHAPTERS[chapter];
  byId("story-record").textContent=roots.cleared+"/18  ·  ◆ "+MEMORIES.filter((_,i)=>hasMemory(i)).length+"/6";
  const tabs=byId("story-chapters");
  if (!tabs.children.length) CHAPTERS.forEach((title,i)=>{
    const tab=document.createElement("button");
    tab.type="button";
    tab.title=title;
    tab.setAttribute("aria-label","Chương "+(i+1)+" · "+title);
    tab.onclick=()=>{storyIndex=clamp(roots.cleared,i*3,i*3+2);renderRoots();warmSelection()};
    tabs.append(tab);
  });
  Array.from(tabs.children).forEach((tab,i)=>{
    tab.disabled=roots.cleared<i*3;
    tab.setAttribute("aria-pressed",String(chapter===i));
    tab.textContent=(hasMemory(i)?"◆ ":"")+(i+1);
  });
  const scenes=byId("story-scenes");
  if (!scenes.children.length) for(let i=0;i<3;i++){
    const b=document.createElement("button");
    b.type="button";
    b.innerHTML="<span></span><strong></strong><small></small>";
    b.onclick=()=>{storyIndex=chapterOf(storyIndex)*3+i;renderRoots();warmSelection()};
    scenes.append(b);
  }
  for (let i=first;i<first+3;i++) {
    const item=ROOTS[i],button=scenes.children[i-first],stage=rootStage(i);
    button.disabled=i>roots.cleared;
    button.setAttribute("aria-pressed",String(storyIndex===i));
    button.style.backgroundImage=button.disabled?"none":'linear-gradient(90deg,#06152df5 5%,#07162dc4 42%,#0b193432),url("'+stage.thumb+'")';
    button.children[0].textContent=roots.cleared>i ? "✓" : String(i+1).padStart(2,"0");
    button.children[1].textContent=stage.name;
    button.children[2].textContent=button.disabled ? "Thắng màn "+i+" để mở" :
      (i%3===2?"Trùm · ":"")+ROSTER[item.fighter].name+" · "+item.bars*100+" HP";
  }
  byId("story-hint").textContent=ROOTS[storyIndex].hint;
  byId("story-seed").hidden=!hasMemory(chapter) && roots.cleared<first+2;
  byId("story-seed").textContent=(hasMemory(chapter)?"◆ Xem ký ức · ":"◇ Thử lại · ")+MEMORIES[chapter][0];
  byId("story-ending").hidden=roots.cleared<first+3 || chapter===5 && !(roots.endings&1);
  byId("story-ending").textContent=chapter===5?"Xem kết · Ghế trống":"Xem kết chương "+(chapter+1);
  byId("story-true").hidden=chapter!==5 || !(roots.endings&2);
  const start=byId("start"), label=storyIndex<roots.cleared ? "Chơi lại" : "Vào trận";
  start.querySelector("span").textContent=label;
  labelButton(start,label+" · "+rootStage(storyIndex).name);
}
function storyPages(index,pages,finish,callback) {
  const dialog=byId("story-dialog"), actor=byId("story-actor"), next=byId("story-forward");
  let i=0;
  byId("story-scene").textContent=String(index+1).padStart(2,"0")+"  /  "+rootStage(index).name;
  dialog.style.backgroundImage='linear-gradient(180deg,#06142bb8,transparent 30%,#04142955),url("'+rootStage(index).uri+'")';
  function display() {
    const [voice,line]=pages[i];
    const speaker=ROOTS.find(m=>ROSTER[m.fighter].name===voice);
    actor.hidden=!speaker;
    if (speaker) setAvatar(actor,speaker.fighter);
    byId("story-voice").textContent=voice;
    byId("story-line").textContent=line;
    byId("story-prev").disabled=i===0;
    byId("story-page").textContent=(i+1)+" / "+pages.length;
    next.textContent=i===pages.length-1 ? finish : "Tiếp ›";
  }
  function done() {dialog.close();callback()}
  byId("story-prev").onclick=()=>{if(i>0){i--;display()}};
  byId("story-skip").onclick=done;
  next.onclick=()=>{if (++i===pages.length) done(); else display()};
  display();
  dialog.showModal();
  next.focus({preventScroll:true});
}
function startRoots(challenge=false) {
  if (storyIndex>roots.cleared || byId("story-dialog").open) return;
  const index=storyIndex, mission=ROOTS[index],id=selectedFighter(0);
  roots.fighter=id;
  saveRoots();
  const intro=challenge ? [["Thử thách ký ức",mission.hint+" Đối thủ bắt đầu với đầy Nộ."]] : mission.intro;
  storyPages(index,intro,"Vào trận",()=>launchRoots(index,id,challenge));
}
function launchRoots(index,id,challenge=false) {
  const m=ROOTS[index];
  startDuel([ASSETS.fighters[id],ASSETS.fighters[m.fighter]],{
    bestOf:1,endOnDraw:true,seconds:0,bars:m.bars,difficulty:m.difficulty,storyIndex:index,challenge
  },rootStage(index));
}
function settleRoots(duel) {
  const s=duel.story;
  s.won=duel.roundWinner===0;
  s.unlock=s.won && s.index>=roots.cleared && Boolean(rootStage(s.index).unlock);
  if (s.won) roots.cleared=Math.max(roots.cleared,s.index+1);
  if (s.ice && s.won) s.seed=true;
  if (s.seed) roots.bits|=1<<chapterOf(s.index);
  if (s.won && s.index===17) roots.endings|=s.saved?2:1;
  saveRoots();
  refreshStageLocks();
}
function finishRoots() {
  const s=game.story;
  if (!s.won) return launchRoots(s.index,game.fighters[0].data.id,s.retryMemory);
  const pages=s.saved ? [...ENDINGS[1]] : [...s.mission.outro];
  if (s.seed) pages.unshift(MEMORIES[chapterOf(s.index)]);
  const last=s.index===ROOTS.length-1;
  storyPages(s.index,pages,last?"Về chương 6":s.index%3===2?"Chương "+(chapterOf(s.index)+2):"Chọn võ sĩ",()=>{
    storyIndex=last?s.index:s.index+1;
    show("setup");
  });
}
function bindRoots() {
  byId("choose-story").onclick=()=>{
    storyIndex=Math.min(roots.cleared,ROOTS.length-1);
    if (typeof roots.fighter==="string" && Object.prototype.hasOwnProperty.call(ASSETS.fighters,roots.fighter)) {
      byId("faces0").querySelector('input[value="'+roots.fighter+'"]').checked=true;
      updateFighterPick(0);
    }
    chooseMode("story");
  };
  byId("story-ending").onclick=()=>{
    const last=chapterOf(storyIndex)*3+2;
    storyPages(last,ROOTS[last].outro,"Đóng",()=>{});
  };
  byId("story-true").onclick=()=>storyPages(17,ENDINGS[1],"Đóng",()=>{});
  byId("story-seed").onclick=()=>{
    const chapter=chapterOf(storyIndex);
    if (hasMemory(chapter)) return storyPages(chapter*3+1,[MEMORIES[chapter]],"Đóng",()=>{});
    storyIndex=chapter*3+1;
    renderRoots();
    warmSelection();
    startRoots(true);
  };
  byId("story-next").onclick=finishRoots;
  byId("story-return").onclick=()=>show("setup");
}
function rootsOutcome(s) {
  const chapter=chapterOf(s.index);
  byId("overlay-title").textContent=s.won ? s.index%3===2 ? "Hoàn thành chương "+(chapter+1) : "Qua màn "+(s.index+1) : "Thử lại màn "+(s.index+1);
  const rewards=[];
  if (s.prize) rewards.push(s.prize);
  if (s.unlock) rewards.push("Mở sân "+rootStage(s.index).name);
  if (s.seed) rewards.push("◆ "+MEMORIES[chapter][0]);
  byId("overlay-detail").textContent=s.won ? rewards.join(" · ") || rootStage(s.index).name : s.mission.hint;
  byId("story-next").textContent=s.won ? s.index===17?"Xem kết":"Tiếp tục" : "Đấu lại";
  byId("story-return").textContent="Về chương "+(chapter+1);
}
function drawRoots(s,p,q) {
  const t=p.now/1000;
  ctx.save();
  if (s.index) {
    ctx.fillStyle=s.index===1?"#fdffb5":"#ffbe69";
    for(let i=0;i<24;i++) {
      const x=(i*173+18*Math.sin(i+t))%960;
      const y=430-((t*(10+i%6)+i*83)%354);
      ctx.globalAlpha=.48+.35*Math.sin(i+t*2);
      ctx.fillRect(x,y,i%3+1,i%3+1);
    }
    ctx.globalAlpha=1;
  }
  if (s.index===0 && s.won) {
    // Three fissures meet at an arrow pointing to the glasshouse.
    ctx.lineWidth=3;
    ctx.strokeStyle="#ffeba1";
    ctx.shadowColor="#ffa321";
    ctx.shadowBlur=10;
    const x=clamp(q.x,180,780);
    for (const dir of [-1,0,1]) {
      ctx.beginPath();
      ctx.moveTo(x+80*dir,441);
      for(let k=1;k<=6;k++) ctx.lineTo(x+dir*(6-k)*13+Math.sin(k*4)*5,441+k*10);
      ctx.stroke();
    }
  }
  if (s.index===1 && q.garden) {
    const {x,radius}=q.garden;
    ctx.strokeStyle="#e4ff9d";
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.ellipse(x,RULES.ground,radius,20,0,0,2*Math.PI);
    ctx.stroke();
  }
  if (s.index===2 && q.action?.element==="titan") {
    const a=q.action;
    for(const hit of a.sequence.hits) {
      if (a.time>=hit.at) continue;
      const x=a.origin+hit.pillar*a.facing;
      ctx.fillStyle="#ff672380";
      ctx.fillRect(x-69,438,138,14);
      ctx.strokeStyle=hit.pillar===360?"#fffdd7":"#ffd342";
      ctx.lineWidth=3;
      ctx.beginPath();
      for(let i=-6;i<=6;i++) ctx.lineTo(x+i*11,445+Math.sin(i*2)*6);
      ctx.stroke();
      ctx.fillStyle=ctx.strokeStyle;
      ctx.fillRect(x-69,452,138*(a.time/hit.at),4);
    }
  }
  ctx.restore();
}
