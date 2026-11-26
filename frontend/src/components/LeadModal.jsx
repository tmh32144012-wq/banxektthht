import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

const PROVINCES = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Cần Thơ', 'Hải Phòng', 'Bình Dương', 'Đồng Nai', 'Tỉnh khác (KV III)'];

export default function LeadModal() {
  const { leadModalCar, setLeadModalCar, showToast, user } = useApp();
  const [form, setForm] = useState({
    hoTen: user?.name || '',
    soDienThoai: user?.phone || '',
    email: user?.email || '',
    tinhThanh: 'Hà Nội',
    noiDungYeuCau: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (leadModalCar && user) {
      setForm((prev) => ({
        ...prev,
        hoTen: prev.hoTen || user.name || '',
        soDienThoai: prev.soDienThoai || user.phone || '',
        email: prev.email || user.email || ''
      }));
    }
  }, [leadModalCar, user]);

  if (!leadModalCar) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/leads', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          maPhienBan: leadModalCar.MaPhienBan,
          nguonLead: 'Form Báo Giá Nhanh'
        })
      });
      showToast(res.message);
      setLeadModalCar(null);
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setLeadModalCar(null)}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <p className="eyebrow">Đăng ký nhận báo giá nhanh (FR10)</p>
            <h3 style={{ margin: 0, fontSize: 22, color: 'var(--navy)' }}>
              {leadModalCar.TenHang} {leadModalCar.TenPhienBan}
            </h3>
            <p className="tabular" style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--muted)' }}>
              Giá sau ưu đãi: <strong style={{ color: 'var(--red)' }}>{formatVND(leadModalCar.GiaSauKM)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLeadModalCar(null)}
            style={{ border: '1px solid var(--border)', background: '#fff', width: 34, height: 34 }}
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="grid-2">
            <div className="field">
              <label>Họ và tên *</label>
              <input
                required
                value={form.hoTen}
                onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
                placeholder="Nguyễn Minh An"
              />
            </div>
            <div className="field">
              <label>Số điện thoại *</label>
              <input
                required
                value={form.soDienThoai}
                onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })}
                placeholder="0908123456"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Email nhận bảng báo giá PDF</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="khachhang@email.com"
              />
            </div>
            <div className="field">
              <label>Tỉnh / Thành phố đăng ký biển số *</label>
              <select
                value={form.tinhThanh}
                onChange={(e) => setForm({ ...form, tinhThanh: e.target.value })}
              >
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>Nhu cầu tư vấn thêm (trả góp, màu sơn, giao xe)</label>
            <textarea
              rows={2}
              value={form.noiDungYeuCau}
              onChange={(e) => setForm({ ...form, noiDungYeuCau: e.target.value })}
              placeholder="Ví dụ: Tư vấn vay 70% Techcombank và kiểm tra sẵn màu Trắng Ngọc Trai..."
            />
          </div>

          <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
            Không cần đăng nhập tài khoản. Chuyên viên tư vấn AutoLux tại khu vực của bạn sẽ gửi bảng giá lăn bánh chi tiết qua Zalo/Email trong 15 phút.
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn--outline" onClick={() => setLeadModalCar(null)}>Hủy</button>
            <button type="submit" className="btn btn--cta" disabled={submitting}>
              {submitting ? 'Đang gửi...' : 'Nhận báo giá lăn bánh'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
