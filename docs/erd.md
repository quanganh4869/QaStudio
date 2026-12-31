# QAStudio · ERD cho nền tảng nhiều game

**Một tài khoản, một cơ sở dữ liệu, mỗi game có tiến độ riêng.** Bảng `game_profiles` nối `users` với `games`. Ràng buộc `UNIQUE (user_id, game_id)` đảm bảo mỗi người chỉ có một hồ sơ cho mỗi game, dù họ đăng nhập trên nhiều thiết bị.

[Mở sơ đồ toàn màn hình](./erd.svg) · [Đối chiếu với cơ sở dữ liệu hiện tại](#hiện-trạng)

![ERD đề xuất với hai vai trò user và admin](./erd.svg)

## Ví dụ về cách tách dữ liệu

Ba dòng dưới đây minh họa **cùng một tài khoản** dùng tên ô lưu `primary` trong ba game của QAStudio. Nội dung bản lưu là ví dụ.

| Tài khoản | Game | Hồ sơ | Ô lưu | Dữ liệu riêng |
|---|---|---|---|---|
| `usr_01` | `da-nang-3586` | `p01` | `primary` | `{"chapter":2,"ammo":48}` |
| `usr_01` | `chieu-nay-da-bong` | `p02` | `primary` | `{"team":"Xóm Đình","wins":3}` |
| `usr_01` | `neo-arcadia` | `p03` | `primary` | `{"aircraft":"A1","stage":5}` |

Khi tải bản lưu Đà Nẵng, backend lấy `user_id` từ phiên đăng nhập, tìm hồ sơ theo cặp `(usr_01, da-nang-3586)`, rồi đọc `(p01, primary)`. Hai game còn lại dùng hồ sơ khác nên vẫn giữ nguyên dữ liệu. Khi đăng nhập trên thiết bị thứ hai, người chơi vẫn dùng cùng hồ sơ.

## Hai vai trò toàn hệ thống

Chỉ lưu một cột `users.role` với `NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))`. Một tài khoản có đúng một vai trò. Trạng thái bị khóa là thuộc tính riêng.

| Vai trò | Phạm vi | Thao tác |
|---|---|---|
| `user` | Tài khoản của mình, mọi game được phép chơi | Sửa nhân vật, quản lý phiên cá nhân, yêu thích, chơi, lưu và tải tiến độ, gửi phản hồi. |
| `admin` | Toàn bộ nền tảng, kể cả game mới tạo | Có quyền chơi như user. Quản lý game và phát hành, tài khoản, hồ sơ từng game, bản lưu, phiên, phản hồi và cấu hình. Tra cứu hoạt động, khóa hoặc mở khóa, thu hồi phiên và xem lịch sử quản trị. |

- Backend kiểm tra quyền ở từng API quản trị. Không cần bảng phân công admin theo game. Không cho phép người đăng ký tự chọn vai trò. Khách gửi phản hồi có `user_id = NULL` và không tạo thêm vai trò.
- `users.status` kiểm soát toàn tài khoản. `game_profiles.status` chỉ áp dụng cho game tương ứng. Ví dụ admin có thể khóa chơi bóng đá mà người đó vẫn chơi được Đà Nẵng. Khóa toàn tài khoản có hiệu lực với mọi game.
- `activity_logs` ghi các sự kiện của người dùng như đăng nhập, bắt đầu hoặc kết thúc lượt, đổi ô lưu, thêm yêu thích và gửi phản hồi. `game_id` để trống cho sự kiện toàn nền tảng. Muốn theo dõi sự kiện bên trong game, từng game phải gửi sự kiện về API. Admin có thể lọc theo tài khoản, game, loại sự kiện và thời gian.
- `audit_logs` ghi ai đã quản trị, thao tác gì, đối tượng nào, lý do, kết quả và thời điểm. Ví dụ khi khóa riêng một game, ghi `target_resource = 'game_profiles'` và `target_id = 'p02'`. Hai cột này là tham chiếu logic tới nhiều loại đối tượng. Chỉ cho phép ghi thêm nhật ký, kể cả với admin. Không đưa mật khẩu, token hoặc toàn bộ bản lưu vào log.

## Quy tắc bảo toàn dữ liệu

| Phạm vi | Thiết kế đề xuất |
|---|---|
| Tài khoản | Giữ email, đăng nhập, tên hiển thị và cấp độ nền tảng ở `users`. Giữ tối đa một nhân vật đại diện qua `characters.user_id UNIQUE`. Cấp độ, trang bị và nhân vật đặc thù từng game thuộc hồ sơ game hoặc bản lưu. |
| Danh mục | Dùng `games.id` ổn định làm khóa ngoại. Đổi tên hoặc URL không làm đổi chủ bản lưu. Ưu tiên ẩn hoặc ngừng phát hành game, dùng `ON DELETE RESTRICT` khi còn dữ liệu phụ thuộc. |
| Hồ sơ | Tạo hồ sơ khi chơi hoặc lưu lần đầu bằng thao tác tạo nếu chưa tồn tại. `user_id` và `game_id` bắt buộc. Giữ cặp này cố định sau khi tạo. Cho phép `sessions_count = 0` và `last_played_at = NULL` nếu mới chỉ có bản lưu. |
| Bản lưu | `game_saves.profile_id` bắt buộc tham chiếu `game_profiles.id`. `UNIQUE (profile_id, slot)` cho phép nhiều ô trong một game. Tránh lặp lại `user_id` và `game_id` trong bảng con. Kiểm tra cấu trúc `payload_json` theo game và `schema_version`, lưu cả `game_version`. |
| Ghi đồng thời | Khi cập nhật ô, kiểm tra `revision` hiện tại trong câu lệnh ghi rồi tăng lên 1. Nếu phiên bản đã đổi, trả lỗi xung đột để thiết bị tải lại, tránh ghi đè tiến độ mới hơn. |
| Lượt chơi | `user_sessions` quản lý đăng nhập. `play_sessions` lưu từng lượt theo `profile_id`. Khi đóng lượt lần đầu, cập nhật điểm và bộ đếm trong cùng giao dịch. Chỉ so sánh điểm trong cùng game với cùng quy tắc tính điểm. |
| Yêu thích và phản hồi | `player_favorites` nối thẳng tài khoản và game, duy nhất theo cặp, cho phép thích trước khi chơi. `user_reports` cho phép bỏ trống tài khoản hoặc game. Khi có ID thì phải tham chiếu bản ghi hợp lệ. |
| Cấu hình | `feature_flags` dùng chung toàn hệ thống. Admin thay đổi cờ theo `key` và ghi thao tác vào `audit_logs`. |

Với game có dữ liệu cần truy vấn riêng như đội bóng hoặc kho đồ, có thể thêm bảng nghiệp vụ trong cùng database. Nếu bảng chỉ dành cho một game, dùng khóa ngoại ghép `(profile_id, game_id)` tham chiếu `game_profiles(id, game_id)` với ràng buộc duy nhất tương ứng ở bảng cha và cố định `game_id` bằng `NOT NULL` cùng `CHECK`. Nhờ vậy, một đội bóng không thể gắn vào hồ sơ máy bay.

## Hiện trạng

Đây là các quan hệ **đã khai báo** trong [SQLModel](../backend/app/db/models/) và SQLite tại thời điểm khảo sát. Sơ đồ trên là thiết kế đích. Các bảng bổ sung được tạo khi khởi động với DB_INIT bật. Việc chuyển sang game_profiles vẫn là đề xuất.

```mermaid
erDiagram
    users ||--o| characters : "có đại diện"
    users ||--o{ user_sessions : "đăng nhập"
    users ||--o{ player_favorites : "yêu thích"
    users ||--o{ play_history : "thống kê mỗi game"
    users ||--o{ game_saves : "lưu tiến độ"
    users |o--o{ user_reports : "gửi phản hồi"
    users ||--o{ audit_logs : "thao tác quản trị"
    users |o--o{ activity_logs : "hoạt động"
    users ||--o{ game_restrictions : "hạn chế"
    games ||--o{ game_restrictions : "hạn chế"
    game_saves ||--o| save_locks : "khóa ghi"
    games ||--o{ game_builds : "phiên bản"
    game_builds ||--o{ build_files : "tệp game"
    users ||--o{ player_bans : "lịch sử ban"
    broadcasts {
        string id PK
        datetime starts
        datetime ends
        boolean stopped
    }
    games {
        string id PK
        string slug UK
        string publication_status
    }
    feature_flags {
        string key PK
        boolean enabled
    }
```

Ngoài quan hệ hạn chế theo game, `player_favorites`, `play_history`, `game_saves` và `user_reports` đang có cột `game_id` nhưng chưa khai báo khóa ngoại đến `games.id`. [Dịch vụ hồ sơ](../backend/app/services/profile_service.py) đã tách ô lưu theo bộ ba `(user_id, game_id, slot)`. [Dữ liệu game khởi tạo](../backend/app/db/seed.py) hiện có ba game.

### Chuyển từ hiện trạng sang thiết kế đề xuất

1. **Đối chiếu dữ liệu.** Sao lưu, tìm các mã game chưa có trong danh mục và xử lý trước khi thêm khóa ngoại. Với SQLite, bật `PRAGMA foreign_keys = ON` trên từng kết nối. Cần migration riêng vì `create_all()` không sửa cấu trúc bảng hiện có.
2. **Tận dụng lịch sử cũ.** Chuyển `play_history` thành `game_profiles`, giữ ID, bộ đếm, điểm và thời gian chơi. Bổ sung hồ sơ cho từng cặp tài khoản–game chỉ có bản lưu. Thêm khóa ngoại đến `games` cho hồ sơ, yêu thích và phản hồi.
3. **Chuyển các ô lưu.** Điền `profile_id` theo đúng cặp cũ, đặt `revision` ban đầu, đối chiếu số lượng, nội dung và checksum. Chỉ bỏ hai cột cũ sau khi xác nhận mọi ô đều khớp và API đã dùng khóa mới.
4. **Ghi nhận hoạt động.** Đã có `activity_logs`. Bổ sung `play_sessions` cùng các chỉ mục theo hồ sơ, tài khoản, game và thời gian. Giữ số liệu tổng hợp cũ vì không thể suy ra thời gian hay điểm của từng lượt trước đây từ `play_history`.
5. **Thống nhất quyền.** [Backend hiện tại](../backend/app/core/security/dependencies.py) yêu cầu cả `is_admin` và email trong danh sách cho phép. Chỉ chuyển các tài khoản đã xác nhận đủ hai điều kiện sang `admin`, còn lại là `user`. Giữ bước kiểm tra danh sách email khi cấp quyền. Đăng nhập, JWT, API và [giao diện quản trị](../frontend/src/admin/AdminApp.tsx) đã dùng hai vai trò. Khi thực hiện migration, cần cập nhật kiểm tra quyền trước khi bỏ hai cột `is_admin` và `admin_role` cũ. Giữ nguyên nhật ký lịch sử.
