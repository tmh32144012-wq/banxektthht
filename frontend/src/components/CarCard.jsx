import React from 'react';
import { Link } from 'react-router-dom';
import { Check, GitCompare, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

export default function CarCard({ car }) {
  const { user, compareIds, toggleCompare, toggleFavorite, setLeadModalCar } = useApp();
  const isCompared = compareIds.includes(car.MaPhienBan);
  const isFav = user?.favorites?.includes(car.MaPhienBan);

  return (
    <article className="car-card">
      <div className="car-card__media">
        <Link to={`/xe/${car.Slug}`}>
          <img src={car.AnhDaiDien} alt={`${car.TenHang} ${car.TenPhienBan}`} loading="lazy" />
        </Link>
        <div className="car-card__badges">
          {car.NhienLieu === 'Điện' && <span className="badge badge--ev">EV · 0% Trước bạ</span>}
          {car.GiaKM > 0 && (
            <span className="badge badge--promo tabular">
              -{Math.round(car.GiaKM / 1_000_000)} tr
            </span>
          )}
          {car.CoXeCu && <span className="badge badge--used">Có xe Certified</span>}
        </div>
        <button
          type="button"
          className={`fav-btn ${isFav ? 'active' : ''}`}
          onClick={() => toggleFavorite(car.MaPhienBan)}
          aria-label="Lưu xe yêu thích"
          title="Lưu xe yêu thích"
        >
          <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="car-card__body">
        <div className="car-card__meta">
          <span>{car.TenHang} · {car.PhanKhuc}</span>
          <span className="tabular">{car.TonKhoSanSang > 0 ? `Sẵn ${car.TonKhoSanSang} xe` : car.TrangThai}</span>
        </div>

        <Link to={`/xe/${car.Slug}`}>
          <h3 className="car-card__title">{car.TenPhienBan}</h3>
        </Link>

        <div className="car-card__specs">
          <div>
            <span>Nhiên liệu</span>
            <strong>{car.NhienLieu}</strong>
          </div>
          <div>
            <span>Số chỗ</span>
            <strong className="tabular">{car.SoCho} chỗ</strong>
          </div>
          <div>
            <span>Công suất</span>
            <strong className="tabular">{car.ThongSo?.CongSuat?.split('/')[0]?.trim() || '—'}</strong>
          </div>
        </div>

        <div className="price-block">
          {car.GiaKM > 0 && (
            <span className="price-old tabular">{formatVND(car.GiaNiemYet)}</span>
          )}
          <div className="price-main tabular">{formatVND(car.GiaSauKM)}</div>
        </div>

        <div className="car-card__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => toggleCompare(car.MaPhienBan, car.TenPhienBan)}
          >
            {isCompared ? <Check size={14} /> : <GitCompare size={14} />}
            {isCompared ? 'Đã chọn' : 'So sánh'}
          </button>
          <Link to={`/xe/${car.Slug}`} className="btn btn--navy btn--sm">
            Chi tiết xe
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setLeadModalCar(car)}
          style={{
            marginTop: 8,
            border: 0,
            background: 'transparent',
            color: 'var(--muted)',
            fontSize: 12.5,
            fontWeight: 600,
            padding: '4px 0',
            textDecoration: 'underline',
            textAlign: 'left'
          }}
        >
          Nhận báo giá lăn bánh & ưu đãi tháng này →
        </button>
      </div>
    </article>
  );
}
