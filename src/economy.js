// Rules shared by the menu and the server. Only the server awards FP and rolls.
const STARTERS=["nam","ha","raika","titan","zephyr"];
const PRICE={B:150,A:300,S:600,SS:1500,SSS:3000};
const CRATES={
  standard:{name:"Hộp thường",cost:100,weights:{B:30,A:40,S:23,SS:6,SSS:1}},
  special:{name:"Hộp đặc biệt",cost:1000,weights:{S:55,SS:35,SSS:10}}
};
function cratePool(kind,owned) {
  return Object.entries(CRATES[kind].weights).map(([grade,weight])=>{
    const ids=Object.keys(ROSTER).filter(id=>ROSTER[id].grade===grade && !owned.includes(id));
    return {grade,weight,ids};
  }).filter(g=>g.ids.length);
}
function campaignRandom(seed,index) {
  let x=(seed ^ Math.imul(index+1,0x9e3779b9))>>>0;
  return ()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    return x/4294967296;
  };
}
const MAX_RECORD=60*60*10;
function recordControls(proof,input) {
  if(proof.ticks++>=MAX_RECORD)return;
  const prev=proof.frames.at(-1);
  if(prev && !input.tap.size && !input.dash && !input.chainInputs.length &&
    !prev[1][1].length && !prev[1][2] && !prev[1][3].length &&
    prev[1][0].length===input.held.size && prev[1][0].every(k=>input.held.has(k))) {
    prev[0]++;
  } else proof.frames.push([1,packControls(input)]);
}
