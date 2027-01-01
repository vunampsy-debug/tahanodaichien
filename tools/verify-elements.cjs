const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
function test(assert) {
  function duel(id,copy=false) {
    const data=ASSETS.fighters;
    const fight=new Duel(copy ? [data.khiem,data[id]] : [data[id],data.aquamarine]);
    fight.phase="fight";
    const [f,target]=fight.fighters;
    Object.assign(f,{x:200,enraged:true,rage:100});
    target.x=300;
    const run=ms=>{
      const end=f.now+ms;
      while (f.now<end && fight.phase==="fight") fight.step(10,[blankPad(),blankPad()]);
    };
    const cast=()=>assert(fight.beginAttack(f,copy ? "skill" : "blast",blankPad(),true));
    return {fight,f,target,run,cast};
  }
  {
    const {fight,f,target,run}=duel("sylvia");
    f.hp=350;
    fight.strike(f,target,"punch",1);
    const hp=target.hp;
    run(8050);
    assert.equal(target.hp,hp-16);
    assert.equal(f.hp,358);
    assert.equal(f.seeds.length,0);
  }
  {
    const {target,cast,run}=duel("titan");
    cast();
    run(400);
    target.y=50;
    target.vy=460;
    run(500);
    assert.equal(target.hp,500);
  }
  {
    const {fight,f,target,run,cast}=duel("zephyr");
    cast();
    while(f.now<600) {
      const guard=blankPad();
      guard.held.add("block");
      fight.step(10,[blankPad(),guard]);
    }
    assert(!f.action && target.hp>=497 && target.y===0);
  }
  {
    const {fight,f,target,run,cast}=duel("titan");
    fight.permanentRage=true;
    cast();
    run(1500);
    assert.equal(f.rage,100);
    fight.nextRound();
    assert(!fight.fighters[0].enraged);
  }
  for (const copy of [false,true]) {
    for (const [id,total] of [["titan",90],["sylvia",48],["zephyr",95]]) {
      const {f,target,cast,run}=duel(id,copy);
      cast();
      assert.equal(f.rage,copy ? 75 : 60);
      run(id==="sylvia" ? 6450 : 1700);
      assert.equal(500-target.hp,copy ? {titan:8+10+28,sylvia:24,zephyr:8+3*5+25}[id] : total,id+" copy="+copy);
      assert(!f.action && !f.garden);
    }
  }
  {
    const {fight,f,target}=duel("titan");
    for (let i=0;i<6;i++) { fight.resetCombo(target); fight.strike(target,f,"punch",-1); }
    assert.equal(f.rocks,5);
    assert.equal(f.hp,500-6*Math.ceil(13*.7));
    assert.equal(f.vx,-46);
    fight.strike(f,target,"punch",1);
    assert.equal(500-target.hp,Math.ceil(27*1.25+25));
    assert.equal(target.reaction.type,"knockdown");
    assert.equal(f.rocks,0);
    fight.spendRage(f,100);
    assert(!f.enraged);
  }
  {
    const {fight,f,target,run,cast}=duel("sylvia");
    f.hp=300;
    for(let i=0;i<6;i++) { fight.resetCombo(f); fight.strike(f,target,"punch",1); }
    assert.equal(f.seeds.length,5);
    const hp=target.hp;
    run(1000);
    assert.equal(target.hp,hp-10);
    assert.equal(f.hp,305);
    cast();
    run(400);
    assert.equal(target.hp,hp-50);
    assert.equal(target.rootUntil-target.now,1250);
    assert.equal(f.seeds.length,0);
    fight.spendRage(f,100);
    assert(!f.garden && !target.rootUntil);
  }
  {
    const {fight,f,target,run}=duel("zephyr");
    const jump=blankPad();
    jump.tap.add("jump");
    const dash=blankPad();
    dash.dash=1;
    const step=input=>fight.step(10,[input,blankPad()]);
    step(jump);
    run(100);
    step(jump);
    step(jump);
    step(dash);
    run(150);
    step(dash);
    assert.equal(f.x,380);
    assert(f.x>target.x && f.airJumpUsed && f.airDashUsed);
    assert(Math.abs(f.rage-(92-.0055*f.now))<1e-6);
    run(1600);
    assert(!f.airDashUsed && !f.airJumpUsed);
  }
  {
    const {f,target,cast,run}=duel("zephyr");
    target.x=810;
    cast();
    run(550);
    assert(!f.action && f.x===550 && target.hp===500);
  }
}
const source=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+test+")(assert)",{assert});
console.log("Titan, Sylvia, Zephyr and Khiem copies pass.");
