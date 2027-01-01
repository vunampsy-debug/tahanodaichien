// Run each matchup with the same seed from both sides. Only the AI's view is reversed.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = ["assets.js","engine.js"].map(name=>fs.readFileSync(path.join(__dirname,"../src",name),"utf8")).join("\n");
const {ROSTER,Duel,ASSETS} = vm.runInNewContext(src+"\n;({ROSTER,Duel,ASSETS})");

function simulate(pair, mode, seed) {
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rules={seconds:60,bars:mode%2 ? 5 : 3,bestOf:1,difficulty:mode<2 ? "hard" : "nightmare"};
  const duel=new Duel(pair.map(id=>ASSETS.fighters[id]),rules,random);
  duel.phase="fight";
  if (mode>=2) for (const f of duel.fighters) f.rage=100;
  // CPU controls P2. Keep independent guard and decision timers for the P1 controller.
  const p1=Object.create(duel);
  p1.fighters=[...duel.fighters].reverse();
  const dt=1000/60;
  for (let tick=0;tick<4000 && duel.phase==="fight";tick++) {
    duel.step(dt,[p1.cpu(dt),duel.cpu(dt)]);
  }
  const [a,b]=duel.fighters.map(f=>f.hp);
  if (!Number.isFinite(a+b)) throw Error(pair);
  return a>b ? 1 : a===b ? .5 : 0;
}

const ids=Object.keys(ROSTER);
const scores=Object.fromEntries(ids.map(id=>[id,[0,0,0,0]]));
for (const [i,a] of ids.entries()) {
  for (let j=i+1;j<ids.length;j++) {
    const b=ids[j];
    for (let mode=0;mode<4;mode++) {
      const seed=i*35713+j*391+mode*1913;
      const points=simulate([a,b],mode,seed)+1-simulate([b,a],mode,seed);
      scores[a][mode]+=points;
      scores[b][mode]+=2-points;
    }
  }
}
const rows=ids.map(id=>{
  const win=Math.round(scores[id].reduce((a,b)=>a+b)*100/(8*(ids.length-1)));
  const grade=win>=75?"SSS":win>=55?"SS":win>=45?"S":win>=35?"A":"B";
  return [id,win,grade,...scores[id]];
});
console.log("id,win_pct,grade,hard300,hard500,nightmare300full,nightmare500full");
for (const row of rows.sort((a,b)=>b[1]-a[1])) console.log(row.join(","));
