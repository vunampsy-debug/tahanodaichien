const fs=require("node:fs"),path=require("node:path");
const modules=["assets","engine","tower","story-content","story","story-combat","controls","economy"];
const code=modules.map(name=>fs.readFileSync(path.join(process.cwd(),"src",name+".js"),"utf8")).join("\n");
const core=Function(code+"\nreturn {ROSTER,ASSETS,ROOTS,STARTERS,CRATES,PRICE,REFUND,QUESTS,cratePool,campaignRandom,onlineRandom,Duel,RootsBattle,ChronicleBattle,validControls,unpackControls,recordControls,blankPad,MAX_RECORD,TOWER_CAMPAIGNS,towerOpening,towerOutcome,towerStartingRage,combatPoints}")();
function rules(b,check){
  const {seconds,bars,bestOf}=b;
  check([60,90,99,120,0].includes(seconds)&&[1,3,5,7,10].includes(bars)&&[1,3,5].includes(bestOf),"Luật đấu không hợp lệ.");
  return {seconds,bars,bestOf};
}
function plan(p,b,seed,check){
  const {mode,hero,index,enemy,difficulty}=b;
  check(p.owned.includes(hero),"Chưa sở hữu võ sĩ.",403);
  const r={mode,hero,seed,side:0};
  if(mode==="story"){
    const m=core.ROOTS[index];
    check(Number.isInteger(index)&&m&&index<=p.roots.cleared,"Màn chưa mở.");
    return {...r,index,enemy:m.fighter,challenge:!!b.challenge&&index%3===1,complete:p.roots.bits===63,
      settings:{bestOf:1,endOnDraw:true,seconds:0,bars:m.bars,difficulty:m.difficulty}};
  }
  if(mode==="tower"||mode==="frenzy"){
    const campaign=core.TOWER_CAMPAIGNS[mode];
    const progress=p.towers[mode]??={best:0};
    const checkpoint=b.floor===0?core.towerOpening(campaign,hero,core.campaignRandom(seed,-1)):progress.checkpoint;
    check(checkpoint&&checkpoint.floor===b.floor&&checkpoint.fighter===hero,"Hãy tải lại tiến trình tháp.",409);
    progress.checkpoint=checkpoint;
    const floor=campaign.floors[b.floor];
    const pickup=checkpoint.pickupX===null?null:{x:checkpoint.pickupX,fraction:campaign.rules.pickupHeal};
    return {...r,enemy:floor.fighter,checkpoint,settings:{...campaign.rules,difficulty:floor.difficulty,pickup}};
  }
  check(["duel","offline"].includes(mode)&&typeof enemy==="string"&&Object.hasOwn(core.ROSTER,enemy)&&
    (mode!=="offline"||p.owned.includes(enemy))&&["easy","normal","hard","nightmare"].includes(difficulty),"Trận không hợp lệ.");
  return {...r,enemy,settings:{...rules(b,check),difficulty}};
}
function makeDuel(r){
  const rng=r.mode==="online"?core.onlineRandom(r.seed):core.campaignRandom(r.seed,0);
  const ids=r.side?[r.enemy,r.hero]:[r.hero,r.enemy];
  const d=new core.Duel(ids.map(id=>core.ASSETS.fighters[id]),r.settings,rng);
  if(r.mode==="story"){
    d.story=r.index<3?new core.RootsBattle(r.index,r.challenge):new core.ChronicleBattle(r.index,r.challenge,r.complete);
    if(r.challenge)d.fighters[1].rage=100;
  }
  if(r.checkpoint){
    const [f,o]=d.fighters;
    Object.assign(f,{hp:core.combatPoints(r.checkpoint.hp),...core.towerStartingRage()});
    d.play(f,d.formPose(f,"idle"),true);
    o.rage=core.TOWER_CAMPAIGNS[r.mode].floors[r.checkpoint.floor].rage??0;
  }
  return d;
}
function* inputs(frames){
  if(!Array.isArray(frames)||frames.length>18000)return;
  for(const row of frames){
    if(!Array.isArray(row)||row.length!==2)return;
    const [n,p]=row;
    if(!Number.isInteger(n)||n<1||n>core.MAX_RECORD||!core.validControls(p))return;
    for(let i=0;i<n;i++)yield core.unpackControls(p);
  }
}
function replay(r,proof){
  const {ticks,frames,other}=proof;
  if(!Number.isInteger(ticks)||ticks<1||ticks>core.MAX_RECORD||Date.now()-r.at+2200<ticks*1000/60)return null;
  const d=makeDuel(r),stats={},a=inputs(frames),b=inputs(other);
  const multi=["offline","online"].includes(r.mode);
  let guard=-Infinity,untouched=true,active=0,engaged=0;
  const add=(k,n=1)=>stats[k]=(stats[k]||0)+n;
  d.metrics={
    event(f,k){if(f.i===r.side){add(k);if(k==="guard")guard=f.now}},
    hit(f,o,name,lost,type){
      if(f.i!==r.side)return;
      const family=name.split("-")[0];
      if(family==="punch"||family==="kick")add(family);
      if(f.y>0)add("air");
      if(["air-fall","knockdown"].includes(type))add("down");
      if(f.combo===5||f.combo===10)add("combo"+f.combo);
      if(f.now-guard<=1000){add("counter");guard=-Infinity}
      if(!o.hp&&(name==="skill"||name==="blast"))add("finisher");
    }
  };
  for(let i=1;i<=ticks;i++){
    const pad=a.next().value;
    const rival=multi?b.next().value:d.cpu(1000/60);
    if(!pad||!rival)return null;
    const f=d.fighters[r.side],o=d.fighters[1-r.side],ohp=o.hp,hp=f.hp,prior=d.phase;
    if(prior==="fight"){
      if(pad.tap.size||pad.dash||pad.chainInputs.length)active++;
      if(rival.tap.size||rival.dash||rival.chainInputs.length)engaged++;
    }
    d.step(1000/60,r.side?[rival,pad]:[pad,rival]);
    d.soundEvents.length=0;
    if(prior!=="fight")continue;
    if(hp>f.hp)untouched=false;
    if(ohp>o.hp)add("damage",Math.ceil(ohp-o.hp));
    if(d.phase!=="roundEnd")continue;
    const won=d.roundWinner===r.side;
    if(won&&untouched)stats.perfect=1;
    untouched=true;guard=-Infinity;
    if(!d.scores.includes(d.wins)&&!(d.endOnDraw&&d.roundWinner===null))continue;
    if(r.mode==="online"?ticks-i>240:ticks!==i||!a.next().done||multi&&!b.next().done)return null;
    if(won&&f.hp>=.7*f.maxHp)stats.strong=1;
    if(won&&f.hp<.15*f.maxHp)stats.clutch=1;
    return {won,draw:d.roundWinner===null,stats,f,story:d.story,active:active>=2&&(!multi||engaged>=2)};
  }
  return null;
}
module.exports={...core,plan,rules,replay,makeDuel};
