import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { contentApi, type ContentCheckDto } from '../api/contentApi';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton, StatStrip } from '../components/ui';
import { formatRelativeTime } from '../utils/format';
import { ContentScanPanel } from '../components/content/ContentScanPanel';

type Result = 'pass' | 'warning' | 'fail';
type Filter = 'all' | 'fix' | 'pass';

const RESULT: Record<Result, { label: string; icon: string; chip: string }> = {
  pass: { label: 'Đạt', icon: 'check', chip: 'bg-success-container text-success' },
  warning: { label: 'Nên sửa', icon: 'priority_high', chip: 'bg-warning-container text-warning' },
  fail: { label: 'Vi phạm', icon: 'close', chip: 'bg-error-container text-on-error-container' },
};

const CRITERIA: Array<{ key: keyof ContentCheckDto; label: string; hint: string }> = [
  { key: 'bannedWordsResult', label: 'Từ cấm', hint: 'Từ ngữ tuyệt đối, cam kết sai, từ nhạy cảm' },
  { key: 'titleLengthResult', label: 'Độ dài tiêu đề', hint: 'Shopee tối đa 120 ký tự, TikTok 255' },
  { key: 'seoKeywordsResult', label: 'Từ khóa', hint: 'Từ khách hay tìm có trong tiêu đề, mô tả' },
  { key: 'listingRulesResult', label: 'Quy định đăng bán', hint: 'Danh mục, thuộc tính bắt buộc' },
  { key: 'formattingResult', label: 'Trình bày', hint: 'Viết hoa, ký tự đặc biệt, xuống dòng' },
];

function normalizeResult(value: string): Result {
  const lower = (value ?? '').toLowerCase();
  if (lower === 'fail') return 'fail';
  if (lower === 'warning' || lower === 'warn') return 'warning';
  return 'pass';
}

function issues(check: ContentCheckDto): number {
  return CRITERIA.filter((criterion) => normalizeResult(String(check[criterion.key])) !== 'pass').length;
}

function readMissing(detail: Record<string, unknown>): string[] {
  const missing = detail?.missing;
  return Array.isArray(missing) ? missing.filter((item): item is string => typeof item === 'string') : [];
}

function readBanned(detail: Record<string, unknown>): { flagged?: string; reason?: string; suggestion?: string } {
  const pick = (key: string) => (typeof detail?.[key] === 'string' ? (detail[key] as string) : undefined);
  return { flagged: pick('flagged'), reason: pick('reason'), suggestion: pick('suggestion') };
}

const ScoreRing: React.FC<{ score: number; max: number }> = ({ score, max }) => {
  const ratio = max > 0 ? score / max : 0;
  const color = ratio >= 0.8 ? 'var(--color-success)' : ratio >= 0.6 ? '#D08A1E' : '#A3201B';
  const circumference = 2 * Math.PI * 22;
  return (
    <div className="relative w-14 h-14 shrink-0" aria-label={`Điểm ${score} trên ${max}`}>
      <svg viewBox="0 0 52 52" className="w-full h-full -rotate-90">
        <circle cx="26" cy="26" r="22" fill="none" stroke="var(--color-brand-sand)" strokeWidth="5" />
        <circle cx="26" cy="26" r="22" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${circumference * ratio} ${circumference}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-[17px] font-bold text-brand-ink tabular-nums">
        {score}
        <span className="text-[11px] font-semibold text-brand-muted">/{max}</span>
      </span>
    </div>
  );
};

export const ContentCheckScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const [checks, setChecks] = useState<ContentCheckDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    contentApi
      .getByWorkspace(workspace.id)
      .then((res) => setChecks(res.data.data ?? []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace, reload]);

  const sorted = useMemo(() => [...checks].sort((a, b) => a.score / (a.maxScore || 5) - b.score / (b.maxScore || 5)), [checks]);
  const needFix = sorted.filter((check) => issues(check) > 0);
  const visible = filter === 'all' ? sorted : filter === 'fix' ? needFix : sorted.filter((check) => issues(check) === 0);
  const average = checks.length > 0 ? checks.reduce((sum, check) => sum + check.score, 0) / checks.length : 0;
  const bannedCount = checks.filter((check) => normalizeResult(check.bannedWordsResult) === 'fail').length;

  return (
    <PageContainer>
      <PageHeader
        title="Kiểm tra nội dung"
        description="Mỗi tin đăng được chấm 5 tiêu chí theo luật sàn. Sửa mục vi phạm trước để tránh bị gỡ hoặc giảm hiển thị."
        actions={
          <Button variant="outline" onClick={() => navigate('/products')} leftIcon={<span className="material-symbols-outlined text-[19px]">inventory_2</span>}>
            Mở danh sách sản phẩm
          </Button>
        }
      />

      <ContentScanPanel />

      {!loading && !failed && checks.length > 0 && (
        <StatStrip
          items={[
            { label: 'Điểm trung bình', value: average.toFixed(1).replace('.', ','), suffix: '/5' },
            { label: 'Tin cần sửa', value: needFix.length, tone: needFix.length > 0 ? 'warn' : 'default' },
            { label: 'Dính từ cấm', value: bannedCount, tone: bannedCount > 0 ? 'bad' : 'default' },
          ]}
        />
      )}

      {!loading && !failed && checks.length > 0 && (
        <div role="tablist" aria-label="Lọc kết quả" className="flex gap-1.5">
          {[
            { key: 'all' as const, label: 'Tất cả', count: checks.length },
            { key: 'fix' as const, label: 'Cần sửa', count: needFix.length },
            { key: 'pass' as const, label: 'Đạt chuẩn', count: checks.length - needFix.length },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={`h-9 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-2 cursor-pointer ${
                filter === item.key ? 'bg-brand-ink text-brand-paper' : 'bg-white border border-brand-line text-brand-ink hover:border-brand-ink/30'
              }`}
            >
              {item.label}
              <span className="tabular-nums opacity-70">{item.count}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[150px] rounded-[22px]" />
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="cloud_off"
            title="Chưa tải được kết quả kiểm tra"
            description="Tính năng này có trong gói Premium trở lên. Nếu bạn đã có gói, hãy tải lại."
            action={
              <>
                <Button onClick={() => setReload((value) => value + 1)}>Tải lại</Button>
                <Button variant="outline" onClick={() => navigate('/settings/plans')}>
                  Xem gói
                </Button>
              </>
            }
          />
        </div>
      ) : checks.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="fact_check"
            title="Chưa có tin đăng nào được kiểm tra"
            description="Dán đoạn văn vào ô kiểm tra nhanh ở trên, hoặc mở một sản phẩm để chấm listing theo 5 tiêu chí của sàn."
            action={<Button onClick={() => navigate('/products')}>Mở danh sách sản phẩm</Button>}
          />
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((check, index) => {
            const count = issues(check);
            const missing = readMissing(check.seoKeywordsDetail);
            const banned = readBanned(check.bannedWordsDetail);
            return (
              <motion.li
                key={check.id}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 8) * 0.04 }}
                className="rounded-[22px] bg-white border border-brand-line p-5 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]"
              >
                <div className="flex items-center gap-4">
                  <ScoreRing score={check.score} max={check.maxScore || 5} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[16px] font-semibold text-brand-ink">{count === 0 ? 'Đạt chuẩn cả 5 tiêu chí' : `Cần sửa ${count} mục`}</p>
                    <p className="text-[13px] text-brand-muted">Kiểm tra {formatRelativeTime(check.checkedAt).toLowerCase()} · mã tin {check.productListingId.slice(0, 8)}</p>
                  </div>
                </div>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {CRITERIA.map((criterion) => {
                    const result = normalizeResult(String(check[criterion.key]));
                    const meta = RESULT[result];
                    return (
                      <li key={criterion.key} title={criterion.hint} className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 ${result === 'pass' ? 'bg-brand-paper' : meta.chip}`}>
                        <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${result === 'pass' ? 'bg-success text-white' : result === 'warning' ? 'bg-[#D08A1E] text-white' : 'bg-error text-white'}`}>
                          <span className="material-symbols-outlined text-[15px]">{meta.icon}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-brand-ink truncate">{criterion.label}</span>
                          <span className="block text-[12px] text-brand-muted">{meta.label}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {(banned.flagged || missing.length > 0) && (
                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    {banned.flagged && (
                      <div className="rounded-[16px] border border-error/20 bg-error-container/40 p-4">
                        <p className="text-[13px] font-semibold text-on-error-container">Cụm từ bị cấm</p>
                        <p className="mt-1 text-[14px] text-brand-ink">
                          <span className="line-through decoration-error/60">{banned.flagged}</span>
                          {banned.suggestion && (
                            <>
                              {' '}
                              <span className="text-brand-muted">→</span> <span className="font-semibold">{banned.suggestion}</span>
                            </>
                          )}
                        </p>
                        {banned.reason && <p className="mt-1 text-[13px] text-brand-muted">{banned.reason}</p>}
                      </div>
                    )}
                    {missing.length > 0 && (
                      <div className="rounded-[16px] border border-brand-line bg-brand-paper p-4">
                        <p className="text-[13px] font-semibold text-brand-ink">Nên thêm các từ khóa</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {missing.map((keyword) => (
                            <span key={keyword} className="h-7 px-3 rounded-full bg-white border border-brand-line text-[13px] text-brand-ink flex items-center">
                              {keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
};
