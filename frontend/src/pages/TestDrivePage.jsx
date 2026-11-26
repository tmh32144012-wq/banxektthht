import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Upload } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import QrCodeSvg from '../components/QrCodeSvg';
import { formatDateTime } from '../utils/format';

export default function TestDrivePage() {
  const [searchParams] = useSearchParams();
  const { user, showToast } = useApp();
  const [step, setStep] = useState(1);
  const [cars, setCars] = useState([]);
  const [showrooms, setShowrooms] = useState([]);

  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    maPhienBan: Number(searchParams.get('variant')) || 16,
    maShowroom: Number(searchParams.get('showroom')) || 1,
    hinhThuc: 'Tại Showroom',
    diaChiHen: '',
    ngay: tomorrow,
    gio: '09:30',
    hoTen: user?.name || '',
    soDienThoai: user?.phone || '',
    email: user?.email || '',
    ghiChu: '',
    dongYDuLieuCaNhan: true
  });
  const [licenseFile, setLicenseFile] = useState(null);
  const [slotCheck, setSlotCheck] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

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
    document.title = 'Đăng ký lái thử trực tuyến — AutoLux Việt Nam';
    Promise.all([apiFetch('/cars'), apiFetch('/showrooms')])
      .then(([cRes, sRes]) => {
        setCars(cRes.data);
        setShowrooms(sRes.data);
      })
      .catch(() => {});
  }, []);

  // Kiểm tra xung đột lịch xe lái thử (90 phút) mỗi khi đổi showroom/xe/ngày giờ
  useEffect(() => {
    if (!form.maShowroom || !form.maPhienBan || !form.ngay || !form.gio) return;
    const iso = new Date(`${form.ngay}T${form.gio}:00`).toISOString();
    apiFetch(
      `/test-drives/check-slot?maShowroom=${form.maShowroom}&maPhienBan=${form.maPhienBan}&ngayGioHen=${encodeURIComponent(iso)}`
    )
      .then((res) => setSlotCheck(res.data))
      .catch(() => setSlotCheck(null));
  }, [form.maShowroom, form.maPhienBan, form.ngay, form.gio]);

  const applySuggestedSlot = () => {
    if (!slotCheck?.suggestedNextSlot) return;
    const d = new Date(slotCheck.suggestedNextSlot);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    setForm((f) => ({ ...f, ngay: `${yyyy}-${mm}-${dd}`, gio: `${hh}:${min}` }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('maPhienBan', String(form.maPhienBan));
      fd.append('maShowroom', String(form.maShowroom));
      fd.append('hinhThuc', form.hinhThuc);
      if (form.hinhThuc === 'Tại nhà') fd.append('diaChiHen', form.diaChiHen);
      fd.append('ngayGioHen', new Date(`${form.ngay}T${form.gio}:00`).toISOString());
      fd.append('hoTen', form.hoTen);
      fd.append('soDienThoai', form.soDienThoai);
      if (form.email) fd.append('email', form.email);
      if (form.ghiChu) fd.append('ghiChu', form.ghiChu);
      fd.append('dongYDuLieuCaNhan', String(form.dongYDuLieuCaNhan));
      if (licenseFile) fd.append('anhGPLX', licenseFile);

      const res = await apiFetch('/test-drives', { method: 'POST', body: fd });
      setResult(res.data);
      setStep(3);
      showToast('Đăng ký lái thử thành công! Đã sinh mã hẹn QR.');
    } catch (err) {
      if (err.payload?.suggestedNextSlot) {
        setSlotCheck({ isConflict: true, suggestedNextSlot: err.payload.suggestedNextSlot });
      }
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCar = cars.find((c) => c.MaPhienBan === Number(form.maPhienBan));
  const selectedShowroom = showrooms.find((s) => s.MaShowroom === Number(form.maShowroom));

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <p className="eyebrow">Trải nghiệm thực tế · FR07 · Không yêu cầu đăng nhập</p>
        <h2 style={{ margin: '0 0 24px', fontSize: 34, color: 'var(--navy)' }}>Đăng ký lái thử trực tuyến</h2>

        <div className="stepper">
          <div className={`stepper__item ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`}>
            <span className="stepper__num">1</span> Chọn xe & Hình thức
          </div>
          <div className={`stepper__item ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}>
            <span className="stepper__num">2</span> Thời gian, Thông tin & GPLX
          </div>
          <div className={`stepper__item ${step === 3 ? 'active' : ''}`}>
            <span className="stepper__num">3</span> Xác nhận & Mã QR lịch hẹn
          </div>
        </div>

        <form onSubmit={handleSubmit} className="panel">
          {step === 1 && (
            <div style={{ display: 'grid', gap: 18 }}>
              <div className="field">
                <label>Chọn mẫu xe & phiên bản muốn trải nghiệm *</label>
                <select value={form.maPhienBan} onChange={(e) => setForm({ ...form, maPhienBan: Number(e.target.value) })}>
                  {cars.map((c) => (
                    <option key={c.MaPhienBan} value={c.MaPhienBan}>
                      {c.TenHang} {c.TenPhienBan} ({c.PhanKhuc} · {c.NhienLieu})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Hình thức lái thử *</label>
                <div className="grid-2" style={{ gap: 12 }}>
                  {['Tại Showroom', 'Tại nhà'].map((mode) => (
                    <label
                      key={mode}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: 14,
                        border: `1px solid ${form.hinhThuc === mode ? 'var(--navy)' : 'var(--border-strong)'}`,
                        background: form.hinhThuc === mode ? '#F1F5F9' : '#FFFFFF',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name="hinhThuc"
                        checked={form.hinhThuc === mode}
                        onChange={() => setForm({ ...form, hinhThuc: mode })}
                      />
                      <div>
                        <strong>{mode}</strong>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {mode === 'Tại Showroom' ? 'Trải nghiệm xe & xem bảng màu thực tế' : 'Chuyên viên AutoLux mang xe tận nhà/cơ quan'}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Showroom phụ trách *</label>
                <select value={form.maShowroom} onChange={(e) => setForm({ ...form, maShowroom: Number(e.target.value) })}>
                  {showrooms.map((s) => (
                    <option key={s.MaShowroom} value={s.MaShowroom}>
                      {s.TenShowroom} — {s.TinhThanh}
                    </option>
                  ))}
                </select>
              </div>

              {form.hinhThuc === 'Tại nhà' && (
                <div className="field">
                  <label>Địa chỉ đón lái thử tận nơi *</label>
                  <input
                    required
                    value={form.diaChiHen}
                    onChange={(e) => setForm({ ...form, diaChiHen: e.target.value })}
                    placeholder="Số nhà, đường, quận/huyện..."
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--cta"
                  onClick={() => {
                    if (form.hinhThuc === 'Tại nhà' && form.diaChiHen.trim().length < 5) {
                      showToast('Vui lòng nhập địa chỉ cụ thể khi lái thử tại nhà.');
                      return;
                    }
                    setStep(2);
                  }}
                >
                  Tiếp tục: Chọn ngày giờ & Thông tin →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="grid-2">
                <div className="field">
                  <label>Ngày lái thử *</label>
                  <input
                    type="date"
                    min={tomorrow}
                    required
                    value={form.ngay}
                    onChange={(e) => setForm({ ...form, ngay: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Khung giờ *</label>
                  <select value={form.gio} onChange={(e) => setForm({ ...form, gio: e.target.value })}>
                    {['08:30', '09:30', '10:30', '14:00', '15:30', '16:30'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {slotCheck?.isConflict && (
                <div style={{ padding: 14, border: '1px solid #E7C88A', background: 'var(--warn-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontSize: 13.5, color: 'var(--warn)' }}>
                    <AlertTriangle size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Khung giờ này đã kín xe lái thử ({slotCheck.bookedCount}/{slotCheck.totalDemoCars}). Gợi ý khung giờ kế tiếp: <strong>{formatDateTime(slotCheck.suggestedNextSlot)}</strong>
                  </div>
                  <button type="button" className="btn btn--navy btn--sm" onClick={applySuggestedSlot}>
                    Chọn giờ gợi ý
                  </button>
                </div>
              )}

              <div className="grid-2">
                <div className="field">
                  <label>Họ và tên *</label>
                  <input required value={form.hoTen} onChange={(e) => setForm({ ...form, hoTen: e.target.value })} placeholder="Nguyễn Minh An" />
                </div>
                <div className="field">
                  <label>Số điện thoại nhận mã hẹn SMS/Zalo *</label>
                  <input required value={form.soDienThoai} onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })} placeholder="0908123456" />
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
                </div>
                <div className="field">
                  <label>Tải ảnh Giấy phép lái xe (Hạng B1/B2 — Lưu trữ bảo mật Private)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setLicenseFile(e.target.files?.[0] || null)}
                    style={{ paddingTop: 8 }}
                  />
                </div>
              </div>

              {licenseFile && (
                <div style={{ fontSize: 12.5, color: 'var(--success)' }}>
                  <Upload size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Đã chọn tệp GPLX: <strong>{licenseFile.name}</strong> (được kiểm tra magic bytes & lưu vùng Private theo NĐ 13/2023/NĐ-CP).
                </div>
              )}

              <div className="field">
                <label>Ghi chú cho chuyên viên tư vấn</label>
                <input value={form.ghiChu} onChange={(e) => setForm({ ...form, ghiChu: e.target.value })} placeholder="Ví dụ: Muốn trải nghiệm chế độ Sport và nghe tư vấn vay VIB..." />
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 12.5, color: 'var(--muted)' }}>
                <input
                  type="checkbox"
                  required
                  checked={form.dongYDuLieuCaNhan}
                  onChange={(e) => setForm({ ...form, dongYDuLieuCaNhan: e.target.checked })}
                />
                <span>Tôi đồng ý cho AutoLux Việt Nam xử lý thông tin liên hệ và ảnh GPLX cho mục đích điều phối lái thử theo Nghị định 13/2023/NĐ-CP.</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <button type="button" className="btn btn--outline" onClick={() => setStep(1)}>← Quay lại</button>
                <button type="submit" className="btn btn--cta" disabled={submitting || slotCheck?.isConflict}>
                  {submitting ? 'Đang tạo lịch hẹn...' : 'Xác nhận đặt lịch lái thử'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && result && (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <CheckCircle2 size={46} color="#146C43" style={{ marginBottom: 12 }} />
              <p className="eyebrow">Đặt lịch thành công · Đã đẩy SMS/Zalo Outbox</p>
              <h3 style={{ margin: '0 0 8px', fontSize: 26, color: 'var(--navy)' }}>Phiếu hẹn lái thử AutoLux</h3>
              <p style={{ margin: '0 0 20px', color: 'var(--muted)' }}>
                Mã hẹn QR: <strong className="tabular" style={{ color: 'var(--red)', fontSize: 18 }}>{result.MaHenQR}</strong>
              </p>

              <div style={{ marginBottom: 20 }}>
                <QrCodeSvg value={result.MaHenQR} size={156} />
              </div>

              <div style={{ maxWidth: 460, margin: '0 auto 24px', textAlign: 'left', border: '1px solid var(--border)', padding: 16, fontSize: 13.5, display: 'grid', gap: 6 }}>
                <div><strong>Mẫu xe:</strong> {selectedCar?.TenHang} {selectedCar?.TenPhienBan}</div>
                <div><strong>Hình thức:</strong> {result.HinhThuc} — {result.HinhThuc === 'Tại nhà' ? result.DiaChiHen : selectedShowroom?.TenShowroom}</div>
                <div className="tabular"><strong>Thời gian:</strong> {formatDateTime(result.NgayGioHen)}</div>
                <div><strong>Trạng thái:</strong> <span className="badge badge--used">{result.TrangThai}</span></div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => {
                    setResult(null);
                    setLicenseFile(null);
                    setStep(1);
                  }}
                >
                  Đặt thêm lịch khác
                </button>
                <Link to="/xe" className="btn btn--outline">Tiếp tục xem xe</Link>
                <Link to={`/dat-coc?variant=${result.MaPhienBan}`} className="btn btn--cta">Đặt cọc giữ xe 48h</Link>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
