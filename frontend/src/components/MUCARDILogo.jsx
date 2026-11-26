import React from 'react';

/**
 * Logo chính thức MUCARDI Việt Nam — Huy hiệu lục giác ô tô châu Âu với monogram chữ M
 * Tối giản, sắc nét, có phiên bản 'dark' (nền sáng) và 'light' (nền tối).
 */
export default function MUCARDILogo({ variant = 'dark', compact = false }) {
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
        {/* Monogram M thể thao sắc nét */}
        <path
          d="M11.5 30V14H15.6L22 23.2L28.4 14H32.5V30H28.7V20.4L22 29.4L15.3 20.4V30H11.5Z"
          fill={primary}
        />
        {/* Điểm nhấn đỏ thể thao ở tâm chữ M */}
        <polygon points="19.8,14 24.2,14 22,18.2" fill="#D9232D" />
      </svg>

      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
        <span
          style={{
            fontSize: compact ? 16 : 18.5,
            fontWeight: 800,
            letterSpacing: '0.11em',
            color: primary
          }}
        >
          MUC<span style={{ color: '#D9232D' }}>ARDI</span>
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
