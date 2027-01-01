const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

function test(assert) {
  for (const [id,p] of Object.entries(ROSTER)) {
    if (id==="thuhien") assert.equal(p.grade,"SSS");
    else if (["manhhung","huongly","minh","khiem","aquamarine","go","hoavien"].includes(id)) assert.equal(p.grade,"SS",id);
    else if (p.system==="fantasy") assert(["A","B"].includes(p.grade),id);
    else assert.equal(p.grade,"S",id);
  }
  const pair=[ASSETS.fighters.dat,ASSETS.fighters.ha];
  const fight=new Duel(pair,{training:true});
  const p=fight.practice;
  const run=ms=>{
    for(let i=0;i<ms;i+=10) fight.step(10,[blankPad(),fight.cpu(10)]);
  };
  assert(fight.fighters.every(f=>f.hp===1000 && f.maxHp===1000));
  const [f,t]=fight.fighters;
  assert.equal(f.rage,100);
  fight.start(f,"transform");
  run(1200);
  assert(f.enraged);
  for(let i=0;i<4;i++) {
    assert(fight.beginAttack(f,"blast",blankPad(),true));
    run(2900); // Allow the target to stand up.
    assert.equal(f.rage,100);
  }
  assert.equal(p.last,90);
  assert.equal(p.total,440);
  assert.equal(t.hp,560);
  assert(p.peak>=90);
  p.infinite=false;
  fight.spendRage(f,40);
  assert.equal(f.rage,60);
  p.autoHeal=true;
  assert.equal(fight.loseHp(t,7.01),8);
  run(1990);
  assert.equal(t.hp,552);
  run(20);
  assert.equal(t.hp,1000);
  p.gap=540;p.reverse=true;
  fight.resetPractice();
  assert.equal(fight.fighters[0].x-fight.fighters[1].x,540);
  assert.equal(fight.fighters[0].dir,-1);
  assert.equal(p.total,448);
  fight.clearPracticeStats();
  assert.equal(p.total+p.last+p.peak+p.best,0);
  fight.setPracticeMode("jump");
  run(200);
  assert(fight.fighters[1].y>0);
  fight.resetPractice();
  fight.setPracticeMode("low");
  run(100);
  assert(fight.fighters[1].block && fight.fighters[1].crouch);
  fight.setPracticeMode("jab");
  run(3800);
  assert(fight.fighters[0].hp<1000);
  fight.setPracticeMode("cpu");
  run(1000);
  assert.equal(fight.phase,"fight");
  const normal=new Duel(pair,{bars:3});
  assert.equal(normal.fighters[0].maxHp,300);
  assert.equal(normal.fighters[0].rage,0);
  assert.equal(normal.loseHp(normal.fighters[1],.1+.2+2.7),3);
  assert.equal(normal.loseHp(normal.fighters[1],14.000000000000002),14);
  assert.equal(normal.loseHp(normal.fighters[1],.05),1);
  assert.equal(normal.loseHp(normal.fighters[1],999,1),281);
  normal.heal(normal.fighters[1],5.1);
  assert.equal(normal.fighters[1].hp,7);
}
const src=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(src+"\n("+test+")(assert)",{assert});
console.log("Practice settings, combat rounding and roster grades pass.");
