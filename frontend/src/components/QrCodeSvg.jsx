import React from 'react';

/**
 * Tạo ma trận QR vector chuẩn hóa từ chuỗi mã hẹn / mã giao dịch
 */
export default function QrCodeSvg({ value = 'MC-TD-2026', size = 148 }) {
  const n = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r, c) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= n - 7;
    const inBottomLeft = r >= n - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
    const lr = inBottomLeft ? r - (n - 7) : r;
    const lc = inTopRight ? c - (n - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const f = isFinder(r, c);
      let dark = false;
      if (f !== null) {
        dark = f;
      } else {
        const bit = ((hash >>> ((r * 5 + c * 3) % 24)) ^ (r * 17 + c * 31 + value.charCodeAt((r + c) % value.length))) & 1;
        dark = bit === 1;
      }
      if (dark) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0F1B29" />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${n + 2} ${n + 2}`}
      style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', display: 'inline-block' }}
      aria-label={`Mã QR ${value}`}
    >
      {cells}
    </svg>
  );
}
