import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, PhoneCall, Repeat, ShieldCheck, Wrench } from 'lucide-react';
import { useInView } from '../hooks/useReveal';

const OWNERSHIP_STEPS = [
  {
    step: '01',
    title: 'Tư vấn & Dự toán minh bạch',
    desc: 'Chọn dòng xe, so sánh 2–4 phiên bản và tự tính chính xác chi phí lăn bánh theo tỉnh thành cùng lịch trả góp dư nợ giảm dần.'
  },
  {
    step: '02',
    title: 'Lái thử tại Showroom hoặc Tận nhà',
    desc: 'Chọn khung giờ trực tuyến có kiểm tra chống trùng lịch 90 phút; nhận mã hẹn QR ngay qua SMS/Zalo.'
  },
  {
    step: '03',
    title: 'Đặt cọc giữ đúng Số khung VIN 48h',
    desc: 'Thanh toán cọc 10–20 triệu qua VNPay/VietQR/MoMo; số khung VIN vật lý tại showroom được khóa độc quyền trong 48 giờ.'
  },
  {
    step: '04',
    title: 'Ký HĐMB & Bàn giao chuẩn 5 sao',
    desc: 'Kế toán xác nhận giao dịch, hỗ trợ bấm biển số, đăng kiểm và bàn giao xe trọn gói tại đại lý.'
  },
  {
    step: '05',
    title: 'Bảo dưỡng định kỳ & Thu cũ lên đời',
    desc: 'Chăm sóc sau bán hàng định kỳ, cứu hộ 24/7 và đặc quyền trợ giá 15–30 triệu VNĐ khi đổi lên đời xe mới.'
  }
];

const INSPECTION_METRICS = [
  { label: 'Khung gầm & Sắt xi (Cam kết không đâm đụng)', score: 100, count: '48 hạng mục' },
  { label: 'Động cơ, Hộp số & Hệ truyền động Hybrid/EV', score: 100, count: '52 hạng mục' },
  { label: 'Hệ thống Điện, Pin cao áp & Hộp điều khiển ECU', score: 100, count: '44 hạng mục' },
  { label: 'Hồ sơ Pháp lý, Lịch sử hãng & Đồng hồ ODO chuẩn', score: 100, count: '32 hạng mục' }
];

export default function ServicesPage() {
  const [stepIdx, setStepIdx] = useState(0);
  const [certRef, certVisible] = useInView();
  const [pkgRef, pkgVisible] = useInView();

  useEffect(() => {
    document.title = 'Dịch vụ Hậu mãi, Bảo hành & AutoLux Certified — AutoLux Việt Nam';
  }, []);

  return (
    <div>
      {/* HERO DỊCH VỤ */}
      <section className="hero" style={{ minHeight: 420 }}>
        <img
          className="hero__img hero-kenburns"
          src="https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1800&q=85"
          alt="Dịch vụ hậu mãi AutoLux"
        />
        <div className="hero__scrim" />
        <div className="container hero__content" style={{ gridTemplateColumns: '1.4fr 0.6fr' }}>
          <div>
            <p className="eyebrow eyebrow--light">Trang giới thiệu 03 / 04 · Dịch vụ & Hậu mãi</p>
            <h1>Đồng hành trọn vòng đời chiếc xe của bạn</h1>
            <p className="hero__desc">
              Từ quy trình bàn giao 5 bước chuẩn hóa, bảo hành chính hãng đến chương trình kiểm định 176 hạng mục AutoLux Certified và Thu cũ đổi mới định giá trong 60 phút.
            </p>
            <div className="hero__actions">
              <Link to="/thu-cu-doi-moi" className="btn btn--cta btn--lg">
                <Repeat size={16} /> Định giá Thu cũ đổi mới
              </Link>
              <Link to="/xe?condition=used" className="btn btn--outline-light btn--lg">
                Xem kho xe Certified
              </Link>
            </div>
          </div>
          <div className="hero__metrics">
            <div>
              <div className="hero__metric-label">Cứu hộ khẩn cấp</div>
              <div className="hero__metric-val tabular">24/7</div>
            </div>
            <div>
              <div className="hero__metric-label">Bảo hành Certified</div>
              <div className="hero__metric-val tabular">12 Tháng</div>
            </div>
          </div>
        </div>
      </section>

      {/* HÀNH TRÌNH 5 BƯỚC TƯƠNG TÁC */}
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Quy trình khép kín chuẩn Showroom</p>
              <h2>5 bước sở hữu xe tại AutoLux Việt Nam</h2>
            </div>
            <Link to="/uu-dai" className="btn btn--navy">
              Tiếp theo: Ưu đãi tháng này <ArrowRight size={15} />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 16 }} className="grid-steps">
            {OWNERSHIP_STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                className={`sweep-card ${idx === stepIdx ? 'active' : ''}`}
                style={{ padding: 16, textAlign: 'left' }}
                onClick={() => setStepIdx(idx)}
              >
                <div className="tabular" style={{ fontSize: 12, fontWeight: 800, color: idx === stepIdx ? 'var(--red)' : 'var(--muted)' }}>
                  BƯỚC {s.step}
                </div>
                <strong style={{ display: 'block', marginTop: 6, fontSize: 14, color: 'var(--navy)' }}>{s.title}</strong>
              </button>
            ))}
          </div>

          <div className="progress-track" style={{ marginBottom: 20 }}>
            <div className="progress-fill progress-fill--red" style={{ width: `${((stepIdx + 1) / OWNERSHIP_STEPS.length) * 100}%` }} />
          </div>

          <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ maxWidth: 680 }}>
              <span className="badge badge--promo tabular" style={{ marginBottom: 8 }}>Bước {OWNERSHIP_STEPS[stepIdx].step} / 05</span>
              <h3 style={{ margin: '0 0 6px', fontSize: 21, color: 'var(--navy)' }}>{OWNERSHIP_STEPS[stepIdx].title}</h3>
              <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14.5 }}>{OWNERSHIP_STEPS[stepIdx].desc}</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                ← Bước trước
              </button>
              <button
                type="button"
                className="btn btn--navy btn--sm"
                disabled={stepIdx === OWNERSHIP_STEPS.length - 1}
                onClick={() => setStepIdx((i) => Math.min(OWNERSHIP_STEPS.length - 1, i + 1))}
              >
                Bước tiếp →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* KIỂM ĐỊNH 176 HẠNG MỤC VỚI THANH TIẾN TRÌNH ĐỘNG */}
      <section className="section" ref={certRef}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <p className="eyebrow">AutoLux Certified Pre-Owned</p>
              <h2 style={{ margin: '0 0 12px', fontSize: 32, color: 'var(--navy)' }}>
                Tiêu chuẩn vàng 176 hạng mục kiểm định kỹ thuật
              </h2>
              <p style={{ color: 'var(--muted)', marginBottom: 22 }}>
                Mọi chiếc xe đã qua sử dụng trưng bày tại AutoLux đều vượt qua 176 điểm kiểm tra bằng thiết bị chẩn đoán chuyên hãng và đi kèm cam kết hoàn tiền 100% nếu sai lịch sử.
              </p>
              <div style={{ display: 'grid', gap: 16 }}>
                {INSPECTION_METRICS.map((m) => (
                  <div key={m.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                      <span>{m.label}</span>
                      <span className="tabular" style={{ color: 'var(--red)' }}>{m.count}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: certVisible ? `${m.score}%` : '0%' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel panel--navy" style={{ display: 'grid', gap: 14 }}>
              <ShieldCheck size={34} color="#D9232D" />
              <h3 style={{ margin: 0, fontSize: 22 }}>Đặc quyền Thu cũ đổi mới</h3>
              <p style={{ margin: 0, color: '#CBD5E1', fontSize: 14 }}>
                Tải 6 góc ảnh xe cũ trực tuyến để nhận báo giá thu mua sơ bộ trong 60 phút kèm gói trợ giá lên đời từ 15 đến 30 triệu VNĐ.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
                <Link to="/thu-cu-doi-moi" className="btn btn--cta">Gửi hồ sơ định giá</Link>
                <a href="tel:19008868" className="btn btn--outline-light">
                  <PhoneCall size={15} /> Gọi 1900 8868
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 GÓI DỊCH VỤ CHĂM SÓC */}
      <section className="section section--white" ref={pkgRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Gói chăm sóc & Bảo dưỡng chính hãng</p>
              <h2>Lựa chọn gói dịch vụ đồng hành</h2>
            </div>
          </div>
          <div className="grid-3">
            {[
              {
                name: 'AutoLux Standard Care',
                price: 'Kèm theo xe mới',
                items: ['Bảo hành chính hãng 3 – 10 năm theo hãng', 'Kiểm tra tổng quát miễn phí mốc 1.000 km', 'Hỗ trợ đăng ký, đăng kiểm trọn gói'],
                cta: 'Đặt lịch lái thử',
                to: '/lai-thu'
              },
              {
                name: 'AutoLux Care+ 3 Năm',
                price: '18.500.000 VNĐ',
                featured: true,
                items: ['Miễn phí công bảo dưỡng & thay dầu 6 kỳ', 'Cứu hộ miễn phí toàn quốc 24/7', 'Ưu tiên khoang dịch vụ nhanh trong 45 phút'],
                cta: 'Đặt cọc kèm gói Care+',
                to: '/dat-coc'
              },
              {
                name: 'Gói Bảo hiểm Vật chất 1.3%',
                price: 'Từ 1.3% / năm',
                items: ['Sửa chữa chính hãng tại 4 Showroom AutoLux', 'Bồi thường thủy kích & mất cắp bộ phận', 'Giám định nhanh trong 2 giờ qua hotline'],
                cta: 'Tính kèm giá lăn bánh',
                to: '/du-toan-lan-banh'
              }
            ].map((pkg, idx) => (
              <div
                key={pkg.name}
                className={`sweep-card reveal ${pkgVisible ? 'is-visible' : ''} ${pkg.featured ? 'active' : ''}`}
                style={{ '--stagger': idx, display: 'flex', flexDirection: 'column' }}
              >
                <Wrench size={20} color={pkg.featured ? '#D9232D' : '#0F1B29'} style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 6px', fontSize: 19, color: 'var(--navy)' }}>{pkg.name}</h3>
                <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--red)', marginBottom: 14 }}>
                  {pkg.price}
                </div>
                <ul style={{ margin: '0 0 20px', paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 8, fontSize: 13.5, color: 'var(--muted)' }}>
                  {pkg.items.map((it) => (
                    <li key={it} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <CheckCircle2 size={15} color="#146C43" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={pkg.to}
                  className={`btn ${pkg.featured ? 'btn--cta' : 'btn--navy'}`}
                  style={{ marginTop: 'auto' }}
                >
                  {pkg.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
