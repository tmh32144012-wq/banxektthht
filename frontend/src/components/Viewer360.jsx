import React, { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, ExternalLink } from 'lucide-react';

const Car3DViewer = lazy(() => import('./Car3DViewer'));

/**
 * Khung xem Ngoại thất / Nội thất / Mô hình 3D WebGL 360°
 */
export default function Viewer360({
  colors = [],
  selectedColor,
  onSelectColor,
  carName = '',
  segment = 'SUV',
  fuel = 'Xăng',
  variantId = null
}) {
  const [mode, setMode] = useState('exterior'); // 'exterior' | 'interior' | 'model3d'
  const activeColor = selectedColor || colors[0];
  const imgSrc =
    mode === 'interior'
      ? activeColor?.AnhNoiThat || activeColor?.AnhNgoaiThat
      : activeColor?.AnhNgoaiThat;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div className="tabs-row">
          <button
            type="button"
            className={`tab-btn ${mode === 'exterior' ? 'active' : ''}`}
            onClick={() => setMode('exterior')}
          >
            Ngoại thất
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'interior' ? 'active' : ''}`}
            onClick={() => setMode('interior')}
          >
            Nội thất
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'model3d' ? 'active' : ''}`}
            onClick={() => setMode('model3d')}
          >
            <Box size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Mô hình 3D 360°
          </button>
        </div>

        <Link
          to={`/studio-3d${variantId ? `?variant=${variantId}` : ''}`}
          className="btn btn--outline btn--sm"
        >
          <ExternalLink size={13} /> Mở Studio 3D
        </Link>
      </div>

      {mode === 'model3d' ? (
        <Suspense fallback={<div className="panel" style={{ minHeight: 420 }}>Đang khởi tạo mô hình 3D WebGL...</div>}>
          <Car3DViewer
            paintHex={activeColor?.MaHex || '#0F1B29'}
            paintName={activeColor?.TenMau || 'Tiêu chuẩn'}
            segment={segment}
            fuel={fuel}
            carName={carName}
            height={420}
          />
        </Suspense>
      ) : (
        <div className="viewer-360" style={{ cursor: 'default' }}>
          {imgSrc && (
            <img
              src={imgSrc}
              alt={`${carName} - ${activeColor?.TenMau || ''}`}
              draggable={false}
            />
          )}
          <div className="viewer-360__hud">
            <span>
              Màu sơn: <strong>{activeColor?.TenMau || 'Tiêu chuẩn'}</strong> ({activeColor?.MaHex})
            </span>
            <span>
              {mode === 'interior' ? 'Khoang nội thất chuẩn hãng' : 'Ảnh độ phân giải cao · Chuyển tab Mô hình 3D để xoay 360°'}
            </span>
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div className="swatch-row">
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>Chọn màu sơn:</span>
            {colors.map((c) => (
              <button
                key={c.MaMau}
                type="button"
                className={`swatch-btn ${activeColor?.MaMau === c.MaMau ? 'active' : ''}`}
                style={{ backgroundColor: c.MaHex }}
                onClick={() => onSelectColor && onSelectColor(c)}
                title={c.TenMau}
                aria-label={`Chọn màu ${c.TenMau}`}
              />
            ))}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--navy)' }}>
            {activeColor?.TenMau}
          </span>
        </div>
      )}
    </div>
  );
}
