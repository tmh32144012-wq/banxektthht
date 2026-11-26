# MUCARDI Việt Nam — SQL Server Database (Production-Grade 3NF)

## Kiến trúc 18 bảng (12 bảng cốt lõi ERD + 6 bảng vận hành thực tế)
- **12 bảng cốt lõi (3NF):** `Brand`, `Showroom`, `CarModel`, `CarVariant` (kèm SEO `Slug`), `CarSpecification`, `CarColor_Media`, `CarInventory` (hỗ trợ cả xe mới & xe đã qua sử dụng bảo hành theo VIN), `Staff_User`, `Customer` (kèm consent NĐ 13/2023/NĐ-CP), `TestDriveBooking`, `CarDepositOrder` (kèm `IdempotencyKey` & IPN), `TradeInRequest`.
- **6 bảng vận hành Production:**
  - `FeeConfig`: Cấu hình động biểu phí lăn bánh theo tỉnh/thành.
  - `BankLoanPackage`: Cấu hình động gói vay ngân hàng (Vietcombank, Techcombank, VIB, Shinhan).
  - `LeadRequest`: Tách riêng lịch sử yêu cầu báo giá & tư vấn (FR10).
  - `NewsArticle`: Tin tức & đánh giá xe cho Trang chủ và SEO.
  - `AuditLog`: Nhật ký truy vết thao tác nhạy cảm (đổi giá, cọc, xác nhận tiền, gán VIN).
  - `NotificationOutbox`: Hàng đợi bất đồng bộ (Transactional Outbox) cho SMS/Zalo ZNS/Email.

## Stored Procedures nghiệp vụ
- `sp_InitiateCarDepositSoftHold`: Khóa bi quan (`SERIALIZABLE` + `UPDLOCK, HOLDLOCK, ROWLOCK`) giữ tạm 15 phút (`Đang chờ thanh toán`) + Idempotency Key.
- `sp_ConfirmCarDepositIPN`: Xác nhận Webhook IPN idempotent, chuyển xe sang `Đã giữ chỗ trong 48h`, ghi `AuditLog` và đẩy tin nhắn vào `NotificationOutbox`.
- `sp_ReleaseExpiredDepositHolds`: Job định kỳ nhả xe hết hạn 15 phút / 48 giờ.
- `sp_CheckTestDriveConflict`: Kiểm tra xung đột xe lái thử trong khung 90 phút và gợi ý khung giờ kế tiếp.

## Cách chạy bằng `sqlcmd`
```powershell
sqlcmd -S localhost -E -i d:\banxe\database\01_schema.sql
sqlcmd -S localhost -E -i d:\banxe\database\02_seed_data.sql
```
