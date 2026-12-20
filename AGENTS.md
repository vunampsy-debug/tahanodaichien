# Tahano Đại Chiến

## Tạo hoặc chỉnh sửa nhân vật

Áp dụng quy trình này khi thêm nhân vật, thay trang phục hoặc sửa sprite. Lấy **Lương Vũ Nam** và **Đỗ Phương Hà** trong bản game đang chạy làm mẫu về độ nét và phong cách. Dùng ảnh người thật làm mẫu nhận diện, tóc và trang phục. Giữ hướng nhìn nghiêng ba phần tư, nét mắt, tóc và nếp áo rõ ở kích thước trong trận, với nét viền tối vừa phải và các mảng sáng tối theo phong cách minh họa của game.

1. **Chốt hình mẫu.** Xác định chiều cao trong game, dáng người, trang phục, vũ khí và Nộ Khí theo yêu cầu của người dùng. Chọn một hình toàn thân chuẩn cho từng nhân vật. Khi dạng biến hình đổi trang phục, dùng thêm hình mẫu cùng gương mặt và tỷ lệ. Dùng ImageGen hoặc vẽ lại khi hình nguồn thiếu chi tiết. Tạo ảnh chân dung và ảnh chọn nhân vật từ cùng bộ hình mẫu.
2. **Dựng chuyển động.** Dùng các tư thế chính cho đứng chờ, đi, chạy, nhảy, cúi, đấm, đá, đỡ cao, đỡ thấp, trúng đòn, ngã, đứng dậy, biến hình, kỹ năng và chiến thắng, theo các clip nhân vật cần trong game. Mỗi nhân vật cần **trên 180 khung cơ thể khác nhau thực sự được các clip sử dụng**. Đo số khung sau khi giải mã atlas. Tạo các khung chuyển tiếp giữa những tư thế tương thích, kiểm tra vòng lặp và giữ rõ nét mặt, tay và trang phục khi chuyển động.
3. **Căn sprite.** Dùng cùng tỷ lệ giải phẫu và điểm gốc của nhân vật giữa các cảnh. Đối chiếu chiều cao ở tư thế đứng và vị trí đầu, hông, tay, chân qua các cảnh. Căn chân tiếp đất và giữ độ cao tự nhiên khi nhảy, cúi hoặc ngã. Nếu chỉ sửa hình ảnh, giữ khung va chạm, thời điểm trúng đòn, thời điểm phóng chiêu và các điểm gắn vũ khí theo dữ liệu gốc. Dùng sprite cho tư thế đỡ. Vẽ vũ khí cầm tay, aura và hiệu ứng chiêu ở lớp tương ứng.
4. **Xuất atlas.** Lấy mẫu từ ảnh gốc ở độ phân giải cao, ghép các phép biến đổi trước khi lấy mẫu để hạn chế mờ do đổi cỡ nhiều lần. Xuất atlas cơ thể và ảnh chọn nhân vật dưới dạng **WebP lossless** có trong suốt. Đặt tên tệp có mã nội dung và lưu trong `public/media/`. Cập nhật `src/assets.js` cho atlas, `body.cells`, `offsets`, các clip, dạng biến hình và điểm gắn vũ khí cần thiết. Thông số chiêu và luật trận nằm trong `src/engine.js`. Sao lưu hình mẫu, nguồn dựng atlas và ảnh đối chiếu để sửa tiếp.
5. **Kiểm tra bằng mắt và bằng build.** So với Nam và Hà ở kích thước hiển thị thật, nhất là mắt, tóc, nét viền và chi tiết trang phục. Kiểm tra khung đứng, khung giữa chuyển động, đòn đánh, đỡ và biến hình. Xem hai hướng quay, vũ khí, đạn và aura trên cả máy tính lẫn màn hình điện thoại. Kiểm tra số khung, tỷ lệ và độ bám sàn. Chạy `node tools/build.cjs` và chơi thử qua màn hình chọn nhân vật, trận đấu hoặc Phòng tập. Build kiểm tra ít nhất 181 ô atlas được dùng. Kiểm tra hình ảnh riêng để xác nhận các ô có nội dung khác nhau và chuyển động mượt.
6. **Đưa lên production.** Theo yêu cầu của người dùng, sau mỗi lần sửa nhân vật đã kiểm tra, đưa thay đổi lên nhánh `main` của repo để Vercel triển khai. Chờ triển khai xong, kiểm tra trang công khai tải đúng tệp có mã nội dung mới và chơi thử nhân vật trên bản đó. Ghi lại kết quả và đường dẫn bản chạy.

## Mini icon ở màn hình chọn nhân vật

- Cắt vùng đầu và vai từ ảnh nguồn độ phân giải cao của cùng nhân vật. Xuất ảnh vuông **144 × 144 px**, nền trong suốt, định dạng **WebP lossless**.
- Căn đỉnh tóc gần mép trên, chừa khoảng 0–8 px tùy kiểu tóc. Đặt gương mặt ở nửa trên theo hướng nhìn của mẫu. Cắt ngang ngực hoặc vai ở mép dưới để icon lấp đầy ô ở tỷ lệ giống Nam, Hà và các nhân vật khác.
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
