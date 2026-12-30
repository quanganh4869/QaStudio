# DA NANG 3586 · Bản web 0.1.0

## Chạy thử và cập nhật

- Trong thư mục Zombie, chạy `npm ci` khi cài mới, dùng Node 24 và FFmpeg có libvorbis, zscale cùng bộ mã hóa HDR. Chạy `npm run package:web` để tạo lại `dist-web` và `releases/da-nang-3586-v0.1.0.zip`. Tên ZIP lấy phiên bản từ package.json. Khi đổi phiên bản, cập nhật cả thông tin hiển thị trong IndieWeb.
- Chạy `npm run preview:web` ở Zombie và `npm run dev -- --port 5173 --strictPort` ở IndieWeb. Mở [trang game](http://localhost:5173/game/da-nang-3586), chọn Chơi ngay, đăng nhập demo, chọn Chơi mới rồi Vào trận. Esc mở menu tạm dừng và hiện thanh công cụ.
- ZIP chứa 121 tệp, có manifest ghi kích thước và SHA-256. Công cụ đóng gói kiểm tra lại từng tệp sau khi giải nén. SHA-256 của bản đã thử là `1C8AF16555289321EE867EC146364FA6A92CE30CC2935C021AE6C10807D9A2B8`.

## Kết quả

| Chỉ số | Bản gốc | Bản web |
| --- | ---: | ---: |
| Thư mục build | 177,59 MiB | 45,98 MiB |
| ZIP triển khai | — | 39,72 MiB |
| Tài nguyên đã truyền khi vào trận | 78,95 MiB | 20,59 MiB |
| Thời gian tới menu | 28,0 s | 23,9 s |
| Thời gian tới trận, tính từ mở game | 97,8 s | 59,7 s |
| JS heap khi vào trận | 454,7 MiB | 441,6 MiB |
| Tần suất requestAnimationFrame | 10,41/s | 14,72/s |

Đo bằng Playwright trên Chrome headless, 1280 × 720, localhost, cảnh mở đầu chiến dịch. Bản web dùng GTX 1650 và mặc định cho phép điều chỉnh độ phân giải động. Bản gốc chạy trực tiếp, bản web chạy trong iframe. Thời gian gồm thao tác tự động và khởi tạo cảnh. Dung lượng truyền lấy từ Resource Timing tại thời điểm đo. JS heap chỉ phản ánh bộ nhớ JavaScript. Hai lượt đo dùng khoảng lấy mẫu khác nhau, nên cần đo thêm để kết luận mức chênh FPS 5%.

Trên bản web, tổng Content-Length của các phản hồi từ máy chủ game đến lúc vào trận là 26,07 MiB. Số này bao gồm cả phản hồi đã bắt đầu nhưng chưa hoàn tất khi lấy số liệu Resource Timing. Lần mở lại menu trên Chrome ghi nhận 8,24 giây và 9.300 byte truyền thêm.

Trang chủ và trang chi tiết dùng bốn ảnh giới thiệu game dạng WebP có tổng dung lượng 286.146 byte. Trước đăng nhập có 0 yêu cầu tới cổng game. Giả lập màn hình cảm ứng 390 × 844 nhận thông báo yêu cầu PC và không tải game.

## Kiểm tra và giới hạn

- Đã thử vào trận, khóa chuột, thoát và ghi lịch sử trên Chrome, Edge và Firefox. Thử lại khi host lỗi, fullscreen và bảng điều khiển được kiểm tra trên Chrome với trang giả lập phản hồi game. Các lượt kiểm tra Edge và Firefox thực hiện trước lần bật độ phân giải động mặc định cuối cùng.
- Sáu kiểm thử logic của game đạt. Kiểm tra địa hình dừng ở tests/streets.mjs dòng 53, tọa độ (-605, 154.95), độ cao kỳ vọng 0,016 m, đo được 0 m. Bản sao khôi phục các thay đổi về tải model và cảnh cũng gặp lỗi này. Chưa kiểm tra thủ công toàn bộ nhiệm vụ, xe và hoạt ảnh.
- Phiên đăng nhập và lịch sử dùng dữ liệu cục bộ của IndieWeb. Tiến trình chiến dịch vẫn do game quản lý theo origin.

## Đưa lên máy chủ riêng

1. Đặt `VITE_INDIEWEB_ORIGIN` trong môi trường build Zombie thành origin HTTPS của IndieWeb. Đặt `VITE_ZOMBIE_GAME_URL` trong môi trường build IndieWeb thành URL gốc HTTPS của host game. Tạo lại ZIP và chạy `npm run build` ở IndieWeb.
2. Giải nén ZIP vào thư mục phát hành mới trên host game. Cần phục vụ index.html ở gốc tên miền vì game dùng đường dẫn tuyệt đối. Trong cấu hình Nginx mẫu cùng thư mục báo cáo, thay origin mẫu bằng origin IndieWeb, kiểm tra MIME và cấu hình HTTPS.
3. Kiểm tra manifest, vào trận và thử tải lại. Chuyển liên kết current sang thư mục phát hành mới khi kiểm tra đạt. Giữ thư mục cũ để chuyển lại nếu gặp lỗi. Theo dõi 404, lỗi WebGL và thời gian tải trên mạng thực tế.

