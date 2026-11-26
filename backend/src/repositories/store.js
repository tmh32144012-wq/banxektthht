import { getDbMode, getPool, sql } from '../config/db.js';
import { createInitialMemoryState } from '../data/memorySeed.js';

let mem = createInitialMemoryState();

// Async Pessimistic Mutex mô phỏng SERIALIZABLE + UPDLOCK/HOLDLOCK của SQL Server trong Memory Mode
let lockChain = Promise.resolve();
function withInventoryLock(fn) {
  const next = lockChain.then(() => fn());
  lockChain = next.catch(() => {});
  return next;
}

export function resetMemoryStore() {
  mem = createInitialMemoryState();
  lockChain = Promise.resolve();
}

function nextId(arr, key) {
  return arr.reduce((m, item) => Math.max(m, Number(item[key]) || 0), 0) + 1;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function enrichVariantMemory(v) {
  const model = mem.CarModel.find((m) => m.MaDongXe === v.MaDongXe);
  const brand = model ? mem.Brand.find((b) => b.MaHang === model.MaHang) : null;
  const spec = mem.CarSpecification.find((s) => s.MaPhienBan === v.MaPhienBan) || null;
  const colors = mem.CarColor_Media.filter((c) => c.MaPhienBan === v.MaPhienBan);
  const inventory = mem.CarInventory.filter((i) => i.MaPhienBan === v.MaPhienBan);
  const readyNew = inventory.filter((i) => !i.LaXeCu && i.TinhTrangXe === 'Sẵn sàng tại showroom');
  const readyUsed = inventory.filter((i) => i.LaXeCu && i.TinhTrangXe === 'Sẵn sàng tại showroom');

  return {
    ...v,
    GiaSauKM: v.GiaNiemYet - v.GiaKM,
    TenDongXe: model?.TenDongXe || '',
    PhanKhuc: model?.PhanKhuc || '',
    NamSX: model?.NamSX || 2026,
    MaHang: brand?.MaHang || null,
    TenHang: brand?.TenHang || '',
    LogoHang: brand?.Logo || '',
    QuocGiaHang: brand?.QuocGia || '',
    ThongSo: spec,
    MauSac: colors,
    AnhDaiDien: colors[0]?.AnhNgoaiThat || '',
    TonKhoSanSang: readyNew.length,
    TonKhoXeCu: readyUsed.length,
    CoXeCu: readyUsed.length > 0,
    XeCuList: readyUsed
  };
}

export function buildCarJsonLd(car, baseUrl = 'https://mucardi.vn') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: `${car.TenHang} ${car.TenPhienBan} ${car.NamSX}`,
    brand: { '@type': 'Brand', name: car.TenHang },
    model: car.TenDongXe,
    vehicleModelDate: String(car.NamSX),
    bodyType: car.PhanKhuc,
    fuelType: car.NhienLieu,
    vehicleTransmission: car.HopSo,
    seatingCapacity: car.SoCho,
    image: car.MauSac?.map((c) => c.AnhNgoaiThat) || [car.AnhDaiDien],
    description: car.MoTaNgan,
    url: `${baseUrl}/xe/${car.Slug}`,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'VND',
      price: car.GiaSauKM,
      availability:
        car.TonKhoSanSang > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
      seller: { '@type': 'AutoDealer', name: 'MUCARDI Việt Nam' }
    }
  };
}

/* ============================================================================
   AUDIT LOG & OUTBOX HELPERS
   ============================================================================ */
export async function logAudit({
  nguoiThucHien,
  vaiTro,
  hanhDong,
  bangTacDong,
  maBanGhi = null,
  duLieuCu = null,
  duLieuMoi = null,
  diaChiIP = null
}) {
  const oldStr = duLieuCu ? JSON.stringify(duLieuCu) : null;
  const newStr = duLieuMoi ? JSON.stringify(duLieuMoi) : null;

  if (getDbMode() === 'mssql') {
    const req = getPool().request();
    req.input('NguoiThucHien', sql.NVarChar(120), nguoiThucHien);
    req.input('VaiTro', sql.VarChar(30), vaiTro);
    req.input('HanhDong', sql.VarChar(80), hanhDong);
    req.input('BangTacDong', sql.VarChar(60), bangTacDong);
    req.input('MaBanGhi', sql.VarChar(60), maBanGhi ? String(maBanGhi) : null);
    req.input('DuLieuCu', sql.NVarChar(sql.MAX), oldStr);
    req.input('DuLieuMoi', sql.NVarChar(sql.MAX), newStr);
    req.input('DiaChiIP', sql.VarChar(60), diaChiIP);
    await req.query(`
      INSERT INTO dbo.AuditLog (NguoiThucHien, VaiTro, HanhDong, BangTacDong, MaBanGhi, DuLieuCu, DuLieuMoi, DiaChiIP)
      VALUES (@NguoiThucHien, @VaiTro, @HanhDong, @BangTacDong, @MaBanGhi, @DuLieuCu, @DuLieuMoi, @DiaChiIP)
    `);
    return;
  }

  mem.AuditLog.unshift({
    MaLog: nextId(mem.AuditLog, 'MaLog'),
    NguoiThucHien: nguoiThucHien,
    VaiTro: vaiTro,
    HanhDong: hanhDong,
    BangTacDong: bangTacDong,
    MaBanGhi: maBanGhi ? String(maBanGhi) : null,
    DuLieuCu: oldStr,
    DuLieuMoi: newStr,
    DiaChiIP: diaChiIP,
    ThoiGian: new Date().toISOString()
  });
}

export async function enqueueNotification({ kenh, nguoiNhan, tieuDe, noiDung }) {
  if (getDbMode() === 'mssql') {
    const req = getPool().request();
    req.input('Kenh', sql.VarChar(20), kenh);
    req.input('NguoiNhan', sql.NVarChar(150), nguoiNhan);
    req.input('TieuDe', sql.NVarChar(200), tieuDe || null);
    req.input('NoiDung', sql.NVarChar(2000), noiDung);
    await req.query(`
      INSERT INTO dbo.NotificationOutbox (Kenh, NguoiNhan, TieuDe, NoiDung)
      VALUES (@Kenh, @NguoiNhan, @TieuDe, @NoiDung)
    `);
    return;
  }

  mem.NotificationOutbox.unshift({
    MaThongBao: nextId(mem.NotificationOutbox, 'MaThongBao'),
    Kenh: kenh,
    NguoiNhan: nguoiNhan,
    TieuDe: tieuDe || null,
    NoiDung: noiDung,
    TrangThai: 'PENDING',
    SoLanThu: 0,
    LoiCuoi: null,
    NgayTao: new Date().toISOString(),
    NgayGui: null
  });
}

export async function processOutboxQueue() {
  if (getDbMode() === 'mssql') {
    const result = await getPool()
      .request()
      .query(`
        UPDATE dbo.NotificationOutbox
        SET TrangThai = 'SENT', SoLanThu = SoLanThu + 1, NgayGui = SYSDATETIME()
        WHERE TrangThai = 'PENDING';
        SELECT @@ROWCOUNT AS SentCount;
      `);
    return result.recordset[0]?.SentCount || 0;
  }

  let sent = 0;
  for (const item of mem.NotificationOutbox) {
    if (item.TrangThai === 'PENDING') {
      item.TrangThai = 'SENT';
      item.SoLanThu += 1;
      item.NgayGui = new Date().toISOString();
      sent += 1;
    }
  }
  return sent;
}

/* ============================================================================
   CATALOG, SHOWROOMS, NEWS, FEES & BANKS
   ============================================================================ */
export async function getBrands() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query('SELECT * FROM dbo.Brand ORDER BY MaHang');
    return res.recordset;
  }
  return [...mem.Brand];
}

export async function getShowrooms({ lat, lng } = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query('SELECT * FROM dbo.Showroom ORDER BY MaShowroom');
    rows = res.recordset;
  } else {
    rows = mem.Showroom.map((s) => ({ ...s }));
  }

  if (lat !== undefined && lng !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
    const uLat = Number(lat);
    const uLng = Number(lng);
    rows = rows
      .map((s) => {
        const [sLat, sLng] = String(s.ToaDoGPS || '0,0').split(',').map(Number);
        return { ...s, KhoangCachKm: haversineKm(uLat, uLng, sLat, sLng) };
      })
      .sort((a, b) => a.KhoangCachKm - b.KhoangCachKm);
  }
  return rows;
}

export async function getCars(filters = {}) {
  let enriched;
  if (getDbMode() === 'mssql') {
    const pool = getPool();
    const [variantsRes, specsRes, colorsRes, invRes] = await Promise.all([
      pool.request().query(`
        SELECT v.*, m.TenDongXe, m.PhanKhuc, m.NamSX, b.MaHang, b.TenHang, b.Logo AS LogoHang, b.QuocGia AS QuocGiaHang
        FROM dbo.CarVariant v
        JOIN dbo.CarModel m ON m.MaDongXe = v.MaDongXe
        JOIN dbo.Brand b ON b.MaHang = m.MaHang
        ORDER BY v.MaPhienBan
      `),
      pool.request().query('SELECT * FROM dbo.CarSpecification'),
      pool.request().query('SELECT * FROM dbo.CarColor_Media ORDER BY MaMau'),
      pool.request().query('SELECT * FROM dbo.CarInventory')
    ]);
    enriched = variantsRes.recordset.map((v) => {
      const spec = specsRes.recordset.find((s) => s.MaPhienBan === v.MaPhienBan) || null;
      const colors = colorsRes.recordset.filter((c) => c.MaPhienBan === v.MaPhienBan);
      const inv = invRes.recordset.filter((i) => i.MaPhienBan === v.MaPhienBan);
      const readyNew = inv.filter((i) => !i.LaXeCu && i.TinhTrangXe === 'Sẵn sàng tại showroom');
      const readyUsed = inv.filter((i) => i.LaXeCu && i.TinhTrangXe === 'Sẵn sàng tại showroom');
      return {
        ...v,
        GiaSauKM: Number(v.GiaNiemYet) - Number(v.GiaKM),
        ThongSo: spec,
        MauSac: colors,
        AnhDaiDien: colors[0]?.AnhNgoaiThat || '',
        TonKhoSanSang: readyNew.length,
        TonKhoXeCu: readyUsed.length,
        CoXeCu: readyUsed.length > 0,
        XeCuList: readyUsed
      };
    });
  } else {
    enriched = mem.CarVariant.map(enrichVariantMemory);
  }

  return enriched.filter((c) => {
    if (filters.brand && filters.brand !== 'all') {
      const bVal = String(filters.brand).toLowerCase();
      if (String(c.MaHang) !== bVal && c.TenHang.toLowerCase() !== bVal) return false;
    }
    if (filters.segment && filters.segment !== 'all') {
      if (c.PhanKhuc.toLowerCase() !== String(filters.segment).toLowerCase()) return false;
    }
    if (filters.fuel && filters.fuel !== 'all') {
      if (c.NhienLieu.toLowerCase() !== String(filters.fuel).toLowerCase()) return false;
    }
    if (filters.transmission && filters.transmission !== 'all') {
      if (!c.HopSo.toLowerCase().includes(String(filters.transmission).toLowerCase())) return false;
    }
    if (filters.seats && filters.seats !== 'all') {
      if (Number(c.SoCho) !== Number(filters.seats)) return false;
    }
    if (filters.minPrice && c.GiaNiemYet < Number(filters.minPrice)) return false;
    if (filters.maxPrice && c.GiaNiemYet > Number(filters.maxPrice)) return false;
    if (filters.condition === 'used' && !c.CoXeCu) return false;
    if (filters.q) {
      const q = String(filters.q).toLowerCase().trim();
      const hay = `${c.TenHang} ${c.TenDongXe} ${c.TenPhienBan} ${c.PhanKhuc} ${c.NhienLieu} ${c.HopSo}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getCarDetail(idOrSlug, { incrementViews = false } = {}) {
  const cars = await getCars();
  const car = cars.find(
    (c) => String(c.MaPhienBan) === String(idOrSlug) || c.Slug === String(idOrSlug)
  );
  if (!car) return null;

  if (incrementViews) {
    if (getDbMode() === 'mssql') {
      await getPool()
        .request()
        .input('Id', sql.Int, car.MaPhienBan)
        .query('UPDATE dbo.CarVariant SET LuotXem = LuotXem + 1 WHERE MaPhienBan = @Id');
    } else {
      const target = mem.CarVariant.find((v) => v.MaPhienBan === car.MaPhienBan);
      if (target) target.LuotXem += 1;
    }
    car.LuotXem += 1;
  }

  // Kèm các phiên bản khác cùng dòng xe & tồn kho theo showroom
  const siblingVariants = cars
    .filter((x) => x.MaDongXe === car.MaDongXe)
    .map((x) => ({
      MaPhienBan: x.MaPhienBan,
      TenPhienBan: x.TenPhienBan,
      Slug: x.Slug,
      GiaNiemYet: x.GiaNiemYet,
      GiaKM: x.GiaKM,
      GiaSauKM: x.GiaSauKM
    }));

  const allInv = await getInventory({ maPhienBan: car.MaPhienBan });
  return {
    ...car,
    PhienBanCungDong: siblingVariants,
    KhoTheoShowroom: allInv,
    jsonLd: buildCarJsonLd(car)
  };
}

export async function getFeeConfigs() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query('SELECT * FROM dbo.FeeConfig ORDER BY KhuVucBienSo, MaCauHinhPhi');
    return res.recordset;
  }
  return mem.FeeConfig.map((f) => ({ ...f }));
}

export async function getFeeConfigByProvince(tinhThanh) {
  const configs = await getFeeConfigs();
  if (!tinhThanh) return configs[0];
  const exact = configs.find((c) => c.TinhThanh.toLowerCase() === String(tinhThanh).toLowerCase());
  return exact || configs[configs.length - 1];
}

export async function updateFeeConfig(id, data, actor) {
  if (getDbMode() === 'mssql') {
    const req = getPool().request();
    req.input('Id', sql.Int, id);
    req.input('TyLeTruocBa', sql.Decimal(5, 4), data.TyLeTruocBa);
    req.input('TyLeTruocBaEV', sql.Decimal(5, 4), data.TyLeTruocBaEV ?? 0);
    req.input('PhiBienSo', sql.Decimal(18, 0), data.PhiBienSo);
    await req.query(`
      UPDATE dbo.FeeConfig
      SET TyLeTruocBa = @TyLeTruocBa, TyLeTruocBaEV = @TyLeTruocBaEV, PhiBienSo = @PhiBienSo, UpdatedAt = SYSDATETIME()
      WHERE MaCauHinhPhi = @Id
    `);
  } else {
    const item = mem.FeeConfig.find((f) => f.MaCauHinhPhi === Number(id));
    if (!item) return null;
    const before = { ...item };
    Object.assign(item, data);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'UPDATE_FEE_CONFIG',
      bangTacDong: 'FeeConfig',
      maBanGhi: id,
      duLieuCu: before,
      duLieuMoi: item
    });
    return item;
  }
  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'UPDATE_FEE_CONFIG',
    bangTacDong: 'FeeConfig',
    maBanGhi: id,
    duLieuMoi: data
  });
  return (await getFeeConfigs()).find((f) => f.MaCauHinhPhi === Number(id));
}

export async function getBankLoanPackages() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query('SELECT * FROM dbo.BankLoanPackage WHERE TrangThaiHoatDong = 1 ORDER BY MaGoiVay');
    return res.recordset;
  }
  return mem.BankLoanPackage.filter((b) => b.TrangThaiHoatDong).map((b) => ({ ...b }));
}

export async function getNewsArticles() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query("SELECT * FROM dbo.NewsArticle WHERE TrangThai = N'Đã xuất bản' ORDER BY NgayDang DESC");
    return res.recordset;
  }
  return mem.NewsArticle.filter((a) => a.TrangThai === 'Đã xuất bản');
}

/* ============================================================================
   AUTH & CUSTOMER / STAFF USERS
   ============================================================================ */
export async function findStaffByEmail(email) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('Email', sql.NVarChar(150), email)
      .query('SELECT * FROM dbo.Staff_User WHERE Email = @Email');
    return res.recordset[0] || null;
  }
  return mem.Staff_User.find((s) => s.Email.toLowerCase() === String(email).toLowerCase()) || null;
}

export async function findStaffById(id) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('Id', sql.Int, id)
      .query('SELECT * FROM dbo.Staff_User WHERE MaNV = @Id');
    return res.recordset[0] || null;
  }
  return mem.Staff_User.find((s) => s.MaNV === Number(id)) || null;
}

export async function findCustomerByPhoneOrEmail(identifier) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('Ident', sql.NVarChar(150), identifier)
      .query('SELECT * FROM dbo.Customer WHERE SoDienThoai = @Ident OR Email = @Ident');
    return res.recordset[0] || null;
  }
  return (
    mem.Customer.find(
      (c) =>
        c.SoDienThoai === identifier ||
        (c.Email && c.Email.toLowerCase() === String(identifier).toLowerCase())
    ) || null
  );
}

export async function findCustomerById(id) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('Id', sql.Int, id)
      .query('SELECT * FROM dbo.Customer WHERE MaKH = @Id');
    return res.recordset[0] || null;
  }
  return mem.Customer.find((c) => c.MaKH === Number(id)) || null;
}

export async function upsertGuestCustomer({
  hoTen,
  soDienThoai,
  email = null,
  diaChi = null,
  soCCCD = null,
  xeQuanTam = null,
  dongYDuLieuCaNhan = true
}) {
  const existing = await findCustomerByPhoneOrEmail(soDienThoai);
  if (existing) {
    if (getDbMode() === 'mssql') {
      await getPool()
        .request()
        .input('MaKH', sql.Int, existing.MaKH)
        .input('HoTen', sql.NVarChar(120), hoTen || existing.HoTen)
        .input('Email', sql.NVarChar(150), email || existing.Email)
        .input('DiaChi', sql.NVarChar(300), diaChi || existing.DiaChi)
        .input('XeQuanTam', sql.Int, xeQuanTam || existing.XeQuanTam)
        .query(`
          UPDATE dbo.Customer
          SET HoTen = @HoTen, Email = @Email, DiaChi = @DiaChi, XeQuanTam = @XeQuanTam
          WHERE MaKH = @MaKH
        `);
      return findCustomerById(existing.MaKH);
    }
    existing.HoTen = hoTen || existing.HoTen;
    if (email) existing.Email = email;
    if (diaChi) existing.DiaChi = diaChi;
    if (xeQuanTam) existing.XeQuanTam = xeQuanTam;
    return existing;
  }

  // Phân bổ tự động Sales theo khu vực
  const defaultSalesId = 2;
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('HoTen', sql.NVarChar(120), hoTen)
      .input('SoDienThoai', sql.VarChar(20), soDienThoai)
      .input('Email', sql.NVarChar(150), email)
      .input('DiaChi', sql.NVarChar(300), diaChi)
      .input('SoCCCD', sql.VarChar(20), soCCCD)
      .input('XeQuanTam', sql.Int, xeQuanTam)
      .input('MaNVPhuTrach', sql.Int, defaultSalesId)
      .input('DongY', sql.Bit, dongYDuLieuCaNhan ? 1 : 0)
      .query(`
        INSERT INTO dbo.Customer (HoTen, SoDienThoai, Email, DiaChi, SoCCCD, XeQuanTam, MaNVPhuTrach, DongYDuLieuCaNhan, ThoiDiemDongY)
        OUTPUT INSERTED.*
        VALUES (@HoTen, @SoDienThoai, @Email, @DiaChi, @SoCCCD, @XeQuanTam, @MaNVPhuTrach, @DongY, SYSDATETIME())
      `);
    return res.recordset[0];
  }

  const created = {
    MaKH: nextId(mem.Customer, 'MaKH'),
    HoTen: hoTen,
    SoDienThoai: soDienThoai,
    Email: email,
    DiaChi: diaChi,
    SoCCCD: soCCCD,
    NgayTao: new Date().toISOString(),
    MatKhauHash: null,
    RefreshTokenHash: null,
    OAuthProvider: null,
    XeYeuThich: [],
    MaNVPhuTrach: defaultSalesId,
    TrangThaiLead: 'Mới tiếp nhận',
    XeQuanTam: xeQuanTam,
    GhiChuTuVan: null,
    DongYDuLieuCaNhan: Boolean(dongYDuLieuCaNhan),
    ThoiDiemDongY: new Date().toISOString()
  };
  mem.Customer.push(created);
  return created;
}

export async function createRegisteredCustomer({ hoTen, soDienThoai, email, matKhauHash, diaChi = null }) {
  const existing = await findCustomerByPhoneOrEmail(soDienThoai);
  if (existing && existing.MatKhauHash) {
    throw new Error('Số điện thoại này đã có tài khoản. Vui lòng đăng nhập.');
  }

  if (existing) {
    if (getDbMode() === 'mssql') {
      await getPool()
        .request()
        .input('MaKH', sql.Int, existing.MaKH)
        .input('HoTen', sql.NVarChar(120), hoTen)
        .input('Email', sql.NVarChar(150), email || existing.Email)
        .input('MatKhauHash', sql.NVarChar(255), matKhauHash)
        .query(`
          UPDATE dbo.Customer
          SET HoTen = @HoTen, Email = @Email, MatKhauHash = @MatKhauHash, OAuthProvider = 'Local'
          WHERE MaKH = @MaKH
        `);
      return findCustomerById(existing.MaKH);
    }
    existing.HoTen = hoTen;
    existing.Email = email || existing.Email;
    existing.MatKhauHash = matKhauHash;
    existing.OAuthProvider = 'Local';
    return existing;
  }

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('HoTen', sql.NVarChar(120), hoTen)
      .input('SoDienThoai', sql.VarChar(20), soDienThoai)
      .input('Email', sql.NVarChar(150), email)
      .input('DiaChi', sql.NVarChar(300), diaChi)
      .input('MatKhauHash', sql.NVarChar(255), matKhauHash)
      .query(`
        INSERT INTO dbo.Customer (HoTen, SoDienThoai, Email, DiaChi, MatKhauHash, OAuthProvider, XeYeuThich, DongYDuLieuCaNhan, ThoiDiemDongY)
        OUTPUT INSERTED.*
        VALUES (@HoTen, @SoDienThoai, @Email, @DiaChi, @MatKhauHash, 'Local', '[]', 1, SYSDATETIME())
      `);
    return res.recordset[0];
  }

  const created = {
    MaKH: nextId(mem.Customer, 'MaKH'),
    HoTen: hoTen,
    SoDienThoai: soDienThoai,
    Email: email,
    DiaChi: diaChi,
    SoCCCD: null,
    NgayTao: new Date().toISOString(),
    MatKhauHash: matKhauHash,
    RefreshTokenHash: null,
    OAuthProvider: 'Local',
    XeYeuThich: [],
    MaNVPhuTrach: 2,
    TrangThaiLead: 'Mới tiếp nhận',
    XeQuanTam: null,
    GhiChuTuVan: null,
    DongYDuLieuCaNhan: true,
    ThoiDiemDongY: new Date().toISOString()
  };
  mem.Customer.push(created);
  return created;
}

export async function saveRefreshTokenHash({ userType, id, hash }) {
  if (getDbMode() === 'mssql') {
    const table = userType === 'staff' ? 'dbo.Staff_User' : 'dbo.Customer';
    const key = userType === 'staff' ? 'MaNV' : 'MaKH';
    await getPool()
      .request()
      .input('Id', sql.Int, id)
      .input('Hash', sql.NVarChar(255), hash)
      .query(`UPDATE ${table} SET RefreshTokenHash = @Hash WHERE ${key} = @Id`);
    return;
  }
  const list = userType === 'staff' ? mem.Staff_User : mem.Customer;
  const key = userType === 'staff' ? 'MaNV' : 'MaKH';
  const row = list.find((u) => u[key] === Number(id));
  if (row) row.RefreshTokenHash = hash;
}

export async function toggleCustomerFavorite(maKH, maPhienBan) {
  const customer = await findCustomerById(maKH);
  if (!customer) return null;
  const current = Array.isArray(customer.XeYeuThich)
    ? [...customer.XeYeuThich]
    : JSON.parse(customer.XeYeuThich || '[]');
  const numId = Number(maPhienBan);
  const exists = current.includes(numId);
  const updated = exists ? current.filter((x) => x !== numId) : [...current, numId];

  if (getDbMode() === 'mssql') {
    await getPool()
      .request()
      .input('MaKH', sql.Int, maKH)
      .input('Fav', sql.NVarChar(500), JSON.stringify(updated))
      .query('UPDATE dbo.Customer SET XeYeuThich = @Fav WHERE MaKH = @MaKH');
  } else {
    customer.XeYeuThich = updated;
  }
  return updated;
}

export function getOtpStore() {
  return mem.OtpStore;
}

/* ============================================================================
   TEST DRIVE BOOKINGS (FR07 & FR13)
   ============================================================================ */
export async function checkTestDriveConflict({ maShowroom, maPhienBan, ngayGioHen }) {
  const requestedTime = new Date(ngayGioHen);

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaShowroom', sql.Int, maShowroom)
      .input('MaPhienBan', sql.Int, maPhienBan)
      .input('NgayGioHen', sql.DateTime2(0), requestedTime)
      .execute('dbo.sp_CheckTestDriveConflict');
    const row = res.recordset[0];
    return {
      isConflict: Boolean(row.IsConflict),
      bookedCount: row.BookedCount,
      totalDemoCars: row.TotalDemoCars,
      suggestedNextSlot: new Date(row.SuggestedNextSlot).toISOString()
    };
  }

  let totalDemoCars = mem.CarInventory.filter(
    (i) =>
      i.MaShowroom === Number(maShowroom) &&
      i.MaPhienBan === Number(maPhienBan) &&
      i.TinhTrangXe === 'Xe lái thử'
  ).length;
  if (totalDemoCars === 0) totalDemoCars = 1;

  const bookedCount = mem.TestDriveBooking.filter((b) => {
    if (b.MaShowroom !== Number(maShowroom)) return false;
    if (b.MaPhienBan !== Number(maPhienBan)) return false;
    if (b.TrangThai === 'Khách hủy') return false;
    const diffMin = Math.abs(new Date(b.NgayGioHen).getTime() - requestedTime.getTime()) / 60000;
    return diffMin < 90;
  }).length;

  return {
    isConflict: bookedCount >= totalDemoCars,
    bookedCount,
    totalDemoCars,
    suggestedNextSlot: new Date(requestedTime.getTime() + 90 * 60000).toISOString()
  };
}

export async function createTestDriveBooking(payload) {
  const maHenQR = `MC-TD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.floor(100 + Math.random() * 900))}`;

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaKH', sql.Int, payload.maKH)
      .input('MaPhienBan', sql.Int, payload.maPhienBan)
      .input('MaShowroom', sql.Int, payload.maShowroom)
      .input('HinhThuc', sql.NVarChar(50), payload.hinhThuc)
      .input('DiaChiHen', sql.NVarChar(300), payload.diaChiHen || null)
      .input('NgayGioHen', sql.DateTime2(0), new Date(payload.ngayGioHen))
      .input('AnhGPLX', sql.NVarChar(500), payload.anhGPLX || null)
      .input('MaNV', sql.Int, payload.maNV || null)
      .input('MaHenQR', sql.VarChar(40), maHenQR)
      .input('GhiChu', sql.NVarChar(500), payload.ghiChu || null)
      .query(`
        INSERT INTO dbo.TestDriveBooking (MaKH, MaPhienBan, MaShowroom, HinhThuc, DiaChiHen, NgayGioHen, AnhGPLX, TrangThai, MaNV, MaHenQR, GhiChu)
        OUTPUT INSERTED.*
        VALUES (@MaKH, @MaPhienBan, @MaShowroom, @HinhThuc, @DiaChiHen, @NgayGioHen, @AnhGPLX, N'Chờ duyệt', @MaNV, @MaHenQR, @GhiChu)
      `);
    return res.recordset[0];
  }

  const booking = {
    MaLichHen: nextId(mem.TestDriveBooking, 'MaLichHen'),
    MaKH: Number(payload.maKH),
    MaPhienBan: Number(payload.maPhienBan),
    MaShowroom: Number(payload.maShowroom),
    HinhThuc: payload.hinhThuc,
    DiaChiHen: payload.diaChiHen || null,
    NgayGioHen: new Date(payload.ngayGioHen).toISOString(),
    AnhGPLX: payload.anhGPLX || null,
    TrangThai: 'Chờ duyệt',
    MaNV: payload.maNV || null,
    MaXeLaiThu: null,
    MaHenQR: maHenQR,
    GhiChu: payload.ghiChu || null,
    NgayTao: new Date().toISOString()
  };
  mem.TestDriveBooking.unshift(booking);
  return booking;
}

export async function getTestDriveBookings(filter = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT t.*, c.HoTen AS TenKhachHang, c.SoDienThoai, v.TenPhienBan, s.TenShowroom,
             st.HoTen AS TenNhanVien, inv.SoKhungVIN AS VINXeLaiThu
      FROM dbo.TestDriveBooking t
      JOIN dbo.Customer c ON c.MaKH = t.MaKH
      JOIN dbo.CarVariant v ON v.MaPhienBan = t.MaPhienBan
      JOIN dbo.Showroom s ON s.MaShowroom = t.MaShowroom
      LEFT JOIN dbo.Staff_User st ON st.MaNV = t.MaNV
      LEFT JOIN dbo.CarInventory inv ON inv.MaXeKho = t.MaXeLaiThu
      ORDER BY t.NgayGioHen DESC
    `);
    rows = res.recordset;
  } else {
    rows = mem.TestDriveBooking.map((t) => {
      const c = mem.Customer.find((x) => x.MaKH === t.MaKH);
      const v = mem.CarVariant.find((x) => x.MaPhienBan === t.MaPhienBan);
      const s = mem.Showroom.find((x) => x.MaShowroom === t.MaShowroom);
      const st = mem.Staff_User.find((x) => x.MaNV === t.MaNV);
      const inv = mem.CarInventory.find((x) => x.MaXeKho === t.MaXeLaiThu);
      return {
        ...t,
        TenKhachHang: c?.HoTen || '',
        SoDienThoai: c?.SoDienThoai || '',
        TenPhienBan: v?.TenPhienBan || '',
        TenShowroom: s?.TenShowroom || '',
        TenNhanVien: st?.HoTen || null,
        VINXeLaiThu: inv?.SoKhungVIN || null
      };
    }).sort((a, b) => new Date(b.NgayGioHen) - new Date(a.NgayGioHen));
  }

  return rows.filter((r) => {
    if (filter.maKH && Number(r.MaKH) !== Number(filter.maKH)) return false;
    if (filter.maNV && Number(r.MaNV) !== Number(filter.maNV)) return false;
    if (filter.maShowroom && Number(r.MaShowroom) !== Number(filter.maShowroom)) return false;
    if (filter.trangThai && r.TrangThai !== filter.trangThai) return false;
    return true;
  });
}

export async function updateTestDriveBooking(id, patch, actor) {
  if (getDbMode() === 'mssql') {
    const req = getPool().request();
    req.input('Id', sql.Int, id);
    req.input('TrangThai', sql.NVarChar(50), patch.TrangThai);
    req.input('MaNV', sql.Int, patch.MaNV || null);
    req.input('MaXeLaiThu', sql.Int, patch.MaXeLaiThu || null);
    req.input('GhiChu', sql.NVarChar(500), patch.GhiChu || null);
    await req.query(`
      UPDATE dbo.TestDriveBooking
      SET TrangThai = COALESCE(@TrangThai, TrangThai),
          MaNV = COALESCE(@MaNV, MaNV),
          MaXeLaiThu = COALESCE(@MaXeLaiThu, MaXeLaiThu),
          GhiChu = COALESCE(@GhiChu, GhiChu)
      WHERE MaLichHen = @Id
    `);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'UPDATE_TEST_DRIVE',
      bangTacDong: 'TestDriveBooking',
      maBanGhi: id,
      duLieuMoi: patch
    });
    return (await getTestDriveBookings()).find((x) => x.MaLichHen === Number(id));
  }

  const target = mem.TestDriveBooking.find((t) => t.MaLichHen === Number(id));
  if (!target) return null;
  const before = { ...target };

  // Chống điều phối trùng cùng 1 xe lái thử vật lý (MaXeLaiThu) hoặc nhân viên Sales trong 90 phút
  if (patch.MaXeLaiThu || patch.MaNV) {
    const clash = mem.TestDriveBooking.find((other) => {
      if (other.MaLichHen === target.MaLichHen || other.TrangThai === 'Khách hủy') return false;
      const diff = Math.abs(new Date(other.NgayGioHen) - new Date(target.NgayGioHen)) / 60000;
      if (diff >= 90) return false;
      if (patch.MaXeLaiThu && other.MaXeLaiThu === Number(patch.MaXeLaiThu)) return true;
      if (patch.MaNV && other.MaNV === Number(patch.MaNV)) return true;
      return false;
    });
    if (clash) {
      throw new Error(`Xung đột lịch điều phối với lịch hẹn #${clash.MaLichHen} trong khung 90 phút.`);
    }
  }

  if (patch.TrangThai) target.TrangThai = patch.TrangThai;
  if (patch.MaNV !== undefined) target.MaNV = patch.MaNV ? Number(patch.MaNV) : null;
  if (patch.MaXeLaiThu !== undefined) target.MaXeLaiThu = patch.MaXeLaiThu ? Number(patch.MaXeLaiThu) : null;
  if (patch.GhiChu !== undefined) target.GhiChu = patch.GhiChu;

  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'UPDATE_TEST_DRIVE',
    bangTacDong: 'TestDriveBooking',
    maBanGhi: id,
    duLieuCu: before,
    duLieuMoi: target
  });

  return (await getTestDriveBookings()).find((x) => x.MaLichHen === Number(id));
}

/* ============================================================================
   DEPOSITS WITH TWO-STEP PESSIMISTIC LOCKING (SOFT HOLD 15m -> HARD HOLD 48h)
   ============================================================================ */
export async function releaseExpiredDepositHolds() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().execute('dbo.sp_ReleaseExpiredDepositHolds');
    return res.recordset[0]?.ReleasedCount || 0;
  }

  return withInventoryLock(async () => {
    const now = Date.now();
    let released = 0;

    for (const order of mem.CarDepositOrder) {
      if (order.TrangThai === 'Chờ thanh toán' && order.HanGiuCho && new Date(order.HanGiuCho).getTime() < now) {
        order.TrangThai = 'Đã hoàn cọc/Hủy';
        order.GhiChu = `${order.GhiChu ? `${order.GhiChu} | ` : ''}Tự động hủy do quá hạn thanh toán 15 phút.`;
      }
    }

    for (const inv of mem.CarInventory) {
      if (
        (inv.TinhTrangXe === 'Đang chờ thanh toán' || inv.TinhTrangXe === 'Đã giữ chỗ trong 48h') &&
        inv.HanGiuCho &&
        new Date(inv.HanGiuCho).getTime() < now
      ) {
        inv.TinhTrangXe = 'Sẵn sàng tại showroom';
        inv.HanGiuCho = null;
        released += 1;
      }
    }

    if (released > 0) {
      await logAudit({
        nguoiThucHien: 'SYSTEM_CRON',
        vaiTro: 'SYSTEM',
        hanhDong: 'RELEASE_EXPIRED_HOLDS',
        bangTacDong: 'CarInventory',
        duLieuMoi: { releasedCount: released }
      });
    }
    return released;
  });
}

export async function initiateCarDepositSoftHold(payload) {
  const maGiaoDich = payload.maGiaoDich || `AL${Math.floor(100 + Math.random() * 900)}`;

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaKH', sql.Int, payload.maKH)
      .input('MaPhienBan', sql.Int, payload.maPhienBan)
      .input('MaMau', sql.Int, payload.maMau)
      .input('MaShowroom', sql.Int, payload.maShowroom)
      .input('SoTienCoc', sql.Decimal(18, 0), payload.soTienCoc)
      .input('PhuongThucTT', sql.NVarChar(50), payload.phuongThucTT)
      .input('MaGiaoDich', sql.VarChar(80), maGiaoDich)
      .input('IdempotencyKey', sql.VarChar(80), payload.idempotencyKey || null)
      .input('MaNVHoTro', sql.Int, payload.maNVHoTro || null)
      .input('GhiChu', sql.NVarChar(500), payload.ghiChu || null)
      .execute('dbo.sp_InitiateCarDepositSoftHold');
    return res.recordset[0];
  }

  return withInventoryLock(async () => {
    // Idempotency Key check
    if (payload.idempotencyKey) {
      const existing = mem.CarDepositOrder.find((d) => d.IdempotencyKey === payload.idempotencyKey);
      if (existing) {
        const inv = mem.CarInventory.find((i) => i.MaXeKho === existing.MaXeKho);
        return {
          MaDonCoc: existing.MaDonCoc,
          MaXeKho: existing.MaXeKho,
          SoKhungVIN: inv?.SoKhungVIN || null,
          HanGiuCho: existing.HanGiuCho,
          MaGiaoDich: existing.MaGiaoDich,
          TrangThai: existing.TrangThai,
          TinhTrangXe: inv?.TinhTrangXe || null,
          ReplayedIdempotent: true
        };
      }
    }

    // Giải phóng xe hết hạn trước khi kiểm tra tồn kho
    const now = Date.now();
    for (const inv of mem.CarInventory) {
      if (
        (inv.TinhTrangXe === 'Đang chờ thanh toán' || inv.TinhTrangXe === 'Đã giữ chỗ trong 48h') &&
        inv.HanGiuCho &&
        new Date(inv.HanGiuCho).getTime() < now
      ) {
        inv.TinhTrangXe = 'Sẵn sàng tại showroom';
        inv.HanGiuCho = null;
      }
    }

    // Khóa đúng 1 xe vật lý sẵn sàng (Pessimistic Lock)
    const availableCar = mem.CarInventory.find(
      (i) =>
        i.MaPhienBan === Number(payload.maPhienBan) &&
        i.MaMau === Number(payload.maMau) &&
        i.MaShowroom === Number(payload.maShowroom) &&
        i.TinhTrangXe === 'Sẵn sàng tại showroom'
    );

    if (!availableCar) {
      const err = new Error('Hiện không còn xe sẵn sàng giao với phiên bản và màu sắc này tại showroom đã chọn.');
      err.statusCode = 409;
      throw err;
    }

    const softHoldUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    availableCar.TinhTrangXe = 'Đang chờ thanh toán';
    availableCar.HanGiuCho = softHoldUntil;

    const order = {
      MaDonCoc: nextId(mem.CarDepositOrder, 'MaDonCoc'),
      MaKH: Number(payload.maKH),
      MaPhienBan: Number(payload.maPhienBan),
      MaMau: Number(payload.maMau),
      MaShowroom: Number(payload.maShowroom),
      MaXeKho: availableCar.MaXeKho,
      SoTienCoc: Number(payload.soTienCoc),
      NgayCoc: new Date().toISOString(),
      HanGiuCho: softHoldUntil,
      PhuongThucTT: payload.phuongThucTT,
      MaGiaoDich: maGiaoDich,
      IdempotencyKey: payload.idempotencyKey || null,
      IPNVerifiedAt: null,
      IPNSignature: null,
      TrangThai: 'Chờ thanh toán',
      NguoiXacNhan: null,
      MaNVHoTro: payload.maNVHoTro || null,
      GhiChu: payload.ghiChu || null
    };
    mem.CarDepositOrder.unshift(order);

    await logAudit({
      nguoiThucHien: `KH_${payload.maKH}`,
      vaiTro: 'Customer',
      hanhDong: 'DEPOSIT_SOFT_HOLD_15M',
      bangTacDong: 'CarDepositOrder',
      maBanGhi: order.MaDonCoc,
      duLieuMoi: { VIN: availableCar.SoKhungVIN, softHoldMinutes: 15, maGiaoDich }
    });

    return {
      MaDonCoc: order.MaDonCoc,
      MaXeKho: availableCar.MaXeKho,
      SoKhungVIN: availableCar.SoKhungVIN,
      HanGiuCho: softHoldUntil,
      MaGiaoDich: maGiaoDich,
      TrangThai: order.TrangThai,
      TinhTrangXe: availableCar.TinhTrangXe
    };
  });
}

export async function confirmCarDepositIPN({ maGiaoDich, signature }) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaGiaoDich', sql.VarChar(80), maGiaoDich)
      .input('IPNSignature', sql.VarChar(256), signature)
      .execute('dbo.sp_ConfirmCarDepositIPN');
    return res.recordset[0];
  }

  return withInventoryLock(async () => {
    const order = mem.CarDepositOrder.find((d) => d.MaGiaoDich === maGiaoDich);
    if (!order) {
      const err = new Error('Không tìm thấy giao dịch đặt cọc tương ứng.');
      err.statusCode = 404;
      throw err;
    }

    const inv = mem.CarInventory.find((i) => i.MaXeKho === order.MaXeKho);

    // Idempotent IPN: nếu đã xác nhận trước đó thì không xử lý lặp
    if (order.TrangThai !== 'Chờ thanh toán') {
      return {
        MaDonCoc: order.MaDonCoc,
        MaXeKho: order.MaXeKho,
        SoKhungVIN: inv?.SoKhungVIN || null,
        HanGiuCho: order.HanGiuCho,
        TrangThai: order.TrangThai,
        TinhTrangXe: inv?.TinhTrangXe || null,
        AlreadyProcessed: true
      };
    }

    const hardHoldUntil = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    if (inv) {
      inv.TinhTrangXe = 'Đã giữ chỗ trong 48h';
      inv.HanGiuCho = hardHoldUntil;
    }

    order.TrangThai = 'Đã thanh toán cọc';
    order.HanGiuCho = hardHoldUntil;
    order.IPNVerifiedAt = new Date().toISOString();
    order.IPNSignature = signature;

    const customer = mem.Customer.find((c) => c.MaKH === order.MaKH);
    if (customer) customer.TrangThaiLead = 'Đã đặt cọc';

    await logAudit({
      nguoiThucHien: 'PAYMENT_IPN',
      vaiTro: 'SYSTEM',
      hanhDong: 'DEPOSIT_IPN_CONFIRMED_48H',
      bangTacDong: 'CarDepositOrder',
      maBanGhi: order.MaDonCoc,
      duLieuMoi: { VIN: inv?.SoKhungVIN, holdHours: 48 }
    });

    await enqueueNotification({
      kenh: 'ZALO_ZNS',
      nguoiNhan: customer?.SoDienThoai || '',
      tieuDe: 'Xác nhận đặt cọc MUCARDI',
      noiDung: `MUCARDI xác nhận đơn cọc #${order.MaDonCoc} (VIN ${inv?.SoKhungVIN || ''}). Xe được giữ chỗ 48 giờ.`
    });

    return {
      MaDonCoc: order.MaDonCoc,
      MaXeKho: order.MaXeKho,
      SoKhungVIN: inv?.SoKhungVIN || null,
      HanGiuCho: hardHoldUntil,
      TrangThai: order.TrangThai,
      TinhTrangXe: inv?.TinhTrangXe || 'Đã giữ chỗ trong 48h',
      AlreadyProcessed: false
    };
  });
}

export async function getDepositOrders(filter = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT d.*, c.HoTen AS TenKhachHang, c.SoDienThoai, v.TenPhienBan, m.TenMau, m.MaHex,
             s.TenShowroom, inv.SoKhungVIN, inv.TinhTrangXe,
             acc.HoTen AS TenKeToanXacNhan, sl.HoTen AS TenSalesHoTro
      FROM dbo.CarDepositOrder d
      JOIN dbo.Customer c ON c.MaKH = d.MaKH
      JOIN dbo.CarVariant v ON v.MaPhienBan = d.MaPhienBan
      JOIN dbo.CarColor_Media m ON m.MaMau = d.MaMau
      JOIN dbo.Showroom s ON s.MaShowroom = d.MaShowroom
      LEFT JOIN dbo.CarInventory inv ON inv.MaXeKho = d.MaXeKho
      LEFT JOIN dbo.Staff_User acc ON acc.MaNV = d.NguoiXacNhan
      LEFT JOIN dbo.Staff_User sl ON sl.MaNV = d.MaNVHoTro
      ORDER BY d.NgayCoc DESC
    `);
    rows = res.recordset;
  } else {
    rows = mem.CarDepositOrder.map((d) => {
      const c = mem.Customer.find((x) => x.MaKH === d.MaKH);
      const v = mem.CarVariant.find((x) => x.MaPhienBan === d.MaPhienBan);
      const m = mem.CarColor_Media.find((x) => x.MaMau === d.MaMau);
      const s = mem.Showroom.find((x) => x.MaShowroom === d.MaShowroom);
      const inv = mem.CarInventory.find((x) => x.MaXeKho === d.MaXeKho);
      const acc = mem.Staff_User.find((x) => x.MaNV === d.NguoiXacNhan);
      const sl = mem.Staff_User.find((x) => x.MaNV === d.MaNVHoTro);
      return {
        ...d,
        TenKhachHang: c?.HoTen || '',
        SoDienThoai: c?.SoDienThoai || '',
        TenPhienBan: v?.TenPhienBan || '',
        TenMau: m?.TenMau || '',
        MaHex: m?.MaHex || '#141414',
        TenShowroom: s?.TenShowroom || '',
        SoKhungVIN: inv?.SoKhungVIN || null,
        TinhTrangXe: inv?.TinhTrangXe || null,
        TenKeToanXacNhan: acc?.HoTen || null,
        TenSalesHoTro: sl?.HoTen || null
      };
    });
  }

  return rows.filter((r) => {
    if (filter.maKH && Number(r.MaKH) !== Number(filter.maKH)) return false;
    if (filter.trangThai && r.TrangThai !== filter.trangThai) return false;
    return true;
  });
}

export async function updateDepositOrderStatus(id, { trangThai, ghiChu }, actor) {
  if (getDbMode() === 'mssql') {
    const req = getPool().request();
    req.input('Id', sql.Int, id);
    req.input('TrangThai', sql.NVarChar(60), trangThai);
    req.input('GhiChu', sql.NVarChar(500), ghiChu || null);
    req.input('ActorId', sql.Int, actor.id);
    await req.query(`
      UPDATE dbo.CarDepositOrder
      SET TrangThai = @TrangThai,
          NguoiXacNhan = CASE WHEN @TrangThai = N'Đã xác nhận tiền cọc' THEN @ActorId ELSE NguoiXacNhan END,
          GhiChu = COALESCE(@GhiChu, GhiChu)
      WHERE MaDonCoc = @Id;

      -- Đồng bộ trạng thái xe trong kho CarInventory theo trạng thái đơn cọc
      IF @TrangThai = N'Đã xác nhận tiền cọc'
        UPDATE i SET i.TinhTrangXe = N'Đã có khách cọc', i.HanGiuCho = NULL, i.UpdatedAt = SYSDATETIME()
        FROM dbo.CarInventory i
        JOIN dbo.CarDepositOrder d ON d.MaXeKho = i.MaXeKho
        WHERE d.MaDonCoc = @Id;
      ELSE IF @TrangThai = N'Đã bàn giao xe'
        UPDATE i SET i.TinhTrangXe = N'Đã giao', i.HanGiuCho = NULL, i.UpdatedAt = SYSDATETIME()
        FROM dbo.CarInventory i
        JOIN dbo.CarDepositOrder d ON d.MaXeKho = i.MaXeKho
        WHERE d.MaDonCoc = @Id;
      ELSE IF @TrangThai = N'Đã hoàn cọc/Hủy'
        UPDATE i SET i.TinhTrangXe = N'Sẵn sàng tại showroom', i.HanGiuCho = NULL, i.UpdatedAt = SYSDATETIME()
        FROM dbo.CarInventory i
        JOIN dbo.CarDepositOrder d ON d.MaXeKho = i.MaXeKho
        WHERE d.MaDonCoc = @Id AND i.TinhTrangXe <> N'Đã giao';
    `);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'UPDATE_DEPOSIT_STATUS',
      bangTacDong: 'CarDepositOrder',
      maBanGhi: id,
      duLieuMoi: { trangThai, ghiChu }
    });
    return (await getDepositOrders()).find((x) => x.MaDonCoc === Number(id));
  }

  const target = mem.CarDepositOrder.find((d) => d.MaDonCoc === Number(id));
  if (!target) return null;
  const before = { TrangThai: target.TrangThai, NguoiXacNhan: target.NguoiXacNhan };
  target.TrangThai = trangThai;
  if (ghiChu) target.GhiChu = ghiChu;
  if (trangThai === 'Đã xác nhận tiền cọc') {
    target.NguoiXacNhan = actor.id;
    const inv = mem.CarInventory.find((i) => i.MaXeKho === target.MaXeKho);
    if (inv) {
      inv.TinhTrangXe = 'Đã có khách cọc';
      inv.HanGiuCho = null;
    }
  } else if (trangThai === 'Đã bàn giao xe') {
    const inv = mem.CarInventory.find((i) => i.MaXeKho === target.MaXeKho);
    if (inv) inv.TinhTrangXe = 'Đã giao';
  } else if (trangThai === 'Đã hoàn cọc/Hủy') {
    const inv = mem.CarInventory.find((i) => i.MaXeKho === target.MaXeKho);
    if (inv && inv.TinhTrangXe !== 'Đã giao') {
      inv.TinhTrangXe = 'Sẵn sàng tại showroom';
      inv.HanGiuCho = null;
    }
  }

  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'UPDATE_DEPOSIT_STATUS',
    bangTacDong: 'CarDepositOrder',
    maBanGhi: id,
    duLieuCu: before,
    duLieuMoi: { TrangThai: target.TrangThai, NguoiXacNhan: target.NguoiXacNhan }
  });

  return (await getDepositOrders()).find((x) => x.MaDonCoc === Number(id));
}

/* ============================================================================
   TRADE-IN REQUESTS (FR09 / TK-09C)
   ============================================================================ */
export async function createTradeInRequest(payload) {
  // Tính trợ giá tự động 10 - 30 triệu VNĐ tùy phân khúc xe muốn đổi
  const targetCar = payload.xeMuonDoi
    ? mem.CarVariant.find((v) => v.MaPhienBan === Number(payload.xeMuonDoi))
    : null;
  const mucTroGia = targetCar
    ? targetCar.GiaNiemYet >= 2000000000
      ? 30000000
      : targetCar.GiaNiemYet >= 1000000000
        ? 20000000
        : 15000000
    : 15000000;

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaKH', sql.Int, payload.maKH)
      .input('HangXeCu', sql.NVarChar(80), payload.hangXeCu)
      .input('DongXeCu', sql.NVarChar(120), payload.dongXeCu)
      .input('NamSX', sql.SmallInt, payload.namSX)
      .input('SoKmODO', sql.Int, payload.soKmODO)
      .input('BienSo', sql.VarChar(20), payload.bienSo)
      .input('ChuSoHuu', sql.NVarChar(30), payload.chuSoHuu || 'Cá nhân')
      .input('TinhTrang', sql.NVarChar(500), payload.tinhTrang)
      .input('KhongDamDung', sql.Bit, payload.camKetKhongDamDung ? 1 : 0)
      .input('KhongNgapNuoc', sql.Bit, payload.camKetKhongNgapNuoc ? 1 : 0)
      .input('AnhXe', sql.NVarChar(sql.MAX), JSON.stringify(payload.anhXe))
      .input('GiaMongMuon', sql.Decimal(18, 0), payload.giaMongMuon || null)
      .input('XeMuonDoi', sql.Int, payload.xeMuonDoi || null)
      .input('MucTroGia', sql.Decimal(18, 0), mucTroGia)
      .query(`
        INSERT INTO dbo.TradeInRequest (MaKH, HangXeCu, DongXeCu, NamSX, SoKmODO, BienSo, ChuSoHuu, TinhTrang, CamKetKhongDamDung, CamKetKhongNgapNuoc, AnhXe, GiaMongMuon, XeMuonDoi, MucTroGia)
        OUTPUT INSERTED.*
        VALUES (@MaKH, @HangXeCu, @DongXeCu, @NamSX, @SoKmODO, @BienSo, @ChuSoHuu, @TinhTrang, @KhongDamDung, @KhongNgapNuoc, @AnhXe, @GiaMongMuon, @XeMuonDoi, @MucTroGia)
      `);
    return res.recordset[0];
  }

  const item = {
    MaYeuCau: nextId(mem.TradeInRequest, 'MaYeuCau'),
    MaKH: Number(payload.maKH),
    HangXeCu: payload.hangXeCu,
    DongXeCu: payload.dongXeCu,
    NamSX: Number(payload.namSX),
    SoKmODO: Number(payload.soKmODO),
    BienSo: payload.bienSo,
    ChuSoHuu: payload.chuSoHuu || 'Cá nhân',
    TinhTrang: payload.tinhTrang,
    CamKetKhongDamDung: Boolean(payload.camKetKhongDamDung),
    CamKetKhongNgapNuoc: Boolean(payload.camKetKhongNgapNuoc),
    AnhXe: payload.anhXe,
    GiaMongMuon: payload.giaMongMuon ? Number(payload.giaMongMuon) : null,
    GiaDinhGia: null,
    XeMuonDoi: payload.xeMuonDoi ? Number(payload.xeMuonDoi) : null,
    MucTroGia: mucTroGia,
    TrangThai: 'Chờ thẩm định',
    MaNVThamDinh: null,
    NgayTao: new Date().toISOString()
  };
  mem.TradeInRequest.unshift(item);
  return item;
}

export async function getTradeInRequests(filter = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT tr.*, c.HoTen AS TenKhachHang, c.SoDienThoai, v.TenPhienBan AS TenXeMuonDoi, st.HoTen AS TenChuyenVien
      FROM dbo.TradeInRequest tr
      JOIN dbo.Customer c ON c.MaKH = tr.MaKH
      LEFT JOIN dbo.CarVariant v ON v.MaPhienBan = tr.XeMuonDoi
      LEFT JOIN dbo.Staff_User st ON st.MaNV = tr.MaNVThamDinh
      ORDER BY tr.NgayTao DESC
    `);
    rows = res.recordset.map((r) => ({
      ...r,
      AnhXe: typeof r.AnhXe === 'string' ? JSON.parse(r.AnhXe) : r.AnhXe
    }));
  } else {
    rows = mem.TradeInRequest.map((tr) => {
      const c = mem.Customer.find((x) => x.MaKH === tr.MaKH);
      const v = mem.CarVariant.find((x) => x.MaPhienBan === tr.XeMuonDoi);
      const st = mem.Staff_User.find((x) => x.MaNV === tr.MaNVThamDinh);
      return {
        ...tr,
        TenKhachHang: c?.HoTen || '',
        SoDienThoai: c?.SoDienThoai || '',
        TenXeMuonDoi: v?.TenPhienBan || null,
        TenChuyenVien: st?.HoTen || null
      };
    });
  }
  return rows.filter((r) => (!filter.maKH || Number(r.MaKH) === Number(filter.maKH)));
}

export async function appraiseTradeIn(id, { giaDinhGia, mucTroGia, trangThai }, actor) {
  if (getDbMode() === 'mssql') {
    await getPool()
      .request()
      .input('Id', sql.Int, id)
      .input('GiaDinhGia', sql.Decimal(18, 0), giaDinhGia || null)
      .input('MucTroGia', sql.Decimal(18, 0), mucTroGia || 15000000)
      .input('TrangThai', sql.NVarChar(50), trangThai)
      .input('MaNV', sql.Int, actor.id)
      .query(`
        UPDATE dbo.TradeInRequest
        SET GiaDinhGia = @GiaDinhGia, MucTroGia = @MucTroGia, TrangThai = @TrangThai, MaNVThamDinh = @MaNV
        WHERE MaYeuCau = @Id
      `);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'APPRAISE_TRADE_IN',
      bangTacDong: 'TradeInRequest',
      maBanGhi: id,
      duLieuMoi: { giaDinhGia, mucTroGia, trangThai }
    });
    return (await getTradeInRequests()).find((x) => x.MaYeuCau === Number(id));
  }

  const target = mem.TradeInRequest.find((t) => t.MaYeuCau === Number(id));
  if (!target) return null;
  if (giaDinhGia !== undefined) target.GiaDinhGia = Number(giaDinhGia);
  if (mucTroGia !== undefined) target.MucTroGia = Number(mucTroGia);
  if (trangThai) target.TrangThai = trangThai;
  target.MaNVThamDinh = actor.id;

  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'APPRAISE_TRADE_IN',
    bangTacDong: 'TradeInRequest',
    maBanGhi: id,
    duLieuMoi: { GiaDinhGia: target.GiaDinhGia, MucTroGia: target.MucTroGia, TrangThai: target.TrangThai }
  });
  return (await getTradeInRequests()).find((x) => x.MaYeuCau === Number(id));
}

/* ============================================================================
   LEADS, INVENTORY, CATALOG CRUD & ADMIN ANALYTICS
   ============================================================================ */
export async function createLeadRequest({ maKH, maPhienBan, tinhThanh, nguonLead, noiDungYeuCau }) {
  // Tự động chọn showroom & Sales theo tỉnh thành
  const showrooms = await getShowrooms();
  const matchedSR = showrooms.find((s) => s.TinhThanh === tinhThanh) || showrooms[0];
  const staff = mem.Staff_User.find((st) => st.VaiTro === 'Sales' && st.MaShowroom === matchedSR.MaShowroom) || mem.Staff_User[1];

  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaKH', sql.Int, maKH)
      .input('MaPhienBan', sql.Int, maPhienBan || null)
      .input('MaShowroom', sql.Int, matchedSR.MaShowroom)
      .input('TinhThanh', sql.NVarChar(100), tinhThanh || null)
      .input('NguonLead', sql.NVarChar(50), nguonLead || 'Form Báo Giá')
      .input('NoiDung', sql.NVarChar(1000), noiDungYeuCau || null)
      .input('MaNV', sql.Int, staff.MaNV)
      .query(`
        INSERT INTO dbo.LeadRequest (MaKH, MaPhienBan, MaShowroom, TinhThanh, NguonLead, NoiDungYeuCau, MaNVPhuTrach)
        OUTPUT INSERTED.*
        VALUES (@MaKH, @MaPhienBan, @MaShowroom, @TinhThanh, @NguonLead, @NoiDung, @MaNV)
      `);
    return res.recordset[0];
  }

  const lead = {
    MaLead: nextId(mem.LeadRequest, 'MaLead'),
    MaKH: Number(maKH),
    MaPhienBan: maPhienBan ? Number(maPhienBan) : null,
    MaShowroom: matchedSR.MaShowroom,
    TinhThanh: tinhThanh || matchedSR.TinhThanh,
    NguonLead: nguonLead || 'Form Báo Giá',
    NoiDungYeuCau: noiDungYeuCau || null,
    TrangThai: 'Mới tiếp nhận',
    MaNVPhuTrach: staff.MaNV,
    NgayTao: new Date().toISOString()
  };
  mem.LeadRequest.unshift(lead);
  return lead;
}

export async function getLeads(filter = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT l.*, c.HoTen AS TenKhachHang, c.SoDienThoai, c.Email, v.TenPhienBan, s.TenShowroom, st.HoTen AS TenSales
      FROM dbo.LeadRequest l
      JOIN dbo.Customer c ON c.MaKH = l.MaKH
      LEFT JOIN dbo.CarVariant v ON v.MaPhienBan = l.MaPhienBan
      LEFT JOIN dbo.Showroom s ON s.MaShowroom = l.MaShowroom
      LEFT JOIN dbo.Staff_User st ON st.MaNV = l.MaNVPhuTrach
      ORDER BY l.NgayTao DESC
    `);
    rows = res.recordset;
  } else {
    rows = mem.LeadRequest.map((l) => {
      const c = mem.Customer.find((x) => x.MaKH === l.MaKH);
      const v = mem.CarVariant.find((x) => x.MaPhienBan === l.MaPhienBan);
      const s = mem.Showroom.find((x) => x.MaShowroom === l.MaShowroom);
      const st = mem.Staff_User.find((x) => x.MaNV === l.MaNVPhuTrach);
      return {
        ...l,
        TenKhachHang: c?.HoTen || '',
        SoDienThoai: c?.SoDienThoai || '',
        Email: c?.Email || null,
        TenPhienBan: v?.TenPhienBan || null,
        TenShowroom: s?.TenShowroom || null,
        TenSales: st?.HoTen || null
      };
    });
  }
  return rows.filter((r) => (!filter.maNVPhuTrach || Number(r.MaNVPhuTrach) === Number(filter.maNVPhuTrach)));
}

export async function updateLead(id, patch, actor) {
  if (getDbMode() === 'mssql') {
    await getPool()
      .request()
      .input('Id', sql.Int, id)
      .input('TrangThai', sql.NVarChar(50), patch.TrangThai || null)
      .input('MaNVPhuTrach', sql.Int, patch.MaNVPhuTrach || null)
      .query(`
        UPDATE dbo.LeadRequest
        SET TrangThai = COALESCE(@TrangThai, TrangThai),
            MaNVPhuTrach = COALESCE(@MaNVPhuTrach, MaNVPhuTrach)
        WHERE MaLead = @Id
      `);
    return (await getLeads()).find((l) => l.MaLead === Number(id));
  }

  const target = mem.LeadRequest.find((l) => l.MaLead === Number(id));
  if (!target) return null;
  if (patch.TrangThai) target.TrangThai = patch.TrangThai;
  if (patch.MaNVPhuTrach !== undefined) target.MaNVPhuTrach = Number(patch.MaNVPhuTrach);
  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'UPDATE_LEAD',
    bangTacDong: 'LeadRequest',
    maBanGhi: id,
    duLieuMoi: patch
  });
  return (await getLeads()).find((l) => l.MaLead === Number(id));
}

export async function getInventory(filter = {}) {
  let rows;
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT inv.*, v.TenPhienBan, m.TenMau, m.MaHex, s.TenShowroom
      FROM dbo.CarInventory inv
      JOIN dbo.CarVariant v ON v.MaPhienBan = inv.MaPhienBan
      JOIN dbo.CarColor_Media m ON m.MaMau = inv.MaMau
      JOIN dbo.Showroom s ON s.MaShowroom = inv.MaShowroom
      ORDER BY inv.MaXeKho DESC
    `);
    rows = res.recordset;
  } else {
    rows = mem.CarInventory.map((inv) => {
      const v = mem.CarVariant.find((x) => x.MaPhienBan === inv.MaPhienBan);
      const m = mem.CarColor_Media.find((x) => x.MaMau === inv.MaMau);
      const s = mem.Showroom.find((x) => x.MaShowroom === inv.MaShowroom);
      return {
        ...inv,
        TenPhienBan: v?.TenPhienBan || '',
        TenMau: m?.TenMau || '',
        MaHex: m?.MaHex || '#141414',
        TenShowroom: s?.TenShowroom || ''
      };
    });
  }
  return rows.filter((r) => {
    if (filter.maPhienBan && Number(r.MaPhienBan) !== Number(filter.maPhienBan)) return false;
    if (filter.maShowroom && Number(r.MaShowroom) !== Number(filter.maShowroom)) return false;
    if (filter.tinhTrangXe && r.TinhTrangXe !== filter.tinhTrangXe) return false;
    return true;
  });
}

export async function createInventoryUnit(payload, actor) {
  if (getDbMode() === 'mssql') {
    const res = await getPool()
      .request()
      .input('MaPhienBan', sql.Int, payload.MaPhienBan)
      .input('MaMau', sql.Int, payload.MaMau)
      .input('SoKhungVIN', sql.VarChar(30), payload.SoKhungVIN)
      .input('SoMay', sql.VarChar(30), payload.SoMay)
      .input('MaShowroom', sql.Int, payload.MaShowroom)
      .input('TinhTrangXe', sql.NVarChar(50), payload.TinhTrangXe || 'Sẵn sàng tại showroom')
      .input('LaXeCu', sql.Bit, payload.LaXeCu ? 1 : 0)
      .input('SoKmDaDi', sql.Int, payload.SoKmDaDi || null)
      .input('NamDangKy', sql.SmallInt, payload.NamDangKy || null)
      .input('GiaXeCu', sql.Decimal(18, 0), payload.GiaXeCu || null)
      .query(`
        INSERT INTO dbo.CarInventory (MaPhienBan, MaMau, SoKhungVIN, SoMay, MaShowroom, TinhTrangXe, LaXeCu, SoKmDaDi, NamDangKy, GiaXeCu)
        OUTPUT INSERTED.*
        VALUES (@MaPhienBan, @MaMau, @SoKhungVIN, @SoMay, @MaShowroom, @TinhTrangXe, @LaXeCu, @SoKmDaDi, @NamDangKy, @GiaXeCu)
      `);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'CREATE_INVENTORY_VIN',
      bangTacDong: 'CarInventory',
      maBanGhi: res.recordset[0].MaXeKho,
      duLieuMoi: payload
    });
    return res.recordset[0];
  }

  if (mem.CarInventory.some((i) => i.SoKhungVIN === payload.SoKhungVIN || i.SoMay === payload.SoMay)) {
    const err = new Error('Số khung VIN hoặc Số máy đã tồn tại trong kho.');
    err.statusCode = 409;
    throw err;
  }
  const unit = {
    MaXeKho: nextId(mem.CarInventory, 'MaXeKho'),
    MaPhienBan: Number(payload.MaPhienBan),
    MaMau: Number(payload.MaMau),
    SoKhungVIN: payload.SoKhungVIN,
    SoMay: payload.SoMay,
    MaShowroom: Number(payload.MaShowroom),
    TinhTrangXe: payload.TinhTrangXe || 'Sẵn sàng tại showroom',
    HanGiuCho: null,
    LaXeCu: Boolean(payload.LaXeCu),
    SoKmDaDi: payload.SoKmDaDi || null,
    NamDangKy: payload.NamDangKy || null,
    GiaXeCu: payload.GiaXeCu || null,
    LichSuBaoDuong: payload.LichSuBaoDuong || null
  };
  mem.CarInventory.unshift(unit);
  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'CREATE_INVENTORY_VIN',
    bangTacDong: 'CarInventory',
    maBanGhi: unit.MaXeKho,
    duLieuMoi: unit
  });
  return unit;
}

export async function updateCarVariantPricing(id, patch, actor) {
  if (getDbMode() === 'mssql') {
    await getPool()
      .request()
      .input('Id', sql.Int, id)
      .input('GiaNiemYet', sql.Decimal(18, 0), patch.GiaNiemYet)
      .input('GiaKM', sql.Decimal(18, 0), patch.GiaKM)
      .input('TrangThai', sql.NVarChar(50), patch.TrangThai || 'Còn hàng')
      .query(`
        UPDATE dbo.CarVariant
        SET GiaNiemYet = @GiaNiemYet, GiaKM = @GiaKM, TrangThai = @TrangThai
        WHERE MaPhienBan = @Id
      `);
    await logAudit({
      nguoiThucHien: actor.name,
      vaiTro: actor.role,
      hanhDong: 'UPDATE_CAR_PRICE',
      bangTacDong: 'CarVariant',
      maBanGhi: id,
      duLieuMoi: patch
    });
    return getCarDetail(id);
  }

  const target = mem.CarVariant.find((v) => v.MaPhienBan === Number(id));
  if (!target) return null;
  const before = { GiaNiemYet: target.GiaNiemYet, GiaKM: target.GiaKM, TrangThai: target.TrangThai };
  if (patch.GiaNiemYet !== undefined) target.GiaNiemYet = Number(patch.GiaNiemYet);
  if (patch.GiaKM !== undefined) target.GiaKM = Number(patch.GiaKM);
  if (patch.TrangThai) target.TrangThai = patch.TrangThai;

  await logAudit({
    nguoiThucHien: actor.name,
    vaiTro: actor.role,
    hanhDong: 'UPDATE_CAR_PRICE',
    bangTacDong: 'CarVariant',
    maBanGhi: id,
    duLieuCu: before,
    duLieuMoi: { GiaNiemYet: target.GiaNiemYet, GiaKM: target.GiaKM, TrangThai: target.TrangThai }
  });
  return getCarDetail(id);
}

export async function getStaffUsers() {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().query(`
      SELECT st.MaNV, st.HoTen, st.Email, st.SoDienThoai, st.MaShowroom, s.TenShowroom, st.ChucVu, st.VaiTro, st.TrangThaiHoatDong
      FROM dbo.Staff_User st
      JOIN dbo.Showroom s ON s.MaShowroom = st.MaShowroom
      ORDER BY st.MaNV
    `);
    return res.recordset;
  }
  return mem.Staff_User.map((st) => ({
    MaNV: st.MaNV,
    HoTen: st.HoTen,
    Email: st.Email,
    SoDienThoai: st.SoDienThoai,
    MaShowroom: st.MaShowroom,
    TenShowroom: mem.Showroom.find((s) => s.MaShowroom === st.MaShowroom)?.TenShowroom || '',
    ChucVu: st.ChucVu,
    VaiTro: st.VaiTro,
    TrangThaiHoatDong: st.TrangThaiHoatDong
  }));
}

export async function getAuditLogs(limit = 50) {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().input('Limit', sql.Int, limit).query('SELECT TOP (@Limit) * FROM dbo.AuditLog ORDER BY ThoiGian DESC');
    return res.recordset;
  }
  return mem.AuditLog.slice(0, limit);
}

export async function getOutboxMessages(limit = 50) {
  if (getDbMode() === 'mssql') {
    const res = await getPool().request().input('Limit', sql.Int, limit).query('SELECT TOP (@Limit) * FROM dbo.NotificationOutbox ORDER BY NgayTao DESC');
    return res.recordset;
  }
  return mem.NotificationOutbox.slice(0, limit);
}

export async function getDashboardAnalytics() {
  const [cars, bookings, deposits, tradeIns, inventory, leads] = await Promise.all([
    getCars(),
    getTestDriveBookings(),
    getDepositOrders(),
    getTradeInRequests(),
    getInventory(),
    getLeads()
  ]);

  const totalViews = cars.reduce((sum, c) => sum + Number(c.LuotXem || 0), 0);
  const completedTestDrives = bookings.filter((b) => b.TrangThai === 'Đã lái thử').length;
  const activeDeposits = deposits.filter((d) => d.TrangThai !== 'Đã hoàn cọc/Hủy');
  const totalDepositRevenue = activeDeposits.reduce((sum, d) => sum + Number(d.SoTienCoc || 0), 0);
  const conversionRate = bookings.length > 0 ? Number(((activeDeposits.length / bookings.length) * 100).toFixed(1)) : 0;

  const topModels = [...cars]
    .sort((a, b) => b.LuotXem - a.LuotXem)
    .slice(0, 6)
    .map((c) => ({
      MaPhienBan: c.MaPhienBan,
      TenXe: `${c.TenHang} ${c.TenPhienBan}`,
      PhanKhuc: c.PhanKhuc,
      LuotXem: c.LuotXem,
      TonKhoSanSang: c.TonKhoSanSang
    }));

  const inventoryByStatus = inventory.reduce((acc, item) => {
    acc[item.TinhTrangXe] = (acc[item.TinhTrangXe] || 0) + 1;
    return acc;
  }, {});

  return {
    summary: {
      totalViews,
      totalVariants: cars.length,
      totalLeads: leads.length,
      totalTestDrives: bookings.length,
      completedTestDrives,
      pendingTestDrives: bookings.filter((b) => b.TrangThai === 'Chờ duyệt').length,
      totalDeposits: activeDeposits.length,
      totalDepositRevenue,
      conversionRate,
      pendingTradeIns: tradeIns.filter((t) => t.TrangThai === 'Chờ thẩm định').length
    },
    topModels,
    inventoryByStatus
  };
}
