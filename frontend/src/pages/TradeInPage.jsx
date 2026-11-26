import React, { useEffect, useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

const PHOTO_ANGLES = [
  '1. Đầu xe (chính diện)',
  '2. Đuôi xe',
  '3. Sườn trái',
  '4. Sườn phải',
  '5. Khoang lái & Nội thất',
  '6. Khoang động cơ & Đồng hồ ODO'
];

const SAMPLE_ANGLES = [
  'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1080',
  'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=1080',
  'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1080',
  'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=1080',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1080',
  'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1080'
];

export default function TradeInPage() {
  const { user, showToast } = useApp();
  const [cars, setCars] = useState([]);
  const [form, setForm] = useState({
    hoTen: user?.name || '',
    soDienThoai: user?.phone || '',
    email: user?.email || '',
    hangXeCu: 'Toyota',
    dongXeCu: '',
    namSX: 2021,
    soKmODO: 45000,
    bienSo: '',
    chuSoHuu: 'Cá nhân',
    tinhTrang: '',
    giaMongMuon: '',
    xeMuonDoi: 2,
    camKetKhongDamDung: true,
    camKetKhongNgapNuoc: true
  });
  const [files, setFiles] = useState([null, null, null, null, null, null]);
  const [useSamplePhotos, setUseSamplePhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      hoTen: prev.hoTen || user.name || '',
      soDienThoai: prev.soDienThoai || user.phone || '',
      email: prev.email || user.email || ''
    }));
  }, [user]);

  useEffect(() => {
    document.title = 'Thu cũ đổi mới (Trade-in) — Trợ giá 10–30 triệu | MUCARDI Việt Nam';
    apiFetch('/cars').then((res) => setCars(res.data)).catch(() => {});
  }, []);

  const desiredCar = cars.find((c) => c.MaPhienBan === Number(form.xeMuonDoi));
  const estSubsidy = desiredCar
    ? desiredCar.GiaNiemYet >= 2_000_000_000
      ? 30_000_000
      : desiredCar.GiaNiemYet >= 1_000_000_000
        ? 20_000_000
        : 15_000_000
    : 15_000_000;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let res;
      if (useSamplePhotos) {
        res = await apiFetch('/trade-ins', {
          method: 'POST',
          body: JSON.stringify({ ...form, anhXeUrls: SAMPLE_ANGLES })
        });
      } else {
        if (files.some((f) => !f)) {
          showToast('Vui lòng tải đủ 6 góc ảnh thẩm định (hoặc chọn bộ ảnh mẫu để test nhanh).');
          setSubmitting(false);
          return;
        }
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => {
          if (v !== '' && v !== null) fd.append(k, String(v));
        });
        files.forEach((file) => fd.append('anhXe', file));
        res = await apiFetch('/trade-ins', { method: 'POST', body: fd });
      }
      setSubmitted(res.data);
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Thẩm định minh bạch 176 hạng mục · FR09</p>
            <h2>Định giá xe cũ & Thu cũ đổi mới (Trade-in)</h2>
            <p className="lead">
              Nhận báo giá sơ bộ trong 60 phút từ chuyên viên MUCARDI kèm chính sách trợ giá lên đời xe mới từ 10 – 30 triệu VNĐ.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
            <CheckCircle2 size={48} color="#146C43" style={{ marginBottom: 12 }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 24, color: 'var(--navy)' }}>
              Đã tiếp nhận hồ sơ Thu cũ đổi mới #{submitted.MaYeuCau}
            </h3>
            <p style={{ color: 'var(--muted)' }}>
              Xe <strong>{submitted.HangXeCu} {submitted.DongXeCu} ({submitted.BienSo})</strong> đang chờ chuyên viên thẩm định.
              Mức trợ giá dự kiến khi lên đời: <strong className="tabular" style={{ color: 'var(--red)' }}>{formatVND(submitted.MucTroGia)}</strong>.
            </p>
            <button
              type="button"
              className="btn btn--navy"
              onClick={() => {
                setSubmitted(null);
                setFiles([null, null, null, null, null, null]);
                setUseSamplePhotos(false);
              }}
            >
              Gửi hồ sơ xe khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="panel" style={{ display: 'grid', gap: 20 }}>
            <div style={{ background: 'var(--navy)', color: '#fff', padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11.5, color: '#9FB1C5', textTransform: 'uppercase' }}>Ưu đãi trợ giá đổi xe mới</div>
                <strong style={{ fontSize: 16 }}>
                  {desiredCar ? `${desiredCar.TenHang} ${desiredCar.TenPhienBan}` : 'Chọn dòng xe muốn lên đời'}
                </strong>
              </div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, color: '#FCA5A5' }}>
                Trợ giá {formatVND(estSubsidy)}
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label>Họ và tên *</label>
                <input required value={form.hoTen} onChange={(e) => setForm({ ...form, hoTen: e.target.value })} placeholder="Lê Quang Huy" />
              </div>
              <div className="field">
                <label>Số điện thoại *</label>
                <input required value={form.soDienThoai} onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })} placeholder="0977333444" />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
              </div>
            </div>

            <h3 style={{ margin: '6px 0 0', fontSize: 16, color: 'var(--navy)', borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              1. Thông tin pháp lý & lịch sử vận hành xe cũ
            </h3>
            <div className="grid-3">
              <div className="field">
                <label>Hãng xe cũ *</label>
                <input required value={form.hangXeCu} onChange={(e) => setForm({ ...form, hangXeCu: e.target.value })} />
              </div>
              <div className="field">
                <label>Dòng xe & Phiên bản *</label>
                <input required value={form.dongXeCu} onChange={(e) => setForm({ ...form, dongXeCu: e.target.value })} placeholder="Vios 1.5G / Mazda3 Luxury..." />
              </div>
              <div className="field">
                <label>Năm sản xuất *</label>
                <input type="number" min={2005} max={2026} required value={form.namSX} onChange={(e) => setForm({ ...form, namSX: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Số km ODO thực tế *</label>
                <input type="number" min={0} required value={form.soKmODO} onChange={(e) => setForm({ ...form, soKmODO: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Biển số xe *</label>
                <input required value={form.bienSo} onChange={(e) => setForm({ ...form, bienSo: e.target.value })} placeholder="30H-567.89" />
              </div>
              <div className="field">
                <label>Hình thức đứng tên *</label>
                <select value={form.chuSoHuu} onChange={(e) => setForm({ ...form, chuSoHuu: e.target.value })}>
                  <option value="Cá nhân">Cá nhân chính chủ</option>
                  <option value="Công ty">Công ty (xuất hóa đơn VAT)</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Dòng xe mới muốn lên đời tại MUCARDI</label>
                <select value={form.xeMuonDoi} onChange={(e) => setForm({ ...form, xeMuonDoi: Number(e.target.value) })}>
                  {cars.map((c) => (
                    <option key={c.MaPhienBan} value={c.MaPhienBan}>
                      {c.TenHang} {c.TenPhienBan} — {formatVND(c.GiaSauKM)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Giá bán mong muốn (VNĐ)</label>
                <input type="number" value={form.giaMongMuon} onChange={(e) => setForm({ ...form, giaMongMuon: e.target.value })} placeholder="500000000" />
              </div>
            </div>

            <div className="field">
              <label>Mô tả tình trạng ngoại thất, nội thất & sổ bảo dưỡng hãng *</label>
              <textarea
                rows={2}
                required
                value={form.tinhTrang}
                onChange={(e) => setForm({ ...form, tinhTrang: e.target.value })}
                placeholder="Ví dụ: Xe 1 chủ từ đầu, bảo dưỡng định kỳ tại hãng, sơn zin 95%..."
              />
            </div>

            <div style={{ display: 'grid', gap: 10, padding: 14, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 13.5 }}>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={form.camKetKhongDamDung}
                  onChange={(e) => setForm({ ...form, camKetKhongDamDung: e.target.checked })}
                />
                <span><strong>Tiêu chuẩn vàng:</strong> Cam kết xe không bị đâm đụng làm biến dạng khung sắt xi (Chassis).</span>
              </label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={form.camKetKhongNgapNuoc}
                  onChange={(e) => setForm({ ...form, camKetKhongNgapNuoc: e.target.checked })}
                />
                <span><strong>Cam kết thủy kích:</strong> Xe chưa từng ngập nước ảnh hưởng động cơ và hộp điều khiển ECU.</span>
              </label>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: 'var(--navy)' }}>
                  2. Tải lên đủ 6 góc ảnh thực tế thẩm định từ xa
                </h3>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={useSamplePhotos} onChange={(e) => setUseSamplePhotos(e.target.checked)} />
                  Dùng bộ 6 ảnh mẫu để trải nghiệm nhanh
                </label>
              </div>

              {useSamplePhotos ? (
                <div className="grid-3" style={{ gap: 10 }}>
                  {PHOTO_ANGLES.map((label, idx) => (
                    <div key={label} style={{ border: '1px solid var(--border)', padding: 8 }}>
                      <img src={SAMPLE_ANGLES[idx]} alt={label} style={{ width: '100%', height: 96, objectFit: 'cover', marginBottom: 6 }} />
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{label}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid-3" style={{ gap: 12 }}>
                  {PHOTO_ANGLES.map((label, idx) => (
                    <div key={label} className="field" style={{ border: '1px dashed var(--border-strong)', padding: 12, background: 'var(--bg)' }}>
                      <label><Upload size={12} style={{ marginRight: 4 }} />{label}</label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const next = [...files];
                          next[idx] = e.target.files?.[0] || null;
                          setFiles(next);
                        }}
                        style={{ paddingTop: 8, border: 0, background: 'transparent' }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn--cta btn--lg" disabled={submitting}>
                {submitting ? 'Đang gửi hồ sơ...' : 'Gửi hồ sơ định giá xe cũ'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
