/* ============================================================================
   AUTOLUX VIỆT NAM — CƠ SỞ DỮ LIỆU SQL SERVER (PRODUCTION-GRADE 3NF)
   Tệp: 01_schema.sql
   Tương thích: Microsoft SQL Server 2017 / 2019 / 2022
   Cấu trúc:
     - Phần I: 12 bảng thực thể cốt lõi chuẩn 3NF theo đặc tả ERD.
     - Phần II: 6 bảng mở rộng vận hành thực tế (FeeConfig, BankLoanPackage,
                LeadRequest, NewsArticle, AuditLog, NotificationOutbox).
     - Phần III: Indexes tối ưu hiệu năng & Stored Procedures nghiệp vụ
                (Two-step Pessimistic Locking 15p -> 48h, Idempotent IPN,
                 Auto-release Cron, Conflict Check).
   ============================================================================ */

SET NOCOUNT ON;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'AutoLuxDB')
BEGIN
    CREATE DATABASE AutoLuxDB;
END
GO

USE AutoLuxDB;
GO

/* ----------------------------------------------------------------------------
   Dọn dẹp đối tượng cũ theo thứ tự phụ thuộc FK
   ---------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_ConfirmCarDepositIPN', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_ConfirmCarDepositIPN;
IF OBJECT_ID(N'dbo.sp_InitiateCarDepositSoftHold', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_InitiateCarDepositSoftHold;
IF OBJECT_ID(N'dbo.sp_ReserveCarDepositWithLock', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_ReserveCarDepositWithLock;
IF OBJECT_ID(N'dbo.sp_ReleaseExpiredDepositHolds', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_ReleaseExpiredDepositHolds;
IF OBJECT_ID(N'dbo.sp_CheckTestDriveConflict', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_CheckTestDriveConflict;
GO

IF OBJECT_ID(N'dbo.NotificationOutbox', N'U') IS NOT NULL DROP TABLE dbo.NotificationOutbox;
IF OBJECT_ID(N'dbo.AuditLog', N'U') IS NOT NULL DROP TABLE dbo.AuditLog;
IF OBJECT_ID(N'dbo.NewsArticle', N'U') IS NOT NULL DROP TABLE dbo.NewsArticle;
IF OBJECT_ID(N'dbo.LeadRequest', N'U') IS NOT NULL DROP TABLE dbo.LeadRequest;
IF OBJECT_ID(N'dbo.BankLoanPackage', N'U') IS NOT NULL DROP TABLE dbo.BankLoanPackage;
IF OBJECT_ID(N'dbo.FeeConfig', N'U') IS NOT NULL DROP TABLE dbo.FeeConfig;
IF OBJECT_ID(N'dbo.TradeInRequest', N'U') IS NOT NULL DROP TABLE dbo.TradeInRequest;
IF OBJECT_ID(N'dbo.CarDepositOrder', N'U') IS NOT NULL DROP TABLE dbo.CarDepositOrder;
IF OBJECT_ID(N'dbo.TestDriveBooking', N'U') IS NOT NULL DROP TABLE dbo.TestDriveBooking;
IF OBJECT_ID(N'dbo.Customer', N'U') IS NOT NULL DROP TABLE dbo.Customer;
IF OBJECT_ID(N'dbo.Staff_User', N'U') IS NOT NULL DROP TABLE dbo.Staff_User;
IF OBJECT_ID(N'dbo.CarInventory', N'U') IS NOT NULL DROP TABLE dbo.CarInventory;
IF OBJECT_ID(N'dbo.CarColor_Media', N'U') IS NOT NULL DROP TABLE dbo.CarColor_Media;
IF OBJECT_ID(N'dbo.CarSpecification', N'U') IS NOT NULL DROP TABLE dbo.CarSpecification;
IF OBJECT_ID(N'dbo.CarVariant', N'U') IS NOT NULL DROP TABLE dbo.CarVariant;
IF OBJECT_ID(N'dbo.CarModel', N'U') IS NOT NULL DROP TABLE dbo.CarModel;
IF OBJECT_ID(N'dbo.Showroom', N'U') IS NOT NULL DROP TABLE dbo.Showroom;
IF OBJECT_ID(N'dbo.Brand', N'U') IS NOT NULL DROP TABLE dbo.Brand;
GO

/* ============================================================================
   PHẦN I — 12 BẢNG THỰC THỂ CỐT LÕI (CHUẨN HÓA 3NF)
   ============================================================================ */

-- 1. BRAND — Hãng xe
CREATE TABLE dbo.Brand (
    MaHang      INT IDENTITY(1,1)   NOT NULL,
    TenHang     NVARCHAR(100)       NOT NULL,
    Logo        NVARCHAR(500)       NULL,
    QuocGia     NVARCHAR(100)       NOT NULL,
    MoTa        NVARCHAR(1000)      NULL,
    CONSTRAINT PK_Brand PRIMARY KEY CLUSTERED (MaHang),
    CONSTRAINT UQ_Brand_TenHang UNIQUE (TenHang)
);
GO

-- 2. SHOWROOM — Chi nhánh / Đại lý
CREATE TABLE dbo.Showroom (
    MaShowroom      INT IDENTITY(1,1)   NOT NULL,
    TenShowroom     NVARCHAR(150)       NOT NULL,
    DiaChi          NVARCHAR(300)       NOT NULL,
    TinhThanh       NVARCHAR(100)       NOT NULL,
    Hotline         VARCHAR(20)         NOT NULL,
    Email           NVARCHAR(150)       NOT NULL,
    ToaDoGPS        VARCHAR(60)         NOT NULL,
    GioMoCua        NVARCHAR(80)        NOT NULL CONSTRAINT DF_Showroom_GioMoCua DEFAULT (N'08:00 - 20:00 (Thứ 2 - CN)'),
    KhuVucBienSo    TINYINT             NOT NULL CONSTRAINT DF_Showroom_KhuVuc DEFAULT (1),
    CONSTRAINT PK_Showroom PRIMARY KEY CLUSTERED (MaShowroom),
    CONSTRAINT CK_Showroom_KhuVuc CHECK (KhuVucBienSo IN (1, 2, 3))
);
GO

-- 3. CARMODEL — Dòng xe theo phân khúc
CREATE TABLE dbo.CarModel (
    MaDongXe    INT IDENTITY(1,1)   NOT NULL,
    TenDongXe   NVARCHAR(120)       NOT NULL,
    MaHang      INT                 NOT NULL,
    PhanKhuc    NVARCHAR(50)        NOT NULL,
    NamSX       SMALLINT            NOT NULL,
    CONSTRAINT PK_CarModel PRIMARY KEY CLUSTERED (MaDongXe),
    CONSTRAINT FK_CarModel_Brand FOREIGN KEY (MaHang) REFERENCES dbo.Brand(MaHang),
    CONSTRAINT CK_CarModel_PhanKhuc CHECK (PhanKhuc IN (N'Sedan', N'SUV', N'MPV', N'Bán tải', N'Xe điện', N'Crossover', N'Hatchback')),
    CONSTRAINT CK_CarModel_NamSX CHECK (NamSX BETWEEN 2015 AND 2035)
);
GO

-- 4. CARVARIANT — Phiên bản xe, SEO Slug & Bảng giá (GiaKM = số tiền giảm trực tiếp)
CREATE TABLE dbo.CarVariant (
    MaPhienBan      INT IDENTITY(1,1)   NOT NULL,
    MaDongXe        INT                 NOT NULL,
    TenPhienBan     NVARCHAR(150)       NOT NULL,
    Slug            VARCHAR(180)        NOT NULL,
    GiaNiemYet      DECIMAL(18,0)       NOT NULL,
    GiaKM           DECIMAL(18,0)       NOT NULL CONSTRAINT DF_CarVariant_GiaKM DEFAULT (0),
    HopSo           NVARCHAR(80)        NOT NULL,
    NhienLieu       NVARCHAR(50)        NOT NULL,
    SoCho           TINYINT             NOT NULL,
    TrangThai       NVARCHAR(50)        NOT NULL CONSTRAINT DF_CarVariant_TrangThai DEFAULT (N'Còn hàng'),
    MoTaNgan        NVARCHAR(500)       NULL,
    VideoReviewUrl  NVARCHAR(500)       NULL,
    LuotXem         INT                 NOT NULL CONSTRAINT DF_CarVariant_LuotXem DEFAULT (0),
    CONSTRAINT PK_CarVariant PRIMARY KEY CLUSTERED (MaPhienBan),
    CONSTRAINT UQ_CarVariant_Slug UNIQUE (Slug),
    CONSTRAINT FK_CarVariant_CarModel FOREIGN KEY (MaDongXe) REFERENCES dbo.CarModel(MaDongXe),
    CONSTRAINT CK_CarVariant_Gia CHECK (GiaNiemYet > 0 AND GiaKM >= 0 AND GiaKM < GiaNiemYet),
    CONSTRAINT CK_CarVariant_NhienLieu CHECK (NhienLieu IN (N'Xăng', N'Dầu', N'Hybrid', N'Điện')),
    CONSTRAINT CK_CarVariant_SoCho CHECK (SoCho BETWEEN 2 AND 16),
    CONSTRAINT CK_CarVariant_TrangThai CHECK (TrangThai IN (N'Còn hàng', N'Đặt trước', N'Hết hàng'))
);
GO

-- 5. CARSPECIFICATION — Thông số kỹ thuật đa tầng (1:1 với CarVariant)
CREATE TABLE dbo.CarSpecification (
    MaTSKT              INT IDENTITY(1,1)   NOT NULL,
    MaPhienBan          INT                 NOT NULL,
    KichThuoc           NVARCHAR(100)       NOT NULL,
    ChieuDaiCoSo        NVARCHAR(50)        NOT NULL,
    KhoangSangGam       NVARCHAR(50)        NOT NULL,
    DongCo              NVARCHAR(200)       NOT NULL,
    CongSuat            NVARCHAR(120)       NOT NULL,
    MomenXoan           NVARCHAR(120)       NOT NULL,
    TieuHaoNhienLieu    NVARCHAR(150)       NOT NULL,
    AnToanADAS          NVARCHAR(1000)      NOT NULL,
    TienNghi            NVARCHAR(1000)      NOT NULL,
    CONSTRAINT PK_CarSpecification PRIMARY KEY CLUSTERED (MaTSKT),
    CONSTRAINT UQ_CarSpecification_Variant UNIQUE (MaPhienBan),
    CONSTRAINT FK_CarSpecification_CarVariant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan)
);
GO

-- 6. CARCOLOR_MEDIA — Màu sơn ngoại/nội thất & Media 360 độ
CREATE TABLE dbo.CarColor_Media (
    MaMau           INT IDENTITY(1,1)   NOT NULL,
    MaPhienBan      INT                 NOT NULL,
    TenMau          NVARCHAR(80)        NOT NULL,
    MaHex           CHAR(7)             NOT NULL,
    AnhNgoaiThat    NVARCHAR(500)       NOT NULL,
    AnhNoiThat      NVARCHAR(500)       NULL,
    Link360         NVARCHAR(500)       NULL,
    CONSTRAINT PK_CarColor_Media PRIMARY KEY CLUSTERED (MaMau),
    CONSTRAINT FK_CarColorMedia_CarVariant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT CK_CarColorMedia_Hex CHECK (MaHex LIKE '#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]')
);
GO

-- 7. CARINVENTORY — Kho xe thực tế theo VIN/Số máy (Hỗ trợ cả xe mới & xe cũ bảo hành)
CREATE TABLE dbo.CarInventory (
    MaXeKho         INT IDENTITY(1,1)   NOT NULL,
    MaPhienBan      INT                 NOT NULL,
    MaMau           INT                 NOT NULL,
    SoKhungVIN      VARCHAR(30)         NOT NULL,
    SoMay           VARCHAR(30)         NOT NULL,
    MaShowroom      INT                 NOT NULL,
    TinhTrangXe     NVARCHAR(50)        NOT NULL CONSTRAINT DF_CarInventory_TinhTrang DEFAULT (N'Sẵn sàng tại showroom'),
    HanGiuCho       DATETIME2(0)        NULL,      -- 15p (Soft Hold) hoặc 48h (Hard Hold)
    LaXeCu          BIT                 NOT NULL CONSTRAINT DF_CarInventory_LaXeCu DEFAULT (0),
    SoKmDaDi        INT                 NULL,      -- Dành cho xe đã qua sử dụng bảo hành
    NamDangKy       SMALLINT            NULL,
    GiaXeCu         DECIMAL(18,0)       NULL,
    LichSuBaoDuong  NVARCHAR(500)       NULL,
    UpdatedAt       DATETIME2(0)        NOT NULL CONSTRAINT DF_CarInventory_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_CarInventory PRIMARY KEY CLUSTERED (MaXeKho),
    CONSTRAINT UQ_CarInventory_VIN UNIQUE (SoKhungVIN),
    CONSTRAINT UQ_CarInventory_SoMay UNIQUE (SoMay),
    CONSTRAINT FK_CarInventory_Variant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT FK_CarInventory_Color FOREIGN KEY (MaMau) REFERENCES dbo.CarColor_Media(MaMau),
    CONSTRAINT FK_CarInventory_Showroom FOREIGN KEY (MaShowroom) REFERENCES dbo.Showroom(MaShowroom),
    CONSTRAINT CK_CarInventory_TinhTrang CHECK (
        TinhTrangXe IN (
            N'Sẵn sàng tại showroom',
            N'Đang về cảng',
            N'Xe lái thử',
            N'Đang chờ thanh toán',
            N'Đã giữ chỗ trong 48h',
            N'Đã có khách cọc',
            N'Đã giao'
        )
    )
);
GO

-- 8. STAFF_USER — Nhân sự Showroom & Phân quyền RBAC
CREATE TABLE dbo.Staff_User (
    MaNV                INT IDENTITY(1,1)   NOT NULL,
    HoTen               NVARCHAR(120)       NOT NULL,
    Email               NVARCHAR(150)       NOT NULL,
    SoDienThoai         VARCHAR(20)         NOT NULL,
    MaShowroom          INT                 NOT NULL,
    ChucVu              NVARCHAR(100)       NOT NULL,
    VaiTro              VARCHAR(20)         NOT NULL,
    MatKhauHash         NVARCHAR(255)       NOT NULL,
    RefreshTokenHash    NVARCHAR(255)       NULL,
    TrangThaiHoatDong   BIT                 NOT NULL CONSTRAINT DF_Staff_Active DEFAULT (1),
    NgayTao             DATETIME2(0)        NOT NULL CONSTRAINT DF_Staff_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Staff_User PRIMARY KEY CLUSTERED (MaNV),
    CONSTRAINT UQ_Staff_Email UNIQUE (Email),
    CONSTRAINT FK_Staff_Showroom FOREIGN KEY (MaShowroom) REFERENCES dbo.Showroom(MaShowroom),
    CONSTRAINT CK_Staff_VaiTro CHECK (VaiTro IN ('Admin', 'Sales', 'Coordinator', 'Accountant'))
);
GO

-- 9. CUSTOMER — Khách hàng (Hỗ trợ Guest Lead + NĐ 13/2023/NĐ-CP Consent)
CREATE TABLE dbo.Customer (
    MaKH                INT IDENTITY(1,1)   NOT NULL,
    HoTen               NVARCHAR(120)       NOT NULL,
    SoDienThoai         VARCHAR(20)         NOT NULL,
    Email               NVARCHAR(150)       NULL,
    DiaChi              NVARCHAR(300)       NULL,
    SoCCCD              VARCHAR(20)         NULL,
    NgayTao             DATETIME2(0)        NOT NULL CONSTRAINT DF_Customer_NgayTao DEFAULT (SYSDATETIME()),
    MatKhauHash         NVARCHAR(255)       NULL,
    RefreshTokenHash    NVARCHAR(255)       NULL,
    OAuthProvider       VARCHAR(20)         NULL,
    XeYeuThich          NVARCHAR(500)       NULL,
    MaNVPhuTrach        INT                 NULL,
    TrangThaiLead       NVARCHAR(50)        NOT NULL CONSTRAINT DF_Customer_LeadStatus DEFAULT (N'Mới tiếp nhận'),
    XeQuanTam           INT                 NULL,
    GhiChuTuVan         NVARCHAR(1000)      NULL,
    DongYDuLieuCaNhan   BIT                 NOT NULL CONSTRAINT DF_Customer_Consent DEFAULT (1),
    ThoiDiemDongY       DATETIME2(0)        NULL,
    CONSTRAINT PK_Customer PRIMARY KEY CLUSTERED (MaKH),
    CONSTRAINT UQ_Customer_SDT UNIQUE (SoDienThoai),
    CONSTRAINT FK_Customer_Staff FOREIGN KEY (MaNVPhuTrach) REFERENCES dbo.Staff_User(MaNV),
    CONSTRAINT FK_Customer_XeQuanTam FOREIGN KEY (XeQuanTam) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT CK_Customer_LeadStatus CHECK (
        TrangThaiLead IN (N'Mới tiếp nhận', N'Đang tư vấn', N'Đã hẹn lái thử', N'Đã đặt cọc', N'Đã mua xe', N'Ngừng quan tâm')
    )
);
GO

-- 10. TESTDRIVEBOOKING — Lịch hẹn lái thử (Ảnh GPLX lưu private, không public)
CREATE TABLE dbo.TestDriveBooking (
    MaLichHen   INT IDENTITY(1,1)   NOT NULL,
    MaKH        INT                 NOT NULL,
    MaPhienBan  INT                 NOT NULL,
    MaShowroom  INT                 NOT NULL,
    HinhThuc    NVARCHAR(50)        NOT NULL,
    DiaChiHen   NVARCHAR(300)       NULL,
    NgayGioHen  DATETIME2(0)        NOT NULL,
    AnhGPLX     NVARCHAR(500)       NULL,      -- Tên tệp trong private storage (truy cập qua API có xác thực quyền)
    TrangThai   NVARCHAR(50)        NOT NULL CONSTRAINT DF_TestDrive_TrangThai DEFAULT (N'Chờ duyệt'),
    MaNV        INT                 NULL,
    MaXeLaiThu  INT                 NULL,
    MaHenQR     VARCHAR(40)         NOT NULL,
    GhiChu      NVARCHAR(500)       NULL,
    NgayTao     DATETIME2(0)        NOT NULL CONSTRAINT DF_TestDrive_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_TestDriveBooking PRIMARY KEY CLUSTERED (MaLichHen),
    CONSTRAINT UQ_TestDrive_MaHenQR UNIQUE (MaHenQR),
    CONSTRAINT FK_TestDrive_Customer FOREIGN KEY (MaKH) REFERENCES dbo.Customer(MaKH),
    CONSTRAINT FK_TestDrive_Variant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT FK_TestDrive_Showroom FOREIGN KEY (MaShowroom) REFERENCES dbo.Showroom(MaShowroom),
    CONSTRAINT FK_TestDrive_Staff FOREIGN KEY (MaNV) REFERENCES dbo.Staff_User(MaNV),
    CONSTRAINT FK_TestDrive_Inventory FOREIGN KEY (MaXeLaiThu) REFERENCES dbo.CarInventory(MaXeKho),
    CONSTRAINT CK_TestDrive_HinhThuc CHECK (HinhThuc IN (N'Tại Showroom', N'Tại nhà')),
    CONSTRAINT CK_TestDrive_TrangThai CHECK (TrangThai IN (N'Chờ duyệt', N'Đã xếp xe & NV', N'Đã lái thử', N'Khách hủy'))
);
GO

-- 11. CARDEPOSITORDER — Đơn đặt cọc giữ xe (Two-step Soft Hold 15p -> Hard Hold 48h + Idempotency IPN)
CREATE TABLE dbo.CarDepositOrder (
    MaDonCoc        INT IDENTITY(1,1)   NOT NULL,
    MaKH            INT                 NOT NULL,
    MaPhienBan      INT                 NOT NULL,
    MaMau           INT                 NOT NULL,
    MaShowroom      INT                 NOT NULL,
    MaXeKho         INT                 NULL,
    SoTienCoc       DECIMAL(18,0)       NOT NULL,
    NgayCoc         DATETIME2(0)        NOT NULL CONSTRAINT DF_Deposit_NgayCoc DEFAULT (SYSDATETIME()),
    HanGiuCho       DATETIME2(0)        NULL,
    PhuongThucTT    NVARCHAR(50)        NOT NULL,
    MaGiaoDich      VARCHAR(80)         NOT NULL,
    IdempotencyKey  VARCHAR(80)         NULL,
    IPNVerifiedAt   DATETIME2(0)        NULL,
    IPNSignature    VARCHAR(256)        NULL,
    TrangThai       NVARCHAR(60)        NOT NULL CONSTRAINT DF_Deposit_TrangThai DEFAULT (N'Chờ thanh toán'),
    NguoiXacNhan    INT                 NULL,
    MaNVHoTro       INT                 NULL,
    GhiChu          NVARCHAR(500)       NULL,
    CONSTRAINT PK_CarDepositOrder PRIMARY KEY CLUSTERED (MaDonCoc),
    CONSTRAINT UQ_Deposit_MaGiaoDich UNIQUE (MaGiaoDich),
    CONSTRAINT FK_Deposit_Customer FOREIGN KEY (MaKH) REFERENCES dbo.Customer(MaKH),
    CONSTRAINT FK_Deposit_Variant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT FK_Deposit_Color FOREIGN KEY (MaMau) REFERENCES dbo.CarColor_Media(MaMau),
    CONSTRAINT FK_Deposit_Showroom FOREIGN KEY (MaShowroom) REFERENCES dbo.Showroom(MaShowroom),
    CONSTRAINT FK_Deposit_Inventory FOREIGN KEY (MaXeKho) REFERENCES dbo.CarInventory(MaXeKho),
    CONSTRAINT FK_Deposit_Accountant FOREIGN KEY (NguoiXacNhan) REFERENCES dbo.Staff_User(MaNV),
    CONSTRAINT FK_Deposit_Sales FOREIGN KEY (MaNVHoTro) REFERENCES dbo.Staff_User(MaNV),
    CONSTRAINT CK_Deposit_SoTien CHECK (SoTienCoc BETWEEN 10000000 AND 20000000),
    CONSTRAINT CK_Deposit_PhuongThuc CHECK (PhuongThucTT IN (N'VNPay', N'MoMo', N'VietQR', N'Thẻ ngân hàng')),
    CONSTRAINT CK_Deposit_TrangThai CHECK (
        TrangThai IN (
            N'Chờ thanh toán',
            N'Đã thanh toán cọc',
            N'Đã xác nhận tiền cọc',
            N'Đã làm thủ tục hợp đồng mua bán',
            N'Đã bàn giao xe',
            N'Đã hoàn cọc/Hủy'
        )
    )
);
GO

CREATE UNIQUE NONCLUSTERED INDEX UQ_Deposit_IdempotencyKey
    ON dbo.CarDepositOrder (IdempotencyKey)
    WHERE IdempotencyKey IS NOT NULL;
GO

-- 12. TRADEINREQUEST — Hồ sơ Định giá & Thu cũ đổi mới
CREATE TABLE dbo.TradeInRequest (
    MaYeuCau                INT IDENTITY(1,1)   NOT NULL,
    MaKH                    INT                 NOT NULL,
    HangXeCu                NVARCHAR(80)        NOT NULL,
    DongXeCu                NVARCHAR(120)       NOT NULL,
    NamSX                   SMALLINT            NOT NULL,
    SoKmODO                 INT                 NOT NULL,
    BienSo                  VARCHAR(20)         NOT NULL,
    ChuSoHuu                NVARCHAR(30)        NOT NULL CONSTRAINT DF_TradeIn_ChuSoHuu DEFAULT (N'Cá nhân'),
    TinhTrang               NVARCHAR(500)       NOT NULL,
    CamKetKhongDamDung      BIT                 NOT NULL CONSTRAINT DF_TradeIn_KhongDamDung DEFAULT (1),
    CamKetKhongNgapNuoc     BIT                 NOT NULL CONSTRAINT DF_TradeIn_KhongNgapNuoc DEFAULT (1),
    AnhXe                   NVARCHAR(MAX)       NOT NULL,
    GiaMongMuon             DECIMAL(18,0)       NULL,
    GiaDinhGia              DECIMAL(18,0)       NULL,
    XeMuonDoi               INT                 NULL,
    MucTroGia               DECIMAL(18,0)       NOT NULL CONSTRAINT DF_TradeIn_TroGia DEFAULT (15000000),
    TrangThai               NVARCHAR(50)        NOT NULL CONSTRAINT DF_TradeIn_TrangThai DEFAULT (N'Chờ thẩm định'),
    MaNVThamDinh            INT                 NULL,
    NgayTao                 DATETIME2(0)        NOT NULL CONSTRAINT DF_TradeIn_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_TradeInRequest PRIMARY KEY CLUSTERED (MaYeuCau),
    CONSTRAINT FK_TradeIn_Customer FOREIGN KEY (MaKH) REFERENCES dbo.Customer(MaKH),
    CONSTRAINT FK_TradeIn_XeMuonDoi FOREIGN KEY (XeMuonDoi) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT FK_TradeIn_Staff FOREIGN KEY (MaNVThamDinh) REFERENCES dbo.Staff_User(MaNV),
    CONSTRAINT CK_TradeIn_NamSX CHECK (NamSX BETWEEN 2000 AND 2030),
    CONSTRAINT CK_TradeIn_ODO CHECK (SoKmODO >= 0),
    CONSTRAINT CK_TradeIn_ChuSoHuu CHECK (ChuSoHuu IN (N'Cá nhân', N'Công ty')),
    CONSTRAINT CK_TradeIn_TrangThai CHECK (
        TrangThai IN (N'Chờ thẩm định', N'Đang thẩm định', N'Đã báo giá sơ bộ', N'Đã chốt thu đổi', N'Từ chối/Hủy')
    )
);
GO

/* ============================================================================
   PHẦN II — 6 BẢNG MỞ RỘNG PRODUCTION READINESS
   ============================================================================ */

-- 13. FEECONFIG — Cấu hình động biểu phí lăn bánh theo Tỉnh/Thành (Admin quản trị)
CREATE TABLE dbo.FeeConfig (
    MaCauHinhPhi        INT IDENTITY(1,1)   NOT NULL,
    TinhThanh           NVARCHAR(100)       NOT NULL,
    KhuVucBienSo        TINYINT             NOT NULL, -- 1: HN/HCM, 2: KV II, 3: KV III
    TyLeTruocBa         DECIMAL(5,4)        NOT NULL, -- 0.1200 hoặc 0.1000
    TyLeTruocBaEV       DECIMAL(5,4)        NOT NULL CONSTRAINT DF_Fee_EV DEFAULT (0.0000),
    PhiBienSo           DECIMAL(18,0)       NOT NULL,
    PhiDangKiem         DECIMAL(18,0)       NOT NULL CONSTRAINT DF_Fee_DangKiem DEFAULT (90000),
    PhiDuongBoCaNhan    DECIMAL(18,0)       NOT NULL CONSTRAINT DF_Fee_DBCaNhan DEFAULT (1560000),
    PhiDuongBoDN        DECIMAL(18,0)       NOT NULL CONSTRAINT DF_Fee_DBDN DEFAULT (2160000),
    BHTNDS_Duoi6Cho     DECIMAL(18,0)       NOT NULL CONSTRAINT DF_Fee_BH5 DEFAULT (480700),
    BHTNDS_7Den8Cho     DECIMAL(18,0)       NOT NULL CONSTRAINT DF_Fee_BH7 DEFAULT (873400),
    TyLeBHVatChat       DECIMAL(5,4)        NOT NULL CONSTRAINT DF_Fee_BHVC DEFAULT (0.0130),
    UpdatedAt           DATETIME2(0)        NOT NULL CONSTRAINT DF_Fee_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_FeeConfig PRIMARY KEY CLUSTERED (MaCauHinhPhi),
    CONSTRAINT UQ_FeeConfig_TinhThanh UNIQUE (TinhThanh)
);
GO

-- 14. BANKLOANPACKAGE — Cấu hình động gói vay ngân hàng liên kết
CREATE TABLE dbo.BankLoanPackage (
    MaGoiVay            INT IDENTITY(1,1)   NOT NULL,
    TenNganHang         NVARCHAR(100)       NOT NULL,
    TenGoiVay           NVARCHAR(150)       NOT NULL,
    LaiSuatNamDau       DECIMAL(5,2)        NOT NULL, -- %/năm (vd 7.50)
    LaiSuatThaNoi       DECIMAL(5,2)        NOT NULL, -- %/năm (vd 10.50)
    TyLeVayToiDa        TINYINT             NOT NULL CONSTRAINT DF_Bank_MaxLTV DEFAULT (85),
    KyHanToiDaNam       TINYINT             NOT NULL CONSTRAINT DF_Bank_MaxTerm DEFAULT (8),
    TrangThaiHoatDong   BIT                 NOT NULL CONSTRAINT DF_Bank_Active DEFAULT (1),
    CONSTRAINT PK_BankLoanPackage PRIMARY KEY CLUSTERED (MaGoiVay)
);
GO

-- 15. LEADREQUEST — Yêu cầu nhận báo giá & Tư vấn chuyên sâu (FR10)
CREATE TABLE dbo.LeadRequest (
    MaLead          INT IDENTITY(1,1)   NOT NULL,
    MaKH            INT                 NOT NULL,
    MaPhienBan      INT                 NULL,
    MaShowroom      INT                 NULL,
    TinhThanh       NVARCHAR(100)       NULL,
    NguonLead       NVARCHAR(50)        NOT NULL CONSTRAINT DF_Lead_Nguon DEFAULT (N'Form Báo Giá'),
    NoiDungYeuCau   NVARCHAR(1000)      NULL,
    TrangThai       NVARCHAR(50)        NOT NULL CONSTRAINT DF_Lead_TrangThai DEFAULT (N'Mới tiếp nhận'),
    MaNVPhuTrach    INT                 NULL,
    NgayTao         DATETIME2(0)        NOT NULL CONSTRAINT DF_Lead_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_LeadRequest PRIMARY KEY CLUSTERED (MaLead),
    CONSTRAINT FK_Lead_Customer FOREIGN KEY (MaKH) REFERENCES dbo.Customer(MaKH),
    CONSTRAINT FK_Lead_Variant FOREIGN KEY (MaPhienBan) REFERENCES dbo.CarVariant(MaPhienBan),
    CONSTRAINT FK_Lead_Showroom FOREIGN KEY (MaShowroom) REFERENCES dbo.Showroom(MaShowroom),
    CONSTRAINT FK_Lead_Staff FOREIGN KEY (MaNVPhuTrach) REFERENCES dbo.Staff_User(MaNV)
);
GO

-- 16. NEWSARTICLE — Tin tức thị trường & Đánh giá xe (Trang chủ + SEO)
CREATE TABLE dbo.NewsArticle (
    MaBaiViet   INT IDENTITY(1,1)   NOT NULL,
    TieuDe      NVARCHAR(250)       NOT NULL,
    Slug        VARCHAR(220)        NOT NULL,
    DanhMuc     NVARCHAR(60)        NOT NULL, -- Đánh giá xe, Tin tức, Khuyến mãi, Tư vấn tài chính
    TomTat      NVARCHAR(500)       NOT NULL,
    NoiDung     NVARCHAR(MAX)       NOT NULL,
    AnhDaiDien  NVARCHAR(500)       NOT NULL,
    TacGia      NVARCHAR(100)       NOT NULL,
    LuotXem     INT                 NOT NULL CONSTRAINT DF_News_Views DEFAULT (0),
    NgayDang    DATETIME2(0)        NOT NULL CONSTRAINT DF_News_Date DEFAULT (SYSDATETIME()),
    TrangThai   NVARCHAR(30)        NOT NULL CONSTRAINT DF_News_Status DEFAULT (N'Đã xuất bản'),
    CONSTRAINT PK_NewsArticle PRIMARY KEY CLUSTERED (MaBaiViet),
    CONSTRAINT UQ_News_Slug UNIQUE (Slug)
);
GO

-- 17. AUDITLOG — Nhật ký truy vết thao tác nhạy cảm (Đổi giá, Cọc, VIN, Xác nhận tiền)
CREATE TABLE dbo.AuditLog (
    MaLog           BIGINT IDENTITY(1,1) NOT NULL,
    NguoiThucHien   NVARCHAR(120)        NOT NULL,
    VaiTro          VARCHAR(30)          NOT NULL,
    HanhDong        VARCHAR(80)          NOT NULL,
    BangTacDong     VARCHAR(60)          NOT NULL,
    MaBanGhi        VARCHAR(60)          NULL,
    DuLieuCu        NVARCHAR(MAX)        NULL,
    DuLieuMoi       NVARCHAR(MAX)        NULL,
    DiaChiIP        VARCHAR(60)          NULL,
    ThoiGian        DATETIME2(0)         NOT NULL CONSTRAINT DF_Audit_Time DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_AuditLog PRIMARY KEY CLUSTERED (MaLog)
);
GO

-- 18. NOTIFICATIONOUTBOX — Hàng đợi bất đồng bộ (Transactional Outbox cho SMS/Zalo ZNS/Email)
CREATE TABLE dbo.NotificationOutbox (
    MaThongBao  BIGINT IDENTITY(1,1) NOT NULL,
    Kenh        VARCHAR(20)          NOT NULL, -- SMS, ZALO_ZNS, EMAIL
    NguoiNhan   NVARCHAR(150)        NOT NULL,
    TieuDe      NVARCHAR(200)        NULL,
    NoiDung     NVARCHAR(2000)       NOT NULL,
    TrangThai   VARCHAR(20)          NOT NULL CONSTRAINT DF_Outbox_Status DEFAULT ('PENDING'),
    SoLanThu    TINYINT              NOT NULL CONSTRAINT DF_Outbox_Retry DEFAULT (0),
    LoiCuoi     NVARCHAR(500)        NULL,
    NgayTao     DATETIME2(0)         NOT NULL CONSTRAINT DF_Outbox_Created DEFAULT (SYSDATETIME()),
    NgayGui     DATETIME2(0)         NULL,
    CONSTRAINT PK_NotificationOutbox PRIMARY KEY CLUSTERED (MaThongBao),
    CONSTRAINT CK_Outbox_Kenh CHECK (Kenh IN ('SMS', 'ZALO_ZNS', 'EMAIL')),
    CONSTRAINT CK_Outbox_Status CHECK (TrangThai IN ('PENDING', 'SENT', 'FAILED'))
);
GO

/* ============================================================================
   PHẦN III — CHỈ MỤC TỐI ƯU HIỆU NĂNG & STORED PROCEDURES
   ============================================================================ */
CREATE NONCLUSTERED INDEX IX_CarModel_Hang_PhanKhuc ON dbo.CarModel (MaHang, PhanKhuc);
CREATE NONCLUSTERED INDEX IX_CarVariant_Filter ON dbo.CarVariant (MaDongXe, NhienLieu, SoCho, GiaNiemYet);
CREATE NONCLUSTERED INDEX IX_CarColorMedia_Variant ON dbo.CarColor_Media (MaPhienBan);
CREATE NONCLUSTERED INDEX IX_CarInventory_Lookup ON dbo.CarInventory (MaPhienBan, MaMau, MaShowroom, TinhTrangXe) INCLUDE (SoKhungVIN, HanGiuCho);
CREATE NONCLUSTERED INDEX IX_TestDrive_Slot ON dbo.TestDriveBooking (MaShowroom, MaPhienBan, NgayGioHen, TrangThai);
CREATE NONCLUSTERED INDEX IX_Deposit_Status_Date ON dbo.CarDepositOrder (TrangThai, NgayCoc DESC);
CREATE NONCLUSTERED INDEX IX_TradeIn_Status ON dbo.TradeInRequest (TrangThai, NgayTao DESC);
CREATE NONCLUSTERED INDEX IX_Lead_Staff_Status ON dbo.LeadRequest (MaNVPhuTrach, TrangThai, NgayTao DESC);
CREATE NONCLUSTERED INDEX IX_AuditLog_Time ON dbo.AuditLog (ThoiGian DESC, BangTacDong);
CREATE NONCLUSTERED INDEX IX_Outbox_Pending ON dbo.NotificationOutbox (TrangThai, NgayTao) WHERE TrangThai = 'PENDING';
GO

/* 1. Giải phóng tự động xe hết hạn Soft Hold (15 phút) và Hard Hold (48 giờ) */
CREATE PROCEDURE dbo.sp_ReleaseExpiredDepositHolds
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @ReleasedCount INT = 0;

    BEGIN TRANSACTION;

    -- Hủy các đơn chờ thanh toán đã quá 15 phút
    UPDATE dbo.CarDepositOrder
    SET TrangThai = N'Đã hoàn cọc/Hủy',
        GhiChu = ISNULL(GhiChu + N' | ', N'') + N'Tự động hủy do quá hạn thanh toán 15 phút.'
    WHERE TrangThai = N'Chờ thanh toán'
      AND HanGiuCho IS NOT NULL
      AND HanGiuCho < SYSDATETIME();

    -- Giải phóng xe trong kho đã hết hạn Soft Hold (15p) hoặc Hard Hold (48h)
    UPDATE dbo.CarInventory
    SET TinhTrangXe = N'Sẵn sàng tại showroom',
        HanGiuCho = NULL,
        UpdatedAt = SYSDATETIME()
    WHERE TinhTrangXe IN (N'Đang chờ thanh toán', N'Đã giữ chỗ trong 48h')
      AND HanGiuCho IS NOT NULL
      AND HanGiuCho < SYSDATETIME();

    SET @ReleasedCount = @@ROWCOUNT;

    IF @ReleasedCount > 0
    BEGIN
        INSERT INTO dbo.AuditLog (NguoiThucHien, VaiTro, HanhDong, BangTacDong, DuLieuMoi)
        VALUES (N'SYSTEM_CRON', 'SYSTEM', 'RELEASE_EXPIRED_HOLDS', 'CarInventory',
                N'{"releasedCount":' + CAST(@ReleasedCount AS NVARCHAR(20)) + N'}');
    END;

    COMMIT TRANSACTION;

    SELECT @ReleasedCount AS ReleasedCount;
END;
GO

/* 2. BƯỚC 1 ĐẶT CỌC (Two-step Reservation): Soft Hold 15 phút bằng Pessimistic Locking */
CREATE PROCEDURE dbo.sp_InitiateCarDepositSoftHold
    @MaKH           INT,
    @MaPhienBan     INT,
    @MaMau          INT,
    @MaShowroom     INT,
    @SoTienCoc      DECIMAL(18,0),
    @PhuongThucTT   NVARCHAR(50),
    @MaGiaoDich     VARCHAR(80),
    @IdempotencyKey VARCHAR(80) = NULL,
    @MaNVHoTro      INT = NULL,
    @GhiChu         NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @MaXeKho INT;
    DECLARE @SoKhungVIN VARCHAR(30);
    DECLARE @SoftHoldUntil DATETIME2(0) = DATEADD(MINUTE, 15, SYSDATETIME());
    DECLARE @MaDonCoc INT;

    -- Idempotency: nếu key đã tồn tại thì trả về đơn hiện hữu
    IF @IdempotencyKey IS NOT NULL AND EXISTS (SELECT 1 FROM dbo.CarDepositOrder WHERE IdempotencyKey = @IdempotencyKey)
    BEGIN
        SELECT TOP 1
            d.MaDonCoc, d.MaXeKho, i.SoKhungVIN, d.HanGiuCho, d.MaGiaoDich, d.TrangThai, i.TinhTrangXe
        FROM dbo.CarDepositOrder d
        LEFT JOIN dbo.CarInventory i ON i.MaXeKho = d.MaXeKho
        WHERE d.IdempotencyKey = @IdempotencyKey;
        RETURN;
    END;

    BEGIN TRY
        SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
        BEGIN TRANSACTION;

        -- Dọn xe hết hạn giữ chỗ trước khi khóa
        UPDATE dbo.CarInventory WITH (UPDLOCK, HOLDLOCK)
        SET TinhTrangXe = N'Sẵn sàng tại showroom',
            HanGiuCho = NULL,
            UpdatedAt = SYSDATETIME()
        WHERE TinhTrangXe IN (N'Đang chờ thanh toán', N'Đã giữ chỗ trong 48h')
          AND HanGiuCho IS NOT NULL
          AND HanGiuCho < SYSDATETIME();

        SELECT TOP 1
            @MaXeKho = MaXeKho,
            @SoKhungVIN = SoKhungVIN
        FROM dbo.CarInventory WITH (UPDLOCK, HOLDLOCK, ROWLOCK)
        WHERE MaPhienBan = @MaPhienBan
          AND MaMau = @MaMau
          AND MaShowroom = @MaShowroom
          AND TinhTrangXe = N'Sẵn sàng tại showroom'
        ORDER BY MaXeKho ASC;

        IF @MaXeKho IS NULL
        BEGIN
            ROLLBACK TRANSACTION;
            RAISERROR(N'Hiện không còn xe sẵn sàng giao với phiên bản và màu sắc này tại showroom đã chọn.', 16, 1);
            RETURN;
        END;

        UPDATE dbo.CarInventory
        SET TinhTrangXe = N'Đang chờ thanh toán',
            HanGiuCho = @SoftHoldUntil,
            UpdatedAt = SYSDATETIME()
        WHERE MaXeKho = @MaXeKho;

        INSERT INTO dbo.CarDepositOrder (
            MaKH, MaPhienBan, MaMau, MaShowroom, MaXeKho,
            SoTienCoc, NgayCoc, HanGiuCho, PhuongThucTT,
            MaGiaoDich, IdempotencyKey, TrangThai, MaNVHoTro, GhiChu
        )
        VALUES (
            @MaKH, @MaPhienBan, @MaMau, @MaShowroom, @MaXeKho,
            @SoTienCoc, SYSDATETIME(), @SoftHoldUntil, @PhuongThucTT,
            @MaGiaoDich, @IdempotencyKey, N'Chờ thanh toán', @MaNVHoTro, @GhiChu
        );

        SET @MaDonCoc = SCOPE_IDENTITY();

        INSERT INTO dbo.AuditLog (NguoiThucHien, VaiTro, HanhDong, BangTacDong, MaBanGhi, DuLieuMoi)
        VALUES (N'KH_' + CAST(@MaKH AS NVARCHAR(20)), 'Customer', 'DEPOSIT_SOFT_HOLD_15M', 'CarDepositOrder',
                CAST(@MaDonCoc AS VARCHAR(60)), N'{"VIN":"' + @SoKhungVIN + N'","softHoldMinutes":15}');

        COMMIT TRANSACTION;

        SELECT
            @MaDonCoc AS MaDonCoc,
            @MaXeKho AS MaXeKho,
            @SoKhungVIN AS SoKhungVIN,
            @SoftHoldUntil AS HanGiuCho,
            @MaGiaoDich AS MaGiaoDich,
            N'Chờ thanh toán' AS TrangThai,
            N'Đang chờ thanh toán' AS TinhTrangXe;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 3. BƯỚC 2 ĐẶT CỌC: Xác nhận Webhook IPN hợp lệ (Idempotent) -> Hard Hold 48h + Outbox */
CREATE PROCEDURE dbo.sp_ConfirmCarDepositIPN
    @MaGiaoDich     VARCHAR(80),
    @IPNSignature   VARCHAR(256)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @MaDonCoc INT, @MaXeKho INT, @MaKH INT, @TrangThai NVARCHAR(60);
    DECLARE @SoDienThoai VARCHAR(20), @SoKhungVIN VARCHAR(30);
    DECLARE @HardHoldUntil DATETIME2(0) = DATEADD(HOUR, 48, SYSDATETIME());

    BEGIN TRY
        SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
        BEGIN TRANSACTION;

        SELECT
            @MaDonCoc = MaDonCoc,
            @MaXeKho = MaXeKho,
            @MaKH = MaKH,
            @TrangThai = TrangThai
        FROM dbo.CarDepositOrder WITH (UPDLOCK, HOLDLOCK)
        WHERE MaGiaoDich = @MaGiaoDich;

        IF @MaDonCoc IS NULL
        BEGIN
            ROLLBACK TRANSACTION;
            RAISERROR(N'Không tìm thấy giao dịch đặt cọc tương ứng.', 16, 1);
            RETURN;
        END;

        -- Idempotent: nếu IPN đã xác nhận trước đó thì trả thành công luôn
        IF @TrangThai <> N'Chờ thanh toán'
        BEGIN
            SELECT @SoKhungVIN = SoKhungVIN FROM dbo.CarInventory WHERE MaXeKho = @MaXeKho;
            COMMIT TRANSACTION;
            SELECT @MaDonCoc AS MaDonCoc, @MaXeKho AS MaXeKho, @SoKhungVIN AS SoKhungVIN,
                   @TrangThai AS TrangThai, CAST(1 AS BIT) AS AlreadyProcessed;
            RETURN;
        END;

        UPDATE dbo.CarInventory
        SET TinhTrangXe = N'Đã giữ chỗ trong 48h',
            HanGiuCho = @HardHoldUntil,
            UpdatedAt = SYSDATETIME()
        WHERE MaXeKho = @MaXeKho;

        SELECT @SoKhungVIN = SoKhungVIN FROM dbo.CarInventory WHERE MaXeKho = @MaXeKho;
        SELECT @SoDienThoai = SoDienThoai FROM dbo.Customer WHERE MaKH = @MaKH;

        UPDATE dbo.CarDepositOrder
        SET TrangThai = N'Đã thanh toán cọc',
            HanGiuCho = @HardHoldUntil,
            IPNVerifiedAt = SYSDATETIME(),
            IPNSignature = @IPNSignature
        WHERE MaDonCoc = @MaDonCoc;

        UPDATE dbo.Customer
        SET TrangThaiLead = N'Đã đặt cọc'
        WHERE MaKH = @MaKH;

        INSERT INTO dbo.AuditLog (NguoiThucHien, VaiTro, HanhDong, BangTacDong, MaBanGhi, DuLieuMoi)
        VALUES (N'PAYMENT_IPN', 'SYSTEM', 'DEPOSIT_IPN_CONFIRMED_48H', 'CarDepositOrder',
                CAST(@MaDonCoc AS VARCHAR(60)), N'{"VIN":"' + ISNULL(@SoKhungVIN,'') + N'","holdHours":48}');

        INSERT INTO dbo.NotificationOutbox (Kenh, NguoiNhan, TieuDe, NoiDung)
        VALUES ('ZALO_ZNS', @SoDienThoai, N'Xác nhận đặt cọc AutoLux',
                N'AutoLux xác nhận đơn cọc #' + CAST(@MaDonCoc AS NVARCHAR(20)) + N' (VIN ' + ISNULL(@SoKhungVIN, N'') + N'). Xe được giữ chỗ 48 giờ.');

        COMMIT TRANSACTION;

        SELECT @MaDonCoc AS MaDonCoc, @MaXeKho AS MaXeKho, @SoKhungVIN AS SoKhungVIN,
               @HardHoldUntil AS HanGiuCho, N'Đã thanh toán cọc' AS TrangThai,
               N'Đã giữ chỗ trong 48h' AS TinhTrangXe, CAST(0 AS BIT) AS AlreadyProcessed;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 4. Đặt cọc 1 bước trực tiếp (tương thích gọi nhanh với Pessimistic Locking) */
CREATE PROCEDURE dbo.sp_ReserveCarDepositWithLock
    @MaKH           INT,
    @MaPhienBan     INT,
    @MaMau          INT,
    @MaShowroom     INT,
    @SoTienCoc      DECIMAL(18,0),
    @PhuongThucTT   NVARCHAR(50),
    @MaGiaoDich     VARCHAR(80),
    @MaNVHoTro      INT = NULL,
    @GhiChu         NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    EXEC dbo.sp_InitiateCarDepositSoftHold
        @MaKH = @MaKH, @MaPhienBan = @MaPhienBan, @MaMau = @MaMau,
        @MaShowroom = @MaShowroom, @SoTienCoc = @SoTienCoc,
        @PhuongThucTT = @PhuongThucTT, @MaGiaoDich = @MaGiaoDich,
        @IdempotencyKey = @MaGiaoDich, @MaNVHoTro = @MaNVHoTro, @GhiChu = @GhiChu;

    EXEC dbo.sp_ConfirmCarDepositIPN
        @MaGiaoDich = @MaGiaoDich, @IPNSignature = 'DIRECT_VERIFIED';
END;
GO

/* 5. Kiểm tra xung đột lịch lái thử theo showroom & phiên bản trong khung 90 phút */
CREATE PROCEDURE dbo.sp_CheckTestDriveConflict
    @MaShowroom INT,
    @MaPhienBan INT,
    @NgayGioHen DATETIME2(0)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @TotalDemoCars INT;
    DECLARE @BookedCount INT;

    SELECT @TotalDemoCars = COUNT(*)
    FROM dbo.CarInventory
    WHERE MaShowroom = @MaShowroom
      AND MaPhienBan = @MaPhienBan
      AND TinhTrangXe = N'Xe lái thử';

    IF @TotalDemoCars = 0 SET @TotalDemoCars = 1;

    SELECT @BookedCount = COUNT(*)
    FROM dbo.TestDriveBooking
    WHERE MaShowroom = @MaShowroom
      AND MaPhienBan = @MaPhienBan
      AND TrangThai <> N'Khách hủy'
      AND ABS(DATEDIFF(MINUTE, NgayGioHen, @NgayGioHen)) < 90;

    SELECT
        CASE WHEN @BookedCount >= @TotalDemoCars THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS IsConflict,
        @BookedCount AS BookedCount,
        @TotalDemoCars AS TotalDemoCars,
        DATEADD(MINUTE, 90, @NgayGioHen) AS SuggestedNextSlot;
END;
GO

PRINT N'Khởi tạo thành công 12 bảng cốt lõi + 6 bảng vận hành Production và 5 Stored Procedures cho AutoLuxDB!';
GO
