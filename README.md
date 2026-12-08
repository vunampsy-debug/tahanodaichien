# Tahano Đại Chiến

Game đối kháng 2D trên trình duyệt. Chọn võ sĩ và sân để đấu với máy. Máy tính dùng bàn phím. Trên điện thoại, cụm bên trái dùng phím hướng hoặc joystick và cụm bên phải chứa các nút hành động. Mở **Điều khiển** để xem hướng dẫn và đổi kiểu di chuyển.

Người chơi và đối thủ có thể chọn từ hai hệ **Nhân Vật Đời Thật** và **Nhân Vật Kỳ Ảo**. Hệ Kỳ Ảo gồm **Blackhole**, **Hỏa Viên** và **Aquamarine**.

Trong **Leo Tháp**, chọn một võ sĩ để vượt 10 tầng, mỗi tầng một trận 90 giây. Sau khi thắng, hồi 25% máu tối đa và mang Nộ còn lại sang tầng kế tiếp. Thua hoặc hòa kết thúc lượt. Trình duyệt lưu đầu tầng và kỷ lục số tầng đã vượt.

Chọn **Phòng tập** để luyện combo. Đối luyện có ba chế độ đứng yên, luôn đỡ và đỡ sau đòn đầu. Dùng **R** để bật Nộ Khí khi thanh đầy, **↑ + R** cho Chiêu 1 và **↓ + R** cho Chiêu 2. Giữ **E** rồi bấm **Q** để vật gần. Với cụm **AWSD**, dùng **D** để bật Nộ Khí, **↑ + D** cho Chiêu 1 và **↓ + D** cho Chiêu 2. Trên điện thoại, giữ **Lên**, **Xuống** hoặc gạt joystick theo hướng tương ứng rồi chạm nút **Nộ Khí**.

## Chạy trên máy

Cần Node.js. Chạy `node tools/build.cjs` để dựng thư mục `dist`. Phục vụ thư mục đó qua HTTP, chẳng hạn `python -m http.server 8000 --directory dist`, rồi mở `http://localhost:8000`.

- `src/` có mẫu HTML, CSS, mã giao diện, luật trận và manifest tài nguyên.
- `public/media/` có atlas nhân vật, sân đấu, logo, font và âm thanh dùng để dựng web. Khi thay tài nguyên, cập nhật đường dẫn tương ứng trong manifest.
- Mỗi nhân vật cần hơn 180 khung cơ thể trong atlas. Lệnh build yêu cầu ít nhất 181 ô riêng được tham chiếu bởi các clip hoạt ảnh cơ thể.
- `vercel.json` đặt lệnh build và thư mục xuất cho dự án Vercel. Game chạy tĩnh trong trình duyệt.

Nguyên liệu từng khung sprite và công cụ dựng lại atlas nằm trong gói Tahano Đại Chiến dành cho chỉnh sửa hình ảnh.

[Giấy phép font](public/font-license.txt) · [Nguồn âm thanh](public/audio-credits.md)
