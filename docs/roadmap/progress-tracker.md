# QAStudio — Progress Tracker

> Nguồn theo dõi tiến độ duy nhất xuyên suốt quá trình triển khai **Master Implementation Plan** cho QAStudio.
> Cập nhật sau mỗi task / phase hoàn thành kèm kết quả kiểm thử thực tế.

## Tổng quan tiến độ theo Phase

| Phase | Tên Phase | Trạng thái | Tests Passed | Ghi chú |
|---|---|---|---|---|
| **Docs** | Khởi tạo cấu trúc tài liệu `docs/backend`, `docs/testing`, `docs/roadmap` | **Completed** | N/A | Đã tạo `00-overview.md`, `00-test-strategy.md`, `master-roadmap.md`, `progress-tracker.md` |
| **Phase 0** | Stabilization, Health Probes, Secret Guard, Coverage & Docker | **Completed** | 3/3 mới (19/19 tổng) | 0 warning; `pytest-cov` hoạt động; `Dockerfile` + `docker-compose.yml` sẵn sàng |
| **Phase 1** | Alembic Migrations & Database Normalization (`game_profiles`, 2-role `USER`/`ADMIN`, FK) | **Completed** | 2/2 mới (21/21 tổng) | Alembic async roundtrip pass; `PRAGMA foreign_keys=ON` & `CHECK(role IN ('user','admin'))` |
| **Phase 2** | Authentication & Session Hardening (`logout-all`, change/reset password, lockout, `login_history`) | **Completed (Backend)** | 4/4 mới (25/25 tổng) | `FE-AUTH-001` (UI Profile quản lý thiết bị & đổi mật khẩu) sang đợt tích hợp FE |
| **Phase 3** | RBAC Hardening & User Moderation (`player_warnings`, audit immutability, cleanup legacy routes) | Pending | — | Sẵn sàng triển khai tiếp |
| **Phase 4** | Game Lifecycle State Machine & Storage Abstraction (`StorageBackend` DB/Local/S3-R2) | Pending | — | Sẵn sàng triển khai tiếp |
| **Phase 5** | Cloud Save v2 (`revision` Optimistic Lock, `save_versions`, restore, delete, 256KB limit) | **Completed** | 3/3 mới (28/28 tổng) | Atomic CAS `UPDATE` chống race condition; pass concurrent `asyncio.gather` conflict `409` |
| **Phase 6** | Game Runtime (`play_sessions`, heartbeat, end, PostMessage SDK bridge) | **Completed (Backend)** | 2/2 mới (30/30 tổng) | `FE-RUN-001` (PostMessage SDK bridge) sang đợt tích hợp FE |
| **Phase 7** | Notification System & Inbox (`notifications`, `notification_recipients`, SSE) | Pending | — | Phụ thuộc Phase 1 (đã xong) |
| **Phase 8** | Reports Responses & Profile Persistence (`report_responses`, `user_settings`, `achievements`) | Pending | — | Phụ thuộc Phase 1 (đã xong) |
| **Phase 9** | Analytics, Observability & Backup/Restore Drills | Pending | — | Phụ thuộc Phase 6, 7 |
| **Phase 10** | Frontend API Type Sync & Error Handling | Pending | — | Sau Phase 2, 5, 6, 8 |
| **Phase 11** | Comprehensive Backend QA Suite (≥85% service/security coverage) | Pending | — | Sau Phase 2–9 |
| **Phase 12** | Playwright E2E Automation (14 Flows) | Pending | — | Sau Phase 10, 11 |
| **Phase 13** | Performance (k6) & Security Hardening (OWASP ASVS) | Pending | — | Sau Phase 12 |
| **Phase 14** | Production Deployment & Runbook | Pending | — | Sau Phase 13 |
| **Phase 15** | Optional Post-Launch Extensions (Leaderboards, Wishlists, Changelogs) | Pending | — | Sau Go-Live |

---

## Checklist chi tiết theo Task

### Phase 0 — Stabilization & Tooling (Completed)
- [x] `BE-CORE-001`: Sửa `HTTP_422_UNPROCESSABLE_ENTITY` -> `HTTP_422_UNPROCESSABLE_CONTENT` & thêm production secret validator trong `settings.py`
- [x] `BE-CORE-002`: Nâng cấp `/health/live` & `/health/ready` (kiểm tra `SELECT 1` DB) + cài `pytest-cov` & viết tests (`test_health_and_config.py`)
- [x] `BE-CORE-003`: Tạo `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml` (PostgreSQL 16 + Backend + Frontend)

### Phase 1 — Database Normalization & Alembic (Completed)
- [x] `BE-DB-001`: Khởi tạo `backend/alembic/` (async `env.py`) & baseline migration `0001_initial_schema`
- [x] `BE-DB-002`: Bật `PRAGMA foreign_keys=ON` cho SQLite + thêm FK `game_id -> games.id` trên `player_favorites`, `play_history`, `game_saves`, `user_reports`
- [x] `BE-DB-003`: Thêm `CHECK (role IN ('user', 'admin'))` chuẩn hóa 2 vai trò trên `users`
- [x] `BE-DB-004`: Bổ sung bảng `game_profiles`, `play_sessions`, `save_versions`, `login_history`, `password_reset_tokens` và cột `profile_id`/`revision`/`size_bytes`/`save_type` trên `game_saves` + test roundtrip (`test_migrations.py`)

### Phase 2 — Authentication & Session Hardening (Backend Completed)
- [x] `BE-AUTH-001`: `POST /auth/logout-all` & `POST /auth/change-password` (thu hồi phiên khác)
- [x] `BE-AUTH-002`: `password_reset_tokens` + `POST /auth/forgot-password` (anti-enumeration) & `POST /auth/reset-password`
- [x] `BE-AUTH-003`: `login_history` (`GET /auth/login-history`) + account lockout tạm thời sau 5 lần đăng nhập sai (`423 Locked`)
- [x] `BE-AUTH-004`: Offload Argon2id sang `run_in_threadpool` + mở rộng `RateLimitMiddleware` cho forgot/reset password
- [ ] `FE-AUTH-001`: Gắn UI quản lý thiết bị (`GET/DELETE /auth/sessions`, `logout-all`) & đổi mật khẩu vào `ProfilePage`

### Phase 5 — Cloud Save v2 (Completed)
- [x] `BE-SAVE-001`: Optimistic locking bằng atomic CAS `UPDATE ... WHERE id=? AND revision=?` (`expectedRevision` → `409 Conflict`)
- [x] `BE-SAVE-002`: Lịch sử `save_versions` (tự động cắt giữ tối đa 10 bản), `GET .../versions`, `POST .../restore`, `DELETE .../saves/{game_id}/{slot}`
- [x] `BE-SAVE-003`: Giới hạn dung lượng 256 KB (`413 Content Too Large`) + kiểm tra concurrency song song (`test_cloud_saves_v2.py`)

### Phase 6 — Game Runtime & SDK (Backend Completed)
- [x] `BE-RUN-001`: `POST /profile/runtime/{game_id}/sessions`, `POST /profile/runtime/sessions/{id}/heartbeat`, `POST /profile/runtime/sessions/{id}/end`
- [x] `BE-RUN-002`: Xử lý bảo trì / ban / thu hồi game ngay trong heartbeat (đánh dấu `terminated` + trả `403`/`404`/`503`)
- [ ] `FE-RUN-001`: Tích hợp lifecycle `play_sessions` + heartbeat + QAStudio PostMessage SDK vào `UploadedGame` & `GamePlayerPage`

---

## Nhật ký thay đổi kế hoạch (Plan Adjustments Log)
- **2026-12-31 (Baseline):** `uv run pytest -v` ghi nhận **16/16 passed** (`9.50s`), 1 warning.
- **2026-12-31 (Phase 0–2, 5–6):** Đã phát hiện và sửa race condition thật khi 2 thiết bị ghi đồng thời cùng save revision trên SQLite (`SELECT ... FOR UPDATE` là no-op trên SQLite → chuyển sang atomic CAS `UPDATE ... WHERE id=? AND revision=?` + catch `IntegrityError` → `409 Conflict`).
- **2026-12-31 (Regression):** **30/30 passed, 0 failed, 0 warnings** trên bộ kiểm thử đầy đủ.
