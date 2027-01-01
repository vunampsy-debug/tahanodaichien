const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

function test(assert) {
  const roster=Object.keys(ROSTER);
  assert.deepEqual(roster.sort(),Object.keys(ASSETS.fighters).sort());
  const grades=roster.map(id=>ROSTER[id].grade);
  assert.deepEqual([...new Set(grades)].sort(),["A","B","S","SS","SSS"]);
  function create(id,copy=false) {
    const a=ASSETS.fighters;
    const game=new Duel(copy ? [a.khiem,a[id]] : [a[id],a.ha]);
    game.phase="fight";
    const [f,t]=game.fighters;
    Object.assign(f,{enraged:true,rage:100,x:200});
    t.x=480;
    const cast=()=>{
      assert(game.beginAttack(f,copy?"skill":"blast",blankPad(),true));
      for(let i=0;i<170;i++) game.step(10,[blankPad(),blankPad()]);
    };
    const hit=()=>game.strike(f,t,"punch",1);
    return {game,f,t,cast,hit};
  }
  for(const [id,damage] of [["boreas",67],["vesper",38],["aria",48]]) {
    for(const copy of [false,true]){
      const {t,cast}=create(id,copy);
      cast();
      assert.equal(500-t.hp,copy ? Math.ceil(damage/2) : damage,id);
    }
    const {t,cast}=create(id);
    t.x=896;
    cast();
    assert.equal(t.hp,500);
  }
  {
    const {game,f,t,hit,cast}=create("boreas");
    t.block=true;hit();assert.equal(weakening(t),null);
    t.block=false;hit();
    assert.equal(weakening(t).movement,.35);
    assert.equal(weakening(t).attack,.15);
    t.now+=2500;
    assert.equal(weakening(t),null);
    hit();
    t.reaction=null;t.vx=0;
    cast();
    assert.equal(t.reaction.type,"stun");
    assert.equal(t.reaction.duration,1250);
    assert.equal(weakening(t),null);
    game.spendRage(f,100);
    hit();
    assert.equal(weakening(t),null);
  }
  {
    const {game,f,t,hit,cast}=create("vesper");
    for(let i=0;i<4;i++)hit();
    assert.equal(game.venomCount(f),3);
    const hp=t.hp;
    t.now+=1000;game.updateDamageOverTime();
    assert.equal(hp-t.hp,3*Math.ceil(500*.005));
    t.reaction=null;t.vx=0;
    cast();
    assert.equal(game.venomCount(f),0);
    assert.equal(hp-t.hp,3*Math.ceil(500*.005)+38+48);
    hit();
    t.now+=5000;game.updateDamageOverTime();
    assert.equal(game.venomCount(f),0);
  }
  for(const calm of [false,true]) {
    const {f,t,cast}=create("aria");
    f.hp=calm?300:250;t.hp=400;
    if(calm)assert.equal(rageBoost(f).leech,.18);
    else assert.equal(rageBoost(f).attack,.30);
    cast();
    assert.equal(t.hp,calm ? 352 : 334);
    assert.equal(f.hp,calm ? 300+40+Math.ceil(48*.18) : 250);
  }
}
const source=["assets.js","engine.js"].map(file=>fs.readFileSync(path.join(__dirname,"../src",file),"utf8")).join("\n");
vm.runInNewContext(source+"\n("+test+")(assert)",{assert});
console.log("Grades, frost, venom, emotions, copies, range and expiration pass.");
