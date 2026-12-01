# Tahano Đại Chiến

Game đối kháng 2D trên trình duyệt. Chọn Lương Vũ Nam, Đỗ Phương Hà, Bùi Thùy Dương, Bùi Văn Đạt hoặc Đỗ Kiều Đức An, chọn một trong sáu sân và đấu với máy. Máy tính dùng bàn phím. Trên điện thoại, cụm bên trái dùng phím hướng hoặc joystick và cụm bên phải chứa các nút hành động. Mở **Điều khiển** để xem hướng dẫn và đổi kiểu di chuyển.

Chọn **Phòng tập** để luyện combo. Mở **Điều khiển** để xem các chuỗi đẩy ngã, hất tung, quét thấp, hất cao, lướt áp sát, nối đòn khi tiếp đất và phản công sau khi đỡ. Đối luyện có thể đứng yên, luôn đỡ, đỡ sau đòn đầu hoặc đấm đều để tập phản công. Dùng **T** để bật Nộ Khí, **R** để dùng Chiêu 1, giữ **Q** hoặc **W** rồi bấm **R** để dùng Chiêu 2 và giữ **E** rồi bấm **Q** để vật gần.

## Chạy trên máy

Cần Node.js. Chạy `node tools/build.cjs` để dựng thư mục `dist`. Phục vụ thư mục đó qua HTTP, chẳng hạn `python -m http.server 8000 --directory dist`, rồi mở `http://localhost:8000`.

- `src/` có mẫu HTML, CSS, mã giao diện, luật trận và manifest tài nguyên.
- `public/media/` có atlas nhân vật, sân đấu, logo, font và âm thanh dùng để dựng web. Khi thay tài nguyên, cập nhật đường dẫn tương ứng trong manifest.
- Mỗi nhân vật cần hơn 180 khung cơ thể trong atlas. Lệnh build yêu cầu ít nhất 181 ô riêng được tham chiếu bởi các clip hoạt ảnh cơ thể.
- `vercel.json` đặt lệnh build và thư mục xuất cho dự án Vercel. Game chạy tĩnh trong trình duyệt.

Nguyên liệu từng khung sprite và công cụ dựng lại atlas nằm trong gói Tahano Đại Chiến dành cho chỉnh sửa hình ảnh.

[Giấy phép font](public/font-license.txt) · [Nguồn âm thanh](public/audio-credits.md)
