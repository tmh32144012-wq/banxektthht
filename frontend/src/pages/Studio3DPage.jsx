import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Box, Calculator, CalendarCheck, Images, Pause, Play, ShieldCheck, Upload } from 'lucide-react';
import { apiFetch } from '../api/client';
import Car3DViewer from '../components/Car3DViewer';
import { formatVND } from '../utils/format';

export default function Studio3DPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [cars, setCars] = useState([]);
  const [variantId, setVariantId] = useState(Number(searchParams.get('variant')) || 2);
  const [selectedColor, setSelectedColor] = useState(null);
  const [customPaint, setCustomPaint] = useState({ MaHex: '#6E757E', TenMau: 'Xám Kim Loại XSE (Theo ảnh mẫu)' });
  const [studioMode, setStudioMode] = useState('webgl3d'); // 'webgl3d' | 'sequence360'

  // State cho chế độ Chuỗi ảnh chụp 360° (36 - 72 ảnh)
  const [uploadedFrames, setUploadedFrames] = useState([]);
  const [frameIdx, setFrameIdx] = useState(0);
  const [autoSpinSeq, setAutoSpinSeq] = useState(false);
  const seqDragRef = useRef({ active: false, startX: 0 });

  useEffect(() => {
    document.title = 'Studio 3D & Xoay 360° — MUCARDI Việt Nam';
    apiFetch('/cars')
      .then((res) => setCars(res.data))
      .catch(() => {});
  }, []);

  const car = cars.find((c) => c.MaPhienBan === Number(variantId)) || cars[0];

  useEffect(() => {
    if (car?.MauSac?.length) {
      setSelectedColor(car.MauSac[0]);
      if (car.MaPhienBan === 2) {
        setCustomPaint({ MaHex: '#6E757E', TenMau: 'Xám Kim Loại XSE (Theo ảnh mẫu)' });
      } else {
        setCustomPaint(null);
      }
    }
  }, [car?.MaPhienBan]);

  // Bộ khung ảnh demo mặc định (khi chưa tải bộ 36-72 ảnh chụp thật)
  const demoSequenceFrames = car
    ? [
        ...car.MauSac.map((m) => ({ url: m.AnhNgoaiThat, label: `Ngoại thất — ${m.TenMau}` })),
        ...(car.MauSac[0]?.AnhNoiThat ? [{ url: car.MauSac[0].AnhNoiThat, label: 'Nội thất khoang lái' }] : [])
      ]
    : [];

  const activeFrames = uploadedFrames.length > 0 ? uploadedFrames : demoSequenceFrames;
  const safeFrameIdx = activeFrames.length > 0 ? frameIdx % activeFrames.length : 0;

  useEffect(() => {
    if (!autoSpinSeq || studioMode !== 'sequence360' || activeFrames.length <= 1) return undefined;
    const timer = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % activeFrames.length);
    }, uploadedFrames.length > 8 ? 90 : 900);
    return () => clearInterval(timer);
  }, [autoSpinSeq, studioMode, activeFrames.length, uploadedFrames.length]);

  // Dọn ObjectURL khi unmount hoặc upload lại
  useEffect(() => {
    return () => {
      uploadedFrames.forEach((f) => URL.revokeObjectURL(f.url));
    };
  }, [uploadedFrames]);

  const handleUploadSequence = (e) => {
    const fileList = Array.from(e.target.files || [])
      .filter((f) => f.type.startsWith('image/'))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (fileList.length === 0) return;

    const mapped = fileList.map((file, idx) => ({
      url: URL.createObjectURL(file),
      label: `Khung ${idx + 1}/${fileList.length} (${file.name})`
    }));
    setUploadedFrames(mapped);
    setFrameIdx(0);
    setAutoSpinSeq(true);
  };

  const handleSeqPointerDown = (e) => {
    setAutoSpinSeq(false);
    seqDragRef.current = { active: true, startX: e.clientX };
  };

  const handleSeqPointerMove = (e) => {
    if (!seqDragRef.current.active || activeFrames.length <= 1) return;
    const dx = e.clientX - seqDragRef.current.startX;
    const stepPx = activeFrames.length >= 24 ? 14 : 45;
    if (Math.abs(dx) >= stepPx) {
      const delta = dx > 0 ? 1 : -1;
      setFrameIdx((prev) => (prev + delta + activeFrames.length) % activeFrames.length);
      seqDragRef.current.startX = e.clientX;
    }
  };

  const handleSeqPointerUp = () => {
    seqDragRef.current.active = false;
  };

  const handleSelectCar = (id) => {
    const num = Number(id);
    setVariantId(num);
    setSearchParams({ variant: String(num) });
  };

  return (
    <section className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">MUCARDI Digital Showroom · WebGL 3D & Photo Turntable</p>
            <h2>Phòng trưng bày 3D 360° trực tuyến</h2>
            <p className="lead">
              Xoay 360° mô hình 3D WebGL dựng theo tỷ lệ từng phân khúc (Sedan, SUV, MPV, Bán tải, Xe điện), đổi màu sơn metallic trực tiếp, hoặc nạp bộ 36–72 ảnh chụp thật của showroom.
            </p>
          </div>

          <div className="tabs-row">
            <button
              type="button"
              className={`tab-btn ${studioMode === 'webgl3d' ? 'active' : ''}`}
              onClick={() => setStudioMode('webgl3d')}
            >
              <Box size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Mô hình 3D WebGL (360°)
            </button>
            <button
              type="button"
              className={`tab-btn ${studioMode === 'sequence360' ? 'active' : ''}`}
              onClick={() => setStudioMode('sequence360')}
            >
              <Images size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Chuỗi ảnh chụp 360° (36–72 ảnh)
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 0.75fr', gap: 24, alignItems: 'start' }} className="grid-detail">
          {/* CỘT TRÁI: KHUNG 3D / 360 */}
          <div className="panel" style={{ padding: 20 }}>
            {studioMode === 'webgl3d' && car && (
              <Car3DViewer
                paintHex={customPaint?.MaHex || selectedColor?.MaHex || '#6E757E'}
                paintName={customPaint?.TenMau || selectedColor?.TenMau || 'Tiêu chuẩn'}
                segment={car.PhanKhuc}
                fuel={car.NhienLieu}
                carName={`${car.TenHang} ${car.TenPhienBan}`}
                height={500}
              />
            )}

            {studioMode === 'sequence360' && (
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <label className="btn btn--navy btn--sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Nạp bộ 36–72 ảnh chụp thật
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleUploadSequence}
                        style={{ display: 'none' }}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setAutoSpinSeq((v) => !v)}
                    >
                      {autoSpinSeq ? <Pause size={14} /> : <Play size={14} />}
                      <span>{autoSpinSeq ? 'Dừng quay' : 'Tự động quay'}</span>
                    </button>
                  </div>
                  <span className="tabular" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    {uploadedFrames.length > 0
                      ? `Đang trình diễn ${uploadedFrames.length} khung ảnh chụp thật`
                      : 'Đang dùng ảnh mẫu theo màu xe · Kéo ngang để chuyển góc'}
                  </span>
                </div>

                <div
                  className="viewer-360"
                  style={{ height: 480, aspectRatio: 'auto' }}
                  onPointerDown={handleSeqPointerDown}
                  onPointerMove={handleSeqPointerMove}
                  onPointerUp={handleSeqPointerUp}
                  onPointerLeave={handleSeqPointerUp}
                >
                  {activeFrames[safeFrameIdx] && (
                    <img
                      src={activeFrames[safeFrameIdx].url}
                      alt={activeFrames[safeFrameIdx].label}
                      draggable={false}
                    />
                  )}
                  <div className="viewer-360__hud">
                    <span>{activeFrames[safeFrameIdx]?.label || 'Chưa có ảnh'}</span>
                    <span className="tabular">
                      Khung {safeFrameIdx + 1} / {activeFrames.length} ·{' '}
                      {activeFrames.length > 0 ? Math.round((safeFrameIdx / activeFrames.length) * 360) : 0}°
                    </span>
                  </div>
                </div>

                {activeFrames.length > 1 && (
                  <div style={{ marginTop: 14 }}>
                    <input
                      className="range-input"
                      type="range"
                      min={0}
                      max={activeFrames.length - 1}
                      value={safeFrameIdx}
                      onChange={(e) => {
                        setAutoSpinSeq(false);
                        setFrameIdx(Number(e.target.value));
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CỘT PHẢI: CHỌN XE, MÀU SƠN & HÀNH ĐỘNG */}
          {car && (
            <div className="panel" style={{ display: 'grid', gap: 18 }}>
              <div className="field">
                <label>Chọn mẫu xe & phiên bản trình diễn</label>
                <select value={car.MaPhienBan} onChange={(e) => handleSelectCar(e.target.value)}>
                  {cars.map((c) => (
                    <option key={c.MaPhienBan} value={c.MaPhienBan}>
                      {c.TenHang} {c.TenPhienBan} ({c.PhanKhuc})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Bảng màu sơn chính hãng
                </div>
                <div className="swatch-row">
                  <button
                    type="button"
                    className={`swatch-btn ${customPaint ? 'active' : ''}`}
                    style={{ backgroundColor: '#6E757E' }}
                    onClick={() => setCustomPaint({ MaHex: '#6E757E', TenMau: 'Xám Kim Loại XSE (Theo ảnh mẫu)' })}
                    title="Xám Kim Loại XSE (Theo ảnh mẫu)"
                  />
                  {car.MauSac.map((m) => (
                    <button
                      key={m.MaMau}
                      type="button"
                      className={`swatch-btn ${!customPaint && selectedColor?.MaMau === m.MaMau ? 'active' : ''}`}
                      style={{ backgroundColor: m.MaHex }}
                      onClick={() => {
                        setCustomPaint(null);
                        setSelectedColor(m);
                      }}
                      title={m.TenMau}
                    />
                  ))}
                </div>
                <div style={{ marginTop: 8, fontSize: 13.5, fontWeight: 600, color: 'var(--navy)' }}>
                  {customPaint?.TenMau || selectedColor?.TenMau}{' '}
                  <span className="tabular" style={{ color: 'var(--muted)', fontWeight: 400 }}>
                    ({customPaint?.MaHex || selectedColor?.MaHex})
                  </span>
                </div>
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, padding: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
                  <img
                    src="/assets/ref/camry-xse.jpg"
                    alt="Ảnh mẫu Camry XSE"
                    style={{ width: 64, height: 42, objectFit: 'cover', border: '1px solid var(--border-strong)' }}
                  />
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.35 }}>
                    <strong style={{ color: 'var(--navy)', display: 'block' }}>Dựng từ ảnh mẫu Camry XSE</strong>
                    Thân xám kim loại, nóc đen, mâm đen 5 chấu kép, cùm phanh đỏ.
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '14px 0', display: 'grid', gap: 8, fontSize: 13.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--muted)' }}>Phân khúc / Nhiên liệu</span>
                  <strong>{car.PhanKhuc} · {car.NhienLieu}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--muted)' }}>Công suất</span>
                  <strong className="tabular">{car.ThongSo?.CongSuat}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--muted)' }}>Hộp số</span>
                  <strong>{car.HopSo}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 6 }}>
                  <span style={{ color: 'var(--muted)' }}>Giá ưu đãi</span>
                  <strong className="tabular" style={{ fontSize: 20, color: 'var(--navy)' }}>{formatVND(car.GiaSauKM)}</strong>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                <Link to={`/lai-thu?variant=${car.MaPhienBan}`} className="btn btn--cta">
                  <CalendarCheck size={16} /> Đăng ký lái thử mẫu này
                </Link>
                <Link
                  to={`/dat-coc?variant=${car.MaPhienBan}&color=${selectedColor?.MaMau || ''}`}
                  className="btn btn--navy"
                >
                  <ShieldCheck size={16} /> Đặt cọc giữ màu {selectedColor?.TenMau}
                </Link>
                <div className="grid-2" style={{ gap: 8 }}>
                  <Link to={`/du-toan-lan-banh?variant=${car.MaPhienBan}`} className="btn btn--outline btn--sm">
                    <Calculator size={14} /> Tính lăn bánh
                  </Link>
                  <Link to={`/xe/${car.Slug}`} className="btn btn--outline btn--sm">
                    Chi tiết xe
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
