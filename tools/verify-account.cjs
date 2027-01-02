const assert=require("node:assert/strict");
const {account}=require("../lib/player.cjs");
const core=require("../lib/campaign.cjs");
const {ROSTER,recordControls,blankPad,QUESTS}=core;
function memoryStore() {
  const rows=new Map();
  return {
    async members(){return [...rows.entries()].filter(([k])=>k.startsWith("members/")).map(([,v])=>v.data)},
    async read(path){return structuredClone(rows.get(path))},
    async write(path,data,etag){
      if(rows.get(path)?.etag!==etag)throw Object.assign(Error("Conflict"),{publicStatus:409});
      rows.set(path,{data:structuredClone(data),etag:String(Number(etag||0)+1)});
    }
  };
}
async function test(){
  // Exercise Vercel's CommonJS loader even on Node versions that enable require(ESM).
  if(process.allowedNodeEnvironmentFlags.has("--no-experimental-require-module")){
    require("node:child_process").execFileSync(process.execPath,
      ["--no-experimental-require-module","-e","require('./api/account.js')"],{cwd:require("node:path").join(__dirname,"..")});
  }
  const {identify}=require("../lib/identity.cjs");
  await assert.rejects(identify(),{publicStatus:401});
  await assert.rejects(identify("Bearer "+"x".repeat(80)),{publicStatus:401});
  const simultaneous=memoryStore(),person={uid:"shared",name:"Test"};
  const sessions=await Promise.all([1,2,3].map(()=>account(simultaneous,{op:"me"},person)));
  assert.equal(sessions.filter(r=>r.player.welcome).length,1);
  for(const {player} of sessions){
    assert.equal(player.fp,300);
    assert.equal(player.boxes.standard,2);
    assert.deepEqual(player.tasks,sessions[0].player.tasks);
  }
  const wallet="players/"+sessions[0].player.id+".json";
  const prior=await simultaneous.read(wallet);
  prior.data.tasks.day="2000-01-01";
  prior.data.fp=765;
  await simultaneous.write(wallet,prior.data,prior.etag);
  const refreshed=await Promise.all([1,2].map(()=>account(simultaneous,{op:"me"},person)));
  assert.deepEqual(refreshed[0],refreshed[1]);
  assert.equal(refreshed[0].player.fp,765);
  assert.notEqual(refreshed[0].player.tasks.day,prior.data.tasks.day);
  const store=memoryStore();
  async function login(uid,admin=false){
    const user={uid,admin,name:uid};
    let p;
    async function call(op,body={}){
      const reply=await account(store,{user:p?.id,version:p?.version,...body,op},user,"test");
      if(reply.player)p=reply.player;
      return reply;
    }
    await call("me");
    return {call,get p(){return p},room:(action,params)=>call("room",{action,...params})};
  }
  await assert.rejects(account(store,{op:"me"},null));
  const a=await login("first"),b=await login("second"),admin=await login("admin",true);
  const {call}=a;
  assert.equal(a.p.fp,300);
  assert.deepEqual(a.p.owned,core.STARTERS);
  assert.equal(a.p.boxes.standard,2);
  assert.equal(core.CRATES.standard.cost,500);assert.equal(core.CRATES.special.cost,5000);
  assert.equal(core.PRICE.SSS,30000);
  assert.equal(QUESTS.length,30);
  assert.equal(new Set(a.p.tasks.items.map(x=>x.id)).size,5);
  const day=a.p.day,id=a.p.tasks.items[0].id;
  await call("swap",{day,id});
  assert.notEqual(a.p.tasks.items[0].id,id);
  await assert.rejects(call("swap",{day,id:a.p.tasks.items[0].id}));
  await assert.rejects(call("claim",{day,id:"all"}));
  await assert.rejects(call("buy",{id:"go",fp:9999999}));
  await assert.rejects(call("admin",{action:"list"}),{publicStatus:403});
  const both=await Promise.allSettled([call("daily"),call("daily")]);
  assert.equal(both.filter(v=>v.status==="fulfilled").length,1);
  await call("me");assert.equal(a.p.fp,400);assert(!a.p.welcome);
  const locked=Object.keys(ROSTER).find(id=>!a.p.owned.includes(id));
  await assert.rejects(call("begin",{mode:"story",index:0,hero:locked}));
  await assert.rejects(call("begin",{mode:"story",index:1,hero:"nam"}));
  const path="players/"+a.p.id+".json";
  const row=await store.read(path);
  row.data.tasks.items[0]={id:0,value:0,claimed:false};
  await store.write(path,row.data,row.etag);
  await call("begin",{mode:"story",index:0,hero:"nam"});
  const r=a.p.run,proof={frames:[],ticks:0},d=core.makeDuel(r);
  for(let i=0;i<8000&&d.phase!=="roundEnd";i++){
    const pad=blankPad(),[p,q]=d.fighters;
    if(Math.abs(p.x-q.x)>86)pad.held.add(q.x>p.x?"right":"left");
    if(i%6===0)pad.tap.add("kick");
    recordControls(proof,pad);
    d.step(1000/60,[pad,d.cpu(1000/60)]);
  }
  assert.equal(d.roundWinner,0);
  const payload={run:r.id,proof};
  await assert.rejects(call("finish",payload));
  const row2=await store.read(path);
  row2.data.run.at-=200000;
  await store.write(path,row2.data,row2.etag);
  await call("finish",payload);
  assert.equal(a.p.roots.cleared,1);
  await assert.rejects(call("finish",payload));
  await call("claim",{day,id:0});assert.equal(a.p.fp,550);
  await assert.rejects(call("claim",{day,id:0}));
  await call("box",{kind:"standard"});
  assert.equal(a.p.fp,50);
  await admin.call("open",{kind:"standard"});
  const pull=admin.p.pulls[0];assert(pull.duplicate);
  assert.equal(admin.p.fp,300+core.REFUND[ROSTER[pull.id].grade]);
  const options={stage:"campus",bars:1,bestOf:1,seconds:60,fighter:"nam",password:"private"};
  const {room}=await a.room("create",options);
  const params={code:room.code,rev:room.rev};
  await assert.rejects(b.room("join",{...options,num:room.num,password:"wrong"}));
  await b.room("join",{...options,num:room.num});
  const trial=Object.keys(ROSTER).find(k=>!a.p.owned.includes(k));
  for(let i=0;i<3;i++){
    await a.room("ready",{...params,fighter:trial});
    await b.room("ready",{...params,fighter:"nam"});
    assert(!(await a.room("loaded",params)).room.game);
    const start=await b.room("loaded",params);
    const pulse=await a.room("pulse",params);
    assert.equal(pulse.trials[trial],i+1);
    assert.equal((await a.room("pulse",params)).trials,undefined);
    params.rev=(await a.room("back",{...params,game:start.room.game.id})).room.rev;
  }
  await assert.rejects(a.room("ready",{...params,fighter:trial}));
  await a.room("leave",params);
  assert.equal((await b.room("pulse",params)).room.side,0);
  for(let i=1;i<10;i++)await (await login("room"+i)).room("create",options);
  await assert.rejects(a.room("create",options));
  assert.equal((await a.room("list")).list.length,10);
  const manage=(action,args)=>admin.call("admin",{uid:"first",action,...args});
  const before=await manage("inspect");
  assert.equal(before.trials[trial],3);
  const grant={version:before.version,reason:"test"};
  await assert.rejects(manage("fp",{...grant,amount:-1}));
  const reset=await manage("trials",grant);
  assert.equal(reset.audit[0].before.trials[trial],3);
  assert.deepEqual(reset.trials,{});
  await assert.rejects(manage("fp",{...grant,amount:1}),{publicStatus:409});
  console.log("Rewards, duplicates, replay, daily quests, concurrency, admin and private rooms passed");
}
module.exports={memoryStore};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1});
