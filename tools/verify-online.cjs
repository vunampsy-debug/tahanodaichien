const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const assert=require("node:assert/strict");

function verify(){
  const ids=Object.keys(ASSETS.fighters);

  const inputs=(i,side)=>{
    const p=blankPad();
    if(i>=240)return p;
    if((i+side)%40<25)p.held.add(side?"left":"right");
    if(i===6+side*10)p.tap.add("blast");
    if(i%38===side*6){
      const action=i%76?"kick":"punch";
      p.tap.add(action);
      p.chainInputs.push({action,held:new Set(p.held)});
    }
    if(i%53===7)p.dash=side?-1:1;
    return p;
  };
  for(const [index,id] of ids.entries()){
    const cast=[ASSETS.fighters[id],ASSETS.fighters[ids[(index+1)%ids.length]]];
    function run(side,delay){
      const s={side,tick:0,confirmed:0,received:0,held:[],remote:new Map(),history:new Map(),seed:12,
        channel:{open:true,send(msg){assert(validControls(msg.p));}}};
      game=new Duel(cast,{bars:10},()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296));
      game.phase="fight";
      game.fighters.forEach((f,i)=>Object.assign(f,{enraged:true,rage:100,x:430+100*i}));
      for(let t=0;t<260;t++){
        const due=t>=250?t:t-delay;
        while(s.received<=due)s.remote.set(s.received,packControls(inputs(s.received++,1-side)));
        pad=inputs(t,side);
        assert(onlineStep(s));
        game.soundEvents.length=0;
      }
      return JSON.stringify([s.seed,game.scores,game.fighters,game.projectiles],(k,v)=>{
        if(netArt.has(v))return v.id;
        if(v instanceof Set)return [...v];
        if(k==="owner"||k==="target"||k==="attacker")return v?.i;
        return v;
      });
    }
    const baseline=run(0,0);
    for(const side of [0,1])for(const delay of [8,15])assert.equal(run(side,delay),baseline,id+" rollback P"+(side+1));
  }
  const sent=[];
  const s={side:0,tick:0,received:0,confirmed:0,remote:new Map(),history:new Map(),queue:[],held:[],
    channel:{open:true,send:msg=>sent.push(msg.p)}};
  game=new Duel([ASSETS.fighters.nam,ASSETS.fighters.kim]);
  game.phase="fight";
  pad=blankPad();
  for(let i=0;i<netLimit;i++)assert(onlineStep(s));
  for(const action of ["punch","punch","kick","block"]){
    pad.tap.add(action);
    assert(!onlineStep(s));
    bufferOnline(s);
  }
  for(let i=0;i<4;i++){
    s.remote.set(s.received++,packControls(blankPad()));
    assert(onlineStep(s));
  }
  assert.equal(sent.slice(-4).map(p=>p[1].join()).join(),"punch,punch,kick,block");
  assert(sent.at(-1)[0].includes("block"));
  console.log(ids.length+" fighters: both sides match at 8 and 15 frames; stalled taps preserved");
}
const src=["assets","engine","controls","online"].map(name=>fs.readFileSync(path.join(__dirname,"../src/"+name+".js"),"utf8")).join("\n");
vm.runInNewContext(src+"\nlet game,pad; function clearInputEdges(p){p.tap.clear();p.dash=0;p.chainInputs.length=0}\n("+verify+")()",{assert,console,document:{getElementById:()=>({}),querySelector:()=>({})}});
