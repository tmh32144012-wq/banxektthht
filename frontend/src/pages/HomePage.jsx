import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calculator, Compass, MapPin, Navigation, Phone } from 'lucide-react';
import { apiFetch } from '../api/client';
import CarCard from '../components/CarCard';
import Viewer360 from '../components/Viewer360';
import ShowcaseCarousel from '../components/ShowcaseCarousel';
import { formatDateOnly, formatVND } from '../utils/format';

const HERO_SLIDES = [
  {
    eyebrow: 'Mercedes-Benz GLC 2026 · Phân phối chính hãng',
    title: 'Chuẩn mực SUV hạng sang thế hệ mới',
    desc: 'Công nghệ Mild-Hybrid 48V EQ Boost, hệ thống 15 loa Burmester 3D và giữ chỗ số khung VIN trực tuyến trong 48 giờ tại AutoLux Việt Nam.',
    slug: 'mercedes-benz-glc-300-4matic',
    img: 'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1800&q=85',
    metrics: [
      ['Giá ưu đãi từ', '2,699 tỷ VNĐ'],
      ['Công suất', '258 + 23 HP'],
      ['Khuyến mãi', '100 triệu VNĐ']
    ]
  },
  {
    eyebrow: 'VinFast VF 8 Plus 2026 · Miễn 100% lệ phí trước bạ',
    title: 'Hiệu năng thuần điện 402 mã lực',
    desc: 'Dẫn động 2 cầu toàn thời gian AWD, tiết kiệm hơn 150 triệu đồng chi phí lăn bánh tại Hà Nội & TP. Hồ Chí Minh.',
    slug: 'vinfast-vf-8-plus',
    img: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1800&q=85',
    metrics: [
      ['Giá sau ưu đãi', '1,210 tỷ VNĐ'],
      ['Thuế trước bạ EV', '0%'],
      ['Phạm vi WLTP', '457 km / sạc']
    ]
  },
  {
    eyebrow: 'Toyota Camry 2.5 HEV TOP 2026 · Hybrid thế hệ 5',
    title: 'Đẳng cấp thương gia, chỉ 4.2L/100km',
    desc: 'Không gian hàng ghế sau chỉnh điện độc lập, gói an toàn Toyota Safety Sense 3.0 cùng bảo hành pin Hybrid dài hạn.',
    slug: 'toyota-camry-2-5-hev-top',
    img: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1800&q=85',
    metrics: [
      ['Giá sau ưu đãi', '1,490 tỷ VNĐ'],
      ['Tiêu hao nhiên liệu', '4,2 L/100km'],
      ['Ưu đãi tháng này', '40 triệu VNĐ']
    ]
  }
];

export default function HomePage() {
  const navigate = useNavigate();
  const [slideIdx, setSlideIdx] = useState(0);
  const [cars, setCars] = useState([]);
  const [brands, setBrands] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [news, setNews] = useState([]);
  const [feeConfigs, setFeeConfigs] = useState([]);

  const [segmentTab, setSegmentTab] = useState('all');
  const [search, setSearch] = useState({ brand: 'all', segment: 'all', fuel: 'all', maxPrice: '', q: '' });

  // Quick on-road widget state
  const [quickVariantId, setQuickVariantId] = useState(2);
  const [quickProvince, setQuickProvince] = useState('Hà Nội');
  const [quickResult, setQuickResult] = useState(null);

  // 360 showcase state
  const [studioCarId, setStudioCarId] = useState(20);
  const [studioColor, setStudioColor] = useState(null);

  // News reader modal
  const [activeArticle, setActiveArticle] = useState(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    document.title = 'AutoLux Việt Nam — Hệ thống Showroom Ô tô Chính hãng';
    Promise.all([
      apiFetch('/cars'),
      apiFetch('/brands'),
      apiFetch('/showrooms'),
      apiFetch('/news'),
      apiFetch('/fee-configs')
    ])
      .then(([carsRes, brandsRes, srRes, newsRes, feeRes]) => {
        setCars(carsRes.data);
        setBrands(brandsRes.data);
        setShowrooms(srRes.data);
        setNews(newsRes.data);
        setFeeConfigs(feeRes.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length), 7000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!quickVariantId) return;
    apiFetch('/finance/on-road', {
      method: 'POST',
      body: JSON.stringify({ maPhienBan: quickVariantId, tinhThanh: quickProvince })
    })
      .then((res) => setQuickResult(res.data))
      .catch(() => {});
  }, [quickVariantId, quickProvince]);

  const studioCar = cars.find((c) => c.MaPhienBan === Number(studioCarId)) || cars[0];
  useEffect(() => {
    if (studioCar?.MauSac?.length) setStudioColor(studioCar.MauSac[0]);
  }, [studioCar?.MaPhienBan]);

  const filteredByTab =
    segmentTab === 'all'
      ? cars.slice(0, 6)
      : segmentTab === 'used'
        ? cars.filter((c) => c.CoXeCu)
        : cars.filter((c) => c.PhanKhuc === segmentTab).slice(0, 6);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.brand !== 'all') params.set('brand', search.brand);
    if (search.segment !== 'all') params.set('segment', search.segment);
    if (search.fuel !== 'all') params.set('fuel', search.fuel);
    if (search.maxPrice) params.set('maxPrice', search.maxPrice);
    if (search.q.trim()) params.set('q', search.q.trim());
    navigate(`/xe?${params.toString()}`);
  };

  const handleFindNearestShowroom = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await apiFetch(`/showrooms?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
          setShowrooms(res.data);
        } finally {
          setLocating(false);
        }
      },
      async () => {
        // Fallback tọa độ trung tâm Hà Nội nếu trình duyệt từ chối GPS
        const res = await apiFetch('/showrooms?lat=21.0285&lng=105.8542');
        setShowrooms(res.data);
        setLocating(false);
      }
    );
  };

  const hero = HERO_SLIDES[slideIdx];
  const primaryShowroom = showrooms[0];

  return (
    <>
      {/* 1. HERO CAROUSEL */}
      <section className="hero">
        <img className="hero__img" src={hero.img} alt={hero.title} />
        <div className="hero__scrim" />
        <div className="container hero__content">
          <div>
            <p className="eyebrow eyebrow--light">{hero.eyebrow}</p>
            <h1>{hero.title}</h1>
            <p className="hero__desc">{hero.desc}</p>
            <div className="hero__actions">
              <Link to="/lai-thu" className="btn btn--cta btn--lg">
                Đăng ký lái thử
              </Link>
              <Link to={`/xe/${hero.slug}`} className="btn btn--outline-light btn--lg">
                Khám phá chi tiết <ArrowRight size={16} />
              </Link>
              <Link to="/dat-coc" className="btn btn--outline-light btn--lg">
                Đặt cọc giữ xe 48h
              </Link>
            </div>
            <div className="hero__dots" role="tablist" aria-label="Chọn slide giới thiệu">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.slug}
                  type="button"
                  className={`hero__dot ${idx === slideIdx ? 'active' : ''}`}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
                />
              ))}
            </div>
          </div>

          <div className="hero__metrics">
            {hero.metrics.map(([label, val]) => (
              <div key={label}>
                <div className="hero__metric-label">{label}</div>
                <div className="hero__metric-val tabular">{val}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. THANH TÌM KIẾM & LỌC NHANH */}
      <section className="search-bar-wrap">
        <div className="container">
          <form className="search-bar" onSubmit={handleQuickSearch}>
            <div className="field">
              <label>Hãng xe</label>
              <select value={search.brand} onChange={(e) => setSearch({ ...search, brand: e.target.value })}>
                <option value="all">Tất cả 5 hãng</option>
                {brands.map((b) => (
                  <option key={b.MaHang} value={b.TenHang}>{b.TenHang}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Phân khúc</label>
              <select value={search.segment} onChange={(e) => setSearch({ ...search, segment: e.target.value })}>
                <option value="all">Mọi phân khúc</option>
                {['Sedan', 'SUV', 'MPV', 'Bán tải', 'Xe điện'].map((seg) => (
                  <option key={seg} value={seg}>{seg}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Nhiên liệu</label>
              <select value={search.fuel} onChange={(e) => setSearch({ ...search, fuel: e.target.value })}>
                <option value="all">Tất cả động cơ</option>
                {['Xăng', 'Dầu', 'Hybrid', 'Điện'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Tầm giá tối đa</label>
              <select value={search.maxPrice} onChange={(e) => setSearch({ ...search, maxPrice: e.target.value })}>
                <option value="">Không giới hạn</option>
                <option value="800000000">Dưới 800 triệu</option>
                <option value="1200000000">Dưới 1,2 tỷ</option>
                <option value="2000000000">Dưới 2 tỷ</option>
                <option value="3000000000">Dưới 3 tỷ</option>
              </select>
            </div>

            <div className="field">
              <label>Từ khóa mẫu xe</label>
              <input
                type="search"
                value={search.q}
                onChange={(e) => setSearch({ ...search, q: e.target.value })}
                placeholder="Camry, Tucson, CX-5, VF 8, GLC..."
              />
            </div>

            <button type="submit" className="btn btn--navy">
              Tìm xe ngay
            </button>
          </form>
        </div>
      </section>

      {/* 2B. 4 TRANG GIỚI THIỆU TỰ ĐỘNG LƯỚT QUA LẠI */}
      <ShowcaseCarousel />

      {/* 3. LƯỚI DANH MỤC XE THEO PHÂN KHÚC */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Danh mục phân phối chính hãng</p>
              <h2>Mẫu xe nổi bật tại AutoLux</h2>
            </div>
            <div className="tabs-row">
              {[
                ['all', 'Nổi bật'],
                ['Sedan', 'Sedan'],
                ['SUV', 'SUV'],
                ['MPV', 'MPV'],
                ['Bán tải', 'Bán tải'],
                ['Xe điện', 'Xe điện (EV)'],
                ['used', 'Xe cũ Certified']
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`tab-btn ${segmentTab === key ? 'active' : ''}`}
                  onClick={() => setSegmentTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="car-grid">
            {filteredByTab.map((car) => (
              <CarCard key={car.MaPhienBan} car={car} />
            ))}
          </div>

          <div style={{ marginTop: 32, display: 'flex', justifyContent: 'center' }}>
            <Link to="/xe" className="btn btn--outline btn--lg">
              Xem toàn bộ {cars.length} phiên bản xe <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. WIDGET TÍNH NHANH GIÁ LĂN BÁNH */}
      <section className="section section--white">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <p className="eyebrow">Công cụ tài chính minh bạch · FR05</p>
              <h2 style={{ margin: '0 0 14px', fontSize: 34, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
                Dự toán chi phí lăn bánh theo đúng tỉnh thành
              </h2>
              <p style={{ color: 'var(--muted)', marginBottom: 24 }}>
                Tự động áp dụng biểu phí trước bạ (12% Hà Nội/TP.HCM, 10% tỉnh khác, 0% xe điện EV), phí cấp biển theo Thông tư 60/2023/TT-BTC và trừ trực tiếp khuyến mãi đại lý. Không cần đăng nhập.
              </p>

              <div style={{ display: 'grid', gap: 14 }}>
                <div className="field">
                  <label>Chọn phiên bản xe</label>
                  <select value={quickVariantId} onChange={(e) => setQuickVariantId(Number(e.target.value))}>
                    {cars.map((c) => (
                      <option key={c.MaPhienBan} value={c.MaPhienBan}>
                        {c.TenHang} {c.TenPhienBan} — {formatVND(c.GiaNiemYet)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Nơi đăng ký biển số</label>
                  <select value={quickProvince} onChange={(e) => setQuickProvince(e.target.value)}>
                    {feeConfigs.map((f) => (
                      <option key={f.MaCauHinhPhi} value={f.TinhThanh}>
                        {f.TinhThanh} (Trước bạ {Math.round(f.TyLeTruocBa * 100)}% · Biển {formatVND(f.PhiBienSo)})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  <Link
                    to={`/du-toan-lan-banh?variant=${quickVariantId}&province=${encodeURIComponent(quickProvince)}`}
                    className="btn btn--navy"
                  >
                    <Calculator size={16} /> Xem bảng chi tiết & Bảo hiểm
                  </Link>
                  <Link to={`/tra-gop?variant=${quickVariantId}`} className="btn btn--outline">
                    Tính vay trả góp
                  </Link>
                </div>
              </div>
            </div>

            <div className="panel panel--navy">
              <p className="eyebrow eyebrow--light">Kết quả dự toán tức thời ({quickProvince})</p>
              {quickResult ? (
                <>
                  <div className="tabular" style={{ fontSize: 34, fontWeight: 700, marginBottom: 18 }}>
                    {formatVND(quickResult.tongChiPhiLanBanh)}
                  </div>
                  <div style={{ display: 'grid', gap: 10, fontSize: 13.5, borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: 16 }}>
                    {[
                      ['Giá niêm yết', formatVND(quickResult.breakdown.giaNiemYet)],
                      [
                        `Lệ phí trước bạ (${Math.round(quickResult.breakdown.tyLeTruocBa * 100)}%)`,
                        quickResult.isEV ? '0 VNĐ (Miễn thuế EV)' : formatVND(quickResult.breakdown.thueTruocBa)
                      ],
                      ['Phí cấp biển số', formatVND(quickResult.breakdown.phiBienSo)],
                      ['Đăng kiểm + Đường bộ (12T) + BH TNDS', formatVND(quickResult.breakdown.phiDangKiem + quickResult.breakdown.phiDuongBo + quickResult.breakdown.baoHiemTNDS)],
                      ['Ưu đãi đại lý trừ trực tiếp', `-${formatVND(quickResult.breakdown.khuyenMai)}`]
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span style={{ color: '#B8C5D6' }}>{k}</span>
                        <strong className="tabular">{v}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ color: '#9FB1C5' }}>Đang tải biểu phí...</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. KHU VỰC XEM GÓC NHÌN 360° */}
      <section className="section section--navy">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow eyebrow--light">AutoLux Digital Studio</p>
              <h2>Trải nghiệm ngoại thất, nội thất & góc xoay 360°</h2>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select
                value={studioCarId}
                onChange={(e) => setStudioCarId(Number(e.target.value))}
                style={{
                  height: 42,
                  padding: '0 14px',
                  background: '#1B2D42',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.22)'
                }}
              >
                {cars.slice(0, 12).map((c) => (
                  <option key={c.MaPhienBan} value={c.MaPhienBan}>
                    {c.TenHang} {c.TenPhienBan}
                  </option>
                ))}
              </select>
              {studioCar && (
                <Link to={`/xe/${studioCar.Slug}`} className="btn btn--cta">
                  Xem chi tiết xe
                </Link>
              )}
            </div>
          </div>

          {studioCar && (
            <Viewer360
              colors={studioCar.MauSac}
              selectedColor={studioColor}
              onSelectColor={setStudioColor}
              carName={`${studioCar.TenHang} ${studioCar.TenPhienBan}`}
              segment={studioCar.PhanKhuc}
              fuel={studioCar.NhienLieu}
              variantId={studioCar.MaPhienBan}
            />
          )}
        </div>
      </section>

      {/* 6. TIN TỨC & ĐÁNH GIÁ XE */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Tạp chí & Đánh giá chuyên sâu</p>
              <h2>Tin tức thị trường & Trải nghiệm thực tế</h2>
            </div>
          </div>

          <div className="grid-4">
            {news.map((art) => (
              <article
                key={art.MaBaiViet}
                className="car-card"
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveArticle(art)}
              >
                <div className="car-card__media">
                  <img src={art.AnhDaiDien} alt={art.TieuDe} loading="lazy" />
                  <div className="car-card__badges">
                    <span className="badge">{art.DanhMuc}</span>
                  </div>
                </div>
                <div className="car-card__body" style={{ padding: 18 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 6 }}>
                    {formatDateOnly(art.NgayDang)} · {art.TacGia}
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 16, lineHeight: 1.35, color: 'var(--navy)' }}>
                    {art.TieuDe}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{art.TomTat}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. BẢN ĐỒ TÌM SHOWROOM GẦN NHẤT */}
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Mạng lưới đại lý ủy quyền · FR11</p>
              <h2>Hệ thống Showroom AutoLux toàn quốc</h2>
            </div>
            <button type="button" className="btn btn--navy" onClick={handleFindNearestShowroom} disabled={locating}>
              <Compass size={16} />
              {locating ? 'Đang định vị GPS...' : 'Tìm showroom gần vị trí của tôi'}
            </button>
          </div>

          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            <div style={{ display: 'grid', gap: 14 }}>
              {showrooms.map((sr) => (
                <div key={sr.MaShowroom} className="panel" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 16, color: 'var(--navy)' }}>{sr.TenShowroom}</strong>
                    {sr.KhoangCachKm !== undefined ? (
                      <span className="badge badge--ok tabular">Cách {sr.KhoangCachKm} km</span>
                    ) : (
                      <span className="badge">{sr.TinhThanh}</span>
                    )}
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: 13.5, color: 'var(--muted)' }}>
                    <MapPin size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                    {sr.DiaChi}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 13 }}>
                    <span className="tabular">
                      <Phone size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                      {sr.Hotline} · {sr.GioMoCua}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sr.ToaDoGPS)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn--outline btn--sm"
                      >
                        <Navigation size={13} /> Chỉ đường
                      </a>
                      <Link to={`/lai-thu?showroom=${sr.MaShowroom}`} className="btn btn--cta btn--sm">
                        Đặt lái thử
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="panel" style={{ padding: 0, overflow: 'hidden', minHeight: 420 }}>
              {primaryShowroom && (
                <iframe
                  title={`Bản đồ ${primaryShowroom.TenShowroom}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(primaryShowroom.ToaDoGPS)}&z=14&output=embed`}
                  style={{ width: '100%', height: '100%', minHeight: 420, border: 0 }}
                  loading="lazy"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {activeArticle && (
        <div className="modal-backdrop" onClick={() => setActiveArticle(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">{activeArticle.DanhMuc} · {formatDateOnly(activeArticle.NgayDang)}</p>
            <h3 style={{ margin: '0 0 12px', fontSize: 24, color: 'var(--navy)' }}>{activeArticle.TieuDe}</h3>
            <img
              src={activeArticle.AnhDaiDien}
              alt={activeArticle.TieuDe}
              style={{ width: '100%', height: 240, objectFit: 'cover', marginBottom: 16 }}
            />
            <p style={{ fontWeight: 600 }}>{activeArticle.TomTat}</p>
            <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{activeArticle.NoiDung}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
              <button type="button" className="btn btn--navy" onClick={() => setActiveArticle(null)}>
                Đóng bài viết
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
