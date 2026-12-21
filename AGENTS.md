# Tahano Đại Chiến

## Tạo hoặc chỉnh sửa nhân vật

### Hướng mỹ thuật chung

Cả Đời Thật và Kỳ Ảo dùng **minh họa đối kháng bán hiện thực**. Dàn nhân vật chỉ khác nhau về nhận diện, thể trạng, trang phục và sức mạnh. Giữ cùng cách vẽ mặt, tóc, nếp vải, bóng và đường viền ở mọi tư thế, kể cả khi Nộ.

- **Nhận diện.** Dùng ảnh tham chiếu của người chơi khi có. Đối chiếu Nam và Minh về cách giữ gương mặt, kiểu tóc, kính và thể trạng. Dùng Raika và Zephyr để căn tư thế thủ, Titan cho dáng nặng, Sylvia cho tóc và vải, Lumen cho ánh sáng và vật liệu, Noctis cho tương phản vùng tối. Giữ trang phục và phụ kiện đặc trưng xuyên suốt cả bộ.
- **Giải phẫu.** Dựng dáng đứng thẳng khoảng 6–7 đầu, điều chỉnh theo thể trạng. Thế thủ ba phần tư quay phải, gối hơi chùng, hai chân mở, trọng tâm vững. Đo từ đỉnh sọ đến cằm, vai đến hông, hông đến gối và gối đến gót. Loại tóc, mũ, tà áo và hiệu ứng khỏi phép đo. Khi nằm, so chiều dài cơ thể duỗi với dáng đứng thẳng. Khi co gối, kiểm tra từng đoạn chi. Giữ tỷ lệ bằng một hệ số trên cả hai trục, tránh ép các tư thế khác nhau vào cùng chiều cao.
- **Nét và màu.** Nguồn sáng chính từ trên trái trên hình gốc. Dùng 4–6 cấp sáng tối cho từng vật liệu, viền tối vừa, nét nhỏ ở chi tiết trong khối. Giữ rõ mặt và bàn tay khi thu về kích thước trận. Tránh trộn pixel art, viền đen dày, da phẳng kiểu hoạt hình hoặc ảnh chụp với nét minh họa. Ki phải có hình dáng và chuyển động đặc trưng, để rõ mặt và chân trụ.
- **Chuyển động.** Với bộ mới, dựng chu kỳ thở khoảng 2 giây, mục tiêu 24 khung, vai và ngực dịch khoảng 3–5 px, bàn tay theo nhịp, đế giày cố định. Kiểm tra cả hai dạng. Chỉ nội suy giữa các dáng gần nhau. Thêm tư thế trung gian khi hướng chi thay đổi lớn. Kiểm tra khung đấm trúng, đá hết tầm, nằm, đứng dậy và hai đầu vòng lặp để phát hiện tay chân giãn, co hoặc mất chi.
- **Tách nền.** Ưu tiên nguồn trong suốt. Nếu cần nền màu, chọn màu khác biệt với da, tóc, quần áo và Ki ở cả hai dạng. Lấy mẫu nền thực, giới hạn theo sắc độ và độ bão hòa. Kiểm tra khe giữa các chi, tóc tím và vùng áo tối trên nền sáng, tối và màu đối lập. So với hình nguồn để phát hiện thủng nền như trường hợp Raika. Giữ đệm trong suốt giữa các ô atlas.
- **Nghiệm thu.** Đặt icon, chân dung, dáng chờ, đấm và ngã của cả hai dạng cạnh ít nhất hai nhân vật tham chiếu, cùng tỷ lệ game. Kiểm tra cả hai hướng quay. Chạy `node tools/build.cjs` và `python tools/verify-art.py` (Python có Pillow). Build kiểm tra tệp, kích thước và thời lượng. Bài kiểm tra giải mã đối chiếu alpha, số hình khác nhau và vòng thở. Vẫn phải xem trực tiếp trong Phòng tập để đánh giá nhận diện và chuyển động.

- **Kiểm tra độ nét.** Chạy thêm `python tools/verify-art.py --quality` với Pillow, NumPy và SciPy. Xem lại các ô có chỉ số chi tiết dưới 80% trung vị của chính nhân vật hoặc có mảnh rời từ 10 pixel ở 20% dưới cùng. Đây là dấu hiệu cần xem lại bằng mắt, nhất là với tóc, tua áo và hiệu ứng. So khung trung gian với hai khung liền kề ở tỷ lệ 1:1. Khi nằm, đối chiếu chiều dài từ đầu tới chân sau khi áp dụng tỷ lệ trong game.

### Quy trình

1. **Chốt hình mẫu.** Xác định chiều cao trong game, dáng người, trang phục, vũ khí và Nộ Khí theo yêu cầu của người dùng. Chọn một hình toàn thân chuẩn cho từng nhân vật. Khi dạng biến hình đổi trang phục, dùng thêm hình mẫu cùng gương mặt và tỷ lệ. Dùng ImageGen hoặc vẽ lại khi hình nguồn thiếu chi tiết. Tạo ảnh chân dung và ảnh chọn nhân vật từ cùng bộ hình mẫu.
2. **Dựng chuyển động.** Dùng các tư thế chính cho đứng chờ, đi, chạy, nhảy, cúi, đấm, đá, đỡ cao, đỡ thấp, trúng đòn, ngã, đứng dậy, biến hình, kỹ năng và chiến thắng, theo các clip nhân vật cần trong game. Mỗi nhân vật cần **trên 180 khung cơ thể khác nhau thực sự được các clip sử dụng**. Đo số khung sau khi giải mã atlas. Tạo các khung chuyển tiếp giữa những tư thế tương thích, kiểm tra vòng lặp và giữ rõ nét mặt, tay và trang phục khi chuyển động.
3. **Căn sprite.** Dùng cùng tỷ lệ giải phẫu và điểm gốc của nhân vật giữa các cảnh. Đối chiếu chiều cao ở tư thế đứng và vị trí đầu, hông, tay, chân qua các cảnh. Căn chân tiếp đất và giữ độ cao tự nhiên khi nhảy, cúi hoặc ngã. Nếu chỉ sửa hình ảnh, giữ khung va chạm, thời điểm trúng đòn, thời điểm phóng chiêu và các điểm gắn vũ khí theo dữ liệu gốc. Dùng sprite cho tư thế đỡ. Vẽ vũ khí cầm tay, aura và hiệu ứng chiêu ở lớp tương ứng.
4. **Xuất atlas.** Lấy mẫu từ ảnh gốc ở độ phân giải cao, ghép các phép biến đổi trước khi lấy mẫu để hạn chế mờ do đổi cỡ nhiều lần. Xuất atlas cơ thể và ảnh chọn nhân vật dưới dạng **WebP lossless** có trong suốt. Đặt tên tệp có mã nội dung và lưu trong `public/media/`. Cập nhật `src/assets.js` cho atlas, `body.cells`, `offsets`, các clip, dạng biến hình và điểm gắn vũ khí cần thiết. Thông số chiêu và luật trận nằm trong `src/engine.js`. Sao lưu hình mẫu, nguồn dựng atlas và ảnh đối chiếu để sửa tiếp.
5. **Kiểm tra bằng mắt và bằng build.** So với các mẫu cùng thể trạng ở trên ở kích thước hiển thị thật, nhất là mắt, tóc, nét viền và chi tiết trang phục. Kiểm tra khung đứng, khung giữa chuyển động, đòn đánh, đỡ và biến hình. Xem hai hướng quay, vũ khí, đạn và aura trên cả máy tính lẫn màn hình điện thoại. Kiểm tra số khung, tỷ lệ và độ bám sàn. Chạy `node tools/build.cjs` và chơi thử qua màn hình chọn nhân vật, trận đấu hoặc Phòng tập. Build kiểm tra ít nhất 181 ô atlas được dùng. Kiểm tra hình ảnh riêng để xác nhận các ô có nội dung khác nhau và chuyển động mượt.
6. **Đưa lên production.** Theo yêu cầu của người dùng, sau mỗi lần sửa nhân vật đã kiểm tra, đưa thay đổi lên nhánh `main` của repo để Vercel triển khai. Chờ triển khai xong, kiểm tra trang công khai tải đúng tệp có mã nội dung mới và chơi thử nhân vật trên bản đó. Ghi lại kết quả và đường dẫn bản chạy.

## Mini icon ở màn hình chọn nhân vật

- Vẽ riêng chân dung đầu và vai ba phần tư quay phải từ cùng mẫu dạng thường, đúng màu da, tóc, phụ kiện và hướng sáng của ảnh toàn thân. Cắt icon từ nguồn độ phân giải cao, tránh phóng lớn mặt lấy từ sprite chiến đấu. Xuất ảnh vuông **144 × 144 px**, nền trong suốt, định dạng **WebP lossless**.
- Căn đỉnh tóc gần mép trên, chừa khoảng 0–8 px tùy kiểu tóc. Đặt gương mặt ở nửa trên theo hướng nhìn của mẫu. Cắt ngang ngực hoặc vai ở mép dưới để icon lấp đầy ô ở tỷ lệ giống Nam, Minh, Raika và Lumen.
- Đặt các icon cạnh nhau để kiểm tra ở kích thước hiển thị thật **58–74 px**, gồm cả hai hàng Người chơi và Đối luyện. Ghi đường dẫn icon vào trường `face` trong `src/assets.js`. Ảnh toàn thân dùng trường `portrait`.

## Tham chiếu của dàn nhân vật

- **Titan** có thân hình vạm vỡ và găng đá lớn. Khi Nộ, giáp đá nứt sáng màu hổ phách. Giữ kích thước thân người ổn định khi găng vươn ra. Vẽ trụ Địa Chấn từ mặt đất.
- **Sylvia** có dáng thanh, tóc xanh tết bím. Khi Nộ, dùng sắc ngọc và dây leo. Neo Vườn Địa Đàng vào vị trí gieo, giữ rõ chân võ sĩ khi dây leo mọc lên.
- **Zephyr** có dáng thể thao, tóc bạc và khăn bay. Khi Nộ, có cánh gió màu bạc hà. Canh tỷ lệ theo thân người, loại khăn và cánh khỏi phép đo chiều cao. Kiểm tra riêng nhảy đôi và lướt trên không.

- **Bùi Thùy Dương** mặc áo khoác da đen, áo thun trắng, quần jean ống loe và giày búp bê đen. Chỉ cầm đinh ba khi biến hình. Aura Nộ Khí đen và đỏ.
- **Đỗ Kiều Đức An** cao khoảng **210–220 px** ở tư thế đứng trong game. Mặc áo pickleball Nike trắng, quần đen và cầm vợt. Khi Nộ Khí, dùng aura trắng và giữ mắt như dạng thường.
- **Bùi Văn Đạt** có dáng gầy, mặc sơ mi trắng và quần đen. Khi biến hình, mặc tuxedo đen cổ điển với aura xanh lá và đen.
- Bản vẽ lại ở commit `1222346` có 202 ô cơ thể được dùng của Thùy Dương, 210 của Đức An và 298 của Văn Đạt. Số hình khác nhau theo pixel lần lượt là 200, 210 và 298. Gói hình mẫu, ảnh đối chiếu và dữ liệu dựng lại có trong `../outputs/tahano-nguon-sprite-da-ve-lai.zip` nếu đang làm việc trong workspace Codex gốc.

[Bản production](https://tahanodaichien.vercel.app/)
