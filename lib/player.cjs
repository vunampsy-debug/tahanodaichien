const {randomBytes,randomInt,createHash}=require("node:crypto");
const core=require("./campaign.cjs");
const {ROSTER,STARTERS,CRATES,PRICE,REFUND,ROOTS,cratePool,replay}=core;
const {daily,advance,collect}=require("./quests.cjs");
const {rooms,allowed}=require("./rooms.cjs");
const secret=()=>randomBytes(16).toString("hex");
const hash=s=>createHash("sha256").update(s).digest("hex");
const date=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
function check(ok,message,status=400) {
  if(!ok)throw Object.assign(Error(message),{publicStatus:status});
}
function log(p,label,delta=0) {
  p.fp+=delta;
  p.history.unshift({label,delta,at:Date.now(),balance:p.fp});
  p.history.length=Math.min(p.history.length,50);
}
function view(p,day){
  const {fp,owned,history,boxes,version,won,tasks,trials,duplicates,pulls,roots,towers,matches,created}=p;
  return {fp,owned,history,boxes,version,won,tasks,trials,duplicates,pulls,roots,towers,matches,created,day,claimed:p.daily===day};
}
const attempts=new Map();
function limit(key,max) {
  const now=Date.now(),old=attempts.get(key);
  if(!old||old.until<now) {
    if(attempts.size>=4096)attempts.delete(attempts.keys().next().value);
    attempts.set(key,{count:1,until:now+60000});
  } else check(++old.count<=max,"Quá nhiều yêu cầu. Hãy thử lại sau một phút.",429);
}
function newWallet(id) {
  const p={id,version:0,fp:0,owned:[...STARTERS],boxes:{standard:2,special:0},won:{},history:[]};
  log(p,"Tân thủ · 3 võ sĩ và 2 hộp thường",300);
  return p;
}
function memberDirectory(store){
  return {
    async list(query,cursor){
      const q=(query||"").toLowerCase();
      const all=(await store.members()).filter(x=>[x.uid,x.email,x.name].some(v=>v?.toLowerCase().includes(q))).sort((a,b)=>a.uid.localeCompare(b.uid));
      const start=cursor?all.findIndex(x=>x.uid===cursor)+1:0,users=all.slice(start,start+25);
      return {users,total:all.length,next:start+25<all.length?users.at(-1).uid:null};
    },
    async find(uid){
      const r=await store.read("members/"+hash(uid)+".json");
      check(r,"Tài khoản chưa tham gia Tahano.",404);
      return r.data;
    }
  };
}
async function account(store,body,identity,ip,attempt=0){
  const {op}=body,day=date();
  check(identity?.uid,"Hãy đăng nhập lại.",401);
  const id=hash(identity.uid),name=identity.name,admin=identity.admin===true;
  limit("account:"+id,160);
  check(op==="me"||body.user===id,"Tài khoản đã thay đổi.",409);
  if(op==="admin"){
    check(admin,"Cần quyền quản trị.",403);
    return require("./admin.cjs").manage({store,directory:memberDirectory(store),check,newWallet,hash,log,actor:identity.uid},body);
  }
  const path="players/"+id+".json";
  const row=await store.read(path);
  check(row||op==="me","Hãy đăng nhập lại.",401);
  const first=!row;
  let p=row?.data??newWallet(id);
  const oldDay=p.tasks?.day;
  if(!p.created){
    p.created=Date.now();p.matches=[];p.trials={};p.duplicates={};p.pulls=[];p.towers={};
    p.roots={cleared:0,bits:0,endings:0};
    while(p.roots.cleared<ROOTS.length&&p.won[p.roots.cleared])p.roots.cleared++;
    if(admin)p.owned=Object.keys(ROSTER);
  }
  daily(p,day);
  const extra={};
  const user={...p,name,admin};
  if(op==="room"){
    check(body.action!=="score","Điểm do máy chủ xác nhận.");
    const data=await rooms(store,body,user,check,limit);
    const room=data.room,g=room?.game;
    if(!g||p.lastOnline===g.id)return data;
    check(room.code===body.code&&room.members.length===2,"Tải lại phòng.");
    const {side,members}=room,hero=members[side].fighter;
    check(allowed(p,hero),"Võ sĩ đã hết lượt.");
    if(!p.owned.includes(hero))p.trials[hero]=(p.trials[hero]||0)+1;
    p.lastOnline=g.id;
    p.run={...g,mode:"online",side,hero,enemy:members[1-side].fighter,settings:room.rules,code:room.code};
    p.version++;
    await store.write(path,p,row.etag);
    return {...data,trials:p.trials,version:p.version};
  }
  if(op==="me"){
    const key="members/"+id+".json";
    const profile={uid:identity.uid,name,email:identity.email||""},entry=await store.read(key);
    try{
      if(JSON.stringify(profile)!==JSON.stringify(entry?.data))await store.write(key,profile,entry?.etag);
      if(first||oldDay!==day)await store.write(path,p,row?.etag);
    }catch(error){
      // Two devices can initialize the same account or daily list together.
      // Re-read the winner's wallet. Never replay purchases, claims or match results.
      if(error.publicStatus!==409||attempt>=2)throw error;
      return account(store,body,identity,ip,attempt+1);
    }
    extra.welcome=first;
  }else{
    if(op==="begin"){
      const r=core.plan(p,body,randomInt(2**32),check);
      p.run={...r,id:secret(),at:Date.now()};
      extra.run=p.run;
    }else if(op==="finish"){
      const r=p.run;
      check(r&&body.run===r.id&&body.proof,"Trận đã ghi nhận hoặc đã thay đổi.",409);
      limit("replay:"+id,12);
      const result=replay(r,body.proof);
      check(result,"Không thể xác nhận diễn biến trận.");
      p.run=null;
      const {won,story,active,f:fighter}=result;
      extra.updates=active?advance(p,r,result):[];
      if(!active)extra.updates.push("Trận thiếu thao tác nên không tính nhiệm vụ");
      if(story&&active){
        if(won){
          p.roots.cleared=Math.max(p.roots.cleared,r.index+1);
          if(r.index===17)p.roots.endings|=story.saved?2:1;
          if(p.won[r.index]!==day){
            const gain=p.won[r.index]?20:r.index%3===2?200:100;
            p.won[r.index]=day;
            const unlock=!p.owned.includes(r.enemy);
            if(unlock)p.owned.push(r.enemy);
            log(p,"Màn "+(r.index+1)+(unlock?" · "+ROSTER[r.enemy].name:""),gain);
            extra.updates.unshift(p.history[0].label+" +"+gain+" FP");
          }
        }
        if(story.seed||story.ice&&won)p.roots.bits|=1<<Math.floor(r.index/3);
      }
      if(r.checkpoint){
        const run=p.towers[r.mode],campaign=core.TOWER_CAMPAIGNS[r.mode];
        const result=core.towerOutcome(campaign,r.checkpoint,fighter,won,core.campaignRandom(r.seed,-2));
        run.best=Math.max(run.best,result.cleared);
        run.checkpoint=result.next;
      }
      if(r.mode==="online"){
        const winner=result.draw?null:won?r.side:1-r.side;
        p.matches.unshift({at:Date.now(),hero:r.hero,enemy:r.enemy,result:result.draw?"Hòa":won?"Thắng":"Thua"});
        p.matches.length=Math.min(50,p.matches.length);
        await rooms(store,{action:"score",game:r.id,code:r.code,winner},user,check,limit).catch(()=>{});
      }
    }else{
      check(body.version===p.version,"Số dư đã thay đổi. Hãy kiểm tra lại.",409);
      if(op==="swap"||op==="claim")collect(p,body,check,log);
      else transact(p,body,day);
    }
    p.version++;
    await store.write(path,p,row.etag);
  }
  return {player:{...view(p,day),name,id,admin,...extra}};
}
function transact(p,b,day) {
  if(b.op==="daily"){
    check(p.daily!==day,"Đã nhận quà hôm nay.");
    p.daily=day;
    log(p,"Điểm danh",100);
  } else if(b.op==="buy"){
    const {id}=b;
    check(typeof id==="string"&&Object.hasOwn(ROSTER,id)&&!p.owned.includes(id),"Võ sĩ đã sở hữu hoặc không hợp lệ.");
    const price=PRICE[ROSTER[id].grade];
    check(p.fp>=price,"Chưa đủ FP.");
    p.owned.push(id);
    log(p,"Mở "+ROSTER[id].name,-price);
  } else if(b.op==="box"||b.op==="open"){
    const k=b.kind;
    check(typeof k==="string"&&Object.hasOwn(CRATES,k),"Hộp không hợp lệ.");
    const {cost,name}=CRATES[k];
    const pool=cratePool(k,p.owned);
    if(b.op==="box"){
      check(p.fp>=cost,"Chưa đủ FP.");
      p.boxes[k]++;
      log(p,"Mua "+name,-cost);
    } else {
      check(p.boxes[k]>0,"Trong kho chưa có hộp này.");
      p.boxes[k]--;

      let n=randomInt(pool.reduce((sum,g)=>sum+g.weight,0));
      const group=pool.find(g=>(n-=g.weight)<0);
      const id=group.ids[randomInt(group.ids.length)];
      const duplicate=p.owned.includes(id),refund=duplicate?REFUND[group.grade]:0;
      if(duplicate)p.duplicates[id]=(p.duplicates[id]||0)+1;
      else p.owned.push(id);
      p.pulls.unshift({id,k,duplicate,refund,at:Date.now()});
      p.pulls.length=Math.min(100,p.pulls.length);
      log(p,name+" · "+ROSTER[id].name+(duplicate?" · Trùng":""),refund);
    }
  } else check(false,"Thao tác không hợp lệ.");
}
module.exports={account,check};
