# Tahano Đại Chiến

Game đối kháng 2D trên trình duyệt. Chọn võ sĩ và sân để đấu với máy. Máy tính dùng bàn phím. Trên điện thoại, cụm bên trái dùng phím hướng hoặc joystick và cụm bên phải chứa các nút hành động. Mở **Điều khiển** để xem hướng dẫn và đổi kiểu di chuyển.

Người chơi và đối thủ có thể chọn từ hai hệ **Nhân Vật Đời Thật** và **Nhân Vật Kỳ Ảo**. Hệ Kỳ Ảo gồm **Blackhole**, **Hỏa Viên** và **Aquamarine**.

Trong **Leo Tháp**, chọn một võ sĩ để vượt 10 tầng với 5 thanh máu. Mỗi tầng bắt đầu ở dạng thường với 0 Nộ. **Cuồng Nộ** có 10 thanh máu và 15 tầng, gặp toàn bộ dàn võ sĩ. Hỏa Viên, Aquamarine và Blackhole là ba trùm cuối. Trong Cuồng Nộ, Nộ được mang sang tầng kế và giữ đầy sau khi kích hoạt.

Mỗi tầng có một trận 90 giây. Thắng hồi 35% máu tối đa. Mỗi trận có 30% cơ hội xuất hiện một dấu cộng xanh. Người chơi chạm vào khi đang thiếu máu để hồi 35% máu tối đa. Thua hoặc hòa kết thúc lượt. Tiến độ đầu tầng và kỷ lục được lưu riêng cho từng chế độ trong trình duyệt.

Chọn **Phòng tập** để luyện combo. Đối luyện có ba chế độ đứng yên, luôn đỡ và đỡ sau đòn đầu. Dùng **R** để bật Nộ Khí khi thanh đầy, **↑ + R** cho Chiêu 1 và **↓ + R** cho Chiêu 2. Giữ **E** rồi bấm **Q** để vật gần. Với cụm **AWSD**, dùng **D** để bật Nộ Khí, **↑ + D** cho Chiêu 1 và **↓ + D** cho Chiêu 2. Trên điện thoại, giữ **Lên**, **Xuống** hoặc gạt joystick theo hướng tương ứng rồi chạm nút **Nộ Khí**.

Kết nối tay cầm theo bố cục chuẩn Xbox hoặc PlayStation, mở game rồi bấm một nút. Dùng D-pad hoặc cần trái để di chuyển. Với Xbox, **A** nhảy, **X** đấm, **B** đá, **LB** đỡ và **RB** bật Nộ. Các nút PlayStation tương ứng là **✕**, **□**, **○**, **L1** và **R1**. Giữ **Lên** hoặc **Xuống** cùng nút Nộ để dùng Chiêu 1 hoặc 2. Mở **Điều khiển** để xem trạng thái kết nối và các nút trong menu.

**Đối Kháng Offline** cho hai người chơi trên cùng máy. Thiết bị xác nhận trước nhận Người 1. Bấm **A / ✕** trên từng tay cầm, hoặc **Enter** trên bàn phím trong chế độ bàn phím và tay cầm. Với **2 bàn phím**, cắm bàn phím ngoài rồi dùng **Space** để đăng ký cụm **WASD** và **Enter** để đăng ký cụm **phím hướng**. Trình duyệt phân lượt theo cụm phím đã chọn. Dùng **Ghép lại thiết bị** để đổi thứ tự trước khi vào trận.

## Chạy trên máy

Cần Node.js. Chạy `node tools/build.cjs` để dựng thư mục `dist`. Phục vụ thư mục đó qua HTTP, chẳng hạn `python -m http.server 8000 --directory dist`, rồi mở `http://localhost:8000`.

- `src/` có mẫu HTML, CSS, mã giao diện, luật trận và manifest tài nguyên.
- `public/media/` có atlas nhân vật, sân đấu, logo, font và âm thanh dùng để dựng web. Khi thay tài nguyên, cập nhật đường dẫn tương ứng trong manifest.
- Mỗi nhân vật cần hơn 180 khung cơ thể trong atlas. Lệnh build yêu cầu ít nhất 181 ô riêng được tham chiếu bởi các clip hoạt ảnh cơ thể.
- `vercel.json` đặt lệnh build và thư mục xuất cho dự án Vercel. Game chạy tĩnh trong trình duyệt.

Nguyên liệu từng khung sprite và công cụ dựng lại atlas nằm trong gói Tahano Đại Chiến dành cho chỉnh sửa hình ảnh.

[Giấy phép font](public/font-license.txt) · [Nguồn âm thanh](public/audio-credits.md)
