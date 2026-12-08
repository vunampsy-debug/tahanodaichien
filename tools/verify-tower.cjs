const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function verify(assert) {
  assert.equal(TOWER_FLOORS.length,10);
  assert.equal(new Set(TOWER_FLOORS.map(floor=>floor.fighter)).size,10);
  const ranks=["easy","normal","hard","nightmare"];
  for (const [i,floor] of TOWER_FLOORS.entries()) {
    assert(ASSETS.fighters[floor.fighter]);
    assert(ASSETS.stages.some(stage=>stage.id===floor.stage));
    assert(ranks.includes(floor.difficulty));
    if (i) assert(ranks.indexOf(floor.difficulty)>=ranks.indexOf(TOWER_FLOORS[i-1].difficulty));
  }

  const first=towerOpening("an");
  const player={hp:200,maxHp:500,rage:37,enraged:true};
  const won=towerOutcome(first,player,true);
  assert.deepEqual(won,{won:true,cleared:1,complete:false,
    next:{fighter:"an",floor:1,hp:325,rage:37,enraged:true}});
  assert.equal(towerOutcome(first,{...player,hp:490},true).next.hp,500);
  assert.deepEqual(towerOutcome(won.next,player,false),{won:false,cleared:1,complete:false,next:null});
  assert.deepEqual(towerOutcome({...first,floor:9},player,true),{won:true,cleared:10,complete:true,next:null});

  saveTowerProgress({best:3,checkpoint:won.next});
  assert.deepEqual(readTowerProgress(),{best:3,checkpoint:won.next});
  localStorage.setItem(TOWER_SAVE_KEY,'{"best":7,"checkpoint":{"fighter":"toString","floor":99}}');
  assert.deepEqual(readTowerProgress(),{best:7,checkpoint:null});
  localStorage.setItem(TOWER_SAVE_KEY,'{"checkpoint":{"fighter":{"toString":0},"floor":1}}');
  assert.deepEqual(readTowerProgress(),{best:0,checkpoint:null});
  localStorage.setItem(TOWER_SAVE_KEY,"{invalid");
  assert.deepEqual(readTowerProgress(),{best:0,checkpoint:null});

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
  assert.equal(timeout(TOWER_RULES,500).phase,"matchEnd","a draw closes a tower run");
  assert.equal(timeout({bestOf:1},500).phase,"ready","an ordinary draw starts another round");
  assert.equal(timeout(TOWER_RULES,100).roundWinner,1);
}

const source = ["assets.js","engine.js","tower.js"]
  .map(name=>fs.readFileSync(path.join(__dirname,"../src",name),"utf8")).join("\n");
const storage=new Map();
const localStorage={getItem:key=>storage.get(key) ?? null,setItem:(key,value)=>storage.set(key,value)};
vm.runInNewContext(`${source}\n(${verify})(assert);`,{assert,localStorage});
console.log("Tower route, HP and Rage carryover, checkpoint validation and draw rules pass.");
