export function formatVND(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(value)))} VNĐ`;
}

export function formatShortPrice(value) {
  const num = Number(value);
  if (!num) return '—';
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '').replace('.', ',')} tỷ`;
  }
  return `${Math.round(num / 1_000_000)} triệu`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(iso));
}

export function formatDateOnly(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(iso));
}
