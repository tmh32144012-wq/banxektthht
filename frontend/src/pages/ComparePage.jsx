import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Printer, Share2, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareIds, setCompareIds, showToast } = useApp();
  const [allCars, setAllCars] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [onlyDiff, setOnlyDiff] = useState(false);

  // Đồng bộ URL ?ids=2,8,12 với state so sánh (không tự ép lại mẫu mặc định khi người dùng xóa bớt)
  const hasIdsParam = searchParams.has('ids');
  const activeIds = (() => {
    if (hasIdsParam) {
      return String(searchParams.get('ids') || '')
        .split(',')
        .map(Number)
        .filter((n) => n > 0)
        .slice(0, 4);
    }
    return compareIds.length >= 2 ? compareIds : [2, 8, 12];
  })();

  useEffect(() => {
    document.title = 'So sánh xe ô tô đối đầu (2–4 phiên bản) — MUCARDI Việt Nam';
    apiFetch('/cars').then((res) => setAllCars(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (activeIds.length < 2) {
      setComparison(null);
      return;
    }
    apiFetch(`/cars/compare?ids=${activeIds.join(',')}`)
      .then((res) => setComparison(res))
      .catch(() => setComparison(null));
  }, [activeIds.join(',')]);

  const setIds = (nextIds) => {
    const unique = [...new Set(nextIds)].slice(0, 4);
    setCompareIds(unique);
    setSearchParams({ ids: unique.join(',') });
  };

  const handleAddSlot = (variantId) => {
    if (!variantId) return;
    setIds([...activeIds, Number(variantId)]);
  };

  const handleShareLink = async () => {
    const url = `${window.location.origin}/so-sanh?ids=${activeIds.join(',')}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Đã sao chép liên kết so sánh xe vào bộ nhớ tạm.');
    } catch {
      showToast(url);
    }
  };

  const rows = comparison?.rows?.filter((r) => !onlyDiff || r.isDifferent) || [];

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Công cụ hỗ trợ quyết định · FR04</p>
            <h2>So sánh thông số đối đầu (2 – 4 phiên bản)</h2>
          </div>

          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, padding: '8px 12px', border: '1px solid var(--border-strong)', background: '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />
              Chỉ hiện điểm khác biệt
            </label>
            <button type="button" className="btn btn--outline btn--sm" onClick={handleShareLink}>
              <Share2 size={14} /> Chia sẻ link
            </button>
            <button type="button" className="btn btn--navy btn--sm" onClick={() => window.print()}>
              <Printer size={14} /> Xuất PDF / In bảng
            </button>
          </div>
        </div>

        {/* Thanh thêm xe so sánh (tối đa 4 xe) */}
        <div className="panel no-print" style={{ marginBottom: 22, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {activeIds.map((id) => {
              const car = allCars.find((c) => c.MaPhienBan === id);
              return (
                <span key={id} className="badge" style={{ padding: '7px 10px', gap: 6, textTransform: 'none', fontSize: 13 }}>
                  {car ? `${car.TenHang} ${car.TenPhienBan}` : `Xe #${id}`}
                  <button
                    type="button"
                    onClick={() => setIds(activeIds.filter((x) => x !== id))}
                    style={{ border: 0, background: 'transparent', padding: 0, display: 'inline-flex' }}
                    aria-label="Xóa khỏi so sánh"
                  >
                    <X size={13} />
                  </button>
                </span>
              );
            })}
          </div>

          {activeIds.length < 4 && (
            <select
              defaultValue=""
              onChange={(e) => {
                handleAddSlot(e.target.value);
                e.target.value = '';
              }}
              style={{ height: 38, padding: '0 12px', border: '1px solid var(--border-strong)', background: '#fff', minWidth: 260 }}
            >
              <option value="">+ Thêm phiên bản xe để so sánh ({activeIds.length}/4)</option>
              {allCars
                .filter((c) => !activeIds.includes(c.MaPhienBan))
                .map((c) => (
                  <option key={c.MaPhienBan} value={c.MaPhienBan}>
                    {c.TenHang} {c.TenPhienBan} — {formatVND(c.GiaSauKM)}
                  </option>
                ))}
            </select>
          )}
        </div>

        {!comparison ? (
          <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <span>Vui lòng chọn ít nhất 2 phiên bản xe ở thanh trên để xem bảng so sánh song song.</span>
            <button type="button" className="btn btn--navy btn--sm" onClick={() => setIds([2, 8, 12])}>
              Chọn nhanh 3 mẫu nổi bật
            </button>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="sticky-col">Hạng mục thông số</th>
                  {comparison.cars.map((car) => (
                    <th key={car.MaPhienBan} style={{ minWidth: 240 }}>
                      <img
                        src={car.AnhDaiDien}
                        alt={car.TenPhienBan}
                        style={{ width: '100%', height: 120, objectFit: 'cover', marginBottom: 10 }}
                      />
                      <div style={{ fontSize: 11, color: '#9FB1C5', textTransform: 'uppercase' }}>{car.TenHang}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{car.TenPhienBan}</div>
                      <div className="tabular" style={{ fontSize: 15, color: '#FCA5A5', fontWeight: 700 }}>
                        {formatVND(car.GiaSauKM)}
                      </div>
                      <div className="no-print" style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                        <Link to={`/xe/${car.Slug}`} className="btn btn--outline-light btn--sm" style={{ flex: 1 }}>
                          Chi tiết
                        </Link>
                        <Link to={`/lai-thu?variant=${car.MaPhienBan}`} className="btn btn--cta btn--sm" style={{ flex: 1 }}>
                          Lái thử
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className={row.isDifferent ? 'row-diff' : ''}>
                    <td className="sticky-col">
                      {row.label}
                      {row.isDifferent && (
                        <span style={{ display: 'block', fontSize: 10.5, color: 'var(--warn)', fontWeight: 700 }}>
                          KHÁC BIỆT
                        </span>
                      )}
                    </td>
                    {row.values.map((val, idx) => (
                      <td key={`${row.key}-${idx}`} className="tabular">
                        {typeof val === 'number' ? formatVND(val) : val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
