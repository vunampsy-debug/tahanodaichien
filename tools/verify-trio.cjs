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
  for (const id of ["manhhung","huongly","thuhien"]) {
    const {fight,f,target,run}=duel(id);
    f.enraged=false;
    fight.start(f,"transform");
    run(1100);
    assert(f.enraged);
    if (id==="huongly") assert(f.budget>=20);
    if (id==="thuhien") assert(target.assignment);
    fight.spendRage(f,100);
    assert.equal(target.assignment,null);
    assert.equal(f.budget,0);
  }
  for (const [id,base,full] of [["manhhung",85,135],["huongly",90,130],["thuhien",65,170]]) {
    for(const copy of [false,true]){
      const {f,target,cast,run}=duel(id,copy);
      target.x=510;
      if (!copy) {
        if(id==="huongly") {f.budget=100; f.hp=300;}
        if(id==="thuhien") {target.late=3;target.rage=95;}
        if(id==="manhhung") f.kinetic=5;
      }
      cast();
      run(1500);
      assert.equal(500-target.hp,copy?base/2:full,id+" copied="+copy);
      if(!copy) {
        if(id==="huongly") assert.equal(f.hp,350);
        if(id==="thuhien") assert(target.rage>=80 && target.rage<85);
        assert.equal(f.kinetic+target.late,0);
      }
    }
  }
  {
    const {fight,f,target}=duel("manhhung");
    fight.strike(target,f,"kick",-1);
    assert.equal(f.kinetic,1);
    assert(Math.abs(500-target.hp-(500-f.hp)*.25)<.001);
    fight.spendRage(f,100);
    assert.equal(f.kinetic,0);
  }
  {
    const {fight,f,target,run}=duel("thuhien");
    fight.assignTask(target);
    const first=target.assignment.index;
    run(3010);
    assert.notEqual(target.assignment.index,first);
    assert.equal(target.hp,480);
    assert.equal(target.late,1);
    Object.assign(target.assignment,{hits:2,damage:32,punch:true,kick:true,distance:260});
    run(3010);
    assert.equal(target.late,0);
    fight.spendRage(f,100);
    assert.equal(target.assignment,null);
  }
  {
    const {fight,f,target,run}=duel("huongly");
    run(1000);
    assert(Math.abs(f.budget-3)<.001);
    fight.strike(f,target,"kick",1);
    assert(Math.abs(f.budget-18)<.001);
  }
  {
    const {f,target,cast,run}=duel("manhhung");
    cast();
    target.x=610;
    run(900);
    assert.equal(target.hp,500);
  }
}
const source=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+test+")(assert)",{assert});
console.log("Newton, budget, OKR, copies and resets pass.");
