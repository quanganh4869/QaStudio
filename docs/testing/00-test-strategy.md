# QAStudio Testing Strategy

## 1. Nguyên tắc kiểm thử bắt buộc
1. **Không bao giờ dùng database thật (`qastudio.db` hoặc PostgreSQL production) cho kiểm thử.** Mọi bài test chạy trên SQLite tạm cô lập theo từng test function (hoặc Postgres test container riêng trong CI).
2. **Không chỉ kiểm thử happy path:** Mỗi endpoint/module phải có test cho validation, lỗi 401/403/404/409/413/422/423/429, kiểm tra thay đổi thực tế trong database và audit log.
3. **Regression bắt buộc:** Sau mỗi phase, chạy lại toàn bộ `uv run pytest -v --cov=app` và đảm bảo 0 lỗi, 0 warning.

## 2. Phân tầng kiểm thử
- **Unit & Crypto Tests:** Argon2id, AES-256-GCM, HMAC blind index, state machine, ZIP unpack validator.
- **API & Security Tests:** Auth, RBAC 2 vai trò, IDOR/BOLA, account lockout, rate limiting, upload độc hại.
- **Integration & Concurrency Tests:** Cloud Save optimistic locking (`asyncio.gather` conflict 409), build activate/rollback, mid-session ban/withdraw.
- **Migration Tests:** Alembic `upgrade head` -> xác minh toàn vẹn dữ liệu -> `downgrade` -> `upgrade head`.
- **E2E Tests (Playwright):** 14 End-to-End Flows xuyên suốt Frontend + Backend thật.
- **Performance Tests (k6):** Đo SLO P95 cho Read catalog, Write cloud save/heartbeat, Auth burst và Admin records.

## 3. Lệnh chạy kiểm thử
```powershell
Set-Location backend
uv run pytest -v --cov=app --cov-report=term-missing
```
