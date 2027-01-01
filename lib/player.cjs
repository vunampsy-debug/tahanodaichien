const {createHmac,randomBytes,randomInt,createHash,timingSafeEqual}=require("node:crypto");
const {ROSTER,STARTERS,CRATES,PRICE,ROOTS,cratePool,replay}=require("./campaign.cjs");
const secret=()=>randomBytes(32).toString("hex");
const hash=s=>createHash("sha256").update(s).digest("hex");
const date=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const daySeed=(p,day)=>parseInt(hash(p.key+day).slice(0,8),16);
function check(ok,message,status=400) {
  if(!ok)throw Object.assign(Error(message),{publicStatus:status});
}
function log(p,label,delta=0) {
  p.fp+=delta;
  p.history.unshift({label,delta,at:Date.now(),balance:p.fp});
  p.history.length=Math.min(p.history.length,50);
}
function view(p,day) {
  const {fp,owned,history,boxes,version,won}=p;
  return {fp,owned,history,boxes,version,won,day,seed:daySeed(p,day),claimed:p.daily===day};
}
const attempts=new Map();
function limit(key,max) {
  const now=Date.now(),old=attempts.get(key);
  if(!old||old.until<now) {
    if(attempts.size>=4096)attempts.delete(attempts.keys().next().value);
    attempts.set(key,{count:1,until:now+60000});
  } else check(++old.count<=max,"Quá nhiều yêu cầu. Hãy thử lại sau một phút.",429);
}
// One server-only key per store. Tickets reveal neither the name nor the Firebase ID token.
const keys=new WeakMap();
async function signPick(store,b) {
  check(typeof b.challenge==="string"&&/^[a-f0-9]{32}$/.test(b.challenge)&&
    typeof b.id==="string"&&Object.hasOwn(ROSTER,b.id),"Lựa chọn không hợp lệ.");
  let key=keys.get(store);
  if(!key){
    const path="system/pick-key.json";
    let row=await store.read(path);
    if(!row){
      try {await store.write(path,{key:secret()})}
      catch(e){if(e.publicStatus!==409)throw e}
      row=await store.read(path);
    }
    key=row.data.key;
    keys.set(store,key);
  }
  return createHmac("sha256",key).update(b.challenge+"."+b.id).digest("hex");
}
function newWallet(id) {
  const p={id,key:secret(),version:0,fp:0,owned:[...STARTERS],boxes:{standard:0,special:0},won:{},history:[]};
  log(p,"Quà tân thủ",300);
  return p;
}
async function account(store,body,identity,ip,directory) {
  const {op}=body,day=date();
  if(op==="verify"){
    limit("picks:"+ip,120);
    check(typeof body.ticket==="string" && /^[a-f0-9]{64}$/.test(body.ticket) &&
      timingSafeEqual(Buffer.from(body.ticket),Buffer.from(await signPick(store,body))),"Võ sĩ chưa mở khóa.",403);
    return {valid:true};
  }
  check(identity?.uid,"Hãy đăng nhập lại.",401);
  // Identity is supplied only by Job Fighters Classic. Never key a wallet by display name.
  const id=hash(identity.uid),name=identity.name;
  limit("account:"+id,100);
  if(op==="admin"){
    check(identity.admin===true,"Cần quyền quản trị Job Fighters.",403);
    check(body.user===id,"Tài khoản đã thay đổi. Hãy đăng nhập lại.",409);
    return require("./admin.cjs").manage({store,directory,check,newWallet,hash,log,actor:identity.uid},body);
  }
  const path="players/"+id+".json";
  const row=await store.read(path);
  let p=row?.data;
  if(!p) {
    check(op==="me","Hãy đăng nhập lại.",401);
    p=newWallet(id);
    await store.write(path,p);
  } else if(op==="pick"){
    check(identity.admin===true||p.owned.includes(body.id),"Võ sĩ chưa mở khóa.",403);
    return {ticket:await signPick(store,body)};
  } else if(op!=="me"){
    check(body.user===id,"Tài khoản đã thay đổi. Hãy tải lại trang.",409);
    if(op!=="win")check(body.version===p.version,"Số dư đã thay đổi. Hãy kiểm tra lại trước khi xác nhận.",409);
    transact(p,body,day);
    p.version++;
    await store.write(path,p,row.etag);
  }
  return {player:{...view(p,day),name,id,admin:identity.admin===true}};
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
      check(pool.length && p.boxes[k]<pool.reduce((n,g)=>n+g.ids.length,0),"Đã đủ hộp cho số võ sĩ còn lại.");
      p.boxes[k]++;
      log(p,"Mua "+name,-cost);
    } else {
      check(p.boxes[k]>0,"Trong kho chưa có hộp này.");
      p.boxes[k]--;
      if(!pool.length)return log(p,"Hoàn "+name,cost);
      let n=randomInt(pool.reduce((sum,g)=>sum+g.weight,0));
      const group=pool.find(g=>(n-=g.weight)<0);
      const id=group.ids[randomInt(group.ids.length)];
      p.owned.push(id);
      log(p,name+" · "+ROSTER[id].name);
    }
  } else if(b.op==="win"){
    const proof=b.proof;
    check(proof && Number.isInteger(proof.index)&&ROOTS[proof.index],"Màn không hợp lệ.");
    const {index}=proof;
    const m=ROOTS[index],first=!p.won[index];
    check(p.won[index]!==day,"Màn này đã nhận FP hôm nay.");
    check(b.day===day,"Đã sang ngày mới. Hãy vào lại màn để nhận quà.");
    limit("replay:"+p.id,10);
    check(replay(proof,daySeed(p,day)),"Không xác minh được trận đấu.");
    p.won[index]=day;
    const unlock=!p.owned.includes(m.fighter);
    if(unlock)p.owned.push(m.fighter);
    log(p,"Màn "+(index+1)+(unlock?" · "+ROSTER[m.fighter].name:""),first?(index%3===2?200:100):20);
  } else check(false,"Thao tác không hợp lệ.");
}
module.exports={account,check};
