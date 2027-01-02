// Round once, after all modifiers. Ignore floating point noise at integer boundaries.
const combatPoints = n => Math.ceil(n - 1e-9);
const PRACTICE_BARS = 10;
const RULES = {
  rageMax: 100, rageGainPerSecond: 2, rageDrainPerSecond: 5.5,
  rageOnDamageDealt: .375, rageOnDamageTaken: .25, enragedDamage: 1.5,
  left: 64, right: 896, ground: 445, minimumGap: 72,
  jumpSpeed: 870, jumpGravity: 1720, airSpeedMultiplier: 1.42,
};
const MOVES = {
  punch: { damage: 14, range: 102, guard: 16, reaction: "hurt-light", push: 115 },
  kick: { damage: 24, range: 132, guard: 27, reaction: "hurt-heavy", push: 185 },
  throw: { damage: 31, range: 89, guard: 0, reaction: "air-fall", push: 225 },
  skill: { damage: 34, range: 169, guard: 37, reaction: "stun", push: 175, cost: 25 },
  "punch-high": { damage: 15, range: 111, guard: 16, reaction: "hurt-light", push: 122, level: "high", band: [130, 212] },
  "kick-high": { damage: 23, range: 137, guard: 29, reaction: "air-fall", push: 179, level: "high", band: [110, 213] },
  "punch-low": { damage: 12, range: 103, guard: 17, reaction: "hurt-light", push: 100, level: "low", band: [15, 83] },
  "kick-low": { damage: 19, range: 132, guard: 26, reaction: "knockdown", push: 166, level: "low", band: [0, 60] },
  blast: { damage: 44, range: 0, guard: 47, reaction: "knockdown", push: 250, cost: 40 },
};
const NOTE_IMPACT = { ...MOVES.blast, guard: 9, reaction: "hurt-light", push: 34 };
const PDP_LIFETIME = 5000;
const PDP_DAMAGE = .5;
const HEALTH_ABSORPTION_MS = 420;
const ROSTER = {
  nam: {grade:"S", name: "Thầy Lương Vũ Nam", speed: 216, skill: "Dịch chuyển tức thời", blast: "Kamehahaha",
    damage: {punch:14, kick:24, blast:50},
    teleport:{vanish:250,duration:3000,boost:.50,comboWindow:1000,comboDamage:.50},
    specials:{blast:{maxHpFraction:.10,charge:500,fixedCharge:true,reaction:"knockdown",hitRadius:27,sweepLaunch:true}} },
  ha: {grade:"S", name: "Cô Đỗ Phương Hà", speed: 231, skill: "Chưởng Ngọc", blast: "Chưởng Ki Đỏ",
    damage: {punch:12, kick:22, skill:40, blast:50},
    specials: {skill:{maxHpFraction:.05, push:750, reaction:"hurt-heavy"},
      blast:{maxHpFraction:.05, push:1140, reaction:"hurt-heavy"}} },
  duong: {grade:"S", name: "Cô Bùi Thùy Dương", speed: 224, skill: "Chọc đinh ba", blast: "Phi đinh ba",
    damage: {punch:13, kick:23, skill:45, blast:45}, fixedSpecialDamage: true,
    blastDot: {fraction:.01, interval:500, duration:3500},
    sounds: {skill:"swing-heavy", blast:"throw"} },
  dat: {grade:"S", name: "Thầy Bùi Văn Đạt", speed: 227, skill: "Trống điện", blast: "Hợp âm piano",
    damage: {punch:13, kick:23},
    rhythm:{radius:215, duration:4000, range:480} },
  an: {grade:"S", name: "Thầy Đỗ Kiều Đức An", speed: 220, skill: "Pick thủ", blast: "Forehand Drive",
    hurtbox: {standing:210, crouch:124}, damage: {punch:14, kick:24},
    punchPassive: {bonus:.03, speed:680, lifetime:1050, hitstop:66},
    projectiles: {blast:{speed:780, shots:[{damage:50, maxHpFraction:.10, stun:1000}]}} },
  kim: {grade:"S", name:"Thầy Nguyễn Kim", speed:228, skill:"Bậc thầy võ thuật", blast:"Cú đá nghiêm túc",
    damage:{punch:14,kick:24,blast:60}, rageNormalMultiplier:2,
    specials:{blast:{missingHpFraction:.20, push:1300, reaction:"knockdown", melee:true,
      range:175, band:[38,110], jump:485, lunge:480}},
    sounds:{blast:"swing-heavy"} },
  quang: {grade:"S", name:"Thầy Nghiêm Xuân Quang", speed:220, skill:"Chiến lược số 1", blast:"Chiến lược số 4",
    hurtbox:{standing:210,crouch:124}, damage:{punch:14,kick:24},
    specials:{
      skill:{melee:true, description:"Thủ đinh tấn, đấm liên hoàn", hits:[
        {damage:10, range:157, band:[109,153], push:36, reaction:"hurt-light", sound:"swing-light"},
        {damage:10, range:163, band:[109,153], push:45, reaction:"hurt-light", sound:"swing-light"},
        {damage:20, maxHpFraction:.10, range:172, band:[109,153], push:195, reaction:"hurt-heavy", sound:"swing-heavy"},
      ]},
      blast:{melee:true, description:"Đạp chân trái hai lần đẩy lùi xa, rồi dịch chuyển đạp chân phải đánh ngã", hits:[
        {damage:10, range:177, band:[53,148], push:720, advance:840, reaction:"hurt-heavy", sound:"swing-heavy"},
        {damage:20, range:177, band:[58,153], push:1200, advance:0, reaction:"hurt-heavy", sound:"swing-heavy"},
        {damage:30, maxHpFraction:.10, range:175, band:[74,147], push:1000, reaction:"knockdown", sound:"swing-heavy"},
      ]},
    } },
  khiem: {grade:"SS", name:"Thầy Hồ Ngọc Bảo Khiêm", speed:219, skill:"Kịch Nghệ Ứng Tác", blast:"Anh em PDP",
    hurtbox:{standing:202,crouch:117}, damage:{punch:14,kick:24}, copyBlast:true,
    assists:["nam","duong","dat","kim","quang"] },
  vananh: {grade:"S", name:"Cô Lê Thị Vân Anh", speed:224, skill:"Khỏe mạnh và cân bằng", blast:"Dâu Dứa Tấn Công",
    hurtbox:{standing:194,crouch:112}, damage:{punch:13,kick:23},
    balance:{cost:4,damage:.10,speed:.10,leech:.10},
    spirits:{duration:5000,damage:.30,leech:.15} },
  minh: {grade:"SS", name:"Thầy Hoàng Cao Minh", speed:220, skill:"Youtuber nổi tiếng", blast:"Sự kiện tuyệt vời",
    hurtbox:{standing:215,crouch:125}, damage:{punch:14,kick:24},
    rageBoost:{movement:.20,attack:.20,leech:.10},
    projectiles:{blast:{speed:740,lifetime:1300,light:true,sound:"blast-an",shots:[
      {damage:30,weaken:{duration:3000,movement:.30,attack:.20,damage:.10}},
    ]}} },
  huong: {grade:"S", name:"Cô Nguyễn Thị Diệu Hương", speed:226, skill:"Meow", blast:"Meow Meow",
    hurtbox:{standing:197,crouch:113}, damage:{punch:13,kick:23},
    meow:{duration:10000,interval:1000,totalFraction:.01,limit:10},
    specials:{blast:{melee:true, rush:{range:500,gap:78}, hits:Array.from({length:10},(_,i)=>({
      damage:8,maxHpFraction:.01,range:112,band:[21,205],push:i===9 ? 165 : 21,
      reaction:"hurt-heavy",sound:i===9 ? "swing-heavy" : "swing-light",hitstop:i===9 ? 68 : 28,
    }))}} },
  huyentrang: {grade:"S", name:"Cô Huyền Trang", speed:224, skill:"Chữa lành", blast:"Chú tâm",
    hurtbox:{standing:196,crouch:113}, damage:{punch:13,kick:23},
    recovery:{interval:10000,heal:10,missingHpFraction:.10},
    healingZone:{radius:250,duration:10000,interval:1000,heal:4/3,maxHpFraction:.04/3,enemyDamageScale:.50} },
  manhhung: {grade:"SS", name:"Mr. Mạnh Hùng",speed:218,skill:"Lực phản tác dụng",blast:"Cú sút Magnus",
    hurtbox:{standing:212,crouch:125},damage:{punch:14,kick:24},newton:true,ballRange:620},
  huongly: {grade:"SS", name:"Ms. Hương Ly",speed:225,skill:"Cân đối ngân sách",blast:"Nốt cao",
    hurtbox:{standing:202,crouch:120},damage:{punch:13,kick:23},finance:true},
  thuhien: {grade:"SSS", name:"Ms. Thu Hiền",speed:222,skill:"Giao việc",blast:"Đánh giá OKR",
    hurtbox:{standing:202,crouch:120},damage:{punch:14,kick:24},okr:true,dropRange:600},
  boreas: {grade:"A", name:"Boreas",system:"fantasy",speed:204,skill:"Sương giá",blast:"Thương băng",
    hurtbox:{standing:216,crouch:126},damage:{punch:16,kick:25},frost:true,
    projectiles:{blast:{speed:730,range:570,hitRadius:20,sound:"blast-an",shots:[{damage:42,maxHpFraction:.05,ice:true}]}}},
  vesper: {grade:"B", name:"Vesper",system:"fantasy",speed:241,skill:"Tẩm độc",blast:"Phản ứng độc",
    hurtbox:{standing:200,crouch:116},damage:{punch:12,kick:21},venom:{fraction:.005,interval:1000,duration:5000},
    projectiles:{blast:{speed:650,range:490,hitRadius:24,sound:"throw",shots:[{damage:38,catalyst:true}]}}},
  aria: {grade:"A", name:"Aria",system:"fantasy",speed:225,skill:"Nhịp tim",blast:"Cộng hưởng",
    hurtbox:{standing:201,crouch:117},damage:{punch:13,kick:22},empathy:true,
    projectiles:{blast:{speed:720,range:560,hitRadius:26,sound:"blast-an",shots:[{damage:48}]}}},
  raika: {grade:"B", name:"Raika",system:"fantasy",speed:253,skill:"Tích Điện",blast:"Thiên Lôi",element:"raika",
    hurtbox:{standing:198,crouch:115},damage:{punch:12,kick:21}},
  lumen: {grade:"A", name:"Lumen",system:"fantasy",speed:215,skill:"Quang Thuẫn",blast:"Nhật Thực",element:"lumen",
    hurtbox:{standing:202,crouch:117},damage:{punch:14,kick:22}},
  noctis: {grade:"A", name:"Noctis",system:"fantasy",speed:243,skill:"Ám Ảnh",blast:"Song Trùng",element:"noctis",
    hurtbox:{standing:212,crouch:123},damage:{punch:14,kick:23}},
  titan: {grade:"B", name:"Titan", system:"fantasy", speed:185, attackRate:.9, skill:"Thạch Giáp Bất Diệt", blast:"Địa Chấn",
    hurtbox:{standing:223,crouch:130}, damage:{punch:18,kick:28}, element:"titan" },
  sylvia: {grade:"A", name:"Sylvia", system:"fantasy", speed:225, skill:"Hạt Giống Ký Sinh", blast:"Vườn Địa Đàng",
    hurtbox:{standing:195,crouch:113}, damage:{punch:13,kick:21}, element:"sylvia" },
  zephyr: {grade:"A", name:"Zephyr", system:"fantasy", speed:265, attackRate:1.1, skill:"Bước Chân Của Gió", blast:"Bão Tố Thiên Không",
    hurtbox:{standing:205,crouch:119}, damage:{punch:12,kick:20}, element:"zephyr",
    rageBoost:{movement:.25} },
  go: {grade:"SS", name:"Blackhole", system:"fantasy", speed:220, skill:"Màn Trọng Lực", blast:"Hố Đen Tím",
    hurtbox:{standing:212,crouch:123}, damage:{punch:14,kick:24},
    rageWard:{full:.10,empty:.90},
    projectiles:{blast:{speed:460,lifetime:1850,hitRadius:63,sound:"blast-an",shots:[
      {damage:10,missingHpFraction:.35},
    ]}} },
  hoavien: {grade:"SS", name:"Hỏa Viên", system:"fantasy", speed:225, skill:"Lửa địa ngục", blast:"Flame on!",
    hurtbox:{standing:200,crouch:117}, damage:{punch:13,kick:23},
    fire:{radius:150,interval:1000,damage:5,maxHpFraction:.01,
      burst:{radius:300,delay:5000,damage:50,maxHpFraction:.10}} },
  aquamarine: {grade:"SS", name:"Aquamarine", system:"fantasy", speed:223, skill:"Dịch chuyển", blast:"Dòng nước bất tận",
    hurtbox:{standing:201,crouch:117}, damage:{punch:13,kick:23},
    teleport:{vanish:250,retreatRange:600,boost:.50,untilRage:true},
    punchPassive:{ability:"blast",range:500,bonus:0,cost:3,damageOnly:true,speed:710,lifetime:1080,hitstop:0,sound:"blast-an"} },
};
const REACTION_TIME = { "hurt-light": 200, "hurt-heavy": 250, stun: 900, "air-juggle": 420, knockdown: 1000, "air-fall": 2000, getup: 450, parry: 230 };
const CPU = { easy: [335, 245, .20, .35], normal: [190, 160, .43, .62],
  hard: [124, 108, .65, .82], nightmare: [84, 79, .75, .95] };
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const hasPassiveBlast = profile => profile.punchPassive?.ability==="blast";
const hasRagePassive = profile => Boolean(profile.punchPassive && !hasPassiveBlast(profile) || profile.rageNormalMultiplier ||
  profile.newton || profile.okr || profile.finance || profile.element || profile.rageBoost || profile.rageWard || profile.meow || profile.recovery ||
  profile.frost || profile.venom || profile.empathy);
const isCalm = f => f.hp > f.maxHp / 2;
const rageBoost = f => !f.enraged ? null : ROSTER[f.data.id].finance ?
  {attack:f.budget>=20 ? .15:0,movement:f.budget>=40 ? .15:0,leech:f.budget>=60 ? .15:0} :
  ROSTER[f.data.id].empathy ? (isCalm(f) ? {leech:.18} : {attack:.30,movement:.20}) : ROSTER[f.data.id].rageBoost;
const assignments = [
  ["Trúng",2,t=>t.hits],["Gây ST",30,t=>Math.floor(t.damage)],
  ["Đi",250,t=>Math.floor(t.distance)],["Đấm + đá",2,t=>Number(t.punch)+Number(t.kick)],
  ["Đá",1,t=>Number(t.kick)]
];
function rageWardSlow(fighter) {
  const ward = ROSTER[fighter.data.id].rageWard;
  if (!fighter.enraged || !fighter.hp || !ward) return 0;
  return ward.empty + (ward.full - ward.empty) * fighter.rage / RULES.rageMax;
}
function weakening(f) {
  const w=f.weakened?.until>f.now ? f.weakened : null;
  if (!f.late) return w;
  return {movement:1-(1-f.late*.1)*(1-(w?.movement||0)),attack:1-(1-f.late*.1)*(1-(w?.attack||0)),
    damage:1-(1-f.late*.05)*(1-(w?.damage||0))};
}
const stoneArmor = f => f.enraged && f.data.id==="titan" && !(f.brokenUntil>f.now);
const insideGarden = (owner,f) => owner.garden && owner.garden.active &&
  Math.hypot(f.x-owner.garden.x,f.y)<=owner.garden.radius;
const vanished = fighter => Boolean(fighter.action?.teleport && !fighter.action.fired || fighter.action?.element==="noctis" && fighter.action.time>=100 && fighter.action.time<310);
function fireReleaseReady(owner, source=owner) {
  return Boolean(source.fireRing && (source===owner ? source.fireRing.releaseAt===null : !owner.fireRing));
}
function inHealingZone(owner, fighter) {
  const zone=owner.healingZone;
  return Boolean(zone && owner.hp>0 && owner.enraged && owner.now+1e-7<zone.endsAt &&
    Math.abs(fighter.x-zone.x)<=zone.rule.radius);
}
const movePriority = { throw:1, punch:2, kick:3, skill:4, blast:4 };
const edge = (pad, action) => pad.tap.has(action);
const attackHeld = pad => pad.attackHeld ?? pad.held;
const pressed = (pad, action) => edge(pad, action) || attackHeld(pad).has(action);
const hasAttackInput = pad => edge(pad,"punch") || edge(pad,"kick") || edge(pad,"power") ||
  edge(pad,"high") || edge(pad,"crouch");
const normalFamily = name => name?.startsWith("punch") ? "punch" : name?.startsWith("kick") ? "kick" : "";
const hitReaction = reaction => ["hurt-light","hurt-heavy","stun","air-juggle"].includes(reaction?.type);
const LINK_WINDOW = 100;
const CHORD_WINDOW = 100;
const CHAIN_WINDOW = 175;
const MOTION_WINDOW = 340;
const CHAIN_STYLES = {
  advance: {velocity:315, trail:true}, retreat: {velocity:-205, range:155, push:35},
  approach: {lead:"run", velocity:560, range:121, trail:true},
  slide: {lead:"run", velocity:525, pose:"kick-low", push:45, trail:true},
  overhead: {lead:"jump", hop:185, pose:"punch-high", level:"high", band:[78,190], velocity:325},
  antiair: {band:[105,245]}, launch: {launch:410, band:[74,229], push:40},
  pop: {launch:305, band:[70,221], push:36}, airLink: {lead:"jump", hop:170, band:[64,232]},
  dizzy: {startup:1.18, stun:400, hitstop:105, velocity:380, push:44, hold:42},
  press: {push:145, hitstop:80, safe:122, velocity:260},
  sweep: {reaction:"knockdown", push:215, hitstop:93},
  drive: {push:485, hold:45, hitstop:98, velocity:325, shake:132},
  retreatKick: {push:145, velocity:-290, range:167, hitstop:78},
  airFinish: {reaction:"air-fall", launch:375, push:180, band:[53,246], hitstop:95},
  airDrive: {reaction:"air-fall", launch:255, push:490, hold:45, band:[45,242], hitstop:100, shake:135},
};
function chainRecipe(level, name, pattern, styles={}) {
  return {level,name,steps:pattern.split(" ").map((part,index)=>{
    const [motion, token] = part.includes("/") ? part.split("/") : [null,part];
    return {motion,token,style:styles[index]};
  })};
}
const CHAIN_RECIPES = [
  chainRecipe(0,"Tam liên áp sát","P P FP",{2:"press"}),
  chainRecipe(0,"Quét ngã nhanh","DP P DK",{2:"sweep"}),
  chainRecipe(0,"Liên hoàn đẩy xa","P K FK",{2:"drive"}),
  chainRecipe(0,"Đánh rút giữ tầm","P BP BK",{2:"retreatKick"}),
  chainRecipe(1,"Đổi tầng ép góc","DP DK FP FK",{3:"drive"}),
  chainRecipe(1,"Lao kích đột ngột","F/FP P FK",{2:"drive"}),
  chainRecipe(1,"Thoát góc phản công","BP BK FP DK",{3:"sweep"}),
  chainRecipe(1,"Chặn trên quét dưới","UP P K DK",{3:"sweep"}),
  chainRecipe(1,"Bổ đầu phá ngồi thủ","DP F/DP K FK",{3:"drive"}),
  chainRecipe(2,"Hất tung dứt điểm","P P UK FP",{3:"airFinish"}),
  chainRecipe(2,"Đá móc nối không","DP UK UP FK",{2:"airLink",3:"airDrive"}),
  chainRecipe(2,"Lướt thấp đảo tầng","D/FK UP P FK",{1:"pop",3:"airDrive"}),
  chainRecipe(2,"Đá xoay gây choáng","BP P B/FK DK",{2:"dizzy",3:"sweep"}),
  chainRecipe(2,"Liên hoàn toàn diện","F/FP DP UK P FK",{4:"airDrive"}),
];
const CHAIN_VARIANTS = {"F/FP":"approach", "D/FK":"slide", "F/DP":"overhead", FP:"advance", BP:"retreat", BK:"retreat", UP:"antiair", UK:"launch"};
const chainDirection = (direction, facing) => direction === "crouch" ? "D" :
  direction === (facing > 0 ? "right" : "left") ? "F" : "B";
const isChainDirection = action => action === "left" || action === "right" || action === "crouch";
function chainCommand(f, other, pad) {
  const facing = vanished(other) || f.x === other.x ? f.dir : f.x < other.x ? 1 : -1;
  const move = edge(pad,"kick") ? "kick" : edge(pad,"punch") ? "punch" : null;
  const inputs = pad.chainInputs?.length ? pad.chainInputs : [...pad.tap].map(action=>({action}));
  const directions = f.chainDirections.filter(input=>f.now-input.at<=MOTION_WINDOW);
  const motions = new Set(directions.filter(input=>input.at<f.now).map(input=>input.direction));
  let held = attackHeld(pad);
  for (const input of inputs) {
    if (isChainDirection(input.action)) directions.push({direction:chainDirection(input.action,facing),at:f.now,bufferFrame:input.bufferFrame});
    if (move && input.action === move) {
      if (input.held) held = input.held;
      for (const direction of directions) {
        if (direction.bufferFrame !== undefined && direction.bufferFrame !== input.bufferFrame) motions.add(direction.direction);
      }
    }
  }
  f.chainDirections = move ? [] : directions.slice(-8);
  if (!move) return null;
  const horizontal = held.has("left") !== held.has("right") ? chainDirection(held.has("left") ? "left" : "right",facing) : "";
  const modifier = held.has("crouch") ? "D" : held.has("high") ? "U" : horizontal;
  return {move, token:modifier+(move === "punch" ? "P" : "K"), facing, motions, held};
}
function matchChain(command, previous) {
  if (!command) return null;
  const index = previous ? previous.index+1 : 0;
  const routes = (previous?.routes ?? CHAIN_RECIPES).filter(route=>{
    const step = route.steps[index];
    return step?.token === command.token && (!step.motion || command.motions.has(step.motion));
  });
  if (!routes.length) return null;
  const step = routes[0].steps[index];
  const finish = routes.find(route=>route.steps.length === index+1);
  const style = CHAIN_STYLES[step.style ?? CHAIN_VARIANTS[step.motion ? `${step.motion}/${step.token}` : step.token]];
  return {routes,index,finish,style,command};
}
function rageChord(pad, bufferedPower = false) {
  if (edge(pad,"rage-blast")) return "blast";
  if (edge(pad,"rage-skill")) return "skill";
  if (pressed(pad,"power") || bufferedPower) {
    if (edge(pad,"crouch")) return "blast";
    if (edge(pad,"high")) return "skill";
  }
  if (edge(pad,"power")) {
    if (pressed(pad,"crouch")) return "blast";
    if (pressed(pad,"high")) return "skill";
  }
  return null;
}
const NORMAL_LINK_STUN = 333;
const MAX_NORMAL_CANCELS = 2;
const COMBO_ADVANCE = 305;
const blankPad = () => ({ held: new Set(), tap: new Set(), dash: 0, chainInputs: [] });
const hurtHeight = f => {
  const box = ROSTER[f.data.id].hurtbox;
  return f.crouch ? box?.crouch ?? 107 : box?.standing ?? 195;
};
function faceOpponent(f, other) {
  if (f.hp > 0 && !f.action && !f.reaction && f.x !== other.x && !vanished(other)) {
    f.dir = f.x < other.x ? 1 : -1;
  }
}
function motionKind(f, name = f.anim) {
  for (const kind of ["walk", "run", "jump"]) {
    if (name === kind || name === f.data.forms[kind]) return kind;
  }
  return null;
}
function baseDamage(profile, name) {
  const move = MOVES[name];
  const family = name.split("-")[0];
  return (profile.damage[family] ?? MOVES[family].damage) + move.damage - MOVES[family].damage;
}

class Duel {
  constructor(fighters, {seconds=99, bars=5, bestOf=3, difficulty="normal", training=false, endOnDraw=false,
    permanentRage=false, pickup=null} = {}, random=Math.random) {
    this.art = fighters;
    this.maxHp = (training ? PRACTICE_BARS : bars) * 100;
    this.training = training;
    this.roundMs = training ? 0 : seconds * 1000;
    this.wins = (bestOf + 1) / 2;
    this.endOnDraw = endOnDraw;
    this.permanentRage = permanentRage;
    this.pickup = pickup;
    this.difficulty = difficulty;
    this.random = random;
    this.scores = [0, 0];
    this.round = 0;
    this.cpuTimer = 0;
    this.cpuGuard = 0;
    if (training) {
      this.practice = {mode:"idle", infinite:true, autoHeal:false, gap:78, reverse:false, speed:100,
        best:0, peak:0, total:0, last:0};
      this.resetPractice();
    } else this.nextRound();
  }
  nextRound() {
    this.round++;
    this.timer = this.roundMs;
    this.cpuTimer = 0;
    this.cpuGuard = 0;
    this.cpuCrouch = false;
    this.phase = "ready";
    this.wait = 1000;
    this.particles = [];
    this.projectiles = [];
    this.assists = [];
    this.damageOverTime = [];
    this.effects = [];
    this.soundEvents = [];
    this.hitstop = 0;
    this.text = [];
    this.shake = 0;
    this.healthPickup = this.pickup;
    this.healthAbsorption = null;
    this.fighters = this.art.map((data, i) => this.createFighter(data,i,i ? 618 : 342,i ? -1 : 1));
  }
  createFighter(data, i, x, dir) {
    const profile=ROSTER[data.id];
    return {
      data, i, x, y: 0, prevX:x, prevY:0, vy:0, vx:0, dir,
      hp: this.maxHp, maxHp: this.maxHp, lastHurtAt:0, rage: 0, guard: 0, guardAt: -500,
      block: false, crouch: false, dash: 0, action: null, reaction: null, enraged: false, invul: 0,
      beats:0, beatsUntil:0, kinetic:0, budget:0, late:0, assignment:null,
      volts:0, prisms:0, ambushUntil:0, rocks:0, seeds:[], garden:null, rootUntil:0, airJumpUsed:false, airDashUsed:false, airDashUntil:0,
      balance:false, spirits:null, fireRing:null, healingZone:null, recoveryAt:profile.recovery?.interval,
      powerAt:null, weakened:null, teleportedAt:-Infinity,
      meow:profile.meow ? {normal:0,extra:0} : null,
      anim: "idle", animTime: 0, landedAt: -Infinity, now: 0, combo: 0, comboDamage: 0, comboMoves: [],
      pending: blankPad(), chainDirections: [],
    };
  }
  resetPractice() {
    this.round = 0;
    this.nextRound();
    this.phase = "fight";
    for (const f of this.fighters) {
      f.dir=(f.i ? -1 : 1)*(this.practice.reverse ? -1 : 1);
      f.x=f.prevX=480-f.dir*this.practice.gap/2;
    }
    this.fighters[0].rage=RULES.rageMax;
    Object.assign(this.practice,{defend:false,hits:0,damage:0,chain:""});
  }
  setPracticeMode(mode) {
    this.cpuTimer=this.cpuGuard=0;
    this.cpuCrouch=false;
    this.practice.mode = mode;
    this.practice.defend = false;
  }
  clearPracticeStats() {
    for (const f of this.fighters) this.resetCombo(f);
    Object.assign(this.practice,{hits:0,damage:0,chain:"",best:0,peak:0,total:0,last:0,defend:false});
  }
  updatePractice() {
    const p=this.practice;
    p.peak=Math.max(p.peak,p.damage);
    for (const f of this.fighters) {
      if (!f.hp) {
        f.hp=f.maxHp;
        f.weakened=null;
        f.fireRing=null;
        f.healingZone=null;
      }
      if (p.autoHeal && f.now>=f.lastHurtAt+2000 && !f.reaction) f.hp=f.maxHp;
    }
  }
  resetCombo(f) {
    f.combo = 0;
    f.comboDamage = 0;
    f.comboMoves.length = 0;
  }
  notify(text, fighter, color = "#fff0bb", kind) {
    if (kind) this.text = this.text.filter(entry=>entry.kind!==kind || entry.side!==fighter.i);
    this.text.push({ text, x: fighter.x, y: RULES.ground - fighter.y - 195, color, left: 770, kind, side:fighter.i });
  }
  cue(name, fighter) { this.soundEvents.push([name, fighter.x]); }
  addRage(f, amount) { f.rage = clamp(f.rage + amount, 0, RULES.rageMax); }
  spendRage(f, amount) {
    if (this.practice?.infinite && !f.i) {
      f.rage=RULES.rageMax;
      return;
    }
    if (this.permanentRage && f.enraged) return;
    this.addRage(f,-amount);
    if (f.rage === 0) {
      f.enraged = false;
      f.beats=f.beatsUntil=f.kinetic=f.budget=0;
      if (ROSTER[f.data.id].okr) {
        const other=this.fighters[1-f.i];
        other.assignment=null;
        other.late=0;
      }
      f.volts=f.prisms=f.ambushUntil=0;
      f.rocks = 0;
      f.seeds.length = 0;
      if (f.garden) this.fighters[1-f.i].rootUntil = 0;
      f.garden = null;
      if (f.fireRing?.releaseAt===null) f.fireRing = null;
      f.healingZone = null;
      if (f.meow) this.damageOverTime = this.damageOverTime.filter(status=>!status.meow || status.attacker!==f);
    }
    if (f.balance && f.rage < ROSTER[f.data.id].balance.cost) f.balance = false;
  }
  gainFromDamage(attacker, defender, lost, enragedHit) {
    if (!attacker.assistOwner && !attacker.enraged && !enragedHit) this.addRage(attacker, lost * RULES.rageOnDamageDealt);
    if (!defender.enraged) this.addRage(defender, lost * RULES.rageOnDamageTaken);
  }
  zoneDamageScale(attacker) {
    const opponent=this.fighters[1-attacker.i];
    return inHealingZone(opponent,attacker) ? opponent.healingZone.rule.enemyDamageScale : 1;
  }
  loseHp(defender, damage, floor=0) {
    if (this.fighters.some(owner=>inHealingZone(owner,defender))) floor=1;
    const s=this.story;
    if (s?.index===17 && defender.i===1 && s.complete && (!s.attempted || s.ritual)) floor=Math.max(floor,200);
    const adjusted=stoneArmor(defender) ? damage*.7 : defender.enraged && ROSTER[defender.data.id].newton ? damage*.8 : damage;
    const lost=Math.min(combatPoints(adjusted),Math.max(0,defender.hp-floor));
    defender.hp-=lost;
    if (this.training && lost>0) {
      defender.lastHurtAt=defender.now;
      if (defender.i===1) {
        this.practice.last=lost;
        this.practice.total+=lost;
      }
    }
    const rival=this.fighters[1-defender.i];
    if (rival?.assignment) rival.assignment.damage+=lost;
    return lost;
  }
  heal(fighter, amount) {
    if (fighter.i && (this.story?.silenced>fighter.now || this.story?.ritual)) return 0;
    const restored=Math.min(combatPoints(amount),fighter.maxHp-fighter.hp);
    if (restored<=0) return;
    fighter.hp+=restored;
    this.notify(`+${restored.toLocaleString("vi-VN")} HP`,fighter,"#b7ffd7","heal");
  }
  updateHealthPickup(player) {
    const pickup=this.healthPickup;
    if (!pickup || !player.hp || player.hp>=player.maxHp || vanished(player) ||
        Math.abs(player.x-pickup.x)>29 || player.y>43) return;
    this.healthPickup=null;
    this.healthAbsorption={x:pickup.x,claimedAt:player.now,elapsed:0};
    this.heal(player,player.maxHp*pickup.fraction);
  }
  assignTask(target, previous=-1) {
    let index=Math.floor(this.random()*(assignments.length-(previous>=0?1:0)));
    if (previous>=0 && index>=previous) index++;
    target.assignment={index,until:target.now+3000,hits:0,damage:0,distance:0,punch:false,kick:false};
  }
  updateTasks() {
    for (const target of this.fighters) {
      const t=target.assignment;
      if (!t || !target.hp || target.now+1e-7<t.until) continue;
      const owner=this.fighters[1-target.i];
      if (!owner.hp) continue;
      const [,goal,progress]=assignments[t.index];
      const success=progress(t)>=goal;
      target.late=clamp(target.late+(success?-1:1),0,3);
      if (!success) {
        const lost=this.loseHp(target,(10+.02*target.maxHp)*this.zoneDamageScale(owner)*(1-(weakening(owner)?.damage??0)));
        this.gainFromDamage(owner,target,lost,true);
        if (!target.hp) this.react(target,"knockdown",owner.dir,0);
      }
      this.notify(success?"ĐẠT":"TRỄ HẠN",target,success?"#8cffbd":"#ff9b9b","ability");
      this.assignTask(target,t.index);
    }
  }
  updateRage(f, dt) {
    if (f.enraged && ROSTER[f.data.id].finance) f.budget=Math.min(100,f.budget+dt*.003);
    if (f.enraged) {
      this.spendRage(f, dt * RULES.rageDrainPerSecond / 1000);
    } else if (f.hp > 0) {
      this.addRage(f, dt * RULES.rageGainPerSecond / 1000);
    }
  }
  meowCount(defender, activation, ordinary=false) {
    return this.damageOverTime.filter(status=>status.defender===defender && status.meow &&
      (!activation || status.meow===activation) && (!ordinary || !status.extra)).length;
  }
  addMeow(attacker, defender, direction, activation, scratch) {
    if (!attacker.enraged || attacker.meow!==activation) return;
    const rule = ROSTER[attacker.data.id].meow;
    const extra = activation.normal >= rule.limit;
    if (extra && (!scratch || activation.extra >= rule.limit || this.meowCount(defender,activation,true) < rule.limit)) return;
    if (this.meowCount(defender)>=2*rule.limit) return;
    activation[extra ? "extra" : "normal"]++;
    const ticks = rule.duration / rule.interval;
    this.damageOverTime.push({attacker,defender,direction,enragedHit:true,damageScale:1,
      spec:{interval:rule.interval,fraction:rule.totalFraction/ticks},nextTick:defender.now+rule.interval,ticks,
      meow:activation,extra});
  }
  formPose(f, name, en = f.enraged) { return en ? f.data.forms[name] ?? name : name; }
  start(f, input, chain = null) {
    f.powerAt = null;
    f.chainDirections.length = 0;
    const actor = ROSTER[f.data.id];
    const copied = input==="skill" && actor.copyBlast;
    const art = copied ? this.fighters[1-f.i].data : f.data;
    const profile = ROSTER[art.id];
    const name = copied ? "blast" : input;
    const fire = name==="skill" || name==="blast" ? profile.fire : null;
    const special = profile.specials?.[name];
    const teleport = input === "skill" ? actor.teleport : null;
    const boostedBlast = !copied && name === "blast" && actor.teleport && f.now - f.teleportedAt <= actor.teleport.comboWindow;
    const summon = name==="blast" ? profile.assists : null;
    const spirits = name==="blast" ? profile.spirits : null;
    const healingZone = name==="blast" ? profile.healingZone : null;
    const copyPose = "copy-" + art.id;
    const role = copied && !summon && !spirits ? special?.melee && f.data.clips[this.formPose(f,copyPose)] ? copyPose : "skill" : name;
    const balance = f.enraged && f.balance && f.rage>=actor.balance?.cost &&
      (normalFamily(name) || name==="throw") ? actor.balance : null;
    const pose = this.formPose(f, profile.newton && role==="blast" ? "kick" : role);
    const clip = f.data.clips[pose];
    const sequenceClip = copied && role === "skill" && special?.hits ? art.clips[art.forms[name] ?? name] : clip;
    const move = MOVES[name];
    const event = clip.events.find(e => ["hit", "custom:slash", "custom:projectile", f.data.formEvent].includes(e.name));
    const animationAt = move?.at ?? event?.at_ms ?? 0;
    const style = chain?.style;
    const lead = style?.lead ? 50 : 0;
    const hold = style?.hold ?? 0;
    const startup = style?.startup ?? (chain ? chain.index ? .76 : .94 : 1);
    const at = teleport?.vanish ?? special?.charge ?? animationAt * startup + lead;
    const visibleFrames = clip.durations[event?.position ?? 0];
    const sequence = special?.hits && {
      hits:sequenceClip.events.filter(e=>e.name==="hit").map((e,index)=>({...special.hits[index], at:e.at_ms})),
      followAt:sequenceClip.events.find(e=>e.name==="follow-step")?.at_ms,
      rush:special.rush && {...special.rush,origin:f.x},
      next:0,
      landed:0,
    };
    let projectile = profile.projectiles?.[name];
    if (name==="blast" && profile.empathy) {
      const echo=isCalm(f) ? {heal:f.maxHp*.08} : {missingHpFraction:.18};
      projectile={...projectile,shots:[{...projectile.shots[0],...echo}]};
    }
    if (profile.punchPassive && ((f.enraged && name==="punch" && (!chain || !chain.index && chain.command.token==="P")) ||
        copied && hasPassiveBlast(profile))) {
      const passive = profile.punchPassive;
      const base = baseDamage(profile,"punch") * RULES.enragedDamage;
      const shot = {damage:base * (1 + passive.bonus),damageOnly:passive.damageOnly};
      projectile = { ...passive, shots:[shot], sound:passive.sound ?? "paddle-an" };
    }
    if(name==="skill"||name==="blast")this.metrics?.event(f,"skills");
    f.action = {
      name, pose, time: 0, fired: false,
      at, animationAt, activeUntil: (clip.events.find(e=>e.name==="active_end")?.at_ms ?? animationAt + visibleFrames) + at - animationAt,
      duration: Math.max(move?.duration ?? clip.milliseconds, sequenceClip.milliseconds) + at - animationAt + hold,
      facing: f.dir, enraged: f.enraged, contactFrame:clip.frames[event?.position ?? 0],
      projectile, melee: special?.melee, sequence, comboDepth: 0, chain, lead, hold,
      art, damageScale:(copied ? PDP_DAMAGE : f.damageScale ?? 1) * (boostedBlast ? 1+actor.teleport.comboDamage : 1),
      summon, spirits, healingZone, balance, teleport, fire, fixedCharge:special?.fixedCharge, meow:f.enraged ? f.meow : null,
    };
    this.play(f, lead ? this.formPose(f,style.lead) : pose, true);
    if (profile.rhythm && (name==="skill" || name==="blast")) {
      const a=f.action, drum=name==="skill", {radius,range}=profile.rhythm;
      a.instrument=drum?"drum":"piano";
      a.beats=drum || copied ? 0 : f.beats;
      if (!drum && !copied) f.beats=f.beatsUntil=0;
      a.at=drum ? 210 : 300;
      a.hold=drum ? 320 : 0;
      a.duration=drum ? 810 : 1180;
      f.vx=0;
      const hits=drum ? [10,12,16].map((damage,i)=>({
        at:a.at+160*i, damage, range:radius, band:[0,95], push:0, light:true,
        reaction:i===2?"stun":"hurt-light", stun:i===2?650:0, sound:"drum-pad", hitstop:32
      })) : [
        {at:a.at, damage:20, range, band:[0,85], light:true, reaction:"hurt-heavy", push:0, sound:"piano-key"},
        {at:720, damage:30+10*a.beats, maxHpFraction:.06, range, band:[0,135],
          reaction:a.beats===3?"air-fall":"knockdown", push:190, sound:"piano-chord"}
      ];
      a.sequence={hits,next:0,landed:0};
    } else if (name==="blast" && profile.newton) {
      const a=f.action, charge=copied ? 0 : f.kinetic;
      a.at=320;
      a.duration=670;
      a.ball=true;
      a.projectile={speed:810+charge*60,range:profile.ballRange,lifetime:1800,hitRadius:22,sound:"swing-heavy",
        shots:[{damage:45+10*charge,maxHpFraction:.08,stun:charge===5?1000:0,reaction:charge===5?"stun":"knockdown"}]};
      if (!copied) f.kinetic=0;
      f.vx=0;
    } else if (name==="blast" && profile.okr) {
      const a=f.action, target=this.fighters[1-f.i], count=copied ? 0 : target.late;
      a.drop="stamp";
      a.radius=120;
      a.targetX=clamp(target.x,f.x-profile.dropRange,f.x+profile.dropRange);
      a.at=450;
      a.duration=a.at+310;
      a.fixedCharge=true;
      f.vx=0;
      const stun=[0,0,1000,1500][count];
      a.sequence={next:0,landed:0,hits:[{at:a.at,damage:40+25*count,
        maxHpFraction:.05+.02*count,band:[0,580],stun,drain:count===3,
        reaction:stun?"stun":count?"knockdown":"hurt-heavy",push:stun?0:count?200:550,sound:"impact"}]};
      if (!copied) target.late=0;
    } else if (name==="blast" && profile.finance) {
      const budget=copied?0:f.budget, finale=budget>=100;
      f.action.projectile={speed:780,range:650,interval:120,sound:"blast-an",shots:[
        ...Array.from({length:5},()=>({damage:8,light:true})),
        {damage:25+4*Math.floor(budget/10),maxHpFraction:.05,stun:finale?1500:0,
          reaction:finale?"stun":"knockdown",heal:finale?f.maxHp*.1:0,finale,hitRadius:finale?36:24}
      ]};
      if (!copied) f.budget=0;
    } else if (profile.element && name==="blast") {
      const a=f.action;
      a.element=profile.element;
      a.origin=f.x;
      a.duration={titan:1100,sylvia:550,zephyr:1600,raika:850,lumen:800,noctis:950}[a.element];
      f.vx=0;
      this.cue(a.element,f);
      if (a.element==="raika") {
        a.targetX=clamp(this.fighters[1-f.i].x,f.x-500,f.x+500);
        a.sequence={next:0,landed:0,hits:[{at:500,damage:36+10*f.volts,band:[0,580],
          reaction:f.volts===4?"stun":"hurt-heavy",push:85,sound:"impact"}]};
        f.volts=0;
      } else if (a.element==="lumen") {
        a.sequence={next:0,landed:0,hits:[{at:400,damage:35+10*f.prisms,heal:8*f.prisms,
          range:440,band:[75,136],reaction:"hurt-heavy",push:250,sound:"impact"}]};
        f.prisms=0;
      } else if (a.element==="noctis") {
        a.initialFacing=a.facing;
        a.sequence={next:0,landed:0,hits:[
          {at:380,damage:25,band:[0,184],range:120,reaction:"hurt-heavy",push:22,sound:"impact"},
          {at:650,damage:25,band:[0,184],echo:true,reaction:"knockdown",push:145,sound:"swing-heavy"}
        ]};
      } else if (a.element==="sylvia") {
        const target=this.fighters[1-f.i];
        f.garden={x:clamp(target.x,f.x-450,f.x+450),radius:180,startedAt:f.now,active:false,
          expiresAt:f.now+6400,nextTick:f.now+1400,damageScale:a.damageScale};
      } else {
        const earth=a.element==="titan";
        const hits=earth ? [15,20,30].map((damage,i)=>({
          damage, at:500+150*i, pillar:100+130*i, range:450, band:[0,95], push:i===2 ? 220 : 1250,
          reaction:i===2 ? "air-fall" : "hurt-heavy",maxHpFraction:i===2 ? .05 : 0,sound:"impact",
        })) : [15,10,10,10,25].map((damage,i)=>({
          damage, at:[260,510,750,990,1270][i], range:112, band:[-32,198], push:i===4 ? 175 : 0,
          reaction:i===4 ? "air-fall" : "air-juggle",maxHpFraction:i===4 ? .05 : 0,sound:"swing-heavy",hitstop:38,
        }));
        a.sequence={hits,next:0,landed:0};
      }
    }
    if (fire && name==="blast") {
      f.fireRing = {art,rule:fire,radius:fire.burst.radius,startedAt:f.now,checkedAt:f.now,
        contact:f.fireRing?.contact ?? 0,releaseAt:f.now+fire.burst.delay,armor:!copied,damageScale:f.action.damageScale};
      this.cue("rage",f);
    }
    if (chain && (chain.index || style?.velocity !== undefined)) {
      f.vx = f.dir * (style?.velocity ?? COMBO_ADVANCE);
      if (style?.trail) this.dust(f,5);
      if (style?.hop && f.now>=f.rootUntil) { f.y = Math.max(f.y,.2); f.vy = style.hop; }
    }
    if (teleport) {
      f.vx = 0;
      this.teleportEffect(f,"teleport-out");
      this.cue(teleport.retreatRange ? "dash" : "skill-nam",f);
    }
    if (sequence?.rush) {
      f.vx = 0;
      this.dust(f,7);
      this.cue("dash",f);
    }
    if (balance) this.spendRage(f,balance.cost);
    if (special?.jump && f.now>=f.rootUntil) {
      f.y = .2;
      f.vy = special.jump;
      f.vx = f.dir * special.lunge;
    }
    if (move?.cost) this.notify(copied ? `${actor.skill} · ${profile.blast}` : boostedBlast ? `${actor.blast} +50%` : actor[input],
      f, f.data.id === "nam" ? "#ffdbac" : "#ffb5cb","ability");
  }
  beginAttack(f, input, pad, grounded, chain = null) {
    const profile = ROSTER[f.data.id];
    if (input === "skill" && profile.balance) {
      if (!grounded) return false;
      if (!f.enraged || !f.balance && f.rage < profile.balance.cost) {
        if (f.i === 0) this.notify(f.enraged ? "THIẾU NỘ KHÍ" : "CẦN BẬT NỘ KHÍ",f);
        return false;
      }
      f.balance = !f.balance;
      this.notify(f.balance ? profile.skill : "TẮT CÂN BẰNG",f,"#ffe698","ability");
      this.cue(f.balance ? "rage" : "dash",f);
      return true;
    }
    if (input === "skill" && hasRagePassive(profile)) {
      if (f.i === 0) this.notify(`${profile.skill} · NỘI TẠI`,f);
      return false;
    }
    if (input==="blast" && hasPassiveBlast(profile)) {
      if (f.i===0) this.notify(`${profile.blast} · NỘI TẠI`,f);
      return false;
    }
    const normal = normalFamily(input);
    const water = normal==="punch" && f.enraged && hasPassiveBlast(profile);
    if (water) chain = null;
    const ranged = normal === "punch" && f.enraged && profile.punchPassive && (!chain || !chain.index && chain.command.token === "P");
    const held = chain?.command.held ?? attackHeld(pad);
    const low = grounded && held.has("crouch");
    const name = water ? "punch" : chain?.style?.pose ??
      (normal && !ranged ? input + (low ? "-low" : held.has("high") ? "-high" : "") : input);
    const moveCost = MOVES[name].cost ?? 0;
    const cost = water ? profile.punchPassive.cost ?? 0 : moveCost;
    if (cost && (!f.enraged || f.rage < cost)) {
      if (f.i === 0) this.notify(f.enraged ? "THIẾU NỘ KHÍ" : "CẦN BẬT NỘ KHÍ",f);
      return false;
    }
    if (!grounded && (input === "throw" || moveCost)) return false;
    const opponent = this.fighters[1-f.i];
    const copiesFire = input==="skill" && profile.copyBlast && ROSTER[opponent.data.id].fire;
    if (profile.fire && input==="skill" && f.fireRing) return false;
    if (((input==="blast" && profile.fire) || copiesFire) && !fireReleaseReady(f,copiesFire ? opponent : f)) {
      if (f.i===0) this.notify(f.fireRing?.releaseAt != null ? "FLAME ON! ĐANG TỤ LỬA" : "CẦN LỬA ĐỊA NGỤC",f,"#fff0bb","ability");
      return false;
    }
    const rush = name === "blast" ? profile.specials?.blast?.rush : name === "skill" && profile.copyBlast ?
      ROSTER[opponent.data.id].specials?.blast?.rush : null;
    if (rush && Math.abs(opponent.x-f.x)>rush.range) {
      if (f.i === 0) this.notify("NGOÀI TẦM",f);
      return false;
    }
    f.crouch = chain ? name.endsWith("-low") : low && !ranged && !cost;
    if (chain) f.dir = chain.command.facing;
    this.start(f,name,chain);
    if (cost) this.spendRage(f,cost);
    return true;
  }
  linkAttack(f, other, pad, command) {
    const a = f.action;
    const family = normalFamily(a.name);
    if (!family || f.y > .1 && !a.chain?.style?.hop) return false;
    const special = rageChord(pad);
    if (special && !a.fired && !a.comboDepth && a.time <= CHORD_WINDOW) {
      return this.beginAttack(f,special,pad,true) && f.action !== a;
    }
    const next = family === "punch" ? "kick" : "punch";
    const chain = !special && a.chain && !a.chain.finish ? matchChain(command,a.chain) : null;
    const window = chain ? CHAIN_WINDOW : LINK_WINDOW;
    if (a.time >= a.at - window && (special || chain || edge(pad,next))) {
      a.link = {move:special ?? chain?.command.move ?? next, at:a.time, held:new Set(command?.held ?? attackHeld(pad)), chain, window};
    }
    const link = a.link;
    if (!link || a.hitAt === undefined || a.time - link.at > link.window ||
        a.time - a.hitAt > link.window || !hitReaction(other.reaction) || other.reaction.source !== f.i) return false;
    a.link = null;
    const normal = normalFamily(link.move);
    if (normal && !link.chain && (a.projectile || a.comboDepth >= MAX_NORMAL_CANCELS)) return false;
    if (!this.beginAttack(f,link.move,{held:link.held},f.y<=.1,link.chain)) return false;
    if (f.action === a) return false;
    f.action.comboDepth = a.comboDepth + 1;
    if (normal && !link.chain) f.vx = f.action.facing * COMBO_ADVANCE;
    return true;
  }
  play(f, anim, reset = false) {
    if (reset || f.anim !== anim) {
      const priorKind = motionKind(f);
      const nextKind = motionKind(f, anim);
      const keepStride = !reset && ["walk", "run"].includes(priorKind) && ["walk", "run"].includes(nextKind);
      const prior = f.data.clips[f.anim].milliseconds;
      const progress = (f.animTime % prior) / prior;
      f.anim = anim;
      f.animTime = keepStride ? progress * f.data.clips[anim].milliseconds : 0;
    }
  }
  react(f, type, direction, push, rageArt = f.enraged) {
    if (f.hp && f.fireRing?.armor && ["knockdown","air-fall","air-juggle"].includes(type)) type = "hurt-heavy";
    f.action = null;
    f.powerAt = null;
    f.chainDirections.length = 0;
    f.block = false;
    f.crouch = false;
    f.dash = 0;
    f.dir = -direction;
    const pose = this.formPose(f, type === "air-juggle" ? "hurt-heavy" : type, rageArt);
    const duration = REACTION_TIME[type];
    f.reaction = { type, pose, left:duration, duration, rageArt };
    f.airDashUntil=0;
    f.vx = direction * push * (stoneArmor(f) ? .4 : 1-f.kinetic*.1);
    if (type === "air-fall" || type === "air-juggle") { f.y = Math.max(1, f.y); f.vy = Math.max(235, f.vy); }
    this.play(f, pose, true);
    return type;
  }
  strike(attacker, defender, name, direction, zone="body", enragedHit=attacker.enraged, contact=null) {
    const shot = contact?.shot;
    const damageOnly = shot?.damageOnly;
    const step = contact?.step;
    const lightShot = contact?.light || step?.light;
    const m = lightShot ? NOTE_IMPACT : MOVES[name];
    const action = contact?.a ?? contact?.action;
    const chainStep = action?.chain;
    const style = chainStep?.style;
    if (!defender.hp || defender.invul > 0 || vanished(defender) || ["knockdown", "air-fall"].includes(defender.reaction?.type)) return;
    const profile = ROSTER[contact?.art?.id ?? attacker.data.id];
    const damageScale = contact?.damageScale ?? attacker.damageScale ?? 1;
    const outgoing = (1 - (weakening(attacker)?.damage ?? 0))*this.zoneDamageScale(attacker);
    const credit = attacker.assistOwner ?? attacker;
    const special = profile.specials?.[name];
    const bonus = step ?? shot ?? special;
    const frozen=shot?.ice && defender.weakened?.frost && defender.weakened.until>defender.now;
    const doses=shot?.catalyst ? this.venomCount(attacker) : 0;
    const directDamage = (step?.damage ?? shot?.damage ?? baseDamage(profile, name)) + 16*doses
      + defender.maxHp * (bonus?.maxHpFraction ?? 0)
      + (defender.maxHp - defender.hp) * (bonus?.missingHpFraction ?? 0);
    const fixed = bonus || profile.fixedSpecialDamage && m.cost > 0;
    const rageMultiplier = enragedHit && !fixed ? profile.rageNormalMultiplier ?? RULES.enragedDamage : 1;
    const frontal = defender.dir === -direction;
    const level = style?.level ?? m.level;
    const matchingGuard = level === "low" ? defender.crouch : level === "high" ? !defender.crouch : true;
    if (name !== "throw" && frontal && defender.block && matchingGuard) {
      this.metrics?.event(defender,"guard");
      this.resetCombo(credit);
      if (defender.enraged && ROSTER[defender.data.id].newton) {
        const gain=defender.now-defender.guardAt<=180 ? 2 : 1;
        defender.kinetic=Math.min(5,defender.kinetic+gain);
      }
      if (defender.enraged && ROSTER[defender.data.id].finance) defender.budget=Math.min(100,defender.budget+5);
      if (defender.enraged && defender.data.id==="lumen") {
        defender.prisms=Math.min(3,defender.prisms+1);
        const reflected=6*this.zoneDamageScale(defender)*(1-(weakening(defender)?.damage ?? 0));
        this.loseHp(credit,reflected);
        this.notify("QUANG THUẪN",defender,"#fff9ab","ability");
        if (!credit.hp) {
          this.react(credit,"knockdown",-direction,100);
          return;
        }
      }
      const timing = defender.now - defender.guardAt;
      if (damageOnly || timing<=180 || defender.guard+m.guard<100) this.story?.guard(defender,timing);
      if (shot?.ice && frozen && !defender.i && this.story?.index===7) this.story.ice=true;
      if (timing <= 65) {
        if ((name !== "blast" || special?.melee) && !shot) this.react(attacker, "hurt-heavy", -direction, 134);
        if (!damageOnly) this.react(defender, "parry", direction, 0);
        defender.guard = Math.max(0, defender.guard - 18);
        this.notify("PHẢN ĐÒN", defender);
        this.cue("parry", defender);
        return;
      }
      if (timing <= 180) {
        if (!damageOnly) defender.vx = direction * (stoneArmor(defender) ? 22 : 55);
        this.notify("ĐỠ CHUẨN", defender, "#a7e8ff");
        this.cue("parry", defender);
        return;
      }
      defender.guard = clamp(defender.guard + m.guard, 0, 100);
      if (!damageOnly) defender.vx = direction * (stoneArmor(defender) ? 28 : 70);
      if (damageOnly || defender.guard < 100) {
        if (style?.safe && attacker.action === action) action.duration = Math.min(action.duration,action.time+style.safe);
        const chip = m.cost ? directDamage * .15 * rageMultiplier * damageScale * outgoing : 0;
        const lost = this.loseHp(defender,chip,1);
        this.gainFromDamage(attacker, defender, lost, enragedHit);
        this.notify("ĐỠ", defender, "#a7e8ff");
        this.cue("guard", defender);
        return;
      }
      this.react(defender, "stun", direction, 125);
      defender.guard = 0;
      this.notify("VỠ THỦ", defender, "#ffd282");
      this.cue("guard-break", defender);
      return;
    }
    const counter = !damageOnly && defender.action && !defender.action.fired;
    const zoneMultiplier = zone === "head" ? 1.2 : zone === "leg" ? .85 : 1;
    const normalDamage = directDamage * zoneMultiplier * (counter ? 1.15 : 1);
    const originalDamage = fixed ? directDamage : Math.max(1,normalDamage * rageMultiplier);
    const balance = contact?.a?.balance ?? contact?.action?.balance;
    const spirits = attacker.spirits;
    const fruit = spirits ? (this.random()<.5 ? "strawberry" : "pineapple") : null;
    const fruitDamage = fruit==="pineapple" ? spirits.damage : 0;
    const basic = !shot && normalFamily(name);
    const rockCount = basic && stoneArmor(attacker) ? attacker.rocks : 0;
    const smash = rockCount===5;
    const airKick = basic==="kick" && attacker.enraged && attacker.data.id==="zephyr" && attacker.y>.1;
    const ambush=basic && attacker.enraged && attacker.data.id==="noctis" && (!frontal || attacker.now<attacker.ambushUntil);
    const ordinaryBoost=basic ? 1+.05*attacker.kinetic+(attacker.budget>=80 ? .2:0) : 1;
    const boostedDamage = originalDamage * ordinaryBoost * (ambush ? 1.3 : 1) * (1+rockCount*.05) * (airKick ? 1.2 : 1) + (smash ? 25 : 0);
    const damage = boostedDamage * damageScale * (1 + (balance?.damage ?? 0)) * (1 + fruitDamage) * outgoing;
    const lost = this.loseHp(defender,damage);
    if (lost && action?.instrument==="drum" && attacker.enraged) {
      attacker.beats=Math.min(3,attacker.beats+1);
      attacker.beatsUntil=attacker.now+profile.rhythm.duration;
    }
    if (lost && frozen) {
      defender.weakened=null;
      this.notify("ĐÓNG BĂNG",defender,"#a5edff","ability");
    }
    if (lost && doses) {
      this.damageOverTime=this.damageOverTime.filter(s=>!s.venom || s.attacker!==attacker);
      this.notify("BỘC ĐỘC ×"+doses,defender,"#efadff","ability");
    }
    if (lost && basic && attacker.enraged && defender.hp) {
      if (profile.frost) defender.weakened={frost:true,until:defender.now+2500,movement:.35,attack:.15,damage:0};
      if (profile.venom && this.venomCount(attacker)<3) {
        const spec=profile.venom;
        this.damageOverTime.push({venom:true,attacker,defender,direction,enragedHit,spec,damageScale,
          nextTick:defender.now+spec.interval,ticks:spec.duration/spec.interval});
      }
    }
    if (lost && basic && attacker.enraged && attacker.data.id==="raika") attacker.volts=Math.min(4,attacker.volts+1);
    if (lost && credit.assignment) {
      const t=credit.assignment;
      t.hits++;
      if (normalFamily(name)==="punch") t.punch=true;
      if (normalFamily(name)==="kick") t.kick=true;
    }
    if (lost && basic && attacker.enraged && profile.finance)
      attacker.budget=Math.min(100,attacker.budget+(basic==="kick"?15:10));
    if (lost && defender.enraged && ROSTER[defender.data.id].newton) {
      defender.kinetic=Math.min(5,defender.kinetic+1);
      this.loseHp(credit,lost*.25*this.zoneDamageScale(defender)*(1-(weakening(defender)?.damage??0)));
      if (!credit.hp) this.react(credit,"knockdown",-direction,100);
    }
    if (lost && bonus?.heal && attacker.hp) this.heal(attacker,bonus.heal*damageScale);
    if (smash && lost) attacker.rocks=0;
    if (lost && stoneArmor(defender)) defender.rocks=Math.min(5,defender.rocks+1);
    if (lost && basic && attacker.enraged && attacker.data.id==="sylvia") {
      if (attacker.seeds.length>=5) attacker.seeds.shift();
      attacker.seeds.push({nextTick:attacker.now+1000,expiresAt:attacker.now+8000});
    }
    if (action?.meow && defender.hp) this.addMeow(attacker,defender,direction,action.meow,Boolean(step && action.sequence?.rush));
    const leech = (balance?.leech ?? 0) + (fruit==="strawberry" ? spirits.leech : 0) + (rageBoost(attacker)?.leech ?? 0);
    if (leech && attacker.hp) attacker.hp = Math.min(attacker.maxHp,attacker.hp + combatPoints(lost*leech));
    if (fruit) {
      spirits.fruit = fruit;
      spirits.flash = 380;
    }
    if (shot?.weaken && defender.hp) {
      defender.weakened = {...shot.weaken,until:defender.now + shot.weaken.duration};
      this.notify("SUY YẾU",defender,"#a9e7ff","ability");
    }
    const spec = profile.blastDot;
    if (name === "blast" && spec && defender.hp) {
      this.damageOverTime.push({
        attacker, defender, direction, enragedHit, spec, damageScale,
        nextTick: defender.now + spec.interval, ticks: spec.duration / spec.interval,
      });
    }
    if (damageOnly || !hitReaction(defender.reaction) || defender.reaction.source !== attacker.i) this.resetCombo(credit);
    let type;
    if (!damageOnly) {
      const family = !shot && normalFamily(name);
      const chain = family === "punch" ? "P" : family === "kick" ? "K" : null;
      if (attacker === credit) {
        if (chain) credit.comboMoves.push(chain);
        else credit.comboMoves.length = 0;
      }
      const signature = attacker === credit && !chainStep ? credit.comboMoves.slice(-3).join("") : "";
      const route = ["PPP","PKP"].includes(signature) ? "push" :
        ["KKK","KKP","KPK"].includes(signature) ? "lift" : signature === "PPK" ? "slam" : "";
      const forcedStun = frozen ? 1250 : style?.stun ?? bonus?.stun;
      const launched = ((!lightShot && !forcedStun) || !defender.hp) &&
        (name === "throw" || m.reaction === "air-fall" || defender.y > 12 || route === "lift" || route === "slam");
      const stuns = forcedStun || (!lightShot && (credit.combo+1)%5 === 0);
      const continuing = chainStep?.routes.length && !chainStep.finish;
      const staysAirborne = style?.launch || defender.y > 12;
      type = launched ? "air-fall" : !defender.hp || route === "push" ? "knockdown" :
        step?.reaction ?? shot?.reaction ?? special?.reaction ?? (stuns ? "stun" : m.reaction);
      if (defender.hp && continuing) type = forcedStun ? "stun" : staysAirborne ? "air-juggle" :
        m.reaction === "hurt-light" ? "hurt-light" : "hurt-heavy";
      if (defender.hp && style?.reaction) type = style.reaction;
      if (smash) type=defender.y>12 ? "air-fall" : "knockdown";
      if (action?.element==="zephyr" && defender.hp) type=step.reaction;
      const push = style?.push ?? (continuing ? chainStep.index ? 32 : 62 : step?.push ?? special?.push ?? m.push);
      type = this.react(defender, type, direction, push + (route === "push" || signature === "KKP" ? 108 : 0));
      defender.reaction.source = attacker.i;
      if (family && attacker.y <= .1 && defender.y <= .1 && ["hurt-light","hurt-heavy"].includes(type)) {
        defender.reaction.left = defender.reaction.duration = NORMAL_LINK_STUN;
      }
      if (forcedStun && type === "stun") defender.reaction.left = defender.reaction.duration = forcedStun;
      if (style?.launch && ["air-juggle","air-fall"].includes(type)) defender.vy = style.launch;
      if (continuing && name === "kick-low" && !defender.fireRing?.armor) defender.reaction.linkFall = true;
      if (route === "slam" && !defender.fireRing?.armor) {
        defender.vy = 415;
        defender.reaction.slam = true;
      }
      if (route === "lift" && !defender.fireRing?.armor) defender.vy = Math.max(defender.vy, 315);
    } else if (!defender.hp) {
      const falling=defender.y>12;
      const vy=defender.vy;
      type=this.react(defender,falling ? "air-fall" : "knockdown",direction,0);
      if (falling) defender.vy=vy;
      defender.reaction.source=attacker.i;
    }
    this.gainFromDamage(attacker, defender, lost, enragedHit);
    if (lost && step?.drain) this.spendRage(defender,20);
    credit.combo++;
    if(lost)this.metrics?.hit(credit,defender,name,lost,type);
    if (lost) this.story?.hit(this,credit,defender);
    credit.comboDamage += lost;
    if (this.training && attacker.i === 0) {
      this.practice.defend = true;
      this.practice.hits = credit.combo;
      this.practice.damage = credit.comboDamage;
      this.practice.best = Math.max(this.practice.best,credit.combo);
      this.practice.chain = chainStep?.finish?.name ?? "";
    }
    if (!damageOnly) this.shake = style?.shake ?? (type === "knockdown" ? 185 : type === "hurt-light" ? 65 : 120);
    this.cue(type==="hurt-light" ? "hit-light" : name==="blast" || shot ? "impact" : "hit-heavy", defender);
    const damageLabel = String(lost);
    this.notify(counter ? `PHẢN KÍCH · ${damageLabel}` : zone === "head" ? `ĐẦU · ${damageLabel}` : String(damageLabel), defender);
    if (credit.combo > 1) this.notify(chainStep?.finish ? `${credit.combo} HIT · ${chainStep.finish.name}` : `${credit.combo} HIT`, credit, "#ffe28c","combo");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.particles.push({
        x: contact?.x ?? defender.x - direction * 30, y: contact?.y ?? RULES.ground - defender.y - 112,
        vx: Math.cos(a) * (96 + i * 6), vy: Math.sin(a) * 115 - 24,
        left: 205 + i * 5, color: attacker.i ? "#8ee8da" : "#ffd790",
      });
    }
    return true;
  }
  controls(f, other, pad, dt, intents) {
    f.now += dt;
    if (f.beats && f.now>=f.beatsUntil) f.beats=f.beatsUntil=0;
    const kind = motionKind(f);
    if (kind !== "walk" && kind !== "run") f.animTime += dt;
    if (!f.assistOwner) this.updateRage(f, dt);
    f.invul = Math.max(0, f.invul - dt);
    f.dash = Math.max(0, f.dash - dt);
    if (this.story?.breakBeat(this,f,other,pad)) return;
    if (f.comboMoves.length > 3) f.comboMoves.shift();
    if (!f.block) f.guard = Math.max(0, f.guard - dt * .020);
    if (f.reaction) {
      f.reaction.left -= dt;
      if (f.reaction.type !== "air-fall" && f.reaction.left <= 0 && f.hp > 0) {
        if (f.reaction.linkFall || f.reaction.type === "air-juggle") {
          this.react(f,f.y>0 ? "air-fall" : "knockdown",-f.dir,55,f.reaction.rageArt);
          return;
        }
        if (f.reaction.type === "knockdown") {
          this.react(f, "getup", -f.dir, 0, f.reaction.rageArt);
          f.reaction.left = f.data.clips[f.anim].milliseconds;
          f.invul = f.reaction.left + 115;
          return;
        }
        f.reaction = null;
        this.resetCombo(other);
      }
      if (f.reaction) {
        f.vx *= Math.exp(-dt / 215);
        return;
      }
    }
    if (!f.hp) return;
    const command = chainCommand(f,other,pad);
    const boost = rageBoost(f);
    const weakened = weakening(f);
    const teleport = ROSTER[f.data.id].teleport;
    const boosted = teleport && f.teleportedAt!==-Infinity &&
      (teleport.untilRage ? f.enraged : f.now-f.teleportedAt<teleport.duration);
    const teleportSpeed = boosted ? 1+teleport.boost : 1;
    if (f.action) {
      const a = f.action;
      if (a.teleport) {
        a.time += dt;
        if (a.time + 1e-7 >= a.at) this.finishTeleport(f,other);
        return;
      }
      const fixedTiming = a.element || a.name === "transform" || a.fixedCharge && !a.fired;
      const rate = fixedTiming ? 1 : (1 + (a.balance?.speed ?? 0) + (boost?.attack ?? 0)) *
        teleportSpeed * (1 - (weakened?.attack ?? 0)) * (1 - rageWardSlow(other));
      a.time += dt * rate * (normalFamily(a.name) ? (ROSTER[f.data.id].attackRate ?? 1)*(1+.05*f.volts) : 1);
      if (a.time >= a.lead) {
        this.play(f,a.pose);
        f.animTime = a.time < a.at ? (a.time-a.lead)*a.animationAt/(a.at-a.lead) : a.animationAt+Math.max(0,a.time-a.at-a.hold);
      }
      if (this.linkAttack(f,other,pad,command)) return;
      f.vx *= Math.exp(-dt / (a.melee ? 290 : 70));
      if (a.sequence) {
        this.advanceSequence(f, other, a, intents);
      } else if (a.element==="sylvia") {
        a.fired=a.time>=400;
      } else if (!a.fired && a.time >= a.at) {
        a.fired = true;
        if (a.name === "transform") {
          f.enraged = true;
          this.metrics?.event(f,"rage");
          if (ROSTER[f.data.id].finance) f.budget=20;
          if (ROSTER[f.data.id].okr) this.assignTask(other);
          if (f.meow) f.meow = {normal:0,extra:0};
          if (teleport?.untilRage) f.teleportedAt = -Infinity;
          this.notify("NỘ KHÍ", f, f.i ? "#8ee8da" : "#ffd790","ability");
          this.cue("rage", f);
        } else {
          this.emitMove(f, a);
        }
      }
      if (!a.sequence && !a.summon && !a.fire && a.fired && a.name !== "transform" && (a.name !== "blast" || a.melee) && !a.projectile &&
          !a.connected && a.time <= a.activeUntil) intents.push({ f, other, a });
      if (a.time >= a.duration) f.action = null;
      return;
    }
    faceOpponent(f, other);
    const grounded = f.y <= .1;
    f.crouch = grounded && pad.held.has("crouch");
    f.block = grounded && pad.held.has("block");
    if (!grounded || f.block) f.powerAt = null;
    if (f.block && edge(pad, "block")) f.guardAt = f.now;
    if (grounded && edge(pad,"punch") && pressed(pad,"block")) {
      f.block = false;
      this.beginAttack(f,"throw",pad,true);
      return;
    }
    if (f.block) {
      f.chainDirections.length = 0;
      f.vx *= Math.exp(-dt / 75);
      this.play(f, this.formPose(f, f.crouch ? "block-low" : "block-high"));
      return;
    }
    const powerAge = f.powerAt === null ? Infinity : f.now - f.powerAt;
    const special = rageChord(pad,powerAge <= CHORD_WINDOW);
    if (special) {
      f.powerAt = null;
      this.beginAttack(f,special,pad,grounded);
      return;
    }
    // A lone Nộ input waits briefly so it can also be the first button of a chord.
    if (grounded && edge(pad,"power")) f.powerAt = f.now;
    else if (f.powerAt !== null && powerAge >= CHORD_WINDOW) {
      f.powerAt = null;
      if (!f.enraged && f.rage >= RULES.rageMax) {
        this.start(f,"transform");
        return;
      }
    }
    for (const input of ["throw", "blast", "skill", "kick", "punch"]) {
      if (!edge(pad, input)) continue;
      const normal = command?.move === input ? command : null;
      let chain = null;
      if (grounded && !f.assistOwner && normal) {
        chain = normal.token === "DP" && normal.motions.has("F") ?
          {routes:[],index:0,command:normal,style:CHAIN_STYLES.overhead} : matchChain(normal);
      }
      const inputPad = normal ? {held:normal.held, tap:pad.tap} : pad;
      if (this.beginAttack(f,input,inputPad,grounded,chain)) return;
    }
    const wind=f.enraged && f.data.id==="zephyr";
    if (f.now<f.rootUntil) {
      f.vx=f.dash=0;
      this.play(f,this.formPose(f,f.crouch ? "crouch" : "idle"));
      return;
    }
    if (wind && !grounded && !f.airDashUsed && pad.dash && f.rage>=5) {
      f.airDashUsed=true;
      f.airDashUntil=f.now+150;
      f.airDashDir=pad.dash;
      this.spendRage(f,5);
      this.cue("wind",f);
    }
    if (edge(pad, "jump") && (grounded && !f.crouch || wind && !grounded && !f.airJumpUsed && f.rage>=3)) {
      if (!grounded) {
        f.airJumpUsed=true;
        this.spendRage(f,3);
      }
      f.landedAt = -Infinity;
      f.y = Math.max(.2,f.y);
      f.vy = grounded ? RULES.jumpSpeed : 650;
      this.play(f, this.formPose(f, "jump"), true);
      this.cue("jump", f);
    }
    const movementRate = (other.seeds.length===5 ? .8 : 1) * (insideGarden(other,f) ? .65 : 1) * (1 + (boost?.movement ?? 0)) * teleportSpeed * (1 - (weakened?.movement ?? 0));
    if (pad.dash && grounded && !f.crouch) {
      f.dash = 175;
      f.vx = pad.dash * 405 * movementRate;
      this.cue("dash", f);
    } else if (!f.dash) {
      const move = Number(pad.held.has("right")) - Number(pad.held.has("left"));
      const airborne = f.y > .1;
      const speed = ROSTER[f.data.id].speed * movementRate * (airborne ? RULES.airSpeedMultiplier : f.crouch ? .35 : 1);
      f.vx += (move * speed - f.vx) * Math.min(1, dt / (airborne ? 105 : 90));
    }
    if (f.y > .1) this.play(f, this.formPose(f, "jump"));
    else this.play(f, this.formPose(f, f.crouch ? "crouch" : f.dash ? "run" : Math.abs(f.vx) > 42 ? "walk" : "idle"));
  }
  move(f, dt) {
    if (f.airDashUntil>f.now && f.now>=f.rootUntil) {
      f.x=clamp(f.x+f.airDashDir*1.2*Math.min(dt,f.airDashUntil-f.now),RULES.left,RULES.right);
      f.vx=0;
      return;
    }
    if (f.rootUntil>f.now && !f.reaction) f.vx=0;
    f.x = clamp(f.x + f.vx * dt / 1000, RULES.left, RULES.right);
    if (f.y > 0 || f.vy > 0) {
      f.y = Math.max(0, f.y + f.vy * dt / 1000);
      if (!f.y) f.airJumpUsed=f.airDashUsed=false;
      const gravity = f.reaction ? 1260 : RULES.jumpGravity;
      f.vy = f.y > 0 ? f.vy - gravity * dt / 1000 : 0;
      if (f.reaction?.slam && f.vy < 0) f.vy = Math.min(-630, f.vy);
      if (!f.y && f.reaction?.type === "air-fall") {
        this.cue("fall", f);
        this.react(f, "knockdown", -f.dir, Math.abs(f.vx)*.55, f.reaction.rageArt);
        if (f.data.clips[f.anim].durations.length > 3) {
          f.animTime = f.data.clips[f.anim].durations.slice(0, 2).reduce((a, b) => a+b, 0);
        }
      } else if (!f.y && motionKind(f) === "jump" && !f.action && !f.reaction) {
        f.landedAt = f.now;
        this.cue("land", f);
      }
    }
  }
  separateBodies(p, q) {
    // A fighter's feet must clear the other fighter's head before the bodies can cross.
    const clear = p.y >= q.y + hurtHeight(q) || q.y >= p.y + hurtHeight(p);
    if (p.airDashUntil>p.now || q.airDashUntil>q.now || clear || vanished(p) || vanished(q) || p.reaction?.type === "knockdown" || q.reaction?.type === "knockdown") return;
    const left = p.prevX < q.prevX || (p.prevX === q.prevX && p.dir > 0) ? p : q;
    const right = left === p ? q : p;
    const overlap = RULES.minimumGap - (right.x - left.x);
    if (overlap <= 0) return;
    left.x = clamp(left.x - overlap / 2, RULES.left, RULES.right - RULES.minimumGap);
    right.x = left.x + RULES.minimumGap;
  }
  advanceGait(f) {
    const kind = motionKind(f);
    if (kind !== "walk" && kind !== "run") return;
    const clip = f.data.clips[f.anim];
    const displacement = f.x - f.prevX;
    const distance = Math.abs(displacement);
    const previous = f.animTime;
    const stride = kind === "run" ? 142 : f.data.gait?.walkStride ?? 115;
    const direction = f.data.gait?.reverseOnRetreat && displacement * f.dir < 0 ? -1 : 1;
    const period = clip.milliseconds;
    const advance = distance * period / stride;
    f.animTime = ((previous + direction * advance) % period + period) % period;
    if (distance > 1.5 && kind === "run" && clip.events.some(event => {
      const untilContact = (direction * (event.at_ms - previous) + period) % period;
      return untilContact < advance;
    })) this.dust(f, 4);
  }
  dust(f, count) {
    for (let i = 0; i < count; i++) this.particles.push({
      x: f.x + (i - (count - 1)/2)*7, y: RULES.ground-3,
      vx: (i-count/2)*21, vy: -20 - i*4, left: 190 + i*11, color: "#e3c69a", dust: true,
    });
  }
  summonAssist(owner, action) {
    const id = action.summon[Math.floor(this.random() * action.summon.length)];
    const x = clamp(owner.x - action.facing*104, RULES.left, RULES.right);
    const assist = this.createFighter(ASSETS.fighters[id],owner.i,x,action.facing);
    assist.assistOwner = owner;
    assist.left = PDP_LIFETIME;
    assist.damageScale = PDP_DAMAGE * action.damageScale;
    assist.nextAttack = 180;
    this.assists[owner.i] = assist;
    this.dust(assist, 10);
    this.cue("rage", assist);
    this.notify(ROSTER[id].name, assist, "#ffdf70");
  }
  updateAssists(dt, intents) {
    for (const assist of this.assists) {
      if (!assist) continue;
      const other = this.fighters[1-assist.i];
      const pad = blankPad();
      const distance = other.x - assist.x;
      const gap = Math.abs(distance);
      if (other.hp && gap > 108) {
        pad.held.add(distance < 0 ? "left" : "right");
      } else if (other.hp && !assist.action && !assist.reaction && assist.now >= assist.nextAttack &&
                 other.y < 85 && !["knockdown","air-fall","getup"].includes(other.reaction?.type)) {
        pad.tap.add(gap > 94 || this.random() < .47 ? "kick" : "punch");
        assist.nextAttack = assist.now + 640;
      }
      this.controls(assist,other,pad,dt,intents);
      this.move(assist,dt);
      this.advanceGait(assist);
    }
  }
  teleportEffect(f, effect) {
    this.effects.push({owner:f,effect,x:f.x,y:RULES.ground-f.y,dir:f.dir,elapsed:0,scale:1});
  }
  finishTeleport(f, other) {
    const range = f.action.teleport.retreatRange;
    if (range) {
      const left = Math.max(RULES.left,other.x-range);
      const right = Math.min(RULES.right,other.x+range);
      const leftGap = other.x-left, rightGap = right-other.x;
      f.x = f.prevX = leftGap===rightGap ? f.x<other.x ? left : right : leftGap>rightGap ? left : right;
      f.dir = Math.sign(other.x-f.x);
    } else {
      const behind = -other.dir;
      const distance = RULES.minimumGap + this.random()*52;
      f.x = f.prevX = clamp(other.x+behind*distance,RULES.left,RULES.right);
      // Open the minimum space behind a fighter pressed into the arena wall.
      if ((f.x-other.x)*behind < RULES.minimumGap) other.x = other.prevX = f.x-behind*RULES.minimumGap;
      f.dir = -behind;
    }
    f.action = null;
    f.teleportedAt = f.now;
    this.play(f,this.formPose(f,"idle"),true);
    this.teleportEffect(f,"teleport-in");
    this.cue("dash",f);
  }
  emitMove(f, a) {
    const { name, facing, projectile } = a;
    if (a.healingZone) {
      if (f.enraged) {
        f.healingZone = {art:a.art,rule:a.healingZone,x:f.x,y:RULES.ground,startedAt:f.now,checkedAt:f.now,
          endsAt:f.now+a.healingZone.duration,contact:0};
        this.cue("rage",f);
      }
      return;
    }
    if (a.fire) {
      if (name==="skill" && f.enraged) {
        f.fireRing = {art:a.art,rule:a.fire,radius:a.fire.radius,startedAt:f.now,checkedAt:f.now,
          contact:0,releaseAt:null,armor:true,damageScale:a.damageScale};
        this.cue("rage",f);
      }
      return;
    }
    if (a.summon) {
      this.summonAssist(f,a);
      return;
    }
    if (a.spirits) {
      f.spirits = {art:a.art,left:a.spirits.duration,duration:a.spirits.duration,damage:a.spirits.damage*a.damageScale,
                   leech:a.spirits.leech,flash:0,fruit:null};
      this.cue("rage",f);
      return;
    }
    const family = name.split("-")[0];
    const sound = projectile?.sound ?? ROSTER[a.art.id].sounds?.[family] ??
      (family==="skill" || family==="blast" ? family+"-"+a.art.id :
       family==="punch" ? "swing-light" : family==="kick" ? "swing-heavy" : "throw");
    this.cue(sound, f);
    if (a.melee) return;
    const art = a.art.registration;
    const [dx,dy] = f.data.offsets[a.contactFrame];
    if (name === "skill" && !projectile) {
      const [x,y] = art.skill.hand;
      this.effects.push({ owner:f, effect:art.skill.effect, x:f.x+facing*(x+dx), y:RULES.ground-f.y+y+dy,
                          dir:facing, elapsed:0, scale:art.skill.scale });
    }
    if (name !== "blast" && !projectile) return;
    if (a.ball) {
      const x=f.x+facing*92;
      const wall=facing===1 ? RULES.right+42 : RULES.left-42;
      const turn=clamp((wall-f.x)*facing,0,projectile.range);
      this.projectiles.push({name,owner:f,action:a,art:a.art,dir:facing,x,y:RULES.ground-112,
        launchX:f.x,anchor:f.x,turn,returning:false,ball:true,left:projectile.lifetime,elapsed:0,
        speed:projectile.speed,hitRadius:projectile.hitRadius,shot:projectile.shots[0],
        enraged:a.enraged,damageScale:a.damageScale});
      return;
    }
    if (f.i===1 && this.story?.index===16) this.story.dodged=false;
    const launch = art[name];
    const [x,y] = a.art === f.data ? launch.hand ?? launch.hands.at(-1) : f.data.registration.skill.hand;
    const special = ROSTER[a.art.id].specials?.[name];
    const flight = { name, owner:f, action:a, x:f.x+facing*(x+dx), y:RULES.ground-f.y+y+dy,
                     dir:facing, left:projectile?.lifetime ?? 1400, elapsed:0, burst:false, enraged:a.enraged,
                     art:a.art, damageScale:a.damageScale, hitRadius:projectile?.hitRadius ?? special?.hitRadius,
                     range:f.i===1 && this.story?.ebb && name==="punch" ? 250 : projectile?.range, rangeOrigin:f.x,
                     launchX:special?.sweepLaunch ? f.x : undefined };
    if (!projectile) {
      this.projectiles.push(flight);
      return;
    }
    projectile.shots.forEach((shot,index) => {
      this.projectiles.push({ ...flight, shot, delay:index*(projectile.interval ?? 0),
                              speed:projectile.speed, light:shot.light ?? projectile.light,
                              hitRadius:shot.hitRadius ?? flight.hitRadius, hitstop:projectile.hitstop });
    });
  }
  advanceSequence(f, other, a, intents) {
    const sequence = a.sequence;
    const step = sequence.hits[sequence.next];
    if (!step) return;
    if (a.element==="noctis" && !a.swapped && a.time>=310) {
      a.swapped=true;
      if (f.i && this.story?.index===10) this.story.appeared=f.now;
      const dir=other.x>=f.x ? 1 : -1;
      const reach=f.now>=f.rootUntil ? 380 : 0;
      const destination=clamp(other.x+dir*78,f.x-reach,f.x+reach);
      f.x=f.prevX=clamp(destination,RULES.left,RULES.right);
      a.facing=f.dir=f.x>other.x ? -1 : 1;
      a.targetX=clamp(other.x,a.origin-380,a.origin+380);
      if (a.facing===-dir && f.enraged && f.data.id==="noctis") f.ambushUntil=f.now+2000;
    }
    if (a.element==="zephyr") {
      if (sequence.landed!==sequence.next || !other.hp) {
        a.duration=Math.min(a.duration,a.time+230);
        return;
      }
      if (!sequence.next) {
        const travel=clamp((other.x-a.origin)*a.facing-78,0,350);
        if (f.now>=f.rootUntil) f.x=a.origin+a.facing*travel*Math.min(1,a.time/step.at);
      } else if (other.reaction?.type==="air-juggle") {
        const arc=Math.sin(Math.PI*clamp((a.time-260)/1220,0,1));
        f.y=other.y=1+arc*163;
        f.vy=other.vy=0;
      } else {
        a.duration=Math.min(a.duration,a.time+230);
        return;
      }
    }
    if (sequence.rush) {
      if (f.now<f.rootUntil) return;
      if (sequence.landed !== sequence.next) return;
      if (sequence.next===0) {
        const {origin,gap,range}=sequence.rush;
        const travel = clamp((other.x-origin)*a.facing-gap,0,range-gap);
        const progress = clamp(a.time/step.at,0,1);
        f.x = clamp(origin + a.facing*travel*(1-(1-progress)**2),RULES.left,RULES.right);
      }
    }
    if (sequence.next > 0 && sequence.followAt !== undefined) {
      if (sequence.landed !== sequence.next || !other.hp) return;
      if (sequence.next === sequence.hits.length-1 && a.time >= sequence.followAt) {
        const gap = 84;
        const inside = a.facing > 0 ? other.x >= RULES.left + gap : other.x <= RULES.right - gap;
        if (!inside) a.facing *= -1;
        f.dir = a.facing;
        this.dust(f, 7);
        f.x = f.prevX = clamp(other.x - a.facing * gap, RULES.left, RULES.right);
        f.vx = 0;
        this.dust(f, 7);
        this.cue("dash", f);
        sequence.followAt = undefined;
      }
    }
    if (a.time < step.at) return;
    a.fired = true;
    sequence.next++;
    this.cue(step.sound, f);
    intents.push({f, other, a, step});
  }
  contactFor({ f, other, a, step }) {
    const {name, facing} = a;
    const m = MOVES[name];
    const special = ROSTER[a.art.id].specials?.[name];
    const style = a.chain?.style;
    if (!other.hp || other.invul > 0 || vanished(other) || ["knockdown","air-fall"].includes(other.reaction?.type)) return null;
    const along = (other.x-f.x)*facing;
    if (step?.pillar && (other.y>.1 || Math.abs((other.x-a.origin)*facing-step.pillar)>69)) return null;
    if (a.instrument==="drum") {
      if (Math.abs(along)>step.range) return null;
    } else if (a.drop) {
      if (Math.abs(other.x-a.targetX)>a.radius) return null;
    } else if (a.element==="raika" || step?.echo) {
      if (Math.abs(other.x-a.targetX)>(step?.echo ? 80 : 85)) return null;
    } else if (along < 0 || along > (style?.range ?? step?.range ?? special?.range ?? m.range)) return null;
    if (name === "throw" && (other.y > 12 || f.y > 12 || other.crouch || other.reaction)) return null;
    const top = hurtHeight(other);
    const handHeight = !step && name === "skill" ? -f.data.registration.skill.hand[1] : null;
    const [lo,hi] = handHeight ? [handHeight-38, handHeight+24] : style?.band ?? step?.band ?? special?.band ?? m.band ?? [62,154];
    const bottom = Math.max(f.y+lo,other.y+7);
    const ceiling = Math.min(f.y+hi,other.y+top);
    if (bottom > ceiling) return null;
    const center = (bottom+ceiling)/2 - other.y;
    const zone = step || name==="throw" || name==="skill" ? "body" : center > top*.70 ? "head" : center < top*.36 ? "leg" : "body";
    return { f, other, a, step, zone, art:a.art, damageScale:a.damageScale,
             x:other.x-facing*29, y:RULES.ground-other.y-center };
  }
  resolveIntents(intents) {
    const hits = intents.map(intent => this.contactFor(intent)).filter(Boolean);
    if (this.story?.onStrike) for (const {f,a} of intents) {
      if (f.i===1 && a.element==="raika") this.story.onStrike(this,a,!hits.some(hit=>hit.a===a));
    }
    if (this.story?.index===2) {
      const last=intents.find(intent=>intent.f.i===1 && intent.step?.pillar===360);
      if (last && !hits.some(h=>h.a===last.a && h.step===last.step)) this.story.breakUntil=last.other.now+3000;
    }
    const priority = hit => movePriority[hit.a.name.split("-")[0]];
    for (const hit of hits) {
      if (hits.some(other => other.f.i !== hit.f.i && priority(other) > priority(hit))) continue;
      const {f, other, a, zone} = hit;
      a.connected = true;
      const direction=a.instrument==="drum" ? Math.sign(other.x-f.x)||a.facing : hit.step?.echo ? a.initialFacing : a.facing;
      if (this.strike(f,other,a.name,direction,zone,a.enraged,hit)) {
        a.hitAt = a.time;
        if (a.sequence) {
          a.sequence.landed++;
          if (a.element==="zephyr" && a.sequence.landed===5 && other.reaction?.type==="air-fall") {
            other.vy=-750;
            f.vy=-570;
          }
          if (hit.step.advance !== undefined && f.action === a) f.vx = a.facing*hit.step.advance;
        }
      }
      if (a.sequence?.rush && a.art.effects["meow-claws"]) this.effects.push({owner:f,art:a.art,effect:"meow-claws",
        x:hit.x,y:hit.y,dir:a.facing,elapsed:0,scale:a.sequence.next===a.sequence.hits.length ? 1 : .78});
      const stop = hit.step?.hitstop ?? a.chain?.style?.hitstop ?? (a.chain && !a.chain.finish ? 48 :
        hit.step ? 58 : a.name === "skill" ? 116 : a.name.startsWith("kick") ? 83 : 66);
      this.hitstop = Math.max(this.hitstop,stop);
    }
  }
  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      const waiting = Math.min(p.delay ?? 0, dt);
      if (p.delay > 0) p.delay -= waiting;
      const travelTime = dt - waiting;
      if (!travelTime) continue;
      p.left -= travelTime;
      p.elapsed += travelTime;
      if (p.burst) continue;
      const other = this.fighters[1 - p.owner.i];
      const prior = p.launchX ?? p.x;
      p.launchX = undefined;
      p.x += p.dir * (p.speed ?? 565) * travelTime / 1000;
      if (p.ball) {
        const progress=clamp(Math.abs(p.x-p.anchor)/p.turn,0,1);
        p.y=RULES.ground-(p.returning ? 48+56*Math.sin(Math.PI*progress) :
          112-64*progress+62*Math.sin(Math.PI*progress));
        if (progress===1 && !p.returning) p.x=p.anchor+p.dir*p.turn;
      }
      const atLimit = p.range && (p.x-p.rangeOrigin)*p.dir >= p.range;
      if (atLimit) p.x = p.rangeOrigin+p.dir*p.range;
      const left = Math.min(prior,p.x), right = Math.max(prior,p.x);
      const top = RULES.ground-other.y-hurtHeight(other), bottom = RULES.ground-other.y-7;
      const reachY = p.hitRadius ?? 16;
      const verticalGap = Math.max(0,top-p.y,p.y-bottom);
      const reachX = p.hitRadius ? Math.sqrt(Math.max(0,reachY**2-verticalGap**2)) : 12;
      if ((!p.ball || Math.abs(other.x-p.anchor)<=p.turn) &&
          right+reachX >= other.x-30 && left-reachX <= other.x+30 && p.y+reachY >= top && p.y-reachY <= bottom &&
          (!p.range || Math.abs(other.x-p.rangeOrigin)<=p.range) &&
          other.invul <= 0 && !vanished(other) &&
          !["knockdown", "air-fall"].includes(other.reaction?.type) && p.left > 0) {
        p.x = clamp(other.x-p.dir*30,left,right);
        p.y = clamp(p.y,top,bottom);
        p.burst = true;
        p.left = 166;
        if (this.strike(p.owner,other,p.name,p.dir,"body",p.enraged,p) && !p.shot?.damageOnly && p.owner.action === p.action && p.action) {
          p.action.hitAt = p.action.time;
        }
        this.hitstop = Math.max(this.hitstop,p.hitstop ?? (p.light ? 38 : 100));
      }
      if (p.ball && !p.burst) {
        if (!p.returning && (p.x-p.anchor)*p.dir>=p.turn) {
          p.returning=true;
          p.dir*=-1;
          this.cue("guard",p.owner);
        } else if (p.returning && (p.x-p.anchor)*p.dir>=0) p.left=0;
      }
      if (this.story?.miss && !p.burst && p.owner.i===1) {
        const passed=(p.x-other.x)*p.dir>30+reachY;
        if (passed && p.shot?.ice && other.weakened?.frost && other.weakened.until>other.now) p.coldPass=true;
        if (passed || atLimit || p.left<=0 || p.x < -150 || p.x > 1100) this.story.miss(this,p);
      }
      if ((atLimit && !p.burst) || p.x < -150 || p.x > 1100) p.left = 0;
    }
    this.projectiles = this.projectiles.filter(p => p.left > 0);
  }
  venomCount(owner) {
    let count=0;
    for (const s of this.damageOverTime) if (s.venom && s.attacker===owner) count++;
    return count;
  }
  updateDamageOverTime() {
    const meowDamage = new Map();
    this.damageOverTime = this.damageOverTime.filter(status => {
      const {attacker, defender, direction, enragedHit, spec, damageScale} = status;
      if (status.meow && !attacker.enraged) return false;
      // Allow for rounding from fractional frame durations.
      const elapsed = defender.now + 1e-7;
      while (status.ticks > 0 && defender.hp > 0 && elapsed >= status.nextTick) {
        const modifier = (status.meow ? 1 : 1 - (weakening(attacker)?.damage ?? 0))*this.zoneDamageScale(attacker);
        const lost = this.loseHp(defender,defender.maxHp * spec.fraction * damageScale * modifier);
        status.ticks--;
        status.nextTick += spec.interval;
        this.gainFromDamage(attacker, defender, lost, enragedHit);
        if (status.meow) meowDamage.set(defender, (meowDamage.get(defender) ?? 0) + lost);
        else this.notify(`−${lost}`, defender, "#ffacb3");
        if (!defender.hp) this.react(defender, defender.y > 12 ? "air-fall" : "knockdown", direction, 0);
      }
      return defender.hp > 0 && status.ticks > 0;
    });
    for (const [defender, lost] of meowDamage) this.notify(`−${lost}`, defender, "#c1f4a9");
  }
  updateGardens() {
    for (const owner of this.fighters) {
      if (!owner.garden && !owner.seeds.length) continue;
      const target=this.fighters[1-owner.i];
      if (!owner.enraged || !owner.hp || !target.hp) {
        owner.garden=null;
        owner.seeds.length=0;
        target.rootUntil=0;
        continue;
      }
      const damage=(amount,drain=false)=>{
        if (!amount || !target.hp || vanished(target)) return;
        const lost=this.loseHp(target,amount*this.zoneDamageScale(owner)*(1-(weakening(owner)?.damage ?? 0)));
        this.gainFromDamage(owner,target,lost,true);
        this.notify("−"+lost,target,"#cbff93",drain ? "seed" : "garden");
        if (drain) this.heal(owner,lost*.5);
        if (!target.hp) this.react(target,target.y>12 ? "air-fall" : "knockdown",owner.dir,0);
      };
      const now=owner.now+1e-7;
      let ticks=0;
      for (const seed of owner.seeds) {
        while (seed.nextTick<=Math.min(now,seed.expiresAt+1e-7)) {
          ticks++;
          seed.nextTick+=1000;
        }
      }
      damage(ticks*.004*target.maxHp,true);
      owner.seeds=owner.seeds.filter(seed=>seed.expiresAt>now);
      const garden=owner.garden;
      if (!garden) continue;
      if (!garden.active && now>=garden.startedAt+400) {
        garden.active=true;
        if (insideGarden(owner,target) && !vanished(target) && owner.seeds.length) {
          target.rootUntil=target.now+250*owner.seeds.length;
          target.airDashUntil=target.dash=0;
          damage(8*owner.seeds.length*garden.damageScale);
          owner.seeds.length=0;
        }
      }
      while (garden.nextTick<=Math.min(now,garden.expiresAt+1e-7)) {
        if (insideGarden(owner,target)) damage(8*garden.damageScale);
        garden.nextTick+=1000;
      }
      if (now>=garden.expiresAt) owner.garden=null;
    }
  }
  updateFireRings() {
    const hits = [];
    for (const owner of this.fighters) {
      const ring = owner.fireRing;
      if (!ring) continue;
      if (!owner.hp || (!owner.enraged && ring.releaseAt===null)) {
        owner.fireRing = null;
        continue;
      }
      const target = this.fighters[1-owner.i];
      const inside = target.hp>0 && !vanished(target) && Math.hypot(target.x-owner.x,target.y-owner.y)<=ring.radius;
      const time = Math.min(owner.now,ring.releaseAt ?? Infinity);
      ring.contact = inside ? ring.contact + time-ring.checkedAt : 0;
      ring.checkedAt = time;
      while (ring.contact+1e-7 >= ring.rule.interval) {
        ring.contact = Math.max(0,ring.contact-ring.rule.interval);
        hits.push({owner,target,ring,damage:ring.rule});
      }
      if (ring.releaseAt===null || owner.now+1e-7 < ring.releaseAt) continue;
      owner.fireRing = null;
      this.effects.push({owner,art:ring.art,effect:"fire-release",x:owner.x,y:RULES.ground-owner.y+3,
        dir:1,elapsed:0,scale:ring.radius/ring.rule.radius});
      this.shake = Math.max(this.shake,165);
      if (owner.i && this.story?.index===14) {
        this.story.released=true;
        this.story.stagger(this,owner,"KIỆT SỨC");
      }
      this.cue("impact",owner);
      if (inside) hits.push({owner,target,ring,damage:ring.rule.burst,burst:true});
    }
    for (const {owner,target,ring,damage,burst} of hits) {
      if (!target.hp) continue;
      const lost = this.loseHp(target,(damage.damage+target.maxHp*damage.maxHpFraction)*ring.damageScale*this.zoneDamageScale(owner));
      this.gainFromDamage(owner,target,lost,true);
      this.notify(`−${lost}`,target,burst ? "#ffbf70" : "#ff9d69",burst ? "fire-release" : "fire-tick");
      if (!target.hp || burst && !["knockdown","air-fall"].includes(target.reaction?.type)) {
        const type = !target.hp ? target.y>12 ? "air-fall" : "knockdown" : "hurt-heavy";
        this.react(target,type,Math.sign(target.x-owner.x)||owner.dir,burst ? 155 : 0);
      }
      if (burst && this.training && !owner.i) {
        Object.assign(this.practice,{hits:1,damage:lost,best:Math.max(1,this.practice.best),chain:""});
      }
    }
  }
  updateHealing() {
    for (const owner of this.fighters) {
      if (!owner.hp) {
        owner.healingZone = null;
        continue;
      }
      const recovery=ROSTER[owner.data.id].recovery;
      while (recovery && owner.now+1e-7>=owner.recoveryAt) {
        this.heal(owner,recovery.heal+(owner.maxHp-owner.hp)*recovery.missingHpFraction);
        owner.recoveryAt+=recovery.interval;
      }
      const zone=owner.healingZone;
      if (!zone) continue;
      if (!owner.enraged) {
        owner.healingZone=null;
        continue;
      }
      const time=Math.min(owner.now,zone.endsAt);
      zone.contact=Math.abs(owner.x-zone.x)<=zone.rule.radius ? zone.contact+time-zone.checkedAt : 0;
      zone.checkedAt=time;
      while (zone.contact+1e-7>=zone.rule.interval) {
        this.heal(owner,zone.rule.heal+owner.maxHp*zone.rule.maxHpFraction);
        zone.contact=Math.max(0,zone.contact-zone.rule.interval);
      }
      if (owner.now+1e-7>=zone.endsAt) owner.healingZone=null;
    }
  }
  endRound() {
    const [p, q] = this.fighters;
    this.phase = "roundEnd";
    this.wait = 1650;
    const pRatio = p.hp / p.maxHp, qRatio = q.hp / q.maxHp;
    const winner = pRatio === qRatio ? null : pRatio > qRatio ? p : q;
    this.roundWinner = winner?.i ?? null;
    if (winner) this.scores[winner.i]++;
    this.decidedBy = this.story?.saved ? "Cộng hưởng" : !p.hp || !q.hp ? "K.O." : "Hết giờ";
    this.projectiles = [];
    this.assists = [];
    this.damageOverTime = [];
    this.healthPickup = null;
    for (const f of this.fighters) {
      f.assignment=null;
      f.beats=f.beatsUntil=f.late=f.budget=f.kinetic=0;
      f.spirits = null;
      f.fireRing = null;
      f.healingZone = null;
    }
    if (winner && !winner.reaction && winner.y < 1) {
      winner.action = null;
      winner.block = false;
      this.play(winner, this.formPose(winner, "victory"), true);
      winner.vx = 0;
    }
  }
  step(dt, pads) {
    this.shake = Math.max(0, this.shake - dt);
    if (this.healthAbsorption && (this.healthAbsorption.elapsed+=dt)>=HEALTH_ABSORPTION_MS) this.healthAbsorption=null;
    for (const list of [this.particles, this.text]) for (const a of list) a.left -= dt;
    this.particles = this.particles.filter(a => a.left > 0);
    this.text = this.text.filter(a => a.left > 0);
    for (const p of this.particles) { p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += dt * .36; }
    if (this.phase === "matchEnd") return;
    if (this.phase === "ready") {
      if ((this.wait -= dt) <= 0) this.phase = "fight";
      return;
    }
    const [p, q] = this.fighters;
    for (const f of this.fighters) {
      f.prevX = f.x;
      f.prevY = f.y;
      if (f.spirits) {
        f.spirits.left -= dt;
        f.spirits.flash = Math.max(0,f.spirits.flash-dt);
        if (f.spirits.left <= 1e-7 || !f.hp) f.spirits = null;
      }
    }
    for (const assist of this.assists) {
      if (!assist) continue;
      assist.prevX = assist.x;
      assist.prevY = assist.y;
      assist.left -= dt;
      if (assist.left <= 1e-7 || !assist.assistOwner.hp) {
        this.assists[assist.i] = null;
        this.dust(assist, 7);
      }
    }
    if (this.hitstop > 0 && this.phase === "fight") {
      this.hitstop = Math.max(0,this.hitstop-dt);
      this.fighters.forEach((f,i) => {
        for (const action of pads[i].tap) f.pending.tap.add(action);
        if (hasAttackInput(pads[i])) f.pending.attackHeld = new Set(pads[i].held);
        if (pads[i].chainInputs?.length) f.pending.chainInputs.push(...pads[i].chainInputs.map(input=>({...input,bufferFrame:this.hitstop})));
        f.pending.dash ||= pads[i].dash;
      });
      return;
    }
    for (const effect of this.effects) effect.elapsed += dt;
    this.effects = this.effects.filter(effect => effect.elapsed < (effect.art ?? effect.owner.data).effects[effect.effect].milliseconds);
    if (this.phase === "roundEnd") {
      for (const f of this.fighters) {
        f.animTime += dt;
        f.vx *= Math.exp(-dt / 215);
        this.move(f, dt);
      }
      if ((this.wait -= dt) <= 0) {
        if (this.scores.includes(this.wins) || this.endOnDraw && this.roundWinner===null) this.phase = "matchEnd";
        else this.nextRound();
      }
      return;
    }
    const intents = [];
    this.updateAssists(dt,intents);
    this.fighters.forEach((f,i) => {
      const input = {held:pads[i].held, tap:new Set([...f.pending.tap,...pads[i].tap]), dash:pads[i].dash||f.pending.dash,
        chainInputs:[...f.pending.chainInputs,...(pads[i].chainInputs ?? [])]};
      if (!hasAttackInput(pads[i])) input.attackHeld = f.pending.attackHeld;
      f.pending = blankPad();
      this.controls(f,this.fighters[1-i],input,dt,intents);
    });
    for (const fighter of [p,q]) {
      const x=fighter.x;
      this.move(fighter,dt);
      if (fighter.assignment && !fighter.reaction) fighter.assignment.distance+=Math.abs(fighter.x-x);
    }
    for (const f of this.fighters) if (f.landedAt === f.now && f.prevY > 0) this.dust(f, 8);
    this.separateBodies(p, q);
    faceOpponent(p, q);
    faceOpponent(q, p);
    for (const f of this.fighters) this.advanceGait(f);
    this.story?.garden(p,q);
    this.resolveIntents(intents);
    this.updateProjectiles(dt);
    this.updateDamageOverTime();
    this.updateTasks();
    this.updateGardens();
    this.updateFireRings();
    this.updateHealing();
    this.updateHealthPickup(p);
    this.story?.tick(this,dt);
    if (this.roundMs) this.timer = Math.max(0, this.timer - dt);
    if (this.training) return this.updatePractice();
    if (this.roundMs && !this.timer || !p.hp || !q.hp) this.endRound();
  }
  cpu(dt) {
    const [opponent, f] = this.fighters;
    const profile = ROSTER[f.data.id];
    const rangedPunch = profile.punchPassive;
    const blast = profile.specials?.blast;
    const copy = ROSTER[opponent.data.id].specials?.blast;
    const fire = profile.fire;
    const copyFire = profile.copyBlast && ROSTER[opponent.data.id].fire;
    const skillRange = profile.copyBlast ? copy?.rush?.range ?? copy?.hits?.[0].range ?? copy?.range ?? 420 :
      profile.rhythm?.radius ?? profile.specials?.skill?.hits?.[0].range ?? 166;
    const pad = blankPad();
    const gap = Math.abs(f.x - opponent.x);
    if (this.phase !== "fight") return pad;
    if (this.training && this.practice.mode!=="cpu") {
      const {mode,defend}=this.practice;
      if (mode==="guard" || mode==="low" || mode==="after" && defend) {
        pad.held.add("block");
        if (mode==="low" || opponent.action?.name.endsWith("-low")) pad.held.add("crouch");
      } else if (mode==="jump" && !f.y && !f.action && !f.reaction) {
        pad.tap.add("jump");
      } else if (mode==="jab" && !f.action && !f.reaction) {
        if (gap>96) pad.held.add(f.x>opponent.x?"left":"right");
        else if ((this.cpuTimer-=dt)<=0) {
          pad.tap.add("punch");
          this.cpuTimer=450;
        }
      }
      return pad;
    }
    if (this.story?.cpu(this,pad,gap)) return pad;
    const spacing=profile.element==="sylvia" && f.seeds.length>=3 ? 125 : 94;
    if (gap > spacing) pad.held.add(f.x > opponent.x ? "left" : "right");
    else if (spacing===125 && gap<100) pad.held.add(f.x > opponent.x ? "right" : "left");
    this.cpuTimer -= dt;
    this.cpuGuard -= dt;
    if (this.cpuGuard > 0) {
      pad.held.add("block");
      if (this.cpuCrouch) pad.held.add("crouch");
    }
    if (this.cpuTimer > 0 || f.action || f.reaction) return pad;
    const [base, jitter, defense, attack] = CPU[this.difficulty];
    this.cpuTimer = base + this.random() * jitter;
    const incoming = this.projectiles.find(p => p.owner === opponent && !p.burst && Math.abs(p.x - f.x) < 125);
    const danger=opponent.action?.element==="titan" && opponent.action.time<480 && gap<420;
    const guardChance=profile.element==="lumen" && f.enraged ? Math.min(.95,defense+.22) : profile.element==="titan" ? Math.min(.95,defense+.12) : defense;
    if (danger && !f.y && this.random()<defense) {
      pad.tap.add("jump");
    } else if (this.cpuGuard < 0 && (incoming || gap < 153 && opponent.action && !opponent.action.fired) && this.random() < guardChance) {
      this.cpuGuard = 245;
      this.cpuCrouch = incoming || opponent.action?.name.endsWith("-low");
      pad.held.add("block");
      if (this.cpuCrouch) pad.held.add("crouch");
      pad.tap.add("block");
    } else if (f.enraged && f.rocks===5 && gap<130) {
      pad.tap.add(gap<=101 ? "punch" : "kick");
    } else if (f.enraged && profile.element==="zephyr" && f.y>.1) {
      if (gap>155 && !f.airDashUsed) pad.dash=f.dir;
      else if (gap<134) pad.tap.add("kick");
      else if (f.vy<0 && !f.airJumpUsed) pad.tap.add("jump");
    } else if (f.enraged && profile.element==="zephyr" && gap>195 && this.random()<.45) {
      pad.tap.add("jump");
    } else if (f.enraged && profile.balance && !f.balance && f.rage >= profile.balance.cost) {
      pad.tap.add("skill");
    } else if (f.enraged && !hasPassiveBlast(profile) && f.rage >= MOVES.blast.cost &&
        (f.now-f.teleportedAt <= (profile.teleport?.comboWindow ?? 0) || (fire ? fireReleaseReady(f) && gap<=fire.burst.radius :
          profile.newton ? gap<=profile.ballRange && (f.rage<52 || f.kinetic>=3 || gap>240 || this.random()<.09) :
          profile.rhythm ? gap<=profile.rhythm.range && opponent.y<85 && (f.beats || f.rage<68 || gap>profile.rhythm.radius) :
          profile.okr ? gap<=profile.dropRange && (f.rage<52 || opponent.late>=2 || this.random()<.09) :
          profile.finance ? gap<=650 && (f.budget>=80 || f.rage<52 || this.random()<.08) :
          profile.frost ? gap<=570 && (opponent.weakened?.until>opponent.now || gap>230 || f.rage<52) :
          profile.venom ? gap<=490 && (this.venomCount(f)>=2 || gap>230 || f.rage<52) :
          profile.empathy ? gap<=560 && (!isCalm(f) || f.hp<f.maxHp*.94 || gap>165) :
          profile.element==="titan" ? !this.story && opponent.y<=.1 && gap<420 && (f.rocks<5 || gap>162) :
          profile.element==="sylvia" ? !f.garden && gap<=450 && (f.seeds.length>=3 || f.rage<52) :
          profile.element==="raika" ? gap<=500 && (f.volts>=3 || gap>180 || f.rage<52) :
          profile.element==="lumen" ? gap<=440 && opponent.y<100 && (f.prisms>=2 || gap>180 || f.rage<52) :
          profile.element==="noctis" ? gap<=300 && f.now>=f.rootUntil :
          profile.element==="zephyr" ? gap<=350 :
          profile.healingZone ? !f.healingZone && f.hp<f.maxHp*.80 : profile.spirits ? !f.spirits : profile.assists ? !this.assists[f.i] :
          blast?.rush ? gap <= blast.rush.range : blast?.melee ? gap >= 74 && gap < (blast.hits?.[0].range ?? 230) : gap >= 155 && gap < 420))) {
      pad.tap.add("blast");
    } else if (f.enraged && profile.teleport?.retreatRange && f.teleportedAt===-Infinity && f.rage>=MOVES.skill.cost && gap<190) {
      pad.tap.add("skill");
    } else if (f.enraged && rangedPunch && f.rage >= (rangedPunch.cost ?? 0) && gap >= 126 && gap <= (rangedPunch.range ?? 434)) {
      pad.tap.add("punch");
    } else if (f.enraged && !profile.balance && !hasRagePassive(profile) && f.rage >= MOVES.skill.cost &&
        (fire ? !f.fireRing && gap<=fire.radius : copyFire ? fireReleaseReady(f,opponent) && gap<=copyFire.burst.radius : gap < skillRange)) {
      pad.tap.add("skill");
    } else if (f.rage >= RULES.rageMax && !f.enraged) pad.tap.add("power");
    else if (gap <= 89 && opponent.block && !opponent.crouch && this.random() < attack) pad.tap.add("throw");
    else if (gap < 138 && this.random() < attack * .29) {
      pad.held.add(opponent.crouch || this.random() < .42 ? "crouch" : "high");
      pad.tap.add("kick");
    } else if (gap < 128 && this.random() < attack) pad.tap.add(gap > 101 || this.random() < .44 ? "kick" : "punch");
    else if (gap > 190 && this.random() < attack * .32) pad.dash = f.x > opponent.x ? -1 : 1;
    return pad;
  }
}
