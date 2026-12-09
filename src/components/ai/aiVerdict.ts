export const VERDICT: Record<'ok' | 'needs_improvement' | 'risky', { label: string; icon: string; className: string }> = {
  ok: { label: 'Đạt chuẩn', icon: 'check_circle', className: 'bg-success-container text-success' },
  needs_improvement: { label: 'Nên chỉnh', icon: 'edit_note', className: 'bg-warning-container text-warning' },
  risky: { label: 'Có rủi ro bị gỡ', icon: 'gpp_maybe', className: 'bg-error-container text-on-error-container' },
};
