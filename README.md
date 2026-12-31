# QAStudio — Indie Gaming Platform

Cấu trúc dự án được tách thành 2 thư mục chính với file `.env` dùng chung ở thư mục gốc:

```text
.
├── .env          # Biến môi trường dùng chung (cùng cấp frontend/ và backend/)
├── .env.example  # Mẫu cấu hình môi trường
├── frontend/     # React 19 + TypeScript + Vite + Tailwind CSS v4 (Player Web & Admin)
├── backend/      # FastAPI + Python + Pydantic Settings + SQLModel/SQLAlchemy
└── deploy/       # Tài liệu & cấu hình Nginx cho game host độc lập
```

## Thiết kế cơ sở dữ liệu

[Sơ đồ ERD đề xuất](docs/erd.svg) · [Quan hệ giữa các bảng, phân quyền user/admin và đối chiếu với hiện trạng](docs/erd.md)

## Chạy Frontend

```bash
cd frontend
npm install
npm run dev
```

## Chạy Backend (FastAPI)

```bash
cd backend
uv sync
uv run python main.py
```

API chạy mặc định tại `http://localhost:8000` (Swagger Docs: `http://localhost:8000/docs`, Healthcheck: `http://localhost:8000/api/v1/health`).

## Quản trị QAStudio

Xem giao diện với dữ liệu thử trên [máy tính](docs/admin-desktop.png), [điện thoại](docs/admin-mobile.png) và [cửa sổ game](docs/admin-game.png).

Đăng nhập Google bằng tài khoản đã xác minh trong `ADMIN_ALLOWLIST_EMAILS`, sau đó mở [trang quản trị](http://localhost:5173/admin) hoặc chọn **Admin** trên thanh điều hướng. Nút **Chuyển sang User** đưa bạn về trang người chơi bằng cùng tài khoản. API quản trị luôn kiểm tra phiên, trạng thái tài khoản, cờ quản trị và danh sách email cho phép.

- Hệ thống chỉ dùng hai vai trò `admin` và `user`. Có thể có nhiều tài khoản cùng vai trò admin. Hai cột cũ `is_admin` và `admin_role` vẫn được giữ để tương thích với cơ sở dữ liệu cũ.
- Đăng ký bằng mật khẩu bị chặn với email dành cho quản trị. Tài khoản mật khẩu đã có quyền admin vẫn dùng được API đăng nhập nếu còn trong danh sách. Một tài khoản mật khẩu thường đã tồn tại không tự được thăng quyền khi liên kết Google.
- Chạy cả frontend và backend. Khi `DB_INIT=true`, backend tạo các bảng mới `activity_logs`, `game_restrictions`, `save_locks`, `game_builds`, `build_files`, `broadcasts`, `player_bans` và bổ sung cờ còn thiếu khi khởi động. Nếu tắt khởi tạo tự động, cần tạo các bảng và cờ này trước khi cập nhật ứng dụng. Danh mục người chơi cần API `/games`.
- Dùng **Ctrl K** hoặc **⌘ K** để tìm nhanh. Chọn một dòng để xem chi tiết, thao tác hoặc mở dữ liệu liên quan. CSV xuất các dòng trong trang hiện tại. Mỗi thay đổi từ giao diện yêu cầu lý do và được lưu cùng nhật ký quản trị.
- Biểu đồ theo ngày tính theo UTC. Số liệu tích lũy lấy từ hồ sơ chơi. Chỉ các lượt đã gửi về API sau khi triển khai mới có mốc thời gian riêng. Giám sát API giữ tối đa 500 yêu cầu trong bộ nhớ mỗi tiến trình, không lưu nội dung yêu cầu.
- Bấm vào dòng để mở cửa sổ chi tiết và tiếp tục mở các mục liên quan. Bấm ngoài cửa sổ không đóng biểu mẫu. Khi có thay đổi chưa lưu, nút đóng, Esc và điều hướng quay lại đều yêu cầu xác nhận. Dùng **Ctrl S** hoặc **⌘ S** để gửi biểu mẫu. Nếu lưu thất bại, chọn **Quay lại chỉnh sửa** để tiếp tục trên dữ liệu đã nhập.

### Phát hành game web

1. Chọn **Tổng quan → Tải game lên**. Dùng một tệp HTML độc lập hoặc ZIP chứa `index.html` ở gốc, tài nguyên dùng đường dẫn tương đối. Giới hạn gói 64 MB, tối đa 1.500 mục và 128 MB sau giải nén. Ảnh bìa PNG, JPEG hoặc WebP tối đa 3 MB. Chỉ tải game từ nguồn tin cậy. Game chạy trong iframe sandbox, cần thử trước nếu phụ thuộc vào localStorage hoặc tài nguyên ngoài.
2. Chọn **Chờ phát hành → game → phiên bản → Chơi thử**. Sau khi kiểm tra, đóng cửa sổ chơi thử và phiên bản rồi chọn **Phát hành**. Khi cập nhật, **Tải bản mới** giữ nguyên phiên bản đang chạy đến khi chọn **Chọn bản này**. Có thể chọn lại phiên bản cũ. Các tệp bản dựng được lưu trong cơ sở dữ liệu, cần tính dung lượng này khi sao lưu.
3. Chọn **Kho game → game → Thu hồi game** để ngừng phát hành và giữ bản lưu. Chọn **Đã thu hồi → game → Phát hành lại** để mở lại. Trang chơi kiểm tra quyền sau mỗi 15 giây và khi cửa sổ nhận lại tiêu điểm. Tệp game tĩnh truy cập trực tiếp và máy chủ game độc lập cần cơ chế kiểm soát riêng.

### Cộng đồng và thông báo

- **Tài khoản → người chơi → Ban người chơi** cho phép đặt thời hạn hoặc ban đến khi gỡ. Hệ thống thu hồi các phiên đăng nhập. Mở **Ban người chơi** để tra lịch sử hoặc gỡ ban. Có thể hạn chế riêng từng game và khóa ghi từng ô lưu.
- **Truyền thông → Thông báo toàn server** cho phép phát ngay, hẹn giờ, sửa và dừng tin. **Lịch phát thông báo** ưu tiên tin sắp phát. Trang người chơi kiểm tra tin đang hiệu lực khi mở trang, khi quay lại thẻ và mỗi 15 giây trong lúc thẻ đang hiển thị, kể cả khi chưa đăng nhập.
