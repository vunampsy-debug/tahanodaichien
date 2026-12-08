const TOWER_RULES = {seconds:90,bars:5,bestOf:1,endOnDraw:true,recovery:.25};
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
  {fighter:"go",stage:"stadium",difficulty:"nightmare",rage:50},
];
const TOWER_SAVE_KEY = "tahano.tower.v1";
const towerMaxHp = TOWER_RULES.bars*100;
const towerFloorLabel = floor => `Tầng ${floor+1}/${TOWER_FLOORS.length}`;

function towerOpening(fighter) {
  return {fighter,floor:0,hp:towerMaxHp,rage:0,enraged:false};
}

function towerOutcome(checkpoint, player, won) {
  const cleared=checkpoint.floor+Number(won);
  const complete=cleared===TOWER_FLOORS.length;
  if (!won || complete) return {won,cleared,complete,next:null};
  const hp=Math.min(player.maxHp,Math.max(0,player.hp)+TOWER_RULES.recovery*player.maxHp);
  const next={fighter:checkpoint.fighter,floor:cleared,hp,rage:player.rage,enraged:player.enraged};
  return {won,cleared,complete,next};
}

function readTowerProgress() {
  let saved;
  try { saved=JSON.parse(localStorage.getItem(TOWER_SAVE_KEY)); } catch {}
  const candidate=saved?.checkpoint;
  const usable=typeof candidate?.fighter==="string" && Object.hasOwn(ROSTER,candidate.fighter) &&
    Number.isInteger(candidate.floor) && candidate.floor>=0 && candidate.floor<TOWER_FLOORS.length &&
    Number.isFinite(candidate.hp) && candidate.hp>0 && candidate.hp<=towerMaxHp &&
    Number.isFinite(candidate.rage) && candidate.rage>=0 && candidate.rage<=RULES.rageMax;
  const checkpoint=usable ? {
    fighter:candidate.fighter,floor:candidate.floor,hp:candidate.hp,rage:candidate.rage,
    enraged:candidate.enraged===true && candidate.rage>0,
  } : null;
  const best=Number.isInteger(saved?.best) ? clamp(saved.best,0,TOWER_FLOORS.length) : 0;
  return {best:Math.max(best,checkpoint?.floor ?? 0),checkpoint};
}

function saveTowerProgress(progress) {
  try { localStorage.setItem(TOWER_SAVE_KEY,JSON.stringify(progress)); } catch {}
}
