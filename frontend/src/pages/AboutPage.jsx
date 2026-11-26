import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Building2, CalendarCheck, ShieldCheck } from 'lucide-react';
import { useAnimatedNumber, useInView } from '../hooks/useReveal';

const MILESTONES = [
  {
    year: '2018',
    title: 'Khởi đầu Showroom đầu tiên tại Tây Hồ, Hà Nội',
    desc: 'Khai trương tổ hợp trưng bày và xưởng dịch vụ chuẩn quốc tế diện tích 4.200m², đặt nền móng chuẩn mực minh bạch giá bán.'
  },
  {
    year: '2020',
    title: 'Mở rộng Phú Mỹ Hưng & Ra mắt AutoLux Certified',
    desc: 'Thiết lập quy trình kiểm định 176 hạng mục cho xe đã qua sử dụng, cam kết bằng văn bản không đâm đụng khung gầm và không thủy kích.'
  },
  {
    year: '2023',
    title: 'Phủ sóng 4 trung tâm kinh tế lớn toàn quốc',
    desc: 'Đưa vào vận hành đồng bộ Hà Nội, TP. Hồ Chí Minh, Đà Nẵng và Cần Thơ với hệ thống quản trị kho xe theo số khung VIN tập trung.'
  },
  {
    year: '2026',
    title: 'Chuyển đổi số toàn diện AutoLux Digital Showroom',
    desc: 'Tiên phong khóa giữ chỗ số khung VIN 48 giờ trực tuyến (Pessimistic Locking), dự toán lăn bánh thời gian thực và phòng trưng bày 3D 360°.'
  }
];

function CounterCard({ label, target, suffix = '', active }) {
  const count = useAnimatedNumber(target, active);
  return (
    <div className="kpi-card" style={{ borderTop: '3px solid var(--navy)' }}>
      <span>{label}</span>
      <strong className="tabular" style={{ fontSize: 34 }}>
        {count.toLocaleString('vi-VN')}{suffix}
      </strong>
    </div>
  );
}

export default function AboutPage() {
  const [activeYearIdx, setActiveYearIdx] = useState(3);
  const [kpiRef, kpiVisible] = useInView();
  const [storyRef, storyVisible] = useInView();
  const [valuesRef, valuesVisible] = useInView();

  useEffect(() => {
    document.title = 'Về AutoLux Việt Nam — Di sản & Triết lý Showroom';
  }, []);

  const currentMilestone = MILESTONES[activeYearIdx];

  return (
    <div>
      {/* HERO KIẾN TRÚC VỚI KEN BURNS */}
      <section className="hero" style={{ minHeight: 460 }}>
        <img
          className="hero__img hero-kenburns"
          src="https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1800&q=85"
          alt="Showroom AutoLux Việt Nam"
        />
        <div className="hero__scrim" />
        <div className="container hero__content" style={{ gridTemplateColumns: '1.4fr 0.6fr' }}>
          <div>
            <p className="eyebrow eyebrow--light">Trang giới thiệu 01 / 04 · Di sản & Thương hiệu</p>
            <h1>Kiến tạo chuẩn mực minh bạch cho ngành bán lẻ ô tô Việt Nam</h1>
            <p className="hero__desc">
              Từ triết lý đặt trải nghiệm thực tế và tính minh bạch tài chính làm trung tâm, AutoLux Việt Nam kết nối 5 thương hiệu hàng đầu với công nghệ đặt xe theo số khung VIN thời gian thực.
            </p>
            <div className="hero__actions">
              <Link to="/studio-3d" className="btn btn--cta btn--lg">Khám phá Studio 3D 360°</Link>
              <Link to="/showroom" className="btn btn--outline-light btn--lg">Hệ thống 4 Showroom</Link>
            </div>
          </div>
          <div className="hero__metrics">
            <div>
              <div className="hero__metric-label">Thương hiệu đối tác</div>
              <div className="hero__metric-val tabular">05 Hãng</div>
            </div>
            <div>
              <div className="hero__metric-label">Chuẩn bảo vệ dữ liệu</div>
              <div className="hero__metric-val">NĐ 13/2023</div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI ĐẾM SỐ ĐỘNG KHI CUỘN */}
      <section className="section section--white" ref={kpiRef}>
        <div className="container">
          <div className="grid-4">
            <CounterCard label="Showroom chuẩn 5 sao" target={4} suffix=" chi nhánh" active={kpiVisible} />
            <CounterCard label="Phiên bản xe chính hãng" target={22} suffix=" mẫu" active={kpiVisible} />
            <CounterCard label="Hạng mục kiểm định Certified" target={176} suffix=" điểm" active={kpiVisible} />
            <CounterCard label="Thời gian khóa VIN giữ chỗ" target={48} suffix=" giờ" active={kpiVisible} />
          </div>
        </div>
      </section>

      {/* CÂU CHUYỆN & SPLIT-CURTAIN REVEAL */}
      <section className="section" ref={storyRef}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 44 }}>
            <div className={`reveal-curtain ${storyVisible ? 'is-visible' : ''}`} style={{ border: '1px solid var(--border)' }}>
              <img
                src="/assets/ref/camry-xse.jpg"
                alt="Không gian trưng bày AutoLux"
                style={{ width: '100%', height: 390, objectFit: 'cover' }}
              />
            </div>

            <div className={`reveal ${storyVisible ? 'is-visible' : ''}`}>
              <p className="eyebrow">Hành trình phát triển 2018 – 2026</p>
              <h2 style={{ margin: '0 0 18px', fontSize: 34, color: 'var(--navy)', lineHeight: 1.15 }}>
                Dấu mốc kiến tạo niềm tin khách hàng
              </h2>

              {/* Thanh chọn mốc thời gian tương tác */}
              <div className="tabs-row" style={{ marginBottom: 18 }}>
                {MILESTONES.map((m, idx) => (
                  <button
                    key={m.year}
                    type="button"
                    className={`tab-btn tabular ${idx === activeYearIdx ? 'active' : ''}`}
                    onClick={() => setActiveYearIdx(idx)}
                  >
                    {m.year}
                  </button>
                ))}
              </div>

              <div className="progress-track" style={{ marginBottom: 20 }}>
                <div
                  className="progress-fill progress-fill--red"
                  style={{ width: `${((activeYearIdx + 1) / MILESTONES.length) * 100}%` }}
                />
              </div>

              <div className="panel" style={{ borderLeft: '4px solid var(--navy)' }}>
                <div className="eyebrow tabular" style={{ color: 'var(--red)' }}>Cột mốc {currentMilestone.year}</div>
                <h3 style={{ margin: '0 0 8px', fontSize: 20, color: 'var(--navy)' }}>{currentMilestone.title}</h3>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14.5 }}>{currentMilestone.desc}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 GIÁ TRỊ CỐT LÕI VỚI SWEEP HOVER */}
      <section className="section section--white" ref={valuesRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Cam kết vận hành AutoLux</p>
              <h2>Ba nguyên tắc không thỏa hiệp</h2>
            </div>
            <Link to="/cong-nghe" className="btn btn--navy">
              Tiếp theo: Công nghệ & An toàn <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Minh bạch 100% giá & số khung VIN',
                desc: 'Mọi khoản thuế trước bạ, phí biển số và khuyến mãi được công khai tự động theo tỉnh thành; mỗi đơn cọc khóa đúng một số khung VIN duy nhất.'
              },
              {
                icon: Building2,
                title: 'Trải nghiệm không rào cản (Frictionless)',
                desc: 'Khách hàng có thể dự toán lăn bánh, tính lịch trả góp từng tháng và đăng ký lái thử tận nhà mà không bị ép tạo tài khoản.'
              },
              {
                icon: Award,
                title: 'Chuẩn kiểm định 176 hạng mục',
                desc: 'Cả xe mới giao xưởng lẫn xe AutoLux Certified đều đi kèm hồ sơ kiểm định kỹ thuật rõ ràng và bảo hành chính hãng dài hạn.'
              }
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`sweep-card reveal ${valuesVisible ? 'is-visible' : ''}`}
                  style={{ '--stagger': idx }}
                >
                  <Icon size={24} color="#0F1B29" style={{ marginBottom: 14 }} />
                  <h3 style={{ margin: '0 0 8px', fontSize: 18, color: 'var(--navy)' }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 32, display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/lai-thu" className="btn btn--cta btn--lg">
              <CalendarCheck size={16} /> Đặt lịch lái thử ngay
            </Link>
            <Link to="/xe" className="btn btn--outline btn--lg">Xem toàn bộ danh mục xe</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
