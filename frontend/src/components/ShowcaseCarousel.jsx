import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const INTRO_SLIDES = [
  {
    num: '01',
    tag: 'Thương hiệu & Di sản',
    title: 'Về AutoLux Việt Nam — Chuẩn mực minh bạch từ 2018',
    desc: '4 Showroom chuẩn 5 sao tại Hà Nội, TP.HCM, Đà Nẵng và Cần Thơ, phân phối 5 hãng xe chính hãng cùng kho xe quản lý trực tiếp theo số khung VIN.',
    stats: [
      ['Showroom toàn quốc', '04 Chi nhánh'],
      ['Phiên bản phân phối', '22 Mẫu xe'],
      ['Tiêu chuẩn kiểm định', '176 Hạng mục']
    ],
    img: '/assets/ref/camry-xse.jpg',
    to: '/gioi-thieu',
    cta: 'Xem trang Giới thiệu'
  },
  {
    num: '02',
    tag: 'Công nghệ & An toàn',
    title: 'An toàn chủ động ADAS 360° & Khóa số khung VIN 48h',
    desc: 'Trải nghiệm mô phỏng Radar ADAS trực quan (AEB, LKA, BSM, Camera 360°), kiến trúc Pessimistic Locking chống đặt cọc trùng xe và bảo mật GPLX theo NĐ 13/2023.',
    stats: [
      ['Gói an toàn chủ động', 'ADAS Cấp độ 2'],
      ['Khóa giữ chỗ VIN', '15p → 48 giờ'],
      ['Xác thực thanh toán', 'HMAC-SHA512']
    ],
    img: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1400&q=85',
    to: '/cong-nghe',
    cta: 'Khám phá Công nghệ'
  },
  {
    num: '03',
    tag: 'Dịch vụ & Hậu mãi',
    title: 'Quy trình sở hữu 5 bước & AutoLux Certified 176 điểm',
    desc: 'Đồng hành trọn vòng đời xe từ lái thử tận nhà, bảo dưỡng chính hãng, cứu hộ 24/7 đến chương trình Thu cũ đổi mới thẩm định 6 góc ảnh trong 60 phút.',
    stats: [
      ['Bảo hành Certified', '12 Tháng'],
      ['Cứu hộ khẩn cấp', '24/7 Toàn quốc'],
      ['Trợ giá đổi xe mới', '15 – 30 Triệu']
    ],
    img: 'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1400&q=85',
    to: '/dich-vu',
    cta: 'Xem Dịch vụ & Hậu mãi'
  },
  {
    num: '04',
    tag: 'Đặc quyền Tháng này',
    title: 'Ưu đãi trừ trực tiếp đến 120 triệu & 0% Trước bạ EV',
    desc: 'Cập nhật trực tiếp bảng ưu đãi theo thời gian thực cho toàn bộ 22 phiên bản, kèm gói vay ưu đãi năm đầu chỉ từ 7.3%/năm tại 4 ngân hàng liên kết.',
    stats: [
      ['Ưu đãi tối đa', '120 Triệu VNĐ'],
      ['Thuế trước bạ xe điện', '0% Miễn phí'],
      ['Lãi suất năm đầu', 'Từ 7.3%/năm']
    ],
    img: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=85',
    to: '/uu-dai',
    cta: 'Săn Ưu đãi tháng này'
  }
];

const INTERVAL_MS = 5000;

export default function ShowcaseCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % INTRO_SLIDES.length);
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const goPrev = () => setActiveIdx((prev) => (prev - 1 + INTRO_SLIDES.length) % INTRO_SLIDES.length);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % INTRO_SLIDES.length);

  return (
    <section
      className="section section--white"
      style={{ padding: '56px 0' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Khám phá hệ sinh thái AutoLux Việt Nam</p>
            <h2>4 Giá trị cốt lõi — Trình diễn tự động</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setPaused((v) => !v)}
              aria-label={paused ? 'Tiếp tục tự lướt' : 'Tạm dừng tự lướt'}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              <span>{paused ? 'Tiếp tục' : 'Tự lướt'}</span>
            </button>
            <button type="button" className="btn btn--outline btn--sm" onClick={goPrev} aria-label="Slide trước">
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="btn btn--outline btn--sm" onClick={goNext} aria-label="Slide tiếp theo">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Khung lướt ngang 4 trang giới thiệu */}
        <div className="showcase-viewport">
          <div
            className="showcase-track"
            style={{ transform: `translateX(-${activeIdx * 100}%)` }}
          >
            {INTRO_SLIDES.map((slide) => (
              <div key={slide.num} className="showcase-slide">
                <div className="showcase-slide__media">
                  <img src={slide.img} alt={slide.title} />
                  <span className="showcase-slide__num tabular">{slide.num} / 04</span>
                </div>
                <div className="showcase-slide__body">
                  <p className="eyebrow" style={{ color: 'var(--red)' }}>{slide.tag}</p>
                  <h3>{slide.title}</h3>
                  <p className="showcase-slide__desc">{slide.desc}</p>

                  <div className="showcase-slide__stats">
                    {slide.stats.map(([lbl, val]) => (
                      <div key={lbl}>
                        <span>{lbl}</span>
                        <strong className="tabular">{val}</strong>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 'auto' }}>
                    <Link to={slide.to} className="btn btn--cta">
                      {slide.cta} <ArrowRight size={15} />
                    </Link>
                    <Link to="/lai-thu" className="btn btn--outline">
                      Đăng ký lái thử
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Tab chỉ báo có thanh chạy tiến trình */}
        <div className="showcase-tabs">
          {INTRO_SLIDES.map((slide, idx) => (
            <button
              key={slide.num}
              type="button"
              className={`showcase-tab ${idx === activeIdx ? 'active' : ''}`}
              onClick={() => setActiveIdx(idx)}
            >
              <div className="showcase-tab__bar">
                <span
                  key={`${activeIdx}-${paused}`}
                  className={idx === activeIdx && !paused ? 'is-running' : ''}
                  style={{
                    width: idx === activeIdx ? (paused ? '100%' : undefined) : '0%'
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="tabular" style={{ fontSize: 11, fontWeight: 800, color: idx === activeIdx ? 'var(--red)' : 'var(--muted)' }}>
                  {slide.num}
                </span>
                <strong>{slide.tag}</strong>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
