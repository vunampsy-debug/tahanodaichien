# Tahano Đại Chiến

Game đối kháng 2D trên trình duyệt. Chọn Lương Vũ Nam, Đỗ Phương Hà, Bùi Thùy Dương, Bùi Văn Đạt hoặc Đỗ Kiều Đức An, chọn một trong sáu sân và đấu với máy. Máy tính dùng bàn phím. Menu **Điều khiển** liệt kê các phím. Điện thoại dùng các nút cảm ứng dưới sàn đấu.

## Chạy trên máy

Cần Node.js. Chạy `node tools/build.cjs` để dựng thư mục `dist`. Phục vụ thư mục đó qua HTTP, chẳng hạn `python -m http.server 8000 --directory dist`, rồi mở `http://localhost:8000`.

- `src/` có mẫu HTML, CSS, mã giao diện, luật trận và manifest tài nguyên.
- `public/media/` có atlas nhân vật, sân đấu, logo, font và âm thanh dùng để dựng web. Khi thay tài nguyên, cập nhật đường dẫn tương ứng trong manifest.
- Mỗi nhân vật cần hơn 180 khung cơ thể trong atlas. Lệnh build yêu cầu ít nhất 181 ô riêng được tham chiếu bởi các clip hoạt ảnh cơ thể.
- `vercel.json` đặt lệnh build và thư mục xuất cho dự án Vercel. Game chạy tĩnh trong trình duyệt.

Nguyên liệu từng khung sprite và công cụ dựng lại atlas nằm trong gói Tahano Đại Chiến dành cho chỉnh sửa hình ảnh.

[Giấy phép font](public/font-license.txt) · [Nguồn âm thanh](public/audio-credits.md)
