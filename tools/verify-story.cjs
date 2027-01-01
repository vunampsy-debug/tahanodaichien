const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");

function verify(assert){
  function scenario(index,id="nam",challenge=false){
    const m=ROOTS[index];
    const d=new Duel([ASSETS.fighters[id],ASSETS.fighters[m.fighter]],{
      bestOf:1,seconds:0,bars:m.bars,difficulty:m.difficulty
    },()=>.65);
    d.phase="fight";
    d.story=index<3?new RootsBattle(index,challenge):new ChronicleBattle(index,challenge,false);
    const [p,q]=d.fighters;
    const run=(ms,cpu=false)=>{
      for(let i=0;i<ms;i+=10) d.step(10,[blankPad(),cpu?d.cpu(10):blankPad()]);
    };
    return {d,p,q,run,s:d.story};
  }
  assert.equal(ROOTS.length,18);
  assert.equal(new Set(ROOTS.map(m=>m.stage)).size,18);
  for (const [i,m] of ROOTS.entries()) {
    const stage=rootStage(i);
    assert(stage.thumb && (!stage.unlock || stage.unlock===i+1),stage.name);
    assert.equal(ROSTER[m.fighter].system,"fantasy");
    assert(m.intro.length && m.outro.length && m.hint);
  }
  for (const id of Object.keys(ROSTER)) {
    for (let index=0;index<ROOTS.length;index++) {
      const {p,q,d,run}=scenario(index,id);
      assert.equal(d.maxHp,ROOTS[index].bars*100);
      run(5000,true);
      assert([p.x,p.hp,q.x,q.hp,p.rage,q.rage].every(Number.isFinite),id);
    }
  }
  {
    const {d,p,q,s,run}=scenario(0);
    run(100);
    p.block=true;
    p.guardAt=0;
    d.strike(q,p,"punch",-1);
    assert.equal(s.beatUntil,600);
    const tap=blankPad();
    tap.tap.add("power");
    const before=p.rage;
    d.step(10,[tap,blankPad()]);
    assert(p.rage>=before+25 && p.x>342 && s.usedBeat);
    s.guard(p,30);
    assert.equal(s.beatUntil,0);
    const n=p.rage;
    d.strike(p,q,"punch",1);
    assert(s.reward && p.rage>=n+30);
    const earned=p.rage;
    d.strike(p,q,"punch",1);
    assert(p.rage<earned+30);
  }
  {
    const {d,p,q,s,run}=scenario(0);
    s.guard(p,35);
    run(3100);
    d.strike(p,q,"kick",1);
    assert(!s.reward);
  }
  for(const delayed of [false,true]) {
    const {d,p,q,s,run}=scenario(1,"nam",true);
    run(1800,true);
    assert(insideGarden(q,p));
    d.strike(p,q,"kick",1);
    assert(!s.seed);
    p.x=70;
    run(delayed?3100:500);
    assert(s.counterUntil);
    d.strike(p,q,"kick",1);
    assert.equal(Boolean(s.seed),!delayed);
  }
  for (const dodge of [true,false]) {
    const {d,p,q,s,run}=scenario(2);
    q.hp=401;
    run(10);
    assert(!stoneArmor(q));
    q.hp=400;
    run(10);
    assert(stoneArmor(q));
    p.x=q.x-360;
    assert(d.beginAttack(q,"blast",blankPad(),true));
    run(500);
    if(dodge){p.y=2;p.vy=860;}
    run(330);
    assert.equal(Boolean(s.breakUntil),dodge);
    assert.equal(p.hp===800,dodge);
    if (dodge) {
      run(800);
      d.strike(p,q,"kick",1);
      assert(!stoneArmor(q));
      run(3010);
      assert(stoneArmor(q));
    }
  }
  {
    const {p,q,d,s,run}=scenario(5);
    q.hp=400;
    p.x=s.rod;
    q.x=p.x+300;
    run(800,true);
    assert.equal(s.rod,790);
    assert(s.disabledUntil>p.now);
  }
  {
    const {p,q,d,s,run}=scenario(4);
    q.y=50;
    d.strike(p,q,"kick",1);
    assert(s.seed);
    run(7600);
    assert(s.wind);
  }
  {
    const {p,q,d,s,run}=scenario(7,"nam",true);
    run(10);
    d.strike(q,p,"punch",-1);
    assert(p.weakened.frost);
    const guard=blankPad();
    guard.held.add("block");
    for(let i=0;i<230;i++) d.step(10,[guard,d.cpu(10)]);
    assert(s.ice,"ice guard");
  }
  {
    const {p,q,d,s,run}=scenario(8);
    q.hp=400;
    run(10);
    assert(s.ebb);
    run(4100);
    assert(!s.ebb);
  }
  {
    const {p,q,d,s,run}=scenario(10,"nam",true);
    run(800,true);
    assert(s.appeared && s.appeared<=p.now);
    d.strike(p,q,"kick",1);
    assert(s.seed);
  }
  {
    const {p,q,d,s,run}=scenario(11,"nam",true);
    run(10);
    p.x=s.cleanX;
    d.strike(q,p,"punch",-1);
    assert(d.venomCount(q));
    p.vx=0;
    run(1400);
    assert.equal(d.venomCount(q),0);
  }
  {
    const {p,q,d,s,run}=scenario(13);
    p.block=true;p.guardAt=0;
    d.strike(q,p,"punch",-1);
    assert(s.seed);
  }
  {
    const {p,q,d,s,run}=scenario(14);
    q.hp=400;
    run(6100,true);
    assert(s.released && s.disabledUntil>p.now);
  }
  {
    const {p,q,d,s,run}=scenario(16,"nam",true);
    run(10);
    p.invul=1900;
    run(1700,true);
    assert(s.dodged);
    d.strike(p,q,"kick",1);
    assert(s.seed);
  }
  for (const rescue of [false,true]) {
    const {p,q,d,s,run}=scenario(17);
    s.complete=rescue;
    q.hp=500;
    run(1500);
    assert.equal(p.hp,960);
    d.loseHp(q,1000);
    if (!rescue) {assert.equal(q.hp,0);continue;}
    assert.equal(q.hp,200);
    run(5500);
    assert.equal(s.ritual.held,0);
    const power=blankPad(),guard=blankPad();
    power.tap.add("power");
    d.step(10,[power,blankPad()]);
    guard.held.add("block");
    for(let i=0;i<500;i++) d.step(10,[guard,d.cpu(10)]);
    assert.equal(s.ritual.held,3);
    d.step(10,[power,blankPad()]);
    assert(s.saved && !q.hp);
  }
  console.log("6 chapters · roster, arenas, memories, bosses and both endings verified.");
}
const source=["assets.js","engine.js","story-content.js","story.js","story-combat.js"].map(name=>fs.readFileSync(path.join(__dirname,"../src",name),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+verify+")(assert)",{assert,console});
