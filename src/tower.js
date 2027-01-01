const TOWER_RULES = {seconds:90,bars:5,bestOf:1,endOnDraw:true,recovery:.35,pickupChance:.30,pickupHeal:.35};
const TOWER_FLOORS = [
  {fighter:"duong",stage:"campus",difficulty:"easy"},
  {fighter:"kim",stage:"park",difficulty:"easy"},
  {fighter:"ha",stage:"coast",difficulty:"normal"},
  {fighter:"minh",stage:"airport",difficulty:"normal"},
  {fighter:"huong",stage:"hospital",difficulty:"normal"},
  {fighter:"quang",stage:"stadium",difficulty:"hard"},
  {fighter:"vananh",stage:"park",difficulty:"hard"},
  {fighter:"hoavien",stage:"stadium",difficulty:"hard"},
  {fighter:"aquamarine",stage:"coast",difficulty:"nightmare"},
  {fighter:"go",stage:"stadium",difficulty:"nightmare",rage:50,boss:true},
];
const FRENZY_FLOORS = [
  TOWER_FLOORS[0],
  TOWER_FLOORS[1],
  TOWER_FLOORS[2],
  {fighter:"huyentrang",stage:"hospital",difficulty:"normal"},
  TOWER_FLOORS[3],
  TOWER_FLOORS[4],
  {fighter:"dat",stage:"campus",difficulty:"hard"},
  TOWER_FLOORS[5],
  TOWER_FLOORS[6],
  {fighter:"khiem",stage:"park",difficulty:"hard"},
  {fighter:"an",stage:"campus",difficulty:"nightmare"},
  {fighter:"nam",stage:"stadium",difficulty:"nightmare"},
  // Keep v1 checkpoints by floor number so existing runs still face the new bosses.
  {fighter:"sylvia",stage:"park",difficulty:"nightmare",rage:20,boss:true},
  {fighter:"titan",stage:"stadium",difficulty:"nightmare",rage:30,boss:true},
  {fighter:"zephyr",stage:"airport",difficulty:"nightmare",rage:40,boss:true},
  {fighter:"raika",stage:"airport",difficulty:"nightmare",rage:45,boss:true},
  {fighter:"lumen",stage:"campus",difficulty:"nightmare",rage:50,boss:true},
  {fighter:"noctis",stage:"park",difficulty:"nightmare",rage:55,boss:true},
  {...TOWER_FLOORS[7],difficulty:"nightmare",rage:60,boss:true},
  {...TOWER_FLOORS[8],rage:75,boss:true},
  {...TOWER_FLOORS[9],rage:RULES.rageMax},
  {fighter:"boreas",stage:"coast",difficulty:"nightmare",rage:100,boss:true},
  {fighter:"vesper",stage:"hospital",difficulty:"nightmare",rage:100,boss:true},
  {fighter:"aria",stage:"park",difficulty:"nightmare",rage:100,boss:true},
  {fighter:"manhhung",stage:"stadium",difficulty:"nightmare",rage:100,boss:true},
  {fighter:"huongly",stage:"park",difficulty:"nightmare",rage:100,boss:true},
  {fighter:"thuhien",stage:"campus",difficulty:"nightmare",rage:100,boss:true},
];
const TOWER_CAMPAIGNS = {
  tower:{name:"Leo Tháp",saveKey:"tahano.tower.v1",rules:TOWER_RULES,floors:TOWER_FLOORS},
  frenzy:{name:"Cuồng Nộ",saveKey:"tahano.frenzy.v1",rules:{...TOWER_RULES,bars:10,permanentRage:true},floors:FRENZY_FLOORS},
};
const PICKUP_LEFT = 400;
const PICKUP_RIGHT = 560;
const towerFloorLabel = (campaign,floor) => `Tầng ${floor+1}/${campaign.floors.length}`;

function towerPickupX(campaign,random) {
  if (random()>=campaign.rules.pickupChance) return null;
  return Math.round(PICKUP_LEFT+random()*(PICKUP_RIGHT-PICKUP_LEFT));
}

function towerOpening(campaign,fighter,random=Math.random) {
  return {fighter,floor:0,hp:campaign.rules.bars*100,...towerStartingRage(),pickupX:towerPickupX(campaign,random)};
}

function towerStartingRage() {
  return {rage:0,enraged:false};
}

function towerOutcome(campaign,checkpoint,player,won,random=Math.random) {
  const cleared=checkpoint.floor+Number(won);
  const complete=cleared===campaign.floors.length;
  if (!won || complete) return {won,cleared,complete,next:null};
  const hp=Math.min(player.maxHp,Math.max(0,player.hp)+campaign.rules.recovery*player.maxHp);
  const next={fighter:checkpoint.fighter,floor:cleared,hp,...towerStartingRage(),pickupX:towerPickupX(campaign,random)};
  return {won,cleared,complete,next};
}

function readTowerProgress(campaign,random=Math.random) {
  let saved;
  try { saved=JSON.parse(localStorage.getItem(campaign.saveKey)); } catch {}
  const candidate=saved?.checkpoint;
  const count=campaign.floors.length;
  const usable=typeof candidate?.fighter==="string" && Object.hasOwn(ROSTER,candidate.fighter) &&
    Number.isInteger(candidate.floor) && candidate.floor>=0 && candidate.floor<count &&
    Number.isFinite(candidate.hp) && candidate.hp>0 && candidate.hp<=campaign.rules.bars*100 &&
    Number.isFinite(candidate.rage) && candidate.rage>=0 && candidate.rage<=RULES.rageMax;
  let checkpoint=null;
  if (usable) {
    const {fighter,floor,hp,pickupX}=candidate;
    const pickupSaved=pickupX===null || Number.isInteger(pickupX) && pickupX>=PICKUP_LEFT && pickupX<=PICKUP_RIGHT;
    checkpoint={fighter,floor,hp,...towerStartingRage(),
      pickupX:pickupSaved ? pickupX : towerPickupX(campaign,random)};
  }
  const best=Number.isInteger(saved?.best) ? clamp(saved.best,0,count) : 0;
  return {best:Math.max(best,checkpoint?.floor ?? 0),checkpoint};
}

function saveTowerProgress(campaign,progress) {
  try { localStorage.setItem(campaign.saveKey,JSON.stringify(progress)); } catch {}
}
