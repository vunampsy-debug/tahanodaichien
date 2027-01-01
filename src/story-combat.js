// Rules for episodes 04–18. Only individual story duels own this state.
class ChronicleBattle extends RootsBattle {
  constructor(index,retry,complete) {
    super(index,retry);
    this.complete=complete;
    this.wind=0;
    this.charge=0;
    this.rod=170;
    this.flashUntil=0;
    this.disabledUntil=0;
    this.bell=0;
    this.echo=0;
    this.nextEcho=0;
    this.hazards=[];
  }
  guard(f,timing) {
    super.guard(f,timing);
    if (!f.i && this.index===13 && timing<=180) this.seed=true;
  }
  hit(d,p,q) {
    if (p.i) return;
    const i=this.index;
    if (i===4 && q.y>0) this.seed=true;
    if (i===10 && this.appeared && p.now-this.appeared<=2000) this.seed=true;
    if (i===16 && this.dodged) this.seed=true;
    if (!this.reward && ((i===3 && this.counterUntil>=p.now) ||
        (i===6 && this.dodged && Math.abs(q.x-p.x)<=145))) {
      const n=i===3?30:20;
      d.addRage(p,n);
      this.reward=true;
      d.notify("PHẢN CÔNG +"+n,p,"#ffde80","ability");
    }
    if (i===17 && p.combo%5===0) {
      this.silenced=q.now+4000;
      d.notify("KHÓA HỒI MÁU",q,"#ffde80","ability");
    }
  }
  miss(d,shot) {
    const [p,q]=d.fighters;
    if (shot.owner!==q || shot.counted) return;
    shot.counted=true;
    if (this.index===7 && shot.shot?.ice && (shot.coldPass || p.weakened?.frost && p.weakened.until>=p.now)) this.ice=true;
    if (this.index===9 && shot.shot?.catalyst && d.venomCount(q)) {
      this.flashUntil=p.now+3000;
      d.notify("HỒ SƠ · ARIA",p,"#dfafff","ability");
    }
    if (this.index===16 || this.index===6) this.dodged=true;
  }
  onStrike(d,a,missed) {
    const [p,q]=d.fighters;
    if (q.action!==a || a.element!=="raika") return;
    if (this.index===3 && missed) this.counterUntil=p.now+3000;
    if (this.index===5 && this.awake && Math.abs(a.targetX-this.rod)<=85) {
      this.rod=960-this.rod;
      q.volts=0;
      this.stagger(d,q,"QUÁ TẢI");
    }
  }
  stagger(d,q,label) {
    d.react(q,"stun",-q.dir,0);
    q.reaction.left=q.reaction.duration=3000;
    this.disabledUntil=q.now+3000;
    d.notify(label,q,"#ffdc78","ability");
  }
  cpu(d,pad,gap) {
    const [p,q]=d.fighters, i=this.index;
    if (this.ritual || q.now<this.disabledUntil || d.hitstop>0) return true;
    if (q.action || q.reaction || q.y>0) return false;
    if (!this.awake && [5,8,14].includes(i) && q.rage>=100) q.rage=99;
    if (!q.enraged) return false;
    if (i===4 && q.now>=this.nextCast) {
      pad.tap.add("jump");
      this.nextCast=q.now+2600;
      return true;
    }
    if (i===8 && !this.retreat && q.rage>=MOVES.skill.cost) {
      pad.tap.add("skill");
      this.retreat=true;
      return true;
    }
    if (i===14 && !this.released && !q.fireRing && q.rage>=MOVES.skill.cost) {
      pad.tap.add("skill");
      return true;
    }
    if (i===14 && q.fireRing?.releaseAt===null && q.rage>=MOVES.blast.cost) {
      pad.tap.add("blast");
      return true;
    }
    // Keep a spear in reserve until the target is cold.
    if (i===7 && !(p.weakened?.frost && p.weakened.until>p.now)) {
      if (gap>89) pad.held.add(q.x>p.x?"left":"right");
      else pad.tap.add("punch");
      return true;
    }
    // Leave space to react to a spear or sphere, even on the first cast.
    if ((i===7 || i===16) && q.rage>=MOVES.blast.cost && q.now>=this.nextCast && gap<240 &&
        q.x>RULES.left+15 && q.x<RULES.right-15 && q.now>=q.rootUntil) {
      pad.held.add(q.x>p.x?"right":"left");
      return true;
    }
    if (q.rage>=MOVES.blast.cost && q.now>=this.nextCast &&
      ([3,5].includes(i) && gap<500 || i===7 && gap<565 || i===10 && gap<365 ||
       i===16 && gap<590 || i===11 && d.venomCount(q)===3 && gap<475)) {
      pad.tap.add("blast");
      this.nextCast=q.now+(i===16?4300:3500);
      return true;
    }
    if (i===11 && this.cleanX && Math.abs(this.cleanX-q.x)>50 && gap>180) {
      pad.held.add(this.cleanX>q.x?"right":"left");
      return true;
    }
    return false;
  }
  tick(d,dt) {
    const [p,q]=d.fighters,i=this.index,t=p.now;
    if (!p.hp || !q.hp) return;
    const half=q.hp<=q.maxHp/2;
    if (!this.awake && (this.retryMemory || half || (![5,8,14].includes(i) && (t>=4500 || q.hp<=q.maxHp*.8)))) {
      this.awake=true;
      q.enraged=true;
      q.rage=100;
      q.powerAt=null;
      d.cue("rage",q);
      d.notify("NỘ KHÍ",q,"#93fff5","ability");
    }
    if (i===4) {
      const phase=t%8000;
      this.wind=phase>6500 ? (Math.floor(t/8000)%2 ? -1:1) : 0;
      if (phase>7300) for (const f of [p,q]) {
        if (f.block && f.y===0 || f.rootUntil>t) continue;
        f.x=clamp(f.x+this.wind*dt*.18,RULES.left,RULES.right);
      }
      if (phase>7300) d.separateBodies(p,q);
    }
    if (i===8) this.ebb=this.awake && t%9000<4000;
    if (i===11) {
      const x=Math.floor(t/10000)%2 ? 748:212;
      if (x!==this.cleanX) {this.charge=0;this.cleanX=x}
      this.charge=Math.hypot(x-p.x,p.y)<=84 ? this.charge+dt : 0;
      if (this.charge>=1000 && d.venomCount(q)) {
        d.damageOverTime=d.damageOverTime.filter(s=>!s.venom || s.attacker!==q);
        this.charge=0;
        d.notify("GIẢI ĐỘC",p,"#73ffd3","ability");
      }
    }
    if (i===17) this.finale(d,p,q);
  }
  finale(d,p,q) {
    const t=p.now;
    if (this.ritual) {
      const r=this.ritual;
      if (r.sent<3 && t>=r.at) {
        r.sent++;
        if (p.block && p.y<=.1) {
          r.held++;
          d.cue("parry",p);
          d.notify("ĐỠ "+r.held+"/3",p,"#98efff");
        } else d.notify("TRƯỢT NHỊP",p);
        r.at=t+1500;
      }
      if (r.sent===3 && t>r.at+2500) this.ritual=null;
      return;
    }
    if (this.complete && !this.attempted && q.hp<=200) {
      this.attempted=true;
      this.hazards=[];
      q.action=null;
      q.block=false;
      q.vx=0;
      d.projectiles=[];
      this.ritual={sent:0,held:0,at:t+2200};
      this.beatUntil=0;
      return;
    }
    if (q.hp<=500 && !this.attempted && this.echo<3 && t>=this.nextEcho) {
      const type=this.echo++;
      this.nextEcho=t+7600;
      const dir=p.x<q.x?-1:1;
      const points=type===1 ? [100,230,360].map(offset=>q.x+offset*dir) : [type===2?q.x:p.x];
      points.forEach((x,k)=>this.hazards.push({type,x,at:t+[1150,1100,2800][type]+200*k,r:[85,69,260][type]}));
    }
    this.hazards=this.hazards.filter(h=>{
      if (t<h.at) return true;
      if (!h.fired) {
        h.fired=true;
        d.cue("impact",q);
        if (Math.abs(p.x-h.x)<=h.r && (h.type!==1 || p.y<=.1) && !vanished(p) && !p.invul) {
          const lost=d.loseHp(p,(p.block?10:[40,22,65][h.type])*d.zoneDamageScale(q));
          d.notify("−"+lost,p,"#ffb988");
          if (!p.hp) d.react(p,"knockdown",q.dir,60);
        }
      }
      return t<h.at+270;
    });
  }
  breakBeat(d,f,other,input) {
    if (!this.ritual || f.i || f.assistOwner) return super.breakBeat(d,f,other,input);
    if (!edge(input,"power") || this.ritual.sent<3) return false;
    if (this.ritual.held>=2) {
      this.saved=true;
      other.hp=0;
      d.cue("rage",f);
    } else this.ritual={sent:0,held:0,at:f.now+1700};
    return true;
  }
  status(p,q) {
    const i=this.index,t=p.now,r=this.ritual;
    if (r) return r.sent<3 ? "Giữ đỡ · Nhịp "+(r.sent+1)+"/3 · Đã đỡ "+r.held :
      r.held>=2?"Bấm Nộ để cứu Blackhole":"Bấm Nộ thử lại · Chờ để đấu tiếp";
    if (this.beatUntil>t) return "Nộ · Bẻ nhịp";
    if (this.disabledUntil>t) return "Phản công · "+Math.ceil((this.disabledUntil-t)/1000)+"s";
    if (this.seed) return "◆ "+MEMORIES[Math.floor(i/3)][0];
    switch(i) {
      case 3:return this.reward?"Phản công thành công":this.counterUntil>t?"Đánh trả ngay!":"Né sét rồi đánh trả";
      case 4:return this.wind ? (this.wind>0?"Gió →":"← Gió")+" · Giữ đỡ":"Đánh trúng trên không";
      case 5:return this.awake?"Dụ sét vào cột sáng":"Cột thu lôi ở 400 HP";
      case 6:return this.reward?"Áp sát thành công":this.dodged?"Áp sát phản công":"Né chưởng nước";
      case 7:return this.ice?"Thắng để lấy Bọt khí":"Khi lạnh, né hoặc đỡ thương";
      case 8:return this.ebb?"Nước rút · Tầm 250 px":"Nước dâng · Tầm 500 px";
      case 9:return this.flashUntil>t?"Hồ sơ · Vesper trao dùi cho Aria":"Né bình thuốc khi trúng độc";
      case 10:return t-this.appeared<2000?"Phản công ngay!":"Chờ Noctis hiện thân";
      case 11:return dPercent(this.charge);
      case 12:return "Né tia rồi phản công";
      case 13:return "Đỡ chuẩn để lấy ký ức";
      case 14:return q.fireRing?.releaseAt!=null?"Rời vùng lửa · "+Math.ceil((q.fireRing.releaseAt-t)/1000)+"s":"Flame on! ở 400 HP";
      case 15:return q.hp>250?"Bình tâm · Hút máu":"Phẫn nộ · Tăng tốc";
      case 16:return this.dodged?"Phản công trước quả kế!":"Né quả cầu rồi đánh trả";
      case 17:return this.hazards.length?["Né sét!","Nhảy qua trụ!","Rời vòng lửa!"][this.hazards[0].type]:
        this.silenced>t?"Khóa hồi máu":q.hp>500?"Nối 5 đòn để khóa hồi máu":this.complete&&!this.attempted?"Chuẩn bị đỡ ở 200 HP":"Phẫn nộ";
    }
  }
}
function dPercent(ms) {return "Vùng giải độc · "+Math.min(100,Math.floor(ms/10))+"%"}


function drawChronicle(s,p,q) {
  const t=p.now, floor=RULES.ground;
  ctx.save();
  const ring=(x,r,color,fill=false)=>{
    ctx.beginPath();
    ctx.ellipse(x,floor,r,Math.min(25,r*.23),0,0,Math.PI*2);
    ctx.fillStyle=color+"40";
    if (fill) ctx.fill();
    ctx.lineWidth=3;
    ctx.strokeStyle=color;
    ctx.stroke();
  };
  const beam=(x,w,color,height=350)=>{
    const g=ctx.createLinearGradient(0,floor-height,0,floor);
    g.addColorStop(0,color+"00");g.addColorStop(1,color+"55");
    ctx.fillStyle=g;ctx.fillRect(x-w/2,floor-height,w,height);
  };
  const i=s.index;
  if (i===4 && s.wind) {
    ctx.strokeStyle="#eaffffc7";
    ctx.lineWidth=2;
    for(let j=0;j<17;j++){
      const x=((t*.6+j*195)%1120-75)*s.wind+(s.wind>0?0:960),y=162+j*15;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+55*s.wind,y);ctx.lineTo(x+48*s.wind,y-5);
      ctx.stroke();
    }
  }
  if (i===5 && s.awake) {
    beam(s.rod,104,"#bc99ff");
    ring(s.rod,85,"#ffef89",true);
    ring(s.rod,47+20*Math.sin(t/165),"#f8ddff");
  }
  if (i===8 && s.awake) {
    const x=960*(t%9000)/9000;
    ctx.beginPath();ctx.moveTo(480,170);ctx.lineTo(x-90,floor);ctx.lineTo(x+90,floor);
    ctx.fillStyle=s.ebb?"#fffbd84d":"#ffe9a52b";ctx.fill();
    if (!s.ebb) {
      ctx.fillStyle="#1e99c653";
      ctx.fillRect(0,floor-40,960,135);
    }
  }
  if (i===11 && s.cleanX) {
    beam(s.cleanX,150,"#62ffbf",180);
    ring(s.cleanX,84,"#b1ffcc",true);
    ctx.fillStyle="#e7fffa";
    ctx.fillRect(s.cleanX-15,floor-62,30,10);
    ctx.fillRect(s.cleanX-5,floor-72,10,30);
    ctx.fillRect(s.cleanX-64,floor+18,128*Math.min(1,s.charge/1000),4);
  }
  if ((i===10 || i===13) && q.action?.swapped) ring(q.action.targetX,85,"#cebdff");
  if (i===14 && q.fireRing) ring(q.x,q.fireRing.radius,"#fff0a5");
  for (const h of s.hazards) {
    const c=["#d8baff","#ffd268","#ff764a"][h.type];
    ring(h.x,h.r,c,true);
    if (!h.fired) {
      const warning=[1150,1100,2800][h.type];
      ring(h.x,h.r*clamp((h.at-t)/warning,0,1),c);
    } else if (h.type===0) {
      ctx.beginPath();ctx.moveTo(h.x,50);
      for(let j=1;j<=14;j++) ctx.lineTo(h.x+(j%2?17:-17),50+j*28);
      ctx.strokeStyle="#f3eaff";ctx.lineWidth=9;ctx.shadowBlur=16;ctx.shadowColor=c;ctx.stroke();
    } else if (h.type===1) {
      ctx.fillStyle="#cd7936";ctx.strokeStyle="#ffe3ac";
      ctx.beginPath();ctx.moveTo(h.x-63,floor);ctx.lineTo(h.x-42,floor-85);
      ctx.lineTo(h.x+12,floor-114);ctx.lineTo(h.x+64,floor);ctx.closePath();ctx.fill();ctx.stroke();
    } else {
      for(let j=-8;j<=8;j++) beam(h.x+j*31,32,c,150+90*Math.cos(j*5));
    }
  }
  const r=s.ritual;
  if (r) {
    if (r.sent<3) {
      const u=clamp((r.at-t)/1450,0,1);
      beam(p.x+(q.x-p.x)*u,38,"#ffccf2",300);
      ring(p.x,40+150*u,"#ffe572");
    }
    for(let j=0;j<3;j++){
      ctx.fillStyle=j<r.held?"#92fff6":j<r.sent?"#ffa19b":"#e8c585";
      ctx.save();ctx.translate(440+j*40,155);ctx.rotate(Math.PI/4);
      ctx.fillRect(-9,-9,18,18);ctx.restore();
    }
  }
  ctx.restore();
}
