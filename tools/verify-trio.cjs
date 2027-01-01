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
      assert.equal(500-target.hp,copy?Math.ceil(base/2):full,id+" copied="+copy);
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
    assert.equal(500-target.hp,Math.ceil((500-f.hp)*.25));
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
    const {fight,f,target,cast,run}=duel("manhhung");
    f.block=true;
    f.guardAt=f.now-100;
    fight.strike(target,f,"kick",-1);
    assert.equal(f.kinetic,2);
    f.block=false;
    cast();
    assert.equal(f.action.pose,f.data.forms.kick);
    target.x=610; // The ball follows its trajectory, not the initial target position.
    run(1600);
    assert.equal(target.hp,395);
    assert.equal(f.kinetic,0);
    assert.equal(fight.projectiles.length,0);
  }
  for (const dir of [-1,1]) {
    const {fight,f,target,cast,run}=duel("manhhung");
    f.dir=dir;
    f.x=dir===1 ? 200 : 760;
    target.x=f.x+dir*650;
    cast();
    run(1050);
    assert.equal(target.hp,500);
    assert(fight.projectiles[0].returning);
    target.x=f.x+dir*340;
    run(900);
    assert.equal(target.hp,415);
    assert.equal(fight.projectiles.length,0);
  }
  {
    const {fight,f,target,cast,run}=duel("manhhung");
    target.x=320;
    target.invul=3000;
    cast();
    run(2100);
    assert.equal(target.hp,500);
    assert.equal(fight.projectiles.length,0);
  }
  {
    const {fight,f,target,cast,run}=duel("dat");
    assert(fight.beginAttack(f,"skill",blankPad(),true));
    run(900);
    assert.equal(f.beats,3);
    assert.equal(target.hp,462);
    assert.equal(target.reaction.type,"stun");
    cast();
    assert.equal(f.beats,0);
    run(900);
    assert.equal(target.hp,352);
    assert.equal(target.reaction.type,"air-fall");
    assert.equal(fight.projectiles.length,0);
  }
  for(const copy of [false,true]) {
    const {fight,f,target,cast,run}=duel("dat",copy);
    target.x=680;
    cast();
    run(1400);
    assert.equal(target.hp,copy ? 460 : 420);
    assert.equal(fight.projectiles.length,0);
  }
  {
    const {fight,f,target,run}=duel("dat");
    fight.beginAttack(f,"skill",blankPad(),true);
    target.x=100;
    run(900);
    assert.equal(f.beats,3); // Drums also reach behind the player.
    assert.equal(target.hp,462);
  }
  {
    const {fight,f,target,run}=duel("dat");
    fight.beginAttack(f,"skill",blankPad(),true);
    target.y=200;
    target.vy=150;
    run(260);
    assert.equal(target.hp,500);
    run(680);
    assert.equal(f.beats,1); // Only the final beat reached the landing.
  }
  {
    const {fight,f,target,run}=duel("dat");
    const pad=blankPad();
    pad.held.add("block");
    fight.beginAttack(f,"skill",blankPad(),true);
    for(let i=0;i<100;i++) fight.step(10,[blankPad(),pad]);
    assert.equal(f.beats,0);
    assert(!target.reaction);
  }
  for(const gap of [216,481]) {
    const {fight,f,target,run}=duel("dat");
    target.x=f.x+gap;
    assert(fight.beginAttack(f,gap===216?"skill":"blast",blankPad(),true));
    run(1400);
    assert.equal(target.hp,500);
    assert.equal(f.beats,0);
  }
  for(const expire of [true,false]) {
    const {fight,f,run}=duel("dat");
    fight.beginAttack(f,"skill",blankPad(),true);
    run(900);
    assert.equal(f.beats,3);
    if(expire) run(4000);
    else fight.spendRage(f,100);
    assert.equal(f.beats,0);
  }
  for (const hp of [300,500,1000]) {
    const {fight,f,target,cast,run}=duel("huyentrang");
    f.maxHp=hp;
    f.hp=100;
    cast();
    run(1700);
    assert.equal(f.hp-100,Math.ceil((2+hp*.02)*2/3));
    assert.equal(fight.zoneDamageScale(target),.5);
    fight.loseHp(target,2000);
    assert.equal(target.hp,1);
    fight.spendRage(f,100);
    assert.equal(f.healingZone,null);
    run(8500);
    const before=100+Math.ceil((2+hp*.02)*2/3);
    assert.equal(f.hp,before+Math.ceil(10+(hp-before)*.10));
  }
}
const source=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+test+")(assert)",{assert});
console.log("Magnus, drums, piano, healing, budget, OKR, copies and resets pass.");
