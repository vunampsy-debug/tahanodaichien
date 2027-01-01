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
    const {fight,f,target}=duel("noctis");
    f.ambushUntil=f.now+2000;
    fight.strike(f,target,"punch",1);
    const boosted=500-target.hp;
    const base=duel("noctis");
    base.fight.strike(base.f,base.target,"punch",1);
    assert.equal(boosted,Math.ceil((500-base.target.hp)*1.3));
  }
  for (const [id,damage] of [["raika",36],["lumen",35],["noctis",50]]) {
    for(const copy of [false,true]){
      const {f,target,cast,run}=duel(id,copy);
      cast();
      run(200);
      assert.equal(vanished(f),id==="noctis");
      run(1000);
      assert.equal(target.hp,500-(copy ? id==="noctis" ? 2*Math.ceil(25/2) : Math.ceil(damage/2) : damage),id);
      if(id==="noctis") assert(f.x>target.x);
    }
  }
  {
    const {fight,f,target,cast,run}=duel("raika");
    for(let i=0;i<5;i++) {target.reaction=null;fight.strike(f,target,"punch",1);}
    target.reaction=null;
    target.vx=0;
    assert.equal(f.volts,4);
    const hp=target.hp;
    cast();
    assert.equal(f.volts,0);
    run(900);
    assert.equal(target.hp,hp-76);
  }
  {
    const {fight,f,target,cast,run}=duel("lumen");
    Object.assign(f,{block:true,guardAt:-90,hp:400});
    for(let i=0;i<4;i++) fight.strike(target,f,"punch",-1);
    assert.equal(f.prisms,3);
    assert.equal(target.hp,476);
    f.block=false;
    cast();
    run(900);
    assert.equal(f.hp,424);
    assert.equal(target.hp,411);
  }
  {
    const {f,target,cast,run}=duel("raika");
    cast();
    target.x=455;
    run(900);
    assert.equal(target.hp,500);
  }
}
const source=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+test+")(assert)",{assert});
console.log("Raika, Lumen, Noctis and copied attacks pass.");
