// Firebase owns the cross-device identity. Never send a password to Tahano.
let player=null,clubBusy=false,clubPage="profile",authTask,sessionUid=null;
const apkVersion=Number(navigator.userAgent.match(/TahanoAndroid\/(\d+)/)?.[1]||0);
let sdkAttempt=0;
async function loadAuth(){
  if(apkVersion && apkVersion<3)throw Error("APK này chặn Firebase. Cài đè bản 1.0.3 trở lên hoặc mở game trong Chrome.");
  if(!JFC_WEB)throw Error("Chưa cấu hình đăng nhập Job Fighters Classic.");
  if(!authTask)authTask=(async()=>{
    // A failed dynamic import can be cached until navigation, so retry under a new URL.
    const src=sdkAttempt?AUTH_MODULE+"?retry="+sdkAttempt:AUTH_MODULE;
    let sdk;
    try {sdk=await import(src)}
    catch{
      sdkAttempt++;
      throw Error("Chưa tải được thư viện đăng nhập. Kiểm tra mạng rồi thử lại.");
    }
    // Avoid initializing a cross-origin popup iframe on mobile during email sign-in.
    const auth=sdk.initializeAuth(sdk.initializeApp(JFC_WEB),{
      persistence:[sdk.indexedDBLocalPersistence,sdk.browserLocalPersistence,sdk.inMemoryPersistence]
    });
    await auth.authStateReady();
    sdk.onAuthStateChanged(auth,user=>{
      if(sessionUid!==null && sessionUid!==user?.uid){
        sessionUid=null;
        player=null;
        refreshWallet();
        if(club.open)showClub(clubPage);
      }
    });
    return {sdk,auth};
  })().catch(e=>{authTask=null;throw e});
  return authTask;
}
function androidGoogleToken(){
  return new Promise((resolve,reject)=>{
    const bridge=window.TahanoGoogle;
    if(!bridge)return reject(Error("Hãy cập nhật Android System WebView hoặc đăng nhập bằng email."));
    const finish=(token,message)=>{
      clearTimeout(timer);
      bridge.onmessage=null;
      if(token)resolve(token);else reject(Error(message));
    };
    const timer=setTimeout(()=>finish(null,"Hết thời gian chọn tài khoản. Hãy thử lại."),90000);
    bridge.onmessage=event=>{
      const value=event.data;
      if(typeof value==="string" && value.split(".").length===3)return finish(value);
      finish(null,value==="cancel"?"Đã hủy đăng nhập Google.":value==="missing"?
        "Thêm tài khoản Google trong Cài đặt Android hoặc dùng email.":
        "Không mở được Google. Hãy kiểm tra Dịch vụ Google Play hoặc dùng email.");
    };
    try {bridge.postMessage("login")} catch {finish(null,"Không mở được trình chọn tài khoản Google.")}
  });
}
function rememberLogin(active){
  try{if(active)localStorage.setItem("tahano.jfc","1");else localStorage.removeItem("tahano.jfc")}catch{}
}
async function bankHeaders(){
  const {auth}=await loadAuth();
  if(!auth.currentUser)throw Object.assign(Error("Hãy đăng nhập lại."),{status:401});
  return {"Content-Type":"application/json",Authorization:"Bearer "+await auth.currentUser.getIdToken()};
}
function loginError(e){
  return ({
    "auth/invalid-email":"Email chưa đúng định dạng.",
    "auth/invalid-credential":"Email hoặc mật khẩu chưa đúng.",
    "auth/email-already-in-use":"Email đã có tài khoản Job Fighters. Hãy đăng nhập.",
    "auth/weak-password":"Dùng mật khẩu mạnh hơn, ít nhất 8 ký tự.",
    "auth/popup-blocked":"Hãy cho phép cửa sổ đăng nhập Google.",
    "auth/popup-closed-by-user":"Đã đóng đăng nhập Google.",
    "auth/unauthorized-domain":"Tên miền này chưa được bật cho Google. Hãy dùng email.",
    "auth/too-many-requests":"Thử lại sau ít phút.",
    "auth/web-storage-unsupported":"Hãy cho phép lưu dữ liệu của trang rồi thử lại.",
    "auth/network-request-failed":"Chưa kết nối được máy chủ đăng nhập Google. Kiểm tra mạng rồi thử lại."
  })[e.code] || (e.code?"Không thể đăng nhập. Hãy thử lại.":e.message);
}
async function authenticate(body){
  const {auth,sdk}=await loadAuth();
  if(body.op==="logout"){
    await sdk.signOut(auth);
    rememberLogin(false);sessionUid=null;player=null;refreshWallet();return;
  }
  if(body.op==="reset"){
    await sdk.sendPasswordResetEmail(auth,body.email);
    return;
  }
  if(body.op==="register"){
    if(body.name.length<2||body.name.length>40)throw Error("Tên hiển thị cần 2–40 ký tự.");
    const result=await sdk.createUserWithEmailAndPassword(auth,body.email,body.password);
    await sdk.updateProfile(result.user,{displayName:body.name});
    await result.user.getIdToken(true);
  } else if(body.op==="login")await sdk.signInWithEmailAndPassword(auth,body.email,body.password);
  else if(body.op==="google"){
    if(apkVersion){
      const token=await androidGoogleToken();
      await sdk.signInWithCredential(auth,sdk.GoogleAuthProvider.credential(token));
    }else await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider(),sdk.browserPopupRedirectResolver);
  }
  if(!auth.currentUser){rememberLogin(false);player=null;refreshWallet();return}
  rememberLogin(true);
  await requestAccount({op:"me"});
}
const club=document.getElementById("club"),clubView=document.getElementById("club-view");
const bankNote=text=>{document.getElementById("club-note").textContent=text};
const ownedIds=()=>player?.owned??["nam"];
function restrictedPick(side){return !side||mode==="offline"}
function permitted(id,side=0){
  return !restrictedPick(side)||ownedIds().includes(id)||!!player&&mode==="online"&&trialLeft(player,id)>0;
}
let appliedWallet;
function refreshWallet() {
  const changed=appliedWallet!==player?.id;
  appliedWallet=player?.id;
  if(changed||player?.roots){
    Object.assign(roots,player?.roots||{cleared:0,bits:0,endings:0});
    if(changed){delete roots.fighter;storyIndex=Math.min(roots.cleared,17)}
    for(const key of ["tower","frenzy"])towerProgress[key]=structuredClone(player?.towers[key]||{best:0,checkpoint:null});
  }
  if(!player&&screen==="setup"&&mode!=="story")show("home");
  byId("quest-open").classList.toggle("has-gift",!!player?.tasks?.items.some(x=>!x.claimed&&x.value>=QUESTS[x.id].goal));
  byId("wallet-fp").parentElement.title="Cửa hàng";
  byId("wallet-fp").textContent=player?player.fp.toLocaleString("vi-VN")+" FP":"Cửa hàng";
  byId("wallet-user").textContent=player?.name??"Đăng nhập";
  byId("club-fp").textContent=player?player.fp.toLocaleString("vi-VN")+" FP":"Khách";
  byId("wallet").querySelector('[data-hub="bag"]').classList.toggle("has-gift",!!player &&
    (!player.claimed || player.boxes.standard+player.boxes.special>0));
  if(screen==="setup" && !net?.locked) {
    resetFilters.forEach(reset=>reset());
    updateFighterPick(0);updateFighterPick(1);
    if(mode==="story")renderRoots();
    if(TOWER_CAMPAIGNS[mode])renderTowerSetup();
  }
}
function prizeDay(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
async function requestAccount(body) {
  const {auth}=await loadAuth(),uid=auth.currentUser?.uid;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try {
    const r=await fetch("/api/account",{method:"POST",credentials:"same-origin",signal:controller.signal,
      headers:await bankHeaders(),body:JSON.stringify(body)});
    const data=await r.json();
    if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});
    if(auth.currentUser?.uid!==uid)throw Object.assign(Error("Tài khoản đã thay đổi. Hãy đăng nhập lại."),{status:409});
    if(["admin","room"].includes(body.op))return data;
    if(player && player.id===data.player.id && player.version>data.player.version)return player;
    sessionUid=uid;
    player=data.player;
    refreshWallet();
    return player;
  } catch(e) {
    if(e.status===401 && auth.currentUser?.uid===uid){sessionUid=null;player=null;refreshWallet()}
    throw e.status?e:Error("Chưa kết nối được máy chủ. Tải lại tài khoản để kiểm tra giao dịch.");
  } finally {clearTimeout(timer)}
}
function chest(kind) {
  return '<span aria-hidden="true" class="treasure '+kind+'"><i></i><b></b></span>';
}
function avatarMarkup(id) {
  return '<img width="72" height="72" data-grade="'+ROSTER[id].grade+'" src="'+ASSETS.fighters[id].face+'" alt="">';
}
function clubTab(tab) {
  adminState=null;
  clubPage=tab;
  for(const b of club.querySelectorAll("[data-hub]"))b.setAttribute("aria-pressed",String(b.dataset.hub===tab));
  clubView.scrollTop=0;
  bankNote("");
}
function loginPanel(signup=false) {
  clubTab("profile");
  if(apkVersion && apkVersion<3){
    clubView.innerHTML='<h2>Cập nhật ứng dụng để đăng nhập</h2><p>APK hiện tại chặn kết nối Firebase. Cài đè Tahano 1.0.3 trở lên để giữ tiến độ. Bạn vẫn có thể chơi với tư cách khách.</p><p>Hoặc mở tahanodaichien.vercel.app trong Chrome để đăng nhập ngay.</p>';
    return;
  }
  loadAuth().then(({auth})=>{
    const form=byId("join-form");
    if(!signup && form && auth.currentUser && !player && !form.querySelector('[data-do="me"]')){
      form.insertAdjacentHTML("afterbegin",'<button type="button" data-do="me">Tải lại hồ sơ đã đăng nhập</button>');
    }
  }).catch(e=>{if(club.open&&byId("join-form"))bankNote(loginError(e))});
  clubView.innerHTML='<div class="join"><div><div class="club-faces">'+["raika","nam","sylvia"].map(avatarMarkup).join("")+
    '</div><h2>Job Fighters Classic</h2><p>Dùng chung tài khoản. FP và võ sĩ được lưu riêng cho Tahano.</p><p>Tân thủ nhận 3 võ sĩ, 2 hộp thường và 300 FP.</p></div>'+
    '<form id="join-form">'+
    (signup?'<label>Tên hiển thị<input required name="nickname" minlength="2" maxlength="40" autocomplete="nickname"></label>':'')+
    '<label>Email<input required name="email" type="email" autocomplete="username" autocapitalize="none" placeholder="Email Job Fighters" maxlength="254"></label>'+
    '<label>Mật khẩu<input required name="password" type="password" autocomplete="'+(signup?"new":"current")+'-password" minlength="'+(signup?8:1)+'" maxlength="128" placeholder="'+(signup?"Ít nhất 8 ký tự":"Mật khẩu")+'"></label>'+
    '<button class="gold" type="submit">'+(signup?"Tạo tài khoản chung":"Đăng nhập")+'</button>'+
    (signup?"":'<button type="button" data-do="google">Đăng nhập bằng Google</button>')+
    '<div class="club-actions"><button type="button" data-do="'+(signup?"login":"signup")+'">'+(signup?"Đã có tài khoản":"Đăng ký")+'</button>'+
    (signup?"":'<button type="button" data-do="reset">Quên mật khẩu</button>')+'</div></form></div>';
  byId("join-form").onsubmit=e=>{
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    perform({op:signup?"register":"login",name:String(fields.get("nickname")||"").trim(),email:fields.get("email").trim(),password:fields.get("password")});
  };
}
function rosterCards(ids) {
  return '<div class="club-grid">'+ids.map(id=>'<button data-fighter="'+id+'">'+avatarMarkup(id)+'<span>'+ROSTER[id].name+
    '</span><b>'+(ownedIds().includes(id)?"Đã có":PRICE[ROSTER[id].grade]+" FP")+'</b></button>').join("")+'</div>';
}
function showClub(tab) {
  clubTab(tab);
  if(!club.open)club.showModal();
  if(tab==="tasks")return showTasks();
  if(tab==="profile") {
    if(!player)return loginPanel();
    const p=player;
    clubView.innerHTML='<div class="club-row"><div><h2 id="club-name"></h2><p>'+p.owned.length+'/'+Object.keys(ROSTER).length+' võ sĩ · '+Object.keys(p.won).length+'/'+ROOTS.length+' màn đã nhận quà</p></div>'+
      '<button class="gold" data-do="daily" '+(p.claimed?'disabled>Đã điểm danh':'>Nhận 100 FP')+'</button><button data-do="logout">Đăng xuất</button></div>'+
      '<p>Điểm danh mỗi ngày theo giờ Việt Nam. Thắng lần đầu mỗi màn nhận 100 FP, màn trùm nhận 200 FP. Thắng lại từ ngày sau nhận 20 FP mỗi màn mỗi ngày.</p>'+
      '<h3>Giao dịch gần đây</h3>'+p.history.map(h=>'<div class="ledger"><time>'+new Date(h.at).toLocaleDateString("vi-VN")+'</time><span>'+h.label+'</span><b>'+(h.delta>0?"+":"")+h.delta+' FP</b><small>'+h.balance+' FP</small></div>').join("");
    byId("club-name").textContent=p.name;
    if(p.matches?.length){
      const details=adminNode(clubView,"details");
      adminNode(details,"summary","Lịch sử Online");
      for(const m of p.matches)adminNode(details,"p",new Date(m.at).toLocaleDateString("vi-VN")+" · "+ROSTER[m.hero].name+" / "+ROSTER[m.enemy].name+" · "+m.result);
    }
    if(p.admin){
      const manage=document.createElement("button");
      manage.className="gold";
      manage.id="open-admin";
      manage.textContent="Quản lý tài khoản";
      manage.onclick=()=>adminDirectory();
      clubView.querySelector(".club-row").after(manage);
    }
    return;
  }
  const store=tab==="store";
  const ids=Object.keys(ROSTER).filter(id=>ownedIds().includes(id)!==store);
  clubView.innerHTML=(!player?'<div class="club-row"><span>Khách được thử Thầy Lương Vũ Nam ở màn mở đầu. Đăng nhập để nhận FP và lưu bộ sưu tập.</span><button data-do="login">Đăng nhập</button></div>':'')+
    '<div class="crates">'+Object.entries(CRATES).map(([kind,c])=>{
      const n=player?.boxes[kind]??0;
      return '<button data-crate="'+kind+'" '+(!store&&!n?'disabled':'')+'>'+chest(kind)+'<span>'+c.name+'<b>'+
        (store?c.cost+' FP':n?'Mở hộp × '+n:'Chưa có')+'</b></span></button>';
    }).join("")+'</div>'+
    '<h3>'+(store?"Mở trực tiếp · "+ids.length+" võ sĩ":"Đã sở hữu · "+ids.length+"/"+Object.keys(ROSTER).length)+'</h3>'+
    (!store?'<p>Chỉ Online cho thử võ sĩ chưa có, tối đa 3 trận mỗi võ sĩ.</p>':'')+rosterCards(ids);
}
function fighterPanel(id,won=false,duplicate=false) {
  const f=ROSTER[id],owned=ownedIds().includes(id),cost=PRICE[f.grade];
  clubView.innerHTML='<div class="prize '+(won?"revealed":"")+'">'+avatarMarkup(id)+'<div><small>'+
    (duplicate?"TRÙNG · +"+REFUND[f.grade]+" FP":won?"VÕ SĨ MỚI":owned?"ĐÃ SỞ HỮU":"CHIÊU MỘ")+'</small><h2>'+f.name+'</h2><p>'+f.skill+" · "+f.blast+'</p>'+
    '<div class="club-actions"><button data-do="back">Quay lại</button>'+
    (owned?"":player?'<button class="gold" data-buy="'+id+'" '+(player.fp<cost?"disabled":"")+'>Mở · '+cost+' FP</button>':'<button class="gold" data-do="login">Đăng nhập</button>')+'</div></div></div>';
  if(!owned)bankNote((player&&player.fp<cost?"Chưa đủ FP. ":"")+(f.system==="fantasy"?"Cũng có thể mở bằng cách đánh thắng võ sĩ này trong Cốt truyện.":"Mua trực tiếp để nhận ngay võ sĩ này."));
}
function cratePanel(kind) {
  const c=CRATES[kind],pool=cratePool(kind,ownedIds()),shop=clubPage==="store";
  const sum=pool.reduce((a,g)=>a+g.weight,0);
  clubView.innerHTML='<div class="prize">'+chest(kind)+'<div><small>'+(shop?"CỬA HÀNG":"KHO ĐỒ")+'</small><h2>'+c.name+'</h2><p>'+
    "Có thể nhận trùng. Các võ sĩ trong cùng nhóm có cơ hội bằng nhau."+
    '</p><div class="club-actions"><button data-do="back">Quay lại</button>'+
    (!player?'<button class="gold" data-do="login">Đăng nhập</button>':
    '<button class="gold" data-'+(shop?"box":"open")+'="'+kind+'" '+(shop&&(!sum||player.fp<c.cost)?"disabled":"")+'>'+
    (shop?"Mua · "+c.cost+" FP":sum?"Mở một hộp":"Hoàn "+c.cost+" FP")+'</button>')+'</div></div></div>'+
    pool.map(g=>'<div class="odds"><b>'+({B:"Lam",A:"Lục",S:"Tím",SS:"Đỏ",SSS:"Vàng"})[g.grade]+" · "+Number((g.weight*100/sum).toFixed(2))+'% · Trùng +'+REFUND[g.grade]+' FP</b><span>'+g.ids.map(id=>ROSTER[id].name).join(", ")+'</span></div>').join("");
  bankNote(shop&&player&&player.fp<c.cost?"Chưa đủ FP. Hãy điểm danh hoặc thắng màn cốt truyện.":"Mở trong Kho đồ. Tỷ lệ cố định cho mỗi lượt.");
}

async function perform(body) {
  if(clubBusy)return;
  clubBusy=true;
  clubView.inert=true;
  bankNote("Đang xử lý…");
  const before=player;
  try {
    if(["login","register","google","reset","logout","me"].includes(body.op)){
      await authenticate(body);
      if(body.op==="reset")return bankNote("Nếu email hợp lệ, hãy kiểm tra thư đặt lại mật khẩu.");
    } else await requestAccount({user:player?.id,version:player?.version,...body});
    if(!club.open)return;
    if(player?.welcome&&["register","google","login"].includes(body.op))return welcomePanel();
    if(["swap","claim"].includes(body.op)){
      showClub("tasks");
      bankNote(body.op==="swap"?"Đã đổi nhiệm vụ hôm nay.":"Đã nhận "+(player.fp-before.fp)+" FP");
      if(body.op==="claim")flyCoin();
      return;
    }
    if(body.op==="me"&&clubPage==="tasks"&&player)return showClub("tasks");
    showClub(["box","buy","open"].includes(body.op)?"bag":"profile");
    if(["buy","open"].includes(body.op)){
      const pull=body.op==="open"?player.pulls[0]:null;
      fighterPanel(pull?.id||body.id,true,pull?.duplicate);
    }
    bankNote(body.op==="logout"?"Đã đăng xuất.":["login","google"].includes(body.op)?"Đã đăng nhập.":body.op==="me"?"Đã tải tài khoản.":
      body.op==="box"?"Đã mua hộp. Chọn hộp trong kho để mở.":player.history[0].label+" · "+player.fp+" FP");
  } catch(e) {
    if(e.status===409 && player) {
      try {await requestAccount({op:"me"});if(club.open)showClub(clubPage)}catch{}
    }
    if(club.open && !player && (e.status===401 || sessionUid || e.status===503 || e.status===409))loginPanel();
    bankNote(loginError(e));
  } finally {clubView.inert=false;clubBusy=false}
}
function setupClub(){
  byId("club-close").onclick=()=>club.close();
  for(const button of document.querySelectorAll("[data-hub]"))button.onclick=()=>{
    if(net)return;
    if(clubBusy){if(!club.open){showClub(button.dataset.hub);bankNote("Đang tải hồ sơ…")}return}
    showClub(button.dataset.hub);
    if(player && player.day!==prizeDay()) perform({op:"me"});
  };
  clubView.onclick=e=>{
    const b=e.target.closest("button");
    if(!b||clubBusy)return;
    const d=b.dataset;
    if(d.do==="guest"){club.close();show("home");byId("choose-story").click()}
    if(d.do==="bag")showClub("bag");
    if(d.do==="back")showClub(clubPage);
    if(d.do==="signup"||d.do==="login")loginPanel(d.do==="signup");
    if(d.do==="reset"){
      const email=byId("join-form").elements.email;
      if(email.reportValidity())perform({op:"reset",email:email.value.trim()});
    }
    if(["daily","logout","google","me"].includes(d.do))perform({op:d.do});
    if(d.fighter)fighterPanel(d.fighter);
    if(d.crate)cratePanel(d.crate);
    if(d.buy)perform({op:"buy",id:d.buy});
    if(d.box)perform({op:"box",kind:d.box});
    if(d.open)perform({op:"open",kind:d.open});
  };
  club.onclose=()=>{clubView.replaceChildren();adminState=null};
  try {
    if(localStorage.getItem("tahano.jfc")==="1"){
      clubBusy=true;
      authenticate({op:"me"}).catch(e=>{if(club.open)bankNote(loginError(e))}).finally(()=>{
        clubBusy=false;
        if(club.open && (player||!byId("club-view").childElementCount))showClub(clubPage);
      });
    }
  }catch{}
}
