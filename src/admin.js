// All directory, package and audit strings are untrusted. Render them as text.
let adminState=null;
function adminNode(parent,tag,text,cls) {
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
function adminButton(parent,label,fn,cls){
  const b=adminNode(parent,"button",label,cls);
  b.type="button";b.onclick=fn;
  return b;
}
function adminPage(title){
  clubView.replaceChildren();
  clubView.scrollTop=0;
  const page=adminNode(clubView,"section",null,"admin");
  const head=adminNode(page,"div",null,"club-row");
  adminNode(head,"h2",title);
  adminButton(head,"Quay lại",()=>{
    bankNote("");
    if(adminState?.detail){adminState.detail=null;renderDirectory()}
    else showClub("profile");
  });
  return page;
}
async function adminCall(args,render){
  const state=adminState;
  if(!state||!player?.admin||clubBusy)return;
  clubBusy=true;clubView.inert=true;
  bankNote("Đang kiểm tra quyền và tải dữ liệu…");
  try{
    const result=await requestAccount({op:"admin",user:player.id,...args});
    if(state!==adminState||!club.open)return;
    if(args.action!=="inspect" && result.target?.uid===sessionUid)await requestAccount({op:"me"});
    if(state!==adminState||!club.open)return;
    bankNote("");
    render(result);
  }catch(e){
    if(state!==adminState||!club.open)return;
    if(e.status===403||e.status===401){
      if(player)player.admin=false;
      showClub("profile");
    }
    bankNote(e.message);
  }finally{clubBusy=false;clubView.inert=false}
}
function adminDirectory(query="",pages=[null]){
  if(!adminState)adminState={};
  return adminCall({action:"list",query,cursor:pages.at(-1)},data=>{
    adminState={query,pages,...data};
    renderDirectory();
  });
}
function renderDirectory(){
  const {users,total,pages,query,next}=adminState;
  const page=adminPage("Quản lý tài khoản");
  const form=adminNode(page,"form",null,"admin-search");
  const input=adminNode(form,"input");
  input.type="search";input.value=query;input.minLength=2;input.maxLength=120;
  input.placeholder="Tên, email hoặc UID";input.setAttribute("aria-label",input.placeholder);
  adminNode(form,"button","Tìm","gold").type="submit";
  adminButton(form,"Tất cả",()=>adminDirectory());
  form.onsubmit=e=>{e.preventDefault();adminDirectory(input.value.trim())};
  const bar=adminNode(page,"div",null,"club-row");
  adminNode(bar,"span",query?users.length+" kết quả":(total??users.length)+" tài khoản · Trang "+pages.length);
  if(pages.length>1)adminButton(bar,"Trước",()=>adminDirectory("",pages.slice(0,-1)));
  if(next)adminButton(bar,"Tiếp",()=>adminDirectory("",[...pages,next]));
  for(const u of users){
    const b=adminButton(page,u.name,()=>adminInspect(u.uid),"admin-user");
    adminNode(b,"span",u.email);
    adminNode(b,"small",u.uid);
  }
  bankNote("Chỉ hiển thị tài khoản đã tham gia Tahano.");
}
function adminInspect(uid){
  return adminCall({action:"inspect",uid},adminDetail);
}
function adminDetail(info){
  adminState.detail=info;
  const {target,fp,boxes,owned,packs,audit,version}=info;
  const page=adminPage(target.name);
  adminNode(page,"p",target.email+" · "+target.uid);
  adminNode(page,"p",fp.toLocaleString("vi-VN")+" FP   ·   "+boxes.standard+" hộp thường   ·   "+boxes.special+" hộp đặc biệt   ·   "+owned.length+" võ sĩ","admin-summary");
  adminNode(page,"p","Lượt thử đã dùng · "+(Object.entries(info.trials).map(([id,n])=>ROSTER[id].name+" "+n+"/3").join(", ")||"Chưa thử"));
  const history=adminNode(page,"details");
  adminNode(history,"summary","Lịch sử Online ("+info.matches.length+")");
  for(const m of info.matches)adminNode(history,"p",new Date(m.at).toLocaleString("vi-VN")+" · "+ROSTER[m.hero].name+" vs "+ROSTER[m.enemy].name+" · "+m.result);
  const form=adminNode(page,"form",null,"admin-form");
  const action=adminNode(form,"select");
  action.setAttribute("aria-label","Thao tác");
  for(const [id,name] of Object.entries({fp:"Cấp FP",standard:"Chỉnh hộp thường",special:"Chỉnh hộp đặc biệt",unlock:"Mở võ sĩ",pack:"Cấp gói võ sĩ",trials:"Đặt lại lượt thử Online"}))action.add(new Option(name,id));
  const amount=adminNode(form,"input");
  amount.required=true;amount.type="number";amount.step=1;
  const item=adminNode(form,"select");
  item.setAttribute("aria-label","Chọn võ sĩ hoặc gói");
  const hint=adminNode(form,"small");
  const reason=adminNode(form,"input");
  reason.placeholder="Lý do (bắt buộc)";reason.required=true;reason.minLength=3;reason.maxLength=200;
  reason.setAttribute("aria-label","Lý do");
  const submit=adminNode(form,"button","Xem lại","gold");
  submit.type="submit";
  action.onchange=()=>{
    const a=action.value,fp=a==="fp";
    amount.hidden=amount.disabled=a==="unlock"||a==="pack"||a==="trials";
    item.hidden=item.disabled=!amount.hidden||a==="trials";
    amount.min=fp?1:-10000;amount.max=fp?1000000:10000;amount.value="";
    amount.placeholder=fp?"Số FP":"Số hộp (+ hoặc −)";
    amount.setAttribute("aria-label",amount.placeholder);
    hint.textContent=a==="trials"?"Khôi phục 3 lượt cho từng võ sĩ.":fp?"Tối đa 1.000.000 FP mỗi lần.":!amount.hidden?"Nhập số âm để thu hồi hộp.":"Chỉ mở võ sĩ chưa có.";
    item.replaceChildren();
    if(a==="pack")packs.forEach((p,i)=>item.add(new Option(p.name+" · "+p.ids.length,i)));
    if(a==="unlock")for(const [id,f] of Object.entries(ROSTER))if(!owned.includes(id))item.add(new Option(f.name,id));
    submit.disabled=!item.disabled&&!item.options.length;
  };
  action.onchange();
  form.onsubmit=e=>{
    e.preventDefault();
    const a=action.value;
    const args={action:a,uid:target.uid,version,reason:reason.value.trim()};
    if(a==="pack")args.pack=Number(item.value);
    else if(a==="unlock")args.fighter=item.value;
    else if(a!=="trials")args.amount=amount.valueAsNumber;
    const label=action.selectedOptions[0].text+" · "+(a==="trials"?"Tất cả võ sĩ":item.hidden?args.amount:item.selectedOptions[0].text);
    const review=adminNode(page,"div",null,"admin-review");
    form.after(review);form.hidden=true;
    adminNode(review,"h3",label);
    adminNode(review,"p",(target.email||target.uid)+" · "+args.reason);
    if(a==="pack")adminNode(review,"p",packs[args.pack].ids.map(id=>ROSTER[id].name).join(", "));
    adminButton(review,"Hủy",()=>{review.remove();form.hidden=false});
    adminButton(review,"Xác nhận",()=>adminCall(args,result=>{
      adminDetail(result);bankNote("Đã lưu · "+label);
    }),"gold");
    review.scrollIntoView({block:"nearest"});
  };
  const bar=adminNode(page,"div",null,"club-row");
  adminButton(bar,"Tải lại",()=>adminInspect(target.uid));
  adminButton(bar,"Tạo gói",()=>adminPack(info));
  const details=adminNode(page,"details");
  adminNode(details,"summary","Võ sĩ đã mở · "+owned.length);
  adminNode(details,"p",owned.map(id=>ROSTER[id].name).join(", "));
  adminNode(page,"h3","Nhật ký quản trị · "+audit.length);
  for(const row of audit){
    const log=adminNode(page,"details");
    adminNode(log,"summary",new Date(row.at).toLocaleString("vi-VN")+" · "+row.label);
    adminNode(log,"p",row.reason+" · UID quản trị "+row.actor);
    const stats=p=>[p.fp+" FP",p.boxes.standard+" thường",p.boxes.special+" đặc biệt",p.owned.length+" võ sĩ"].join(" · ");
    adminNode(log,"p",stats(row.before)+" → "+stats(row.after));
    adminNode(log,"p",row.after.owned.filter(id=>!row.before.owned.includes(id)).map(id=>ROSTER[id].name).join(", "));
  }
}
function adminPack(info){
  const page=adminPage("Tạo gói võ sĩ");
  page.querySelector("button").onclick=()=>adminDetail(info);
  const form=adminNode(page,"form");
  const name=adminNode(form,"input");
  name.required=true;name.minLength=2;name.maxLength=40;name.placeholder="Tên gói";
  name.setAttribute("aria-label",name.placeholder);
  adminNode(form,"button","Lưu gói","gold").type="submit";
  const list=adminNode(form,"div",null,"admin-pack");
  for(const [id,f] of Object.entries(ROSTER)){
    const label=adminNode(list,"label");
    const box=adminNode(label,"input");
    box.type="checkbox";box.value=id;
    label.append(f.name);
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const ids=Array.from(list.querySelectorAll(":checked"),b=>b.value);
    if(!ids.length)return bankNote("Hãy chọn võ sĩ cho gói.");
    adminCall({action:"create",ids,name:name.value.trim()},result=>{
      adminDetail({...info,...result});bankNote("Đã tạo gói. Dùng Cấp gói võ sĩ để tặng.");
    });
  };
}
