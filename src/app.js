const byId = id => document.getElementById(id);
const canvas = byId("arena");
const ctx = canvas.getContext("2d");
// Keep combat coordinates independent of the backing store. Cap fill rate on mobile.
const arenaWidth=canvas.width, arenaHeight=canvas.height;
let arenaScale=1;
function resizeArena() {
  if (!canvas.clientWidth) return;
  const limit=touch.classList.contains("light") ? 1.5 : 2.5;
  const scale=Math.min(limit,Math.max(1,Math.round(canvas.getBoundingClientRect().width*(window.devicePixelRatio||1))/arenaWidth));
  if (scale===arenaScale) return;
  arenaScale=scale;
  canvas.width=Math.round(arenaWidth*scale);
  canvas.height=Math.round(arenaHeight*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.imageSmoothingQuality="medium";
}
const healthPickupArt = {uri:canvas.dataset.healthPickup};
const guide = byId("guide");
const practiceDialog = byId("practice-dialog");
const practiceTools = byId("practice-tools");
const practiceGuard = byId("practice-guard");
const practiceFighters = [byId("practice-fighter0"),byId("practice-fighter1")];
const practiceSwitch = byId("practice-switch");
const touch = byId("touch");
const dpad = byId("touch-dpad");
const stick = byId("touch-stick");
const touchMode = byId("touch-mode");
const touchSwitch = byId("touch-switch");
const keyboardLayout = byId("keyboard-layout");
const keyHints = document.querySelectorAll("kbd[data-key]");
const pageHome = byId("page-home");
const towerNext = byId("tower-next");
const towerRestart = byId("tower-restart");
const towerReturn = byId("tower-return");
const touchButtons = [...touch.querySelectorAll("button[data-action]")];
const powerButton = touch.querySelector('[data-action="power"]');
const playerInputs = [0,1].map(()=>({pad:blankPad(),heldInputs:new Map(),directions:new Map()}));
const {pad,heldInputs}=playerInputs[0];
const touchPointers = new Map();
const touchModeKey = "tahano.touch-movement";
const keyboardLayoutKey = "tahano.keyboard-layout";
const battleHud = document.querySelector(".hud");
const screens = ["home", "setup", "battle"];
const arrowKeys = {ArrowLeft:"left",ArrowRight:"right",ArrowUp:"high",ArrowDown:"crouch"};
const commonKeys = {...arrowKeys,Space:"jump"};
const combatKeys = {
  qwer:{punch:"Q", kick:"W", block:"E", power:"R"},
  awsd:{punch:"A", kick:"W", block:"S", power:"D"},
};
const offlineLayouts = {
  mixed:{gamepads:1,keyboards:["standard"],hint:"Bấm Enter trên bàn phím và A / ✕ trên tay cầm để nhận chỗ."},
  controllers:{gamepads:2,keyboards:[],hint:"Kết nối hai tay cầm, rồi bấm A / ✕ trên từng tay cầm để nhận chỗ."},
  keyboards:{gamepads:0,keyboards:["left","right"],hint:"Cắm bàn phím ngoài. Một người bấm Space để chọn WASD, người kia bấm Enter để chọn cụm phím hướng."},
};
const offlineKeys = {
  left:{KeyA:"left",KeyD:"right",KeyW:"high",KeyS:"crouch",Space:"jump",KeyF:"punch",KeyG:"kick",KeyH:"block",KeyR:"power"},
  right:{...arrowKeys,Enter:"jump",NumpadEnter:"jump",KeyJ:"punch",KeyK:"kick",KeyL:"block",KeyI:"power",
    Numpad0:"jump",Numpad1:"punch",Numpad2:"kick",Numpad3:"block",Numpad5:"power"},
};
const offlineSettings=byId("offline-settings");
let offlinePlayers=[null,null];
let inputs;
const hud = [0, 1].map(i => Object.fromEntries(
  ["name","hp","rage","rage-meter","guard","form","score","vital"].map(id => [id,byId(id+i)])
));
function setAvatar(img,id) {
  const uri=ASSETS.fighters[id].face;
  if(img.getAttribute("src")!==uri) img.src=uri;
  img.dataset.grade=ROSTER[id].grade;
}
const elementDescriptions={
  boreas:{
    skill:"Khi Nộ, đấm hoặc đá trúng làm địch giảm 35% tốc chạy và 15% tốc đánh trong 2500 ms.",
    blast:"Phóng thương băng tầm 570 px, gây 42 + 5% máu tối đa. Nếu mục tiêu còn lạnh, thay hiệu ứng làm chậm bằng đóng băng 1250 ms."
  },
  vesper:{
    skill:"Khi Nộ, đấm hoặc đá trúng tẩm độc trong 5 giây. Mỗi liều rút 5 HP trên mỗi 1000 HP tối đa mỗi giây, tối đa 3 liều.",
    blast:"Ném bình thuốc tầm 490 px gây 38 sát thương. Trúng đích sẽ kích nổ toàn bộ độc, cộng 16 sát thương mỗi liều."
  },
  aria:{
    skill:"Khi Nộ, trên 50% máu được 18% hút máu. Từ 50% trở xuống, đổi sang tăng 30% tốc đánh và 20% tốc chạy.",
    blast:"Phóng trái tim tầm 560 px gây 48 sát thương. Khi tung chiêu trên nửa máu, đánh trúng hồi 8% máu tối đa. Nếu không, gây thêm 18% máu đã mất của địch."
  },
  dat:{
    skill:"Đánh 3 nhịp quanh mình trong 215 px, gây 10/12/16 sát thương sát mặt đất. Nhịp cuối gây choáng 650 ms. Mỗi lần trúng tích 1 nhịp trong 4 giây, tối đa 3.",
    blast:"Đánh 2 hợp âm dọc mặt đất về phía trước trong 480 px. Hợp âm đầu gây 20, hợp âm sau gây 30 + 6% máu tối đa. Tiêu hết nhịp, mỗi nhịp thêm 10 sát thương cho hợp âm sau. Đủ 3 nhịp sẽ hất tung."
  },
  manhhung:{
    skill:"Khi Nộ, giảm 20% sát thương và phản 25% sát thương trực tiếp thực nhận. Bị đánh hoặc đỡ tích 1 Động năng, đỡ chuẩn tích 2. Tối đa 5 điểm, mỗi điểm tăng 5% sát thương thường và giảm 10% lực đẩy.",
    blast:"Sút bóng xoáy tầm 620 px. Bóng trượt bật lại một lần. Gây 45 + 8% máu tối đa. Tiêu hết Động năng, mỗi điểm thêm 10 sát thương và 60 px/s tốc bóng. Đủ 5 điểm gây choáng 1 giây."
  },
  huongly:{
    skill:"Nộ bắt đầu với 20 ngân sách. Đấm +10, đá +15, đỡ +5, mỗi giây +3. Mốc 20/40/60/80 lần lượt thêm 15% tốc đánh, 15% di chuyển, 15% hút máu và 20% sát thương thường.",
    blast:"5 nốt × 8 và sóng âm 25 + 5% máu tối đa, tầm 650 px. Tiêu hết ngân sách, mỗi 10 điểm thêm 4 sát thương. Đủ 100, sóng trúng hồi 10% HP tối đa và choáng 1500 ms."
  },
  thuhien:{
    skill:"Khi Nộ, giao nhiệm vụ mỗi 3 giây. Trễ mất 10 + 2% HP tối đa, giảm 10% tốc chạy, 10% tốc đánh và 5% sát thương mỗi lần, tối đa 3. Đạt giảm một lần trễ.",
    blast:"Đóng dấu sau 450 ms trong tầm 600 px. Gây 40 + 5% HP tối đa, cộng 25 + 2% mỗi lần trễ rồi xóa tích lũy. Trễ 2/3 lần choáng 1000/1500 ms. Đủ 3 trừ thêm 20 Nộ."
  },
  raika:{
    skill:"Khi Nộ, mỗi đòn thường trúng đích tích 1 điện, tối đa 4. Mỗi điện tăng 5% tốc độ đánh.",
    blast:"Khóa vị trí địch trong tầm 500 px. Sau 500 ms, sét đánh trong bán kính 85 px gây 36 sát thương cộng 10 mỗi điện. Tiêu hết điện, đủ 4 điện sẽ gây choáng."
  },
  lumen:{
    skill:"Khi Nộ, mỗi lần đỡ thành công phản lại 6 sát thương và tích 1 lăng kính, tối đa 3.",
    blast:"Sau 400 ms, bắn tia sáng ngang tầm 440 px gây 35 sát thương. Tiêu hết lăng kính, mỗi chiếc tăng 10 sát thương và hồi 8 máu nếu đánh trúng."
  },
  noctis:{
    skill:"Khi Nộ, đòn thường gây thêm 30% sát thương khi đánh sau lưng hoặc trong 2 giây sau khi dùng Song Trùng vượt qua đối thủ.",
    blast:"Để lại phân thân, biến mất rồi dịch chuyển tối đa 380 px về phía sau địch. Noctis chém cận chiến, phân thân đánh ngã tại vị trí đã khóa. Mỗi đòn gây 25 sát thương."
  },

  titan:{
    skill:"Khi Nộ, giảm 30% sát thương và 60% lực đẩy. Mỗi đòn trực tiếp nhận vào tích 1 đá, tăng 5% sát thương đòn thường. Đủ 5 đá, đòn thường kế tiếp tiêu hết đá, gây thêm 25 sát thương và đánh ngã.",
    blast:"Sau 500 ms, ba trụ đá lần lượt trồi lên ở 100, 230 và 360 px, gây 15/20/30 sát thương. Hai trụ đầu đẩy địch, trụ cuối hất tung và gây thêm 5% máu tối đa."
  },
  sylvia:{
    skill:"Khi Nộ, đòn thường gieo tối đa 5 hạt. Mỗi hạt rút 4 HP trên mỗi 1000 HP tối đa mỗi giây trong 8 giây, hồi cho Sylvia 50% sát thương thực gây ra. Đủ 5 hạt, địch đi chậm 20%. Hết Nộ, hạt biến mất.",
    blast:"Gieo vườn dưới chân địch trong tầm 450 px. Sau 400 ms, mỗi hạt trong vùng nổ gây 8 sát thương và trói 250 ms. Vườn bán kính 180 px làm chậm 35%, gây 8 sát thương mỗi giây trong 6 giây hoặc đến khi hết Nộ."
  },
  zephyr:{
    skill:"Khi Nộ, di chuyển nhanh hơn 25%, đá trên không mạnh hơn 20%. Mỗi lần trên không, nhảy thêm một lần (3 Nộ) và nhấn đúp trái hoặc phải để lướt 180 px một lần (5 Nộ).",
    blast:"Lướt tối đa 350 px, đá hất tung gây 15 sát thương, nối ba nhát gió mỗi nhát 10 sát thương rồi đạp xuống gây 25 + 5% máu tối đa."
  }
};
let screen = "home";
let game = null;
let paused = false;
let mode = "duel";
const towerProgress = Object.fromEntries(Object.entries(TOWER_CAMPAIGNS).map(([key,campaign])=>[key,{best:0,checkpoint:null}]));
let towerFight = null;
let offlineMatch = null;
let resumePracticeOnClose = false;
const practiceNumber = new Intl.NumberFormat("vi-VN",{maximumFractionDigits:0});
let stickBounds;
let lastTouchSwitch = -Infinity;
let arena = ASSETS.stages[0];
let artwork = false;
let dtCarry = 0;
let last = performance.now();
let shout = 0;
let audio;
let sfxMix;
let soundEnabled = true;
let soundUnlocked = false;
const sounds = new Map();
const music = new Audio();
music.loop = true;
music.volume = .26;
let musicScene;

function musicForScreen() {
  return screen === "battle" && game?.phase !== "matchEnd" ? "battle" : "menu";
}
function syncMusic() {
  const scene = musicForScreen();
  if (!soundEnabled || !soundUnlocked || document.hidden || (scene === "battle" && paused)) {
    music.pause();
    return;
  }
  if (musicScene !== scene) {
    musicScene = scene;
    music.src = ASSETS.music[scene];
    music.play().catch(()=>{});
  } else if (music.paused) music.play().catch(()=>{});
}
function unlockSound() {
  if (!soundEnabled || soundUnlocked) return;
  soundUnlocked = true;
  syncMusic();
  // Open the effects channel during the same user gesture as the music.
  if (window.AudioContext) {
    try {
      audio = new AudioContext();
      sfxMix = audio.createGain();
      sfxMix.connect(audio.createDynamicsCompressor()).connect(audio.destination);
      audio.resume().catch(()=>{});
      for (const name of (touchScreen.matches ? ["menu"] : Object.keys(ASSETS.sounds))) loadSound(name).catch(()=>{});
    } catch { audio=null; }
  }
}
document.addEventListener("pointerup",unlockSound);
document.addEventListener("keydown",unlockSound);
document.addEventListener("visibilitychange",syncMusic);

function loadSound(name) {
  if (!sounds.has(name)) {
    const sample=fetch(ASSETS.sounds[name]).then(response=>response.arrayBuffer())
      .then(buffer=>audio.decodeAudioData(buffer)).catch(error=>{
        sounds.delete(name);
        throw error;
      });
    sounds.set(name,sample);
  }
  return sounds.get(name);
}
// Short, independently triggered instrument hits share the combat effects bus.
function instrumentHit(name) {
  const drum=name==="drum-pad";
  const notes=drum ? [175] : name==="piano-key" ? [330] : [330,415,494];
  const start=audio.currentTime, duration=drum ? .16 : .54;
  for (const frequency of notes) {
    for (const partial of [1,2,3]) {
      const osc=audio.createOscillator(), envelope=audio.createGain();
      osc.frequency.value=frequency*partial;
      if (drum) osc.frequency.exponentialRampToValueAtTime(51*partial,start+.09);
      const level=(drum ? .38 : .17)/(partial*partial*Math.sqrt(notes.length));
      envelope.gain.setValueAtTime(0,start);
      envelope.gain.linearRampToValueAtTime(level,start+.004);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(envelope).connect(sfxMix);
      osc.start(start);
      osc.stop(start+duration);
    }
  }
}
function playSound(name, x=480) {
  if (!soundEnabled || !audio || document.hidden) return;
  if (name==="drum-pad" || name==="piano-key" || name==="piano-chord") return instrumentHit(name);
  if (!ASSETS.sounds[name]) return;
  try {
    const unlocked = audio.state === "suspended" ? audio.resume() : Promise.resolve();
    Promise.all([unlocked,loadSound(name)]).then(([,buffer])=>{
      if (!soundEnabled || document.hidden) return;
      const sound=audio.createBufferSource(), volume=audio.createGain();
      sound.buffer=buffer;
      volume.gain.value=name==="fight" || name==="ko" ? .36 : .4;
      sound.connect(volume);
      if (audio.createStereoPanner) {
        const pan=audio.createStereoPanner();
        pan.pan.value=clamp((x-480)/640,-.65,.65);
        volume.connect(pan).connect(sfxMix);
      } else volume.connect(sfxMix);
      sound.start();
    }).catch(()=>{});
  } catch { /* Playback can be unavailable when the browser blocks audio. */ }
}

const soundButton = byId("sound-toggle");
const battleSound = byId("battle-sound");
soundButton.onclick = battleSound.onclick = event => {
  soundEnabled = !soundEnabled;
  for (const button of [soundButton,battleSound]) button.setAttribute("aria-pressed",String(soundEnabled));
  if (soundEnabled) unlockSound();
  if (sfxMix) sfxMix.gain.value = Number(soundEnabled);
  syncMusic();
  if (soundEnabled) playSound("menu");
  if (event.detail && event.currentTarget === battleSound && !paused) canvas.focus({preventScroll:true});
};

function selectedFighter(side) {
  return document.querySelector(`input[name="fighter${side}"]:checked`).value;
}
const fighterSystems = {real:"Nhân Vật Đời Thật", fantasy:"Nhân Vật Kỳ Ảo"};
const fighterSystem = profile => profile.system ?? "real";
function searchKey(name) {
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim().replace(/\s+/g," ");
}
const resetFilters=[];
function updateFighterPick(side) {
  showFighter(side);
  if(side===0 && net?.phase==="lobby") sendPick(net);
  if (screen==="setup") warmSelection();
}
function rageBoostText({movement,attack,leech}) {
  return `+${combatPoints(movement*100)}% tốc độ di chuyển, +${combatPoints(attack*100)}% tốc độ đánh và ${combatPoints(leech*100)}% hút máu đến khi hết Nộ.`;
}
function rageWardText({full,empty}) {
  return `Làm chậm đòn đánh của đối thủ từ ${combatPoints(full*100)}% khi thanh Nộ đầy đến ${combatPoints(empty*100)}% ngay trước khi hết Nộ.`;
}
function meowText({totalFraction,duration,limit}) {
  return `Khi Nộ, mỗi đòn trúng gây thêm ${totalFraction*100}% máu tối đa trong tối đa ${duration/1000} giây. Tối đa ${limit} vết mỗi lần Nộ. Vết cào biến mất khi hết Nộ.`;
}
function waterPunchText({range,cost}) {
  return `Khi Nộ, đòn đấm chuyển thành chưởng nước tầm ${range} px. Mỗi chưởng tốn ${cost} Nộ. Chưởng trừ máu và đánh ngã đối thủ khi kết liễu.`;
}
function recoveryText({interval,heal,missingHpFraction}) {
  return `Cứ ${interval/1000} giây, hồi ${heal} HP + ${combatPoints(missingHpFraction*100)}% máu đã mất ở cả hai dạng.`;
}
function showFighter(side) {
  const id=selectedFighter(side);
  const profile=ROSTER[id], art=ASSETS.fighters[id];
  const panel=byId("fighter-card"+side);
  const image=document.createElement("img");
  image.alt="";
  image.loading="lazy";
  image.onload=()=>{
    if (!image.isConnected) return;
    const portrait=lightFighter(image,0,0,image.naturalWidth,image.naturalHeight);
    portrait.setAttribute("aria-hidden","true");
    image.replaceWith(portrait);
  };
  image.src=art.portrait;
  const details=document.createElement("div");
  const title=document.createElement("h3");
  title.textContent=profile.name;
  const stats=document.createElement("dl");
  const percent=(fraction,health="máu tối đa")=>`${combatPoints(fraction*100)}% ${health}`;
  const time=ms=>ms%1000 ? `${ms} ms` : `${ms/1000} giây`;
  function special(action) {
    if (elementDescriptions[id]) return profile[action]+" · "+elementDescriptions[id][action];
    if (profile.healingZone && action==="blast") {
      const {radius,duration,interval,enemyDamageScale,heal,maxHpFraction}=profile.healingZone;
      const bars=[1,3,5,7,10];
      const amounts=bars.map(n=>combatPoints(heal+n*100*maxHpFraction));
      return `${profile.blast} · Vùng bán kính ${radius} px trong ${time(duration)} hoặc đến khi hết Nộ. Mỗi ${time(interval)} trong vùng, hồi ${amounts.join("/")} HP tương ứng với ${bars.join("/")} thanh máu. Cả hai giữ ít nhất 1 HP trong vùng và đối thủ gây ít hơn ${combatPoints((1-enemyDamageScale)*100)}% sát thương khi ở trong vùng.`;
    }
    if (profile.fire) {
      const {radius,damage,maxHpFraction,interval,burst}=profile.fire;
      return action==="skill" ?
        `${profile.skill} · Vòng lửa bán kính ${radius} px gây ${damage} + ${percent(maxHpFraction)} mỗi ${time(interval)} tiếp xúc. Chống ngã khi vòng lửa đang cháy` :
        `${profile.blast} · Cần Lửa địa ngục. Mở rộng bán kính lên ${burst.radius} px rồi giải phóng sau ${time(burst.delay)}, gây ${burst.damage} + ${percent(burst.maxHpFraction)} trong vùng`;
    }
    if (profile.teleport && action==="skill") {
      const {vanish,duration,boost,retreatRange}=profile.teleport;
      if (retreatRange) {
        return `${profile.skill} · Tới điểm xa đối thủ nhất có thể, tối đa ${retreatRange} px. Tăng ${combatPoints(boost*100)}% tốc độ đánh và di chuyển đến khi hết Nộ`;
      }
      return `${profile.skill} · Biến mất ${time(vanish)}, xuất hiện ở một vị trí ngẫu nhiên sau lưng đối thủ và tăng ${combatPoints(boost*100)}% tốc độ đánh, di chuyển trong ${time(duration)}`;
    }
    if (profile.balance && action==="skill") {
      const {cost,damage,speed,leech}=profile.balance;
      return `${profile.skill} · Bật/tắt khi Nộ · ${cost} Nộ mỗi đòn · +${percent(damage,"sát thương")}, +${percent(speed,"tốc độ đánh")}, ${percent(leech,"hút máu")}`;
    }
    if (profile.spirits && action==="blast") {
      const {duration,damage,leech}=profile.spirits;
      return `${profile.blast} · Gọi hai tinh linh trong ${duration/1000} giây · Mỗi đòn trúng nhận ngẫu nhiên Dứa +${percent(damage,"sát thương")} hoặc Dâu +${percent(leech,"hút máu")}`;
    }
    if (profile.copyBlast && action==="skill") {
      return `${profile.skill} · Dùng kỹ năng 2 của đối phương với 50% sát thương`;
    }
    if (profile.assists && action==="blast") {
      const allies=profile.assists.map(id=>ROSTER[id].name.split(" ").at(-1));
      return `${profile.blast} · Gọi ngẫu nhiên ${allies.slice(0,-1).join(", ")} hoặc ${allies.at(-1)} trong 5 giây · 50% sát thương`;
    }
    const shots=profile.projectiles?.[action]?.shots;
    const name=profile[action];
    const move=profile.specials?.[action];
    if (move?.rush && profile.meow) {
      const [hit]=move.hits;
      return `${name} · Lao tới trong ${move.rush.range} px, cào ${move.hits.length} lần. Mỗi cú gây ${hit.damage} + ${percent(hit.maxHpFraction)}. Khi đủ ${profile.meow.limit} vết Meow cơ bản, các cú cào còn lại có thể tạo tối đa ${profile.meow.limit} vết bổ sung.`;
    }
    if (move?.hits) {
      const damage=move.hits.map(hit=>hit.damage).join("/");
      const bonuses=move.hits.flatMap((hit,index)=>hit.maxHpFraction ?
        [`đòn ${index+1} thêm ${percent(hit.maxHpFraction)}`] : []);
      return [`${name} · ${move.description}`,`${damage} sát thương`,...bonuses].join(" · ");
    }
    if (move) {
      const damage=move.missingHpFraction ? percent(move.missingHpFraction,"máu đã mất") : percent(move.maxHpFraction);
      const notes=[
        move.charge && `Tụ lực ${time(move.charge)}`,
        action==="blast" && profile.teleport && `+${percent(profile.teleport.comboDamage,"sát thương")} nếu kích hoạt trong ${time(profile.teleport.comboWindow)} sau khi xuất hiện`,
        move.stun && `Choáng ${time(move.stun)}`,
        move.reaction==="knockdown" && (move.melee ? "Nhảy đá, đánh bật ngã và đẩy lùi rất xa" : "Gây bất tỉnh"),
        move.push && !move.melee && (action==="blast" ? "Đẩy lùi xa hơn" : "Đẩy lùi"),
      ].filter(Boolean);
      return [`${name} · ${profile.damage[action]} + ${damage}`,...notes].join(" · ");
    }
    if (!shots) return profile.fixedSpecialDamage ? `${name} · ${profile.damage[action]} sát thương` : name;
    if (shots.length===1) {
      const [{damage,maxHpFraction,missingHpFraction,stun,weaken}]=shots;
      const stunText=stun ? ` · Choáng ${time(stun)}` : "";
      const weakenText=weaken ? ` · Giảm ${percent(weaken.movement,"tốc độ di chuyển")}, ${percent(weaken.attack,"tốc độ đánh")} và ${percent(weaken.damage,"sát thương")} của đối thủ trong ${time(weaken.duration)}` : "";
      const bonus=missingHpFraction ? percent(missingHpFraction,"máu đã mất của đối thủ") : maxHpFraction ? percent(maxHpFraction) : "";
      return `${name} · ${damage}${bonus ? ` + ${bonus}` : " sát thương"}${stunText}${weakenText}`;
    }
    const bonuses=new Map();
    shots.forEach(({maxHpFraction},index)=>{
      if (maxHpFraction) bonuses.set(maxHpFraction,[...(bonuses.get(maxHpFraction) ?? []),index+1]);
    });
    const details=[...bonuses].map(([fraction,notes])=>`Nốt ${notes.join(", ")} +${percent(fraction)}`);
    return [`${name} · ${shots.map(shot=>shot.damage).join("/")} sát thương`,...details].join(". ");
  }
  let blast=special("blast");
  if (profile.blastDot) {
    const {fraction,interval,duration}=profile.blastDot;
    blast+=` + ${percent(fraction)} mỗi ${time(interval)} trong ${time(duration)}`;
  }
  for (const [label, value] of [
    ["Sát thương", `Đấm ${profile.damage.punch} · Đá ${profile.damage.kick}`],
    elementDescriptions[id] && hasRagePassive(profile) ? ["Nội tại",special("skill")] :
      profile.recovery ? ["Nội tại", `${profile.skill} · ${recoveryText(profile.recovery)}`] :
      profile.meow ? ["Nội tại", `${profile.skill} · ${meowText(profile.meow)}`] :
      profile.rageWard ? ["Nội tại", `${profile.skill} · ${rageWardText(profile.rageWard)}`] :
      profile.rageBoost ? ["Nội tại", `${profile.skill} · Khi Nộ Khí, ${rageBoostText(profile.rageBoost)}`] :
      profile.rageNormalMultiplier ? ["Nội tại", `${profile.skill} · Khi Nộ Khí, đấm, đá và vật gây gấp ${profile.rageNormalMultiplier} lần sát thương`] :
      profile.punchPassive && !hasPassiveBlast(profile) ? ["Nội tại", `${profile.skill} · Khi Nộ Khí, đấm chuyển thành đánh bóng tầm xa và tăng ${profile.punchPassive.bonus*100}% sát thương`] :
      ["Đặc biệt 1", special("skill")],
    hasPassiveBlast(profile) ? ["Nội tại",`${profile.blast} · ${waterPunchText(profile.punchPassive)}`] : ["Đặc biệt 2", blast]
  ]) {
    const item=document.createElement("div");
    const term=document.createElement("dt"), definition=document.createElement("dd");
    term.textContent=label;
    definition.textContent=value;
    item.append(term,definition);
    stats.append(item);
  }
  details.append(title,stats);
  panel.replaceChildren(image,details);
  const slot=byId("lineup"+side);
  slot.textContent=profile.name;
  slot.onclick=()=>byId("roster"+side).scrollIntoView({block:"start"});
}
for (let side=0;side<2;side++) {
  const picker=byId("faces"+side);
  const systems=byId("systems"+side);
  const roster=Object.entries(ROSTER);
  const defaultId=roster[side][0];
  const search=document.createElement("input");
  search.type="search";
  search.placeholder="Tìm võ sĩ";
  search.setAttribute("aria-label","Tìm võ sĩ theo tên");
  search.autocomplete="off";
  search.maxLength=60;
  search.onkeydown=event=>{
    if(event.key==="Enter"){
      event.preventDefault();
      search.blur();
    }
    event.stopPropagation();
  };
  const filter=document.createElement("select");
  filter.setAttribute("aria-label","Lọc theo hệ nhân vật");
  filter.add(new Option("Tất cả",""));
  const randomPick=document.createElement("button");
  randomPick.type="button";
  randomPick.className="random-pick";
  randomPick.title="Chọn ngẫu nhiên trong kết quả hiện tại";
  randomPick.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true" width="18" height="18"><path fill="currentColor" fill-rule="evenodd" d="M2 1h12v1h1v12h-1v1H2v-1H1V2h1zM3 3v3h3V3zm7 0v3h3V3zM7 7v2h2V7zm-4 3v3h3v-3zm7 0v3h3v-3z"/></svg><span>Ngẫu nhiên</span>';
  randomPick.setAttribute("aria-label","Chọn võ sĩ ngẫu nhiên");
  filter.add(new Option("Đã sở hữu","owned"));
  filter.add(new Option("Chưa sở hữu","locked"));
  systems.append(search,filter,randomPick);
  const choices=document.createElement("div");
  choices.className="face-options";
  choices.style.setProperty("--fighter-count",roster.length);
  const status=document.createElement("small");
  status.setAttribute("role","status");
  picker.append(choices,status);
  for (const [system,label] of Object.entries(fighterSystems)) {
    const members=roster.filter(([,profile])=>fighterSystem(profile)===system);
    if(!members.length) continue;
    filter.add(new Option(label.replace("Nhân Vật ",""),system));
    const options=document.createElement("optgroup");
    options.label=label;
    practiceFighters[side].append(options);
    for (const [id,profile] of members) {
      options.append(new Option(profile.name,id));
      const entry=document.createElement("label");
      const input=document.createElement("input");
      input.type="radio"; input.name="fighter"+side; input.value=id; input.checked=id===defaultId;
      input.setAttribute("aria-label",profile.name);
      input.onchange=()=>{refresh();updateFighterPick(side)};
      const face=document.createElement("img");
      face.loading="lazy";
      setAvatar(face,id);
      face.alt="";
      face.width=72; face.height=72;
      entry.title=profile.name;
      entry.dataset.system=system;
      entry.dataset.key=searchKey(profile.name);
      entry.append(input,face);
      entry.addEventListener("click",event=>{
        if(permitted(id,side)||net||clubBusy)return;
        event.preventDefault();
        showClub("store");
        fighterPanel(id);
      });
      choices.append(entry);
    }
  }
  // Filtering never changes a player's pick or sends a network event.
  function refresh(){
    const query=searchKey(search.value);
    let count=0,available=0;
    const checked=choices.querySelector("input:checked");
    if(checked && !permitted(checked.value,side))choices.querySelector('input[value="nam"]').checked=true;
    for(const entry of choices.children){
      const input=entry.firstElementChild,locked=!permitted(input.value,side);
      const owned=ownedIds().includes(input.value),key=filter.value;
      entry.hidden=(key==="owned"?!owned:key==="locked"?owned:key&&key!==entry.dataset.system)||!entry.dataset.key.includes(query);
      entry.classList.toggle("trial",mode==="online"&&!owned);
      entry.dataset.trial=trialLeft(player,input.value)+"/3";
      entry.classList.toggle("needs-unlock",locked);
      entry.title=ROSTER[input.value].name+(mode==="online"&&!owned?" · Lượt thử "+entry.dataset.trial:locked?" · Mở trong Cửa hàng":"");
      input.disabled=entry.hidden||locked;
      if(!entry.hidden) count++;
      if(!input.disabled)available++;
    }
    randomPick.disabled=!available;
    choices.hidden=!count;
    status.hidden=!query && !filter.value && !restrictedPick(side);
    status.textContent=count ? count+" võ sĩ" : "Không tìm thấy võ sĩ. Thử tên hoặc hệ khác.";
    if(restrictedPick(side)&&count)status.textContent=!player?"Chơi thử màn 1 · Đăng nhập để mở khóa tính năng":mode==="online"?"Mỗi võ sĩ chưa có được thử 3 trận · "+available+" có thể chọn":available+"/"+count+" đã có · Mở thêm ở Cửa hàng";
    if(choices.querySelector("input:checked").disabled) status.textContent+=" · Đã chọn "+ROSTER[selectedFighter(side)].name;
  }
  randomPick.onclick=()=>{
    const available=[...choices.querySelectorAll("input:enabled")];
    const pool=available.length>1 ? available.filter(input=>!input.checked) : available;
    pool[Math.floor(Math.random()*pool.length)]?.click();
  };
  search.oninput=filter.onchange=refresh;
  resetFilters.push(()=>{search.value=filter.value="";refresh()});
  refresh();
  updateFighterPick(side);
}

function show(name) {
  if (name!=="battle" && net && !(name==="setup"&&net.phase==="lobby")) leaveOnline("",false,true);
  const from = screen;
  screen = name;
  if (name==="setup") {resetFilters.forEach(reset=>reset());updateFighterPick(0);updateFighterPick(1);warmSelection();}
  if (name==="home") window.checkTahanoVersion?.();
  screens.forEach(id => { byId(id).hidden = id !== name; });
  if (name === "home") pageHome.setAttribute("aria-current","page");
  else pageHome.removeAttribute("aria-current");
  if (name !== "battle") {
    game = null;
    towerFight = null;
    offlineMatch = null;
    clearPad();
    if (name==="setup" && mode==="story") renderRoots();
    if (name==="setup" && TOWER_CAMPAIGNS[mode]) renderTowerSetup();
    if (name==="setup") updateOfflineSetup();
  }
  syncMusic();
  if (from !== name) {
    const focus = name==="setup" && mode==="online" ? byId("net-host") : name === "setup" ? document.querySelector(mode==="offline" ? 'input[name="offline-controls"]:checked' : 'input[name="fighter0"]:checked') :
      byId(name === "home" ? "choose" : "arena");
    focus.focus({preventScroll:name === "battle" || mode==="online"});
    if(name==="setup" && mode==="online") document.querySelector(".setup-grid").scrollTop=0;
  }
}
function clearPad() {
  suppressGamepadInput();
  const captured = [...touchPointers.keys()];
  if(net?.queue)net.queue.length=0;
  touchPointers.clear();
  for (const {pad,heldInputs,directions} of playerInputs) {
    heldInputs.clear();
    pad.held.clear();
    clearInputEdges(pad);
    directions.clear();
  }
  for (const fighter of net||game?.proof ? [] : game?.fighters ?? []) {
    fighter.pending = blankPad();
    fighter.powerAt = null;
    fighter.chainDirections.length = 0;
  }
  resetStick();
  for (const pointer of captured) {
    if (touch.hasPointerCapture(pointer)) touch.releasePointerCapture(pointer);
  }
  updateTouchButtons();
}
function clearInputEdges(pad) {
  pad.tap.clear();
  pad.chainInputs.length=0;
  pad.dash=0;
}
function press(action,{pad,directions}) {
  if (pad.held.has(action)) return;
  if(net?.queue && pad.tap.has(action)) bufferOnline(net);
  pad.held.add(action);
  pad.tap.add(action);
  if (action === "punch" || action === "kick") pad.chainInputs.push({action,held:new Set(pad.held)});
  else if (isChainDirection(action)) pad.chainInputs.push({action});
  if (action === "power" || action === "high" || action === "crouch") {
    // Capture overlapping presses before either input can be released between ticks.
    const special = rageChord(pad);
    if (special) pad.tap.add("rage-"+special);
  }
  if (action !== "left" && action !== "right") return;
  const now = performance.now();
  if (now - (directions.get(action) ?? -999) <= 255) pad.dash = action === "left" ? -1 : 1;
  directions.set(action, now);
}
function fillChainGuide() {
  const labels={F:"Tiến",B:"Lùi",U:"Lên",D:"Xuống",P:"Đấm",K:"Đá"};
  const showStep = step => [...step.token].map(key=>labels[key]).join(" + ");
  const guide = byId("chain-guide");
  for (const [level,label] of ["Cơ bản","Trung cấp","Nâng cao"].entries()) {
    const details=document.createElement("details");
    details.open=level===0;
    const title=document.createElement("summary");
    title.textContent=label;
    const entries=document.createElement("dl");
    entries.className="keys";
    for (const route of CHAIN_RECIPES.filter(item=>item.level===level)) {
      const entry=document.createElement("div");
      const name=document.createElement("dt");
      const buttons=document.createElement("dd");
      name.textContent=route.name;
      buttons.textContent=route.steps.flatMap(step=>step.motion ? [labels[step.motion],showStep(step)] : [showStep(step)]).join(" → ");
      entry.append(name,buttons);
      entries.append(entry);
    }
    details.append(title,entries);
    guide.append(details);
  }
}
fillChainGuide();
function updateTouchButtons() {
  for (const button of touchButtons) button.classList.toggle("held",pad.held.has(button.dataset.action));
}
function setInput(source, actions = [], side=0) {
  const input=playerInputs[side];
  const {pad,heldInputs}=input;
  const previous = heldInputs.get(source) ?? [];
  if (previous.length === actions.length && previous.every((action,i) => action === actions[i])) return;
  if (actions.length) heldInputs.set(source,actions);
  else heldInputs.delete(source);
  for (const action of previous) {
    if (!actions.includes(action) && ![...heldInputs.values()].some(keys => keys.includes(action))) pad.held.delete(action);
  }
  for (const action of actions) {
    if (!previous.includes(action)) press(action,input);
  }
  if (side===0 && !offlineMatch) updateTouchButtons();
}
function resetStick() {
  stickBounds = undefined;
  stick.classList.remove("active");
  stick.style.removeProperty("--stick-x");
  stick.style.removeProperty("--stick-y");
}
function moveStick(event) {
  const box = stickBounds ??= stick.getBoundingClientRect();
  const r = box.width * .29;
  const dx = event.clientX - box.left - box.width / 2;
  const dy = event.clientY - box.top - box.height / 2;
  const scale = Math.min(1,r / (Math.hypot(dx,dy) || 1));
  const x = dx * scale;
  const y = dy * scale;
  stick.style.setProperty("--stick-x",x + "px");
  stick.style.setProperty("--stick-y",y + "px");
  const previous = heldInputs.get(event.pointerId) ?? [];
  const directions = [["left",-x],["right",x],["high",-y],["crouch",y]];
  const actions = directions.filter(([action,distance]) => distance > r * (previous.includes(action) ? .22 : .32));
  setInput(event.pointerId,actions.map(([action]) => action));
}
function selectTouchMode(mode) {
  clearPad();
  const joystick = mode === "joystick";
  dpad.hidden = joystick;
  byId("touch-stick-slot").hidden = !joystick;
  touchMode.value = joystick ? "joystick" : "arrows";
  labelButton(touchSwitch,joystick ? "Dùng phím hướng" : "Dùng joystick");
  touchSwitch.setAttribute("aria-pressed",String(joystick));
  try { localStorage.setItem(touchModeKey,touchMode.value); } catch {}
}
function selectKeyboardLayout(layout) {
  const selected = layout === "awsd" ? "awsd" : "qwer";
  const keys = combatKeys[selected];
  clearPad();
  inputs = {...commonKeys};
  for (const [action,key] of Object.entries(keys)) inputs["Key"+key] = action;
  keyboardLayout.value = selected;
  for (const hint of keyHints) hint.textContent = keys[hint.dataset.key];
  try { localStorage.setItem(keyboardLayoutKey,selected); } catch {}
}
function labelButton(button,label) {
  button.setAttribute("aria-label",label);
  button.title=label;
}
function updatePauseButton(value) {
  const button=byId("pause");
  const label=value ? "Tiếp tục" : "Tạm dừng";
  button.setAttribute("aria-pressed",String(value));
  labelButton(button,label);
}
function setPause(value) {
  if (net) return;
  if (!value && needsLandscape()) return;
  if (!game || game.phase === "matchEnd" || !value && waitingForOfflineGamepads()) return;
  paused = value;
  updatePauseButton(value);
  clearPad();
  syncMusic();
  updateHUD();
  (value ? byId("resume") : canvas).focus({preventScroll:true});
}
function updatePracticeSwitch() {
  practiceSwitch.disabled = !game?.training ||
    practiceFighters.every((select,side)=>select.value===game.fighters[side].data.id);
}
function syncPracticeFighters() {
  practiceFighters.forEach((select,side)=>{for(const o of select.options)o.disabled=!permitted(o.value,side);select.value=game.fighters[side].data.id;});
  updatePracticeSwitch();
}
function renderTowerSetup() {
  const campaign=TOWER_CAMPAIGNS[mode];
  const {floors,rules,name:modeName}=campaign;
  const {best,checkpoint}=towerProgress[mode];
  const count=floors.length;
  const current=checkpoint?.floor ?? 0;
  byId("tower-record").textContent=`Kỷ lục ${best}/${count}`;
  byId("tower-rules").textContent=`${rules.bars} thanh máu · ${rules.seconds} giây mỗi tầng. ` +
    (rules.permanentRage ? "Mỗi tầng bắt đầu ở dạng thường với 0 Nộ. Khi kích hoạt, Nộ giữ đầy đến hết trận. " : "Đầu mỗi tầng, võ sĩ vào trận ở dạng thường với 0 Nộ. ") +
    `Qua tầng hồi ${rules.recovery*100}% máu tối đa. Mỗi trận có ${rules.pickupChance*100}% cơ hội xuất hiện một dấu cộng hồi ${rules.pickupHeal*100}% máu tối đa. Thua hoặc hòa kết thúc lượt.`;
  const note=byId("tower-checkpoint");
  note.hidden=!checkpoint;
  note.textContent=checkpoint ?
    `${ROSTER[checkpoint.fighter].name} · ${towerFloorLabel(campaign,current)} · ${Math.ceil(checkpoint.hp)} HP · ${Math.ceil(checkpoint.rage)} Nộ` : "";
  const continueButton=byId("tower-continue");
  continueButton.hidden=!checkpoint;
  continueButton.querySelector("span").textContent=`Tiếp tục tầng ${current+1}`;
  const startButton=byId("start");
  startButton.querySelector("span").textContent=checkpoint ? "Lượt mới" : "Bắt đầu leo";
  startButton.classList.toggle("primary",!checkpoint);
  labelButton(startButton,checkpoint ? `Bắt đầu lượt ${modeName} mới` : `Bắt đầu ${modeName}`);
  const difficulties={easy:"Dễ",normal:"Trung bình",hard:"Khó",nightmare:"Siêu khó"};
  byId("tower-floors").replaceChildren(...floors.map((floor,index)=>{
    const item=document.createElement("li");
    if (index===current) item.setAttribute("aria-current","step");
    if (floor.boss) item.classList.add("tower-boss");
    const number=document.createElement("span");
    number.className="tower-floor-number";
    number.textContent=String(index+1).padStart(2,"0");
    const portrait=document.createElement("img");
    setAvatar(portrait,floor.fighter);
    portrait.alt="";
    portrait.width=36;
    portrait.height=36;
    const info=document.createElement("div");
    const name=document.createElement("b");
    const status=document.createElement("small");
    name.textContent=ROSTER[floor.fighter].name;
    status.textContent=index<current ? "Đã qua" : floor.boss ? `Trùm · ${difficulties[floor.difficulty]}` : difficulties[floor.difficulty];
    info.append(name,status);
    item.append(number,portrait,info);
    return item;
  }));
}
function startTower(checkpoint) {
  if (!artwork || !checkpoint) return;
  if (!permitted(checkpoint.fighter)) {
    if (!clubBusy) {showClub("store");fighterPanel(checkpoint.fighter)}
    return;
  }
  const campaign=TOWER_CAMPAIGNS[mode], progress=towerProgress[mode];
  const floor=campaign.floors[checkpoint.floor];
  if (selectedFighter(0)!==checkpoint.fighter) {
    byId("faces0").querySelector(`input[value="${checkpoint.fighter}"]`).checked=true;
    updateFighterPick(0);
  }

  const cast=[checkpoint.fighter,floor.fighter].map(id=>ASSETS.fighters[id]);
  const stage=ASSETS.stages.find(stage=>stage.id===floor.stage);
  const pickup=checkpoint.pickupX===null ? null : {x:checkpoint.pickupX,fraction:campaign.rules.pickupHeal};
  startDuel(cast,{...campaign.rules,difficulty:floor.difficulty,pickup},stage,
    {towerSession:{campaign,progress,checkpoint,result:null}});
}
function settleTowerFloor() {
  const {campaign,progress,checkpoint}=towerFight;
  const result=towerOutcome(campaign,checkpoint,game.fighters[0],game.roundWinner===0,game.proof?campaignRandom(game.proof.seed,-2):Math.random);
  towerFight.result=result;
  progress.best=Math.max(progress.best,result.cleared);
  progress.checkpoint=result.next;
}
const selectedOfflineLayout=()=>offlineSettings.querySelector("input:checked").value;
const offlineDeviceReady=device=>device!==null && (!Number.isInteger(device) || gamepadStates.has(device));
function offlineDeviceName(device) {
  if (device===null) return "Chờ xác nhận";
  if (Number.isInteger(device)) return `Tay cầm ${device+1}${offlineDeviceReady(device) ? "" : " · Mất kết nối"}`;
  return {standard:"Bàn phím",left:"Bàn phím · WASD",right:"Bàn phím · Phím hướng"}[device];
}
function updateOfflineSetup() {
  const startButton=byId("start");
  if (mode!=="offline") {
    startButton.disabled=!artwork || (!!net && (net.phase!=="lobby" || net.locked));
    return;
  }
  const layout=selectedOfflineLayout();
  const {hint}=offlineLayouts[layout];
  const ready=offlinePlayers.every(offlineDeviceReady);
  byId("setup").classList.toggle("devices-ready",ready);
  if(screen==="setup")document.querySelector(".setup-grid").scrollTop=0;
  byId("setup-title").textContent=ready?"Chọn võ sĩ và sân đấu":"Ghép thiết bị";
  const status=byId("offline-device-status");
  const message=ready ? "Hai người đã nhận chỗ. Có thể bắt đầu trận." : hint+" Thiết bị xác nhận trước nhận Người 1.";
  if (status.textContent!==message) status.textContent=message;
  offlinePlayers.forEach((device,side)=>{
    const label=byId("offline-player"+side);
    label.parentElement.dataset.linked=String(offlineDeviceReady(device));
    const text=offlineDeviceName(device);
    if (label.textContent!==text) label.textContent=text;
  });
  byId("offline-reset-players").disabled=offlinePlayers.every(device=>device===null);
  byId("offline-keyboard-map").hidden=layout!=="keyboards";
  startButton.disabled=!artwork || !ready;
}
function joinOfflinePlayer(device) {
  const layout=offlineLayouts[offlineMatch?.layout ?? selectedOfflineLayout()];
  if (offlinePlayers.includes(device)) return false;
  let seat=offlinePlayers.indexOf(null);
  if (Number.isInteger(device)) {
    const gamepads=offlinePlayers.filter(Number.isInteger);
    const missing=offlinePlayers.findIndex(player=>Number.isInteger(player) && !offlineDeviceReady(player));
    if (missing>=0) seat=missing;
    else if (gamepads.length>=layout.gamepads) return false;
  } else if (!layout.keyboards.includes(device)) return false;
  if (seat<0) return false;
  offlinePlayers[seat]=device;
  if (screen==="setup") updateOfflineSetup();
  else updateOfflineShortcuts();
  return true;
}
function waitingForOfflineGamepads() {
  return offlineMatch && !offlinePlayers.every(offlineDeviceReady);
}
function updateOfflineShortcuts() {
  if (game && paused) updateHUD();
  const text=offlinePlayers.map((device,side)=>`Người ${side+1} · ${offlineDeviceName(device)}`).join(" / ");
  if (byId("offline-shortcuts").textContent!==text) byId("offline-shortcuts").textContent=text;
}
function start(practiceOptions=null) {
  if (mode==="online") return lockPick();
  if (!artwork) return;
  if (!player&&mode!=="story")return guestPanel();
  if (!permitted(selectedFighter(0))||!permitted(selectedFighter(1),1))return;
  if (mode==="story") return startRoots();
  if (TOWER_CAMPAIGNS[mode]) {
    startTower(towerOpening(TOWER_CAMPAIGNS[mode],selectedFighter(0)));
    return;
  }
  const stage = ASSETS.stages.find(stage => stage.id === document.querySelector("input[name=stage]:checked")?.value) ?? ASSETS.stages[0];
  const practiceMatch=mode==="practice";
  let offlineSession=null;
  if (mode==="offline") {
    const layout=selectedOfflineLayout();
    if (!offlinePlayers.every(offlineDeviceReady)) return;
    offlineSession={layout};
  }
  const settings = {
    seconds:Number(byId("seconds").value), bars:practiceMatch ? PRACTICE_BARS : Number(byId("bars").value),
    bestOf:Number(byId("best").value), difficulty:byId("difficulty").value,
    training:practiceMatch,
  };
  const cast=[0,1].map(side=>ASSETS.fighters[selectedFighter(side)]);
  startDuel(cast,settings,stage,{offlineSession,practiceOptions});
}
async function startDuel(cast,settings,stage,{towerSession=null,offlineSession=null,practiceOptions=null}={}) {
  const required = duelArt(cast,stage,towerSession||settings.pickup);
  clearTimeout(warmTimer);
  cancelUnused(required);
  if (required.some(asset=>!asset.image)) {
    byId("duel-load-title").textContent="Sàn đấu · "+stage.name;
    download.querySelectorAll("img").forEach((img,i)=>{
      setAvatar(img,cast[i].id);
      img.nextElementSibling.textContent=ROSTER[cast[i].id].name;
    });
    prepareDuel(required,cast,()=>startDuel(cast,settings,stage,{towerSession,offlineSession,practiceOptions}));
    return;
  }
  if(startingRun)return;
  let run;
  if(!net&&!settings.training&&appliedWallet){
    const startButton=byId("start");
    startButton.disabled=true;
    startButton.querySelector("span").textContent="Đang vào trận…";
    const before=screen,kind=mode;
    startingRun=true;
    try{
      run=await registerRun(cast,settings,towerSession);
      if(screen!==before||mode!==kind)return;
    }catch(e){
      showClub("profile");bankNote(e.message);return;
    }finally{
      startingRun=false;
      if(before===screen&&kind===mode&&!net){
        startButton.querySelector("span").textContent="Bắt đầu";
        updateOfflineSetup();
        if(mode==="story")renderRoots();
      }
    }
  }
  byId("quest-progress").textContent="";
  releaseUnusedArt(required);
  arena=stage;
  towerFight=towerSession;
  offlineMatch=offlineSession;
  const checkpoint=towerSession?.checkpoint;
  const practiceMatch=Boolean(settings.training);
  const rng=run?campaignRandom(run.seed,0):Math.random;
  game = new Duel(cast, settings, net ? net.random : rng);
  if(run)game.proof=newProof(run);
  if (settings.storyIndex!==undefined) {
    game.story=settings.storyIndex<3 ? new RootsBattle(settings.storyIndex,settings.challenge) :
      new ChronicleBattle(settings.storyIndex,settings.challenge,roots.bits===63);
    if (settings.challenge) game.fighters[1].rage=RULES.rageMax;

  }
  warmCombatFrames(game);
  if (checkpoint) {
    const [fighter,opponent]=game.fighters;
    Object.assign(fighter,{hp:combatPoints(checkpoint.hp),...towerStartingRage()});
    game.play(fighter,game.formPose(fighter,"idle"),true);
    opponent.rage=towerSession.campaign.floors[checkpoint.floor].rage ?? 0;
  }
  if (practiceMatch) {
    if (practiceOptions) {
      Object.assign(game.practice,practiceOptions);
      game.resetPractice();
    }
    syncPracticeFighters();
    syncPracticeOptions();
  }
  const names=cast.map(f=>ROSTER[f.id].name);
  hud[0].name.textContent=names[0];
  hud[1].name.textContent=game.story && cast[0]===cast[1] ? names[1]+" · Dư ảnh" : names[1];
  canvas.setAttribute("aria-label",names[0]+" đấu "+names[1]);
  if (checkpoint) byId("round").setAttribute("aria-label",towerFloorLabel(towerSession.campaign,checkpoint.floor));
  else byId("round").removeAttribute("aria-label");
  const player=ROSTER[cast[net?.side ?? 0].id];
  const hasPassive=hasRagePassive(player);
  const passiveBlast=hasPassiveBlast(player);
  byId("key-punch").textContent=passiveBlast ? "Đấm / Chưởng nước khi Nộ Khí" :
    player.punchPassive ? "Đấm / Đánh bóng khi Nộ Khí" : "Đấm";
  labelButton(touch.querySelector('[data-action="punch"]'),byId("key-punch").textContent);
  byId("guide-specials").hidden=hasPassive;
  for (const [move,passive] of [["skill",hasPassive],["blast",passiveBlast]]) {
    const key=touch.querySelector('[data-action="rage-'+move+'"]');
    key.hidden=passive;
    labelButton(key,player[move]);
  }
  byId("guide-skill-cost").textContent=player.balance ? `${player.balance.cost} Nộ mỗi đòn` : `${MOVES.skill.cost} Nộ`;
  byId("guide-blast-condition").hidden=!player.fire;
  byId("guide-blast").hidden=passiveBlast;
  byId("guide-pickle").hidden=!player.punchPassive || passiveBlast;
  byId("guide-kim").hidden=!player.rageNormalMultiplier;
  const passiveGuide=byId("guide-rage-passive");
  const description=hasPassive && elementDescriptions[cast[net?.side ?? 0].id];
  passiveGuide.hidden=!description && !player.rageBoost && !player.rageWard && !player.meow && !player.recovery && !passiveBlast;
  if (!passiveGuide.hidden) {
    passiveGuide.querySelector("dt").textContent=passiveBlast ? player.blast : player.skill;
    passiveGuide.querySelector("dd").textContent=description ? description.skill :
      passiveBlast ? waterPunchText(player.punchPassive) :
      player.recovery ? recoveryText(player.recovery) : player.meow ? meowText(player.meow) :
      player.rageWard ? rageWardText(player.rageWard) : `Khi Nộ Khí, ${rageBoostText(player.rageBoost)}`;
  }
  byId("key-skill").textContent=player.skill;
  byId("key-skill").parentElement.hidden=hasPassive;
  byId("key-blast").textContent=player.blast;
  byId("key-blast").parentElement.hidden=passiveBlast;
  const skillHint=hasPassive ? "" : ` · Lên + Nộ Khí để dùng ${player.skill}`;
  const condition=player.fire ? " khi vòng Lửa địa ngục đang cháy" : "";
  const blastHint=passiveBlast ? "" : ` · Xuống + Nộ Khí để dùng ${player.blast}${condition}`;
  labelButton(powerButton,`Nộ Khí${skillHint}${blastHint}`);
  practiceTools.hidden=!practiceMatch;
  byId("practice-results").hidden=!practiceMatch;
  byId("battle-practice").hidden=!practiceMatch;
  byId("cpu-label").textContent=net ? "P2" : offlineMatch ? "Người 2" : practiceMatch ? "Tập" : "Máy";
  byId("local-player-label").textContent="Người 1";
  byId("local-player-label").hidden=!offlineMatch;
  byId("battle").classList.toggle("offline-battle",Boolean(offlineMatch));
  touch.hidden=Boolean(offlineMatch);
  byId("solo-shortcuts").hidden=Boolean(offlineMatch);
  byId("offline-shortcuts").hidden=!offlineMatch;
  if (offlineMatch) updateOfflineShortcuts();
  paused = false;
  dtCarry = 0;
  shout = 0;
  clearPad();
  byId("arena-name").textContent = game.story ? "Màn "+(game.story.index+1)+" · "+arena.name : checkpoint ? `${towerFloorLabel(towerSession.campaign,checkpoint.floor)} · ${arena.name}` :
    `${arena.name} · ${practiceMatch ? "Phòng tập" : "BO"+settings.bestOf}`;
  updatePauseButton(false);
  for (let i=0;i<2;i++) byId("hud"+i).style.setProperty("--bars",settings.bars);
  show("battle");
  canvas.focus({preventScroll:true});
  updateHUD();
  if(needsLandscape()) { draw(); setPause(true); }
}

function chooseMode(selectedMode) {
  if(!player&&selectedMode!=="story")return guestPanel();
  mode=selectedMode;
  refreshStageLocks();
  const story=mode==="story";
  byId("story-plan").hidden=!story;
  byId("setup").classList.toggle("online-setup",mode==="online");
  byId("start").hidden=false;
  byId("lineup0").hidden=false;
  byId("net-panel").hidden=mode!=="online";
  const training=mode==="practice", tower=TOWER_CAMPAIGNS[mode];
  const offline=mode==="offline";
  byId("setup").classList.toggle("offline-setup",offline);
  byId("setup-mode").textContent=tower?.name ?? (offline ? "1v1 cùng máy" : training ? "Phòng tập" : "Đấu với máy");
  byId("setup-title").textContent=tower ? "Chọn võ sĩ leo tháp" : training ? "Chuẩn bị luyện tập" : offline ? "Ghép thiết bị và chọn võ sĩ" : "Chuẩn bị trận đấu";
  byId("player-label").textContent=offline ? "Người 1" : "Người chơi";
  byId("opponent-label").textContent=offline ? "Người 2" : training ? "Đối luyện" : "Đối thủ máy";
  offlineSettings.hidden=!offline;
  byId("difficulty").parentElement.hidden=offline;
  byId("roster1").hidden=Boolean(tower);
  byId("lineup1").hidden=Boolean(tower);
  byId("stage-options").hidden=Boolean(tower);
  byId("match-rules").hidden=training || Boolean(tower);
  byId("tower-plan").hidden=!tower;
  document.querySelector(".setup-grid").setAttribute("aria-label",tower ? "Võ sĩ và lộ trình leo tháp" : "Nhân vật, sân đấu và luật trận");
  byId("tower-continue").hidden=true;
  byId("start").querySelector("span").textContent="Bắt đầu";
  byId("start").classList.add("primary");
  labelButton(byId("start"),offline ? "Bắt đầu đối kháng offline" : training ? "Bắt đầu luyện tập" : "Bắt đầu đấu với máy");
  labelButton(byId("back-setup"),tower ? "Về tháp" : training ? "Chọn lại" : "Chọn lại luật");
  if (story) {
    byId("setup-mode").textContent="Hồi chuông thứ mười ba";
    byId("setup-title").textContent="Chọn chương";
    for (const id of ["roster1","lineup1","stage-options","match-rules"]) byId(id).hidden=true;
    document.querySelector(".setup-grid").setAttribute("aria-label","Chọn võ sĩ và màn cốt truyện");
    labelButton(byId("back-setup"),"Về lộ trình");
  }
  if(mode==="online"){onlineSetup("Đang tải danh sách phòng…");refreshRooms()}
  playSound("menu");
  show("setup");
}
pageHome.onclick = byId("battle-home").onclick = () => show("home");
byId("choose").onclick = () => chooseMode("duel");
byId("choose-practice").onclick = () => chooseMode("practice");
byId("choose-tower").onclick = () => chooseMode("tower");
byId("choose-frenzy").onclick = () => chooseMode("frenzy");
byId("choose-online").onclick=()=>chooseMode("online");
byId("choose-offline").onclick = () => chooseMode("offline");
function resetOfflinePlayers() {
  offlinePlayers=[null,null];
  updateOfflineSetup();
}
offlineSettings.addEventListener("change",event=>{
  event.target.focus({preventScroll:true});
  resetOfflinePlayers();
});
byId("offline-reset-players").onclick=resetOfflinePlayers;
byId("setup-back").onclick = () => show("home");
byId("back-setup").onclick = () => show("setup");
byId("match-settings").onsubmit = event => { event.preventDefault(); start(); };
byId("pause").onclick = () => setPause(!paused);
byId("resume").onclick = () => setPause(false);
byId("rematch").onclick = start;
byId("tower-continue").onclick = () => startTower(towerProgress[mode]?.checkpoint);
towerNext.onclick = () => {
  if (game?.phase==="matchEnd") startTower(towerFight?.result?.next);
};
towerRestart.onclick = () => {
  if (game?.phase==="matchEnd" && towerFight) startTower(towerOpening(towerFight.campaign,towerFight.checkpoint.fighter));
};
towerReturn.onclick = () => show("setup");
function syncPracticeOptions() {
  const p=game.practice;
  practiceGuard.value=p.mode;
  byId("practice-gap").value=p.gap;
  byId("practice-speed").value=p.speed;
  for (const [key,value] of [["infinite",p.infinite],["quick-rage",p.infinite],["heal",p.autoHeal],["reverse",p.reverse]]) {
    byId("practice-"+key).setAttribute("aria-pressed",String(value));
  }
  byId("practice-rage").disabled=p.infinite;
  byId("practice-state").textContent=practiceGuard.selectedOptions[0].textContent+" · "+p.speed+"%";
  for (const key of ["last","peak","total"]) byId("practice-"+key).textContent=practiceNumber.format(p[key]);
}
function practicePage(data) {
  practiceDialog.classList.toggle("show-data",data);
  byId("practice-setup").setAttribute("aria-pressed",String(!data));
  byId("practice-data").setAttribute("aria-pressed",String(data));
  byId("practice-dialog-body").scrollTop=0;
}
byId("practice-setup").onclick=()=>practicePage(false);
byId("practice-data").onclick=()=>practicePage(true);
byId("practice-open").onclick=byId("battle-practice").onclick = () => {
  if (!game?.training || practiceDialog.open) return;
  syncPracticeFighters();
  resumePracticeOnClose=!paused;
  if (resumePracticeOnClose) setPause(true);
  syncPracticeOptions();
  practicePage(false);
  practiceDialog.showModal();
};
practiceDialog.addEventListener("close", () => {
  if (game?.training && resumePracticeOnClose) setPause(false);
  resumePracticeOnClose=false;
});
for (const select of practiceFighters) select.addEventListener("change",updatePracticeSwitch);
practiceSwitch.onclick = () => {
  if (!game?.training || practiceSwitch.disabled) return;
  const {mode,gap,infinite,autoHeal,reverse,speed}=game.practice;
  practiceFighters.forEach((select,side)=>{
    const radio=byId("faces"+side).querySelector(`input[value="${select.value}"]`);
    radio.checked=true;
    updateFighterPick(side);
  });
  if (practiceDialog.open) {
    resumePracticeOnClose=false;
    practiceDialog.close();
  }
  start({mode,gap,infinite,autoHeal,reverse,speed});
};
practiceGuard.onchange=()=>{
  game.setPracticeMode(practiceGuard.value);
  syncPracticeOptions();
};
for (const key of ["gap","speed"]) byId("practice-"+key).onchange=event=>{
  game.practice[key]=Number(event.target.value);
  syncPracticeOptions();
};
byId("practice-infinite").onclick=byId("practice-quick-rage").onclick=()=>{
  const p=game.practice;
  p.infinite=!p.infinite;
  if (p.infinite) game.fighters[0].rage=RULES.rageMax;
  syncPracticeOptions();
  if (!practiceDialog.open) canvas.focus({preventScroll:true});
};
byId("practice-reverse").onclick=()=>{
  game.practice.reverse=!game.practice.reverse;
  syncPracticeOptions();
};
byId("practice-heal").onclick=()=>{
  game.practice.autoHeal=!game.practice.autoHeal;
  syncPracticeOptions();
};
byId("practice-clear").onclick=()=>{
  game.clearPracticeStats();
  syncPracticeOptions();
};
byId("practice-resume").onclick=()=>{
  resumePracticeOnClose=true;
  practiceDialog.close();
};
byId("practice-rage").onclick = () => {
  game.fighters[0].rage=RULES.rageMax;
  if (practiceDialog.open) practiceDialog.close();
  else canvas.focus({preventScroll:true});
};
byId("practice-quick-reset").onclick=byId("practice-reset").onclick = () => {
  game.resetPractice();
  dtCarry=0;
  if (practiceDialog.open) {
    resumePracticeOnClose=true;
    practiceDialog.close();
    return;
  }
  if (paused) setPause(false);
  else clearPad();
  canvas.focus({preventScroll:true});
};
byId("help").onclick = byId("battle-help").onclick = byId("home-guide").onclick = event => {
  if (net && game) return;
  if (game && !paused) setPause(true);
  if (!game) event.currentTarget.focus({preventScroll:true});
  guide.showModal();
  if (document.documentElement.classList.contains("gamepad-focus")) {
    byId("guide-gamepad-title").scrollIntoView({block:"start"});
  }
};
const fullscreenButton = byId("fullscreen");
const battleFullscreen = byId("battle-fullscreen");
const fullscreenNotice = byId("fullscreen-notice");
const touchScreen = matchMedia("(pointer: coarse)");
const portraitMode=matchMedia("(orientation: portrait)");
const needsLandscape=()=>portraitMode.matches && (touchScreen.matches || /Android|iPhone|iPad|iPod/.test(navigator.userAgent));
const fullscreenElement = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
let fullscreenBusy = false;
let fullscreenCurrent = null;

async function lockLandscape() {
  try { await window.screen.orientation?.lock?.("landscape"); } catch {}
}
function fullscreenChanged() {
  const element = fullscreenElement();
  if (element === fullscreenCurrent) return;
  fullscreenCurrent=element;
  clearPad();
  const label=element ? "Thoát toàn màn hình" : "Toàn màn hình";
  for (const button of [fullscreenButton,battleFullscreen]) {
    labelButton(button,label);
    button.setAttribute("aria-pressed",String(Boolean(element)));
  }
  fullscreenNotice.textContent="";
  if (game && !paused && !guide.open && !practiceDialog.open) canvas.focus({preventScroll:true});
  if (element && touchScreen.matches) lockLandscape();
}
function changeWebkitFullscreen(change) {
  return new Promise((resolve,reject) => {
    function finish(result) {
      clearTimeout(timeout);
      document.removeEventListener("webkitfullscreenchange",onChange);
      document.removeEventListener("webkitfullscreenerror",onError);
      result();
    }
    const onChange = () => finish(resolve);
    const onError = () => finish(() => reject(new Error("WebKit fullscreen request failed")));
    const timeout = setTimeout(onError,2000);
    document.addEventListener("webkitfullscreenchange",onChange);
    document.addEventListener("webkitfullscreenerror",onError);
    try { change(); } catch { onError(); }
  });
}
fullscreenButton.onclick = battleFullscreen.onclick = async () => {
  if (fullscreenBusy) return;
  fullscreenBusy = true;
  fullscreenNotice.textContent="";
  try {
    if (fullscreenElement()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else await changeWebkitFullscreen(() => document.webkitExitFullscreen());
    } else {
      const root = document.documentElement;
      if (root.requestFullscreen) await root.requestFullscreen({navigationUI:"hide"});
      else if (root.webkitRequestFullscreen) await changeWebkitFullscreen(() => root.webkitRequestFullscreen());
      else fullscreenNotice.textContent="Trình duyệt chưa hỗ trợ toàn màn hình ở đây.";
    }
  } catch {
    fullscreenNotice.textContent=fullscreenElement() ? "Chưa thể thoát toàn màn hình. Hãy thử lại." :
      "Trình duyệt chưa hỗ trợ toàn màn hình ở đây.";
  } finally {
    fullscreenBusy = false;
  }
};
for (const name of ["fullscreenchange","webkitfullscreenchange"]) document.addEventListener(name,fullscreenChanged);
window.addEventListener("blur", () => {
  clearPad();
  if (game && !paused) setPause(true);
});
window.addEventListener("orientationchange", () => window.tahanoPause());
window.addEventListener("resize", () => { stickBounds = undefined; });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) window.tahanoPause();
});
window.addEventListener("keydown", event => {
  if(club.open)return;
  if (screen==="setup" && mode==="offline" && !guide.open && !event.repeat &&
      !event.target?.matches?.('input[name="offline-controls"]:not(:checked),select')) {
    const enter=event.code==="Enter" || event.code==="NumpadEnter";
    const layout=selectedOfflineLayout();
    const device=layout==="keyboards" ? (enter ? "right" : event.code==="Space" ? "left" : null) :
      layout==="mixed" && enter ? "standard" : null;
    if (device && joinOfflinePlayer(device)) {
      event.preventDefault();
      return;
    }
  }
  if (download.open || screen !== "battle" || guide.open || practiceDialog.open || byId("story-dialog").open) return;
  if (event.code === "Escape" || event.code === "KeyP") {
    if (!event.repeat) setPause(!paused);
    event.preventDefault();
    return;
  }
  if (event.target?.matches?.("input,select,button")) return;
  if (!canControlFight()) return;
  const mappings=offlineMatch ? offlinePlayers.map(device=>device==="standard" ? inputs : offlineKeys[device]) : [inputs];
  const side=mappings.findIndex(keys=>keys?.[event.code]);
  if (side<0) return;
  event.preventDefault();
  if (!event.repeat) setInput(event.code,[mappings[side][event.code]],side);
});
window.addEventListener("keyup", event => {
  setInput(event.code);
  setInput(event.code,[],1);
});
function canControlFight() {
  return game && !paused && !guide.open && !practiceDialog.open && game.phase !== "matchEnd";
}
touch.addEventListener("pointerdown", event => {
  if (offlineMatch || !canControlFight() || event.button !== 0) return;
  const button = event.target.closest("button[data-action]");
  const joystick = stick.contains(event.target);
  if (!button && !joystick) return;
  if (joystick && [...touchPointers.values()].includes("stick")) return;
  event.preventDefault();
  if (button?.disabled) return;
  if (button && touch.classList.contains("buzz")) navigator.vibrate?.(12);
  const pointer = event.pointerId;
  touch.setPointerCapture(pointer);
  touchPointers.set(pointer,joystick ? "stick" : dpad.contains(button) ? "dpad" : "button");
  if (joystick) {
    stick.classList.add("active");
    moveStick(event);
  } else {
    setInput(pointer,[button.dataset.action]);
  }
});
touch.addEventListener("pointermove", event => {
  const mode = touchPointers.get(event.pointerId);
  if (mode === "stick") moveStick(event);
  if (mode === "dpad") {
    const button = document.elementFromPoint(event.clientX,event.clientY)?.closest("button[data-action]");
    setInput(event.pointerId,button && dpad.contains(button) ? [button.dataset.action] : []);
  }
});
for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
  touch.addEventListener(type, event => {
    const mode = touchPointers.get(event.pointerId);
    if (!touchPointers.delete(event.pointerId)) return;
    setInput(event.pointerId);
    if (mode === "stick") resetStick();
  });
}
touch.addEventListener("contextmenu", event => {
  if (event.target.closest("[data-action], .touch-stick")) event.preventDefault();
});
touch.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (offlineMatch || !button || event.detail !== 0 || !canControlFight()) return;
  const source = Symbol();
  setInput(source,[button.dataset.action]);
  requestAnimationFrame(() => requestAnimationFrame(() => setInput(source)));
});
touchMode.addEventListener("change", () => selectTouchMode(touchMode.value));
keyboardLayout.addEventListener("change", () => selectKeyboardLayout(keyboardLayout.value));
function toggleTouchMode(focusArena) {
  selectTouchMode(touchMode.value === "joystick" ? "arrows" : "joystick");
  if (focusArena) canvas.focus({preventScroll:true});
}
touchSwitch.addEventListener("pointerup", event => {
  if (event.pointerType !== "touch" || !touchSwitch.contains(document.elementFromPoint(event.clientX,event.clientY))) return;
  lastTouchSwitch = performance.now();
  toggleTouchMode(true);
});
touchSwitch.addEventListener("click", event => {
  if (event.detail && event.pointerType !== "mouse" && performance.now() - lastTouchSwitch < 650) return;
  toggleTouchMode(event.detail > 0);
});
let savedTouchMode, savedKeyboardLayout;
try {
  savedTouchMode = localStorage.getItem(touchModeKey);
  savedKeyboardLayout = localStorage.getItem(keyboardLayoutKey);
} catch {}
selectTouchMode(savedTouchMode);
selectKeyboardLayout(savedKeyboardLayout);
for (const [i, backdrop] of ASSETS.stages.entries()) {
  const card = document.createElement("label");
  const radio = document.createElement("input");
  radio.type="radio"; radio.name="stage"; radio.value=backdrop.id;
  radio.checked = i === 0;
  const img = document.createElement("img");
  img.alt = ""; img.loading="lazy"; img.fetchPriority="low"; img.src = backdrop.thumb ?? backdrop.uri;
  const label = document.createElement("span");
  label.textContent = backdrop.name;
  card.append(radio,img,label);
  byId("stage-picks").append(card);
}

bindRoots();

function frameAt(clip, elapsed) {
  let time = clip.loop ? elapsed % clip.milliseconds : Math.min(elapsed, clip.milliseconds-1);
  for (let i=0;i<clip.frames.length;i++) {
    time -= clip.durations[i];
    if (time < 0) return {frame:clip.frames[i], index:i};
  }
  return {frame:clip.frames.at(-1), index:clip.frames.length-1};
}
function bodyPose(f) {
  let name=f.anim, time=f.animTime;
  const jumpKind=motionKind(f);
  if (jumpKind==="jump" && f.y>0) {
    const jump=f.data.clips[name];
    const takeoff=jump.durations[0];
    const landing=jump.events.find(e=>e.name==="impact")?.at_ms ?? jump.milliseconds;
    const progress=clamp((RULES.jumpSpeed-f.vy)/(2*RULES.jumpSpeed),0,1);
    time=takeoff+progress*Math.max(0,landing-takeoff-1);
  } else {
    const age=f.now-f.landedAt;
    if (age>=0 && age<116 && !f.action && !f.reaction && !f.block && !f.crouch && Math.abs(f.vx)<80) {
      name=f.enraged ? f.data.forms.jump ?? "jump" : "jump";
      const jump=f.data.clips[name];
      const landing=jump.events.find(e=>e.name==="impact")?.at_ms ?? 0;
      const idle=jump.milliseconds-jump.durations.at(-1);
      time=landing+Math.max(0,idle-landing-1)*age/116;
    } else if (["hurt-light","hurt-heavy","air-juggle"].includes(f.reaction?.type)) {
      time*=f.data.clips[name].milliseconds/f.reaction.duration;
    }
  }
  const clip=f.data.clips[name];
  const sample=frameAt(clip,time);
  return {frame:sample.frame,index:clip.phases?.[sample.index] ?? sample.index};
}
function tile(atlas, frame, x=0, y=0, scale=1, opacity=1, origin=ASSETS.anchor) {
  const c = atlas.cells[frame];
  ctx.globalAlpha=opacity;
  ctx.drawImage(atlas.image,c[0],c[1],c[2],c[3],x+(c[4]-origin[0])*scale,y+(c[5]-origin[1])*scale,c[2]*scale,c[3]*scale);
  ctx.globalAlpha=1;
}
function effect(asset, id, time, x, y, scale, opacity=1) {
  const {frame,index} = frameAt(asset.effects[id],time);
  tile(asset.fx,frame,x,y,scale,opacity,asset.registration.origins[id]?.[index]);
}
function drawEffects(behindFighters) {
  for (const fx of game.effects) {
    const art=fx.art ?? fx.owner.data;
    if (Boolean(art.effects[fx.effect].behindFighters)!==behindFighters) continue;
    ctx.save();
    ctx.translate(fx.x,fx.y);
    ctx.scale(fx.dir,1);
    effect(art,fx.effect,fx.elapsed,0,0,fx.scale);
    ctx.restore();
  }
}
function drawGroundRing(art, id, time, x, y, scale, foreground) {
  const split=y+3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-20,foreground ? split : 0,arenaWidth+40,foreground ? arenaHeight-split+20 : split);
  ctx.clip();
  effect(art,id,time,x,y,scale,foreground ? .99 : .76);
  ctx.restore();
}
function drawFootball(x,y,dir,time,burst,opacity) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(dir,1);
  ctx.globalAlpha=clamp(opacity,0,1);
  ctx.lineWidth=2;
  if (burst) {
    ctx.rotate(.25);
    for (let i=0;i<14;i++) {
      ctx.rotate(Math.PI/7);
      ctx.fillStyle=i%2?"#ff503c":"#fff69a";
      ctx.beginPath();
      ctx.moveTo(11,-4);
      ctx.lineTo((i%2?70:48)*(1.5-opacity),0);
      ctx.lineTo(11,4);
      ctx.fill();
    }
  } else {
    const trail=ctx.createLinearGradient(-102,0,8,0);
    trail.addColorStop(0,"#fd082900");
    trail.addColorStop(.75,"#f42229cc");
    trail.addColorStop(1,"#ffd988");
    ctx.fillStyle=trail;
    for (let i=-1;i<=1;i++) {
      ctx.beginPath();
      ctx.moveTo(0,i*12-11);
      ctx.quadraticCurveTo(-40,12*i-13,-101+Math.abs(i)*21,i*26+8*Math.sin(time/70));
      ctx.lineTo(0,i*12+12);
      ctx.fill();
    }
    ctx.rotate(time/75);
    ctx.shadowColor="#ff2626";
    ctx.shadowBlur=12;
    const shade=ctx.createRadialGradient(-7,-8,1,0,0,22);
    shade.addColorStop(0,"white");
    shade.addColorStop(.64,"#fff2d4");
    shade.addColorStop(1,"#eb4742");
    ctx.fillStyle=shade;
    ctx.strokeStyle="#ffb033";
    ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.clip();
    ctx.shadowBlur=0;
    ctx.fillStyle="#28172c";
    ctx.strokeStyle="#542139";
    ctx.lineWidth=1.3;
    function pentagon(cx,r) {
      ctx.beginPath();
      for (let i=0;i<5;i++) ctx.lineTo(cx+r*Math.cos(i*2*Math.PI/5),r*Math.sin(i*2*Math.PI/5));
      ctx.fill();
    }
    pentagon(0,8);
    for (let i=0;i<5;i++) {
      ctx.rotate(2*Math.PI/5);
      ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(16,0);ctx.stroke();
      pentagon(21,7);
    }
  }
  ctx.restore();
}
function drawInstrument(a,x,y,foreground) {
  const rule=ROSTER[a.art.id].rhythm;
  const fade=clamp(Math.min(a.time/130,(a.duration-a.time)/175),0,1);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(a.facing,1);
  ctx.lineWidth=2;
  if (a.instrument==="drum") {
    if (foreground) {
      // Three electronic pads light up in the same order as the hits.
      for (const [i,hit] of a.sequence.hits.entries()) {
        const pulse=clamp(1-Math.abs(hit.at-a.time)/130,0,1);
        const px=44+i*28,py=-112+(i===1?20:0)+4*pulse;
        ctx.globalAlpha=fade;
        ctx.fillStyle="#052130";
        ctx.strokeStyle=pulse>.3?"#fff6a0":"#58ffcc";
        ctx.beginPath();ctx.ellipse(px,py+6,22,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        const pad=ctx.createRadialGradient(px,py,2,px,py,22);
        pad.addColorStop(0,pulse>.3?"#fffaca":"#37b7a0");
        pad.addColorStop(1,pulse>.3?"#71ffa5":"#073149");
        ctx.fillStyle=pad;
        ctx.beginPath();ctx.ellipse(px,py,22,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle="#e6ffde";
        ctx.fillRect(px-4,py+10,8,2);
        ctx.strokeStyle="#adffce";
        ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(px,py,16,6,0,0,Math.PI*2);ctx.stroke();
        if (pulse>.15) {
          ctx.globalAlpha=fade*pulse;
          ctx.lineWidth=3;
          ctx.strokeStyle="#ffffd7";
          ctx.beginPath();
          ctx.moveTo(73,-134);
          ctx.lineTo(px,py-18*(1-pulse));
          ctx.stroke();
          ctx.beginPath();ctx.arc(px,py-18*(1-pulse),4,0,Math.PI*2);ctx.fill();
        }
        ctx.lineWidth=2;
      }
    } else {
      for (const hit of a.sequence.hits) {
        const t=(a.time-hit.at)/245;
        if (t<-.17 || t>=1) continue;
        const r=rule.radius*clamp(1+t*4,.18,1);
        ctx.globalAlpha=fade*(1-Math.max(0,t));
        ctx.strokeStyle="#6fffc7";
        ctx.fillStyle="#42ffc629";
        ctx.beginPath();ctx.ellipse(0,-7,r,26,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#dcff97";
        ctx.beginPath();
        for (let i=0;i<=64;i++) {
          const u=i/32-1;
          ctx.lineTo(u*r,-24-(1-t)*Math.abs(Math.sin(i*1.4))*(18+26*Math.cos(i*.25)**2));
        }
        ctx.stroke();
      }
    }
  } else if (!foreground) {
    const width=rule.range/28;
    const glow=a.beats===3?"#ffdf72":"#70ffd4";
    const pulse=a.sequence.hits.reduce((v,h)=>Math.max(v,1-Math.abs(h.at-a.time)/210),0);
    const height=a.time<510?85:135;
    ctx.globalAlpha=fade;
    const beam=ctx.createLinearGradient(0,0,0,-height);
    beam.addColorStop(0,glow);beam.addColorStop(1,glow+"00");
    ctx.fillStyle=beam;
    for (let i=0;i<28;i++) {
      const h=pulse*height*(.62+.38*Math.sin(i*1.4+a.time/65)**2);
      ctx.fillRect(i*width,-h,width-1,h);
    }
    ctx.transform(1,0,-.38,1,0,0);
    ctx.fillStyle="#062d36";
    ctx.fillRect(0,-27,rule.range,32);
    for (let i=0;i<28;i++) {
      const top=-25+((i+Math.floor(a.time/80))%4?0:6);
      ctx.fillStyle=top===-25?"#e1fff6":glow;
      ctx.fillRect(i*width+1,top,width-2,2-top);
      ctx.fillStyle="#19535b77";
      ctx.fillRect(i*width+1,-3,width-2,5);
    }
    ctx.fillStyle="#101a2b";
    for (let i=1;i<28;i++) if (i%7!==0 && i%7!==3) ctx.fillRect(i*width-5,-25,10,16);
    ctx.fillStyle=glow;ctx.fillRect(0,3,rule.range,2);
  }
  ctx.restore();
}
function drawArenaRings(interpolation, foreground) {
  for (const f of game.fighters) {
    const a=f.action;
    const garden=f.garden;
    const x=f.prevX+(f.x-f.prevX)*interpolation;
    const y=RULES.ground-(f.prevY+(f.y-f.prevY)*interpolation)+3;
    if (garden) {
      const age=f.now-garden.startedAt;
      if (garden.active) drawGroundRing(ASSETS.fighters.sylvia,"garden",age,garden.x,RULES.ground+4,garden.radius/180,foreground);
      else if (!foreground) effect(ASSETS.fighters.sylvia,"garden",age,garden.x,RULES.ground+4,garden.radius/180,.22+.33*age/400);
    }
    if (foreground && !vanished(f)) {
      if (f.rootUntil>f.now) effect(ASSETS.fighters.sylvia,"root",f.now,x,y,1);
      const count=game.fighters[1-f.i].seeds.length;
      for(let i=0;i<count;i++){
        const phase=f.now/420+i*2*Math.PI/count;
        effect(ASSETS.fighters.sylvia,"seed",f.now,x+52*Math.sin(phase),y-68+13*Math.cos(phase),.87);
      }
    }
    if (foreground && f.enraged && f.data.id==="lumen" && f.block) {
      effect(f.data,"ward",f.now,x+f.dir*59,y-(f.crouch?62:103),f.crouch?.66:1,.76);
    }
    if (a?.instrument) drawInstrument(a,x,y,foreground);
    if (a?.ball && foreground && !a.fired) {
      const t=clamp(a.time/a.at,0,1);
      drawFootball(x+a.facing*(56+36*t),y-24-91*t*t,a.facing,a.time,false,t);
    }
    if (a?.drop && !foreground) {
      const progress=clamp(a.time/a.at,0,1), fade=clamp(1-(a.time-a.at)/185,0,1);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(a.targetX,RULES.ground,a.radius,14,0,0,Math.PI*2);
      ctx.fillStyle="rgba(213,24,45,.28)";
      ctx.strokeStyle="#ffce69";
      ctx.lineWidth=3;
      ctx.globalAlpha=fade;
      ctx.fill();
      ctx.stroke();
      effect(a.art,a.drop,a.time,a.targetX,RULES.ground-72-310*(1-progress**3),1,fade);
      ctx.restore();
    }
    if (a?.element==="raika" && !foreground) {
      if (a.time<500) effect(a.art,"aim",a.time,a.targetX,RULES.ground,1);
      else if (a.time<740) effect(a.art,"bolt",a.time-500,a.targetX,RULES.ground,1,Math.min(1,(740-a.time)/95));
    }
    if (a?.element==="lumen" && !foreground) {
      ctx.save();
      ctx.translate(a.origin,RULES.ground-106);
      ctx.scale(a.facing,1);
      if (a.time<400) effect(a.art,"prism",a.time,64,0,1+a.time/125);
      else if (a.time<676) effect(a.art,"ray",a.time-400,220,0,1,Math.min(1,(676-a.time)/96));
      ctx.restore();
    }
    if (a?.element==="noctis") {
      if (!foreground) {
        const opacity=clamp(Math.min(a.time/100,(950-a.time)/200),0,1);
        effect(a.art,"rift",a.time,a.origin,RULES.ground,1,opacity);
        const clip=a.art.clips[a.art.forms[a.time<480?"idle":"punch"]];
        const {frame}=frameAt(clip,Math.max(0,a.time-480));
        const [dx,dy]=a.art.offsets[frame];
        ctx.save();
        ctx.translate(a.origin,RULES.ground);
        ctx.scale(a.initialFacing,1);
        drawBody(a.art.body,frame,dx,dy,opacity*.58);
        ctx.restore();
      } else if (a.swapped) {
        const echo=a.time>=650, age=a.time-(echo?650:380);
        if (age>=0 && age<176) effect(a.art,"cut",age,echo?a.targetX:x+75*a.facing,y-98,echo?.95:.73,1-age/176);
      }
    }
    if (!foreground && a?.element==="titan") {
      for (const hit of a.sequence.hits) {
        const age=a.time-hit.at;
        if (age>=0 && age<455) effect(a.art,"quake",age,a.origin+hit.pillar*a.facing,RULES.ground,1);
      }
    }
    if (!foreground && f.airDashUntil>f.now) effect(f.data,"wind",f.now,x-79*f.airDashDir,y-76,1,.88);
    if (!foreground && f.airJumpUsed && f.vy>270) effect(f.data,"wind",f.now,x,y+12,.76,(f.vy-270)/380);
    if (a?.element==="zephyr") {
      const target=game.fighters[1-f.i];
      if(!foreground && a.time<260) effect(a.art,"wind",a.time,x-72*a.facing,y-81,1);
      if(!foreground && a.sequence.landed) effect(a.art,"cyclone",a.time,(x+target.x)/2,y,1,.9);
      if(foreground && a.sequence.landed){
        const age=a.time-a.sequence.hits[a.sequence.landed-1].at;
        if(age<165) effect(a.art,"wind",age,target.x,a.sequence.landed===5 ? RULES.ground-28 : y-87,.78+age/440,1-age/165);
      }
    }
    const zone=f.healingZone;
    if (zone) drawGroundRing(zone.art,"healing-zone",f.now-zone.startedAt,zone.x,zone.y+8,zone.rule.radius/150,foreground);
    const ring=f.fireRing;
    if (!ring) continue;
    drawGroundRing(ring.art,"fire-ring",f.now-ring.startedAt,x,y,ring.radius/ring.rule.radius,foreground);
  }
}
const HEALTH_PICKUP_SIZE = 52;
const healthPickupHeight = time => RULES.ground-36-6*Math.sin(time/190);
function drawHealthRays(x,y,time,radius,opacity) {
  ctx.save();
  ctx.translate(x,y);
  const glowRadius=radius+15;
  const glow=ctx.createRadialGradient(0,0,0,0,0,glowRadius);
  glow.addColorStop(0,"#a1ff9a80");
  glow.addColorStop(.55,"#53f78c38");
  glow.addColorStop(1,"#53f78c00");
  ctx.globalAlpha=opacity;
  ctx.fillStyle=glow;
  ctx.fillRect(-glowRadius,-glowRadius,glowRadius*2,glowRadius*2);
  ctx.rotate(time/730);
  ctx.lineCap="round";
  for (let ray=0;ray<8;ray++) {
    const phase=ray*Math.PI/4;
    const twinkle=.5+.5*Math.sin(time/120+phase*3);
    const from=radius-2+3*twinkle, to=from+4+8*twinkle;
    ctx.beginPath();
    ctx.moveTo(Math.cos(phase)*from,Math.sin(phase)*from);
    ctx.lineTo(Math.cos(phase)*to,Math.sin(phase)*to);
    ctx.globalAlpha=opacity*(.25+.38*twinkle);
    ctx.lineWidth=4;
    ctx.strokeStyle="#25854f";
    ctx.stroke();
    ctx.globalAlpha=opacity*(.48+.52*twinkle);
    ctx.lineWidth=1.4+twinkle;
    ctx.strokeStyle="#e5ffd3";
    ctx.stroke();
  }
  ctx.restore();
}
function drawHealthSprite(x,y,size,angle,opacity) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha=opacity;
  ctx.drawImage(healthPickupArt.image,-size/2,-size/2,size,size);
  ctx.restore();
}
function drawHealthPickup(interpolation) {
  const item=game.healthPickup, absorption=game.healthAbsorption;
  if (!item && !absorption) return;
  const player=game.fighters[0];
  if (item) {
    const time=player.now, y=healthPickupHeight(time);
    ctx.fillStyle="#13271866";
    ctx.beginPath();
    ctx.ellipse(item.x,RULES.ground+1,21,4,0,0,Math.PI*2);
    ctx.fill();
    drawHealthRays(item.x,y,time,29,.95);
    drawHealthSprite(item.x,y,HEALTH_PICKUP_SIZE+2*Math.sin(time/250),.08*Math.sin(time/240),1);
  }
  if (absorption) {
    const progress=clamp(absorption.elapsed/HEALTH_ABSORPTION_MS,0,1);
    const flight=1-Math.pow(1-clamp(progress/.63,0,1),2);
    const targetX=player.prevX+(player.x-player.prevX)*interpolation;
    const targetY=RULES.ground-(player.prevY+(player.y-player.prevY)*interpolation)-(player.crouch ? 67 : 116);
    const sourceY=healthPickupHeight(absorption.claimedAt);
    const x=absorption.x+(targetX-absorption.x)*flight;
    const y=sourceY+(targetY-sourceY)*flight;
    drawHealthRays(x,y,absorption.claimedAt+absorption.elapsed,29+8*flight,1-progress);
    if (flight<1) drawHealthSprite(x,y,HEALTH_PICKUP_SIZE*(1-.7*flight),.24*flight,1-.4*flight);
  }
}
function drawSpirits(spirits, x, y, direction) {
  const age=spirits.duration-spirits.left;
  const fade=clamp(Math.min(age/130,spirits.left/280),0,1);
  for (const [i,id] of ["strawberry","pineapple"].entries()) {
    const active=spirits.fruit===id && spirits.flash>0;
    const wave=Math.sin(age/190+i*Math.PI);
    effect(spirits.art,active ? id+"-hit" : id,age,
      x+direction*((i ? 76 : -68)+wave*4),y-(i ? 143 : 118)+wave*7,active ? 1.13 : 1,fade);
  }
}
function drawHeldWeapon(atlas, weapon, hold, dx, dy, opacity) {
  ctx.save();
  ctx.translate(dx+hold.x,dy+hold.y);
  ctx.rotate(hold.angle);
  tile(atlas,weapon.frame,0,0,weapon.scale,opacity,weapon.origin);
  ctx.restore();
}
const assistOutlines = new WeakMap();
function drawAssistOutline(atlas, frame, dx, dy, opacity, silver=false) {
  const key=silver ? "silver"+frame : frame;
  const [,,w,h,left,top] = atlas.cells[frame];
  const [sx,sy,sw,sh] = (atlas.loadedCells ?? atlas.cells)[frame];
  let frames = assistOutlines.get(atlas);
  if (!frames) {
    frames = new Map();
    assistOutlines.set(atlas,frames);
  }
  let outline = frames.get(key);
  if (!outline) {
    outline = document.createElement("canvas");
    outline.width = w+4;
    outline.height = h+4;
    const mask = outline.getContext("2d");
    for (const [x,y] of [[0,2],[2,0],[4,2],[2,4]]) {
      mask.drawImage(atlas.image,sx,sy,sw,sh,x,y,w,h);
    }
    mask.globalCompositeOperation = "source-in";
    mask.fillStyle = silver ? "#eaf4ff" : "#ffdc48";
    mask.fillRect(0,0,outline.width,outline.height);
    if (frames.size>=32) frames.delete(frames.keys().next().value);
    frames.set(key,outline);
  }
  ctx.globalAlpha = opacity;
  ctx.drawImage(outline,left-ASSETS.anchor[0]+dx-2,top-ASSETS.anchor[1]+dy-2);
  ctx.globalAlpha = 1;
}
// Legacy down poses share a cel with the start of getup. Scale that cel around
// the ground anchor so both clips agree, including the weapon and assist outline.
const downPoseScale = new Map();
for (const [id,scales] of Object.entries({
  nam:[1.09,1.02], kim:[1.08], vananh:[1.06,1], minh:[1.13,1.11],
  go:[1.12,1.14], huong:[1.12,1.13], hoavien:[1.14,1.15],
  aquamarine:[1.14,1.15], huyentrang:[1.12,1.13],
})) {
  const art=ASSETS.fighters[id];
  const sizes=new Map([[art.clips.knockdown.frames.at(-1),scales[0]]]);
  if (art.forms.knockdown) sizes.set(art.clips[art.forms.knockdown].frames.at(-1),scales[1] ?? scales[0]);
  downPoseScale.set(art,sizes);
}
// Match the portrait key light in local sprite space. Sample only this cel,
// keeping transparent gaps, the pivot and held objects independent of the rim.
function lightFighter(image,sx,sy,w,h,density=1) {
  const surface=document.createElement("canvas");
  surface.width=w;
  surface.height=h;
  const brush=surface.getContext("2d",{willReadFrequently:true});
  brush.drawImage(image,sx,sy,w,h,0,0,w,h);
  let pixels;
  try {
    pixels=brush.getImageData(0,0,w,h);
  } catch (error) {
    // A file:// preview can disallow canvas readback. Keep the original cel.
    if (error.name==="SecurityError") return surface;
    throw error;
  }
  const p=pixels.data, stride=w*4;
  const source=p.slice();
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=y*stride+x*4;
    if (!p[i+3]) continue;
    const left=x ? source[i-1] : 0, up=y ? source[i-stride+3] : 0;
    const right=x<w-1 ? source[i+7] : 0, down=y<h-1 ? source[i+stride+3] : 0;
    const rim=1-(left+up)/510, ink=1-(right+down)/510;
    const key=1-.38*x/w-.62*y/h;
    const tone=.92+.14*key-.31*ink;
    const total=left+up+right+down;
    // Sharpen fabric and fine hair more than high contrast outlines.
    const edge=total ? .52/total : 0;
    for(let c=0;c<3;c++){
      const j=i+c, value=source[j];
      const local=(source[j-4]||0)*left+(source[j+4]||0)*right+
        (source[j-stride]||0)*up+(source[j+stride]||0)*down;
      const residual=edge*(value*total-local);
      const detail=residual/(1+Math.abs(residual)/19);
      const bounce=c===0 ? 10*key : c===1 ? 4 : 12*(1-key);
      p[j]=tone*(value+detail)+bounce+rim*(.4+.6*key)*(82-23*c);
    }
  }
  if(density===2){
    // Reconstruct four subpixels from the lit cel only. Interpolate along the
    // smoother axis near edges and leave the transparent silhouette to Canvas.
    brush.putImageData(pixels,0,0);
    const hd=document.createElement("canvas");
    hd.width=w*2;
    hd.height=h*2;
    const output=hd.getContext("2d",{willReadFrequently:true});
    output.drawImage(surface,0,0,w*2,h*2);
    const result=output.getImageData(0,0,w*2,h*2), q=result.data;
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
      const i=y*stride+x*4;
      if(p[i+3]!==255 || p[i-1]!==255 || p[i+7]!==255 ||
        p[i+3-stride]!==255 || p[i+3+stride]!==255)continue;
      const dx=Math.abs(p[i-3]-p[i+5]),dy=Math.abs(p[i-stride+1]-p[i+stride+1]);
      const bias=(dy-dx)*.085/(dx+dy+18);
      const j=4*i-8*x, next=j+stride*2;
      for(let c=0;c<3;c++){
        const k=i+c, center=p[k]*.64;
        const left=p[k-4]*(.18+bias),right=p[k+4]*(.18+bias);
        const top=center+p[k-stride]*(.18-bias),bottom=center+p[k+stride]*(.18-bias);
        q[j+c]=top+left;
        q[j+4+c]=top+right;
        q[next+c]=bottom+left;
        q[next+4+c]=bottom+right;
      }
    }
    output.putImageData(result,0,0);
    return hd;
  }
  brush.putImageData(pixels,0,0);
  return surface;
}
// Bound actual RGBA bytes and keep recently drawn idle frames hot.
const litFrames=new Map();
let litBytes=0;
function litSprite(body,frame){
  const cell=(body.loadedCells ?? body.cells)[frame];
  const detailed=arenaScale>=1.25 && !touch.classList.contains("light") && (navigator.deviceMemory ?? 8)>=4;
  const density=detailed && cell[2]===body.cells[frame][2] ? 2 : 1;
  let sprite=litFrames.get(cell);
  if(sprite){
    litFrames.delete(cell);
    litBytes-=sprite.width*sprite.height*4;
  }
  if(!sprite || sprite.width!==cell[2]*density){
    sprite=lightFighter(body.image,...cell.slice(0,4),density);
  }
  const limit=(detailed ? 36 : 12)*1024*1024;
  litBytes+=sprite.width*sprite.height*4;
  litFrames.set(cell,sprite);
  while(litBytes>limit){
    const oldest=litFrames.keys().next().value;
    const old=litFrames.get(oldest);
    litBytes-=old.width*old.height*4;
    litFrames.delete(oldest);
  }
  return sprite;
}
// Spread lighting work over idle time instead of blocking the first attack.
function warmCombatFrames(session){
  if(!window.requestIdleCallback)return;
  const jobs=[];
  for(const pose of ["idle","punch","kick","walk","block-high","hurt-light","jump","run"])
    for(const f of session.art)for(const frame of new Set(f.clips[pose].frames))jobs.push([f.body,frame]);
  let index=0;
  function next(deadline){
    if(game!==session || screen!=="battle" || index>=jobs.length)return;
    if(deadline.timeRemaining()>5){
      const [body,frame]=jobs[index++];
      if(body.image)litSprite(body,frame);
    }
    if(index<jobs.length)requestIdleCallback(next);
  }
  requestIdleCallback(next);
}
function drawBody(body,frame,dx,dy,alpha){
  const cell=body.cells[frame],sprite=litSprite(body,frame);
  ctx.globalAlpha=alpha;
  // Avoid browser mipmaps blurring the reconstructed detail when shrinking by less than 2x.
  const smoothing=ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality="low";
  ctx.drawImage(sprite,dx+cell[4]-ASSETS.anchor[0],dy+cell[5]-ASSETS.anchor[1],cell[2],cell[3]);
  ctx.imageSmoothingQuality=smoothing;
  ctx.globalAlpha=1;
}
function drawFighter(f, interpolation) {
  if (game.phase==="fight" && vanished(f)) return;
  const a=f.data;
  const x=f.prevX+(f.x-f.prevX)*interpolation;
  const height=f.prevY+(f.y-f.prevY)*interpolation;
  const y=RULES.ground-height;
  const falling=f.reaction?.rageArt && ["air-fall","knockdown","getup"].includes(f.reaction.type);
  ctx.fillStyle = `rgba(12,22,19,${Math.max(.11,.35-height/490)})`;
  ctx.beginPath();
  const shadowRadius=f.reaction?.type==="knockdown" ? 73 : (a.shadowRadius ?? 43)-height*.095;
  // A double jump can exceed 308 px. Negative radii would stop the animation loop.
  ctx.ellipse(x,RULES.ground+2,Math.max(4,shadowRadius),Math.max(1,8-height*.026),0,0,Math.PI*2);
  ctx.fill();
  ctx.save();
  ctx.translate(Math.round(x*arenaScale)/arenaScale,Math.round(y*arenaScale)/arenaScale);
  ctx.scale(f.dir,1);
  const powered=f.enraged || f.action?.enraged;
  if (powered && (!falling || f.animTime<320)) {
    ctx.save();
    if (game.story && !f.assistOwner && f.i && game.fighters[0].data.id===a.id) ctx.filter="hue-rotate(165deg)";
    effect(a,"ki-aura",f.now,falling?-25:0,a.auraOffsetY ?? 6,
      falling?.73:(a.auraScale ?? .86)*(a.effects["ki-aura"].frames.length===1 ? 1+.03*Math.sin(f.now/145) : 1),falling?.64*(1-f.animTime/320):.74);
    ctx.restore();
  }
  const pose=bodyPose(f);
  const [dx,dy]=a.offsets[pose.frame];
  const alpha=f.assistOwner ? clamp(f.left/300,0,1) : f.invul>0 && !f.reaction && Math.floor(f.now/55)%2 ? .65 : 1;
  const mirrorMatch=!f.assistOwner && f.i===1 && game.fighters[0].data.id===a.id;
  const hold=powered && a.weapon?.holds[pose.frame];
  const poseScale=downPoseScale.get(a)?.get(pose.frame) ?? 1;
  ctx.save();
  ctx.scale(poseScale,poseScale);
  if (mirrorMatch) {ctx.shadowColor=game.story?"#edf8ff":"#71e6d7"; ctx.shadowBlur=10;}
  if (f.assistOwner || mirrorMatch && game.story) drawAssistOutline(a.body,pose.frame,dx,dy,alpha,!f.assistOwner);
  if (hold && !hold.front) drawHeldWeapon(a.fx,a.weapon,hold,dx,dy,alpha);
  drawBody(a.body,pose.frame,dx,dy,alpha);
  if (hold?.front) drawHeldWeapon(a.fx,a.weapon,hold,dx,dy,alpha);
  ctx.restore();
  if (f.reaction?.type==="stun") {
    for (let i=0;i<3;i++) {
      const a=f.now/300+i*2*Math.PI/3;
      const rx=Math.cos(a)*37, ry=-200+Math.sin(a)*9;
      ctx.fillStyle="#ffe298";
      ctx.beginPath();
      ctx.moveTo(rx,ry-7);ctx.lineTo(rx+5,ry);ctx.lineTo(rx,ry+7);ctx.lineTo(rx-5,ry);
      ctx.fill();
    }
  }
  const action=f.action;
  const flight=a.registration[action?.pose] ?? a.registration[action?.name];
  const attackArt=action?.art;
  const sourceFlight=attackArt?.registration[action.name];
  const kickFlame = flight?.legFlames?.[pose.frame];
  if (kickFlame) {
    const [x,y,scale,angle] = kickFlame;
    ctx.save();
    ctx.translate(dx+x,dy+y);
    ctx.rotate(angle);
    effect(attackArt,"kick-flame",action.time,0,0,scale);
    ctx.restore();
  }
  if (sourceFlight?.charge && !action.instrument && !action.fired) {
    const charge=clamp(action.time/action.at,0,1);
    const [x,y]=attackArt === a ?
      sourceFlight.chargeHand ?? sourceFlight.hands?.[Math.min(pose.index,sourceFlight.hands.length-1)] ?? sourceFlight.hand :
      a.registration.skill.chargeHand;
    effect(attackArt,sourceFlight.charge,action.time,x+dx,y+dy,.44+.30*charge);
  }
  ctx.restore();
  if (f.spirits) drawSpirits(f.spirits,x,y,f.dir);
}
function draw(interpolation=1) {
  resizeArena();
  ctx.clearRect(0,0,arenaWidth,arenaHeight);
  ctx.drawImage(arena.image,0,0,arenaWidth,arenaHeight);
  const tone=ctx.createLinearGradient(0,0,0,119);
  tone.addColorStop(0,"#12252091"); tone.addColorStop(1,"#12252000");
  ctx.fillStyle=tone;ctx.fillRect(0,0,960,119);
  ctx.save();
  if (!touch.classList.contains("light") && game.shake) ctx.translate(Math.sin(game.shake*.21)*game.shake*.017,0);
  if (game.story) (game.story.index<3 ? drawRoots : drawChronicle)(game.story,...game.fighters);
  drawEffects(true);
  drawArenaRings(interpolation,false);
  for (const f of game.assists) if (f) drawFighter(f,interpolation);
  for (const f of game.fighters) drawFighter(f,interpolation);
  drawArenaRings(interpolation,true);
  drawHealthPickup(interpolation);
  drawEffects(false);
  for(const p of game.projectiles) {
    if (p.delay>0) continue;
    if (p.ball) {
      drawFootball(p.x,p.y,p.dir,p.elapsed,p.burst,p.burst?p.left/166:1);
      continue;
    }
    const a=p.art;
    const flight=a.registration[p.name];
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.scale(flight.upright ? 1 : p.dir,1);
    const travel=p.shot?.maxHpFraction ? flight.accent ?? flight.travel : flight.travel;
    effect(a,p.burst?flight.impact:travel,p.burst?166-p.left:p.elapsed,0,0,flight.scale*(p.shot?.finale ? 1.5 : 1),p.burst?clamp(p.left/125,0,1):1);
    ctx.restore();
  }
  if (!touch.classList.contains("light")) for(const p of game.particles) {
    ctx.fillStyle=p.color;ctx.globalAlpha=Math.min(p.left/180,1);
    if (p.dust) {
      ctx.globalAlpha*=.44;
      ctx.beginPath();
      ctx.ellipse(p.x,p.y,4+(240-p.left)*.038,2+(240-p.left)*.017,0,0,Math.PI*2);
      ctx.fill();
    } else ctx.fillRect(p.x,p.y,4,4);
  }
  ctx.globalAlpha=1;
  if (game.text.length) {
    const scale = canvas.clientWidth / arenaWidth;
    const fontSize = clamp(10 / scale, 15, 32);
    ctx.font = `${fontSize}px "JFC Minecraft", Tahoma, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.strokeStyle = "#081425";
    ctx.lineWidth = fontSize * .22;
    for (const label of game.text) {
      const inset = ctx.measureText(label.text).width / 2 + ctx.lineWidth + 3;
      const x = clamp(label.x, inset, arenaWidth - inset);
      const y = Math.max(fontSize * 1.35, label.y - (770 - label.left) * .047);
      ctx.fillStyle = label.color;
      ctx.strokeText(label.text, x, y);
      ctx.fillText(label.text, x, y);
    }
  }
  ctx.restore();
}
const quickSkill=touch.querySelector('[data-action="rage-skill"]');
const quickBlast=touch.querySelector('[data-action="rage-blast"]');
function hudText(node,text) {
  if (node.textContent!==text) node.textContent=text;
}
function updateElementMeter(h,f) {
  const icon=f.enraged && ({titan:"stone",sylvia:"seed",raika:"volt",lumen:"prism"}[f.data.id] ?? null);
  const count=icon==="volt" ? f.volts : icon==="prism" ? f.prisms : icon==="stone" ? f.rocks : f.seeds.length;
  const max=icon==="volt" ? 4 : icon==="prism" ? 3 : 5;
  if (h.icon===icon && h.count===count) return;
  h.icon=icon;
  h.count=count;
  if (!icon) {
    h.stacks?.remove();
    return;
  }
  if (!h.stacks) {
    h.stacks=document.createElement("canvas");
    h.stacks.width=160;
    h.stacks.height=32;
    h.stacks.className="element-stacks";
    h.stacks.setAttribute("role","img");
  }
  h.vital.after(h.stacks);
  h.stacks.setAttribute("aria-label",({stone:"Đá",seed:"Hạt",volt:"Điện",prism:"Lăng kính"})[icon]+" "+count+"/"+max);
  const surface=h.stacks.getContext("2d");
  surface.clearRect(0,0,160,32);
  const [sx,sy,w,height]=f.data.fx.cells[f.data.effects[icon].frames[0]];
  for(let i=0;i<max;i++){
    surface.globalAlpha=i<count ? 1 : .24;
    surface.drawImage(f.data.fx.image,sx,sy,w,height,i*32,0,32,32);
  }
}
function updateHUD() {
  battleHud.classList.toggle("air-clearance", game.fighters.some(f=>f.y >= 170));
  for(const f of game.fighters) {
    const h=hud[f.i];
    updateElementMeter(h,f);
    const t=f.assignment;
    if (t) {
      if (!h.task) {
        h.task=document.createElement("span");
        h.task.className="task";
        h.vital.after(h.task);
      }
      const [label,goal,progress]=assignments[t.index];
      const done=progress(t)>=goal;
      h.task.hidden=false;
      h.task.classList.toggle("done",done);
      hudText(h.task,(done?"Đạt":label+" "+progress(t)+"/"+goal)+" · "+Math.ceil((t.until-f.now)/1000)+"s · Trễ "+f.late);
    } else if (h.task) h.task.hidden=true;
    h.hp.style.width=(100*f.hp/f.maxHp)+"%";
    const meter=h["rage-meter"];
    const amount=Math.ceil(f.rage);
    h.rage.style.width=f.rage+"%";
    meter.classList.toggle("active",f.enraged);
    if (meter.getAttribute("aria-valuenow")!==String(amount)) meter.setAttribute("aria-valuenow",String(amount));
    h.guard.style.width=f.guard+"%";
    const scratches=game.meowCount(f);
    hudText(h.vital,`${Math.ceil(f.hp)} HP${scratches ? ` · Meow ${scratches}` : ""}`);
    hudText(h.score,"●".repeat(game.scores[f.i])+"○".repeat(game.wins-game.scores[f.i]));
    const weakened=Boolean(weakening(f));
    h.form.classList.toggle("weakened",weakened);
    const releaseAt=f.fireRing?.releaseAt;
    const zone=f.healingZone;
    const rival=game.fighters[1-f.i];
    const doses=ROSTER[rival.data.id].venom ? game.venomCount(rival) : 0;
    hudText(h.form,doses ? "TRÚNG ĐỘC "+doses+"/3" :
      f.weakened?.frost && f.weakened.until>f.now ? "SƯƠNG GIÁ" :
      f.enraged && f.data.id==="aria" ? (isCalm(f) ? "BÌNH TÂM" : "PHẪN NỘ") :
      f.enraged && f.beats ? "NHỊP "+f.beats+"/3 · "+Math.ceil((f.beatsUntil-f.now)/1000)+"s" :
      f.enraged && f.data.id==="manhhung" ? "ĐỘNG NĂNG "+f.kinetic+"/5" :
      f.enraged && f.data.id==="huongly" ? "QUỸ "+Math.floor(f.budget)+"/100" :
      f.rootUntil>f.now ? "BỊ TRÓI" :
      f.garden ? "VƯỜN "+Math.ceil((f.garden.expiresAt-f.now)/1000)+"s" :
      zone ? `CHÚ TÂM ${Math.max(1,Math.ceil((zone.endsAt-f.now)/1000))}s` :
      releaseAt!=null ? `FLAME ON! ${Math.max(1,Math.ceil((releaseAt-f.now)/1000))}s` :
      f.fireRing ? "LỬA ĐỊA NGỤC" : weakened ? "SUY YẾU" : f.balance ? "CÂN BẰNG" :
      game.practice?.infinite && !f.i && f.enraged ? "NỘ VÔ HẠN" :
      f.enraged ? (game.permanentRage ? "CUỒNG NỘ" : "ĐANG NỘ") : f.rage>=RULES.rageMax ? "NỘ KHÍ ĐẦY" : "NỘ KHÍ");
  }
  const [player,opponent]=net?.side ? [game.fighters[1],game.fighters[0]] : game.fighters;
  const profile=ROSTER[player.data.id];
  const hasPassive=hasRagePassive(profile);
  const copyingFire=profile.copyBlast && ROSTER[opponent.data.id].fire;
  const skillReady=!hasPassive && (player.balance || player.rage >= (profile.balance?.cost ?? MOVES.skill.cost)) &&
    !(profile.fire && player.fireRing) && (!copyingFire || fireReleaseReady(player,opponent));
  const blastReady=!hasPassiveBlast(profile) && player.rage >= MOVES.blast.cost && (!profile.fire || fireReleaseReady(player));
  const available=pad.held.has("crouch") ? blastReady : skillReady || (!pad.held.has("high") && blastReady);
  quickSkill.disabled=!player.enraged || !skillReady;
  quickBlast.disabled=!player.enraged || !blastReady;
  powerButton.classList.toggle("charged",player.enraged ? available : player.rage >= RULES.rageMax);
  hudText(byId("timer"),game.roundMs?String(Math.ceil(game.timer/1000)):"∞");
  const floor=towerFight?.checkpoint.floor;
  const floors=towerFight?.campaign.floors;
  const story=game.story;
  byId("story-status").hidden=!story || paused || game.phase!=="fight";
  if (story) hudText(byId("story-status"),story.status(...game.fighters));
  hudText(byId("round"),story ? (story.index+1)+"/18" : floors ? `${floor+1}/${floors.length}` : game.training ? "Tập" : "Hiệp "+game.round);
  if (game.training) {
    const {hits,damage,best,chain}=game.practice;
    const result=byId("practice-result");
    const current=`${hits} đòn · ${practiceNumber.format(damage)} sát thương`;
    if (result.textContent!==current) result.textContent=current;
    const name=byId("practice-chain");
    if (name.textContent!==chain) name.textContent=chain;
    name.hidden=!chain;
    hudText(byId("practice-best"),`Dài nhất ${best} đòn`);
  }
  const result=game.roundWinner==null ? "Hòa" : offlineMatch ? `Người ${game.roundWinner+1} thắng` :
    game.roundWinner===(net?.side ?? 0) ? "Bạn thắng" : net ? "Đối thủ thắng" : "Máy thắng";
  const roundTitle=story ? story.index%3===2 ? "Trùm · "+ROSTER[story.mission.fighter].name : "Màn "+(story.index+1) : floor!==undefined ? `Tầng ${floor+1}` : "Hiệp "+game.round;
  const title=game.phase==="ready"?roundTitle:game.phase==="roundEnd"?game.decidedBy:shout>0?"Đấu!":"";
  byId("banner").hidden=!title || paused || game.phase==="matchEnd";
  hudText(byId("banner-title"),title);
  hudText(byId("banner-detail"),game.phase==="roundEnd"?result:"");
  const over=game.phase==="matchEnd";
  const waiting=Boolean(waitingForOfflineGamepads());
  const towerResult=over ? towerFight?.result : null;
  touch.classList.toggle("resting",paused||over);
  byId("fight-overlay").hidden=!(paused||over);
  byId("story-next").hidden=byId("story-return").hidden=!(story && over);
  if (story && over) rootsOutcome(story);
  else if (towerResult) {
    const {complete,cleared,next}=towerResult;
    byId("overlay-title").textContent=complete ? "Chinh phục tháp" : next ? `Qua tầng ${cleared}` : `Dừng ở tầng ${floor+1}`;
    byId("overlay-detail").textContent=next ?
      `Tầng ${next.floor+1} gặp ${ROSTER[floors[next.floor].fighter].name} · ${Math.ceil(next.hp)} HP` :
      `${complete ? "Đã qua" : result+" · Đã qua"} ${cleared}/${floors.length} tầng`;
  } else {
    byId("overlay-title").textContent=over?result+" trận":"Tạm dừng";
    byId("overlay-detail").textContent=over ? `Tỷ số ${game.scores.join(" – ")}${waiting ? " · Chờ kết nối tay cầm để đấu lại" : ""}` :
      waiting ? "Kết nối lại tay cầm. Với tay cầm khác, bấm A / ✕ để nhận lại chỗ." : "";
  }
  byId("resume").hidden=over;
  byId("resume").disabled=waiting;
  byId("rematch").hidden=Boolean(towerFight || net || story);
  byId("rematch").disabled=waiting;
  towerNext.hidden=!towerResult?.next;
  towerRestart.hidden=!towerResult || Boolean(towerResult.next);
  towerReturn.hidden=!towerResult;
  byId("pause").disabled=over || waiting || !!net;
}
function frame(now) {
  const dt=Math.min(Math.max(0,now-last),net ? 100 : 67);
  last=now;
  if (download.open || needsLandscape()) { requestAnimationFrame(frame); return; }
  pollGamepad();
  if(game) {
    if(!paused&&!guide.open&&!practiceDialog.open) {
      // Catch up gently when several real inputs are already queued.
      const ahead=net?net.received-net.tick:0;
      const rate=game.training ? game.practice.speed/100 : ahead>1 ? 1+Math.min(.25,ahead*.04) : 1;
      dtCarry+=dt*rate;
      shout=Math.max(0,shout-dt);
      const step=1000/60;
      while(dtCarry>=step) {
        const prior=game.phase;
        if(game.proof&&!game.proof.sent){
          recordControls(game.proof,pad);
          if(offlineMatch)recordControls(game.proof.otherPad,playerInputs[1].pad);
        }
        if(net){
          if(!onlineStep(net)){bufferOnline(net);dtCarry=step;break;}
        } else game.step(step,[pad,offlineMatch ? playerInputs[1].pad : game.cpu(step)]);
        if (game.soundEvents.length) {
          for (const [name,x] of game.soundEvents) playSound(name,x);
          game.soundEvents.length=0;
        }
        if(prior==="ready"&&game.phase==="fight") { shout=450; playSound("fight"); }
        if(prior==="fight"&&game.phase==="roundEnd") {
          if(game.decidedBy==="K.O.") playSound("ko");
          if(towerFight) settleTowerFloor();
          if(game.story)settleRoots(game);
          if(game.proof&&(game.scores.includes(game.wins)||game.endOnDraw&&game.roundWinner===null))submitResult(game,game.proof);
        }
        if(prior!=="matchEnd"&&game.phase==="matchEnd") {
          syncMusic();
          updateHUD();
          const nextButton=game.story ? byId("story-next") : net ? byId("net-return") : towerFight ? towerFight.result?.next ? towerNext : towerRestart : byId("rematch");
          nextButton.focus({preventScroll:true});
        }
        for (const input of playerInputs) clearInputEdges(input.pad);
        dtCarry-=step;
      }
    }
    if (!paused && !document.hidden) {
      draw(clamp(dtCarry/(1000/60),0,1));
      updateHUD();
    }
  }
  requestAnimationFrame(frame);
}
const allArt=[...ASSETS.stages,...Object.values(ASSETS.fighters).flatMap(f=>[f.body,f.fx]),healthPickupArt];
const pendingArt=new Map();
function releaseUnusedArt(required) {
  for (const asset of allArt) if (!required.includes(asset)) {
    assistOutlines.delete(asset);
    delete asset.image;
    delete asset.loadedCells;
  }
}
function cancelUnused(required) {
  for (const [asset,request] of pendingArt) if (!required.includes(asset)) {
    pendingArt.delete(asset);
    request.image.removeAttribute("src");
  }
}
function duelArt(cast,stage,pickup=false) {
  const ids=new Set(cast.flatMap(f=>[f.id,...(ROSTER[f.id].assists ?? [])]));
  return [stage,...(pickup?[healthPickupArt]:[]),...Array.from(ids,id=>ASSETS.fighters[id]).flatMap(f=>[f.body,f.fx])];
}
// Select a single atlas per fighter. Low-memory devices and metered connections
// retain the compact atlas. The logical cell dimensions never change.
function preferHD(){
  const connection=navigator.connection;
  return !touch.classList.contains("light") && !connection?.saveData &&
    (connection?.downlink ?? 10)>=7 &&
    !["slow-2g","2g","3g"].includes(connection?.effectiveType) &&
    (navigator.deviceMemory ?? 8)>=4 &&
    Math.min(innerWidth,innerHeight*16/9)*(devicePixelRatio||1)>=1200;
}
function decodeArt(asset,cast) {
  if (asset.image) return Promise.resolve();
  if (pendingArt.has(asset)) return pendingArt.get(asset).task;
  const image=new Image();
  image.fetchPriority="high";
  const hd=asset.hd && cast.some(f=>f.body===asset) && preferHD() ? asset.hd : null;
  image.src=hd?.uri ?? asset.uri;
  const expire=()=>image.removeAttribute("src");
  // Two sprite sheets share bandwidth. Do not discard a nearly complete
  // download just because a second fighter was selected.
  const wait=asset.cells ? 90000 : 45000;
  let timeout=setTimeout(expire,wait);
  let source=hd;
  const task=image.decode().catch(error=>{
    if (!hd || pendingArt.get(asset)?.image!==image) throw error;
    source=null;
    clearTimeout(timeout);
    timeout=setTimeout(expire,wait);
    image.src=asset.uri;
    return image.decode();
  }).then(()=>{
    if (pendingArt.get(asset)?.image===image) {
      if(asset.hd) asset.loadedCells=source?.cells;
      asset.image=image;
    }
  }).finally(()=>{
    clearTimeout(timeout);
    if (pendingArt.get(asset)?.image===image) pendingArt.delete(asset);
  });
  pendingArt.set(asset,{task,image});
  return task;
}
const download=byId("download");
let loadSequence=0;
download.oncancel=event=>{event.preventDefault();byId("cancel-art").click()};
byId("cancel-art").onclick=()=>{
  if(net) leaveOnline();
  loadSequence++;
  cancelUnused([]);
  download.close();
  if (game) show("setup");
};
async function prepareDuel(assets,cast,done) {
  if(screen!=="battle")releaseUnusedArt(assets);
  const seq=++loadSequence, status=download.querySelector("p"), retry=byId("retry-art");
  if (!download.open) download.showModal();
  retry.hidden=true;
  const bar=download.querySelector("progress");
  bar.max=assets.length;
  function progress() {
    bar.value=assets.filter(asset=>asset.image).length;
    status.textContent="Đang tải trận · "+bar.value+"/"+bar.max;
    download.querySelector("b").textContent=Math.round(100*bar.value/bar.max)+"%";
  }
  progress();
  try {
    await Promise.all(assets.map(async asset=>{
      await decodeArt(asset,cast);
      if (seq===loadSequence) progress();
    }));
  } catch {
    if (seq!==loadSequence) return;
    loadSequence++;
    cancelUnused([]);
    status.textContent="Tải hình thất bại. Kiểm tra kết nối mạng.";
    retry.hidden=false;
    retry.onclick=()=>prepareDuel(assets,cast,done);
    return;
  }
  if (seq!==loadSequence) return;
  download.close();
  done();
}
let warmTimer;
function warmSelection() {
  clearTimeout(warmTimer);
  warmTimer=setTimeout(()=>{
    if (screen!=="setup" || download.open || mode==="online") return;
    const floor=mode==="story" ? ROOTS[storyIndex] : TOWER_CAMPAIGNS[mode]?.floors[0];
    const stageId=floor?.stage ?? document.querySelector("input[name=stage]:checked")?.value;
    const stage=ASSETS.stages.find(s=>s.id===stageId) ?? ASSETS.stages[0];
    const cast=[selectedFighter(0),floor?.fighter ?? selectedFighter(1)].map(id=>ASSETS.fighters[id]);
    const required=duelArt(cast,stage);
    cancelUnused(required);
    // Share in-flight decodes with Start. Keep only the current selection in memory.
    releaseUnusedArt(required);
    Promise.allSettled(required.map(asset=>decodeArt(asset,cast)));
  },180);
}
byId("stage-picks").addEventListener("change",warmSelection);
function loadArtwork() {
  byId("shell").style.setProperty("--cover",'url("'+new URL(ASSETS.cover,document.baseURI).href+'")');

  artwork=true;
  updateOfflineSetup();
  byId("tower-continue").disabled=false;
  byId("loading").textContent="";
}
loadArtwork();
setupClub();
requestAnimationFrame(frame);
