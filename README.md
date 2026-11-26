# AutoLux Việt Nam — Website Bán xe Ô tô & Quản lý Showroom

Hệ thống thương mại điện tử ngành ô tô & quản trị showroom hoàn chỉnh theo chuẩn **Editorial Luxury** sử dụng **React.js (Vite) + Node.js/Express + Microsoft SQL Server**.

## 1. Cấu trúc thư mục
- `database/` — Script SQL Server chuẩn hóa 3NF gồm **12 bảng cốt lõi ERD + 6 bảng vận hành Production** (`FeeConfig`, `BankLoanPackage`, `LeadRequest`, `NewsArticle`, `AuditLog`, `NotificationOutbox`) cùng 5 Stored Procedures (Two-step Pessimistic Locking `15p -> 48h`, Idempotent IPN, Conflict Check 90 phút).
- `backend/` — RESTful API Node.js/Express với Dual-Mode (`mssql` kết nối SQL Server thật + tự động fallback Memory Store 18 bảng khi chưa bật SQL), JWT Access + HttpOnly Refresh Token, RBAC 6 vai trò, Private GPLX storage (NĐ 13/2023/NĐ-CP), thuật toán lăn bánh & trả góp dư nợ giảm dần, Cron job nhả giữ chỗ, SEO `sitemap.xml` / `Schema.org/Car`, và bộ kiểm thử tự động Vitest.
- `frontend/` — Ứng dụng React.js thiết kế Editorial Luxury (Navy `#0F1B29`, Titan `#141414`, nền `#F8F9FA`, CTA Đỏ `#D9232D`, font `Be Vietnam Pro` + `tabular-nums`), đầy đủ trang khách hàng và Cổng Quản trị `/admin` theo RBAC.
- `start.bat` — Tệp khởi động nhanh một cú nhấp trên Windows (tự chạy cả Backend `:4000` và Frontend `:5173`, tự mở trình duyệt).

## 2. Khởi chạy nhanh
### Cách 1: Nhấp đúp `start.bat` tại `d:\banxe\start.bat`
Hệ thống sẽ mở 2 cửa sổ terminal cho Backend (`http://localhost:4000`) và Frontend (`http://localhost:5173`) rồi tự mở trình duyệt.

### Cách 2: Kết nối vào Microsoft SQL Server thật
1. Chạy script khởi tạo CSDL:
   ```powershell
   sqlcmd -S localhost -E -i d:\banxe\database\01_schema.sql
   sqlcmd -S localhost -E -i d:\banxe\database\02_seed_data.sql
   ```
2. Cập nhật `DB_SERVER`, `DB_USER`, `DB_PASSWORD` trong `backend\.env`.
3. Đồng bộ mật khẩu bcrypt cho tài khoản mẫu:
   ```powershell
   cd d:\banxe\backend
   npm run seed:passwords
   ```

## 3. Tài khoản Demo phân quyền RBAC (Mật khẩu chung: `AutoLux@2026`)
| Vai trò | Tài khoản đăng nhập | Quyền hạn chính |
| :--- | :--- | :--- |
| **Guest** | *(Không cần đăng nhập)* | Xem xe, so sánh 2–4 xe, dự toán lăn bánh & trả góp, đặt lái thử, gửi Thu cũ đổi mới, báo giá nhanh |
| **Customer** | `0988111222` | Toàn bộ quyền Guest + lưu xe yêu thích, xem lịch sử lái thử, đơn cọc & hồ sơ Trade-in |
| **Sales** | `sales.hn@autolux.vn` | Chăm sóc Lead khu vực, theo dõi lịch lái thử & đơn cọc, chuyển ký HĐMB |
| **Coordinator** | `coord.hn@autolux.vn` | Duyệt lịch lái thử dạng Calendar (chống trùng 90p), gán xe VIN & Sales, xem GPLX bảo mật, thẩm định xe cũ |
| **Accountant** | `ketoan.hn@autolux.vn` | Xem báo cáo thu chi, duyệt xác nhận tiền cọc vào TK công ty, hoàn cọc / nhả VIN |
| **Admin** | `admin@autolux.vn` | Toàn quyền CRUD bảng giá, nhập kho VIN, phân bổ Lead, cấu hình `FeeConfig`, xem `AuditLog` & `NotificationOutbox` |

## 4. Kiểm thử tự động
```powershell
cd d:\banxe\backend
npm test
```
