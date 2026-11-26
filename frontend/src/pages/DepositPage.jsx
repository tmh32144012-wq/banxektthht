import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Lock, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import QrCodeSvg from '../components/QrCodeSvg';
import { formatDateTime, formatVND } from '../utils/format';

export default function DepositPage() {
  const [searchParams] = useSearchParams();
  const { user, showToast } = useApp();
  const [cars, setCars] = useState([]);
  const [showrooms, setShowrooms] = useState([]);

  const [step, setStep] = useState(1); // 1: Chọn cấu hình -> 2: Soft Hold 15p + Thanh toán -> 3: Hard Hold 48h thành công
  const [form, setForm] = useState({
    maPhienBan: Number(searchParams.get('variant')) || 1,
    maMau: Number(searchParams.get('color')) || 0,
    maShowroom: 1,
    soTienCoc: 15000000,
    phuongThucTT: 'VNPay',
    hoTen: user?.name || '',
    soDienThoai: user?.phone || '',
    email: user?.email || '',
    soCCCD: '',
    ghiChu: ''
  });

  const [softHold, setSoftHold] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [variantStock, setVariantStock] = useState([]);

  // Tải tồn kho VIN thực tế theo từng showroom cho phiên bản đang chọn & tự chọn showroom có sẵn xe
  useEffect(() => {
    if (!form.maPhienBan) return;
    apiFetch(`/cars/${form.maPhienBan}`)
      .then((res) => {
        const inv = (res.data?.KhoTheoShowroom || []).filter((i) => i.TinhTrangXe === 'Sẵn sàng tại showroom');
        setVariantStock(inv);
        if (inv.length > 0) {
          const matchCurrent = inv.find((i) => i.MaShowroom === Number(form.maShowroom) && i.MaMau === Number(form.maMau));
          if (!matchCurrent) {
            const firstMatch = inv.find((i) => i.MaMau === Number(form.maMau)) || inv[0];
            setForm((prev) => ({ ...prev, maShowroom: firstMatch.MaShowroom, maMau: firstMatch.MaMau }));
          }
        }
      })
      .catch(() => setVariantStock([]));
  }, [form.maPhienBan]);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      hoTen: prev.hoTen || user.name || '',
      soDienThoai: prev.soDienThoai || user.phone || '',
      email: prev.email || user.email || ''
    }));
  }, [user]);

  // Đếm ngược thời gian thực 15 phút giữ tạm Soft Hold
  useEffect(() => {
    if (step !== 2 || !softHold?.data?.HanGiuCho) return undefined;
    const updateTick = () => {
      const diff = Math.max(0, Math.floor((new Date(softHold.data.HanGiuCho).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [step, softHold?.data?.HanGiuCho]);

  useEffect(() => {
    document.title = 'Đặt cọc giữ xe trực tuyến (Khóa VIN 48h) — MUCARDI Việt Nam';
    Promise.all([apiFetch('/cars'), apiFetch('/showrooms')])
      .then(([cRes, sRes]) => {
        setCars(cRes.data);
        setShowrooms(sRes.data);
      })
      .catch(() => {});
  }, []);

  const selectedCar = cars.find((c) => c.MaPhienBan === Number(form.maPhienBan));

  useEffect(() => {
    if (selectedCar?.MauSac?.length) {
      const exists = selectedCar.MauSac.some((m) => m.MaMau === Number(form.maMau));
      if (!exists) setForm((f) => ({ ...f, maMau: selectedCar.MauSac[0].MaMau }));
    }
  }, [selectedCar?.MaPhienBan]);

  const handleInitiateSoftHold = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const idempotencyKey = `DEP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiFetch('/deposits/initiate', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(form)
      });
      setSoftHold(res);
      setStep(2);
      showToast('Đã khóa tạm số khung VIN trong 15 phút. Vui lòng hoàn tất thanh toán.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmIPN = async () => {
    if (!softHold?.paymentGateway?.demoConfirmPayload) return;
    setBusy(true);
    try {
      const res = await apiFetch('/deposits/ipn', {
        method: 'POST',
        body: JSON.stringify(softHold.paymentGateway.demoConfirmPayload)
      });
      setConfirmed(res.data);
      setStep(3);
      showToast('Xác nhận IPN HMAC-SHA512 thành công! Xe đã giữ chỗ 48h.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const selectedColor = selectedCar?.MauSac?.find((m) => m.MaMau === Number(form.maMau));

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container" style={{ maxWidth: 920 }}>
        <p className="eyebrow">Khóa số khung VIN thời gian thực · Pessimistic Locking (FR08 / NFR09)</p>
        <h2 style={{ margin: '0 0 24px', fontSize: 34, color: 'var(--navy)' }}>Đặt cọc giữ xe trực tuyến (10 – 20 triệu VNĐ)</h2>

        <div className="stepper">
          <div className={`stepper__item ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`}>
            <span className="stepper__num">1</span> Cấu hình xe & Thông tin cọc
          </div>
          <div className={`stepper__item ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}>
            <span className="stepper__num">2</span> Giữ chỗ tạm 15p & Cổng thanh toán
          </div>
          <div className={`stepper__item ${step === 3 ? 'active' : ''}`}>
            <span className="stepper__num">3</span> Biên nhận điện tử & Khóa VIN 48h
          </div>
        </div>

        {step === 1 && (
          <form onSubmit={handleInitiateSoftHold} className="panel" style={{ display: 'grid', gap: 18 }}>
            <div className="grid-2">
              <div className="field">
                <label>Phiên bản xe *</label>
                <select value={form.maPhienBan} onChange={(e) => setForm({ ...form, maPhienBan: Number(e.target.value) })}>
                  {cars.map((c) => (
                    <option key={c.MaPhienBan} value={c.MaPhienBan}>
                      {c.TenHang} {c.TenPhienBan} — {formatVND(c.GiaSauKM)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Showroom nhận xe *</label>
                <select value={form.maShowroom} onChange={(e) => setForm({ ...form, maShowroom: Number(e.target.value) })}>
                  {showrooms.map((s) => {
                    const readyCount = variantStock.filter(
                      (i) => i.MaShowroom === s.MaShowroom && i.MaMau === Number(form.maMau)
                    ).length;
                    return (
                      <option key={s.MaShowroom} value={s.MaShowroom}>
                        {s.TenShowroom} ({s.TinhThanh}) — {readyCount > 0 ? `Sẵn ${readyCount} xe` : 'Hết màu này'}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {selectedCar?.MauSac?.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', marginBottom: 8 }}>
                  Chọn màu sơn ngoại thất: <strong style={{ color: 'var(--navy)' }}>{selectedColor?.TenMau}</strong>
                </div>
                <div className="swatch-row">
                  {selectedCar.MauSac.map((m) => (
                    <button
                      key={m.MaMau}
                      type="button"
                      className={`swatch-btn ${Number(form.maMau) === m.MaMau ? 'active' : ''}`}
                      style={{ backgroundColor: m.MaHex }}
                      onClick={() => setForm({ ...form, maMau: m.MaMau })}
                      title={m.TenMau}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="grid-2">
              <div className="field">
                <label>Mức tiền đặt cọc cố định (10 – 20 triệu VNĐ) *</label>
                <select value={form.soTienCoc} onChange={(e) => setForm({ ...form, soTienCoc: Number(e.target.value) })}>
                  <option value={10000000}>10.000.000 VNĐ</option>
                  <option value={15000000}>15.000.000 VNĐ (Khuyến nghị)</option>
                  <option value={20000000}>20.000.000 VNĐ</option>
                </select>
              </div>

              <div className="field">
                <label>Cổng thanh toán điện tử *</label>
                <select value={form.phuongThucTT} onChange={(e) => setForm({ ...form, phuongThucTT: e.target.value })}>
                  <option value="VNPay">VNPay QR / Thẻ nội địa</option>
                  <option value="VietQR">VietQR Pro (Chuyển khoản 24/7)</option>
                  <option value="MoMo">Ví MoMo</option>
                  <option value="Thẻ ngân hàng">Thẻ Visa / Mastercard</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Họ và tên người đứng tên hợp đồng *</label>
                <input required value={form.hoTen} onChange={(e) => setForm({ ...form, hoTen: e.target.value })} placeholder="Nguyễn Hoàng Nam" />
              </div>
              <div className="field">
                <label>Số điện thoại *</label>
                <input required value={form.soDienThoai} onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })} placeholder="0988111222" />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Email nhận Hợp đồng nguyên tắc điện tử</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div className="field">
                <label>Số CCCD (Mã hóa bảo mật)</label>
                <input value={form.soCCCD} onChange={(e) => setForm({ ...form, soCCCD: e.target.value })} placeholder="001092001234" />
              </div>
            </div>

            <div style={{ padding: 14, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 13, color: 'var(--muted)' }}>
              <Lock size={14} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--navy)' }} />
              Hệ thống áp dụng <strong>Pessimistic Transaction Lock</strong>: Khi chuyển sang bước thanh toán, số khung VIN sẵn sàng tại showroom sẽ được giữ riêng cho bạn trong <strong>15 phút</strong>, và tự động khóa <strong>48 giờ</strong> ngay sau khi nhận IPN thanh toán thành công.
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn--cta btn--lg" disabled={busy}>
                {busy ? 'Đang kiểm tra & khóa VIN...' : `Khóa xe & Thanh toán ${formatVND(form.soTienCoc)}`}
              </button>
            </div>
          </form>
        )}

        {step === 2 && softHold && (
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 16, marginBottom: 20 }}>
              <div>
                <p className="eyebrow">Bước 2/3 · Soft Hold 15 phút đang hoạt động</p>
                <h3 style={{ margin: 0, fontSize: 22, color: 'var(--navy)' }}>
                  Cổng thanh toán {softHold.paymentGateway.provider}
                </h3>
              </div>
              <span className="badge badge--used tabular">
                <Clock size={13} style={{ marginRight: 4 }} />
                Còn lại {String(Math.floor(remainingSec / 60)).padStart(2, '0')}:{String(remainingSec % 60).padStart(2, '0')} (Hạn {formatDateTime(softHold.data.HanGiuCho)})
              </span>
            </div>

            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div style={{ textAlign: 'center', padding: 20, border: '1px solid var(--border)', background: 'var(--bg)' }}>
                <QrCodeSvg value={softHold.data.MaGiaoDich} size={170} />
                <p className="tabular" style={{ margin: '12px 0 4px', fontWeight: 700, color: 'var(--navy)' }}>
                  Mã GD: {softHold.data.MaGiaoDich}
                </p>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
                  Quét mã bằng ứng dụng Ngân hàng / {softHold.paymentGateway.provider}
                </p>
              </div>

              <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
                <div><strong>Mẫu xe:</strong> {selectedCar?.TenHang} {selectedCar?.TenPhienBan}</div>
                <div><strong>Màu sơn:</strong> {selectedColor?.TenMau}</div>
                <div className="tabular"><strong>Số khung VIN đã khóa tạm:</strong> <span className="badge badge--ev">{softHold.data.SoKhungVIN}</span></div>
                <div className="tabular"><strong>Số tiền đặt cọc:</strong> <strong style={{ color: 'var(--red)', fontSize: 20 }}>{formatVND(form.soTienCoc)}</strong></div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  (Môi trường mô phỏng thanh toán tích hợp Webhook IPN có chữ ký HMAC-SHA512 thực tế.)
                </div>
                <button type="button" className="btn btn--cta btn--lg" onClick={handleConfirmIPN} disabled={busy}>
                  <ShieldCheck size={16} />
                  {busy ? 'Đang xác thực IPN HMAC-SHA512...' : 'Mô phỏng Thanh toán thành công (Gửi IPN)'}
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && confirmed && (
          <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
            <CheckCircle2 size={50} color="#146C43" style={{ marginBottom: 12 }} />
            <p className="eyebrow">IPN Webhook HMAC-SHA512 đã xác thực · Outbox Zalo ZNS đã gửi</p>
            <h3 style={{ margin: '0 0 8px', fontSize: 26, color: 'var(--navy)' }}>Biên nhận Đặt cọc Giữ xe Điện tử</h3>
            <p style={{ color: 'var(--muted)', marginBottom: 22 }}>
              Số khung VIN <strong className="tabular" style={{ color: 'var(--navy)' }}>{confirmed.SoKhungVIN}</strong> đã chuyển sang trạng thái <strong>{confirmed.TinhTrangXe}</strong>.
            </p>

            <div style={{ maxWidth: 500, margin: '0 auto 24px', textAlign: 'left', border: '1px solid var(--border)', padding: 18, fontSize: 14, display: 'grid', gap: 8 }}>
              <div className="tabular"><strong>Mã đơn cọc:</strong> #{confirmed.MaDonCoc}</div>
              <div className="tabular"><strong>Số khung VIN:</strong> {confirmed.SoKhungVIN}</div>
              <div className="tabular"><strong>Số tiền cọc:</strong> {formatVND(form.soTienCoc)} ({form.phuongThucTT})</div>
              <div className="tabular"><strong>Hạn giữ xe 48 giờ:</strong> {formatDateTime(confirmed.HanGiuCho)}</div>
              <div><strong>Trạng thái đơn:</strong> <span className="badge badge--ok">{confirmed.TrangThai}</span></div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button type="button" className="btn btn--outline" onClick={() => window.print()}>In biên nhận PDF</button>
              <Link to="/xe" className="btn btn--navy">Về danh mục xe</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
