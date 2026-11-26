import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Clock, ShieldCheck, Tag } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

function getMonthEndRemaining() {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const diff = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    mins: Math.floor((diff % 3600) / 60),
    secs: diff % 60
  };
}

export default function OffersPage() {
  const { setLeadModalCar } = useApp();
  const [cars, setCars] = useState([]);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'high' | 'ev' | 'sedan_suv'
  const [countdown, setCountdown] = useState(getMonthEndRemaining);

  useEffect(() => {
    document.title = 'Ưu đãi & Đặc quyền Tháng này — AutoLux Việt Nam';
    apiFetch('/cars')
      .then((res) => setCars(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCountdown(getMonthEndRemaining()), 1000);
    return () => clearInterval(t);
  }, []);

  const promoCars = useMemo(() => {
    const withPromo = cars.filter((c) => c.GiaKM > 0).sort((a, b) => b.GiaKM - a.GiaKM);
    if (filterType === 'high') return withPromo.filter((c) => c.GiaKM >= 50_000_000);
    if (filterType === 'ev') return withPromo.filter((c) => c.NhienLieu === 'Điện');
    if (filterType === 'sedan_suv') return withPromo.filter((c) => ['Sedan', 'SUV'].includes(c.PhanKhuc));
    return withPromo;
  }, [cars, filterType]);

  return (
    <div>
      {/* HERO ƯU ĐÃI + ĐẾM NGƯỢC CUỐI THÁNG */}
      <section className="hero" style={{ minHeight: 400 }}>
        <img
          className="hero__img hero-kenburns"
          src="https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1800&q=85"
          alt="Chương trình ưu đãi AutoLux"
        />
        <div className="hero__scrim" />
        <div className="container hero__content" style={{ gridTemplateColumns: '1.35fr 0.65fr' }}>
          <div>
            <p className="eyebrow eyebrow--light">Trang giới thiệu 04 / 04 · Đặc quyền & Khuyến mãi</p>
            <h1>Ưu đãi trừ trực tiếp đến 120 triệu VNĐ trong tháng</h1>
            <p className="hero__desc">
              Áp dụng đồng thời cho đặt cọc trực tuyến giữ xe 48 giờ, miễn 100% lệ phí trước bạ xe điện và gói trợ giá Thu cũ đổi mới đến 30 triệu VNĐ.
            </p>
            <div className="hero__actions">
              <Link to="/dat-coc" className="btn btn--cta btn--lg">Đặt cọc giữ ưu đãi ngay</Link>
              <Link to="/thu-cu-doi-moi" className="btn btn--outline-light btn--lg">Nhận trợ giá đổi xe 30tr</Link>
            </div>
          </div>

          <div className="panel" style={{ background: 'rgba(15, 27, 41, 0.92)', borderColor: 'rgba(255,255,255,0.22)', color: '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#FCA5A5', fontWeight: 700, marginBottom: 10 }}>
              <Clock size={14} /> THỜI GIAN ÁP DỤNG ƯU ĐÃI THÁNG NÀY
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, textAlign: 'center' }}>
              {[
                [countdown.days, 'Ngày'],
                [countdown.hours, 'Giờ'],
                [countdown.mins, 'Phút'],
                [countdown.secs, 'Giây']
              ].map(([val, lbl]) => (
                <div key={lbl} style={{ border: '1px solid rgba(255,255,255,0.2)', padding: '10px 4px' }}>
                  <div className="tabular" style={{ fontSize: 24, fontWeight: 800 }}>
                    {String(val).padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: 11, color: '#9FB1C5' }}>{lbl}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* THANH CHỮ CHẠY MARQUEE ĐẶC QUYỀN */}
      <div className="marquee-wrap" aria-label="Điểm nhấn ưu đãi">
        <div className="marquee-track">
          {[
            'MERCEDES-BENZ E 300 AMG GIẢM TRỰC TIẾP 120 TRIỆU',
            'GLC 300 4MATIC ƯU ĐÃI 100 TRIỆU VNĐ',
            'VINFAST VF 8 & VF 9 MIỄN 100% LỆ PHÍ TRƯỚC BẠ + GIẢM ĐẾN 80 TRIỆU',
            'THU CŨ ĐỔI MỚI TRỢ GIÁ THÊM 15 – 30 TRIỆU VNĐ',
            'LÃI SUẤT VAY NĂM ĐẦU CHỈ TỪ 7.3%/NĂM TẠI VIETCOMBANK & TECHCOMBANK'
          ]
            .concat([
              'MERCEDES-BENZ E 300 AMG GIẢM TRỰC TIẾP 120 TRIỆU',
              'GLC 300 4MATIC ƯU ĐÃI 100 TRIỆU VNĐ',
              'VINFAST VF 8 & VF 9 MIỄN 100% LỆ PHÍ TRƯỚC BẠ + GIẢM ĐẾN 80 TRIỆU',
              'THU CŨ ĐỔI MỚI TRỢ GIÁ THÊM 15 – 30 TRIỆU VNĐ',
              'LÃI SUẤT VAY NĂM ĐẦU CHỈ TỪ 7.3%/NĂM TẠI VIETCOMBANK & TECHCOMBANK'
            ])
            .map((text, idx) => (
              <span key={idx}>• {text}</span>
            ))}
        </div>
      </div>

      {/* DANH SÁCH XE ĐANG ƯU ĐÃI TRỰC TIẾP TỪ API */}
      <section className="section">
        <div className="container">
          <div className="section-header" style={{ marginBottom: 24 }}>
            <div>
              <p className="eyebrow">Cập nhật theo bảng giá thực tế từ hệ thống</p>
              <h2>Danh sách xe áp dụng ưu đãi ({promoCars.length} phiên bản)</h2>
            </div>

            <div className="tabs-row">
              {[
                ['all', 'Tất cả ưu đãi'],
                ['high', 'Giảm từ 50 triệu'],
                ['ev', 'Xe điện EV (0% Trước bạ)'],
                ['sedan_suv', 'Sedan & SUV']
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={`tab-btn ${filterType === k ? 'active' : ''}`}
                  onClick={() => setFilterType(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="car-grid">
            {promoCars.map((car) => (
              <article key={car.MaPhienBan} className="sweep-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div className="car-card__media">
                  <Link to={`/xe/${car.Slug}`}>
                    <img src={car.AnhDaiDien} alt={car.TenPhienBan} loading="lazy" />
                  </Link>
                  <div className="car-card__badges">
                    <span className="badge badge--promo tabular">
                      <Tag size={11} style={{ marginRight: 4 }} /> Giảm {formatVND(car.GiaKM)}
                    </span>
                    {car.NhienLieu === 'Điện' && <span className="badge badge--ev">0% Trước bạ</span>}
                  </div>
                </div>

                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div className="car-card__meta">
                    <span>{car.TenHang} · {car.PhanKhuc}</span>
                    <span className="tabular">{car.TonKhoSanSang > 0 ? `Sẵn ${car.TonKhoSanSang} xe` : car.TrangThai}</span>
                  </div>
                  <Link to={`/xe/${car.Slug}`}>
                    <h3 className="car-card__title">{car.TenPhienBan}</h3>
                  </Link>
                  <div className="price-block">
                    <span className="price-old tabular">{formatVND(car.GiaNiemYet)}</span>
                    <div className="price-main tabular">{formatVND(car.GiaSauKM)}</div>
                  </div>

                  <div style={{ marginTop: 'auto', display: 'grid', gap: 8 }}>
                    <div className="grid-2" style={{ gap: 8 }}>
                      <Link to={`/du-toan-lan-banh?variant=${car.MaPhienBan}`} className="btn btn--outline btn--sm">
                        <Calculator size={13} /> Lăn bánh
                      </Link>
                      <Link to={`/dat-coc?variant=${car.MaPhienBan}`} className="btn btn--cta btn--sm">
                        <ShieldCheck size={13} /> Giữ ưu đãi
                      </Link>
                    </div>
                    <button type="button" className="btn btn--navy btn--sm" onClick={() => setLeadModalCar(car)}>
                      Nhận báo giá trọn gói
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
