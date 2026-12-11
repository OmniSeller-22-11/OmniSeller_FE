import React from 'react';
import type { ListingCheckDto } from '../../api/productApi';
import { Button, SectionCard, Skeleton } from '../ui';

const STATUS_BAR: Record<string, string> = {
  pass: 'bg-success',
  warn: 'bg-warning',
  fail: 'bg-brand-accent',
};

const SEVERITY_DOT: Record<string, string> = {
  critical: 'bg-brand-accent',
  warning: 'bg-warning',
  info: 'bg-brand-kraft',
};

interface ListingScoreCardProps {
  check: ListingCheckDto | null;
  loading: boolean;
  error: string | null;
  onAskAi: () => void;
  onOpenContentCheck: () => void;
}

export const ListingScoreCard: React.FC<ListingScoreCardProps> = ({ check, loading, error, onAskAi, onOpenContentCheck }) => {
  const issues = check ? check.criteria.flatMap((criterion) => criterion.issues).sort((a, b) => rank(a.severity) - rank(b.severity)) : [];
  return (
    <SectionCard title="Điểm listing" description={check ? `Theo luật đăng bài ${channelName(check.channel)}, cập nhật khi bạn sửa.` : undefined}>
      {error ? (
        <p className="text-[13px] text-error">{error}</p>
      ) : !check ? (
        <Skeleton variant="rectangular" className="h-[180px] rounded-[16px]" />
      ) : (
        <div className={`transition-opacity ${loading ? 'opacity-70' : ''}`} aria-busy={loading}>
          <div className="flex items-baseline gap-2">
            <span className={`font-display text-[40px] leading-none font-extrabold tracking-[-0.04em] tabular-nums ${check.score >= 80 ? 'text-success' : check.score >= 50 ? 'text-warning' : 'text-brand-accent'}`}>
              {check.score}
            </span>
            <span className="text-[14px] text-brand-muted">/100 điểm</span>
          </div>
          <ul className="mt-4 flex flex-col gap-2.5">
            {check.criteria.map((criterion) => (
              <li key={criterion.code}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-brand-ink">{criterion.label}</span>
                  <span className="tabular-nums text-brand-muted">{criterion.score}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-brand-paper overflow-hidden">
                  <div className={`h-full rounded-full ${STATUS_BAR[criterion.status]}`} style={{ width: `${Math.max(3, criterion.score)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {issues.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2 text-[13px] text-brand-ink" aria-label="Việc cần sửa">
              {issues.slice(0, 5).map((issue) => (
                <li key={issue.code} className="flex gap-2">
                  <span className={`mt-1.5 w-2 h-2 shrink-0 rounded-full ${SEVERITY_DOT[issue.severity]}`} aria-hidden="true" />
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          )}
          <Button className="mt-5 w-full" variant="outline" onClick={onAskAi} leftIcon={<span className="material-symbols-outlined text-[19px]">auto_awesome</span>}>
            Kiểm tra listing bằng AI
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={onOpenContentCheck}
        className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer"
      >
        Soát từ cấm theo luật từng sàn
        <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
      </button>
    </SectionCard>
  );
};

function rank(severity: string): number {
  return severity === 'critical' ? 0 : severity === 'warning' ? 1 : 2;
}

function channelName(channel: string): string {
  if (channel === 'tiktok_shop') return 'TikTok Shop';
  if (channel === 'website') return 'website';
  return 'Shopee';
}
