const vndFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

export function formatVnd(value: number): string {
  return `${vndFormatter.format(Math.round(value))}₫`;
}

export function formatCount(value: number): string {
  return vndFormatter.format(Math.round(value));
}

export function formatMillions(value: number): string {
  return `${(value / 1_000_000).toFixed(1).replace('.', ',')}M₫`;
}

export function formatVndCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(abs >= 10_000_000_000 ? 0 : 1).replace('.', ',')} tỷ₫`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 100_000_000 ? 0 : 1).replace('.', ',')} tr₫`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k₫`;
  return `${sign}${vndFormatter.format(Math.round(abs))}₫`;
}

export function formatRelativeTime(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return 'Chưa đồng bộ';
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  if (Number.isNaN(diffMs)) return 'Chưa đồng bộ';
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return then.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}
