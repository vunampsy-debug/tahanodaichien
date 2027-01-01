const CHAPTERS=[
  "Rễ cây dưới sân trường","Chuyến bay chưa từng cất cánh","Biển đứng yên",
  "Bệnh án của một thành phố","Đêm không có khán giả","Người không muốn ngày mai đến"
];
const MEMORIES=[
  ["Hạt mầm","Trong ánh vàng, Titan tự tay đập vỡ nền trường. Giữa tiếng đá đổ, anh thì thầm xin lỗi một người đứng bên kia sợi dây đồng."],
  ["Nút dây","Zephyr buộc một đầu dây vào chuông, đầu kia vào cổ tay Blackhole. Anh định kéo cả hai ra khỏi vùng tối. Sợi dây đứt từ phía nào?"],
  ["Bọt khí","Tiếng Aria đếm nhịp lọt qua lớp băng. Đến nhịp mười hai, một giọng yếu ớt xin cô dừng lại."],
  ["Trang bị xé","Nét mực nhòe trên bệnh án. Blackhole đã viết ở mặt sau, “Nếu tôi không trở về, hãy để ngày mai đến.”"],
  ["Bàn tay mở","Bóng của Blackhole mở bàn tay. Khoảnh khắc anh buông sợi dây, Aria chụp lấy đầu còn lại."],
  ["Vé khứ hồi","Mười hai chữ ký dưới lời hứa cùng giữ vết nứt. Ngay trước lúc chuông ghi lại ký ức, Blackhole gạt mười một bàn tay ra."]
];
const ENDINGS=[
  [
    ["Ghế trống","Dây chuông đứt. Vết nứt khép lại, mang theo Blackhole. Kim phút nhích lên lần đầu tiên sau 44 vòng lặp."],
    ["Công viên · 17 giờ 13","Aria mua hai tấm vé tàu theo thói quen. Cô ngồi xuống, lật mặt sau của tấm thứ hai. Chỗ ghi tên đã nhòe."],
    ["Aria","Mình đã hẹn… ai thế nhỉ?"],
    ["Ghế trống","Aria để vé lên ghế bên cạnh. Một góc vé cong lên, dù trời lặng gió. Hãy tìm đủ sáu ký ức để nghe nhịp cuối."]
  ],
  [
    ["Chuyến tàu thứ 44","Sáu mảnh ký ức ghép lại. Aria nghe thấy tiếng bạn bè gọi từ đầu kia sợi dây. Cô thả tay. Lần này Blackhole đón lấy tay họ."],
    ["Sylvia","Titan, giữ chặt! Rễ đã bám vào trụ đá rồi. Aquamarine, đưa nước về phía Boreas!"],
    ["Zephyr","Băng đã thành đường dẫn. Tôi căng dây rồi, Raika! Truyền điện đi!"],
    ["Noctis","Lumen, soi vào mép nứt. Tôi sẽ khâu hai bên bóng lại. Hỏa Viên, hàn kín nó!"],
    ["Vesper","Mỗi người một liều để giữ tỉnh táo. Aria, đến lượt cô."],
    ["Aria","Mọi người, theo nhịp tim của mình. Lần này chúng ta cùng đếm đến mười ba."],
    ["Blackhole","Nhẹ thật… Chia ra cho mười hai người, hóa ra chỉ nặng chừng một cái nắm tay."],
    ["Sân trường · 17 giờ 13","Quả bóng rơi xuống. Xa xa, đoàn tàu thứ 44 lăn bánh. Blackhole chạy theo, Aria ném cho anh tấm vé thứ hai."],
    ["Aria","Nhanh lên. Lần này tôi không quay lại đón anh đâu."]
  ]
];
function episode(fighter,stage,bars,hint,intro,outro) {
  return {fighter,stage,bars,hint,intro,outro,difficulty:bars>=8?"hard":"normal"};
}
const NEXT_EPISODES=[
  episode("raika","airport",5,"Bước khỏi dấu sét rồi đánh trả trong 3 giây để nhận 30 Nộ.",[
    ["Sân bay","Bốn mươi ba chuyến bay. Cùng điểm đến, cùng một phút khởi hành. Vệt cháy trên bảng điện vẫn còn nóng."],
    ["Raika","Chữ trên tường biến mất, nhưng vết sét trên kim loại còn nguyên. Tôi đã ghi từng vòng lặp lên đây."],
    ["Raika","Muốn đọc dòng cuối, cậu phải chạy khác lần trước. Đừng đứng yên khi mặt đất sáng lên!"]
  ],[["Raika","Dòng thứ 44 không có điểm đến. Chỉ có tọa độ một cây cầu ở trên mây."]]),
  episode("zephyr","skybridge",5,"Nút dây · Đánh trúng Zephyr trên không. Giữ đỡ dưới đất để trụ gió.",[
    ["Cầu neo tầng mây","Máy bay đứng yên bên dưới biển mây. Trên cầu, một Zephyr khác đang giữ sợi dây đồng."],
    ["Zephyr","Đừng gọi tên tôi. Tôi chỉ là ký ức của lần đầu tiên. Cứ tám giây gió sẽ đổi hướng. Thử đuổi kịp tôi xem!"]
  ],[["Zephyr","Đầu dây này nối vào đài thu lôi. Đừng cắt nó, dù cậu có nghe thấy gì từ bên kia."]]),
  episode("raika","rod44",8,"Khi Raika còn 400 HP, dụ sét vào cột sáng để cô quá tải 3 giây.",[
    ["Raika","Nếu tôi đánh sét trực tiếp vào dây, tất cả ký ức sẽ cháy hết. Cần một người dẫn đường."],
    ["Raika","Cậu đứng bên cột sáng. Khi tôi khóa mục tiêu, lập tức tránh ra!"]
  ],[["Đài thu lôi","Bảng điều khiển nhấp nháy. Mười hai xung điện chạy ra biển. Một xung khác chạy ngược về."],["Raika","Tín hiệu thứ mười ba đến từ dưới đáy biển. Nó có nhịp tim."]]),
  episode("aquamarine","coast",5,"Né chưởng nước rồi áp sát đánh trúng để nhận 20 Nộ.",[
    ["Bờ biển","Một con sóng dựng thành vách ngăn giữa đất liền và thành phố. Những giọt nước lơ lửng trong nắng."],
    ["Aquamarine","Trong hành lang nước sẽ không có chỗ núp. Đi qua được chưởng của tôi, cậu mới có cơ hội sang bên kia."]
  ],[["Aquamarine","Boreas đóng băng cả đại lộ chỉ để giữ lại vài giây. Đừng để anh ấy lấy luôn hơi ấm của cậu."]]),
  episode("boreas","wavecity",5,"Bọt khí · Khi còn lạnh, đỡ hoặc né Thương băng rồi thắng.",[
    ["Boreas","Cậu có nghe thấy ai đang đếm không? Người ấy đã đếm suốt bốn mươi ba lần tôi thức dậy."],
    ["Boreas","Tôi sẽ mở lối. Coi chừng mũi thương sau khi sương chạm vào da."]
  ],[["Đại lộ trong sóng","Bọt khí cuối cùng tách khỏi lớp băng. Ngọn hải đăng rọi thẳng xuống đáy biển."]]),
  episode("aquamarine","beacon",8,"Sau nửa máu, đèn quét làm nước rút trong 4 giây. Tầm chưởng giảm còn 250 px.",[
    ["Tháp hải đăng chìm","Sau lớp kính nứt, một bóng người nằm bất động dưới chùm sáng xoay tròn."],
    ["Aquamarine","Tôi từng thề không đưa ai tới đây. Nếu cậu thật sự muốn biết người đó là ai, hãy vượt qua tôi."]
  ],[["Aquamarine","Người đang tắt thở là Blackhole. Còn người bảo cô ấy cứ để anh chết… cũng là Blackhole."],["Phòng đèn","Lọ thuốc mang chữ ký Vesper thiếu đúng một liều. Kim tiêm vẫn nguyên niêm phong."]]),
  episode("vesper","hospital",5,"Theo dõi số liều độc. Né bình thuốc khi đang trúng độc để đọc bệnh án.",[
    ["Bệnh viện","Tất cả máy theo dõi đều vẽ cùng một nhịp tim."],
    ["Vesper","Tôi đã nhỏ thuốc vào biển để hiện ra ký ức bị giấu. Thứ đầu tiên hiện lên lại là điều tôi muốn quên nhất."]
  ],[["Vesper","Phải, chính tôi trao chiếc dùi chuông cho Aria. Noctis đã cất bệnh án gốc trong bóng của anh ấy."]]),
  episode("noctis","archive",5,"Trang bị xé · Đánh trúng Noctis trong 2 giây sau khi anh hiện thân.",[
    ["Kho bệnh án vô tận","Những ngăn kéo mở theo từng bước chân. Một trang giấy biến mất dưới chân bạn."],
    ["Noctis","Đừng đuổi theo bóng. Khi tôi biến mất, hãy quay về phía tiếng giấy sột soạt."]
  ],[["Noctis","Thiếu mất một trang sẽ dễ chịu hơn nhiều. Nhưng ai cho ta quyền quyết định Aria được nhớ điều gì?"]]),
  episode("vesper","theatre",8,"Đứng trong vùng xanh 1 giây để giải độc. Vùng đổi bên mỗi 10 giây.",[
    ["Vesper","Cậu nghĩ tôi có thể xóa những gì đã xảy ra bằng một lọ thuốc sao?"],
    ["Vesper","Thử giữ mình tỉnh táo cho đến khi hai chiếc đồng hồ gặp nhau đã."]
  ],[["Vesper","Tôi chỉ muốn cô ấy gọi anh ấy về một lần. Với một người sắp mất bạn, một lần có thể dài đến bao giờ?"],["Tấm vé trong hồ sơ","“Nếu cô còn nghe được tôi, hãy đến trước lúc đèn tắt.” Phía dưới là chữ ký Hỏa Viên."]]),
  episode("lumen","stadium",5,"Dừng chuỗi khi Lumen dựng khiên. Né tia sáng rồi phản công.",[
    ["Sân vận động","Khán đài trống trơn. Từng dãy đèn bật sáng theo tiếng vỗ tay từ một đêm đã cũ."],
    ["Lumen","Tôi muốn khóa ký ức lại. Noctis muốn trả nó cho Aria. Còn Hỏa Viên đã nhóm lò."]
  ],[["Lumen","Ánh sáng chỉ giữ được hình. Muốn thấy bàn tay đã kéo dây, hãy nhìn bóng trên khán đài."]]),
  episode("noctis","eclipse",5,"Bàn tay mở · Đỡ chuẩn một đòn của Noctis.",[
    ["Noctis","Khi mặt trời bị che khuất, cậu sẽ thấy động tác thứ mười hai."],
    ["Noctis","Đừng nhìn kiếm của tôi. Canh đúng lúc vai tôi chuyển động mà đỡ."]
  ],[["Noctis","Blackhole đã buông dây. Nhưng có người đã nắm lấy nó. Nhanh lên, lò đúc đã mở rồi!"]]),
  episode("hoavien","forge",8,"Còn 400 HP, Hỏa Viên kích nổ sau 5 giây. Ra khỏi vòng rồi đánh trả khi cô kiệt sức.",[
    ["Lò đúc mặt trời","Khuôn chuông đang tan chảy trên dòng dung nham."],
    ["Hỏa Viên","Một quả chuông đã lấy mất 43 ngày mai. Cậu định đứng về phía nó sao?"]
  ],[["Hỏa Viên","Tôi đã đốt nó ở vòng thứ chín. Vòng thứ mười nó lại ở đó."],["Hỏa Viên","Chiếc dùi còn chưa chạm vào đồng. Chỉ cần Aria nhớ âm thanh ấy, tim cô ấy sẽ gọi nó về."]]),
  episode("aria","park",5,"Còn nửa máu, Aria đổi từ hút máu sang tấn công dồn dập.",[
    ["Công viên","Mười hai chiếc ghế quanh một vết lõm. Aria ngồi đối diện chỗ trống."],
    ["Aria","Tôi nhớ từng lần mình cứu được anh ấy thêm một ngày. Vậy mà tôi chẳng nhớ chúng tôi đã gặp nhau thế nào."],
    ["Aria","Đấu với tôi một trận bình thường được không? Như hồi ấy."]
  ],[["Aria","Động tác vừa rồi… Trong ký ức không có nó. Vậy là vẫn còn điều có thể thay đổi. Đi theo tôi."]]),
  episode("go","eventrail",5,"Vé khứ hồi · Né hố đen rồi đánh trúng trước khi Blackhole phóng quả tiếp theo.",[
    ["Ga tàu chân trời sự kiện","Đường ray cong thành một vành sáng. Một người đứng giữa hai đầu đường ray, giữ vết nứt bằng trọng lực của mình."],
    ["Blackhole","Đừng bước tới. Càng gần tôi, đòn của cậu càng chậm. Cậu chịu nổi sức nặng này sao?"]
  ],[["Blackhole","Tôi đẩy họ ra vì nghĩ một mình tôi là đủ. Đừng bắt Aria trả giá cho quyết định đó thêm lần nào nữa."]]),
  episode("aria","clocktower",10,"Nối 5 đòn để khóa hồi máu. Đủ 6 ký ức, đỡ 2 trong 3 nhịp cuối và bấm Nộ.",[
    ["Tháp chuông 17 giờ 12","Trên mặt đồng hồ, kim phút run rẩy. Giữa mười hai tiếng chuông là tiếng tim người."],
    ["Aria","Chỉ cần tôi kéo dây, anh ấy lại ở đây. Cậu muốn tôi buông tay vì một ngày mai chưa từng tồn tại ư?"],
    ["Aria","Nếu cậu thực sự nghe được nhịp thứ mười ba… hãy trả lời tôi."]
  ],ENDINGS[0])
];
