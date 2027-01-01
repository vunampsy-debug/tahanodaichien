const netKeys=["left","right","high","crouch","jump","punch","kick","power","block","skill","blast","rage-skill","rage-blast","throw"];
function validControls(p){
  const keys=v=>Array.isArray(v)&&v.length<=netKeys.length&&v.every(k=>netKeys.includes(k));
  return Array.isArray(p)&&p.length===4&&keys(p[0])&&keys(p[1])&&[-1,0,1].includes(p[2])&&
    Array.isArray(p[3])&&p[3].length<=32&&p[3].every(v=>Array.isArray(v)&&netKeys.includes(v[0])&&keys(v[1]));
}
function packControls(input){
  return [[...input.held],[...input.tap],input.dash,input.chainInputs.slice(0,32).map(v=>[v.action,[...v.held??[]]])];
}
function unpackControls([held,tap,dash,chain]){
  return {held:new Set(held),tap:new Set(tap),dash,chainInputs:chain.map(([action,h])=>
    action==="punch"||action==="kick"?{action,held:new Set(h)}:{action})};
}
