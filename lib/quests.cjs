const {QUESTS,ROSTER}=require("./campaign.cjs");
const {randomInt}=require("node:crypto");
function choose(p,set,rank,old=[]){
  const pool=QUESTS.filter(q=>Math.floor(q.id/6)===rank &&
    !(q.key==="boss" && p.roots.cleared<2) &&
    !(q.mode==="online"&&set.some(x=>QUESTS[x.id].mode==="online")) &&
    !set.some(x=>x.id===q.id));
  const fresh=pool.filter(q=>!old.some(x=>x.id===q.id));
  const list=fresh.length?fresh:pool;
  return {id:list[randomInt(list.length)].id,value:0,claimed:false};
}
function daily(p,day){
  if(p.tasks?.day===day)return;
  const old=p.tasks?.items||[];
  const items=[];
  for(let i=0;i<5;i++)items.push(choose(p,items,i,old));
  p.tasks={day,items,changed:false};
}
function collect(p,b,check,log){
  const {items,day}=p.tasks;
  check(b.day===day,"Đã sang ngày mới. Tải lại nhiệm vụ.",409);
  const item=items.find(x=>x.id===b.id);
  if(b.op==="swap"){
    check(!p.tasks.changed&&item&&!item.claimed&&item.value<QUESTS[item.id].goal,"Không thể đổi nhiệm vụ này.");
    const i=items.indexOf(item);
    items[i]=choose(p,items,i);
    p.tasks.changed=true;
    return;
  }
  const ready=items.filter(x=>(b.id==="all"||x===item)&&!x.claimed&&x.value>=QUESTS[x.id].goal);
  check(ready.length,"Chưa có thưởng để nhận.");
  for(const x of ready){
    x.claimed=true;
    log(p,"Nhiệm vụ · "+QUESTS[x.id].name,QUESTS[x.id].fp);
  }
}
function advance(p,r,result){
  const {stats,won}=result;
  stats.games=1;
  stats.wins=Number(won);
  if(won&&ROSTER[r.hero].system==="fantasy")stats.fantasy=1;
  if(r.mode==="online"){stats.online=1;stats.netWin=stats.wins}
  if(won&&r.mode==="story"){stats.story=1;stats.boss=Number(r.index%3===2)}
  if(won&&r.checkpoint)stats[r.mode]=1;
  const changes=[];
  for(const x of p.tasks.items){
    const {goal,key,name}=QUESTS[x.id],prev=x.value;
    if(prev>=goal)continue;
    if(key==="heroes"||key==="winners"){
      x.ids??=[];
      if((key==="heroes"||won)&&!x.ids.includes(r.hero))x.ids.push(r.hero);
      x.value=x.ids.length;
    }else if(key==="streak")x.value=won?prev+1:0;
    else if(key===r.mode+"Run"&&r.checkpoint){
      x.chain=won?(r.checkpoint.floor===0?1:(x.chain||0)+1):0;
      x.value=Math.max(x.chain,prev);
    }else x.value=Math.min(goal,prev+(stats[key]||0));
    if(prev!==x.value)changes.push(name+" "+x.value+"/"+goal);
  }
  return changes;
}
module.exports={daily,collect,advance};
