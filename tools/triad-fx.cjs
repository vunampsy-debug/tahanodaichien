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
const spark=path("M0 -10Q1 -1 6 0Q1 1 0 10Q-1 1 -6 0Q-1 -1 0 -10","#fffef3");
function build(id,primary,deep){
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
 const tau=2*Math.PI;
 const circle=(r,c,w)=>`<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
 const pair=f=>[-1,1].map(s=>`<g transform="scale(${s} 1)">${f(s)}</g>`).join("");
 const bolt=d=>group(0,0,0,1,path(d,"none",deep,12),.45)+path(d,"none",primary,5)+path(d,"none","white",2);
 const halo=r=>`<circle r="${r}" fill="url(#halo)"/>`;
 const diamond=path("M0 -13L8 0L0 13L-8 0Z",deep,primary,2)+path("M0 -10L3 0L-1 6L-4 0Z","white");
 if(id==="raika"){
  add("ki-aura",284,264,252,8,82,(t,i)=>pair(s=>{
   const x=15*Math.sin(i*3+s),y=10*Math.cos(i*4+s);
   return group(55,-117,0,.99,halo(72),.53)+
    bolt(`M41 -3L${73+x} -52L64 -49L${95+y} -108L75 -98L${97+x} -172L56 -162L${26+y} -231`)+
    path(`M${95+y} -108l26 -32l-10 5l12 -36M64 -49l41 -20l-7 10l31 -21`,"none","#fff7ab",2)+
    repeat(5,k=>group(72+35*Math.sin(k+i+s),-18-48*k,20*i,.9,spark));
  }));
  add("volt",32,32,16,1,90,()=>path("M0 -13L-9 3H-2L-6 13L11 -5H4L8 -13Z","#ffd738","#7e32eb",3)+path("M2 -11L-5 0H2L-2 7L8 -4H1L6 -11","#fff885"));
  add("aim",188,70,35,6,80,t=>`<g transform="scale(1 .3)">${circle(85,deep,7)+circle(84,primary,3)+circle(78*(1-t),primary,4)} </g>`+pair(()=>group(80,-18,0,.8,diamond)));
  add("bolt",240,608,548,6,40,(t,i)=>{
   const x=30*Math.sin(i*3);
   return path("M-29 -530L42 -530L25 -8H-36Z","url(#energy)")+
    bolt(`M0 -535L${x} -360L${x+28} -375L-19 -172L${27+x} -201L0 -6`)+
    pair(s=>group(0,0,0,.9,bolt(`M0 -12L103 -119L64 -112L${74+x*s} -263L5 -279`)))+
    group(0,-48,0,1,halo(58)+repeat(9,k=>group(0,0,k*20,1,path("M-6 0L0 -102L5 0","#fffbd1"))));
  });
 }
 if(id==="lumen"){
  add("ki-aura",288,274,263,10,88,t=>group(0,-127,0,1,halo(129)+circle(89,primary,3)+circle(96,deep,1)+repeat(24,k=>
   group(0,0,15*(k+t),1,path("M-6 -94L0 -127L6 -94","#ffc844","white",1.2)+group(0,-95,0,.47,diamond))))+
   pair(()=>path("M61 -22Q85 -49 110 -131Q103 -74 122 -104Q107 -61 61 -22","url(#energy)")));
  add("prism",32,32,16,1,90,()=>diamond);
  add("ward",100,206,103,4,90,t=>path("M-33 -98L34 -66L41 16Q27 72 -33 98Q-7 17 -33 -98Z","url(#energy)",primary,3)+group(11,0,0,2+t,diamond));
  add("ray",444,132,66,6,46,t=>path("M-219 -16L187 -30L219 0L187 30L-219 16Z","url(#energy)")+
   path("M-218 -6L189 -14L216 0L189 14L-218 6Z","#fffef0")+
   repeat(7,i=>group(-181+350*((t+i/7)%1),i%2?-30:30,20,.9,spark))+
   group(-164,0,0,1,circle(41,primary,4)+repeat(8,i=>group(0,0,45*(i+t),1,group(0,-45,0,.8,diamond)))));
 }
 if(id==="noctis"){
  const claw=path("M-20 0Q13 -53 -22 -80Q32 -57 11 -24Q31 -43 26 -70Q42 -26 -20 0Z","#140e32",deep,2)+path("M-17 -2Q7 -17 23 -37Q9 -9 -17 -2",primary);
  add("ki-aura",290,278,266,10,88,t=>pair(s=>group(61,-87,0,1,halo(83),.7)+
    repeat(3,k=>group(32+k*24,-3-k*54,6*s*Math.sin(t*tau+k),1.24,claw))+
    repeat(6,k=>group(73+32*Math.sin(t*tau+k),-32-38*k,60*k,.49,diamond))));
  add("rift",202,264,252,6,67,t=>group(0,-115,0,1,`<g transform="scale(.59 1)">${halo(115)+circle(106,deep,8)+circle(103,primary,2)}</g>`)+pair(()=>group(48,-4+2*Math.sin(t*tau),-8,1.5,claw)));
  add("cut",234,234,117,4,44,t=>group(0,0,45*t,.95,repeat(3,i=>group(i*16-16,0,0,1,path("M-65 80Q25 31 52 -93Q20 1 -65 80Z","#15082d",primary,2)))));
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
sound("raika",.85,(t,n)=>.22*tone(390*t+560*t*t)+n*(t<.5?.4:4)*Math.exp(-5*Math.max(0,t-.5)));
sound("lumen",1.2,t=>[622,932,1244].reduce((v,h)=>v+.25*tone(h*t)*Math.exp(-3*t),0));
sound("noctis",1,(t,n)=>[.12,.38,.65].reduce((v,a)=>v+(t<a?0:(n*3+tone(83*t))*Math.exp(-17*(t-a))),0));
Promise.all([build("raika","#ffec78","#833afa"),build("lumen","#ffffcc","#ffae19"),build("noctis","#ff365d","#4832a0")]).then(()=>fs.writeFileSync("triad-fx.json",JSON.stringify(data)));
