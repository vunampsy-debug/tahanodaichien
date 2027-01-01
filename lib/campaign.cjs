const fs=require("node:fs"),path=require("node:path");
// Load only trusted, bundled game code. No player data is evaluated as source.
const modules=["assets","engine","story-content","story","story-combat","controls","economy"];
const code=modules.map(name=>fs.readFileSync(path.join(process.cwd(),"src",name+".js"),"utf8")).join("\n");
const core=Function(code+"\nreturn {ROSTER,ASSETS,ROOTS,STARTERS,CRATES,PRICE,cratePool,campaignRandom,Duel,RootsBattle,ChronicleBattle,validControls,unpackControls,recordControls,blankPad,MAX_RECORD}")();
function replay(proof,seed) {
  const {index,hero,challenge,complete,frames,ticks}=proof;
  if (!Number.isInteger(index)||!core.ROOTS[index]||!Object.hasOwn(core.ROSTER,hero)||
      typeof hero!=="string"||!Array.isArray(frames)||frames.length>10000||
      !Number.isInteger(ticks)||ticks<1||ticks>core.MAX_RECORD||challenge && index%3!==1) return false;
  const m=core.ROOTS[index];
  const d=new core.Duel([hero,m.fighter].map(id=>core.ASSETS.fighters[id]),
    {bestOf:1,endOnDraw:true,seconds:0,bars:m.bars,difficulty:m.difficulty},core.campaignRandom(seed,index));
  d.story=index<3 ? new core.RootsBattle(index,!!challenge) : new core.ChronicleBattle(index,!!challenge,!!complete);
  if(challenge)d.fighters[1].rage=100;
  const step=1000/60;
  let tick=0;
  for(const frame of frames) {
    if(!Array.isArray(frame))return false;
    const [count,controls]=frame;
    if(!Number.isInteger(count)||count<1||tick+count>ticks||!core.validControls(controls))return false;
    const pad=core.unpackControls(controls);
    for(let i=0;i<count;i++) {
      d.step(step,[pad,d.cpu(step)]);
      d.soundEvents.length=0;
      tick++;
      if(d.phase==="roundEnd") return tick===ticks && d.roundWinner===0;
    }
  }
  return false;
}
module.exports={...core,replay};
