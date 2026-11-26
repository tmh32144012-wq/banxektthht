import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calculator, CalendarCheck, Check, CreditCard, GitCompare, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import Viewer360 from '../components/Viewer360';
import { formatVND } from '../utils/format';

export default function CarDetailPage() {
  const { slug } = useParams();
  const { compareIds, toggleCompare, setLeadModalCar } = useApp();
  const [car, setCar] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [specTab, setSpecTab] = useState('engine');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/cars/${slug}`)
      .then((res) => {
        setCar(res.data);
        setSelectedColor(res.data.MauSac?.[0] || null);
        document.title = `${res.data.TenHang} ${res.data.TenPhienBan} ${res.data.NamSX} — Giá lăn bánh & Thông số | MUCARDI`;
      })
      .catch(() => setCar(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="container section"><div className="panel">Đang tải thông tin chi tiết xe...</div></div>;
  }

  if (!car) {
    return (
      <div className="container section">
        <div className="panel">
          <h2>Không tìm thấy mẫu xe</h2>
          <Link to="/xe" className="btn btn--navy">Quay lại danh mục xe</Link>
        </div>
      </div>
    );
  }

  const isCompared = compareIds.includes(car.MaPhienBan);
  const readyByColor = (car.KhoTheoShowroom || []).filter(
    (i) => i.TinhTrangXe === 'Sẵn sàng tại showroom' && (!selectedColor || i.MaMau === selectedColor.MaMau)
  );

  return (
    <div style={{ paddingTop: 28 }}>
      {/* Schema.org/Car JSON-LD cho SEO (NFR08) */}
      {car.jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(car.jsonLd) }}
        />
      )}

      <div className="container">
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 18 }}>
          <Link to="/">Trang chủ</Link> / <Link to="/xe">Danh mục xe</Link> / <strong>{car.TenHang} {car.TenPhienBan}</strong>
        </div>

        {/* TOP PRODUCT LAYOUT */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.95fr', gap: 32, alignItems: 'start' }} className="grid-detail">
          <div className="panel" style={{ padding: 20 }}>
            <Viewer360
              colors={car.MauSac}
              selectedColor={selectedColor}
              onSelectColor={setSelectedColor}
              carName={`${car.TenHang} ${car.TenPhienBan}`}
              segment={car.PhanKhuc}
              fuel={car.NhienLieu}
              variantId={car.MaPhienBan}
            />
          </div>

          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="eyebrow" style={{ margin: 0 }}>{car.TenHang} · {car.PhanKhuc} · {car.NamSX}</span>
              <span className={`badge ${car.TonKhoSanSang > 0 ? 'badge--ok' : 'badge--used'}`}>
                {car.TonKhoSanSang > 0 ? `Sẵn giao ${car.TonKhoSanSang} xe` : car.TrangThai}
              </span>
            </div>

            <h1 style={{ margin: '0 0 10px', fontSize: 30, letterSpacing: '-0.03em', color: 'var(--navy)' }}>
              {car.TenPhienBan}
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--muted)' }}>{car.MoTaNgan}</p>

            {/* Chọn phiên bản cùng dòng xe */}
            {car.PhienBanCungDong?.length > 1 && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Phiên bản cùng dòng {car.TenDongXe}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {car.PhienBanCungDong.map((v) => (
                    <Link
                      key={v.MaPhienBan}
                      to={`/xe/${v.Slug}`}
                      className={`tab-btn ${v.MaPhienBan === car.MaPhienBan ? 'active' : ''}`}
                      style={{ height: 'auto', padding: '8px 12px', display: 'inline-block' }}
                    >
                      <div style={{ fontSize: 13 }}>{v.TenPhienBan}</div>
                      <div className="tabular" style={{ fontSize: 11.5, opacity: 0.8 }}>{formatVND(v.GiaSauKM)}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Khối giá niêm yết vs Khuyến mãi */}
            <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', padding: 18, marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}>
                <span>Giá niêm yết chính hãng</span>
                <span className="tabular" style={{ textDecoration: car.GiaKM > 0 ? 'line-through' : 'none' }}>
                  {formatVND(car.GiaNiemYet)}
                </span>
              </div>
              {car.GiaKM > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--red)', marginTop: 4 }}>
                  <span>Ưu đãi trừ trực tiếp tháng này</span>
                  <strong className="tabular">-{formatVND(car.GiaKM)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Giá bán ưu đãi</span>
                <strong className="tabular" style={{ fontSize: 26, color: 'var(--navy)' }}>
                  {formatVND(car.GiaSauKM)}
                </strong>
              </div>
            </div>

            {/* 4 nút hành động bắt buộc theo Mục 2 */}
            <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
              <Link to={`/lai-thu?variant=${car.MaPhienBan}`} className="btn btn--cta">
                <CalendarCheck size={16} /> Đăng ký lái thử
              </Link>
              <Link
                to={`/dat-coc?variant=${car.MaPhienBan}&color=${selectedColor?.MaMau || ''}`}
                className="btn btn--navy"
              >
                <ShieldCheck size={16} /> Đặt cọc giữ xe
              </Link>
              <Link to={`/du-toan-lan-banh?variant=${car.MaPhienBan}`} className="btn btn--outline">
                <Calculator size={16} /> Dự toán lăn bánh
              </Link>
              <Link to={`/tra-gop?variant=${car.MaPhienBan}`} className="btn btn--outline">
                <CreditCard size={16} /> Tư vấn trả góp
              </Link>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                style={{ flex: 1 }}
                onClick={() => toggleCompare(car.MaPhienBan, car.TenPhienBan)}
              >
                {isCompared ? <Check size={14} /> : <GitCompare size={14} />}
                {isCompared ? 'Đã thêm vào so sánh' : 'So sánh xe này'}
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                style={{ flex: 1 }}
                onClick={() => setLeadModalCar(car)}
              >
                Nhận báo giá nhanh
              </button>
            </div>

            {/* Tồn kho thực tế theo màu sơn đang chọn */}
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)', fontSize: 13 }}>
              <strong style={{ color: 'var(--navy)' }}>Tình trạng xe sẵn giao màu {selectedColor?.TenMau}:</strong>
              {readyByColor.length > 0 ? (
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: 'var(--muted)' }}>
                  {readyByColor.map((u) => (
                    <li key={u.MaXeKho} className="tabular">
                      {u.TenShowroom} — VIN kết thúc <strong>...{u.SoKhungVIN.slice(-6)}</strong>
                      {u.LaXeCu && ` (Xe Certified ${u.SoKmDaDi?.toLocaleString('vi-VN')} km · ${formatVND(u.GiaXeCu)})`}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: '6px 0 0', color: 'var(--muted)' }}>
                  Đang đặt giao từ kho tổng — liên hệ tư vấn hoặc chọn màu sơn khác để giữ chỗ ngay.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* BẢNG THÔNG SỐ KỸ THUẬT ĐA TẦNG */}
        <section className="section" style={{ paddingBottom: 32 }}>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <p className="eyebrow">Thông số kỹ thuật chuẩn nhà sản xuất</p>
              <h2>Chi tiết kỹ thuật {car.TenPhienBan}</h2>
            </div>
            <div className="tabs-row">
              {[
                ['engine', 'Động cơ & Vận hành'],
                ['size', 'Kích thước & Khung gầm'],
                ['safety', 'An toàn & ADAS'],
                ['comfort', 'Tiện nghi & Giải trí']
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={`tab-btn ${specTab === k ? 'active' : ''}`}
                  onClick={() => setSpecTab(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <tbody>
                {specTab === 'engine' && (
                  <>
                    <tr><th className="sticky-col">Động cơ</th><td>{car.ThongSo?.DongCo}</td></tr>
                    <tr><th className="sticky-col">Công suất cực đại</th><td className="tabular">{car.ThongSo?.CongSuat}</td></tr>
                    <tr><th className="sticky-col">Mô-men xoắn cực đại</th><td className="tabular">{car.ThongSo?.MomenXoan}</td></tr>
                    <tr><th className="sticky-col">Hộp số & Truyền động</th><td>{car.HopSo}</td></tr>
                    <tr><th className="sticky-col">Nhiên liệu</th><td>{car.NhienLieu}</td></tr>
                    <tr><th className="sticky-col">Mức tiêu thụ / Phạm vi</th><td className="tabular">{car.ThongSo?.TieuHaoNhienLieu}</td></tr>
                  </>
                )}
                {specTab === 'size' && (
                  <>
                    <tr><th className="sticky-col">Kích thước tổng thể (D x R x C)</th><td className="tabular">{car.ThongSo?.KichThuoc}</td></tr>
                    <tr><th className="sticky-col">Chiều dài cơ sở</th><td className="tabular">{car.ThongSo?.ChieuDaiCoSo}</td></tr>
                    <tr><th className="sticky-col">Khoảng sáng gầm xe</th><td className="tabular">{car.ThongSo?.KhoangSangGam}</td></tr>
                    <tr><th className="sticky-col">Số chỗ ngồi</th><td className="tabular">{car.SoCho} chỗ</td></tr>
                    <tr><th className="sticky-col">Phân khúc</th><td>{car.PhanKhuc}</td></tr>
                  </>
                )}
                {specTab === 'safety' && (
                  <tr><th className="sticky-col">Hệ thống an toàn chủ động (ADAS)</th><td style={{ lineHeight: 1.7 }}>{car.ThongSo?.AnToanADAS}</td></tr>
                )}
                {specTab === 'comfort' && (
                  <tr><th className="sticky-col">Trang bị tiện nghi nội thất</th><td style={{ lineHeight: 1.7 }}>{car.ThongSo?.TienNghi}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* VIDEO REVIEW THỰC TẾ */}
        <section className="section" style={{ paddingTop: 20 }}>
          <div className="panel">
            <p className="eyebrow">Đánh giá thực tế tại đường thử</p>
            <h3 style={{ margin: '0 0 16px', fontSize: 22, color: 'var(--navy)' }}>Video đánh giá {car.TenHang} {car.TenPhienBan}</h3>
            <div style={{ position: 'relative', paddingTop: '42%', background: '#0F1B29' }}>
              <iframe
                title={`Video đánh giá ${car.TenPhienBan}`}
                src={car.VideoReviewUrl}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
