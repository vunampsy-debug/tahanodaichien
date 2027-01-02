const {ROSTER,CRATES}=require("./campaign.cjs");
const ids=Object.keys(ROSTER);
const groups=[
  {name:"Toàn bộ võ sĩ",ids},
  {name:"Đời Thật",ids:ids.filter(id=>!ROSTER[id].system||ROSTER[id].system==="real")},
  {name:"Kỳ Ảo",ids:ids.filter(id=>ROSTER[id].system==="fantasy")}
];
const validUid=s=>typeof s==="string" && /^[A-Za-z0-9:_-]{1,128}$/.test(s);
const validText=(s,min,max)=>typeof s==="string" && s.trim().length>=min && s.length<=max && !/[\x00-\x1f\x7f]/.test(s);
const packPath="system/tahano-packs.json";
async function manage({store,directory,check,newWallet,hash,log,actor},b){
  if(b.action==="list"){
    check(!b.query||validText(b.query,2,120),"Nhập ít nhất 2 ký tự.");
    check(!b.cursor||validUid(b.cursor),"Trang không hợp lệ.");
    return directory.list(b.query?.trim(),b.cursor||null);
  }
  const saved=await store.read(packPath);
  const custom=saved?.data||[];
  const packs=groups.concat(custom);
  if(b.action==="create"){
    check(validText(b.name,2,40) && custom.length<100,"Tên gói cần 2–40 ký tự. Tối đa 100 gói riêng.");
    check(!packs.some(p=>p.name.toLowerCase()===b.name.trim().toLowerCase()),"Tên gói đã có.");
    check(Array.isArray(b.ids)&&b.ids.length && b.ids.length<=ids.length && new Set(b.ids).size===b.ids.length &&
      b.ids.every(id=>ids.includes(id)),"Hãy chọn các võ sĩ hợp lệ.");
    const pack={name:b.name.trim(),ids:b.ids,actor,at:Date.now()};
    await store.write(packPath,[...custom,pack],saved?.etag);
    return {packs:[...packs,pack]};
  }
  check(validUid(b.uid),"UID không hợp lệ.");
  const target=await directory.find(b.uid);
  check(target.uid===b.uid,"Sai tài khoản đích.");
  const id=hash(b.uid),path="players/"+id+".json";
  const row=await store.read(path),p=row?.data??newWallet(id);
  if(b.action!=="inspect"){
    check(b.version===p.version,"Kho đã thay đổi. Hãy xem lại tài khoản trước khi cấp.",409);
    check(validText(b.reason,3,200),"Nhập lý do từ 3 đến 200 ký tự.");
    const snapshot=()=>({trials:{...p.trials},fp:p.fp,boxes:{...p.boxes},owned:[...p.owned]});
    const before=snapshot(),amount=b.amount;
    let label;
    if(b.action==="trials"){
      label="Đặt lại lượt thử Online";
      p.trials={};log(p,label);
    }else if(b.action==="fp"){
      check(Number.isSafeInteger(amount)&&amount>0&&amount<=1000000&&amount+p.fp<=2000000000,"Chỉ cấp từ 1 đến 1.000.000 FP mỗi lần.");
      label="Cấp "+amount+" FP";
      log(p,"Quản trị cấp FP",amount);
    }else if(b.action==="standard"||b.action==="special"){
      check(Number.isSafeInteger(amount)&&amount!==0&&Math.abs(amount)<=10000 && p.boxes[b.action]+amount>=0,
        "Điều chỉnh tối đa 10.000 hộp mỗi lần và không để âm kho.");
      p.boxes[b.action]+=amount;
      label=CRATES[b.action].name+" "+(amount>0?"+":"")+amount;
      log(p,"Quản trị · "+label);
    }else{
      const pack=b.action==="pack" && Number.isInteger(b.pack)?packs[b.pack]:null;
      check(pack||b.action==="unlock"&&ids.includes(b.fighter),"Võ sĩ hoặc gói không hợp lệ.");
      const added=(pack?.ids??[b.fighter]).filter(id=>!p.owned.includes(id));
      check(added.length,"Tài khoản đã có các võ sĩ này.");
      p.owned.push(...added);
      label=pack?"Gói "+pack.name:"Mở "+ROSTER[b.fighter].name;
      log(p,"Quản trị mở "+added.length+" võ sĩ");
    }
    // Commit audit and mutation in the same conditional write. Never expose audit via the ordinary player view.
    p.audit??=[];
    p.audit.unshift({at:Date.now(),actor,label,reason:b.reason.trim(),before,after:snapshot()});
    p.version++;
    await store.write(path,p,row?.etag);
  }
  return {target,trials:p.trials||{},matches:p.matches||[],version:p.version,owned:p.owned,fp:p.fp,boxes:p.boxes,packs,audit:(p.audit||[]).slice(0,100)};
}
module.exports={manage};
