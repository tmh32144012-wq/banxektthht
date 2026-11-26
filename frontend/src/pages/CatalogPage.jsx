import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../api/client';
import CarCard from '../components/CarCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [brands, setBrands] = useState([]);
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('popular');

  const filters = {
    brand: searchParams.get('brand') || 'all',
    segment: searchParams.get('segment') || 'all',
    fuel: searchParams.get('fuel') || 'all',
    seats: searchParams.get('seats') || 'all',
    transmission: searchParams.get('transmission') || 'all',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    condition: searchParams.get('condition') || 'all',
    q: searchParams.get('q') || ''
  };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  useEffect(() => {
    document.title = 'Bảng giá & Danh mục xe chính hãng — MUCARDI Việt Nam';
    apiFetch('/brands').then((res) => setBrands(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = searchParams.toString();
    apiFetch(`/cars${qs ? `?${qs}` : ''}`)
      .then((res) => setCars(res.data))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const sortedCars = useMemo(() => {
    const list = [...cars];
    if (sortBy === 'price_asc') return list.sort((a, b) => a.GiaSauKM - b.GiaSauKM);
    if (sortBy === 'price_desc') return list.sort((a, b) => b.GiaSauKM - a.GiaSauKM);
    return list.sort((a, b) => (b.LuotXem || 0) - (a.LuotXem || 0));
  }, [cars, sortBy]);

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Danh mục sản phẩm & Bảng giá niêm yết 2026</p>
            <h2>Kho xe chính hãng MUCARDI</h2>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ height: 40, padding: '0 12px', border: '1px solid var(--border-strong)', background: '#fff' }}
            >
              <option value="popular">Sắp xếp: Quan tâm nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setSearchParams({})}>
              <RotateCcw size={14} /> Đặt lại bộ lọc
            </button>
          </div>
        </div>

        {/* Bộ lọc đa tiêu chí FR03 */}
        <div className="panel" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontWeight: 700, fontSize: 13.5, color: 'var(--navy)' }}>
            <SlidersHorizontal size={15} /> Bộ lọc thông minh đa tiêu chí
          </div>
          <div className="grid-4" style={{ gap: 12 }}>
            <div className="field">
              <label>Tìm kiếm từ khóa</label>
              <input
                type="search"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="Tên xe, phiên bản..."
              />
            </div>

            <div className="field">
              <label>Hãng xe</label>
              <select value={filters.brand} onChange={(e) => updateFilter('brand', e.target.value)}>
                <option value="all">Tất cả hãng</option>
                {brands.map((b) => <option key={b.MaHang} value={b.TenHang}>{b.TenHang}</option>)}
              </select>
            </div>

            <div className="field">
              <label>Kiểu dáng / Phân khúc</label>
              <select value={filters.segment} onChange={(e) => updateFilter('segment', e.target.value)}>
                <option value="all">Tất cả phân khúc</option>
                {['Sedan', 'SUV', 'MPV', 'Bán tải', 'Xe điện'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="field">
              <label>Nhiên liệu</label>
              <select value={filters.fuel} onChange={(e) => updateFilter('fuel', e.target.value)}>
                <option value="all">Tất cả nhiên liệu</option>
                {['Xăng', 'Dầu', 'Hybrid', 'Điện'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            <div className="field">
              <label>Số chỗ ngồi</label>
              <select value={filters.seats} onChange={(e) => updateFilter('seats', e.target.value)}>
                <option value="all">Tất cả</option>
                <option value="5">5 chỗ</option>
                <option value="7">7 chỗ</option>
              </select>
            </div>

            <div className="field">
              <label>Hộp số</label>
              <select value={filters.transmission} onChange={(e) => updateFilter('transmission', e.target.value)}>
                <option value="all">Mọi hộp số</option>
                <option value="CVT">CVT / e-CVT</option>
                <option value="DCT">Ly hợp kép DCT</option>
                <option value="9G-TRONIC">9G-TRONIC</option>
                <option value="AWD">AWD / 2 cầu</option>
              </select>
            </div>

            <div className="field">
              <label>Tầm giá tối đa</label>
              <select value={filters.maxPrice} onChange={(e) => updateFilter('maxPrice', e.target.value)}>
                <option value="">Tất cả tầm giá</option>
                <option value="800000000">Dưới 800 triệu</option>
                <option value="1200000000">Dưới 1,2 tỷ</option>
                <option value="2000000000">Dưới 2 tỷ</option>
                <option value="3000000000">Dưới 3 tỷ</option>
              </select>
            </div>

            <div className="field">
              <label>Tình trạng xe</label>
              <select value={filters.condition} onChange={(e) => updateFilter('condition', e.target.value)}>
                <option value="all">Xe mới & Xe cũ Certified</option>
                <option value="used">Chỉ hiện mẫu có xe Certified</option>
              </select>
            </div>
          </div>
        </div>

        <p className="tabular" style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--muted)' }}>
          Hiển thị <strong>{sortedCars.length}</strong> phiên bản xe phù hợp
        </p>

        {loading ? (
          <div className="panel">Đang tải danh mục xe...</div>
        ) : sortedCars.length === 0 ? (
          <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ margin: '0 0 14px', fontSize: 16 }}>Không tìm thấy mẫu xe khớp với tiêu chí lọc hiện tại.</p>
            <button type="button" className="btn btn--navy" onClick={() => setSearchParams({})}>
              Xem tất cả mẫu xe
            </button>
          </div>
        ) : (
          <div className="car-grid">
            {sortedCars.map((car) => <CarCard key={car.MaPhienBan} car={car} />)}
          </div>
        )}
      </div>
    </section>
  );
}
