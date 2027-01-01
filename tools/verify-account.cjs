const assert=require("node:assert/strict");
const {account}=require("../lib/player.cjs");
const {ASSETS,ROOTS,Duel,RootsBattle,recordControls,blankPad,campaignRandom,cratePool,ROSTER}=require("../lib/campaign.cjs");
function memoryStore() {
  const rows=new Map();
  return {
    async read(path){return structuredClone(rows.get(path))},
    async write(path,data,etag){
      if(rows.get(path)?.etag!==etag)throw Object.assign(Error("Conflict"),{publicStatus:409});
      rows.set(path,{data:structuredClone(data),etag:String(Number(etag||0)+1)});
    }
  };
}
function victory(seed){
  const proof={index:0,hero:"nam",frames:[],ticks:0};
  const m=ROOTS[0],dt=1000/60;
  const d=new Duel([ASSETS.fighters.nam,ASSETS.fighters[m.fighter]],{bestOf:1,seconds:0,bars:m.bars,difficulty:m.difficulty},campaignRandom(seed,0));
  d.story=new RootsBattle(0);
  for(let i=0;i<8000 && d.phase!=="roundEnd";i++){
    const pad=blankPad(),[p,q]=d.fighters;
    if(Math.abs(p.x-q.x)>86)pad.held.add(q.x>p.x?"right":"left");
    if(i%6===0)pad.tap.add("kick");
    recordControls(proof,pad);
    d.step(dt,[pad,d.cpu(dt)]);
  }
  assert.equal(d.roundWinner,0);
  return proof;
}
async function test(){
  const {identify}=require("../lib/identity.cjs");
  const actions=[];
  const identity=await identify("Bearer "+"a".repeat(64),true,async(url,request)=>{
    const {action,data}=JSON.parse(request.body);
    assert.deepEqual(data,{});
    actions.push(action);
    return Response.json({data:{uid:"account-A",profile:{displayName:"Ví dụ"},wallet:{fp:99999}}});
  });
  assert.deepEqual(actions,["accountInit","accountRefresh"]);
  await assert.rejects(identify("Bearer "+"b".repeat(64),false,async()=>new Response(null,{status:401})));
  const store=memoryStore();
  const first=await account(store,{op:"me"},identity,"local");
  const send=(op,extra={},who=identity)=>account(store,{op,user:first.player.id,...extra},who,"local");
  assert.equal(first.player.owned.length,5);
  assert.equal(first.player.fp,300);
  assert(!("pass" in first.player||"sessions" in first.player));
  await assert.rejects(send("me",{},null));
  const other=await send("me",{},{...identity,uid:"account-B"});
  assert.notEqual(other.player.id,first.player.id);
  await assert.rejects(send("daily",{version:0},{...identity,uid:"account-B"}));
  await assert.rejects(send("buy",{id:"go",version:0,fp:10000}));
  await assert.rejects(send("open",{kind:"standard",version:0}));
  const race=await Promise.allSettled([send("daily",{version:0}),send("daily",{version:0})]);
  assert.equal(race.filter(x=>x.status==="fulfilled").length,1);
  await assert.rejects(send("daily",{version:1}));
  const box=await send("box",{version:1,kind:"standard"});
  assert.equal(box.player.fp,300);
  await assert.rejects(send("box",{version:1,kind:"standard"}));
  const open=await send("open",{version:2,kind:"standard"});
  assert.equal(new Set(open.player.owned).size,6);
  assert.equal(open.player.boxes.standard,0);
  assert(!cratePool("special",[]).some(g=>g.ids.some(id=>["A","B"].includes(ROSTER[id].grade))));
  const id=["sylvia","aria"].find(id=>!open.player.owned.includes(id));
  const buy=await send("buy",{version:3,id});
  assert.equal(buy.player.fp,0);
  const challenge="ab".repeat(16);
  const {ticket}=await send("pick",{id,challenge});
  assert((await send("verify",{ticket,id,challenge},"")).valid);
  await assert.rejects(send("verify",{ticket,id,challenge:"bc".repeat(16)},""));
  await assert.rejects(send("pick",{id:Object.keys(ROSTER).find(k=>!buy.player.owned.includes(k)),challenge}));
  const {day,seed}=buy.player;
  const proof=victory(seed);
  await assert.rejects(send("win",{day,proof:{...proof,frames:[]}}));
  const win=await send("win",{day,proof});
  assert.equal(win.player.fp,100);
  await assert.rejects(send("win",{day,proof}));
  const again=await send("me",{},{...identity,name:"Đổi tên"});
  assert.equal(again.player.name,"Đổi tên");
  assert.deepEqual(again.player.owned,win.player.owned);
  assert.equal(again.player.fp,100);
  const {directory}=require("../lib/identity.cjs");
  const mock=async(url,request)=>{
    const {action,data}=JSON.parse(request.body);
    if(action==="adminSearch"||action==="adminListUsers")return Response.json({data:{users:[{uid:identity.uid,displayName:"Ví dụ"}]}});
    assert.equal(action,"accountRefresh");
    return Response.json({data:{uid:data.targetUid||"captain",admin:!data.targetUid,profile:{displayName:"Ví dụ"}}});
  };
  const header="Bearer "+"c".repeat(60);
  const admin=await identify(header,false,mock,true);
  const dir=directory(header,mock);
  const owner=await send("me",{},admin);
  assert.equal(owner.player.admin,true);
  const manage=(action,extra={})=>account(store,{op:"admin",user:owner.player.id,uid:identity.uid,action,reason:"Thử nghiệm",...extra},admin,"test",dir);
  await assert.rejects(send("admin",{action:"list",admin:true}),{publicStatus:403});
  const revoked=await identify(header,false,async()=>Response.json({data:{uid:admin.uid,profile:{role:"admin"}}}),true);
  assert.equal(revoked.admin,false);
  await assert.rejects(account(store,{op:"admin",user:owner.player.id,action:"list"},revoked,"test",dir),{publicStatus:403});
  assert.equal((await manage("list")).users[0].uid,identity.uid);
  assert.equal((await manage("list",{query:"Ví"})).users.length,1);
  const {version}=await manage("inspect");
  await assert.rejects(manage("fp",{amount:1,version,reason:""}));
  await assert.rejects(manage("fp",{amount:-100,version}));
  const gift=await manage("fp",{amount:100,version});
  assert.equal(gift.fp,200);
  await assert.rejects(manage("fp",{amount:100,version}),{publicStatus:409});
  await assert.rejects(manage("standard",{amount:-1,version:gift.version}));
  const giftBox=await manage("special",{amount:3,version:gift.version});
  const take=await manage("special",{amount:-2,version:giftBox.version});
  assert.equal(take.boxes.special,1);
  const missing=Object.keys(ROSTER).filter(id=>!take.owned.includes(id));
  const one=await manage("unlock",{fighter:missing[0],version:take.version});
  const packs=await manage("create",{name:"Thử gói",ids:missing.slice(1,3)});
  const group=await manage("pack",{pack:packs.packs.length-1,version:one.version});
  assert.equal(group.owned.length,one.owned.length+2);
  const all=await manage("pack",{pack:0,version:group.version});
  assert.equal(all.owned.length,27);
  assert.equal(all.audit.length,6);
  assert.equal(all.audit.at(-1).actor,admin.uid);
  assert(!("audit" in (await send("me")).player));
  console.log("Verified admin directory, denial, revocation, grants, audit and duplicate prevention.");
  console.log("Job Fighters identity, wallet isolation, duplicate requests, FP, purchases, crates and replay rewards passed.");
}
module.exports={memoryStore};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1});
