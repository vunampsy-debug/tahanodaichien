const sharp=require("sharp"),fs=require("fs"),crypto=require("crypto");
const data={fighters:{},sounds:{}};
const save=(name,ext,bytes)=>{
 const path="media/"+name+"."+crypto.createHash("sha256").update(bytes).digest("hex").slice(0,12)+"."+ext;
 fs.writeFileSync("public/"+path,bytes);
 return "./"+path;
};
const path=(d,fill,stroke="none",w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const group=(x,y,r,s,art,o=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${o}">${art}</g>`;
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
const gem=path("M-9 4L-6 -7L1 -11L9 -4L7 5L-2 9Z","#6e3626","#361e20",1.2)+path("M-9 4L-6 -7L1 -11L9 -4L-1 -3Z","#ffbb52")+path("M-1 -3L9 -4L7 5L-2 9Z","#bc6129")+path("M-6 -7L1 -11L9 -4L1 -8Z","#ffe799");
const spark=path("M0 -10Q1 -1 6 0Q1 1 0 10Q-1 1 -6 0Q-1 -1 0 -10","#fffef3");
const leaf=path("M0 0Q-15 -5 2 -23Q11 -7 0 0Z","#22ad67","#125b47",1.4)+path("M0 0Q-4 -8 2 -22Q0 -8 0 0","#d2ff73");
const flower=repeat(6,i=>group(0,0,i*60,1,path("M0 0Q-10 -8 -1 -14Q8 -10 0 0","#d378f7","#60215f")+path("M0 0L-3 -10L2 -5","#ffc8fb")))+group(0,0,0,.6,spark);
const feather=path("M0 0Q-9 -8 -2 -17L-2 -12L1 -21L8 -27Q8 -20 6 -16L3 -13L6 -14Q7 -6 0 0","#efffff","#4ac4c8")+path("M-2 5Q1 -10 6 -22Q1 -13 -2 5","#268cad");
const slash=path("M-96 12Q-36 -67 87 -22L59 -24L94 -15Q-33 -41 -96 12","url(#energy)")+path("M-91 9Q-20 -51 94 -15Q-27 -45 -91 9","#fff")+path("M-74 -13Q-37 -47 53 -34Q-33 -41 -74 -13","#b6ffff");
const vine=path("M0 0Q-27 -41 6 -62T-7 -119Q45 -87 9 -56T0 0","url(#energy)","#1c684d",1.4)+group(-8,-29,-50,1,leaf)+group(15,-65,64,1,leaf)+group(11,-95,28,.9,flower);
const column=path("M-41 0L-37 -89L-26 -104L-25 -126L-9 -159L20 -144L28 -117L38 -111L42 -4Z","#64342b","#392328",3)+path("M-41 0L-37 -89L-26 -104L-25 -126L-9 -159L-14 -94L-26 -73L-24 -9Z","#dc863b")+path("M-9 -158L20 -144L8 -106L-14 -94Z","#ffd884")+path("M-14 -94L8 -106L16 -69L9 -36L13 0L-22 -7L-26 -73Z","#a85427")+path("M-25 -124L-16 -91L-32 -57L-20 -67L-25 -14L-13 -72L-21 -68L-11 -95Z M21 -142L11 -106L26 -75L22 -40L33 -78L17 -104Z","#ffce37","#ff8436",1.4)+path("M-9 -159L20 -144L-8 -151L-24 -125Z M-37 -89L-25 -104L-37 -76Z","#fff8ce");
const crack=path("M-82 3L-48 -6L-57 0L-22 -9L-4 -6L14 -13L22 -9L66 -11L43 -3L83 6L32 4L42 10L-8 6L-48 15L-33 4Z","#572b21","#e78634",1.5)+path("M-78 4L-25 -5L-34 2L14 -7L50 -5L17 -2L46 3L-9 2L-40 11L-34 5Z","#fff28c");
function build(id,primary,deep,particle){
 const cells=[],effects={},origins={},layers=[];
 let top=0;
 function add(name,w,h,y,n,ms,render,loop=true){
  const frames=[];
  origins[name]=[];
  for(let i=0;i<n;i++){
   frames.push(cells.length);
   cells.push([w*i,top,w,h,0,0]);
   origins[name].push([w/2,y]);
   layers.push(`<svg x="${i*w}" y="${top}" width="${w}" height="${h}">${group(w/2,y,0,1,render(i/n,i))}</svg>`);
  }
  effects[name]={frames,durations:Array(n).fill(ms),milliseconds:ms*n,events:[],loop};
  top+=h;
 }
 add("ki-aura",260,264,252,10,72,t=>{
  const wave=Math.sin(t*2*Math.PI);
  const sides=fn=>[-1,1].map(s=>`<g transform="scale(${s} 1)">`+fn(s)+"</g>").join("");
  if(id==="titan"){
   return group(0,-3,0,.88,crack)+sides(s=>
    path("M0 -2L43 -134L56 -91L101 -173L80 -58L116 -88L91 -4Z","url(#halo)")+
    group(78,-1,12,.68+.055*wave*s,column)+group(58,-1,-6,.42-.035*wave*s,column)+
    repeat(7,i=>{
     const p=(t+i/7+(s+1)*.15)%1;
     return group(66+31*Math.sin(i*5+p*2),-32-171*p,180*p+i*33,.38+.48*Math.sin(p*3.14),gem,Math.sin(p*Math.PI));
    }));
  }
  if(id==="sylvia"){
   return sides(s=>group(48,-1,12+s*3*wave,1.04,vine)+
    group(67,-90,-9+s*4*wave,.97,vine)+
    group(38,-55,21+s*4*wave,.85,vine)+
    repeat(12,i=>{
     const p=(i/12+t)%1;
     return group(69+34*Math.sin(p*6.283+i*2),-13-p*209,360*p,.35+.42*Math.sin(p*3.14),i%4?leaf:flower,Math.sin(p*Math.PI));
    }));
  }
  return repeat(5,i=>{
   const p=(i/5+t)%1;
   const r=.54+.64*p;
   return group(0,-14-p*198,-12+8*Math.sin(6.283*p),r,
    path("M-98 1C-79 -35 85 -39 99 -3C90 -24 -55 -27 -98 1","url(#energy)")+
    path("M98 -6C108 30 -86 40 -99 3Q-72 29 57 8L36 15Q91 6 98 -6","url(#energy)")+
    path("M-94 8Q-47 36 85 8Q-39 43 -94 8","#ffffff"),Math.sin(p*Math.PI));
  })+repeat(9,i=>{
   const p=(t+i/9)%1;
   return group(96*Math.cos(12.566*p),-12-205*p,60+wave*40,.64,feather,Math.sin(p*Math.PI));
  });
 });
 if(id==="titan"){
  add("quake",180,220,200,7,65,(t,i)=>group(0,0,0,1,crack,1-t*.75)+
   (i===0?"":group(0,0,0,[0,.65,1,.96,.85,.55,.28][i],column,Math.min(1,2-2*t)))+
   repeat(17,k=>group((k%2?-1:1)*(15+70*t)*Math.abs(Math.sin(k*24)),-5-(65+121*Math.abs(Math.cos(k)))*Math.sin(Math.PI*t),k*11+t*170,.3+.64*Math.abs(Math.sin(k*7)),gem,1-t*t)),false);
  add("stone",32,32,16,4,100,t=>group(0,0,10*Math.sin(t*6.28),1.25,gem)+group(-5,-7,0,.36+.2*Math.cos(t*6.28),spark));
 }
 if(id==="sylvia"){
  add("garden",400,158,107,5,116,t=>path("M-180 0C-180 -49 180 -49 180 0C180 49 -180 49 -180 0","url(#halo)",primary,3)+
    repeat(24,i=>{
     const a=i*Math.PI/12,x=174*Math.cos(a),y=35*Math.sin(a);
     return group(x,y,Math.sin(a*7+t*6.28)*26,.7,i%3?leaf:flower)+
      (i%2?"":group(x,y-19-14*Math.sin(t*6.28+i),0,.5,spark));
    }));
  add("root",224,170,153,5,110,t=>group(-33,0,-5+6*Math.sin(t*6.28),.85,vine)+group(34,0,4+5*Math.sin(t*6.28),1,vine)+group(0,-14,20,.8,flower));
  add("seed",44,44,22,4,120,t=>group(0,5,-21,1,leaf)+group(1,5,52,.75,leaf)+group(0,5,90*t,.64,flower));
 }
 if(id==="zephyr"){
  add("wind",256,132,66,6,56,t=>group(0,-7,8*Math.sin(t*6.28),1.16,slash)+group(0,6,180,1,slash)+repeat(7,i=>group(89*Math.cos(i+t*6.28),33*Math.sin(i+t*6.28),90+i*35,.78,feather)));
  add("cyclone",244,240,220,6,60,t=>repeat(6,i=>group(0,-10-i*31,8*Math.sin(i+t*6.28)+(i%2?180:0),.53+i*.12,slash))+repeat(13,i=>group(90*Math.cos(i+t*6.28),-20-i*14,90+i*15,.8,feather)));
 }
 const src=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(...cells.map(c=>c[0]+c[2]))}" height="${top}"><defs><linearGradient id="energy" x2="0" y2="1"><stop stop-color="${primary}" stop-opacity=".15"/><stop offset=".49" stop-color="${deep}"/><stop offset=".9" stop-color="${primary}"/><stop offset="1" stop-color="white"/></linearGradient><radialGradient id="halo"><stop stop-color="${primary}" stop-opacity=".12"/><stop offset=".74" stop-color="${primary}" stop-opacity=".65"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient></defs>${layers.join("")}</svg>`;
 return sharp(Buffer.from(src)).webp({lossless:true}).toBuffer().then(bytes=>{
  data.fighters[id]={fx:{uri:save(id+"-fx","webp",bytes),cells},effects,origins:{...origins},auraScale:1,auraOffsetY:0};
 });
}
function sound(name,duration,synth){
 const rate=22050,n=Math.round(rate*duration),b=Buffer.alloc(44+n*2);
 b.write("RIFF");b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(n*2,40);
 let seed=8,noise=0;
 for(let i=0;i<n;i++){
  seed=seed*16807%2147483647;
  noise=.85*noise+.15*(seed/1073741824-1);
  const t=i/rate;
  b.writeInt16LE(Math.round(30000*Math.tanh(synth(t,noise))*Math.min(1,t*80,(duration-t)*20)),44+2*i);
 }
 data.sounds[name]=save(name,"wav",b);
}
const tone=f=>Math.sin(2*Math.PI*f);
sound("sylvia",1.4,t=>[523,659,784,1046,1568].reduce((v,f,i)=>{
 const u=t-i*.105;
 return u<0?v:v+.43*Math.min(1,u*60)*Math.exp(-4*u)*(tone(u*f)+.25*tone(u*f*2.013));
},0));
sound("titan",1.35,(t,n)=>.18*tone(40*t+22*t*t)+[.5,.65,.8].reduce((v,a)=>t<a?v:v+Math.exp(-8*(t-a))*(n*4+tone(53*(t-a)+1.1*Math.sin(18*(t-a)))),0));
sound("wind",.28,(t,n)=>Math.sin(t/.28*Math.PI)*(n*2+.12*tone(740*t-980*t*t)));
sound("zephyr",1.1,(t,n)=>Math.sin(t/1.1*Math.PI)*(n*2.4+.16*tone(470*t+10*Math.sin(32*t)))+.3*tone(109*t)*Math.max(0,t-.75)*4);
Promise.all([build("titan","#ffc23d","#cc5726",gem),build("sylvia","#96ff93","#16b779",leaf),build("zephyr","#dcffff","#46ccdc",feather)]).then(()=>fs.writeFileSync("element-fx.json",JSON.stringify(data)));
