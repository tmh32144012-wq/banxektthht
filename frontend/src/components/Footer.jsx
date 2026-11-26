import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, MessageCircle, Phone } from 'lucide-react';
import MUCARDILogo from './MUCARDILogo';

export default function Footer() {
  return (
    <>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ marginBottom: 14 }}>
                <MUCARDILogo variant="light" />
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#9FB0C3', maxWidth: 360 }}>
                Hệ thống Showroom phân phối ô tô mới chính hãng (Toyota, Hyundai, Mazda, VinFast, Mercedes-Benz), xe đã qua sử dụng bảo hành và dịch vụ tài chính minh bạch toàn quốc.
              </p>
              <p className="tabular" style={{ fontSize: 13.5, color: '#FFFFFF', fontWeight: 600 }}>
                Hotline kinh doanh 24/7: 1900 8868 · contact@mucardi.vn
              </p>
            </div>

            <div>
              <h4>Dòng xe & Bảng giá</h4>
              <Link to="/xe?segment=Sedan">Sedan hạng sang & phổ thông</Link>
              <Link to="/xe?segment=SUV">SUV / Crossover</Link>
              <Link to="/xe?segment=MPV">MPV Gia đình 7 chỗ</Link>
              <Link to="/xe?segment=B%C3%A1n%20t%E1%BA%A3i">Bán tải (Pickup)</Link>
              <Link to="/xe?segment=Xe%20%C4%91i%E1%BB%87n">Xe điện (EV 0% Trước bạ)</Link>
              <Link to="/xe?condition=used">Xe đã qua sử dụng Certified</Link>
            </div>

            <div>
              <h4>Khám phá & Dịch vụ</h4>
              <Link to="/gioi-thieu">Về MUCARDI Việt Nam</Link>
              <Link to="/cong-nghe">Công nghệ & An toàn ADAS</Link>
              <Link to="/dich-vu">Dịch vụ & MUCARDI Certified</Link>
              <Link to="/uu-dai">Ưu đãi tháng này</Link>
              <Link to="/studio-3d">Studio 3D 360°</Link>
              <Link to="/du-toan-lan-banh">Dự toán lăn bánh & Trả góp</Link>
              <Link to="/dat-coc">Đặt cọc giữ xe (Khóa VIN 48h)</Link>
            </div>

            <div>
              <h4>Hệ thống Showroom</h4>
              <Link to="/showroom">Hà Nội: 68 Võ Chí Công, Tây Hồ</Link>
              <Link to="/showroom">TP.HCM: 128 Nguyễn Văn Linh, Q.7</Link>
              <Link to="/showroom">Đà Nẵng: 245 Đường 2/9, Hải Châu</Link>
              <Link to="/showroom">Cần Thơ: 88 Đường 3/2, Ninh Kiều</Link>
              <Link to="/admin" style={{ marginTop: 10, color: '#FFFFFF', fontWeight: 600 }}>
                Cổng nội bộ Showroom (RBAC)
              </Link>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 Hệ thống Showroom Ô tô MUCARDI Việt Nam. Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.</span>
            <span>Giá bán & biểu phí tham khảo theo Thông tư 60/2023/TT-BTC và Nghị định 67/2023/NĐ-CP.</span>
          </div>
        </div>
      </footer>

      {/* Thanh Bottom Navigation Bar cố định trên Mobile (3 nút bắt buộc theo quy chuẩn UI/UX) */}
      <nav className="mobile-bottom-bar" aria-label="Hành động nhanh di động">
        <a href="tel:19008868">
          <Phone size={16} /> Gọi Hotline
        </a>
        <a href="https://zalo.me/0908123456" target="_blank" rel="noreferrer">
          <MessageCircle size={16} /> Chat Zalo
        </a>
        <Link to="/lai-thu" className="mobile-cta">
          <CalendarCheck size={16} /> Đăng ký lái thử
        </Link>
      </nav>
    </>
  );
}
