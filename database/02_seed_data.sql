/* ============================================================================
   AUTOLUX VIỆT NAM — DỮ LIỆU MẪU THỰC TẾ (SEED DATA - PRODUCTION GRADE)
   Tệp: 02_seed_data.sql
   Chạy sau 01_schema.sql. Dùng IDENTITY_INSERT để bảo đảm khóa ngoại nhất quán.
   Hãng xe: Toyota, Hyundai, Mazda, VinFast, Mercedes-Benz (11 dòng / 22 phiên bản).
   ============================================================================ */

USE AutoLuxDB;
GO

SET NOCOUNT ON;
GO

/* ============================================================================
   1. BRAND (5 Hãng xe)
   ============================================================================ */
SET IDENTITY_INSERT dbo.Brand ON;
INSERT INTO dbo.Brand (MaHang, TenHang, Logo, QuocGia, MoTa) VALUES
(1, N'Toyota',        N'/assets/brands/toyota.svg',        N'Nhật Bản', N'Thương hiệu ô tô hàng đầu thế giới với độ bền bỉ cao, công nghệ Hybrid tiên phong và mạng lưới dịch vụ rộng khắp Việt Nam.'),
(2, N'Hyundai',       N'/assets/brands/hyundai.svg',       N'Hàn Quốc', N'Thiết kế Sensuous Sportiness hiện đại, trang bị công nghệ an toàn SmartSense và tối ưu chi phí vận hành.'),
(3, N'Mazda',         N'/assets/brands/mazda.svg',         N'Nhật Bản', N'Ngôn ngữ thiết kế KODO tinh giản sang trọng, cảm giác lái Jinba-Ittai và nội thất hoàn thiện chuẩn thủ công Nhật Bản.'),
(4, N'VinFast',       N'/assets/brands/vinfast.svg',       N'Việt Nam', N'Hãng xe điện thông minh tiên phong của Việt Nam với hệ sinh thái trạm sạc toàn quốc và chính sách bảo hành 10 năm.'),
(5, N'Mercedes-Benz', N'/assets/brands/mercedes-benz.svg', N'Đức',      N'Biểu tượng xe sang chuẩn mực toàn cầu, kết hợp kỹ nghệ cơ khí Đức, hệ thống MBUX và tiện nghi thương gia.');
SET IDENTITY_INSERT dbo.Brand OFF;
GO

/* ============================================================================
   2. SHOWROOM (4 Chi nhánh toàn quốc)
   ============================================================================ */
SET IDENTITY_INSERT dbo.Showroom ON;
INSERT INTO dbo.Showroom (MaShowroom, TenShowroom, DiaChi, TinhThanh, Hotline, Email, ToaDoGPS, GioMoCua, KhuVucBienSo) VALUES
(1, N'AutoLux Tây Hồ',        N'Số 68 Võ Chí Công, Phường Xuân La, Quận Tây Hồ, Hà Nội',                N'Hà Nội',         '1900 8868', 'tayho@autolux.vn',     '21.0694,105.8041', N'08:00 - 20:30 (Thứ 2 - CN)', 1),
(2, N'AutoLux Phú Mỹ Hưng',   N'Số 128 Nguyễn Văn Linh, Phường Tân Phú, Quận 7, TP. Hồ Chí Minh',       N'TP. Hồ Chí Minh','1900 8869', 'phumyhung@autolux.vn', '10.7295,106.7219', N'08:00 - 21:00 (Thứ 2 - CN)', 1),
(3, N'AutoLux Hải Châu',      N'Số 245 Đường 2 Tháng 9, Phường Hòa Cường Bắc, Quận Hải Châu, Đà Nẵng',  N'Đà Nẵng',        '1900 8870', 'haichau@autolux.vn',   '16.0471,108.2208', N'08:00 - 20:00 (Thứ 2 - CN)', 2),
(4, N'AutoLux Ninh Kiều',     N'Số 88 Đường 3 Tháng 2, Phường Hưng Lợi, Quận Ninh Kiều, Cần Thơ',       N'Cần Thơ',        '1900 8871', 'ninhkieu@autolux.vn',  '10.0258,105.7685', N'08:00 - 19:30 (Thứ 2 - CN)', 2);
SET IDENTITY_INSERT dbo.Showroom OFF;
GO

/* ============================================================================
   3. CARMODEL (11 Dòng xe phủ đủ 5 phân khúc: Sedan, SUV, MPV, Bán tải, Xe điện)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarModel ON;
INSERT INTO dbo.CarModel (MaDongXe, TenDongXe, MaHang, PhanKhuc, NamSX) VALUES
(1,  N'Camry',       1, N'Sedan',   2026),
(2,  N'Veloz Cross', 1, N'MPV',     2026),
(3,  N'Hilux',       1, N'Bán tải', 2026),
(4,  N'Tucson',      2, N'SUV',     2026),
(5,  N'Santa Fe',    2, N'SUV',     2026),
(6,  N'CX-5',        3, N'SUV',     2026),
(7,  N'Mazda3',      3, N'Sedan',   2026),
(8,  N'VF 8',        4, N'Xe điện', 2026),
(9,  N'VF 9',        4, N'Xe điện', 2026),
(10, N'GLC',         5, N'SUV',     2026),
(11, N'E-Class',     5, N'Sedan',   2026);
SET IDENTITY_INSERT dbo.CarModel OFF;
GO

/* ============================================================================
   4. CARVARIANT (22 Phiên bản với Slug SEO, Giá niêm yết & GiaKM giảm trực tiếp)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarVariant ON;
INSERT INTO dbo.CarVariant (MaPhienBan, MaDongXe, TenPhienBan, Slug, GiaNiemYet, GiaKM, HopSo, NhienLieu, SoCho, TrangThai, MoTaNgan, VideoReviewUrl, LuotXem) VALUES
(1,  1, N'Camry 2.0Q',                   'toyota-camry-2-0q',                    1220000000, 30000000, N'Tự động CVT',           N'Xăng',   5, N'Còn hàng', N'Sedan hạng D lịch lãm, cân bằng giữa vận hành êm ái và không gian thương gia hàng ghế sau.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1240),
(2,  1, N'Camry 2.5 HEV TOP',            'toyota-camry-2-5-hev-top',             1530000000, 40000000, N'e-CVT Hybrid',          N'Hybrid', 5, N'Còn hàng', N'Phiên bản Hybrid cao cấp nhất với mức tiêu hao chỉ 4.2L/100km cùng gói Toyota Safety Sense 3.0.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2380),
(3,  2, N'Veloz Cross CVT',              'toyota-veloz-cross-cvt',                638000000, 20000000, N'Tự động D-CVT',         N'Xăng',   7, N'Còn hàng', N'MPV 7 chỗ linh hoạt cho gia đình Việt với chế độ ghế Sofa độc đáo và chi phí sử dụng tối ưu.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 980),
(4,  2, N'Veloz Cross CVT Top',          'toyota-veloz-cross-cvt-top',            660000000, 25000000, N'Tự động D-CVT',         N'Xăng',   7, N'Còn hàng', N'Bản cao cấp trang bị Camera 360, cảnh báo lệch làn và gói an toàn chủ động TSS.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1410),
(5,  3, N'Hilux 2.4 4x2 AT',             'toyota-hilux-2-4-4x2-at',               706000000, 15000000, N'Tự động 6 cấp',         N'Dầu',    5, N'Còn hàng', N'Bán tải bền bỉ chuẩn mực cho công việc và di chuyển hỗn hợp hàng ngày.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 760),
(6,  3, N'Hilux 2.8 4x4 AT Adventure',   'toyota-hilux-2-8-4x4-at-adventure',     999000000, 30000000, N'Tự động 6 cấp 2 cầu',   N'Dầu',    5, N'Còn hàng', N'Động cơ 2.8L mạnh mẽ 201 HP, dẫn động 2 cầu cài điện và hệ thống loa JBL 9 loa.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1120),
(7,  4, N'Tucson 2.0 Xăng Đặc Biệt',     'hyundai-tucson-2-0-dac-biet',           859000000, 25000000, N'Tự động 6 cấp',         N'Xăng',   5, N'Còn hàng', N'SUV hạng C thiết kế tham số sắc sảo, trang bị màn hình cong kép 12.3 inch và 8 loa Bose.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1890),
(8,  4, N'Tucson 1.6 Turbo HTRAC',       'hyundai-tucson-1-6-turbo-htrac',        979000000, 45000000, N'Ly hợp kép 7-DCT AWD',  N'Xăng',   5, N'Còn hàng', N'Động cơ tăng áp 180 HP kết hợp hệ dẫn động 4 bánh toàn thời gian HTRAC đầy phấn khích.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2740),
(9,  5, N'Santa Fe 2.5 Exclusive',       'hyundai-santa-fe-2-5-exclusive',       1069000000, 35000000, N'Tự động 8 cấp',         N'Xăng',   7, N'Còn hàng', N'SUV 7 chỗ thế hệ mới phong cách vuông vức sang trọng, không gian khoang hành khách rộng hàng đầu.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1650),
(10, 5, N'Santa Fe 2.5 Turbo Calligraphy','hyundai-santa-fe-2-5-calligraphy',    1365000000, 50000000, N'Ly hợp kép 8-DCT AWD',  N'Xăng',   7, N'Còn hàng', N'Phiên bản đầu bảng 281 HP, da Nappa cao cấp, 2 sạc không dây và cửa sổ trời đôi.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2190),
(11, 6, N'CX-5 2.0 Deluxe',              'mazda-cx-5-2-0-deluxe',                 749000000, 20000000, N'Tự động 6 cấp SkyActiv',N'Xăng',   5, N'Còn hàng', N'Mẫu C-SUV bán chạy hàng đầu phân khúc với thiết kế KODO thanh lịch và giá trị vượt trội.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2510),
(12, 6, N'CX-5 2.5 Signature Exclusive', 'mazda-cx-5-2-5-signature-exclusive',    979000000, 40000000, N'Tự động 6 cấp AWD',     N'Xăng',   5, N'Còn hàng', N'Nội thất da Nappa nâu sang trọng, 10 loa Bose, làm mát ghế trước và gói i-Activsense đầy đủ.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 3120),
(13, 7, N'Mazda3 1.5L Luxury',           'mazda3-1-5l-luxury',                    624000000, 15000000, N'Tự động 6 cấp SkyActiv',N'Xăng',   5, N'Còn hàng', N'Sedan hạng C thiết kế tinh tế chuẩn xe sang, tối ưu cảm giác lái đô thị.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1320),
(14, 7, N'Mazda3 1.5L Premium',          'mazda3-1-5l-premium',                   719000000, 25000000, N'Tự động 6 cấp SkyActiv',N'Xăng',   5, N'Còn hàng', N'Trang bị HUD kính lái, cửa sổ trời, 7 túi khí và gói an toàn chủ động i-Activsense.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1680),
(15, 8, N'VF 8 Eco (Kèm Pin)',           'vinfast-vf-8-eco',                     1090000000, 50000000, N'Số tự động 1 cấp AWD',  N'Điện',   5, N'Còn hàng', N'SUV điện thông minh 2 cầu toàn thời gian, miễn 100% lệ phí trước bạ và chi phí sạc tiết kiệm.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2890),
(16, 8, N'VF 8 Plus (Kèm Pin)',          'vinfast-vf-8-plus',                    1270000000, 60000000, N'Số tự động 1 cấp AWD',  N'Điện',   5, N'Còn hàng', N'Công suất 402 HP mạnh mẽ, da Vegan cao cấp, cửa sổ trời toàn cảnh và trợ lý ảo ViVi.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 3640),
(17, 9, N'VF 9 Eco (Kèm Pin)',           'vinfast-vf-9-eco',                     1499000000, 60000000, N'Số tự động 1 cấp AWD',  N'Điện',   7, N'Còn hàng', N'E-SUV full-size 7 chỗ chuẩn doanh nhân với phạm vi di chuyển lên tới 626 km/lần sạc.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1940),
(18, 9, N'VF 9 Plus (Kèm Pin)',          'vinfast-vf-9-plus',                    1699000000, 80000000, N'Số tự động 1 cấp AWD',  N'Điện',   7, N'Còn hàng', N'Hàng ghế cơ trưởng massage/sưởi/thông gió, trần kính toàn cảnh và hệ thống 11 túi khí.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2410),
(19, 10,N'GLC 200 4MATIC',               'mercedes-benz-glc-200-4matic',         2299000000, 80000000, N'9G-TRONIC 4MATIC',      N'Hybrid', 5, N'Còn hàng', N'SUV hạng sang chuẩn mực Đức với công nghệ Mild-Hybrid 48V EQ Boost và giao diện MBUX mới.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2280),
(20, 10,N'GLC 300 4MATIC',               'mercedes-benz-glc-300-4matic',         2799000000, 100000000,N'9G-TRONIC 4MATIC',      N'Hybrid', 5, N'Còn hàng', N'Gói ngoại thất AMG Line, đèn Digital Light, 15 loa Burmester 3D 710W và cửa sổ trời Panorama.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 3450),
(21, 11,N'E 200 Exclusive',              'mercedes-benz-e-200-exclusive',        2390000000, 70000000, N'9G-TRONIC RWD',         N'Hybrid', 5, N'Còn hàng', N'Biểu tượng sedan doanh nhân thanh lịch với logo ngôi sao đứng trên nắp capo và 13 loa Burmester.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 1730),
(22, 11,N'E 300 AMG',                    'mercedes-benz-e-300-amg',              2950000000, 120000000,N'9G-TRONIC RWD',         N'Hybrid', 5, N'Đặt trước',N'Sedan hiệu năng thể thao AMG Line 258 HP, MBUX Superscreen và camera 360 độ phân giải cao.', N'https://www.youtube.com/embed/dQw4w9WgXcQ', 2610);
SET IDENTITY_INSERT dbo.CarVariant OFF;
GO

/* ============================================================================
   5. CARSPECIFICATION (22 Bộ thông số kỹ thuật)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarSpecification ON;
INSERT INTO dbo.CarSpecification (MaTSKT, MaPhienBan, KichThuoc, ChieuDaiCoSo, KhoangSangGam, DongCo, CongSuat, MomenXoan, TieuHaoNhienLieu, AnToanADAS, TienNghi) VALUES
(1,  1, N'4.920 x 1.840 x 1.445 mm', N'2.825 mm', N'135 mm', N'2.0L Dynamic Force 4 xi-lanh thẳng hàng',         N'170 HP / 6.600 rpm', N'206 Nm / 4.400 rpm', N'6.4 L/100km (Kết hợp)', N'Toyota Safety Sense 3.0, 7 túi khí, Cảnh báo điểm mù BSM, RCTA, Camera 360', N'Màn hình 12.3 inch, 9 loa JBL, Điều hòa 3 vùng độc lập, Rèm che nắng sau chỉnh điện, Cửa sổ trời'),
(2,  2, N'4.920 x 1.840 x 1.445 mm', N'2.825 mm', N'135 mm', N'2.5L Hybrid thế hệ 5 + Mô-tơ điện đồng bộ',       N'225 HP (Tổng hợp)',  N'221 Nm + Mô-tơ điện',N'4.2 L/100km (Kết hợp)', N'Toyota Safety Sense 3.0, 7 túi khí, Phanh tiền va chạm PCS, Ga tự động thích ứng DRCC, Camera 360', N'Màn hình 12.3 inch, HUD kính lái, 9 loa JBL, Ghế sau ngả điện có bảng điều khiển trung tâm, Sạc không dây'),
(3,  3, N'4.475 x 1.750 x 1.700 mm', N'2.750 mm', N'205 mm', N'1.5L 2NR-VE 4 xi-lanh Dual VVT-i',                N'105 HP / 6.000 rpm', N'138 Nm / 4.200 rpm', N'6.3 L/100km (Kết hợp)', N'6 túi khí, ABS/EBD/BA, Cân bằng điện tử VSC, Cảnh báo điểm mù BSM, RCTA, Phanh tay điện tử', N'Màn hình 8 inch Apple CarPlay/Android Auto, Sạc không dây, Ghế da pha nỉ chế độ Sofa, Điều hòa tự động'),
(4,  4, N'4.475 x 1.750 x 1.700 mm', N'2.750 mm', N'205 mm', N'1.5L 2NR-VE 4 xi-lanh Dual VVT-i',                N'105 HP / 6.000 rpm', N'138 Nm / 4.200 rpm', N'6.3 L/100km (Kết hợp)', N'Toyota Safety Sense (PCS, LDA, AHB), 6 túi khí, Camera 360 độ, BSM, RCTA', N'Màn hình 9 inch, 6 loa, Sạc không dây, Đèn viền nội thất, Phanh tay điện tử & Auto Hold'),
(5,  5, N'5.325 x 1.855 x 1.815 mm', N'3.085 mm', N'286 mm', N'2.4L 2GD-FTV Diesel Turbo 4 xi-lanh',             N'148 HP / 3.400 rpm', N'400 Nm / 1.600 rpm', N'7.5 L/100km (Kết hợp)', N'7 túi khí, ABS/EBD/BA, VSC, Kiểm soát lực kéo TRC, Hỗ trợ khởi hành ngang dốc HAC', N'Màn hình giải trí 9 inch không dây, 4 loa, Điều hòa chỉnh cơ có cửa gió sau, Bệ bước chân'),
(6,  6, N'5.325 x 1.900 x 1.815 mm', N'3.085 mm', N'286 mm', N'2.8L 1GD-FTV Diesel Turbo 4 xi-lanh',             N'201 HP / 3.400 rpm', N'500 Nm / 1.600 rpm', N'8.1 L/100km (Kết hợp)', N'Toyota Safety Sense, 7 túi khí, Camera 360 độ, Cảnh báo điểm mù BSM, Khóa vi sai cầu sau', N'Màn hình 9 inch, 9 loa JBL, Ghế da chỉnh điện 8 hướng, Điều hòa tự động 2 vùng, Gài cầu điện tử'),
(7,  7, N'4.640 x 1.865 x 1.665 mm', N'2.755 mm', N'181 mm', N'Smartstream G2.0 4 xi-lanh hút khí tự nhiên',     N'156 HP / 6.200 rpm', N'192 Nm / 4.500 rpm', N'7.6 L/100km (Kết hợp)', N'Hyundai SmartSense, 6 túi khí, Hỗ trợ giữ làn LKA, Cảnh báo điểm mù hiển thị BVM, Camera 360', N'Cụm màn hình cong kép 12.3 inch, 8 loa Bose, Ghế lái nhớ 2 vị trí, Sưởi & làm mát ghế trước, Cốp điện'),
(8,  8, N'4.640 x 1.865 x 1.665 mm', N'2.755 mm', N'181 mm', N'Smartstream 1.6 T-GDi Tăng áp',                   N'180 HP / 5.500 rpm', N'265 Nm / 1.500 rpm', N'7.2 L/100km (Kết hợp)', N'Hyundai SmartSense full, 6 túi khí, Phanh chủ động FCA, Ga tự động SCC, Camera 360, BVM', N'Màn hình cong kép 12.3 inch, 8 loa Bose, Cửa sổ trời toàn cảnh Panorama, Cần số điện tử sau vô-lăng'),
(9,  9, N'4.830 x 1.900 x 1.720 mm', N'2.815 mm', N'177 mm', N'Smartstream G2.5 4 xi-lanh GDi',                  N'194 HP / 6.100 rpm', N'246 Nm / 4.000 rpm', N'8.4 L/100km (Kết hợp)', N'Hyundai SmartSense, 6 túi khí, Camera 360 độ, Cảnh báo phương tiện cắt ngang, Cảm biến quanh xe', N'Màn hình cong kép 12.3 inch, 12 loa Bose, Điều hòa 2 vùng + cửa gió hàng 3, Sạc không dây đôi, Cốp điện'),
(10, 10,N'4.830 x 1.900 x 1.770 mm', N'2.815 mm', N'177 mm', N'Smartstream 2.5 T-GDi Tăng áp',                   N'281 HP / 5.800 rpm', N'422 Nm / 1.700 rpm', N'9.1 L/100km (Kết hợp)', N'Hyundai SmartSense cấp độ cao, 6 túi khí, Gương chiếu hậu kỹ thuật số, HTRAC AWD, Hỗ trợ đỗ xe', N'Nội thất da Nappa, HUD kính lái, 12 loa Bose, Cửa sổ trời đôi, Khử khuẩn UV-C, Sưởi & làm mát 2 hàng ghế'),
(11, 11,N'4.590 x 1.845 x 1.680 mm', N'2.700 mm', N'200 mm', N'SkyActiv-G 2.0L 4 xi-lanh thẳng hàng',            N'154 HP / 6.000 rpm', N'200 Nm / 4.000 rpm', N'6.9 L/100km (Kết hợp)', N'6 túi khí, ABS/EBD/BA, DSC, Hỗ trợ kiểm soát gia tốc GVC Plus, Cảnh báo điểm mù BSM, RCTA', N'Màn hình 8 inch Mazda Connect, 6 loa, Ghế da cao cấp, Điều hòa 2 vùng độc lập, Cốp mở điện'),
(12, 12,N'4.590 x 1.845 x 1.680 mm', N'2.700 mm', N'200 mm', N'SkyActiv-G 2.5L 4 xi-lanh thẳng hàng',            N'188 HP / 6.000 rpm', N'252 Nm / 4.000 rpm', N'7.8 L/100km (Kết hợp)', N'Gói i-Activsense đầy đủ (SBS, MRCC, LAS, DAA), 6 túi khí, Camera 360 độ, Đèn thích ứng ALH', N'Ghế da Nappa nâu, 10 loa Bose, HUD kính lái, Làm mát ghế trước, Sưởi vô-lăng, Cửa sổ trời'),
(13, 13,N'4.660 x 1.795 x 1.440 mm', N'2.725 mm', N'145 mm', N'SkyActiv-G 1.5L 4 xi-lanh',                       N'110 HP / 6.000 rpm', N'146 Nm / 3.500 rpm', N'5.8 L/100km (Kết hợp)', N'7 túi khí, GVC Plus, ABS/EBD/DSC, Camera lùi, Cảm biến đỗ xe sau, Phanh tay điện tử', N'Màn hình 8.8 inch, 8 loa Mazda Harmonic, Ghế da nhớ 2 vị trí, Điều hòa tự động 2 vùng'),
(14, 14,N'4.660 x 1.795 x 1.440 mm', N'2.725 mm', N'145 mm', N'SkyActiv-G 1.5L 4 xi-lanh',                       N'110 HP / 6.000 rpm', N'146 Nm / 3.500 rpm', N'5.8 L/100km (Kết hợp)', N'Gói i-Activsense (MRCC, SBS, LAS, BSM, RCTA), 7 túi khí, Đèn pha thích ứng ALH', N'Màn hình 8.8 inch, HUD kính lái, 8 loa, Cửa sổ trời, Lẫy chuyển số sau vô-lăng'),
(15, 15,N'4.750 x 1.934 x 1.667 mm', N'2.950 mm', N'175 mm', N'2 Mô-tơ điện AWD (Pin 87.7 kWh)',                 N'349 HP',             N'500 Nm',             N'471 km / lần sạc (WLTP)',N'ADAS cấp độ 2 (Hỗ trợ lái trên cao tốc, giữ làn, phanh khẩn cấp), 11 túi khí, Camera 360', N'Màn hình trung tâm 15.6 inch, HUD kính lái, Trợ lý ảo ViVi, 8 loa, Ghế da chỉnh điện 8 hướng'),
(16, 16,N'4.750 x 1.934 x 1.667 mm', N'2.950 mm', N'175 mm', N'2 Mô-tơ điện AWD Hiệu năng cao (Pin 87.7 kWh)',   N'402 HP',             N'620 Nm',             N'457 km / lần sạc (WLTP)',N'ADAS cấp độ 2 đầy đủ, 11 túi khí, Cảnh báo mở cửa, Giám sát người lái, Camera 360 độ', N'Màn hình 15.6 inch, HUD, 10 loa + 1 Subwoofer, Cửa sổ trời toàn cảnh, Thông gió & sưởi 4 ghế'),
(17, 17,N'5.118 x 2.254 x 1.696 mm', N'3.150 mm', N'197 mm', N'2 Mô-tơ điện AWD (Pin 123 kWh)',                  N'402 HP',             N'620 Nm',             N'626 km / lần sạc (WLTP)',N'ADAS cấp độ 2, 11 túi khí, Phanh khẩn cấp AEB, Hỗ trợ chuyển làn, Camera 360 độ', N'Màn hình 15.6 inch, 13 loa + Subwoofer, Điều hòa 2 vùng lọc ion HEPA 1.0, Cốp điện đá chân'),
(18, 18,N'5.118 x 2.254 x 1.696 mm', N'3.150 mm', N'197 mm', N'2 Mô-tơ điện AWD (Pin 123 kWh)',                  N'402 HP',             N'620 Nm',             N'602 km / lần sạc (WLTP)',N'ADAS cấp độ 2 đầy đủ, 11 túi khí, Đỗ xe thông minh, Triệu hồi xe, Camera 360 độ', N'Trần kính toàn cảnh, Ghế cơ trưởng massage/sưởi/thông gió, Màn hình giải trí 8 inch hàng sau, 13 loa'),
(19, 19,N'4.716 x 1.890 x 1.640 mm', N'2.888 mm', N'181 mm', N'2.0L Turbo Mild-Hybrid 48V EQ Boost',             N'204 HP + 23 HP EQ',  N'320 Nm / 2.000 rpm', N'7.9 L/100km (Kết hợp)', N'Active Brake Assist, Attention Assist, Blind Spot Assist, 7 túi khí, Camera 360 nắp capo trong suốt', N'MBUX màn hình dọc 11.9 inch, Bảng đồng hồ 12.3 inch, Đèn viền 64 màu, Ghế da Artico nhớ 3 vị trí'),
(20, 20,N'4.716 x 1.934 x 1.640 mm', N'2.888 mm', N'181 mm', N'2.0L Turbo Mild-Hybrid 48V EQ Boost',             N'258 HP + 23 HP EQ',  N'400 Nm / 2.000 rpm', N'8.3 L/100km (Kết hợp)', N'Driving Assistance Plus, Đèn Digital Light chiếu biểu tượng, PRE-SAFE, 7 túi khí, Camera 360', N'15 loa Burmester 3D 710W, Gói AMG Line, Cửa sổ trời Panorama, Kính cách âm 2 lớp, Sạc không dây'),
(21, 21,N'4.949 x 1.880 x 1.468 mm', N'2.961 mm', N'130 mm', N'2.0L Turbo Mild-Hybrid 48V EQ Boost',             N'204 HP + 23 HP EQ',  N'320 Nm / 1.600 rpm', N'7.2 L/100km (Kết hợp)', N'Active Brake Assist, Blind Spot Assist, PRE-SAFE, 7 túi khí, Hỗ trợ đỗ xe PARKTRONIC', N'13 loa Burmester 590W, Nội thất ốp gỗ tần bì mờ, Điều hòa 3 vùng THERMOTRONIC, Cửa hít tự động'),
(22, 22,N'4.949 x 1.880 x 1.468 mm', N'2.961 mm', N'130 mm', N'2.0L Turbo Mild-Hybrid 48V EQ Boost',             N'258 HP + 23 HP EQ',  N'400 Nm / 2.000 rpm', N'7.6 L/100km (Kết hợp)', N'Driving Assistance Plus, Đèn MULTIBEAM LED, Camera 360 độ, PRE-SAFE Impulse Side, 7 túi khí', N'MBUX Superscreen, 17 loa Burmester 4D, Gói thể thao AMG Line, Cửa sổ trời Panorama, Cửa hít');
SET IDENTITY_INSERT dbo.CarSpecification OFF;
GO

/* ============================================================================
   6. CARCOLOR_MEDIA (66 Bộ màu sơn & Media — 3 màu cho mỗi phiên bản)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarColor_Media ON;
INSERT INTO dbo.CarColor_Media (MaMau, MaPhienBan, TenMau, MaHex, AnhNgoaiThat, AnhNoiThat, Link360) VALUES
(1,  1, N'Trắng Ngọc Trai', '#F2F3F5', N'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-20q-white'),
(2,  1, N'Đen Ánh Kim',     '#141414', N'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-20q-black'),
(3,  1, N'Đỏ Pha Lê',       '#A81B24', N'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-20q-red'),
(4,  2, N'Trắng Ngọc Trai', '#F2F3F5', N'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-hev-white'),
(5,  2, N'Xanh Navy Đậm',   '#0F1B29', N'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-hev-navy'),
(6,  2, N'Đen Titan',       '#181A1F', N'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/camry-hev-black'),
(7,  3, N'Bạc Ánh Tím',     '#BFC5CE', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-cvt-silver'),
(8,  3, N'Trắng Ngọc Trai', '#F4F5F7', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-cvt-white'),
(9,  3, N'Đen Tuyền',       '#141414', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-cvt-black'),
(10, 4, N'Trắng Ngọc Trai', '#F4F5F7', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-top-white'),
(11, 4, N'Đỏ Đậm',          '#8E161E', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-top-red'),
(12, 4, N'Bạc Titan',       '#A8B0BA', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/veloz-top-silver'),
(13, 5, N'Xám Đậm',         '#4A5058', N'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-24-grey'),
(14, 5, N'Trắng Ngọc Trai', '#F4F5F7', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-24-white'),
(15, 5, N'Đen Ánh Kim',     '#17191C', N'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-24-black'),
(16, 6, N'Đỏ Cảm Xúc',      '#B81D24', N'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-28-red'),
(17, 6, N'Đen Titan',       '#141414', N'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-28-black'),
(18, 6, N'Trắng Ngọc Trai', '#F2F3F5', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/hilux-28-white'),
(19, 7, N'Xám Titan',       '#555C66', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-20-grey'),
(20, 7, N'Trắng Kem',       '#F3F4F6', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-20-white'),
(21, 7, N'Đen Phantom',     '#141414', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-20-black'),
(22, 8, N'Đỏ Đô Crimson',   '#9F1825', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-turbo-red'),
(23, 8, N'Xanh Lục Bảo',    '#1B3A36', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-turbo-green'),
(24, 8, N'Đen Phantom',     '#141414', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/tucson-turbo-black'),
(25, 9, N'Trắng Ngọc Trai', '#F4F5F7', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-exc-white'),
(26, 9, N'Đen Abyss',       '#121418', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-exc-black'),
(27, 9, N'Vàng Cát',        '#A68F72', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-exc-sand'),
(28, 10, N'Xanh Lục Rừng',  '#1E332D', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-cal-green'),
(29, 10, N'Đen Abyss',      '#121418', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-cal-black'),
(30, 10, N'Trắng Ngọc Trai','#F4F5F7', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/santafe-cal-white'),
(31, 11, N'Đỏ Soul Red',    '#B31521', N'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-deluxe-red'),
(32, 11, N'Trắng Tuyết',    '#F5F6F8', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-deluxe-white'),
(33, 11, N'Xám Machine',    '#596068', N'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-deluxe-grey'),
(34, 12, N'Đỏ Soul Red',    '#B31521', N'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-sig-red'),
(35, 12, N'Xanh Deep Crystal','#0F223A',N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-sig-navy'),
(36, 12, N'Trắng Tuyết',    '#F5F6F8', N'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/cx5-sig-white'),
(37, 13, N'Đỏ Soul Red',    '#B31521', N'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-lux-red'),
(38, 13, N'Trắng Ngọc Trai','#F2F3F5', N'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-lux-white'),
(39, 13, N'Xám Polymetal',  '#69737D', N'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-lux-grey'),
(40, 14, N'Xám Machine',    '#545B63', N'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-pre-grey'),
(41, 14, N'Đỏ Soul Red',    '#B31521', N'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-pre-red'),
(42, 14, N'Đen Jet Black',  '#141414', N'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/mazda3-pre-black'),
(43, 15, N'Trắng Brahminy', '#F5F6F8', N'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-eco-white'),
(44, 15, N'Xanh VinFast',   '#13355E', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-eco-blue'),
(45, 15, N'Đen Jet Black',  '#141414', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-eco-black'),
(46, 16, N'Đỏ Crimson',     '#9E1823', N'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-plus-red'),
(47, 16, N'Xanh Deep Ocean','#163638', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-plus-green'),
(48, 16, N'Trắng Brahminy', '#F5F6F8', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf8-plus-white'),
(49, 17, N'Đen Jet Black',  '#141414', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-eco-black'),
(50, 17, N'Xám Neptune',    '#5D656E', N'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-eco-grey'),
(51, 17, N'Trắng Brahminy', '#F4F5F7', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-eco-white'),
(52, 18, N'Xanh Deep Ocean','#133036', N'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-plus-ocean'),
(53, 18, N'Đen Jet Black',  '#141414', N'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-plus-black'),
(54, 18, N'Đỏ Crimson',     '#9E1823', N'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/vf9-plus-red'),
(55, 19, N'Trắng Polar',    '#F6F7F9', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc200-white'),
(56, 19, N'Đen Obsidian',   '#111317', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc200-black'),
(57, 19, N'Xám Graphite',   '#434952', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc200-grey'),
(58, 20, N'Đen Obsidian',   '#111317', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc300-black'),
(59, 20, N'Trắng Polar',    '#F6F7F9', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc300-white'),
(60, 20, N'Đỏ Hyacinth',    '#9B1C24', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/glc300-red'),
(61, 21, N'Đen Obsidian',   '#111317', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e200-black'),
(62, 21, N'Trắng Polar',    '#F6F7F9', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e200-white'),
(63, 21, N'Xanh Nautic',    '#132540', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e200-navy'),
(64, 22, N'Xám Graphite',   '#414852', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e300-grey'),
(65, 22, N'Đen Obsidian',   '#111317', N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e300-black'),
(66, 22, N'Trắng Polar',    '#F6F7F9', N'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85', N'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85', N'https://autolux.vn/360/e300-white');
SET IDENTITY_INSERT dbo.CarColor_Media OFF;
GO

/* ============================================================================
   7. CARINVENTORY (47 Xe vật lý gồm xe mới + 2 xe đã qua sử dụng bảo hành)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarInventory ON;
INSERT INTO dbo.CarInventory (MaXeKho, MaPhienBan, MaMau, SoKhungVIN, SoMay, MaShowroom, TinhTrangXe, HanGiuCho, LaXeCu, SoKmDaDi, NamDangKy, GiaXeCu, LichSuBaoDuong) VALUES
(1,  1, 1,  'MR0B11HK2T0100001', 'M20A-8801001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(2,  1, 2,  'MR0B11HK2T0100002', 'M20A-8801002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(3,  2, 4,  'MR0B22HK4T0100003', 'A25A-8802001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(4,  2, 5,  'MR0B22HK4T0100004', 'A25A-8802002', 2, N'Đã giữ chỗ trong 48h',  DATEADD(HOUR, 36, SYSDATETIME()), 0, NULL, NULL, NULL, NULL),
(5,  2, 6,  'MR0B22HK4T0100005', 'A25A-8802003', 1, N'Xe lái thử',            NULL, 0, NULL, NULL, NULL, NULL),
(6,  3, 7,  'RL4B33HK1T0200001', '2NR-7701001',  3, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(7,  3, 8,  'RL4B33HK1T0200002', '2NR-7701002',  4, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(8,  4, 10, 'RL4B34HK8T0200003', '2NR-7702001',  1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(9,  4, 11, 'RL4B34HK8T0200004', '2NR-7702002',  2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(10, 5, 13, 'MR0HA8CD9T0300001', '2GD-6601001',  3, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(11, 5, 14, 'MR0HA8CD9T0300002', '2GD-6601002',  4, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(12, 6, 16, 'MR0KB8CD7T0300003', '1GD-6602001',  1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(13, 6, 17, 'MR0KB8CD7T0300004', '1GD-6602002',  2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(14, 7, 19, 'RLUKM81D5T0400001', 'G4NM-5501001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(15, 7, 20, 'RLUKM81D5T0400002', 'G4NM-5501002', 3, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(16, 8, 22, 'RLUKM81G8T0400003', 'G4FP-5502001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(17, 8, 23, 'RLUKM81G8T0400004', 'G4FP-5502002', 2, N'Xe lái thử',            NULL, 0, NULL, NULL, NULL, NULL),
(18, 8, 24, 'RLUKM81G8T0400005', 'G4FP-5502003', 2, N'Đã có khách cọc',       NULL, 0, NULL, NULL, NULL, NULL),
(19, 9, 25, 'RLUS381D2T0500001', 'G4KN-4401001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(20, 9, 26, 'RLUS381D2T0500002', 'G4KN-4401002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(21, 10,28, 'RLUS381G9T0500003', 'G4KP-4402001', 1, N'Đã có khách cọc',       NULL, 0, NULL, NULL, NULL, NULL),
(22, 10,29, 'RLUS381G9T0500004', 'G4KP-4402002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(45, 10,28, 'RLUS381G9T0500005', 'G4KP-4402003', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(23, 11,31, 'RL1KF2W71T0600001', 'PE-3301001',   1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(24, 11,32, 'RL1KF2W71T0600002', 'PE-3301002',   3, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(25, 12,34, 'RL1KF4W88T0600003', 'PY-3302001',   1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(26, 12,35, 'RL1KF4W88T0600004', 'PY-3302002',   2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(27, 12,34, 'RL1KF4W88T0600005', 'PY-3302003',   1, N'Xe lái thử',            NULL, 0, NULL, NULL, NULL, NULL),
(28, 13,37, 'RL1BP2S61T0700001', 'P5-2201001',   2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(29, 13,38, 'RL1BP2S61T0700002', 'P5-2201002',   4, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(30, 14,40, 'RL1BP2S68T0700003', 'P5-2202001',   1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(31, 14,41, 'RL1BP2S68T0700004', 'P5-2202002',   3, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(32, 15,43, 'RLLV1AEE1TH080001', 'VF8E-1101001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(33, 15,44, 'RLLV1AEE1TH080002', 'VF8E-1101002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(34, 16,46, 'RLLV1AEP9TH080003', 'VF8P-1102001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(35, 16,47, 'RLLV1AEP9TH080004', 'VF8P-1102002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(36, 16,46, 'RLLV1AEP9TH080005', 'VF8P-1102003', 1, N'Xe lái thử',            NULL, 0, NULL, NULL, NULL, NULL),
(37, 17,49, 'RLLV2AEE4TH090001', 'VF9E-1201001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(38, 18,52, 'RLLV2AEP6TH090002', 'VF9P-1202001', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(39, 19,55, 'RLM254643TV100001', 'M254-9901001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(40, 19,56, 'RLM254643TV100002', 'M254-9901002', 2, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(41, 20,58, 'RLM254647TV100003', 'M254-9902001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(42, 20,59, 'RLM254647TV100004', 'M254-9902002', 2, N'Xe lái thử',            NULL, 0, NULL, NULL, NULL, NULL),
(43, 21,61, 'RLM214043TV110001', 'M254-9903001', 1, N'Sẵn sàng tại showroom', NULL, 0, NULL, NULL, NULL, NULL),
(44, 22,64, 'RLM214047TV110002', 'M254-9904001', 2, N'Đang về cảng',          NULL, 0, NULL, NULL, NULL, NULL),
-- 2 Xe đã qua sử dụng bảo hành chính hãng AutoLux Certified
(46, 12,34, 'RL1KF4W88P0699001', 'PY-3399001',   1, N'Sẵn sàng tại showroom', NULL, 1, 22500, 2024, 845000000, N'Bảo dưỡng định kỳ đầy đủ tại Mazda Tây Hồ, kiểm định 176 hạng mục AutoLux Certified, bảo hành 12 tháng.'),
(47, 19,56, 'RLM254643PV109902', 'M254-9999002', 2, N'Sẵn sàng tại showroom', NULL, 1, 16800, 2024, 1980000000,N'1 chủ từ đầu, đầy đủ lịch sử hãng Mercedes-Benz, cam kết không đâm đụng thủy kích.');
SET IDENTITY_INSERT dbo.CarInventory OFF;
GO

/* ============================================================================
   8. STAFF_USER (8 Nhân sự RBAC — Mật khẩu mặc định đồng bộ bằng bcrypt ở Backend)
   ============================================================================ */
DECLARE @Hash NVARCHAR(255) = N'$2a$10$AutoLuxDemoSeedHashPlaceholder2026ReplaceBySync';

SET IDENTITY_INSERT dbo.Staff_User ON;
INSERT INTO dbo.Staff_User (MaNV, HoTen, Email, SoDienThoai, MaShowroom, ChucVu, VaiTro, MatKhauHash) VALUES
(1, N'Nguyễn Văn Thành',  N'admin@autolux.vn',        '0908123456', 1, N'Giám đốc Kinh doanh',          'Admin',       @Hash),
(2, N'Trần Minh Quân',    N'sales.hn@autolux.vn',     '0912345001', 1, N'Chuyên viên Tư vấn Bán hàng',  'Sales',       @Hash),
(3, N'Lê Hoàng Phúc',     N'sales.hcm@autolux.vn',    '0912345002', 2, N'Chuyên viên Tư vấn Bán hàng',  'Sales',       @Hash),
(4, N'Phạm Thảo Vy',      N'sales.dn@autolux.vn',     '0912345003', 3, N'Chuyên viên Tư vấn Bán hàng',  'Sales',       @Hash),
(5, N'Vũ Đức Anh',        N'coord.hn@autolux.vn',     '0912345004', 1, N'Điều phối Lái thử & Thẩm định','Coordinator', @Hash),
(6, N'Đặng Quốc Bảo',     N'coord.hcm@autolux.vn',    '0912345005', 2, N'Điều phối Lái thử & Thẩm định','Coordinator', @Hash),
(7, N'Ngô Thanh Hương',   N'ketoan.hn@autolux.vn',    '0912345006', 1, N'Kế toán Trưởng Showroom',      'Accountant',  @Hash),
(8, N'Bùi Thị Lan Anh',   N'ketoan.hcm@autolux.vn',   '0912345007', 2, N'Kế toán Công nợ & Đặt cọc',    'Accountant',  @Hash);
SET IDENTITY_INSERT dbo.Staff_User OFF;
GO

/* ============================================================================
   9. CUSTOMER (8 Khách hàng — hỗ trợ Guest Lead & Consent NĐ 13/2023/NĐ-CP)
   ============================================================================ */
DECLARE @CustHash NVARCHAR(255) = N'$2a$10$AutoLuxDemoSeedHashPlaceholder2026ReplaceBySync';

SET IDENTITY_INSERT dbo.Customer ON;
INSERT INTO dbo.Customer (MaKH, HoTen, SoDienThoai, Email, DiaChi, SoCCCD, MatKhauHash, OAuthProvider, XeYeuThich, MaNVPhuTrach, TrangThaiLead, XeQuanTam, GhiChuTuVan, DongYDuLieuCaNhan, ThoiDiemDongY) VALUES
(1, N'Nguyễn Hoàng Nam',  '0988111222', N'nam.nguyen@gmail.com',  N'Quận Cầu Giấy, Hà Nội',        '001092001234', @CustHash, 'Local',  N'[2,16,20]', 2, N'Đã đặt cọc',     2,  N'Quan tâm Camry Hybrid màu Xanh Navy, dự kiến vay 50% Techcombank.', 1, SYSDATETIME()),
(2, N'Trần Thu Hà',       '0988222333', N'thuha.tran@gmail.com',  N'Quận 2, TP. Hồ Chí Minh',      '079193004567', @CustHash, 'Google', N'[8,12]',    3, N'Đã đặt cọc',     8,  N'Đã cọc Tucson 1.6 Turbo, hẹn cuối tuần ký hợp đồng mua bán.', 1, SYSDATETIME()),
(3, N'Lê Quang Huy',      '0977333444', N'quanghuy.le@gmail.com', N'Quận Tây Hồ, Hà Nội',          '001089009876', @CustHash, 'Local',  N'[16,18]',   2, N'Đã hẹn lái thử', 16, N'Đặt lịch lái thử VF 8 Plus tại nhà, muốn đổi xe Mazda3 2021.', 1, SYSDATETIME()),
(4, N'Phạm Minh Tuấn',    '0966444555', N'minhtuan.p@gmail.com',  N'Quận 7, TP. Hồ Chí Minh',      '079090007788', NULL,      NULL,     NULL,         3, N'Đã hẹn lái thử', 20, N'Khách vãng lai đăng ký lái thử GLC 300 4MATIC tại showroom Q7.', 1, SYSDATETIME()),
(5, N'Đỗ Thị Ngọc Mai',   '0933555666', N'ngocmai.do@gmail.com',  N'Quận Hải Châu, Đà Nẵng',       NULL,           NULL,      NULL,     NULL,         4, N'Đang tư vấn',    12, N'Đã gửi yêu cầu báo giá lăn bánh CX-5 2.5 Signature tại Đà Nẵng.', 1, SYSDATETIME()),
(6, N'Võ Thành Đạt',      '0911666777', N'thanhdat.vo@gmail.com', N'Quận Ninh Kiều, Cần Thơ',      '092091003344', @CustHash, 'Zalo',   N'[4,6]',     4, N'Mới tiếp nhận',  6,  N'Doanh nghiệp xây dựng tìm hiểu Hilux Adventure 2.8.', 1, SYSDATETIME()),
(7, N'Hoàng Gia Bảo',     '0909777888', N'giabao.h@gmail.com',    N'Quận Ba Đình, Hà Nội',         '001088005566', @CustHash, 'Local',  N'[10,21]',   2, N'Đã mua xe',      10, N'Khách hàng thân thiết, vừa nhận Santa Fe Calligraphy.', 1, SYSDATETIME()),
(8, N'Nguyễn Phương Linh','0903888999', N'phuonglinh@gmail.com',  N'Quận Bình Thạnh, TP. HCM',     NULL,           NULL,      NULL,     NULL,         3, N'Đang tư vấn',    15, N'Tìm hiểu VF 8 Eco, quan tâm chính sách miễn thuế trước bạ EV.', 1, SYSDATETIME());
SET IDENTITY_INSERT dbo.Customer OFF;
GO

/* ============================================================================
   10. TESTDRIVEBOOKING (6 Lịch hẹn lái thử mẫu)
   ============================================================================ */
SET IDENTITY_INSERT dbo.TestDriveBooking ON;
INSERT INTO dbo.TestDriveBooking (MaLichHen, MaKH, MaPhienBan, MaShowroom, HinhThuc, DiaChiHen, NgayGioHen, AnhGPLX, TrangThai, MaNV, MaXeLaiThu, MaHenQR, GhiChu) VALUES
(1, 3, 16, 1, N'Tại nhà',      N'Số 24 Quảng An, Tây Hồ, Hà Nội',         DATEADD(MINUTE, 570,  CAST(DATEADD(DAY,  1, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-01.jpg', N'Đã xếp xe & NV', 2, 36, 'AL-TD-20261125-001', N'Khách có bằng B2, yêu cầu mang theo bảng tính trả góp VIB.'),
(2, 4, 20, 2, N'Tại Showroom', N'AutoLux Phú Mỹ Hưng, Quận 7, TP.HCM',  DATEADD(MINUTE, 840,  CAST(DATEADD(DAY,  1, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-02.jpg', N'Đã xếp xe & NV', 3, 42, 'AL-TD-20261125-002', N'Chuẩn bị GLC 300 trắng Polar.'),
(3, 1, 2,  1, N'Tại Showroom', N'AutoLux Tây Hồ, Hà Nội',               DATEADD(MINUTE, 600,  CAST(DATEADD(DAY, -3, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-03.jpg', N'Đã lái thử',    2, 5,  'AL-TD-20261121-003', N'Khách rất hài lòng độ êm của Camry HEV, đã chuyển sang đặt cọc.'),
(4, 2, 8,  2, N'Tại Showroom', N'AutoLux Phú Mỹ Hưng, Quận 7, TP.HCM',  DATEADD(MINUTE, 930,  CAST(DATEADD(DAY, -2, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-04.jpg', N'Đã lái thử',    3, 17, 'AL-TD-20261122-004', N'Khách đã đặt cọc Tucson 1.6 Turbo sau buổi lái thử.'),
(5, 5, 12, 3, N'Tại Showroom', N'AutoLux Hải Châu, Đà Nẵng',            DATEADD(MINUTE, 540,  CAST(DATEADD(DAY,  2, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-05.jpg', N'Chờ duyệt',     4, NULL,'AL-TD-20261126-005', N'Chờ điều phối viên xác nhận xe lái thử CX-5.'),
(6, 8, 15, 2, N'Tại nhà',      N'Vinhomes Central Park, Bình Thạnh, HCM', DATEADD(MINUTE, 960,  CAST(DATEADD(DAY,  3, CAST(GETDATE() AS DATE)) AS DATETIME2(0))), N'gplx-sample-06.jpg', N'Chờ duyệt',     NULL,NULL,'AL-TD-20261127-006', N'Khách đăng ký lái thử cuối tuần.');
SET IDENTITY_INSERT dbo.TestDriveBooking OFF;
GO

/* ============================================================================
   11. CARDEPOSITORDER (4 Đơn đặt cọc mẫu)
   ============================================================================ */
SET IDENTITY_INSERT dbo.CarDepositOrder ON;
INSERT INTO dbo.CarDepositOrder (MaDonCoc, MaKH, MaPhienBan, MaMau, MaShowroom, MaXeKho, SoTienCoc, NgayCoc, HanGiuCho, PhuongThucTT, MaGiaoDich, IdempotencyKey, IPNVerifiedAt, TrangThai, NguoiXacNhan, MaNVHoTro, GhiChu) VALUES
(1, 1, 2,  5,  2, 4,  20000000, DATEADD(HOUR, -12, SYSDATETIME()), DATEADD(HOUR, 36, SYSDATETIME()), N'VNPay',  'VNP202611240001', 'IDEMP-VNP-0001', DATEADD(HOUR, -12, SYSDATETIME()), N'Đã thanh toán cọc',              NULL, 2, N'Khách đặt cọc giữ Camry 2.5 HEV TOP Xanh Navy trong 48h.'),
(2, 2, 8,  24, 2, 18, 15000000, DATEADD(DAY, -2, SYSDATETIME()),   DATEADD(DAY, 0, SYSDATETIME()),   N'VietQR', 'VQR202611220002', 'IDEMP-VQR-0002', DATEADD(DAY, -2, SYSDATETIME()),   N'Đã xác nhận tiền cọc',           8,    3, N'Kế toán đã xác nhận tiền vào TK công ty, đang soạn HĐMB.'),
(3, 7, 10, 28, 1, 21, 20000000, DATEADD(DAY, -10, SYSDATETIME()),  DATEADD(DAY, -8, SYSDATETIME()),  N'VNPay',  'VNP202611140003', 'IDEMP-VNP-0003', DATEADD(DAY, -10, SYSDATETIME()),  N'Đã làm thủ tục hợp đồng mua bán',7,    2, N'Đã ký hợp đồng mua bán Santa Fe Calligraphy.'),
(4, 6, 4,  10, 4, NULL,10000000,DATEADD(DAY, -5, SYSDATETIME()),   NULL,                             N'MoMo',   'MMO202611190004', 'IDEMP-MMO-0004', DATEADD(DAY, -5, SYSDATETIME()),   N'Đã hoàn cọc/Hủy',                8,    4, N'Khách chuyển sang tìm hiểu bán tải Hilux 2.8.');
SET IDENTITY_INSERT dbo.CarDepositOrder OFF;
GO

/* ============================================================================
   12. TRADEINREQUEST (3 Hồ sơ Thu cũ đổi mới kèm 6 góc ảnh thẩm định)
   ============================================================================ */
SET IDENTITY_INSERT dbo.TradeInRequest ON;
INSERT INTO dbo.TradeInRequest (MaYeuCau, MaKH, HangXeCu, DongXeCu, NamSX, SoKmODO, BienSo, ChuSoHuu, TinhTrang, CamKetKhongDamDung, CamKetKhongNgapNuoc, AnhXe, GiaMongMuon, GiaDinhGia, XeMuonDoi, MucTroGia, TrangThai, MaNVThamDinh) VALUES
(1, 3, N'Mazda',  N'Mazda3 1.5L Premium', 2021, 42500, '30H-567.89', N'Cá nhân', N'Xe chính chủ bảo dưỡng hãng đầy đủ, sơn zin 95%, nội thất sạch đẹp.', 1, 1,
 N'["https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1080","https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=1080","https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1080","https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=1080","https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1080","https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1080"]',
 540000000, 525000000, 16, 25000000, N'Đã báo giá sơ bộ', 5),
(2, 1, N'Toyota', N'Vios 1.5G CVT',       2020, 58000, '30G-112.34', N'Cá nhân', N'Xe gia đình sử dụng, lốp mới thay 4 quả, không va chạm khung gầm.',    1, 1,
 N'["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1080","https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=1080","https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1080","https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=1080","https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1080","https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1080"]',
 430000000, NULL,      2,  20000000, N'Chờ thẩm định',    NULL),
(3, 6, N'Hyundai',N'Accent 1.4 AT Đặc Biệt',2022,31000,'65A-345.67', N'Công ty', N'Xe công ty xuất hóa đơn VAT đầy đủ, ODO chuẩn 3.1 vạn km.',           1, 1,
 N'["https://images.unsplash.com/photo-1617788138017-80ad40651399?w=1080","https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=1080","https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1080","https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1080","https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1080","https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1080"]',
 460000000, 445000000, 6,  15000000, N'Đang thẩm định',   6);
SET IDENTITY_INSERT dbo.TradeInRequest OFF;
GO

/* ============================================================================
   13. FEECONFIG — Cấu hình động biểu phí lăn bánh theo Tỉnh/Thành
   ============================================================================ */
INSERT INTO dbo.FeeConfig (TinhThanh, KhuVucBienSo, TyLeTruocBa, TyLeTruocBaEV, PhiBienSo) VALUES
(N'Hà Nội',             1, 0.1200, 0.0000, 20000000),
(N'TP. Hồ Chí Minh',    1, 0.1200, 0.0000, 20000000),
(N'Đà Nẵng',            2, 0.1000, 0.0000, 1000000),
(N'Cần Thơ',            2, 0.1000, 0.0000, 1000000),
(N'Hải Phòng',          2, 0.1200, 0.0000, 1000000),
(N'Quảng Ninh',         2, 0.1200, 0.0000, 1000000),
(N'Bình Dương',         2, 0.1000, 0.0000, 1000000),
(N'Đồng Nai',           2, 0.1000, 0.0000, 1000000),
(N'Khánh Hòa',          2, 0.1000, 0.0000, 1000000),
(N'Tỉnh khác (KV III)', 3, 0.1000, 0.0000, 200000);
GO

/* ============================================================================
   14. BANKLOANPACKAGE — 4 Ngân hàng liên kết
   ============================================================================ */
INSERT INTO dbo.BankLoanPackage (TenNganHang, TenGoiVay, LaiSuatNamDau, LaiSuatThaNoi, TyLeVayToiDa, KyHanToiDaNam) VALUES
(N'Vietcombank', N'Gói An Tâm Lái Xe - Ưu đãi 12 tháng đầu', 7.30, 10.20, 80, 8),
(N'Techcombank', N'Gói TCB Auto Fast - Giải ngân trong 24h', 7.50, 10.50, 85, 8),
(N'VIB',         N'Gói VIB Auto Loan - Duyệt hồ sơ 4 giờ',   7.60, 10.60, 85, 8),
(N'Shinhan Bank',N'Gói Shinhan Car - Cố định 12 tháng đầu',  7.40, 10.30, 80, 8);
GO

/* ============================================================================
   15. LEADREQUEST — 4 Yêu cầu báo giá & tư vấn chuyên sâu (FR10)
   ============================================================================ */
INSERT INTO dbo.LeadRequest (MaKH, MaPhienBan, MaShowroom, TinhThanh, NguonLead, NoiDungYeuCau, TrangThai, MaNVPhuTrach) VALUES
(5, 12, 3, N'Đà Nẵng',         N'Form Báo Giá',  N'Xin báo giá lăn bánh CX-5 2.5 Signature tại Đà Nẵng + quà tặng tháng này.', N'Đang tư vấn',    4),
(8, 15, 2, N'TP. Hồ Chí Minh', N'Dự toán lăn bánh', N'Tư vấn chính sách miễn lệ phí trước bạ VF 8 Eco và phương án vay 70%.', N'Đang tư vấn',    3),
(6, 6,  4, N'Cần Thơ',         N'Form Báo Giá',  N'Báo giá xuất hóa đơn công ty Hilux 2.8 Adventure giao tại Cần Thơ.',       N'Mới tiếp nhận',  4),
(1, 2,  1, N'Hà Nội',          N'Trang Chi Tiết',N'Giữ màu Xanh Navy cho Camry 2.5 HEV TOP, cần giao xe trong tháng.',        N'Đã đặt cọc',     2);
GO

/* ============================================================================
   16. NEWSARTICLE — 4 Bài viết Tin tức & Đánh giá xe (Editorial)
   ============================================================================ */
INSERT INTO dbo.NewsArticle (TieuDe, Slug, DanhMuc, TomTat, NoiDung, AnhDaiDien, TacGia, LuotXem) VALUES
(N'Đánh giá chi tiết Toyota Camry 2.5 HEV 2026: Tiêu hao 4.2L/100km có thực tế?',
 'danh-gia-toyota-camry-2-5-hev-2026', N'Đánh giá xe',
 N'Trải nghiệm thực tế 500km đường hỗn hợp Hà Nội – Hạ Long với thế hệ Hybrid thứ 5 trên Camry 2026 và gói Toyota Safety Sense 3.0.',
 N'Thế hệ Camry 2026 chuyển mình mạnh mẽ ở hệ truyền động Hybrid thế hệ 5 với tổng công suất 225 mã lực nhưng độ ồn khoang cabin giảm rõ rệt ở dải tốc độ 80–120 km/h...',
 N'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=85', N'Ban Biên Tập AutoLux', 1840),
(N'So sánh trực diện Hyundai Tucson 1.6 Turbo vs Mazda CX-5 2.5 Signature',
 'so-sanh-hyundai-tucson-turbo-vs-mazda-cx-5-signature', N'Đánh giá xe',
 N'Cùng tầm giá 979 triệu VNĐ, chọn cảm giác tăng áp 7-DCT cùng màn hình cong của Tucson hay nội thất Nappa và 10 loa Bose trên CX-5?',
 N'Cả hai mẫu C-SUV đều đạt chuẩn trang bị an toàn chủ động ADAS đầy đủ. Tucson chiếm ưu thế ở mô-men xoắn cực đại đạt sớm tại 1.500 vòng/phút, trong khi CX-5 ghi điểm bởi độ hoàn thiện nội thất tinh tế...',
 N'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=85', N'Trương Hữu Minh', 2650),
(N'Cập nhật biểu phí lăn bánh xe điện & xe xăng tại Việt Nam năm 2026',
 'cap-nhat-bieu-phi-lan-banh-oto-viet-nam-2026', N'Tư vấn tài chính',
 N'Hướng dẫn cách tính chính xác lệ phí trước bạ, phí biển số theo Thông tư 60/2023/TT-BTC và mức tiết kiệm khi mua xe điện VinFast.',
 N'Người mua xe điện như VinFast VF 8, VF 9 được hưởng ưu đãi lệ phí trước bạ 0%, giúp tiết kiệm từ 110 đến 200 triệu đồng so với xe xăng cùng tầm giá tại Hà Nội và TP. Hồ Chí Minh...',
 N'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=85', N'Phòng Tài Chính AutoLux', 3120),
(N'Kinh nghiệm thẩm định Thu cũ đổi mới: 6 góc ảnh giúp định giá sát nhất',
 'kinh-nghiem-tham-dinh-thu-cu-doi-moi-oto', N'Tin tức',
 N'Chuẩn bị đầy đủ 6 góc ảnh chuẩn và lịch sử bảo dưỡng hãng giúp khách hàng nhận báo giá thu mua sơ bộ trong 60 phút kèm trợ giá lên đời đến 30 triệu.',
 N'Tại AutoLux Việt Nam, quy trình Trade-in được chuẩn hóa minh bạch theo 176 hạng mục kỹ thuật, cam kết định giá công khai theo thị trường và hỗ trợ sang tên trọn gói...',
 N'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=85', N'Đội Ngũ Thẩm Định AutoLux', 1420);
GO

/* ============================================================================
   17. AUDITLOG & 18. NOTIFICATIONOUTBOX (Dữ liệu mẫu khởi đầu)
   ============================================================================ */
INSERT INTO dbo.AuditLog (NguoiThucHien, VaiTro, HanhDong, BangTacDong, MaBanGhi, DuLieuMoi, DiaChiIP) VALUES
(N'Nguyễn Văn Thành', 'Admin',      'SEED_INITIAL_CATALOG',  'CarVariant',      '1-22', N'{"variants":22,"brands":5}', '127.0.0.1'),
(N'Bùi Thị Lan Anh',  'Accountant', 'CONFIRM_DEPOSIT_FUNDS', 'CarDepositOrder', '2',    N'{"soTienCoc":15000000,"trangThai":"Đã xác nhận tiền cọc"}', '127.0.0.1');

INSERT INTO dbo.NotificationOutbox (Kenh, NguoiNhan, TieuDe, NoiDung, TrangThai, SoLanThu, NgayGui) VALUES
('ZALO_ZNS', '0988111222', N'Xác nhận đặt cọc AutoLux', N'Đơn cọc #1 (Camry 2.5 HEV TOP - VIN MR0B22HK4T0100004) đã giữ chỗ thành công trong 48 giờ.', 'SENT', 1, SYSDATETIME()),
('SMS',      '0977333444', N'Mã hẹn lái thử AutoLux',   N'Mã hẹn AL-TD-20261125-001: Lái thử VF 8 Plus tại nhà lúc 09:30 ngày mai. TVBH: Trần Minh Quân.', 'SENT', 1, SYSDATETIME());
GO

/* ============================================================================
   KIỂM TRA NHANH SỐ LƯỢNG BẢN GHI TRÊN 18 BẢNG
   ============================================================================ */
SELECT N'01. Brand'              AS Bang, COUNT(*) AS SoBanGhi FROM dbo.Brand UNION ALL
SELECT N'02. Showroom',                   COUNT(*) FROM dbo.Showroom UNION ALL
SELECT N'03. CarModel',                   COUNT(*) FROM dbo.CarModel UNION ALL
SELECT N'04. CarVariant',                 COUNT(*) FROM dbo.CarVariant UNION ALL
SELECT N'05. CarSpecification',           COUNT(*) FROM dbo.CarSpecification UNION ALL
SELECT N'06. CarColor_Media',             COUNT(*) FROM dbo.CarColor_Media UNION ALL
SELECT N'07. CarInventory',               COUNT(*) FROM dbo.CarInventory UNION ALL
SELECT N'08. Staff_User',                 COUNT(*) FROM dbo.Staff_User UNION ALL
SELECT N'09. Customer',                   COUNT(*) FROM dbo.Customer UNION ALL
SELECT N'10. TestDriveBooking',           COUNT(*) FROM dbo.TestDriveBooking UNION ALL
SELECT N'11. CarDepositOrder',            COUNT(*) FROM dbo.CarDepositOrder UNION ALL
SELECT N'12. TradeInRequest',             COUNT(*) FROM dbo.TradeInRequest UNION ALL
SELECT N'13. FeeConfig',                  COUNT(*) FROM dbo.FeeConfig UNION ALL
SELECT N'14. BankLoanPackage',            COUNT(*) FROM dbo.BankLoanPackage UNION ALL
SELECT N'15. LeadRequest',                COUNT(*) FROM dbo.LeadRequest UNION ALL
SELECT N'16. NewsArticle',                COUNT(*) FROM dbo.NewsArticle UNION ALL
SELECT N'17. AuditLog',                   COUNT(*) FROM dbo.AuditLog UNION ALL
SELECT N'18. NotificationOutbox',         COUNT(*) FROM dbo.NotificationOutbox;
GO
