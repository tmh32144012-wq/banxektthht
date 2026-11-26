import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  BarChart3,
  Calendar,
  Car,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Eye,
  LogOut,
  Plus,
  RefreshCw,
  Repeat,
  Settings,
  Users
} from 'lucide-react';
import { apiFetch, getAccessToken } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatDateTime, formatVND } from '../utils/format';

const PIE_COLORS = ['#0F1B29', '#D9232D', '#2D5A88', '#146C43', '#B4690E', '#64748B', '#94A3B8'];

const ROLE_TABS = {
  Admin: ['dashboard', 'calendar', 'deposits', 'inventory', 'pricing', 'tradein', 'leads', 'settings'],
  Sales: ['dashboard', 'calendar', 'deposits', 'inventory', 'tradein', 'leads'],
  Coordinator: ['dashboard', 'calendar', 'inventory', 'tradein'],
  Accountant: ['dashboard', 'deposits', 'inventory', 'settings']
};

const TAB_META = {
  dashboard: { label: 'Tổng quan & Biểu đồ', icon: BarChart3 },
  calendar: { label: 'Lịch Lái thử (Calendar)', icon: Calendar },
  deposits: { label: 'Đơn đặt cọc & Duyệt tiền', icon: CreditCard },
  inventory: { label: 'Kho xe & Số khung VIN', icon: Car },
  pricing: { label: 'Bảng giá & Khuyến mãi', icon: ClipboardList },
  tradein: { label: 'Thẩm định Thu cũ đổi mới', icon: Repeat },
  leads: { label: 'Chăm sóc & Phân bổ Lead', icon: Users },
  settings: { label: 'Cấu hình Phí & AuditLog', icon: Settings }
};

export default function AdminPage() {
  const { user, authLoading, logout, showToast } = useApp();
  const navigate = useNavigate();

  const isStaff = user && ['Admin', 'Sales', 'Coordinator', 'Accountant'].includes(user.role);
  const allowedTabs = isStaff ? ROLE_TABS[user.role] : [];
  const [activeTab, setActiveTab] = useState('dashboard');

  const [dashboard, setDashboard] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [cars, setCars] = useState([]);
  const [tradeIns, setTradeIns] = useState([]);
  const [leads, setLeads] = useState([]);
  const [feeConfigs, setFeeConfigs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [outbox, setOutbox] = useState([]);

  const [calendarMode, setCalendarMode] = useState('calendar'); // 'calendar' | 'list'
  const [invStatusFilter, setInvStatusFilter] = useState('all');
  const [newVin, setNewVin] = useState({
    MaPhienBan: 1,
    MaMau: 1,
    MaShowroom: 1,
    SoKhungVIN: '',
    SoMay: '',
    TinhTrangXe: 'Sẵn sàng tại showroom',
    LaXeCu: false,
    SoKmDaDi: '',
    GiaXeCu: ''
  });
  const [editingPrice, setEditingPrice] = useState({});
  const [appraisalDraft, setAppraisalDraft] = useState({});
  const [licensePreviewUrl, setLicensePreviewUrl] = useState(null);

  const loadData = async () => {
    if (!isStaff) return;
    try {
      const tasks = [
        apiFetch('/admin/dashboard').then((r) => setDashboard(r.data)),
        apiFetch('/admin/staff').then((r) => setStaffList(r.data)),
        apiFetch('/admin/inventory').then((r) => setInventory(r.data)),
        apiFetch('/admin/cars').then((r) => setCars(r.data))
      ];
      if (allowedTabs.includes('calendar')) {
        tasks.push(apiFetch('/admin/test-drives').then((r) => setBookings(r.data)));
      }
      if (allowedTabs.includes('deposits')) {
        tasks.push(apiFetch('/admin/deposits').then((r) => setDeposits(r.data)));
      }
      if (allowedTabs.includes('tradein')) {
        tasks.push(apiFetch('/admin/trade-ins').then((r) => setTradeIns(r.data)));
      }
      if (allowedTabs.includes('leads')) {
        tasks.push(apiFetch('/admin/leads').then((r) => setLeads(r.data)));
      }
      if (allowedTabs.includes('settings')) {
        tasks.push(apiFetch('/admin/fee-configs').then((r) => setFeeConfigs(r.data)));
        tasks.push(apiFetch('/admin/audit-logs').then((r) => setAuditLogs(r.data)));
        if (user.role === 'Admin') {
          tasks.push(apiFetch('/admin/outbox').then((r) => setOutbox(r.data)));
        }
      }
      await Promise.all(tasks);
    } catch (err) {
      showToast(err.message);
    }
  };

  useEffect(() => {
    document.title = 'Cổng Quản trị Showroom (RBAC) — AutoLux Việt Nam';
    if (isStaff) {
      if (!allowedTabs.includes(activeTab)) setActiveTab(allowedTabs[0] || 'dashboard');
      loadData();
    }
  }, [user?.id, user?.role]);

  const pieData = useMemo(() => {
    if (!dashboard?.inventoryByStatus) return [];
    return Object.entries(dashboard.inventoryByStatus).map(([name, value]) => ({ name, value }));
  }, [dashboard]);

  // Nhóm lịch hẹn lái thử theo ngày cho Calendar View
  const bookingsByDate = useMemo(() => {
    const groups = {};
    for (const b of bookings) {
      const dayKey = new Date(b.NgayGioHen).toISOString().slice(0, 10);
      if (!groups[dayKey]) groups[dayKey] = [];
      groups[dayKey].push(b);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [bookings]);

  if (authLoading) {
    return <div className="container section"><div className="panel">Đang xác thực phiên làm việc...</div></div>;
  }

  if (!isStaff) {
    return (
      <div className="container section" style={{ maxWidth: 620 }}>
        <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
          <p className="eyebrow">Khu vực nội bộ Showroom · Phân quyền RBAC</p>
          <h2 style={{ margin: '0 0 10px', color: 'var(--navy)' }}>Yêu cầu đăng nhập tài khoản Nhân sự</h2>
          <p style={{ color: 'var(--muted)', marginBottom: 22 }}>
            Cổng quản trị chỉ dành cho 4 vai trò nội bộ: <strong>Admin</strong>, <strong>Sales</strong>, <strong>Coordinator</strong> và <strong>Accountant</strong>.
          </p>
          <Link to="/dang-nhap" className="btn btn--cta">Đăng nhập tài khoản Demo RBAC</Link>
        </div>
      </div>
    );
  }

  const salesStaff = staffList.filter((s) => s.VaiTro === 'Sales');
  const demoCars = inventory.filter((i) => i.TinhTrangXe === 'Xe lái thử');

  const handleUpdateBooking = async (id, patch) => {
    try {
      await apiFetch(`/admin/test-drives/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      showToast(`Đã cập nhật lịch hẹn #${id}.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const closeLicensePreview = () => {
    if (licensePreviewUrl) URL.revokeObjectURL(licensePreviewUrl);
    setLicensePreviewUrl(null);
  };

  const handleViewPrivateLicense = async (filename) => {
    if (!filename) {
      showToast('Lịch hẹn này chưa đính kèm ảnh GPLX.');
      return;
    }
    try {
      const res = await fetch(`/api/files/license/${encodeURIComponent(filename)}`, {
        headers: { Authorization: `Bearer ${getAccessToken()}` },
        credentials: 'include'
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Tệp ảnh GPLX mẫu không có sẵn trên đĩa (chỉ áp dụng cho ảnh upload mới).');
        return;
      }
      const blob = await res.blob();
      if (licensePreviewUrl) URL.revokeObjectURL(licensePreviewUrl);
      setLicensePreviewUrl(URL.createObjectURL(blob));
    } catch {
      showToast('Không thể tải ảnh GPLX bảo mật.');
    }
  };

  const handleDepositStatus = async (id, trangThai) => {
    try {
      await apiFetch(`/admin/deposits/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ trangThai })
      });
      showToast(`Đơn cọc #${id} → ${trangThai}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreateVin = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/inventory', {
        method: 'POST',
        body: JSON.stringify({
          ...newVin,
          SoKmDaDi: newVin.LaXeCu && newVin.SoKmDaDi ? Number(newVin.SoKmDaDi) : null,
          GiaXeCu: newVin.LaXeCu && newVin.GiaXeCu ? Number(newVin.GiaXeCu) : null
        })
      });
      showToast(`Đã nhập kho VIN ${newVin.SoKhungVIN} thành công.`);
      setNewVin({ ...newVin, SoKhungVIN: '', SoMay: '' });
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSavePrice = async (car) => {
    const draft = editingPrice[car.MaPhienBan] || {};
    try {
      await apiFetch(`/admin/cars/${car.MaPhienBan}/pricing`, {
        method: 'PATCH',
        body: JSON.stringify({
          GiaNiemYet: Number(draft.GiaNiemYet ?? car.GiaNiemYet),
          GiaKM: Number(draft.GiaKM ?? car.GiaKM),
          TrangThai: draft.TrangThai ?? car.TrangThai
        })
      });
      showToast(`Đã cập nhật bảng giá ${car.TenPhienBan} (đã ghi AuditLog).`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAppraise = async (tr) => {
    const d = appraisalDraft[tr.MaYeuCau] || {};
    try {
      await apiFetch(`/admin/trade-ins/${tr.MaYeuCau}/appraise`, {
        method: 'PATCH',
        body: JSON.stringify({
          giaDinhGia: Number(d.giaDinhGia ?? tr.GiaDinhGia ?? tr.GiaMongMuon ?? 0),
          mucTroGia: Number(d.mucTroGia ?? tr.MucTroGia ?? 15000000),
          trangThai: d.trangThai ?? 'Đã báo giá sơ bộ'
        })
      });
      showToast(`Đã cập nhật thẩm định hồ sơ #${tr.MaYeuCau}.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUpdateLead = async (id, patch) => {
    try {
      await apiFetch(`/admin/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      showToast(`Đã cập nhật Lead #${id}.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUpdateFee = async (fee, ratePercent, plateFee) => {
    try {
      await apiFetch(`/admin/fee-configs/${fee.MaCauHinhPhi}`, {
        method: 'PUT',
        body: JSON.stringify({
          TyLeTruocBa: Number(ratePercent) / 100,
          TyLeTruocBaEV: 0,
          PhiBienSo: Number(plateFee)
        })
      });
      showToast(`Đã cập nhật biểu phí ${fee.TinhThanh}.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRunMaintenance = async () => {
    try {
      const res = await apiFetch('/admin/maintenance/release-holds', { method: 'POST' });
      showToast(`Cron hoàn tất: nhả ${res.released} xe quá hạn, gửi ${res.sent} thông báo Outbox.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const selectedVinCar = cars.find((c) => c.MaPhienBan === Number(newVin.MaPhienBan));

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div style={{ padding: '0 8px 16px', borderBottom: '1px solid rgba(255,255,255,0.14)', marginBottom: 8 }}>
          <div style={{ fontSize: 11, color: '#9FB1C5', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            AutoLux RBAC Portal
          </div>
          <strong style={{ display: 'block', fontSize: 15, color: '#FFFFFF', marginTop: 4 }}>{user.name}</strong>
          <span className="badge badge--promo" style={{ marginTop: 6 }}>{user.role}</span>
        </div>

        {allowedTabs.map((key) => {
          const Icon = TAB_META[key].icon;
          return (
            <button
              key={key}
              type="button"
              className={`admin-nav-btn ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              <Icon size={16} />
              <span>{TAB_META[key].label}</span>
            </button>
          );
        })}

        <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.14)', display: 'grid', gap: 8 }}>
          <button type="button" className="admin-nav-btn" onClick={loadData}>
            <RefreshCw size={15} /> Làm mới dữ liệu
          </button>
          <button
            type="button"
            className="admin-nav-btn"
            onClick={async () => {
              await logout();
              navigate('/dang-nhap');
            }}
          >
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {/* 1. DASHBOARD */}
        {activeTab === 'dashboard' && dashboard && (
          <div style={{ display: 'grid', gap: 24 }}>
            <div>
              <p className="eyebrow">Báo cáo điều hành thời gian thực · FR15</p>
              <h2 style={{ margin: 0, fontSize: 28, color: 'var(--navy)' }}>Tổng quan hoạt động Showroom AutoLux</h2>
            </div>

            <div className="grid-3" style={{ gap: 16 }}>
              <div className="kpi-card">
                <span>Tổng lượt xem xe</span>
                <strong className="tabular">{dashboard.summary.totalViews.toLocaleString('vi-VN')}</strong>
              </div>
              <div className="kpi-card">
                <span>Lịch lái thử (Chờ duyệt: {dashboard.summary.pendingTestDrives})</span>
                <strong className="tabular">{dashboard.summary.totalTestDrives}</strong>
              </div>
              <div className="kpi-card" style={{ borderLeft: '4px solid var(--red)' }}>
                <span>Tỷ lệ chuyển đổi Lái thử → Đặt cọc</span>
                <strong className="tabular" style={{ color: 'var(--red)' }}>{dashboard.summary.conversionRate}%</strong>
              </div>
              <div className="kpi-card">
                <span>Đơn đặt cọc hiệu lực</span>
                <strong className="tabular">{dashboard.summary.totalDeposits} đơn</strong>
              </div>
              <div className="kpi-card">
                <span>Tổng doanh thu tiền cọc</span>
                <strong className="tabular">{formatVND(dashboard.summary.totalDepositRevenue)}</strong>
              </div>
              <div className="kpi-card">
                <span>Lead tư vấn / Hồ sơ Trade-in chờ</span>
                <strong className="tabular">{dashboard.summary.totalLeads} / {dashboard.summary.pendingTradeIns}</strong>
              </div>
            </div>

            <div className="grid-2">
              <div className="panel">
                <h3 style={{ margin: '0 0 14px', fontSize: 16, color: 'var(--navy)' }}>
                  Top 6 phiên bản xe được quan tâm nhất (Lượt xem)
                </h3>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer>
                    <BarChart data={dashboard.topModels} layout="vertical" margin={{ left: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" fontSize={12} />
                      <YAxis type="category" dataKey="TenXe" width={150} fontSize={11.5} />
                      <Tooltip />
                      <Bar dataKey="LuotXem" name="Lượt xem" fill="#0F1B29" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel">
                <h3 style={{ margin: '0 0 14px', fontSize: 16, color: 'var(--navy)' }}>
                  Cơ cấu tồn kho theo trạng thái số khung VIN
                </h3>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={92} label>
                        {pieData.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. LỊCH ĐIỀU PHỐI LÁI THỬ (CALENDAR & LIST) */}
        {activeTab === 'calendar' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p className="eyebrow">Điều phối xe lái thử chống trùng lịch 90 phút · FR13</p>
                <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Lịch hẹn lái thử ({bookings.length})</h2>
              </div>
              <div className="tabs-row">
                <button type="button" className={`tab-btn ${calendarMode === 'calendar' ? 'active' : ''}`} onClick={() => setCalendarMode('calendar')}>
                  Dạng Lịch (Calendar)
                </button>
                <button type="button" className={`tab-btn ${calendarMode === 'list' ? 'active' : ''}`} onClick={() => setCalendarMode('list')}>
                  Dạng Bảng chi tiết
                </button>
              </div>
            </div>

            {calendarMode === 'calendar' ? (
              <div className="grid-3">
                {bookingsByDate.map(([day, list]) => (
                  <div key={day} className="panel" style={{ padding: 16 }}>
                    <div style={{ borderBottom: '2px solid var(--navy)', paddingBottom: 8, marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                      <strong className="tabular" style={{ color: 'var(--navy)' }}>{day}</strong>
                      <span className="badge tabular">{list.length} lịch</span>
                    </div>
                    <div style={{ display: 'grid', gap: 10 }}>
                      {list.map((b) => (
                        <div key={b.MaLichHen} style={{ border: '1px solid var(--border)', padding: 12, background: 'var(--bg)', fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <strong className="tabular">{new Date(b.NgayGioHen).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</strong>
                            <span className={`badge ${b.TrangThai === 'Đã lái thử' ? 'badge--ok' : b.TrangThai === 'Chờ duyệt' ? 'badge--promo' : ''}`}>
                              {b.TrangThai}
                            </span>
                          </div>
                          <div><strong>{b.TenPhienBan}</strong></div>
                          <div style={{ color: 'var(--muted)' }}>{b.TenKhachHang} · {b.SoDienThoai}</div>
                          <div style={{ color: 'var(--muted)', fontSize: 12 }}>{b.HinhThuc} — {b.TenShowroom}</div>
                          <div style={{ marginTop: 6, fontSize: 12 }}>
                            Sales: <strong>{b.TenNhanVien || 'Chưa gán'}</strong> · Xe VIN: <strong className="tabular">{b.VINXeLaiThu || 'Chưa gán'}</strong>
                          </div>

                          {['Admin', 'Coordinator'].includes(user.role) && (
                            <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
                              <select
                                defaultValue={b.MaNV || ''}
                                onChange={(e) => handleUpdateBooking(b.MaLichHen, { MaNV: Number(e.target.value), TrangThai: 'Đã xếp xe & NV' })}
                                style={{ height: 32, fontSize: 12, border: '1px solid var(--border-strong)' }}
                              >
                                <option value="">Gán Sales đón tiếp...</option>
                                {salesStaff.map((s) => <option key={s.MaNV} value={s.MaNV}>{s.HoTen}</option>)}
                              </select>
                              <select
                                defaultValue={b.MaXeLaiThu || ''}
                                onChange={(e) => handleUpdateBooking(b.MaLichHen, { MaXeLaiThu: Number(e.target.value), TrangThai: 'Đã xếp xe & NV' })}
                                style={{ height: 32, fontSize: 12, border: '1px solid var(--border-strong)' }}
                              >
                                <option value="">Gán xe lái thử (VIN)...</option>
                                {demoCars.map((d) => <option key={d.MaXeKho} value={d.MaXeKho}>{d.TenPhienBan} ({d.SoKhungVIN})</option>)}
                              </select>
                              <button type="button" className="btn btn--outline btn--sm" onClick={() => handleViewPrivateLicense(b.AnhGPLX)}>
                                <Eye size={13} /> Xem GPLX bảo mật
                              </button>
                            </div>
                          )}

                          {b.TrangThai !== 'Đã lái thử' && (
                            <button
                              type="button"
                              className="btn btn--navy btn--sm"
                              style={{ width: '100%', marginTop: 8 }}
                              onClick={() => handleUpdateBooking(b.MaLichHen, { TrangThai: 'Đã lái thử' })}
                            >
                              Đánh dấu Đã lái thử
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã QR</th><th>Khách hàng</th><th>Xe & Showroom</th><th>Thời gian</th><th>Sales / VIN xe</th><th>Trạng thái</th><th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.MaLichHen}>
                        <td className="tabular"><strong>{b.MaHenQR}</strong></td>
                        <td>{b.TenKhachHang}<br /><span className="tabular" style={{ fontSize: 12, color: 'var(--muted)' }}>{b.SoDienThoai}</span></td>
                        <td>{b.TenPhienBan}<br /><span style={{ fontSize: 12, color: 'var(--muted)' }}>{b.HinhThuc} · {b.TenShowroom}</span></td>
                        <td className="tabular">{formatDateTime(b.NgayGioHen)}</td>
                        <td style={{ fontSize: 12.5 }}>{b.TenNhanVien || '—'}<br /><span className="tabular">{b.VINXeLaiThu || '—'}</span></td>
                        <td><span className="badge">{b.TrangThai}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {['Admin', 'Coordinator'].includes(user.role) && (
                              <button type="button" className="btn btn--outline btn--sm" onClick={() => handleViewPrivateLicense(b.AnhGPLX)}>GPLX</button>
                            )}
                            {b.TrangThai !== 'Đã lái thử' && b.TrangThai !== 'Khách hủy' && (
                              <button type="button" className="btn btn--navy btn--sm" onClick={() => handleUpdateBooking(b.MaLichHen, { TrangThai: 'Đã lái thử' })}>Hoàn thành</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 3. QUẢN LÝ ĐƠN ĐẶT CỌC (ACCOUNTANT / ADMIN / SALES) */}
        {activeTab === 'deposits' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div>
              <p className="eyebrow">Đối soát tiền cọc & hợp đồng mua bán · FR14</p>
              <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Danh sách Đơn đặt cọc ({deposits.length})</h2>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã GD</th><th>Khách hàng</th><th>Xe / Màu / VIN</th><th>Tiền cọc & Cổng</th><th>Hạn giữ 48h</th><th>Trạng thái</th><th>Phê duyệt RBAC</th>
                  </tr>
                </thead>
                <tbody>
                  {deposits.map((d) => (
                    <tr key={d.MaDonCoc}>
                      <td className="tabular"><strong>#{d.MaDonCoc}</strong><br /><span style={{ fontSize: 12 }}>{d.MaGiaoDich}</span></td>
                      <td>{d.TenKhachHang}<br /><span className="tabular" style={{ fontSize: 12, color: 'var(--muted)' }}>{d.SoDienThoai}</span></td>
                      <td>
                        <strong>{d.TenPhienBan}</strong> ({d.TenMau})<br />
                        <span className="tabular" style={{ fontSize: 12, color: 'var(--muted)' }}>VIN: {d.SoKhungVIN || '—'} · {d.TenShowroom}</span>
                      </td>
                      <td className="tabular"><strong>{formatVND(d.SoTienCoc)}</strong><br /><span style={{ fontSize: 12 }}>{d.PhuongThucTT}</span></td>
                      <td className="tabular" style={{ fontSize: 12.5 }}>{formatDateTime(d.HanGiuCho)}</td>
                      <td>
                        <span className={`badge ${d.TrangThai.includes('xác nhận') || d.TrangThai.includes('bàn giao') ? 'badge--ok' : d.TrangThai.includes('Hủy') ? 'badge--used' : ''}`}>
                          {d.TrangThai}
                        </span>
                        {d.TenKeToanXacNhan && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>KT: {d.TenKeToanXacNhan}</div>}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {['Admin', 'Accountant'].includes(user.role) && d.TrangThai === 'Đã thanh toán cọc' && (
                            <button type="button" className="btn btn--cta btn--sm" onClick={() => handleDepositStatus(d.MaDonCoc, 'Đã xác nhận tiền cọc')}>
                              <CheckCircle2 size={13} /> Duyệt tiền vào TK
                            </button>
                          )}
                          {['Admin', 'Sales'].includes(user.role) && d.TrangThai === 'Đã xác nhận tiền cọc' && (
                            <button type="button" className="btn btn--navy btn--sm" onClick={() => handleDepositStatus(d.MaDonCoc, 'Đã làm thủ tục hợp đồng mua bán')}>
                              Chuyển ký HĐMB
                            </button>
                          )}
                          {['Admin', 'Accountant'].includes(user.role) && d.TrangThai !== 'Đã hoàn cọc/Hủy' && d.TrangThai !== 'Đã bàn giao xe' && (
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => handleDepositStatus(d.MaDonCoc, 'Đã hoàn cọc/Hủy')}>
                              Hoàn cọc / Nhả VIN
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. QUẢN LÝ KHO XE & SỐ KHUNG VIN */}
        {activeTab === 'inventory' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p className="eyebrow">Quản lý tồn kho vật lý theo VIN & Số máy · FR12</p>
                <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Kho xe toàn hệ thống ({inventory.length} chiếc)</h2>
              </div>
              <select
                value={invStatusFilter}
                onChange={(e) => setInvStatusFilter(e.target.value)}
                style={{ height: 38, padding: '0 12px', border: '1px solid var(--border-strong)', background: '#fff' }}
              >
                <option value="all">Tất cả trạng thái</option>
                {['Sẵn sàng tại showroom', 'Xe lái thử', 'Đang chờ thanh toán', 'Đã giữ chỗ trong 48h', 'Đã có khách cọc', 'Đang về cảng', 'Đã giao'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {user.role === 'Admin' && (
              <form onSubmit={handleCreateVin} className="panel" style={{ display: 'grid', gap: 14 }}>
                <strong style={{ color: 'var(--navy)', fontSize: 15 }}>
                  <Plus size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Nhập xe mới / Xe cũ Certified vào kho theo Số khung VIN
                </strong>
                <div className="grid-4" style={{ gap: 12 }}>
                  <div className="field">
                    <label>Phiên bản xe</label>
                    <select
                      value={newVin.MaPhienBan}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        const found = cars.find((c) => c.MaPhienBan === id);
                        setNewVin({ ...newVin, MaPhienBan: id, MaMau: found?.MauSac?.[0]?.MaMau || 1 });
                      }}
                    >
                      {cars.map((c) => <option key={c.MaPhienBan} value={c.MaPhienBan}>{c.TenHang} {c.TenPhienBan}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Màu sơn</label>
                    <select value={newVin.MaMau} onChange={(e) => setNewVin({ ...newVin, MaMau: Number(e.target.value) })}>
                      {(selectedVinCar?.MauSac || []).map((m) => <option key={m.MaMau} value={m.MaMau}>{m.TenMau}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Số khung VIN (Unique) *</label>
                    <input required value={newVin.SoKhungVIN} onChange={(e) => setNewVin({ ...newVin, SoKhungVIN: e.target.value.toUpperCase() })} placeholder="RL1KF4W88T0999999" />
                  </div>
                  <div className="field">
                    <label>Số máy (Unique) *</label>
                    <input required value={newVin.SoMay} onChange={(e) => setNewVin({ ...newVin, SoMay: e.target.value.toUpperCase() })} placeholder="PY-9999999" />
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                    <input type="checkbox" checked={newVin.LaXeCu} onChange={(e) => setNewVin({ ...newVin, LaXeCu: e.target.checked })} />
                    Là xe đã qua sử dụng bảo hành (Certified)
                  </label>
                  <button type="submit" className="btn btn--navy btn--sm">Thêm vào kho VIN</button>
                </div>
              </form>
            )}

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>VIN</th><th>Số máy</th><th>Phiên bản & Màu</th><th>Showroom</th><th>Loại xe</th><th>Tình trạng</th><th>Hạn giữ chỗ</th></tr>
                </thead>
                <tbody>
                  {inventory
                    .filter((i) => invStatusFilter === 'all' || i.TinhTrangXe === invStatusFilter)
                    .map((i) => (
                      <tr key={i.MaXeKho}>
                        <td className="tabular"><strong>{i.SoKhungVIN}</strong></td>
                        <td className="tabular">{i.SoMay}</td>
                        <td>{i.TenPhienBan} · <span style={{ color: 'var(--muted)' }}>{i.TenMau}</span></td>
                        <td>{i.TenShowroom}</td>
                        <td>{i.LaXeCu ? <span className="badge badge--used">Certified ({i.SoKmDaDi?.toLocaleString('vi-VN')} km)</span> : 'Xe mới 100%'}</td>
                        <td><span className={`badge ${i.TinhTrangXe === 'Sẵn sàng tại showroom' ? 'badge--ok' : i.TinhTrangXe.includes('48h') ? 'badge--promo' : ''}`}>{i.TinhTrangXe}</span></td>
                        <td className="tabular" style={{ fontSize: 12 }}>{formatDateTime(i.HanGiuCho)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. QUẢN LÝ BẢNG GIÁ & KHUYẾN MÃI (CHỈ ADMIN) */}
        {activeTab === 'pricing' && user.role === 'Admin' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div>
              <p className="eyebrow">Toàn quyền Admin · Tự động ghi AuditLog khi đổi giá</p>
              <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Quản lý Bảng giá & Khuyến mãi (22 phiên bản)</h2>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Phiên bản</th><th>Giá niêm yết (VNĐ)</th><th>Khuyến mãi GiaKM (VNĐ)</th><th>Trạng thái</th><th>Thao tác</th></tr>
                </thead>
                <tbody>
                  {cars.map((c) => {
                    const d = editingPrice[c.MaPhienBan] || {};
                    return (
                      <tr key={c.MaPhienBan}>
                        <td><strong>{c.TenHang} {c.TenPhienBan}</strong><br /><span style={{ fontSize: 12, color: 'var(--muted)' }}>{c.PhanKhuc} · {c.NhienLieu}</span></td>
                        <td>
                          <input
                            type="number"
                            className="tabular"
                            style={{ width: 150, height: 34, padding: '0 8px', border: '1px solid var(--border-strong)' }}
                            defaultValue={c.GiaNiemYet}
                            onChange={(e) => setEditingPrice({ ...editingPrice, [c.MaPhienBan]: { ...d, GiaNiemYet: e.target.value } })}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="tabular"
                            style={{ width: 130, height: 34, padding: '0 8px', border: '1px solid var(--border-strong)' }}
                            defaultValue={c.GiaKM}
                            onChange={(e) => setEditingPrice({ ...editingPrice, [c.MaPhienBan]: { ...d, GiaKM: e.target.value } })}
                          />
                        </td>
                        <td>
                          <select
                            defaultValue={c.TrangThai}
                            style={{ height: 34, border: '1px solid var(--border-strong)' }}
                            onChange={(e) => setEditingPrice({ ...editingPrice, [c.MaPhienBan]: { ...d, TrangThai: e.target.value } })}
                          >
                            <option value="Còn hàng">Còn hàng</option>
                            <option value="Đặt trước">Đặt trước</option>
                            <option value="Hết hàng">Hết hàng</option>
                          </select>
                        </td>
                        <td>
                          <button type="button" className="btn btn--navy btn--sm" onClick={() => handleSavePrice(c)}>Lưu giá</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. THẨM ĐỊNH THU CŨ ĐỔI MỚI */}
        {activeTab === 'tradein' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div>
              <p className="eyebrow">Thẩm định kỹ thuật 6 góc ảnh · FR09</p>
              <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Hồ sơ Thu cũ đổi mới ({tradeIns.length})</h2>
            </div>

            <div style={{ display: 'grid', gap: 16 }}>
              {tradeIns.map((tr) => {
                const draft = appraisalDraft[tr.MaYeuCau] || {};
                return (
                  <div key={tr.MaYeuCau} className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
                      <div>
                        <strong style={{ fontSize: 18, color: 'var(--navy)' }}>
                          #{tr.MaYeuCau} · {tr.HangXeCu} {tr.DongXeCu} ({tr.NamSX}) — {tr.BienSo}
                        </strong>
                        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                          Khách: {tr.TenKhachHang} ({tr.SoDienThoai}) · ODO: <strong className="tabular">{tr.SoKmODO?.toLocaleString('vi-VN')} km</strong> · {tr.ChuSoHuu}
                        </div>
                      </div>
                      <span className="badge badge--used">{tr.TrangThai}</span>
                    </div>

                    <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>{tr.TinhTrang}</p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, marginBottom: 16 }}>
                      {(tr.AnhXe || []).slice(0, 6).map((url, idx) => (
                        <img key={idx} src={url} alt={`Góc ${idx + 1}`} style={{ width: '100%', height: 74, objectFit: 'cover', border: '1px solid var(--border)' }} />
                      ))}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                      <div style={{ fontSize: 13 }} className="tabular">
                        Mong muốn: <strong>{formatVND(tr.GiaMongMuon)}</strong> · Muốn lên đời: <strong>{tr.TenXeMuonDoi || '—'}</strong> · Định giá hiện tại: <strong style={{ color: 'var(--red)' }}>{formatVND(tr.GiaDinhGia)}</strong>
                      </div>

                      {['Admin', 'Coordinator'].includes(user.role) && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <input
                            type="number"
                            placeholder="Giá thẩm định (VNĐ)"
                            defaultValue={tr.GiaDinhGia || ''}
                            onChange={(e) => setAppraisalDraft({ ...appraisalDraft, [tr.MaYeuCau]: { ...draft, giaDinhGia: e.target.value } })}
                            style={{ height: 36, width: 165, padding: '0 10px', border: '1px solid var(--border-strong)' }}
                          />
                          <select
                            defaultValue={tr.TrangThai}
                            onChange={(e) => setAppraisalDraft({ ...appraisalDraft, [tr.MaYeuCau]: { ...draft, trangThai: e.target.value } })}
                            style={{ height: 36, border: '1px solid var(--border-strong)' }}
                          >
                            {['Chờ thẩm định', 'Đang thẩm định', 'Đã báo giá sơ bộ', 'Đã chốt thu đổi', 'Từ chối/Hủy'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button type="button" className="btn btn--cta btn--sm" onClick={() => handleAppraise(tr)}>
                            Cập nhật báo giá
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. QUẢN LÝ LEAD */}
        {activeTab === 'leads' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div>
              <p className="eyebrow">Phân bổ & Chăm sóc khách hàng tiềm năng · FR10</p>
              <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Danh sách Lead ({leads.length})</h2>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Khách hàng</th><th>Xe quan tâm & Nguồn</th><th>Khu vực</th><th>Sales phụ trách</th><th>Trạng thái</th></tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.MaLead}>
                      <td><strong>{l.TenKhachHang}</strong><br /><span className="tabular" style={{ fontSize: 12 }}>{l.SoDienThoai}</span></td>
                      <td>{l.TenPhienBan || '—'}<br /><span style={{ fontSize: 12, color: 'var(--muted)' }}>{l.NguonLead}: {l.NoiDungYeuCau}</span></td>
                      <td>{l.TinhThanh}</td>
                      <td>
                        {user.role === 'Admin' ? (
                          <select
                            defaultValue={l.MaNVPhuTrach || ''}
                            style={{ height: 32, border: '1px solid var(--border-strong)' }}
                            onChange={(e) => handleUpdateLead(l.MaLead, { MaNVPhuTrach: Number(e.target.value) })}
                          >
                            {salesStaff.map((s) => <option key={s.MaNV} value={s.MaNV}>{s.HoTen}</option>)}
                          </select>
                        ) : (
                          l.TenSales
                        )}
                      </td>
                      <td>
                        <select
                          defaultValue={l.TrangThai}
                          style={{ height: 32, border: '1px solid var(--border-strong)' }}
                          onChange={(e) => handleUpdateLead(l.MaLead, { TrangThai: e.target.value })}
                        >
                          {['Mới tiếp nhận', 'Đang tư vấn', 'Đã hẹn lái thử', 'Đã đặt cọc', 'Đã mua xe'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. CẤU HÌNH PHÍ ĐỘNG, AUDITLOG & OUTBOX */}
        {activeTab === 'settings' && (
          <div style={{ display: 'grid', gap: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p className="eyebrow">Quản trị biểu phí & Truy vết bảo mật Production</p>
                <h2 style={{ margin: 0, fontSize: 26, color: 'var(--navy)' }}>Cấu hình Phí lăn bánh & Nhật ký AuditLog</h2>
              </div>
              {user.role === 'Admin' && (
                <button type="button" className="btn btn--cta btn--sm" onClick={handleRunMaintenance}>
                  <Activity size={14} /> Chạy Cron nhả giữ chỗ & Gửi Outbox
                </button>
              )}
            </div>

            <div className="panel">
              <h3 style={{ margin: '0 0 12px', fontSize: 16, color: 'var(--navy)' }}>Biểu phí lăn bánh cấu hình động (FeeConfig)</h3>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Tỉnh / Thành</th><th>KV</th><th>Thuế trước bạ (%)</th><th>Phí biển số (VNĐ)</th>{user.role === 'Admin' && <th>Lưu nhanh</th>}</tr>
                  </thead>
                  <tbody>
                    {feeConfigs.map((f) => (
                      <FeeRow key={f.MaCauHinhPhi} fee={f} canEdit={user.role === 'Admin'} onSave={handleUpdateFee} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <h3 style={{ margin: '0 0 12px', fontSize: 16, color: 'var(--navy)' }}>Nhật ký truy vết thao tác (AuditLog)</h3>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Bảng / ID</th><th>Chi tiết thay đổi</th></tr>
                  </thead>
                  <tbody>
                    {auditLogs.slice(0, 20).map((log) => (
                      <tr key={log.MaLog}>
                        <td className="tabular" style={{ fontSize: 12 }}>{formatDateTime(log.ThoiGian)}</td>
                        <td><strong>{log.NguoiThucHien}</strong> <span className="badge">{log.VaiTro}</span></td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{log.HanhDong}</td>
                        <td style={{ fontSize: 12 }}>{log.BangTacDong} #{log.MaBanGhi || '—'}</td>
                        <td style={{ fontSize: 11.5, color: 'var(--muted)', maxWidth: 320, wordBreak: 'break-all' }}>{log.DuLieuMoi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {user.role === 'Admin' && (
              <div className="panel">
                <h3 style={{ margin: '0 0 12px', fontSize: 16, color: 'var(--navy)' }}>Hàng đợi thông báo SMS / Zalo ZNS (NotificationOutbox)</h3>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Kênh</th><th>Người nhận</th><th>Nội dung</th><th>Trạng thái</th><th>Thời gian</th></tr>
                    </thead>
                    <tbody>
                      {outbox.slice(0, 15).map((m) => (
                        <tr key={m.MaThongBao}>
                          <td><span className="badge">{m.Kenh}</span></td>
                          <td className="tabular">{m.NguoiNhan}</td>
                          <td style={{ fontSize: 12.5 }}>{m.NoiDung}</td>
                          <td><span className={`badge ${m.TrangThai === 'SENT' ? 'badge--ok' : 'badge--used'}`}>{m.TrangThai}</span></td>
                          <td className="tabular" style={{ fontSize: 12 }}>{formatDateTime(m.NgayTao)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {licensePreviewUrl && (
        <div className="modal-backdrop" onClick={closeLicensePreview}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--navy)' }}>Ảnh GPLX Khách hàng (Truy cập Private có xác thực)</h3>
            <img src={licensePreviewUrl} alt="Ảnh GPLX" style={{ width: '100%', maxHeight: 460, objectFit: 'contain' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
              <button type="button" className="btn btn--navy" onClick={closeLicensePreview}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FeeRow({ fee, canEdit, onSave }) {
  const [rate, setRate] = useState(Number((fee.TyLeTruocBa * 100).toFixed(2)));
  const [plate, setPlate] = useState(fee.PhiBienSo);

  useEffect(() => {
    setRate(Number((fee.TyLeTruocBa * 100).toFixed(2)));
    setPlate(fee.PhiBienSo);
  }, [fee.TyLeTruocBa, fee.PhiBienSo]);

  return (
    <tr>
      <td><strong>{fee.TinhThanh}</strong></td>
      <td className="tabular">KV {fee.KhuVucBienSo}</td>
      <td className="tabular">
        {canEdit ? (
          <input type="number" step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} style={{ width: 76, height: 32, padding: '0 8px', border: '1px solid var(--border-strong)' }} />
        ) : (
          `${rate}%`
        )}
      </td>
      <td className="tabular">
        {canEdit ? (
          <input type="number" value={plate} onChange={(e) => setPlate(e.target.value)} style={{ width: 130, height: 32, padding: '0 8px', border: '1px solid var(--border-strong)' }} />
        ) : (
          formatVND(plate)
        )}
      </td>
      {canEdit && (
        <td>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => onSave(fee, rate, plate)}>
            Cập nhật
          </button>
        </td>
      )}
    </tr>
  );
}
