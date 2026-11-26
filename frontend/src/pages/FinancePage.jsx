import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiFetch } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatVND } from '../utils/format';

export default function FinancePage({ defaultTab = 'onroad' }) {
  const { setLeadModalCar } = useApp();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(defaultTab);
  const [cars, setCars] = useState([]);
  const [feeConfigs, setFeeConfigs] = useState([]);
  const [banks, setBanks] = useState([]);

  // On-road state (FR05)
  const [variantId, setVariantId] = useState(Number(searchParams.get('variant')) || 2);
  const [province, setProvince] = useState(searchParams.get('province') || 'Hà Nội');
  const [customerType, setCustomerType] = useState('personal');
  const [includePhysical, setIncludePhysical] = useState(true);
  const [onRoadData, setOnRoadData] = useState(null);

  // Installment state (FR06)
  const [downPercent, setDownPercent] = useState(20);
  const [termYears, setTermYears] = useState(5);
  const [bankId, setBankId] = useState(2); // Techcombank 7.5% / 10.5%
  const [loanData, setLoanData] = useState(null);
  const [showAllMonths, setShowAllMonths] = useState(false);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    document.title =
      tab === 'onroad'
        ? 'Dự toán chi phí lăn bánh ô tô 2026 — AutoLux Việt Nam'
        : 'Ước tính vay mua xe trả góp dư nợ giảm dần — AutoLux Việt Nam';
  }, [tab]);

  useEffect(() => {
    Promise.all([apiFetch('/cars'), apiFetch('/fee-configs'), apiFetch('/bank-packages')])
      .then(([cRes, fRes, bRes]) => {
        setCars(cRes.data);
        setFeeConfigs(fRes.data);
        setBanks(bRes.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!variantId) return;
    apiFetch('/finance/on-road', {
      method: 'POST',
      body: JSON.stringify({
        maPhienBan: variantId,
        tinhThanh: province,
        customerType,
        includePhysicalInsurance: includePhysical
      })
    })
      .then((res) => setOnRoadData(res))
      .catch(() => {});
  }, [variantId, province, customerType, includePhysical]);

  const selectedCar = cars.find((c) => c.MaPhienBan === Number(variantId));

  useEffect(() => {
    if (!selectedCar) return;
    apiFetch('/finance/installment', {
      method: 'POST',
      body: JSON.stringify({
        maPhienBan: selectedCar.MaPhienBan,
        carPrice: selectedCar.GiaSauKM,
        downPaymentPercent: downPercent,
        termYears,
        maGoiVay: bankId
      })
    })
      .then((res) => setLoanData(res.data))
      .catch(() => {});
  }, [selectedCar?.MaPhienBan, downPercent, termYears, bankId]);

  const yearlyChart = useMemo(() => {
    if (!loanData?.lichTraNo) return [];
    const map = {};
    for (const row of loanData.lichTraNo) {
      if (!map[row.nam]) map[row.nam] = { nam: `Năm ${row.nam}`, Goc: 0, Lai: 0 };
      map[row.nam].Goc += row.tienGoc;
      map[row.nam].Lai += row.tienLai;
    }
    return Object.values(map).map((r) => ({
      ...r,
      Goc: Math.round(r.Goc / 1_000_000),
      Lai: Math.round(r.Lai / 1_000_000)
    }));
  }, [loanData]);

  const displayedMonths = showAllMonths
    ? loanData?.lichTraNo || []
    : (loanData?.lichTraNo || []).slice(0, 18);

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Trung tâm tài chính AutoLux · Không cần đăng nhập</p>
            <h2>{tab === 'onroad' ? 'Dự toán chi phí lăn bánh (FR05)' : 'Ước tính vay mua xe trả góp (FR06)'}</h2>
          </div>

          <div className="tabs-row">
            <button type="button" className={`tab-btn ${tab === 'onroad' ? 'active' : ''}`} onClick={() => setTab('onroad')}>
              Dự toán lăn bánh
            </button>
            <button type="button" className={`tab-btn ${tab === 'installment' ? 'active' : ''}`} onClick={() => setTab('installment')}>
              Ước tính trả góp
            </button>
          </div>
        </div>

        {/* TAB 1: DỰ TOÁN LĂN BÁNH */}
        {tab === 'onroad' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="panel" style={{ display: 'grid', gap: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>Thông số xe & địa phương đăng ký</h3>

              <div className="field">
                <label>Chọn dòng xe & phiên bản</label>
                <select value={variantId} onChange={(e) => setVariantId(Number(e.target.value))}>
                  {cars.map((c) => (
                    <option key={c.MaPhienBan} value={c.MaPhienBan}>
                      {c.TenHang} {c.TenPhienBan} ({c.NhienLieu} · {c.SoCho} chỗ) — {formatVND(c.GiaNiemYet)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Tỉnh / Thành phố ra biển số</label>
                <select value={province} onChange={(e) => setProvince(e.target.value)}>
                  {feeConfigs.map((f) => (
                    <option key={f.MaCauHinhPhi} value={f.TinhThanh}>
                      {f.TinhThanh} (KV {f.KhuVucBienSo} · Trước bạ {Math.round(f.TyLeTruocBa * 100)}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Đối tượng đứng tên đăng ký</label>
                <div className="tabs-row">
                  <button
                    type="button"
                    className={`tab-btn ${customerType === 'personal' ? 'active' : ''}`}
                    onClick={() => setCustomerType('personal')}
                  >
                    Cá nhân (1.560.000đ/năm)
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${customerType === 'corporate' ? 'active' : ''}`}
                    onClick={() => setCustomerType('corporate')}
                  >
                    Doanh nghiệp (2.160.000đ/năm)
                  </button>
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 14, border: '1px solid var(--border)', background: 'var(--bg)', cursor: 'pointer', fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={includePhysical}
                  onChange={(e) => setIncludePhysical(e.target.checked)}
                />
                <span>Bao gồm <strong>Bảo hiểm vật chất thân vỏ (1.3% giá niêm yết)</strong> — khuyến nghị cho xe mới & xe vay ngân hàng</span>
              </label>

              {selectedCar && (
                <div style={{ display: 'flex', gap: 10 }}>
                  <Link to={`/lai-thu?variant=${selectedCar.MaPhienBan}`} className="btn btn--cta" style={{ flex: 1 }}>
                    Đăng ký lái thử mẫu này
                  </Link>
                  <Link to={`/dat-coc?variant=${selectedCar.MaPhienBan}`} className="btn btn--navy" style={{ flex: 1 }}>
                    Đặt cọc giữ xe 48h
                  </Link>
                </div>
              )}
            </div>

            <div className="panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>Bảng dự toán chi phí lăn bánh</h3>
                {onRoadData?.data?.isEV && <span className="badge badge--ev">Xe điện · 0% Trước bạ</span>}
              </div>

              {onRoadData ? (
                <>
                  <div className="data-table-wrap" style={{ marginBottom: 18 }}>
                    <table className="data-table">
                      <tbody>
                        <tr>
                          <td>1. Giá bán niêm yết (đã gồm VAT)</td>
                          <td className="tabular" style={{ textAlign: 'right', fontWeight: 600 }}>{formatVND(onRoadData.data.breakdown.giaNiemYet)}</td>
                        </tr>
                        <tr>
                          <td>2. Lệ phí trước bạ ({Math.round(onRoadData.data.breakdown.tyLeTruocBa * 100)}%)</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.thueTruocBa)}</td>
                        </tr>
                        <tr>
                          <td>3. Phí đăng ký cấp biển số ({onRoadData.data.tinhThanh})</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.phiBienSo)}</td>
                        </tr>
                        <tr>
                          <td>4. Phí kiểm định an toàn kỹ thuật (xe mới)</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.phiDangKiem)}</td>
                        </tr>
                        <tr>
                          <td>5. Phí sử dụng đường bộ (12 tháng — {customerType === 'corporate' ? 'Doanh nghiệp' : 'Cá nhân'})</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.phiDuongBo)}</td>
                        </tr>
                        <tr>
                          <td>6. Bảo hiểm TNDS bắt buộc ({onRoadData.data.soCho} chỗ · NĐ 67/2023)</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.baoHiemTNDS)}</td>
                        </tr>
                        <tr>
                          <td>7. Bảo hiểm vật chất xe tự nguyện (1.3%)</td>
                          <td className="tabular" style={{ textAlign: 'right' }}>{formatVND(onRoadData.data.breakdown.baoHiemVatChat)}</td>
                        </tr>
                        <tr>
                          <td style={{ color: 'var(--red)', fontWeight: 600 }}>8. Khuyến mãi / Ưu đãi đại lý trừ trực tiếp</td>
                          <td className="tabular" style={{ textAlign: 'right', color: 'var(--red)', fontWeight: 700 }}>
                            -{formatVND(onRoadData.data.breakdown.khuyenMai)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="panel panel--navy" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 20 }}>
                    <div>
                      <div style={{ fontSize: 12, color: '#9FB1C5', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                        Tổng chi phí lăn bánh dự kiến
                      </div>
                      <div style={{ fontSize: 13, color: '#CBD5E1' }}>
                        {onRoadData.car.TenHang} {onRoadData.car.TenPhienBan} · {onRoadData.data.tinhThanh}
                      </div>
                    </div>
                    <strong className="tabular" style={{ fontSize: 28 }}>
                      {formatVND(onRoadData.data.tongChiPhiLanBanh)}
                    </strong>
                  </div>
                </>
              ) : (
                <p>Đang tính toán...</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ƯỚC TÍNH VAY TRẢ GÓP (DƯ NỢ GIẢM DẦN) */}
        {tab === 'installment' && (
          <div style={{ display: 'grid', gap: 24 }}>
            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="panel" style={{ display: 'grid', gap: 18 }}>
                <h3 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>Tùy chỉnh phương án vay ngân hàng</h3>

                <div className="field">
                  <label>Chọn phiên bản xe (tính theo giá sau ưu đãi)</label>
                  <select value={variantId} onChange={(e) => setVariantId(Number(e.target.value))}>
                    {cars.map((c) => (
                      <option key={c.MaPhienBan} value={c.MaPhienBan}>
                        {c.TenHang} {c.TenPhienBan} — {formatVND(c.GiaSauKM)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Chọn gói vay ngân hàng liên kết</label>
                  <div className="grid-2" style={{ gap: 8 }}>
                    {banks.map((b) => (
                      <button
                        key={b.MaGoiVay}
                        type="button"
                        onClick={() => setBankId(b.MaGoiVay)}
                        style={{
                          padding: '10px 12px',
                          textAlign: 'left',
                          border: `1px solid ${bankId === b.MaGoiVay ? 'var(--navy)' : 'var(--border-strong)'}`,
                          background: bankId === b.MaGoiVay ? 'var(--navy)' : '#FFFFFF',
                          color: bankId === b.MaGoiVay ? '#FFFFFF' : 'var(--titan)'
                        }}
                      >
                        <strong style={{ display: 'block', fontSize: 14 }}>{b.TenNganHang}</strong>
                        <span className="tabular" style={{ fontSize: 12, opacity: 0.85 }}>
                          Năm 1: {b.LaiSuatNamDau}% · Sau đó: {b.LaiSuatThaNoi}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                    <span>Tỷ lệ thanh toán trả trước (15% – 80%)</span>
                    <strong className="tabular" style={{ color: 'var(--red)' }}>
                      {downPercent}% ({loanData ? formatVND(loanData.soTienTraTruoc) : '—'})
                    </strong>
                  </div>
                  <input
                    className="range-input"
                    type="range"
                    min={15}
                    max={80}
                    step={5}
                    value={downPercent}
                    onChange={(e) => setDownPercent(Number(e.target.value))}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                    <span>Thời hạn vay tín dụng (1 – 8 năm)</span>
                    <strong className="tabular" style={{ color: 'var(--navy)' }}>
                      {termYears} năm ({termYears * 12} tháng)
                    </strong>
                  </div>
                  <input
                    className="range-input"
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={termYears}
                    onChange={(e) => setTermYears(Number(e.target.value))}
                  />
                </div>

                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
                  Phương thức tính: <strong>Dư nợ giảm dần (Amortization)</strong> — Gốc chia đều mỗi tháng, lãi giảm dần theo dư nợ thực tế đầu kỳ.
                </p>

                {selectedCar && (
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn--cta"
                      style={{ flex: 1 }}
                      onClick={() => setLeadModalCar(selectedCar)}
                    >
                      Đăng ký tư vấn trả góp
                    </button>
                    <Link to={`/dat-coc?variant=${selectedCar.MaPhienBan}`} className="btn btn--navy" style={{ flex: 1 }}>
                      Đặt cọc giữ xe 48h
                    </Link>
                  </div>
                )}
              </div>

              {loanData && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="kpi-card">
                      <span>Số tiền trả trước ({loanData.tyLeTraTruoc}%)</span>
                      <strong className="tabular">{formatVND(loanData.soTienTraTruoc)}</strong>
                    </div>
                    <div className="kpi-card">
                      <span>Số tiền vay ngân hàng</span>
                      <strong className="tabular">{formatVND(loanData.soTienVay)}</strong>
                    </div>
                    <div className="kpi-card" style={{ borderLeft: '4px solid var(--red)' }}>
                      <span>Trả tháng đầu tiên ({loanData.laiSuatNamDau}%)</span>
                      <strong className="tabular" style={{ color: 'var(--red)' }}>{formatVND(loanData.traThangDau)}</strong>
                    </div>
                    <div className="kpi-card">
                      <span>Trả tháng cuối cùng</span>
                      <strong className="tabular">{formatVND(loanData.traThangCuoi)}</strong>
                    </div>
                    <div className="kpi-card">
                      <span>Tổng tiền lãi ({loanData.tongSoThang} tháng)</span>
                      <strong className="tabular">{formatVND(loanData.tongTienLai)}</strong>
                    </div>
                    <div className="kpi-card">
                      <span>Tổng tiền phải trả (Trả trước + Gốc + Lãi)</span>
                      <strong className="tabular">{formatVND(loanData.tongTienPhaiTra)}</strong>
                    </div>
                  </div>

                  <div className="panel" style={{ padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--navy)', marginBottom: 10 }}>
                      Biểu đồ Gốc & Lãi theo từng năm (đơn vị: triệu VNĐ)
                    </div>
                    <div style={{ width: '100%', height: 220 }}>
                      <ResponsiveContainer>
                        <BarChart data={yearlyChart}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="nam" fontSize={12} />
                          <YAxis fontSize={12} />
                          <Tooltip formatter={(v) => `${v} triệu VNĐ`} />
                          <Legend />
                          <Bar dataKey="Goc" name="Tiền gốc" fill="#0F1B29" />
                          <Bar dataKey="Lai" name="Tiền lãi" fill="#D9232D" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH TRẢ NỢ CHI TIẾT TỪNG THÁNG */}
            {loanData && (
              <div className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>
                      Lịch trả nợ chi tiết theo từng tháng ({loanData.bankName} — {loanData.tongSoThang} kỳ)
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--muted)' }}>
                      Tháng 1–12 áp dụng lãi ưu đãi {loanData.laiSuatNamDau}%/năm · Từ tháng 13 áp dụng lãi thả nổi {loanData.laiSuatThaNoi}%/năm.
                    </p>
                  </div>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setShowAllMonths((v) => !v)}>
                    {showAllMonths ? 'Thu gọn 18 tháng đầu' : `Xem đủ ${loanData.tongSoThang} tháng`}
                  </button>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Kỳ (Tháng)</th>
                        <th>Lãi suất (%/năm)</th>
                        <th>Dư nợ đầu kỳ</th>
                        <th>Tiền gốc hàng tháng</th>
                        <th>Tiền lãi hàng tháng</th>
                        <th>Tổng phải trả</th>
                        <th>Dư nợ cuối kỳ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedMonths.map((r) => (
                        <tr key={r.thang}>
                          <td className="tabular">Tháng {r.thang}</td>
                          <td className="tabular">{r.laiSuatApDung}%</td>
                          <td className="tabular">{formatVND(r.duNoDauKy)}</td>
                          <td className="tabular">{formatVND(r.tienGoc)}</td>
                          <td className="tabular">{formatVND(r.tienLai)}</td>
                          <td className="tabular" style={{ fontWeight: 700, color: 'var(--navy)' }}>{formatVND(r.tongTraHangThang)}</td>
                          <td className="tabular">{formatVND(r.duNoCuoiKy)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
