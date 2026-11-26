import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, GitCompare, Menu, Phone, Shield, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MUCARDILogo from './MUCARDILogo';

const SEGMENTS = [
  {
    key: 'Sedan',
    title: 'Sedan',
    desc: 'Camry, Mazda3, E-Class',
    img: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=600&q=80'
  },
  {
    key: 'SUV',
    title: 'SUV / Crossover',
    desc: 'Tucson, Santa Fe, CX-5, GLC',
    img: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=600&q=80'
  },
  {
    key: 'MPV',
    title: 'MPV 7 chỗ',
    desc: 'Toyota Veloz Cross',
    img: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=80'
  },
  {
    key: 'Bán tải',
    title: 'Bán tải (Pickup)',
    desc: 'Toyota Hilux 4x2 / 4x4',
    img: 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=600&q=80'
  },
  {
    key: 'Xe điện',
    title: 'Xe điện (EV)',
    desc: 'VinFast VF 8, VF 9 — 0% Trước bạ',
    img: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=80'
  }
];

export default function Header() {
  const { user, compareIds } = useApp();
  const [megaOpen, setMegaOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const isStaff = user && ['Admin', 'Sales', 'Coordinator', 'Accountant'].includes(user.role);

  return (
    <header
      className="site-header"
      onMouseLeave={() => {
        setMegaOpen(false);
        setIntroOpen(false);
      }}
    >
      <div className="container header-inner">
        <Link to="/" className="brand-logo" aria-label="MUCARDI Việt Nam">
          <MUCARDILogo variant="dark" />
        </Link>

        <nav className="main-nav" aria-label="Điều hướng chính">
          <button
            type="button"
            className="nav-trigger"
            onMouseEnter={() => {
              setMegaOpen(true);
              setIntroOpen(false);
            }}
            onClick={() => {
              setMegaOpen((v) => !v);
              setIntroOpen(false);
            }}
            aria-expanded={megaOpen}
          >
            Dòng xe <ChevronDown size={15} />
          </button>

          <div
            className="nav-dropdown-wrap"
            onMouseEnter={() => {
              setIntroOpen(true);
              setMegaOpen(false);
            }}
          >
            <button
              type="button"
              className="nav-trigger"
              onClick={() => {
                setIntroOpen((v) => !v);
                setMegaOpen(false);
              }}
              aria-expanded={introOpen}
            >
              Khám phá <ChevronDown size={15} />
            </button>
            {introOpen && (
              <div className="nav-dropdown">
                <Link to="/gioi-thieu" onClick={() => setIntroOpen(false)}>
                  <strong>Về MUCARDI Việt Nam</strong>
                  <span>Di sản thương hiệu & cột mốc 2018–2026</span>
                </Link>
                <Link to="/cong-nghe" onClick={() => setIntroOpen(false)}>
                  <strong>Công nghệ & An toàn ADAS</strong>
                  <span>Mô phỏng cảm biến 360° & khóa VIN 48h</span>
                </Link>
                <Link to="/dich-vu" onClick={() => setIntroOpen(false)}>
                  <strong>Dịch vụ & MUCARDI Certified</strong>
                  <span>Hành trình 5 bước & kiểm định 176 hạng mục</span>
                </Link>
                <Link to="/uu-dai" onClick={() => setIntroOpen(false)}>
                  <strong>Ưu đãi tháng này</strong>
                  <span>Giảm đến 120 triệu & 0% trước bạ EV</span>
                </Link>
              </div>
            )}
          </div>

          <NavLink to="/xe" className="nav-link">Bảng giá</NavLink>
          <NavLink to="/studio-3d" className="nav-link">Studio 3D</NavLink>
          <NavLink to="/du-toan-lan-banh" className="nav-link">Lăn bánh</NavLink>
          <NavLink to="/tra-gop" className="nav-link">Trả góp</NavLink>
          <NavLink to="/thu-cu-doi-moi" className="nav-link">Thu cũ</NavLink>
          <NavLink to="/showroom" className="nav-link">Showroom</NavLink>
        </nav>

        <div className="header-actions">
          <a href="tel:19008868" className="hotline-chip tabular">
            <Phone size={14} /> 1900 8868
          </a>

          <Link
            to={`/so-sanh${compareIds.length ? `?ids=${compareIds.join(',')}` : ''}`}
            className="compare-trigger"
            title="So sánh xe (tối đa 4 phiên bản)"
          >
            <GitCompare size={15} />
            <span>So sánh</span>
            <span className="compare-count tabular">{compareIds.length}</span>
          </Link>

          {user ? (
            <Link
              to={isStaff ? '/admin' : '/tai-khoan'}
              className="btn btn--outline btn--sm"
              title={user.name}
            >
              {isStaff ? <Shield size={14} /> : <User size={14} />}
              <span>{isStaff ? `Quản trị (${user.role})` : user.name.split(' ').slice(-1)[0]}</span>
            </Link>
          ) : (
            <Link to="/dang-nhap" className="btn btn--outline btn--sm">
              <User size={14} /> Tài khoản
            </Link>
          )}

          <Link to="/lai-thu" className="btn btn--cta btn--sm">
            Đăng ký lái thử
          </Link>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {megaOpen && (
        <div className="mega-menu">
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <p className="eyebrow" style={{ marginBottom: 2 }}>Danh mục chính hãng 2026</p>
                <strong style={{ fontSize: 16, color: 'var(--navy)' }}>Khám phá xe theo phân khúc</strong>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => {
                    setMegaOpen(false);
                    navigate('/xe?condition=used');
                  }}
                >
                  Xe đã qua sử dụng bảo hành (Certified)
                </button>
                <button
                  type="button"
                  className="btn btn--navy btn--sm"
                  onClick={() => {
                    setMegaOpen(false);
                    navigate('/xe');
                  }}
                >
                  Xem toàn bộ 22 phiên bản
                </button>
              </div>
            </div>
            <div className="mega-grid">
              {SEGMENTS.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  className="mega-card"
                  style={{ textAlign: 'left', padding: 0 }}
                  onClick={() => {
                    setMegaOpen(false);
                    navigate(`/xe?segment=${encodeURIComponent(seg.key)}`);
                  }}
                >
                  <img src={seg.img} alt={seg.title} loading="lazy" />
                  <div className="mega-card__body">
                    <strong>{seg.title}</strong>
                    <span>{seg.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            inset: '72px 0 60px',
            background: '#FFFFFF',
            zIndex: 55,
            padding: 20,
            overflowY: 'auto',
            borderTop: '1px solid var(--border)'
          }}
        >
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              ['/', 'Trang chủ'],
              ['/gioi-thieu', 'Về MUCARDI Việt Nam'],
              ['/cong-nghe', 'Công nghệ & An toàn ADAS'],
              ['/dich-vu', 'Dịch vụ & MUCARDI Certified'],
              ['/uu-dai', 'Ưu đãi tháng này'],
              ['/xe', 'Danh mục & Bảng giá xe'],
              ['/studio-3d', 'Studio 3D 360°'],
              ['/du-toan-lan-banh', 'Dự toán chi phí lăn bánh'],
              ['/tra-gop', 'Ước tính vay trả góp'],
              ['/so-sanh', `So sánh xe (${compareIds.length})`],
              ['/lai-thu', 'Đăng ký lái thử trực tuyến'],
              ['/dat-coc', 'Đặt cọc giữ xe (48h)'],
              ['/thu-cu-doi-moi', 'Thu cũ đổi mới (Trade-in)'],
              ['/showroom', 'Hệ thống Showroom'],
              [isStaff ? '/admin' : user ? '/tai-khoan' : '/dang-nhap', isStaff ? `Cổng Quản trị (${user.role})` : 'Tài khoản / Đăng nhập']
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid var(--border)',
                  fontWeight: 600,
                  fontSize: 15
                }}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
