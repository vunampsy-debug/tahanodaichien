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
    d.story=new RootsBattle(index,challenge);
    const [p,q]=d.fighters;
    const run=(ms,cpu=false)=>{
      for(let i=0;i<ms;i+=10) d.step(10,[blankPad(),cpu?d.cpu(10):blankPad()]);
    };
    return {d,p,q,run,s:d.story};
  }
  for (const id of Object.keys(ROSTER)) {
    for (let index=0;index<3;index++) {
      const {p,q,d,run}=scenario(index,id);
      assert.equal(d.maxHp,index===2 ? 800:500);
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
  console.log("Chapter 1 · all roster matchups initialized, counter, beat, seed and armor verified.");
}
const source=["assets.js","engine.js","story.js"].map(name=>fs.readFileSync(path.join(__dirname,"../src",name),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+verify+")(assert)",{assert,console});
