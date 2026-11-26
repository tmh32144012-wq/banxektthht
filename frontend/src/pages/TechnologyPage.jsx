import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Lock, Radar, Shield, Zap } from 'lucide-react';
import { useInView } from '../hooks/useReveal';

const ADAS_SYSTEMS = [
  {
    id: 'aeb',
    name: 'Phanh khẩn cấp tự động (AEB / PCS)',
    range: 'Radar trước 160m',
    desc: 'Phát hiện xe phía trước, người đi bộ và xe đạp ở dải tốc độ 10–180 km/h; tự động kích hoạt lực phanh tối đa khi người lái không kịp phản ứng.'
  },
  {
    id: 'lka',
    name: 'Hỗ trợ giữ làn đường (LKA / LAS)',
    range: 'Camera kính lái góc rộng',
    desc: 'Đọc vạch kẻ đường liên tục và tự động đánh lái nhẹ giữ xe đi chính giữa làn trên cao tốc.'
  },
  {
    id: 'bsm',
    name: 'Cảnh báo điểm mù & cắt ngang (BSM / RCTA)',
    range: '2 Radar sóng milimet cản sau',
    desc: 'Cảnh báo phương tiện nằm ngoài tầm gương chiếu hậu khi chuyển làn hoặc khi lùi xe khỏi bãi đỗ.'
  },
  {
    id: 'cam360',
    name: 'Camera 360° toàn cảnh & Nắp capo trong suốt',
    range: '4 Camera HD quanh thân xe',
    desc: 'Ghép hình góc nhìn từ trên cao thời gian thực giúp căn chỉnh lề và đỗ xe chính xác trong không gian hẹp.'
  }
];

const TECH_PILLARS = [
  {
    id: 'adas',
    icon: Radar,
    title: 'An toàn chủ động ADAS cấp độ 2',
    stat: '100% mẫu chủ lực',
    detail: 'Toyota Safety Sense 3.0, Hyundai SmartSense, Mazda i-Activsense, Mercedes Driving Assistance Plus và VinFast ADAS cấp độ 2 đều có thể so sánh trực diện tại trang So sánh xe.'
  },
  {
    id: 'powertrain',
    icon: Zap,
    title: 'Điện hóa Hybrid & Thuần điện (EV)',
    stat: '4.2L / 100km · 0% Thuế EV',
    detail: 'Các dòng Hybrid thế hệ 5 và thuần điện VinFast VF 8/VF 9 giảm mạnh chi phí nhiên liệu, đồng thời hưởng lệ phí trước bạ 0% cho xe điện.'
  },
  {
    id: 'vinlock',
    icon: Lock,
    title: 'Khóa số khung VIN bằng Pessimistic Lock',
    stat: 'Soft Hold 15p → Hard Hold 48h',
    detail: 'Ở tầng SQL Server (SERIALIZABLE + UPDLOCK), hệ thống đảm bảo khi nhiều khách đặt cọc cùng lúc chỉ 1 người khóa thành công số khung VIN duy nhất.'
  },
  {
    id: 'privacy',
    icon: Shield,
    title: 'Bảo mật ảnh GPLX theo NĐ 13/2023/NĐ-CP',
    stat: 'Private Storage + RBAC',
    detail: 'Ảnh giấy phép lái xe và CCCD được kiểm tra magic bytes, lưu vùng Private không công khai và chỉ cấp quyền xem cho đúng chủ hồ sơ, Điều phối viên và Admin.'
  }
];

export default function TechnologyPage() {
  const [activeAdas, setActiveAdas] = useState('aeb');
  const [activePillar, setActivePillar] = useState('adas');
  const [radarRef, radarVisible] = useInView();
  const [pillarRef, pillarVisible] = useInView();

  useEffect(() => {
    document.title = 'Công nghệ An toàn ADAS & Nền tảng Số — AutoLux Việt Nam';
  }, []);

  const currentAdas = ADAS_SYSTEMS.find((a) => a.id === activeAdas) || ADAS_SYSTEMS[0];
  const currentPillar = TECH_PILLARS.find((p) => p.id === activePillar) || TECH_PILLARS[0];

  return (
    <div>
      {/* HERO CÔNG NGHỆ */}
      <section className="hero" style={{ minHeight: 430 }}>
        <img
          className="hero__img hero-kenburns"
          src="https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1800&q=85"
          alt="Công nghệ xe điện và an toàn ADAS"
        />
        <div className="hero__scrim" />
        <div className="container hero__content" style={{ gridTemplateColumns: '1.4fr 0.6fr' }}>
          <div>
            <p className="eyebrow eyebrow--light">Trang giới thiệu 02 / 04 · Công nghệ & An toàn</p>
            <h1>An toàn chủ động trên đường, chính xác tuyệt đối trên hệ thống</h1>
            <p className="hero__desc">
              Kết hợp công nghệ an toàn ADAS hiện đại của các hãng xe với kiến trúc phần mềm khóa giao dịch Pessimistic Locking và bảo mật dữ liệu cá nhân chuẩn mực.
            </p>
            <div className="hero__actions">
              <Link to="/so-sanh?ids=2,8,16,20" className="btn btn--cta btn--lg">So sánh gói ADAS các dòng xe</Link>
              <Link to="/studio-3d" className="btn btn--outline-light btn--lg">Xem mô hình 3D 360°</Link>
            </div>
          </div>
          <div className="hero__metrics">
            <div>
              <div className="hero__metric-label">Cảm biến ADAS</div>
              <div className="hero__metric-val">360° Radar</div>
            </div>
            <div>
              <div className="hero__metric-label">Xác thực thanh toán</div>
              <div className="hero__metric-val">HMAC-SHA512</div>
            </div>
          </div>
        </div>
      </section>

      {/* MÔ PHỎNG TƯƠNG TÁC CẢM BIẾN ADAS */}
      <section className="section section--white" ref={radarRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Mô phỏng tương tác cảm biến an toàn</p>
              <h2>Hệ sinh thái bảo vệ chủ động ADAS 360°</h2>
            </div>
            <Link to="/xe?fuel=%C4%90i%E1%BB%87n" className="btn btn--outline">
              Xem các mẫu xe điện EV
            </Link>
          </div>

          <div className="grid-2" style={{ alignItems: 'center', gap: 36 }}>
            {/* Sơ đồ Radar SVG có vùng quét động */}
            <div className={`panel panel--navy reveal ${radarVisible ? 'is-visible' : ''}`} style={{ textAlign: 'center', padding: 28 }}>
              <svg viewBox="0 0 360 360" style={{ width: '100%', maxWidth: 340, margin: '0 auto', display: 'block' }}>
                {/* Vòng đo khoảng cách */}
                <circle cx="180" cy="180" r="150" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 6" />
                <circle cx="180" cy="180" r="105" fill="none" stroke="rgba(255,255,255,0.16)" />

                {/* Vùng quét AEB phía trước */}
                {activeAdas === 'aeb' && (
                  <path
                    className="radar-cone"
                    d="M180 120 L115 24 A160 160 0 0 1 245 24 Z"
                    fill="rgba(217, 35, 45, 0.34)"
                    stroke="#D9232D"
                    strokeWidth="1.5"
                  />
                )}

                {/* Vạch giữ làn LKA */}
                {activeAdas === 'lka' && (
                  <>
                    <line x1="112" y1="24" x2="112" y2="336" stroke="#38BDF8" strokeWidth="3" strokeDasharray="10 8" />
                    <line x1="248" y1="24" x2="248" y2="336" stroke="#38BDF8" strokeWidth="3" strokeDasharray="10 8" />
                    <path className="radar-cone" d="M180 125 L125 35 L235 35 Z" fill="rgba(56, 189, 248, 0.22)" />
                  </>
                )}

                {/* Vùng cảnh báo điểm mù BSM 2 bên đuôi */}
                {activeAdas === 'bsm' && (
                  <>
                    <path className="radar-cone" d="M142 225 L48 295 L88 185 Z" fill="rgba(250, 204, 21, 0.32)" stroke="#FACC15" strokeWidth="1.5" />
                    <path className="radar-cone" d="M218 225 L312 295 L272 185 Z" fill="rgba(250, 204, 21, 0.32)" stroke="#FACC15" strokeWidth="1.5" />
                  </>
                )}

                {/* Vùng Camera 360 */}
                {activeAdas === 'cam360' && (
                  <circle
                    className="radar-cone"
                    cx="180"
                    cy="180"
                    r="118"
                    fill="rgba(20, 184, 166, 0.22)"
                    stroke="#2DD4BF"
                    strokeWidth="2"
                  />
                )}

                {/* Hình chiếu bằng chiếc xe ở tâm */}
                <rect x="148" y="116" width="64" height="128" rx="18" fill="#E2E8F0" stroke="#FFFFFF" strokeWidth="2" />
                <rect x="156" y="144" width="48" height="62" rx="10" fill="#0F1B29" />
                <rect x="156" y="118" width="16" height="5" rx="2" fill="#FFFFFF" />
                <rect x="188" y="118" width="16" height="5" rx="2" fill="#FFFFFF" />
                <rect x="158" y="238" width="44" height="5" rx="2" fill="#D9232D" />
              </svg>
              <div style={{ marginTop: 12, fontSize: 12.5, color: '#9FB1C5' }}>
                Bấm từng tính năng bên phải để kích hoạt vùng quét cảm biến
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              {ADAS_SYSTEMS.map((sys) => (
                <button
                  key={sys.id}
                  type="button"
                  className={`sweep-card ${activeAdas === sys.id ? 'active' : ''}`}
                  style={{ textAlign: 'left', padding: 18 }}
                  onClick={() => setActiveAdas(sys.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: 15.5, color: 'var(--navy)' }}>{sys.name}</strong>
                    <span className="badge">{sys.range}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>{sys.desc}</p>
                </button>
              ))}
              <div style={{ fontSize: 13, color: 'var(--navy)', paddingTop: 4 }}>
                Đang mô phỏng: <strong>{currentAdas.name}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 TRỤ CỘT CÔNG NGHỆ */}
      <section className="section" ref={pillarRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Kiến trúc kỹ thuật & Vận hành</p>
              <h2>Bốn trụ cột công nghệ tại AutoLux</h2>
            </div>
            <Link to="/dich-vu" className="btn btn--navy">
              Tiếp theo: Dịch vụ & Hậu mãi <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-4" style={{ marginBottom: 20 }}>
            {TECH_PILLARS.map((p, idx) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`sweep-card reveal ${pillarVisible ? 'is-visible' : ''} ${activePillar === p.id ? 'active' : ''}`}
                  style={{ '--stagger': idx, textAlign: 'left' }}
                  onClick={() => setActivePillar(p.id)}
                >
                  <Icon size={22} color={activePillar === p.id ? '#D9232D' : '#0F1B29'} style={{ marginBottom: 12 }} />
                  <strong style={{ display: 'block', fontSize: 15, color: 'var(--navy)', marginBottom: 6 }}>{p.title}</strong>
                  <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--red)' }}>{p.stat}</span>
                </button>
              );
            })}
          </div>

          <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
            <div style={{ maxWidth: 740 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Cpu size={16} color="#D9232D" />
                <strong style={{ fontSize: 18, color: 'var(--navy)' }}>{currentPillar.title}</strong>
              </div>
              <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14.5 }}>{currentPillar.detail}</p>
            </div>
            <Link to="/dat-coc" className="btn btn--cta">Trải nghiệm khóa VIN 48h</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
