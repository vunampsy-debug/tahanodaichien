const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function verify(assert) {
  const {tower,frenzy}=TOWER_CAMPAIGNS;
  assert.equal(tower.floors.length,10);
  assert.equal(frenzy.floors.length,Object.keys(ROSTER).length);
  assert.equal(frenzy.floors.length,27);
  const bosses=["sylvia","titan","zephyr","raika","lumen","noctis","hoavien","aquamarine","go","boreas","vesper","aria","manhhung","huongly","thuhien"];
  assert.deepEqual(frenzy.floors.slice(-bosses.length).map(floor=>floor.fighter),bosses);
  assert.deepEqual(frenzy.floors.filter(floor=>floor.boss).map(floor=>floor.fighter),bosses);
  const ranks=["easy","normal","hard","nightmare"];
  for (const campaign of [tower,frenzy]) {
    const {floors}=campaign;
    assert.equal(new Set(floors.map(floor=>floor.fighter)).size,floors.length);
    for (const [i,floor] of floors.entries()) {
      assert(ASSETS.fighters[floor.fighter]);
      assert(ASSETS.stages.some(stage=>stage.id===floor.stage));
      assert(ranks.includes(floor.difficulty));
      if (i) assert(ranks.indexOf(floor.difficulty)>=ranks.indexOf(floors[i-1].difficulty));
    }
  }

  const noDrop=()=>.30, drop=()=>.299;
  assert.equal(towerPickupX(tower,noDrop),null);
  assert.equal(towerPickupX(frenzy,drop),448);
  const first=towerOpening(tower,"an",noDrop);
  const player={hp:200,maxHp:500,rage:37,enraged:true};
  const won=towerOutcome(tower,first,player,true,noDrop);
  assert.deepEqual(won,{won:true,cleared:1,complete:false,
    next:{fighter:"an",floor:1,hp:375,rage:0,enraged:false,pickupX:null}});
  assert.equal(towerOutcome(tower,first,{...player,hp:490},true).next.hp,500);
  assert.deepEqual(towerOutcome(tower,won.next,player,false),{won:false,cleared:1,complete:false,next:null});
  assert.deepEqual(towerOutcome(tower,{...first,floor:9},player,true),{won:true,cleared:10,complete:true,next:null});
  const frenzyFirst=towerOpening(frenzy,"an",drop);
  assert.equal(frenzyFirst.hp,1000);
  const frenzyNext=towerOutcome(frenzy,frenzyFirst,{hp:200,maxHp:1000,rage:100,enraged:true},true,drop).next;
  assert.deepEqual(frenzyNext,{fighter:"an",floor:1,hp:550,rage:0,enraged:false,pickupX:448});

  saveTowerProgress(tower,{best:3,checkpoint:won.next});
  saveTowerProgress(frenzy,{best:1,checkpoint:frenzyNext});
  assert.deepEqual(readTowerProgress(tower,drop),{best:3,checkpoint:won.next});
  assert.deepEqual(readTowerProgress(frenzy,noDrop),{best:1,checkpoint:frenzyNext});
  for(const campaign of [tower,frenzy]){
    for(const rage of [0,42,100]){
      const state={...towerOpening(campaign,"an",drop),rage,enraged:rage===100};
      saveTowerProgress(campaign,{best:1,checkpoint:state});
      const resumed=readTowerProgress(campaign,noDrop).checkpoint;
      assert.deepEqual(resumed,{...state,rage:0,enraged:false});
      const next=towerOutcome(campaign,state,{...state,maxHp:state.hp},true,noDrop).next;
      assert.equal(next.rage,0);
      assert.equal(next.enraged,false);
    }
  }
  const legacy={best:15,checkpoint:{...frenzyNext,floor:14}};
  localStorage.setItem("tahano.frenzy.v1",JSON.stringify(legacy));
  const resumed=readTowerProgress(frenzy,noDrop);
  assert.deepEqual(resumed,legacy);
  assert.equal(frenzy.floors[resumed.checkpoint.floor].fighter,"zephyr");
  assert.equal(towerOutcome(frenzy,resumed.checkpoint,player,true,noDrop).next.floor,15);
  assert.deepEqual(towerOutcome(frenzy,{...frenzyNext,floor:26},player,true),{won:true,cleared:27,complete:true,next:null});
  localStorage.setItem(tower.saveKey,'{"best":7,"checkpoint":{"fighter":"an","floor":3,"hp":212,"rage":44,"enraged":true}}');
  assert.deepEqual(readTowerProgress(tower,drop),{best:7,checkpoint:{fighter:"an",floor:3,hp:212,rage:0,enraged:false,pickupX:448}});
  localStorage.setItem(tower.saveKey,'{"best":7,"checkpoint":{"fighter":"toString","floor":99}}');
  assert.deepEqual(readTowerProgress(tower),{best:7,checkpoint:null});
  localStorage.setItem(tower.saveKey,'{"checkpoint":{"fighter":{"toString":0},"floor":1}}');
  assert.deepEqual(readTowerProgress(tower),{best:0,checkpoint:null});
  localStorage.setItem(tower.saveKey,"{invalid");
  assert.deepEqual(readTowerProgress(tower),{best:0,checkpoint:null});

  const cast=[ASSETS.fighters.an,ASSETS.fighters.duong];
  const idle=[blankPad(),blankPad()];
  function timeout(settings,hp) {
    const duel=new Duel(cast,settings);
    duel.phase="fight";
    duel.timer=1;
    duel.fighters[0].hp=hp;
    duel.step(1000/60,idle);
    assert.equal(duel.phase,"roundEnd");
    duel.wait=1;
    duel.step(1000/60,idle);
    return duel;
  }
  assert.equal(timeout(tower.rules,500).phase,"matchEnd","a draw closes a tower run");
  assert.equal(timeout(frenzy.rules,1000).phase,"matchEnd","a draw closes a frenzy run");
  assert.equal(timeout({bestOf:1},500).phase,"ready","an ordinary draw starts another round");
  assert.equal(timeout(tower.rules,100).roundWinner,1);

  for (const campaign of [tower,frenzy]) {
    const duel=new Duel(cast,{...campaign.rules,pickup:{x:480,fraction:campaign.rules.pickupHeal}});
    const [p,cpu]=duel.fighters;
    duel.phase="fight";
    cpu.x=480;
    p.hp=100;
    duel.step(16,idle);
    assert(duel.healthPickup,"a CPU crossing must leave the pickup");
    assert.equal(cpu.hp,cpu.maxHp);
    cpu.x=670;
    p.x=480;
    p.hp=p.maxHp;
    duel.step(16,idle);
    assert(duel.healthPickup,"a player at full HP must leave the pickup");
    p.hp=100;
    p.y=100;
    duel.step(16,idle);
    assert(duel.healthPickup,"a player above the item cannot collect it");
    p.y=0;
    duel.step(16,idle);
    assert.equal(p.hp,100+campaign.rules.pickupHeal*p.maxHp);
    assert.equal(duel.healthPickup,null);
    assert.equal(duel.healthAbsorption.x,480);
    duel.step(HEALTH_ABSORPTION_MS,idle);
    assert.equal(duel.healthAbsorption,null);
    assert.equal(p.hp,100+campaign.rules.pickupHeal*p.maxHp);
    duel.healthPickup={x:p.x,fraction:.35};
    p.hp=p.maxHp-3;
    duel.step(16,idle);
    assert.equal(p.hp,p.maxHp);
    duel.healthPickup={x:p.x,fraction:.35};
    p.hp=0;
    duel.step(16,idle);
    assert.equal(p.hp,0,"a pickup cannot revive a defeated fighter");
  }

  const frenzyFight=new Duel([ASSETS.fighters.aquamarine,ASSETS.fighters.nam],frenzy.rules);
  const [aqua,nam]=frenzyFight.fighters;
  aqua.rage=75;
  frenzyFight.updateRage(aqua,1000);
  assert.equal(aqua.rage,77,"rage still builds in the normal form");
  for (const f of [aqua,nam]) Object.assign(f,{enraged:true,rage:RULES.rageMax});
  frenzyFight.updateRage(aqua,18000);
  frenzyFight.updateRage(nam,18000);
  for (let n=0;n<4;n++) {
    assert(frenzyFight.beginAttack(aqua,"punch",blankPad(),true));
    assert(frenzyFight.beginAttack(nam,"blast",blankPad(),true));
    aqua.action=nam.action=null;
  }
  assert.equal(aqua.rage,100,"Aquamarine water attacks are free in frenzy");
  assert.equal(nam.rage,100,"CPU skills are free in frenzy");
  for (const direction of [-1,1]) {
    const waterFight=new Duel([ASSETS.fighters.aquamarine,ASSETS.fighters.an],tower.rules);
    const [attacker,target]=waterFight.fighters;
    const hit={shot:{damage:20,damageOnly:true}};
    const targetX=target.x;
    Object.assign(target,{hp:21,vx:-36});
    assert(waterFight.strike(attacker,target,"punch",direction,"body",true,hit));
    assert.equal(target.hp,1);
    assert.equal(target.reaction,null);
    assert.equal(target.vx,-36);
    assert(waterFight.strike(attacker,target,"punch",direction,"body",true,hit));
    assert.equal(target.hp,0);
    assert.equal(target.reaction.type,"knockdown");
    assert.equal(target.anim,waterFight.formPose(target,"knockdown"));
    assert.equal(target.x,targetX);
    assert.equal(Math.abs(target.vx),0);
    waterFight.endRound();
    assert.equal(waterFight.decidedBy,"K.O.");
    assert.equal(waterFight.roundWinner,0);
    assert.equal(target.reaction.type,"knockdown");
  }
  const airFight=new Duel([ASSETS.fighters.aquamarine,ASSETS.fighters.an],tower.rules);
  const [water,airborne]=airFight.fighters;
  Object.assign(airborne,{hp:20,y:64,vy:-200});
  assert(airFight.strike(water,airborne,"punch",1,"body",true,{shot:{damage:20,damageOnly:true}}));
  assert.equal(airborne.reaction.type,"air-fall");
  assert.equal(airborne.vy,-200);
  for (let frame=0;frame<30;frame++) airFight.move(airborne,1000/60);
  assert.equal(airborne.y,0);
  assert.equal(airborne.reaction.type,"knockdown");
  const towerFight=new Duel([ASSETS.fighters.nam,ASSETS.fighters.aquamarine],tower.rules);
  const normal=towerFight.fighters[0];
  Object.assign(normal,{enraged:true,rage:100});
  assert(towerFight.beginAttack(normal,"blast",blankPad(),true));
  assert.equal(normal.rage,60);
  towerFight.updateRage(normal,12000);
  assert(!normal.enraged);
}

const source = ["assets.js","engine.js","tower.js"]
  .map(name=>fs.readFileSync(path.join(__dirname,"../src",name),"utf8")).join("\n");
const storage=new Map();
const localStorage={getItem:key=>storage.get(key) ?? null,setItem:(key,value)=>storage.set(key,value)};
vm.runInNewContext(`${source}\n(${verify})(assert);`,{assert,localStorage});
console.log("Tower and Frenzy routes, saves, Rage, health pickups and Aquamarine K.O. reactions pass.");
