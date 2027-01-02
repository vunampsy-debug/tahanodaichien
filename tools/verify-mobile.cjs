const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const repo = path.resolve(__dirname, "..");
const dist = path.join(repo, "dist");
const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "tahano-edge-"));
const edgePath = process.env.BROWSER_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const mime = {
  ".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"application/javascript; charset=utf-8",
  ".webp":"image/webp", ".png":"image/png", ".woff":"font/woff", ".wav":"audio/wav", ".m4a":"audio/mp4",
};

async function inspectSprites(id){
  const {body,clips}=ASSETS.fighters[id];
  const used=new Set(Object.values(clips).flatMap(clip=>clip.frames));
  const stats={frames:body.cells.length,unique:Infinity,hd:0,empty:[],shoes:true};
  for(const atlas of [body,body.hd].filter(Boolean)){
    const img=new Image();
    img.src=atlas.uri;
    await img.decode();
    const canvas=document.createElement("canvas");
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const keys=new Set();
    atlas.cells.forEach(([x,y,w,h],index)=>{
      const data=ctx.getImageData(x,y,w,h).data;
      let count=0,hash=2166136261;
      for(let i=0;i<data.length;i+=4){
        if(data[i+3]>127)count++;
        if(data[i+3])hash=Math.imul(hash^(data[i]|data[i+1]<<8|data[i+2]<<16|data[i+3]<<24),16777619);
      }
      if(!count)stats.empty.push(index);
      if(used.has(index))keys.add(w+"x"+h+"/"+hash);
      if(atlas===body.hd && h>body.cells[index][3])stats.hd++;
      // The old row cut ended at skin level on both planted feet.
      if(id==="vananh" && [0,2].includes(index)){
        const soles=[0,0];
        for(let j=h-Math.ceil(h*.014);j<h;j++)for(let k=0;k<w;k++){
          const i=4*(j*w+k);
          if(data[i+3]>160 && data[i]<100)soles[Number(k>=w/2)]++;
        }
        if(Math.min(...soles)<12)stats.shoes=false;
      }
    });
    stats.unique=Math.min(stats.unique,keys.size);
    canvas.width=canvas.height=1;
  }
  return stats;
}

async function until(label, fn, ms=12000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const value = await fn();
    if (value) return value;
    await pause(50);
  }
  throw Error("Timed out waiting for " + label);
}

const accounts=process.argv.includes("--account");
const emulator=accounts&&process.argv.includes("--emulator");
const testStore=accounts && require("./verify-account.cjs").memoryStore();
const server = http.createServer(async (req,res) => {
  if(accounts && req.url==="/api/account"){
    let raw="";
    for await(const chunk of req)raw+=chunk;
    res.setHeader("Content-Type","application/json");
    try {
      let user;
      if(emulator){
        const result=await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:lookup?key=fake-api-key",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:req.headers.authorization?.slice(7)})});
        const record=(await result.json()).users?.[0];
        if(record)user={uid:record.localId,name:record.displayName};
      } else if(req.headers.authorization==="Bearer test-local")user={uid:"uid-test",name:"Võ sĩ <QA>"};
      if(req.headers.authorization==="Bearer test-rival")user={uid:"rival",name:"Đối thủ"};
      if(user && process.argv.includes("--admin"))user.admin=true;
      const data=await require("../lib/player.cjs").account(testStore,JSON.parse(raw),user,"test");
      res.end(JSON.stringify(data));
    } catch(e) {res.writeHead(e.publicStatus||500).end(JSON.stringify({error:e.message}))}
    return;
  }
  const uri = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  if(uri==="/version.json" && staged) return res.end(JSON.stringify({version:staged}));
  const file = path.join(dist,uri === "/" ? "index.html" : uri);
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type",mime[path.extname(file)] ?? "application/octet-stream");
  if(uri==="/" && staged) return res.end(fs.readFileSync(file,"utf8").replace(/name="build" content="[^"]+"/,'name="build" content="'+staged+'"'));
  fs.createReadStream(file).pipe(res);
});
const edge = spawn(edgePath, [
  "--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-gpu",
  "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"
], { windowsHide:true, stdio:"ignore" });
let socket, staged;

async function run() {
  if(accounts)server.on("upgrade",(...args)=>require("../api/relay.js").emit("upgrade",...args));
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/";
  const portFile = path.join(profile,"DevToolsActivePort");
  const port = await until("Edge CDP", () => {
    try { return Number(fs.readFileSync(portFile,"utf8").split(/\r?\n/)[0]); }
    catch (error) { if (!["ENOENT","EBUSY"].includes(error.code)) throw error; }
  });
  const tabs = await fetch("http://127.0.0.1:" + port + "/json/list").then(r => r.json());
  socket = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve,reject) => {
    socket.addEventListener("open",resolve,{once:true});
    socket.addEventListener("error",reject,{once:true});
  });
  let next = 0;
  const requests = new Map();
  const errors = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.id && requests.has(message.id)) {
      const { resolve, reject } = requests.get(message.id);
      requests.delete(message.id);
      if (message.error) reject(Error(message.error.message));
      else resolve(message.result);
    }
  });
  function cdp(method, params={}) {
    return new Promise((resolve,reject) => {
      const id = ++next;
      requests.set(id,{resolve,reject});
      socket.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression) {
    const result = await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  async function viewport(width,height,mobile=true) {
    await cdp("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile,
      screenOrientation:{type:width>height?"landscapePrimary":"portraitPrimary",angle:width>height?90:0}});
    await cdp("Emulation.setTouchEmulationEnabled",{enabled:mobile,maxTouchPoints:5});
  }
  const report = path.join(__dirname,"../../outputs");
  async function capture(name) {
    if (!process.argv.includes("--screenshots")) return;
    fs.mkdirSync(report,{recursive:true});
    const shot=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(report,`tahano-nut-cam-ung-${name}.png`),Buffer.from(shot.data,"base64"));
  }
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  if(process.argv.includes("--apk"))await cdp("Emulation.setUserAgentOverride",{
    userAgent:(await evaluate("navigator.userAgent"))+" TahanoAndroid/3"
  });
  if(emulator||process.argv.includes("--firebase")){
    await cdp("Network.enable");
    await cdp("Network.setBlockedURLs",{urls:["*://www.gstatic.com/firebasejs/*"]});
  }
  await viewport(844,390);
  await cdp("Page.navigate",{url:process.env.TAHANO_TEST_URL || base});
  await until("game loaded",()=>evaluate("typeof window.tahanoBack==='function' && artwork"),45000);
  await pause(350);
  const click=id=>evaluate("byId('"+id+"').click()");
  assert(await evaluate("!performance.getEntriesByType(\x27resource\x27).some(e=>e.name.includes(\x27-body\x27)||e.name.includes(\x27-play.\x27))"),"no fighter sheets should load at home");
  if(process.argv.includes("--cover")){
    await evaluate("const art=new Image();art.src=ASSETS.cover;art.decode()");
    for(const [w,h,mobile] of [[1366,768,false],[844,390,true],[900,405,true],[568,320,true],[640,360,true],[1280,720,false],[1024,768,true],[1920,810,false]]){
      await viewport(w,h,mobile);
      await pause(300);
      await capture("cover-"+w);
      const info=await evaluate(`(()=>{
        const home=byId("home"),copy=home.querySelector(".hero-copy"),credit=home.querySelector(".hero-credit");
        const bg=getComputedStyle(home,"::before").backgroundImage;
        return {
          cover:bg.includes(new URL(ASSETS.cover,document.baseURI).href)&&!bg.includes("repeating-linear-gradient"),
          overlay:getComputedStyle(home,"::after").content,
          credit:credit.textContent,
          scroll:copy.scrollHeight-copy.clientHeight,
          overflow:Array.from(home.querySelectorAll("button")).filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.id)
        };
      })()`);
      console.log(w,info);
      assert(info.cover);
      assert.equal(info.overlay,"none");
      assert(info.credit.includes("© Namlv26")&&info.credit.includes(await evaluate("currentBuild.slice(0,8)")));
      assert.equal(info.scroll,0);
      assert.deepEqual(info.overflow,[]);
    }
    assert.deepEqual(errors,[]);
    return;
  }
  if(process.argv.includes("--firebase")){
    await evaluate("document.querySelector('[data-hub=profile]').click()");
    assert(await evaluate("loadAuth().then(a=>a.auth.app.options.projectId==='balowellbeing' && !!a.sdk.signInWithPopup)"));
    await until("three portraits",()=>evaluate("Array.from(document.querySelectorAll('.club-faces img')).filter(i=>i.naturalWidth===144).length===3"));
    assert(await evaluate("performance.getEntriesByType('resource').some(r=>r.name.startsWith(location.origin+'/media/firebase-auth.'))"));
    await capture("club-firebase");
    if(process.env.TAHANO_TEST_URL){
      assert.equal(await evaluate("fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'me'})}).then(r=>r.status)"),401);
    }
    console.log("Job Fighters Firebase SDK ready",await evaluate("currentBuild"));
    return;
  }
  if(accounts){
    const tap=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+").click()");
    const button=attr=>tap("#club-view [data-"+attr+"]");
    const tab=name=>tap("[data-hub="+name+"]");
    const settled=()=>until("account",()=>evaluate("!clubBusy"),30000);
    assert(!process.env.TAHANO_TEST_URL,"Account tests require local mock storage");
    await settled();
    if(emulator)await evaluate(`authTask=(async()=>{
      const sdk=await import(AUTH_MODULE);
      const auth=sdk.initializeAuth(sdk.initializeApp({projectId:"demo-tahano",apiKey:"fake-api-key",authDomain:"demo-tahano.firebaseapp.com"}),{
        persistence:[sdk.indexedDBLocalPersistence,sdk.browserLocalPersistence,sdk.inMemoryPersistence]
      });
      sdk.connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
      await auth.authStateReady();return {sdk,auth}
    })();true`);
    else await evaluate(`loadAuth=async()=>({sdk:{
      async createUserWithEmailAndPassword(a,email,password){a.currentUser={getIdToken:async()=>"test-local"};return {user:a.currentUser}},
      async signInWithEmailAndPassword(a,email,password){a.currentUser={getIdToken:async()=>"test-local"}},
      async signOut(a){a.currentUser=null},async updateProfile(){}
    },auth:window.testAuth??={currentUser:null}});true`);
    await viewport(568,320);
    assert(await evaluate("document.querySelector('.topbar').scrollWidth<=document.querySelector('.topbar').clientWidth+1"));
    await click("choose");
    assert(await evaluate("club.open && !!clubView.querySelector('[data-do=guest]')"));
    await button("do=guest");
    assert(await evaluate("mode==='story' && selectedFighter(0)==='nam' && document.querySelectorAll('#faces0 input:enabled').length===1"));
    await click("setup-back");
    await tab("profile");
    await capture("club-login");
    await button("do=signup");
    const name="qa_"+require("node:crypto").randomBytes(6).toString("hex");
    const pw=require("node:crypto").randomBytes(16).toString("hex");
    const login=async()=>{
      await evaluate("for(const field of byId('join-form').querySelectorAll('input'))field.value=field.name==='email'?'test@example.invalid':field.name==='nickname'?"+JSON.stringify(name)+":"+JSON.stringify(pw)+";byId('join-form').requestSubmit()");
      await settled();
      assert(await evaluate("!!player"),await evaluate("byId('club-note').textContent"));
    };
    await login();
    if(emulator)assert.equal(await evaluate("player.name"),name);
    assert(await evaluate("player.fp===300 && player.owned.length==="+(process.argv.includes("--admin")?27:3)+" && player.boxes.standard===2"));
    await capture("club-welcome");
    if(process.argv.includes("--apk")){
      // Simulate the WebView rebuilding the menu with a persisted Firebase session.
      const prior=await evaluate("player.id");
      await evaluate("club.close();player=null;sessionUid=null;refreshWallet();setupClub();true");
      await settled();
      assert.equal(await evaluate("player?.id"),prior);
      assert(await evaluate("apkVersion===3 && !player.welcome && player.fp===300 && player.boxes.standard===2"));
    }
    await tab("tasks");await capture("club-tasks");
    assert.equal(await evaluate("document.querySelectorAll('.mission').length"),5);
    await button("swap");await settled();
    assert(await evaluate("player.tasks.changed"));
    await tab("profile");await button("do=daily");await settled();
    if(process.argv.includes("--admin")){
      await click("open-admin");await settled();await tap(".admin-user");await settled();
      assert(await evaluate("adminState.detail.fp===400"));
    }
    await tab("bag");await button("crate=standard");await button("open=standard");await settled();
    assert(await evaluate("player.pulls.length===1 && player.boxes.standard===1"));
    await click("club-close");await viewport(844,390);
    await click("choose-online");await until("list",()=>evaluate("!!byId('room-list').textContent"));
    await capture("online-list");
    if(process.argv.includes("--rooms")){
      await evaluate("window.RTCPeerConnection=null;byId('best').value='1';byId('bars').value='1';byId('net-host').click();localStorage.removeItem('tahano.jfc');window.frame2=document.createElement('iframe');frame2.style='position:fixed;inset:0;width:840px;height:380px;pointer-events:none;opacity:.01';frame2.src='/';document.body.append(frame2);window.rival=src=>frame2.contentWindow.eval(src);true");
      await until("second player",()=>evaluate("frame2.contentDocument?.getElementById('choose') && rival('typeof artwork!==\"undefined\" && !!artwork')"),30000);
      const second=code=>evaluate("rival("+JSON.stringify(code)+")");
      await second("window.RTCPeerConnection=null;loadAuth=async()=>({auth:{currentUser:{uid:'rival',getIdToken:async()=>'test-rival'}}});requestAccount({op:'me'}).then(()=>chooseMode('online'))");
      await until("join button",()=>second("!!byId('room-list').querySelector('button')"),15000);
      await second("byId('room-list').querySelector('button').click()");
      const both=code=>evaluate("("+code+")&&rival("+JSON.stringify(code)+")");
      const synced=async(reason,code,ms=18000)=>until(reason,()=>both(code),ms).catch(async e=>{
        const inspect="[net?.phase,netStatus.textContent,net?.ready,net?.remoteGame,net?.board.game?.id,game?.phase,game?.fighters.map(f=>[f.x,f.hp]),net?.tick,byId('quest-progress').textContent]";
        console.log(await evaluate(inspect),await second(inspect),errors);throw e;
      });
      await synced("lobby","net?.phase==='lobby'");
      await capture("room");
      await click("start");await second("byId('start').click()");
      await synced("online fight","game?.phase==='fight'",50000);
      await evaluate("window.bot=setInterval(()=>{if(game?.phase!=='fight')return;pad.held.add('right');if(Math.abs(game.fighters[0].x-game.fighters[1].x)<94)pad.tap.add('kick')},110);true");
      await second("window.bot=setInterval(()=>{if(game?.phase!=='fight')return;pad.tap.add('jump')},4000);true");
      await synced("match finished","game?.phase==='matchEnd'&&player.matches.length===1",35000);
      await evaluate("clearInterval(window.bot)");await second("clearInterval(window.bot)");
      await click("net-return");await second("byId('net-return').click()");
      await synced("same room","net?.phase==='lobby'&&screen==='setup'&&net.board.scores.includes(1)");
      await click("start");await second("byId('start').click()");
      await synced("second fight","game?.phase==='fight'",30000);
      console.log("2 clients, WebSocket relay, score, rematch passed");assert.deepEqual(errors,[]);return;
    }
    await click("setup-back");await click("choose-story");
    assert(await evaluate("byId('faces0').querySelectorAll('input:enabled').length===player.owned.length"));
    await click("start");await click("story-skip");
    await until("fight",()=>evaluate("game?.phase==='fight'||club.open"),40000);
    assert(await evaluate("!!game?.proof"),await evaluate("byId('club-note').textContent"));
    await evaluate("window.autoKick=setInterval(()=>{if(game.phase!=='fight')return;const [p,q]=game.fighters;pad.held.clear();if(Math.abs(p.x-q.x)>86)pad.held.add(q.x>p.x?'right':'left');pad.tap.add('kick')},100);true");
    await until("verified campaign",()=>evaluate("game.phase==='matchEnd'&&!!byId('quest-progress').textContent"),45000);
    await evaluate("clearInterval(window.autoKick);settlement");
    assert(await evaluate("player.roots.cleared===1&&player.won[0]"),await evaluate("byId('quest-progress').textContent"));
    await click("story-return");await click("setup-back");await click("choose-tower");await click("start");
    await until("tower checkpoint",()=>evaluate("game?.phase==='fight'&&player.towers.tower.checkpoint.floor===0"),40000);
    assert.deepEqual(errors,[]);
    console.log("Club UI, purchases, login, roster and campaign passed",await evaluate("currentBuild"));
    return;
  }
  if(process.argv.includes("--sprites")){
    // Decode the deployed WebP bytes in a browser, including unused atlas cells.
    const ids=await evaluate("Object.keys(ASSETS.fighters)");
    for(const id of ids){
      const stats=await evaluate("("+inspectSprites.toString()+")("+JSON.stringify(id)+")");
      assert(stats.unique>=181,id+" too few distinct frames");
      assert(stats.empty.length===0,id+" empty frames "+stats.empty);
      assert(stats.shoes,id+" missing shoe sole");
      console.log(id,stats);
    }
    assert.deepEqual(errors,[]);
    return;
  }
  // Visual fixtures exercise locked screens without real accounts or remote writes.
  const fullRoster=async()=>evaluate("player={owned:Object.keys(ROSTER),trials:{}};true");
  await fullRoster();
  if (process.argv.includes("--story")) {
    const shot=async name=>{await pause(300);await capture("story-"+name)};
    const go=async(index,skip=true)=>{
      if(skip) await click("story-skip");
      await until("story battle "+index,()=>evaluate("game?.story?.index==="+index+" && game.phase==='fight'"),60000);
      assert(await evaluate("game.maxHp===ROOTS["+index+"].bars*100"));
    };
    const end=async(win=true)=>{
      await evaluate("game.fighters["+(win?1:0)+"].hp=0");
      await until("story result",()=>evaluate("game.phase==='matchEnd' && !byId('story-next').hidden"));
      await click("story-next");
    };
    await shot("home");
    await click("choose-story");
    await shot("844");
    await viewport(1366,768,false);
    await shot("desktop");
    assert(await evaluate("byId('story-scenes').children[1].disabled && byId('faces0').querySelectorAll('input').length===27"));
    await evaluate("byId('faces0').querySelector('input[value=zephyr]').click()");
    await click("start");
    await click("story-forward");
    await shot("dialog");
    await viewport(568,320);
    await shot("dialog-small");
    await go(0);
    assert(await evaluate("hud[1].name.textContent.includes('Dư ảnh')"));
    await shot("mirror");
    await end(false);
    await go(0,false);
    await end();
    await click("story-skip");
    await viewport(844,390);
    await evaluate("byId('faces0').querySelector('input[value=nam]').click()");
    await click("start");
    await go(1);
    await shot("garden");
    await end();
    await click("story-skip");
    await click("story-seed");
    await go(1);
    await until("garden cast",()=>evaluate("game.fighters[1].garden?.active"),8000);
    await shot("seed");
    await evaluate("const [hero,witch]=game.fighters; hero.x=witch.garden.x+202; witch.x=hero.x+96; game.story.garden(hero,witch);game.strike(hero,witch,'kick',1)");
    assert(await evaluate("game.story.seed"));
    await end();
    await click("story-skip");
    await viewport(1366,768,false);
    await click("start");
    await click("story-forward");
    await shot("titan");
    assert(await evaluate("byId('story-actor').getAttribute('src')===ASSETS.fighters.titan.face && byId('story-actor').width<=144"));
    await go(2);
    await evaluate("game.fighters[1].hp=400");
    await pause(110);
    await capture("story-boss");
    await end();
    await shot("outro");
    await click("story-skip");
    assert(await evaluate("hasMemory(0) && roots.cleared===3"));
    const saved=await evaluate("JSON.stringify(roots)");
    await cdp("Page.reload");
    await pause(600);
    await until("loaded",()=>evaluate("typeof artwork!=='undefined' && artwork"),40000);
    await fullRoster();await evaluate("Object.assign(roots,"+saved+")");
    await until("resume",()=>evaluate("typeof artwork!=='undefined' && artwork && roots.cleared===3 && hasMemory(0)"),40000);
    await click("choose-story");
    await shot("complete");
    await click("setup-back");
    await click("choose-practice");
    assert(await evaluate("document.querySelectorAll('#stage-picks input:enabled').length===8"));
    assert.deepEqual(errors,[]);
    await click("setup-back");
    await click("choose-story");
    await viewport(844,390);
    for(let i=3;i<18;i++) {
      assert.equal(await evaluate("storyIndex"),i);
      await click("start");
      await go(i);
      if (i===5 || i===11 || i===14 || i===17) {
        await evaluate("game.fighters[1].hp=395");
        await shot("fight-"+(i+1));
      }
      await end();
      await click("story-skip");
      assert.equal(await evaluate("roots.cleared"),i+1);
    }
    assert.equal(await evaluate("roots.endings"),1);
    await evaluate("roots.bits=63");
    await click("start");
    await go(17);
    await evaluate("game.fighters[1].hp=200;pad.held.add('block');true");
    await until("third pulse",()=>evaluate("game.story.ritual?.sent===3"),18000);
    await shot("ritual");
    await evaluate("pad.tap.add('power');true");
    await until("secret ending",()=>evaluate("game.phase==='matchEnd' && roots.endings===3"),10000);
    await click("story-next");
    await shot("true");
    await click("story-skip");
    await shot("all");
    await click("setup-back");
    await click("choose-practice");
    assert(await evaluate("document.querySelectorAll('#stage-picks input:enabled').length===18"));
    assert.deepEqual(errors,[]);
    console.log("Story UI passed",await evaluate("currentBuild"));
    return;
  }
  await capture("after-home");
  await click("choose-practice");
  await until("stage preview",()=>evaluate("Array.from(byId('stage-picks').querySelectorAll('img')).slice(0,3).every(img=>img.naturalWidth>0)"));
  await capture("after-setup");
  const readyArt="duelArt([0,1].map(i=>ASSETS.fighters[selectedFighter(i)]),ASSETS.stages[0]).every(a=>a.image)";
  await until("selected sprites decoded before Start",()=>evaluate(readyArt),45000);
  await click("start");
  await until("first fight",()=>evaluate("game?.phase===\x27fight\x27"),45000);
  await evaluate("show(\x27setup\x27)");
  assert(await evaluate(readyArt),"same fighters must remain available for replay");
  await click("start");
  await until("fight",()=>evaluate("game?.phase==='fight'"),45000);
  for (const [w,h] of [[568,320],[640,360],[915,412],[1024,768],[390,844],[320,568],[844,390]]) {
    await viewport(w,h);
    await pause(130);
    await evaluate("setPause(false)");
    if (h>w) {
      assert(await evaluate("rotateGate.open && paused && !canControlFight()"));
      await capture("rotate-"+w);
      continue;
    }
    assert(await evaluate("!rotateGate.open && !paused"));
    const results=await evaluate(`(()=>{
      const b=touchButtons.filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
      const a=canvas.parentNode.getBoundingClientRect();
      return [b.length,Math.min(...b.map(r=>Math.min(r.width,r.height))),a.width/a.height,
       b.every(r=>r.left>=-0.5 && r.top>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5),
       b.every(r=>b.every(t=>t===r||t.left>=r.right||t.right<=r.left||t.top>=r.bottom||t.bottom<=r.top))];
    })()`);
    console.log(w,h,results);
    assert(results[0]===11 && results[1]>=47.95 && Math.abs(results[2]-16/9)<.01 && results[3] && results[4]);
    if (w===568 || w===844 || w===390) await capture(w===568?"after-small":w===390?"after-portrait":"after");
  }
  async function send(type,...actions) {
    const points=await evaluate("("+((actions)=>actions.map((a,id)=>{
      const r=touchButtons.find(b=>b.dataset.action===a).getBoundingClientRect();
      return {id,x:r.x+r.width/2,y:r.y+r.height/2};
    })).toString()+")("+JSON.stringify(actions)+")");
    await cdp("Input.dispatchTouchEvent",{type,touchPoints:points});
  }
  await send("touchStart","left","punch","block");
  assert(await evaluate("['punch','block','left'].every(k=>pad.held.has(k))"));
  await send("touchMove","right","punch","block");
  await until("slide",()=>evaluate("pad.held.has('right')&&!pad.held.has('left')"));
  await send("touchCancel");
  assert(await evaluate("pad.held.size===0"));
  assert(await evaluate("game.fighters.every(f=>f.maxHp===1000) && game.practice.infinite"));
  for (const [w,h,mobile] of [[1440,900,false],[568,320,true],[844,390,true]]) {
    await viewport(w,h,mobile);
    await pause(150);
    await click(mobile?"battle-practice":"practice-open");
    await until("practice dialog",()=>evaluate("practiceDialog.open && paused"));
    assert(await evaluate("byId('practice-dialog-body').scrollWidth<=byId('practice-dialog-body').clientWidth+1 && byId('practice-resume').getBoundingClientRect().bottom<=innerHeight"));
    await capture("practice-"+w);
    if(mobile){
      await click("practice-data");
      assert(await evaluate("practiceFighters[0].offsetWidth>0 && byId('practice-total').offsetWidth>0"));
      await capture("practice-data-"+w);
      await click("practice-setup");
    }
    await click("practice-resume");
    await until("practice resumed",()=>evaluate("!paused && !practiceDialog.open"));
  }
  await click("battle-practice");
  await click("practice-reverse");
  await click("practice-heal");
  await evaluate("byId('practice-speed').value='50';byId('practice-speed').onchange({target:byId('practice-speed')});byId('practice-gap').value='540';byId('practice-gap').onchange({target:byId('practice-gap')})");
  await click("practice-data");
  await evaluate("practiceFighters[1].value=practiceFighters[0].value;practiceFighters[1].dispatchEvent(new Event('change'))");
  await click("practice-switch");
  await until("switch retains options",()=>evaluate("!paused && game.fighters[1].data.id===game.fighters[0].data.id && game.practice.autoHeal && game.practice.speed===50 && game.fighters[0].x-game.fighters[1].x===540"));
  await click("battle-practice");
  await click("practice-reverse");
  await click("practice-heal");
  await evaluate("byId('practice-speed').value='100';byId('practice-speed').dispatchEvent(new Event('change'));byId('practice-gap').value='78';byId('practice-gap').dispatchEvent(new Event('change'))");
  await click("practice-reset");
  await until("reset",()=>evaluate("!paused && game.fighters[1].x-game.fighters[0].x===78 && game.practice.speed===100"));
  await send("touchStart","power");await send("touchEnd");
  await until("rage",()=>evaluate("game.fighters[0].enraged && !game.fighters[0].action && !quickSkill.disabled"));
  await capture("rage");
  await send("touchStart","rage-skill");await send("touchEnd");
  await until("skill",()=>evaluate("Number.isFinite(game.fighters[0].teleportedAt)"));
  await until("recover",()=>evaluate("!game.fighters[0].action && !quickBlast.disabled"));
  assert(await evaluate("game.fighters[0].rage===100"));
  await click("battle-practice");
  await click("practice-infinite");
  await click("practice-resume");
  await until("normal rage",()=>evaluate("!paused && !game.practice.infinite"));
  await send("touchStart","rage-blast");await send("touchEnd");
  await until("blast",()=>evaluate("game.fighters[0].rage<=60"));
  await evaluate("window.dispatchEvent(new Event('orientationchange'))");
  assert(await evaluate("paused && !pad.held.size"));
  await click("battle-help");
  await evaluate("byId('reverse').click();byId('light').click()");
  assert(await evaluate("JSON.parse(localStorage.getItem(controlsKey)).reverse"));
  await capture("settings");
  await evaluate("byId('reset-touch').click();tahanoBack();tahanoBack()");
  assert(await evaluate("!paused && !options.reverse"));
  await evaluate("selectTouchMode('joystick')");
  const point=await evaluate("(()=>{const r=stick.getBoundingClientRect();return {x:r.right-10,y:r.top+r.height/2}})()");
  await cdp("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});
  assert(await evaluate("pad.held.has('right')"));
  await send("touchEnd");
  await evaluate("selectTouchMode('arrows')");
  await click("battle-home");
  await click("battle-home");
  await click("choose-practice");
  const rosterOk=await evaluate(`(()=>{
    const search=document.querySelector("#systems0 input"),filter=document.querySelector("#systems0 select");
    const visible=side=>document.querySelectorAll("#faces"+side+" label:not([hidden])").length;
    const total=visible(0),pick=selectedFighter(0);
    search.value="hoang cao minh";search.oninput();
    if(visible(0)!==1||visible(1)!==total||selectedFighter(0)!==pick)return false;
    filter.value="fantasy";filter.onchange();
    const random=document.querySelector("#systems0 .random-pick");
    if(visible(0)!==0 || !random.disabled)return false;
    search.value="";search.oninput();
    if(!visible(0)||visible(0)>=total)return false;
    filter.value="";filter.onchange();
    if(visible(0)!==total || selectedFighter(0)!==pick)return false;
    const other=selectedFighter(1);
    filter.value="fantasy";filter.onchange();
    random.click();
    const first=selectedFighter(0);
    random.click();
    const second=selectedFighter(0);
    filter.value="";filter.onchange();
    return first!==second && fighterSystem(ROSTER[first])==="fantasy" &&
      fighterSystem(ROSTER[second])==="fantasy" && other===selectedFighter(1);
  })()`);
  if(!rosterOk)throw Error("Roster search/filter failed");
  await evaluate("document.querySelector('#faces0 input[value=zephyr]').click()");
  await click("start");
  await until("Zephyr ready",()=>evaluate("game?.phase==='fight' && game.fighters[0].data.id==='zephyr'"),45000);
  await evaluate("game.fighters[0].rage=100");
  const tap=async action=>{await send("touchStart",action);await send("touchEnd")};
  await tap("power");
  await until("Zephyr transformed",()=>evaluate("game.fighters[0].enraged && !game.fighters[0].action"));
  await tap("jump");
  await until("first jump",()=>evaluate("game.fighters[0].y>202"));
  await tap("jump");
  await until("double jump above shadow threshold",()=>evaluate("game.fighters[0].airJumpUsed && game.fighters[0].y>308"));
  await until("landed",()=>evaluate("game.fighters[0].y===0"));
  await click("battle-home");
  await click("choose-practice");
  await evaluate("document.querySelector('#faces0 input[value=go]').click();document.querySelector('#faces1 input[value=minh]').click()");
  await click("start");
  await until("next match renders",()=>evaluate("game?.phase==='fight' && game.fighters.map(f=>f.data.id).join(',')==='go,minh'"),45000);
  await tap("jump");
  await until("Blackhole moves",()=>evaluate("game.fighters[0].y>50"));
  await capture("after-double-jump");
  await click("battle-home");
  await click("choose-frenzy");
  await click("start");
  await until("frenzy",()=>evaluate("game?.permanentRage && game.phase==='fight'"),45000);
  await capture("frenzy");
  assert(await evaluate("game.fighters[0].maxHp===1000"));
  if (!process.env.TAHANO_TEST_URL) {
    const before=await evaluate("currentBuild");
    staged="1234567890abcdef";
    await evaluate("checkedAt=-Infinity;checkTahanoVersion()");
    await pause(800);
    assert(await evaluate("screen==='battle' && currentBuild==='"+before+"'"));
    await click("battle-home");
    await until("updated on home",async()=>{try{return await evaluate("window.tahanoBack && currentBuild==='"+staged+"'")}catch{return false}});
    assert(await evaluate("!JSON.parse(localStorage.getItem(controlsKey)).reverse"));
  }
  assert.deepEqual(errors,[]);
  console.log("Mobile checks passed");
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{socket?.close();server.close();edge.kill();});
