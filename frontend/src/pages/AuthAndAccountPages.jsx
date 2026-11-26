import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import AutoLuxLogo from '../components/AutoLuxLogo';
import CarCard from '../components/CarCard';
import { formatDateTime, formatVND } from '../utils/format';

export function LoginPage() {
  const { login, register, showToast } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [reg, setReg] = useState({ hoTen: '', soDienThoai: '', email: '', matKhau: '' });
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(identifier, password);
      navigate(['Admin', 'Sales', 'Coordinator', 'Accountant'].includes(u.role) ? '/admin' : '/tai-khoan');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(reg);
      navigate('/tai-khoan');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section" style={{ paddingTop: 52 }}>
      <div className="container" style={{ maxWidth: 480 }}>
        <div className="panel" style={{ padding: 32 }}>
          <div style={{ marginBottom: 22, textAlign: 'center' }}>
            <AutoLuxLogo variant="dark" />
          </div>

          <div className="tabs-row" style={{ marginBottom: 22, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button type="button" className={`tab-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>
              Đăng nhập
            </button>
            <button type="button" className={`tab-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>
              Đăng ký Khách hàng
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} style={{ display: 'grid', gap: 14 }}>
              <div className="field">
                <label>Số điện thoại hoặc Email *</label>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nhập SĐT hoặc email tài khoản"
                />
              </div>
              <div className="field">
                <label>Mật khẩu *</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                />
              </div>
              <button type="submit" className="btn btn--cta" style={{ marginTop: 6 }} disabled={busy}>
                {busy ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'grid', gap: 14 }}>
              <div className="field">
                <label>Họ và tên *</label>
                <input required value={reg.hoTen} onChange={(e) => setReg({ ...reg, hoTen: e.target.value })} placeholder="Nguyễn Văn A" />
              </div>
              <div className="field">
                <label>Số điện thoại *</label>
                <input required value={reg.soDienThoai} onChange={(e) => setReg({ ...reg, soDienThoai: e.target.value })} placeholder="0901234567" />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div className="field">
                <label>Mật khẩu (tối thiểu 6 ký tự) *</label>
                <input type="password" required minLength={6} value={reg.matKhau} onChange={(e) => setReg({ ...reg, matKhau: e.target.value })} placeholder="Tối thiểu 6 ký tự" />
              </div>
              <button type="submit" className="btn btn--navy" style={{ marginTop: 6 }} disabled={busy}>
                {busy ? 'Đang tạo tài khoản...' : 'Tạo tài khoản Khách hàng'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function AccountPage() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [tradeIns, setTradeIns] = useState([]);

  useEffect(() => {
    if (!user || user.role !== 'Customer') return;
    Promise.all([
      apiFetch('/cars'),
      apiFetch('/test-drives/my'),
      apiFetch('/deposits/my'),
      apiFetch('/trade-ins/my')
    ])
      .then(([cRes, tdRes, depRes, trRes]) => {
        setCars(cRes.data);
        setBookings(tdRes.data);
        setDeposits(depRes.data);
        setTradeIns(trRes.data);
      })
      .catch(() => {});
  }, [user?.id]);

  if (!user) {
    return (
      <div className="container section">
        <div className="panel">
          <h3>Vui lòng đăng nhập để xem lịch sử cá nhân</h3>
          <Link to="/dang-nhap" className="btn btn--cta">Đăng nhập ngay</Link>
        </div>
      </div>
    );
  }

  if (['Admin', 'Sales', 'Coordinator', 'Accountant'].includes(user.role)) {
    return (
      <div className="container section" style={{ maxWidth: 620 }}>
        <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
          <p className="eyebrow">Tài khoản nội bộ Showroom · Vai trò {user.role}</p>
          <h2 style={{ margin: '0 0 10px', color: 'var(--navy)' }}>{user.name}</h2>
          <p style={{ color: 'var(--muted)', marginBottom: 22 }}>
            Bạn đang đăng nhập bằng tài khoản nhân sự. Hãy mở Cổng Quản trị để điều phối lịch lái thử, đơn cọc và kho xe VIN.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <Link to="/admin" className="btn btn--cta">Đi tới Cổng Quản trị (/admin)</Link>
            <button
              type="button"
              className="btn btn--outline"
              onClick={async () => {
                await logout();
                navigate('/dang-nhap');
              }}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  const favCars = cars.filter((c) => user.favorites?.includes(c.MaPhienBan));

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Tài khoản Khách hàng AutoLux</p>
            <h2>{user.name} · <span className="tabular" style={{ fontWeight: 400 }}>{user.phone}</span></h2>
          </div>
          <button
            type="button"
            className="btn btn--outline"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>

        <div style={{ display: 'grid', gap: 28 }}>
          <div>
            <h3 style={{ margin: '0 0 14px', color: 'var(--navy)' }}>Xe yêu thích ({favCars.length})</h3>
            {favCars.length ? (
              <div className="car-grid">{favCars.map((c) => <CarCard key={c.MaPhienBan} car={c} />)}</div>
            ) : (
              <div className="panel">Bạn chưa lưu mẫu xe nào. Hãy nhấn biểu tượng trái tim trên danh mục xe.</div>
            )}
          </div>

          <div className="panel">
            <h3 style={{ margin: '0 0 14px', color: 'var(--navy)' }}>Lịch hẹn lái thử của tôi ({bookings.length})</h3>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Mã QR</th><th>Mẫu xe</th><th>Hình thức / Showroom</th><th>Thời gian</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.MaLichHen}>
                      <td className="tabular"><strong>{b.MaHenQR}</strong></td>
                      <td>{b.TenPhienBan}</td>
                      <td>{b.HinhThuc} · {b.TenShowroom}</td>
                      <td className="tabular">{formatDateTime(b.NgayGioHen)}</td>
                      <td><span className="badge">{b.TrangThai}</span></td>
                    </tr>
                  ))}
                  {bookings.length === 0 && <tr><td colSpan={5}>Chưa có lịch lái thử.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h3 style={{ margin: '0 0 14px', color: 'var(--navy)' }}>Đơn đặt cọc giữ xe ({deposits.length})</h3>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Mã GD</th><th>Phiên bản & Màu</th><th>Số khung VIN</th><th>Tiền cọc</th><th>Hạn giữ 48h</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {deposits.map((d) => (
                    <tr key={d.MaDonCoc}>
                      <td className="tabular"><strong>{d.MaGiaoDich}</strong></td>
                      <td>{d.TenPhienBan} ({d.TenMau})</td>
                      <td className="tabular">{d.SoKhungVIN || '—'}</td>
                      <td className="tabular">{formatVND(d.SoTienCoc)}</td>
                      <td className="tabular">{formatDateTime(d.HanGiuCho)}</td>
                      <td><span className="badge badge--ok">{d.TrangThai}</span></td>
                    </tr>
                  ))}
                  {deposits.length === 0 && <tr><td colSpan={6}>Chưa có đơn đặt cọc.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h3 style={{ margin: '0 0 14px', color: 'var(--navy)' }}>Hồ sơ Thu cũ đổi mới ({tradeIns.length})</h3>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Xe cũ</th><th>Biển số / ODO</th><th>Giá mong muốn</th><th>Giá thẩm định</th><th>Trợ giá</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {tradeIns.map((t) => (
                    <tr key={t.MaYeuCau}>
                      <td>{t.HangXeCu} {t.DongXeCu} ({t.NamSX})</td>
                      <td className="tabular">{t.BienSo} · {t.SoKmODO?.toLocaleString('vi-VN')} km</td>
                      <td className="tabular">{formatVND(t.GiaMongMuon)}</td>
                      <td className="tabular"><strong>{formatVND(t.GiaDinhGia)}</strong></td>
                      <td className="tabular">{formatVND(t.MucTroGia)}</td>
                      <td><span className="badge">{t.TrangThai}</span></td>
                    </tr>
                  ))}
                  {tradeIns.length === 0 && <tr><td colSpan={6}>Chưa có hồ sơ Thu cũ đổi mới.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
