// Rules shared by the menu and the server. Only the server awards FP and rolls.
const STARTERS=["nam","sylvia","raika"];
const PRICE={B:1500,A:3000,S:6000,SS:15000,SSS:30000};
const REFUND={B:50,A:100,S:250,SS:1000,SSS:3000};
const CRATES={
  standard:{name:"Hộp thường",cost:500,weights:{B:30,A:40,S:23,SS:6,SSS:1}},
  special:{name:"Hộp đặc biệt",cost:5000,weights:{S:55,SS:35,SSS:10}}
};
function cratePool(kind) {
  return Object.entries(CRATES[kind].weights).map(([grade,weight])=>({
    grade,weight,ids:Object.keys(ROSTER).filter(id=>ROSTER[id].grade===grade)
  }));
}
const QUESTS=[
 ["Làm nóng","Hoàn thành 1 trận","games",1],
 ["Nắm đấm thép","Đấm trúng 20 lần","punch",20],
 ["Cước pháp","Đá trúng 15 lần","kick",15],
 ["Phòng thủ cơ bản","Đỡ thành công 10 đòn","guard",10],
 ["Bùng nổ sức mạnh","Kích hoạt Nộ 3 lần","rage",3],
 ["Thử tài võ sĩ","Dùng 2 võ sĩ khác nhau","heroes",2],
 ["Liên hoàn quyền","Thực hiện 3 combo từ 5 đòn","combo5",3],
 ["Tuyệt kỹ","Dùng 5 kỹ năng chủ động","skills",5],
 ["Tấn công dồn dập","Gây 500 sát thương","damage",500],
 ["Thiết đầu công","Đánh ngã đối thủ 5 lần","down",5],
 ["Phản công","Đánh trúng trong 1 giây sau khi đỡ, 3 lần","counter",3],
 ["Không chiến","Đánh trúng 5 lần khi đang trên không","air",5],
 ["Chiến thắng đầu tiên","Thắng 2 trận","wins",2],
 ["Người kể chuyện","Thắng 2 màn cốt truyện","story",2,"story"],
 ["Bước chân chinh phục","Vượt 3 tầng Leo Tháp","tower",3,"tower"],
 ["Cuồng chiến","Vượt 2 tầng Cuồng Nộ","frenzy",2,"frenzy"],
 ["Đa tài","Thắng bằng 2 võ sĩ khác nhau","winners",2],
 ["Kết liễu","K.O. bằng kỹ năng 2 lần","finisher",2],
 ["Bất bại","Thắng 3 trận liên tiếp","streak",3],
 ["Áp đảo","Thắng khi còn ít nhất 70% HP","strong",1],
 ["Bậc thầy combo","Thực hiện combo 10 đòn","combo10",1],
 ["Kẻ săn trùm","Thắng 1 trùm cốt truyện","boss",1,"story"],
 ["Đấu sĩ trực tuyến","Hoàn thành 2 trận Online","online",2,"online"],
 ["Sức mạnh nguyên tố","Thắng 3 trận bằng võ sĩ Kỳ Ảo","fantasy",3],
 ["Lật ngược thế cờ","Thắng với dưới 15% HP","clutch",1],
 ["Bóng ma bất tử","Thắng 1 hiệp không nhận sát thương","perfect",1],
 ["Chinh phục đỉnh cao","Vượt 7 tầng Leo Tháp trong một lượt","towerRun",7,"tower"],
 ["Cuồng nộ vô hạn","Vượt 5 tầng Cuồng Nộ trong một lượt","frenzyRun",5,"frenzy"],
 ["Võ đài trực tuyến","Thắng 2 trận Online","netWin",2,"online"],
 ["Cỗ máy chiến đấu","Gây 2.500 sát thương","damage",2500]
].map(([name,detail,key,goal,mode="duel"],id)=>({id,name,detail,key,goal,mode,fp:[50,75,100,150,200][Math.floor(id/6)]}));
function trialLeft(p,id){return Math.max(0,3-(p?.trials?.[id]||0))}
function onlineRandom(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function campaignRandom(seed,index) {
  let x=(seed ^ Math.imul(index+1,0x9e3779b9))>>>0;
  return ()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    return x/4294967296;
  };
}
const MAX_RECORD=60*60*10;
function recordControls(proof,input) {
  if(proof.ticks++>=MAX_RECORD)return;
  const prev=proof.frames.at(-1);
  if(prev && !input.tap.size && !input.dash && !input.chainInputs.length &&
    !prev[1][1].length && !prev[1][2] && !prev[1][3].length &&
    prev[1][0].length===input.held.size && prev[1][0].every(k=>input.held.has(k))) {
    prev[0]++;
  } else proof.frames.push([1,packControls(input)]);
}
