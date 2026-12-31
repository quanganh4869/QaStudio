# QAStudio Master Roadmap

Tài liệu tóm tắt lộ trình 15 Phase đưa QAStudio từ MVP hiện tại lên hệ thống Production hoàn chỉnh. Chi tiết tiến độ từng task được cập nhật liên tục tại [progress-tracker.md](./progress-tracker.md).

## Thứ tự phụ thuộc cốt lõi
1. **Phase 0 (Stabilization & Tooling):** Sửa warning, secret guard production, `/health/live` & `/health/ready`, `pytest-cov`, Docker Compose.
2. **Phase 1 (Alembic & DB Normalization):** Alembic async, `PRAGMA foreign_keys=ON`, FK `game_id`, chuẩn hóa 2 vai trò `users.role`, `game_profiles`, `game_saves` (`revision`), `save_versions`, `play_sessions`.
3. **Phase 2 (Auth Hardening):** `logout-all`, `change-password`, `forgot/reset-password`, `login_history`, account lockout, Argon2id threadpool, proxy-aware rate limit.
4. **Phase 3 (RBAC & Moderation):** `player_warnings`, audit immutability, dọn endpoint legacy trùng lặp.
5. **Phase 4 (Game Lifecycle & Storage):** State machine vòng đời game, `StorageBackend` (DB/Local/S3-R2), bỏ hardcode `localhost:5174`.
6. **Phase 5 (Cloud Save v2):** Optimistic locking (`409 Conflict`), lịch sử 10 bản (`save_versions`), restore, delete slot, giới hạn 256 KB.
7. **Phase 6 (Game Runtime & SDK):** `play_sessions` (`start`/`heartbeat`/`end`), xử lý ban/thu hồi/bảo trì live, QAStudio PostMessage SDK.
8. **Phase 7–10 (Notifications, Reports, Profile, Analytics, FE Sync):** Inbox cá nhân + SSE, phản hồi báo cáo, `user_settings`, `achievements`, `api_metrics_hourly`, backup/restore, đồng bộ errorCode & types cho Frontend.
9. **Phase 11–14 (QA Suite, Playwright E2E, k6 Perf & Security, Production Launch):** Đạt coverage mục tiêu, 14 E2E flows xanh, nghiệm thu production.
10. **Phase 15 (Post-Launch Extensions):** Leaderboards, Wishlists, Changelogs.
