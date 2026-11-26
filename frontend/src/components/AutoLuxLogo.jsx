import React from 'react';

/**
 * Logo chính thức AutoLux Việt Nam — Thiết kế mới theo phong cách huy hiệu ô tô châu Âu
 * Tối giản, sắc nét, có phiên bản 'dark' (nền sáng) và 'light' (nền tối).
 */
export default function AutoLuxLogo({ variant = 'dark', compact = false }) {
  const isLight = variant === 'light';
  const primary = isLight ? '#FFFFFF' : '#0F1B29';
  const secondary = isLight ? '#9FB1C5' : '#526071';
  const ring = isLight ? 'rgba(255,255,255,0.28)' : '#CBD5E1';

  return (
    <span className="al-logo" style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
      <svg
        className="al-logo__emblem"
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        {/* Khung lục giác kiến trúc */}
        <polygon
          points="22,2 40,12 40,32 22,42 4,32 4,12"
          stroke={primary}
          strokeWidth="2"
          fill={isLight ? 'rgba(255,255,255,0.04)' : '#F8FAFC'}
        />
        <polygon
          points="22,5.5 36.8,13.8 36.8,30.2 22,38.5 7.2,30.2 7.2,13.8"
          stroke={ring}
          strokeWidth="1"
          fill="none"
        />
        {/* Monogram A cánh khí động học */}
        <path
          d="M12.5 30L20.2 12.5H23.8L31.5 30H27.4L22 17.2L16.6 30H12.5Z"
          fill={primary}
        />
        {/* Thanh điểm nhấn đỏ thể thao cắt ngang */}
        <polygon points="16.5,24.5 29.2,24.5 27.8,27.3 15.2,27.3" fill="#D9232D" />
      </svg>

      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
        <span
          style={{
            fontSize: compact ? 16 : 18.5,
            fontWeight: 800,
            letterSpacing: '0.09em',
            color: primary
          }}
        >
          AUTO<span style={{ color: '#D9232D' }}>LUX</span>
        </span>
        {!compact && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: secondary,
              marginTop: 3
            }}
          >
            VIỆT NAM SHOWROOM
          </span>
        )}
      </span>
    </span>
  );
}
