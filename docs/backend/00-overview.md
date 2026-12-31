# QAStudio Backend Architecture Overview

## 1. Công nghệ cốt lõi
- **Runtime:** Python 3.13 + FastAPI + Uvicorn (async)
- **ORM & Migration:** SQLModel / SQLAlchemy 2.0 Async + Alembic (`asyncpg` cho PostgreSQL production, `aiosqlite` cho local dev & pytest)
- **Bảo mật:** Argon2id (`argon2-cffi`), AES-256-GCM + HMAC-SHA256 blind index (`cryptography`), JWT HS256 (`pyjwt`), HttpOnly Cookies + Refresh Token Rotation với Reuse Detection, Google OAuth 2.0.

## 2. Phân quyền chặt chẽ 2 vai trò
Hệ thống chỉ có duy nhất **2 vai trò**:
- `user`: Người chơi tiêu chuẩn (chơi game, quản lý nhân vật, cloud save cá nhân, phiên đăng nhập cá nhân, yêu thích, gửi báo cáo).
- `admin`: Quản trị viên toàn nền tảng (có đầy đủ quyền chơi như `user` khi chuyển sang giao diện người chơi mà **không bao giờ thay đổi `users.role` trong DB**, đồng thời quản lý game, bản dựng, người chơi, thông báo, phản hồi, cấu hình và audit log).

## 3. Phân lớp kiến trúc
- `app/api/`: Thin HTTP routers, parse/validate input qua Pydantic v2 (`extra="forbid"`), trả về `ApiResponse` chuẩn hóa.
- `app/services/`: Nghiệp vụ, transaction boundaries, kiểm tra state machine và quyền truy cập.
- `app/db/models/`: Khai báo schema SQLModel, ràng buộc toàn vẹn (FK, UNIQUE, CHECK, Index).
- `app/core/security/`: Mã hóa PII, mật khẩu, JWT, `get_current_auth`, `require_admin`.
- `alembic/`: Quản lý phiên bản schema database an toàn, hỗ trợ upgrade/downgrade và dry-run trong CI.
