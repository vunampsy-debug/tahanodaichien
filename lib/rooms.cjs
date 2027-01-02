const {randomInt,randomBytes,scryptSync,timingSafeEqual}=require("node:crypto");
const {rules,ROSTER,ASSETS}=require("./campaign.cjs");
const key="system/rooms-v2.json";
const nonce=()=>randomBytes(12).toString("hex");
const code=()=>Array.from({length:8},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
function reset(room){
  room.code=code();room.game=null;room.scores=[0,0];room.rev++;
  for(const m of room.members){m.loaded=false;m.ready=false}
}
function options(b,check){
  check(ASSETS.stages.some(s=>s.id===b.stage&&!s.unlock),"Sân không hợp lệ.");
  return {...rules(b,check),stage:b.stage};
}
function allowed(p,fighter){
  return typeof fighter==="string"&&Object.hasOwn(ROSTER,fighter)&&(p.owned.includes(fighter)||(p.trials?.[fighter]||0)<3);
}
async function rooms(store,b,user,check,limit){
  const {id,name,admin}=user;
  const {action}=b;
  if(["create","join"].includes(action))limit("enter:"+id,15);
  const password=typeof b.password==="string"?b.password.trim():"";
  check(password.length<=48,"Mật khẩu quá dài.");
  for(let attempt=0;attempt<6;attempt++){
    const row=await store.read(key),now=Date.now();
    let all=row?.data||[],dirty=false;
    for(const room of all){
      const live=room.members.filter(m=>now-m.seen<70000);
      if(live.length!==room.members.length){
        room.members=live;reset(room);dirty=true;
      }
    }
    all=all.filter(r=>r.members.length);
    let own=all.find(r=>r.members.some(m=>m.id===id));
    const me=own?.members.find(m=>m.id===id);
    if(action==="create"||action==="join"){
      check(!own,"Bạn đã ở trong phòng khác.",409);
      check(allowed(user,b.fighter),"Võ sĩ đã hết lượt thử.");
      if(action==="create"){
        check(all.length<10,"Cả 10 phòng đã đầy.");
        const num=Array.from({length:10},(_,i)=>i+1).find(n=>!all.some(r=>r.num===n));
        const salt=nonce();
        own={num,salt,pass:password?scryptSync(password,salt,32).toString("hex"):null,
          rules:options(b,check),members:[],rev:0};
        reset(own);all.push(own);
      }else{
        own=all.find(r=>r.num===b.num);
        check(own&&own.members.length===1,"Phòng đã đầy hoặc đã đóng.");
        if(own.pass)check(timingSafeEqual(scryptSync(password,own.salt,32),Buffer.from(own.pass,"hex")),"Sai mật khẩu phòng.");
      }
      own.members.push({id,name,fighter:b.fighter,seen:now,ready:false,loaded:false});dirty=true;
    }else if(action==="close"){
      check(admin,"Cần quyền quản trị.",403);
      const target=all.find(r=>r.num===b.num);
      check(target&&target.salt===b.ref,"Phòng đã đổi.");
      all=all.filter(r=>r!==target);if(target===own)own=null;
      dirty=true;
    }else if(action!=="list"&&action!=="pulse"){
      check(me&&own.code===b.code,"Phòng đã thay đổi.",409);
      dirty=true;
      if(action==="leave"){
        own.members=own.members.filter(m=>m!==me);reset(own);
        all=all.filter(r=>r.members.length);own=null;
      }else if(action==="back"){
        if(own.game&&own.game.id===b.game){
          own.game=null;own.rev++;
          for(const m of own.members){m.ready=false;m.loaded=false}
        }
      }else if(action==="score"){
        if(own.game?.id===b.game&&!own.game.scored){
          own.game.scored=true;
          if(b.winner!==null)own.scores[b.winner]++;
        }
      }else{
        check(!own.game&&b.rev===own.rev,"Luật hoặc lượt đấu đã thay đổi.",409);
        if(action==="rules"){
          check(own.members[0]===me,"Chỉ chủ phòng được đổi luật.");
          own.rules=options(b,check);own.rev++;
          for(const m of own.members){m.ready=false;m.loaded=false}
        }else if(action==="ready"){
          check(own.members.length===2&&allowed(user,b.fighter),"Chưa đủ người hoặc đã hết lượt.");
          me.fighter=b.fighter;me.ready=true;me.loaded=false;
        }else if(action==="loaded"){
          check(own.members.length===2&&own.members.every(m=>m.ready),"Đối thủ chưa sẵn sàng.");
          me.loaded=true;
          if(own.members.every(m=>m.loaded))own.game={id:nonce(),seed:randomInt(2**32),at:now};
        }else check(false,"Thao tác không hợp lệ.");
      }
    }
    if(me&&now-me.seen>20000){me.seen=now;dirty=true}
    if(dirty){
      try{await store.write(key,all,row?.etag)}
      catch(e){if(e.publicStatus!==409)throw e;await new Promise(resolve=>setTimeout(resolve,25+randomInt(80)));continue}
    }
    const list=all.map(r=>({num:r.num,host:r.members[0].name,fighter:r.members[0].fighter,
      count:r.members.length,playing:!!r.game,private:!!r.pass,rules:r.rules,ref:admin?r.salt:undefined}));
    if(!own)return {list};
    const {num,code:room,rev,members,scores,game}=own;
    const side=members.findIndex(m=>m.id===id);
    return {list,room:{num,code:room,rev,side,scores,game,rules:own.rules,
      members:members.map(({name,fighter,ready,loaded})=>({name,fighter,ready,loaded}))}};
  }
  check(false,"Phòng đang bận. Hãy thử lại.",409);
}
module.exports={rooms,allowed};
