# Tahano Đại Chiến

Game đối kháng 2D trên trình duyệt. Chọn võ sĩ và sân để đấu với máy. Máy tính dùng bàn phím. Trên điện thoại, cụm bên trái dùng phím hướng hoặc joystick và cụm bên phải chứa các nút hành động. Mở **Điều khiển** để xem hướng dẫn và đổi kiểu di chuyển.

Người chơi và đối thủ có thể chọn từ hai hệ **Nhân Vật Đời Thật** và **Nhân Vật Kỳ Ảo**. Có 15 võ sĩ đời thật và 12 võ sĩ kỳ ảo. Phẩm chất chỉ đổi màu nền avatar, không cộng chỉ số. B giữ nền cũ, A xanh lá, S tím, SS đỏ, SSS vàng kim. Bốn nền từ A trở lên có ánh kim.

Mốc phân hạng dựa trên phần trăm thắng mô phỏng làm tròn, hòa tính nửa điểm. Từ 35% là A, 45% là S, 55% là SS và 75% là SSS. Có thể chạy lại bằng `node tools/rate-fighters.cjs`. Đây là kết quả đấu máy ở hai mức máu và hai thiết lập độ khó, không dự đoán trực tiếp kết quả PvP.

| Võ sĩ | Chiêu 1 khi Nộ | Chiêu 2 |
| --- | --- | --- |
| **Boreas · Băng** | **Sương giá** làm chậm di chuyển 35% và tốc đánh 15% trong 2,5 giây khi đấm hoặc đá trúng. | **Thương băng** gây 42 + 5% máu tối đa, đóng băng mục tiêu còn lạnh 1,25 giây. |
| **Vesper · Độc Dược** | **Tẩm độc** tích tối đa 3 liều, mỗi liều gây 0,5% máu tối đa mỗi giây trong 5 giây. | **Phản ứng độc** gây 38 sát thương rồi kích nổ mỗi liều thêm 16 sát thương. |
| **Aria · Cảm xúc** | **Nhịp tim** cho 18% hút máu khi trên nửa máu, chuyển sang tăng 30% tốc đánh và 20% tốc chạy khi còn nửa máu trở xuống. | **Cộng hưởng** gây 48 sát thương. Bình tâm hồi 8% máu tối đa khi trúng, Phẫn nộ gây thêm 18% máu đã mất của địch. |
| **Titan · Đất** | **Thạch Giáp Bất Diệt** giảm 30% sát thương nhận vào và 60% lực đẩy lùi. Mỗi tầng giáp tăng 5% sát thương đòn thường. Tích đủ 5 tầng để đánh ngã đối thủ. | **Địa Chấn** dựng ba trụ đá liên tiếp gây 15, 20 và 30 sát thương. Trụ cuối gây thêm 5% máu tối đa của mục tiêu. |
| **Sylvia · Thực vật** | **Hạt Giống Ký Sinh** gieo tối đa 5 hạt, mỗi hạt hút 0,4% máu tối đa mỗi giây trong 8 giây. Sylvia hồi một nửa sát thương này. | **Vườn Địa Đàng** tạo vùng bán kính 180 px trong 6 giây, làm chậm 35% và gây 8 sát thương mỗi giây. Mỗi hạt tiêu thụ gây thêm 8 sát thương và trói chân 0,25 giây. |
| **Zephyr · Khí** | **Bước Chân Của Gió** tăng 25% tốc độ di chuyển và 20% sát thương đá trên không. Nhảy lần hai tốn 3 Nộ, lướt trên không tốn 5 Nộ. | **Bão Tố Thiên Không** tung chuỗi 5 cú đá gây tổng cộng 70 sát thương cộng 5% máu tối đa của đối thủ. |

Trong **Leo Tháp**, chọn một võ sĩ để vượt 10 tầng với 5 thanh máu. Mỗi tầng bắt đầu ở dạng thường với 0 Nộ. **Cuồng Nộ** có 10 thanh máu và 27 tầng, gặp toàn bộ dàn võ sĩ. Từ tầng 13, người chơi lần lượt gặp Sylvia, Titan, Zephyr, Raika, Lumen, Noctis, Hỏa Viên, Aquamarine, Blackhole, Boreas, Vesper, Aria, Mr. Mạnh Hùng, Ms. Hương Ly và Ms. Thu Hiền. Mỗi tầng bắt đầu ở dạng thường với 0 Nộ, kể cả khi tiếp tục bản lưu. Sau khi kích hoạt, Nộ giữ đầy đến hết trận. Nút xúc xắc chọn ngẫu nhiên trong danh sách đang lọc và ưu tiên đổi võ sĩ. Bản lưu cũ giữ nguyên số tầng và kỷ lục, nên đối thủ tại tầng 22–24 sẽ thay đổi.

Mỗi tầng có một trận 90 giây. Thắng hồi 35% máu tối đa. Mỗi trận có 30% cơ hội xuất hiện một dấu cộng xanh. Người chơi chạm vào khi đang thiếu máu để hồi 35% máu tối đa. Thua hoặc hòa kết thúc lượt. Tiến độ đầu tầng và kỷ lục được lưu riêng cho từng chế độ trong trình duyệt.

Chọn **Phòng tập** để luyện combo. Đối luyện có ba chế độ đứng yên, luôn đỡ và đỡ sau đòn đầu. Dùng **R** để bật Nộ Khí khi thanh đầy, **↑ + R** cho Chiêu 1 và **↓ + R** cho Chiêu 2. Giữ **E** rồi bấm **Q** để vật gần. Với cụm **AWSD**, dùng **D** để bật Nộ Khí, **↑ + D** cho Chiêu 1 và **↓ + D** cho Chiêu 2. Trên điện thoại, giữ **Lên**, **Xuống** hoặc gạt joystick theo hướng tương ứng rồi chạm nút **Nộ Khí**.

Kết nối tay cầm theo bố cục chuẩn Xbox hoặc PlayStation, mở game rồi bấm một nút. Dùng D-pad hoặc cần trái để di chuyển. Với Xbox, **A** nhảy, **X** đấm, **B** đá, **LB** đỡ và **RB** bật Nộ. Các nút PlayStation tương ứng là **✕**, **□**, **○**, **L1** và **R1**. Giữ **Lên** hoặc **Xuống** cùng nút Nộ để dùng Chiêu 1 hoặc 2. Mở **Điều khiển** để xem trạng thái kết nối và các nút trong menu.

**Đối Kháng Offline** cho hai người chơi trên cùng máy. Thiết bị xác nhận trước nhận Người 1. Bấm **A / ✕** trên từng tay cầm, hoặc **Enter** trên bàn phím trong chế độ bàn phím và tay cầm. Với **2 bàn phím**, cắm bàn phím ngoài rồi dùng **Space** để đăng ký cụm **WASD** và **Enter** để đăng ký cụm **phím hướng**. Trình duyệt phân lượt theo cụm phím đã chọn. Dùng **Ghép lại thiết bị** để đổi thứ tự trước khi vào trận.

## Tài khoản và bộ sưu tập

Chọn **Đăng nhập** bằng tài khoản [Job Fighters Classic](https://job-fighters-classic.vercel.app/) qua email và mật khẩu hoặc Google. Mỗi tên miền giữ phiên đăng nhập riêng. Đăng ký và đặt lại mật khẩu áp dụng cho cả hai game. Tahano dùng chung danh tính, có ví FP và kho võ sĩ riêng. Lộ trình cốt truyện và bản lưu leo tháp vẫn nằm trên thiết bị.

- Khách và tài khoản mới có 5 võ sĩ khởi đầu. Đấu với máy, Online, Leo Tháp và Cuồng Nộ dùng những võ sĩ đã có. Phòng tập, Cốt truyện và 1v1 cùng máy cho thử đủ 27 võ sĩ.
- Tài khoản mới nhận 300 FP. Vào **Tài khoản** để điểm danh nhận 100 FP mỗi ngày theo giờ Việt Nam. Đăng nhập trước khi vào màn cốt truyện. Lần đầu thắng mỗi màn nhận 100 FP hoặc 200 FP ở màn trùm, kèm đối thủ nếu chưa có. Từ ngày sau, mỗi màn có thể nhận thêm 20 FP một lần mỗi ngày. Máy chủ phát lại thao tác để kiểm tra chiến thắng trong tối đa 10 phút thi đấu.
- **Cửa hàng** bán trực tiếp võ sĩ và hai loại hộp. Hộp thường giá 100 FP, hộp đặc biệt giá 1.000 FP chỉ gồm S trở lên. Xem tỷ lệ trước khi mua và mở ở **Kho đồ**. Hộp bỏ qua võ sĩ đã có, tính lại tỷ lệ theo nhóm còn lại và hoàn đủ FP khi hết lựa chọn.

### Quản trị

Đăng nhập bằng tài khoản có quyền `admin` do Job Fighters Classic xác nhận, rồi chọn **Tài khoản → Quản lý tài khoản**. Có thể xem danh sách phân trang, tìm bằng email đầy đủ, UID hoặc đầu tên, kiểm tra ví và kho, cấp FP, điều chỉnh số hộp, mở võ sĩ, tạo gói và cấp gói. Chọn gói **Toàn bộ võ sĩ** để mở hết. Quyền quản trị cũng cho phép chọn mọi võ sĩ khi chơi.

Máy chủ kiểm tra lại quyền với Job Fighters trước từng yêu cầu quản lý. Các thay đổi có lý do và nhật ký trong hồ sơ Tahano của người nhận. Xem hồ sơ chưa chơi không tạo ví. Lần cấp đầu tiên cho tài khoản đó sẽ khởi tạo ví kèm quà tân thủ một lần. Quyền quản trị không dựa vào email nhập trong trình duyệt. Các thao tác này không sửa ví, kho hoặc quyền của Job Fighters Classic.

### Cấu hình và kiểm tra tài khoản

Dùng `FIREBASE_WEB_CONFIG` dạng JSON của ứng dụng web Job Fighters Classic thuộc dự án `balowellbeing`. Chỉ các trường Web SDK công khai được nhúng lúc build. Cho phép tên miền triển khai trong Firebase Authentication. Máy chủ gọi `accountInit` và `accountRefresh` của Job Fighters với Firebase ID token, dùng UID đã xác minh để truy cập dữ liệu Tahano ở Vercel Blob riêng tư qua `BLOB_READ_WRITE_TOKEN`. Giữ token Blob trên máy chủ. Build cục bộ thiếu cấu hình Firebase vẫn chơi được dưới dạng khách.

Chạy `node tools/verify-account.cjs` để kiểm tra ví, tranh chấp giao dịch và phần thưởng. Sau khi build, chạy `node tools/verify-mobile.cjs --account` với Chrome để kiểm tra giao diện bằng kho tạm. Thêm `--emulator` nếu Firebase Auth Emulator dự án `demo-tahano` đang chạy ở cổng 9099. Dùng `--firebase` để kiểm tra tải Web SDK thật mà không đăng nhập.

## Cốt truyện · Hồi chuông thứ mười ba

Chọn **Cốt truyện** để tiếp tục từ màn đã mở trên thiết bị. Có 6 chương, mỗi chương gồm 3 trận với đối thủ Kỳ Ảo. Chọn một trong 27 võ sĩ trước từng trận. Mỗi trận có một hiệp, không giới hạn thời gian, hồi đầy máu và về dạng thường. Sau khi đỡ chuẩn, bấm Nộ trong 500 ms để Bẻ nhịp một lần mỗi trận.

### Chương 1 · Rễ cây dưới sân trường

| Màn | Đối thủ | Mục tiêu phụ |
| --- | --- | --- |
| Sân trường | Zephyr · 500 HP | Đỡ rồi đánh trả trong 3 giây để nhận 30 Nộ lần đầu. |
| Nhà kính ngược | Sylvia · 500 HP | Rời vườn đang hoạt động, đánh trúng từ ngoài trong 3 giây để lấy Hạt mầm. Nếu bỏ lỡ, chọn Thử thách Hạt mầm sau khi thắng màn này. |
| Hầm móng khổng lồ | Titan · 800 HP | Ở 400 HP, Titan mở giáp. Né trụ cuối và phản công trong 3 giây để phá giáp trong 3 giây. |

### Chương 2 đến 6

| Chương | Ba đối thủ theo thứ tự | Ký ức ở trận thứ hai | Trận cuối |
| --- | --- | --- | --- |
| 2 · Chuyến bay chưa từng cất cánh | Raika, Zephyr, Raika | Đánh trúng Zephyr khi anh đang trên không. | Dụ Raika đánh sét vào cột sáng để cô quá tải. |
| 3 · Biển đứng yên | Aquamarine, Boreas, Aquamarine | Khi còn lạnh, đỡ hoặc né thương băng rồi thắng. | Tận dụng lúc nước rút để vượt qua chưởng nước. |
| 4 · Bệnh án của một thành phố | Vesper, Noctis, Vesper | Đánh trúng Noctis trong 2 giây sau khi anh hiện thân. | Đứng trong vùng xanh 1 giây để giải độc. |
| 5 · Đêm không có khán giả | Lumen, Noctis, Hỏa Viên | Đỡ chuẩn một đòn của Noctis. | Rời vòng lửa trước khi nổ rồi phản công. |
| 6 · Người không muốn ngày mai đến | Aria, Blackhole, Aria | Né quả cầu rồi đánh trúng trước quả tiếp theo. | Nối 5 đòn để ngăn Aria hồi máu trong 4 giây. |

Có thể thắng cả 18 màn mà không cần nhặt ký ức. Để tìm đoạn kết thứ hai, quay lại từng chương, chọn **Thử lại** ở mục ký ức còn thiếu. Khi có đủ 6 mảnh, đấu lại màn cuối. Lúc Aria còn 200 HP, giữ Đỡ trên mặt đất để bắt ít nhất 2 trong 3 nhịp, rồi bấm Nộ. Nếu lỡ nhịp, bấm Nộ để thử lại ngay hoặc đợi để tiếp tục giao đấu.

Tiến độ, võ sĩ vừa chọn, ký ức và các kết đã xem được lưu riêng trên trình duyệt. Dữ liệu chương 1 cũ vẫn dùng được. Thắng màn thứ hai và thứ ba của mỗi chương để mở sân tương ứng trong Đấu máy, Phòng tập và 1v1 cùng máy. Các luật cốt truyện chỉ có trong chiến dịch. Chạy `node tools/verify-story.cjs` để thử luật, sau khi build dùng `node tools/verify-mobile.cjs --story` để kiểm tra luồng giao diện với hồ sơ Chrome tạm.

### Ảnh trận đấu

Hội thoại dùng chân dung từ danh sách võ sĩ. Ảnh chọn sân dùng bản thu nhỏ 384 × 216. Sau khi đổi atlas gốc, chạy `node tools/pack-web.cjs` với Sharp để đóng gói WebP cho trình duyệt và cập nhật `src/web-atlases.json`. Đưa cả tệp ánh xạ và ảnh mới vào cùng bản cập nhật. Bước build thông thường chỉ xác minh và dùng các tệp đã đóng gói.

## Chạy trên máy

Cần Node.js. Chạy `node tools/build.cjs` để dựng thư mục `dist`. Phục vụ thư mục đó qua HTTP, chẳng hạn `python -m http.server 8000 --directory dist`, rồi mở `http://localhost:8000`.

- `src/` có mẫu HTML, CSS, mã giao diện, luật trận và manifest tài nguyên.
- `public/media/` có atlas nhân vật, sân đấu, logo, font và âm thanh dùng để dựng web. Khi thay tài nguyên, cập nhật đường dẫn tương ứng trong manifest.
- Mỗi nhân vật cần hơn 180 khung cơ thể trong atlas. Lệnh build yêu cầu ít nhất 181 ô riêng được tham chiếu bởi các clip hoạt ảnh cơ thể.
- `vercel.json` đặt lệnh build và thư mục xuất cho dự án Vercel. Game chạy tĩnh trong trình duyệt.

Nguyên liệu từng khung sprite và công cụ dựng lại atlas nằm trong gói Tahano Đại Chiến dành cho chỉnh sửa hình ảnh.

[Giấy phép font](public/font-license.txt) · [Nguồn âm thanh](public/audio-credits.md)

## Chơi trên điện thoại

Cầm máy ngang. Trong Hướng dẫn, chọn Phím hướng hoặc Joystick. Kéo hai cụm trong hình xem thử để thay đổi vị trí, chỉnh cỡ và độ rõ, hoặc bật Đảo tay. Cài đặt được lưu riêng trong ứng dụng và từng trình duyệt. Nhấn Đặt lại để trở về phím hướng mặc định.

- Khi thanh Nộ đầy, chạm nút lửa để biến hình. Trong trạng thái Nộ, giữ Lên hoặc Xuống rồi chạm lửa để dùng Chiêu 1 hoặc Chiêu 2. Có thể chạm trực tiếp C1 hoặc C2 nếu bật Chiêu nhanh. Nút mờ khi chưa đủ điều kiện. Chiêu nội tại tự kích hoạt.
- Xoay máy hoặc chuyển ứng dụng sẽ tạm dừng. Chọn Tiếp tục để chơi. Điện thoại bắt buộc chơi ngang. Nhấn Quay ngang để chơi hoặc tắt khóa xoay và xoay máy.
- Khi chơi trên máy cấu hình thấp, bật Giảm hiệu ứng để tắt rung màn hình và bớt hạt. Rung phản hồi phụ thuộc máy và hỗ trợ WebView.

## APK Android

Từ 1.0.3, APK cho phép WebView gửi yêu cầu xác thực đến `identitytoolkit.googleapis.com` và làm mới phiên qua `securetoken.googleapis.com`. Nút Google dùng Credential Manager trên Android và chỉ trả kết quả về khung chính của tên miền game. Đăng ký chữ ký release của ứng dụng Android trong Firebase và dùng OAuth client ID loại Web của cùng dự án. Không đưa khóa ký hoặc client secret vào APK. Bản 1.0.2 chặn các kết nối này nên cần cài đè để đăng nhập. Bản web đóng gói Firebase Auth khi build, chỉ tải từ cùng tên miền lúc cần.

Từ 1.0.2, APK chứa sẵn hình WebP trong public/media. WebView chỉ đọc cục bộ tệp trùng tên và mã nội dung. Ảnh mới, mã game và phiên bản vẫn tải từ Vercel. Cài đè bản release để giữ tiến độ.

1. Chuyển tệp Tahano-1.0.3-release.apk sang điện thoại Android 8 trở lên có Android System WebView cập nhật. Kiểm tra SHA-256 của tệp với thông tin đi kèm bản phát hành.
2. Mở tệp bằng trình quản lý tệp. Nếu máy yêu cầu, cho phép ứng dụng quản lý tệp cài đặt từ nguồn này, cài xong có thể tắt lại quyền đó.
3. Mở Tahano Đại Chiến khi có Internet. Tiến độ được lưu trong WebView trên máy. Không xóa dữ liệu ứng dụng hoặc gỡ cài đặt nếu muốn giữ tiến độ. Bản debug dùng ID riêng và không dùng chung dữ liệu.
4. Nút Quay lại đóng hộp thoại, tạm dừng trận, trở về từ màn hình chọn hoặc hỏi xác nhận thoát ở trang chủ.

### Phát hành web

Chạy node tools/build.cjs, node tools/verify-tower.cjs và node tools/verify-mobile.cjs bằng Node 22 trở lên. Bài kiểm tra mobile dùng Edge trên Windows, có thể đặt BROWSER_PATH tới Chrome hoặc Edge. Thêm --screenshots để ghi ảnh vào thư mục outputs bên ngoài repo. Đặt TAHANO_TEST_URL để kiểm thử bản công khai, bỏ biến này để chạy thử chuyển phiên bản trên máy.

Sau khi kiểm tra, đưa thay đổi lên main cho Vercel. So sánh version.json trên production với dist/version.json và 8 ký tự đầu trong Hướng dẫn. Tệp HTML và version.json cần được kiểm tra lại với máy chủ, các tệp trong media đổi tên theo nội dung. Ứng dụng kiểm tra bản mới khi mở hoặc trở về trang chủ và định kỳ khi ở đó. Khi gặp lỗi phát hành, khôi phục bản Vercel đã chạy tốt rồi kiểm tra lại mã phiên bản. Không tải lại giữa trận.

### Phát hành Android

Dùng JDK 17 hoặc 21, Android SDK Platform 35 và Build Tools 35. Cấu hình JAVA_HOME, ANDROID_HOME. Trong android/ chạy ./gradlew assembleDebug hoặc trên Windows dùng PowerShell 7 chạy ./release.ps1 để build cả hai bản đã ký. Kết quả nằm trong android/build/outputs/apk/. Kiểm tra bằng apksigner verify --verbose --print-certs và zipalign -c 4. Cài thử trên thiết bị được phép bằng adb install -r với đường dẫn tệp.

Bản chính có applicationId app.vercel.tahanodaichien. Chỉ cần phát hành lại APK khi thay đổi phần Android, ví dụ quyền, biểu tượng, địa chỉ máy chủ hoặc tính năng native. Tăng versionCode, đổi versionName trong android/build.gradle và ký bằng khóa cũ. Không thay khóa khi nâng cấp.

Khóa ký được lưu ngoài repo trong thư mục .android/tahano-release của tài khoản Windows tạo bản đầu. Sao lưu tahano.p12 vào kho riêng được mã hóa và lưu mật khẩu trong trình quản lý mật khẩu an toàn. password.dpapi chỉ dùng được với tài khoản và máy đã mã hóa. Dùng PowerShell 7 trên máy gốc để chuyển mật khẩu trực tiếp vào kho bí mật, tránh ghi ra màn hình, lịch sử lệnh hay log. Khi chuyển máy, khôi phục khóa trước khi chạy script và cung cấp đường dẫn khóa cùng mật khẩu bằng TAHANO_STORE và TAHANO_PASSWORD cho Gradle assembleRelease. Alias là tahano. Kiểm tra dấu vân tay chứng chỉ giống bản trước. Không commit khóa, mật khẩu hay APK.

## Đấu Online

Chủ phòng chọn **Tạo phòng** và gửi mã 8 ký tự cho bạn chơi. Người thứ hai nhập mã rồi bấm **Vào phòng**. Khi hai bên kết nối, mỗi người chọn võ sĩ và thấy lựa chọn của đối thủ. Chủ phòng chọn sân và luật. Bấm **Sẵn sàng** để khóa lựa chọn. Hai máy cùng tải xong mới vào trận. Về màn hình chọn sẽ rời phòng.

PeerJS ghép kết nối WebRTC trực tiếp. Mã phòng đồng thời được đăng ký qua WebSocket trên cùng tên miền. Khi kết nối trực tiếp không khả dụng, game thử chuyển tiếp qua /api/relay. Cả hai kết nối phải đến cùng một tiến trình máy chủ. Nếu không tìm được phòng, kiểm tra mã, cập nhật cả hai máy và thử tạo lại. Không có máy chủ trọng tài. Chỉ gửi mã cho người tin cậy.

Mô phỏng 60 bước mỗi giây với dự đoán tối đa 15 bước. Khi chờ mạng, game lưu tối đa 12 nhóm phím gần nhất. Trên đường chuyển tiếp, khi socket đóng giữa trận, game thử ghép lại và gửi các gói thiếu trong cửa sổ 30 bước. Chỉ số ms là thời gian khứ hồi đã làm mượt.

Chạy npm ci, node tools/build.cjs và node tools/verify-online.cjs. Kiểm tra hai trình duyệt cùng bản dựng, đổi võ sĩ và xác nhận hai bên thấy đúng tên, thử lại khi tắt WebRTC và khi ngắt socket. Máy chủ tĩnh chỉ phục vụ phần trình duyệt. Phải chạy chức năng /api/relay để kiểm tra dự phòng.

### Độ nét và kiểm tra sprite

- Mỗi võ sĩ dùng một bộ khung chuẩn. Khi có thêm `body.hd`, mỗi ô HD dùng cùng chỉ số với ô chuẩn. Khung chuẩn quyết định kích thước hiển thị, điểm tựa và vị trí vũ khí. Đặt ranh giới ô tại khoảng trống giữa các tư thế trên ảnh nguồn và kiểm tra riêng đế giày, đầu ngón tay, tóc, tà áo.
- Trình duyệt ưu tiên bộ HD cho hai võ sĩ chính khi chiều rộng sân ước tính đạt 1.200 pixel vật lý, máy đủ bộ nhớ và mạng phù hợp. Chế độ nhẹ, tiết kiệm dữ liệu và trợ thủ dùng bộ chuẩn khi tải mới. Nếu tải HD thất bại, game thử lại bằng bộ chuẩn.
- Dựng game với `node tools/build.cjs`, sau đó chạy `node tools/verify-mobile.cjs --sprites` để giải mã các atlas, kiểm tra ô trống, số khung khác nhau và phần giày của Vân Anh. Dùng `BROWSER_PATH` để chọn trình duyệt Chromium khác Edge. Kiểm tra bằng mắt các dáng chuyển tiếp trên nền tương phản vì đếm pixel không phát hiện được mọi lỗi giải phẫu.
