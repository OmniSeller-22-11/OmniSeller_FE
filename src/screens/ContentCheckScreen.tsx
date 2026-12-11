import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { contentApi, type ListingAuditReportDto, type ListingAuditRowDto } from '../api/contentApi';
import type { ListingCriterionDto } from '../api/productApi';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton, StatStrip } from '../components/ui';
import { channelMeta } from '../config/channels';
import { ContentScanPanel } from '../components/content/ContentScanPanel';

type Filter = 'all' | 'fix' | 'pass';

const STATUS: Record<ListingCriterionDto['status'], { label: string; icon: string; dot: string; chip: string }> = {
  pass: { label: 'Đạt', icon: 'check', dot: 'bg-success text-white', chip: 'bg-brand-paper' },
  warn: { label: 'Nên sửa', icon: 'priority_high', dot: 'bg-[#D08A1E] text-white', chip: 'bg-warning-container' },
  fail: { label: 'Chưa đạt', icon: 'close', dot: 'bg-error text-white', chip: 'bg-error-container' },
};

const MAX_ISSUES = 3;
const MAX_HITS = 3;

function topIssues(row: ListingAuditRowDto): Array<{ key: string; text: string; critical: boolean }> {
  return row.criteria
    .flatMap((criterion) =>
      criterion.issues
        .filter((issue) => issue.severity !== 'info')
        .map((issue) => ({ key: `${criterion.code}-${issue.code}`, text: issue.message, critical: issue.severity === 'critical' })),
    )
    .sort((a, b) => Number(b.critical) - Number(a.critical))
    .slice(0, MAX_ISSUES);
}

const ScoreRing: React.FC<{ score: number; pass: number }> = ({ score, pass }) => {
  const ratio = Math.max(0, Math.min(1, score / 100));
  const color = score >= pass ? 'var(--color-success)' : score >= 50 ? '#D08A1E' : '#A3201B';
  const circumference = 2 * Math.PI * 22;
  return (
    <div className="relative w-14 h-14 shrink-0" role="img" aria-label={`Điểm ${score} trên 100`}>
      <svg viewBox="0 0 52 52" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="26" cy="26" r="22" fill="none" stroke="var(--color-brand-sand)" strokeWidth="5" />
        <circle cx="26" cy="26" r="22" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${circumference * ratio} ${circumference}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-[17px] font-bold text-brand-ink tabular-nums">{score}</span>
    </div>
  );
};

export const ContentCheckScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const [report, setReport] = useState<ListingAuditReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    contentApi
      .getListingAudit(workspace.id)
      .then((res) => setReport(res.data.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace, reload]);

  const rows = useMemo(() => report?.rows ?? [], [report]);
  const needFix = rows.filter((row) => row.needsFix);
  const visible = filter === 'all' ? rows : filter === 'fix' ? needFix : rows.filter((row) => !row.needsFix);
  const passScore = report?.passScore ?? 80;
  const notes = report
    ? [
        report.unlistedCount > 0 ? `${report.unlistedCount} sản phẩm chưa gắn gian hàng nên chưa được chấm. Nhập file sản phẩm theo từng gian hàng để 22.11 biết luật sàn nào áp dụng.` : null,
        report.truncated ? `Đang chấm ${rows.length} tin đăng đầu tiên theo tên sản phẩm.` : null,
        report.rulesVersion ? `Bộ luật listing cập nhật ngày ${report.rulesVersion.split('-').reverse().join('/')}. Đạt chuẩn từ ${passScore} điểm và không dính từ cấm.` : null,
      ].filter((note): note is string => note !== null)
    : [];

  return (
    <PageContainer>
      <PageHeader
        title="Kiểm tra nội dung"
        description="Mỗi tin đăng được chấm 5 tiêu chí theo quy định từng sàn và quét từ ngữ bị cấm. Sửa tin điểm thấp hoặc dính từ cấm trước để tránh bị gỡ, giảm hiển thị."
        actions={
          <Button variant="outline" onClick={() => navigate('/products')} leftIcon={<span className="material-symbols-outlined text-[19px]">inventory_2</span>}>
            Mở danh sách sản phẩm
          </Button>
        }
      />

      <ContentScanPanel />

      {!loading && !failed && rows.length > 0 && (
        <StatStrip
          items={[
            { label: 'Tin đăng đã chấm', value: rows.length },
            { label: 'Điểm trung bình', value: report?.averageScore ?? '—', suffix: '/100', tone: (report?.averageScore ?? 0) >= passScore ? 'good' : 'warn' },
            { label: 'Tin cần sửa', value: needFix.length, tone: needFix.length > 0 ? 'warn' : 'default' },
            { label: 'Dính từ cấm', value: report?.bannedCount ?? 0, tone: (report?.bannedCount ?? 0) > 0 ? 'bad' : 'default' },
          ]}
        />
      )}

      {!loading && !failed && notes.length > 0 && (
        <ul className="-mt-1 flex flex-col gap-1 text-[13px] text-brand-muted" aria-label="Ghi chú">
          {notes.map((note) => (
            <li key={note} className="flex gap-2">
              <span className="material-symbols-outlined text-[16px] mt-px shrink-0" aria-hidden="true">info</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}

      {!loading && !failed && rows.length > 0 && (
        <div role="tablist" aria-label="Lọc kết quả" className="flex flex-wrap gap-1.5">
          {[
            { key: 'all' as const, label: 'Tất cả', count: rows.length },
            { key: 'fix' as const, label: 'Cần sửa', count: needFix.length },
            { key: 'pass' as const, label: 'Đạt chuẩn', count: rows.length - needFix.length },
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
      ) : rows.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="fact_check"
            title={report && report.unlistedCount > 0 ? 'Sản phẩm chưa gắn với gian hàng nào' : 'Chưa có tin đăng để chấm'}
            description="Nhập file sản phẩm xuất từ Seller Center cho từng gian hàng, 22.11 sẽ chấm từng tin theo luật của sàn đó. Muốn thử ngay, dán một đoạn vào ô kiểm tra nhanh ở trên."
            action={<Button onClick={() => navigate('/stores')}>Nhập file sản phẩm</Button>}
          />
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-[22px] bg-white border border-brand-line px-6 py-8 text-center text-[14px] text-brand-muted">
          {filter === 'fix' ? 'Không có tin nào cần sửa.' : 'Chưa có tin nào đạt chuẩn.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((row, index) => {
            const channel = channelMeta(row.channel);
            const problems = topIssues(row);
            const hits = row.ruleHits.filter((hit) => hit.severity !== 'info').slice(0, MAX_HITS);
            return (
              <motion.li
                key={`${row.productId}-${row.channel}`}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 8) * 0.04 }}
                className="rounded-[22px] bg-white border border-brand-line p-5 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <ScoreRing score={row.score} pass={passScore} />
                  <div className="min-w-0 flex-1 basis-[200px]">
                    <p className="text-[16px] font-semibold text-brand-ink truncate">{row.productName}</p>
                    <p className="text-[13px] text-brand-muted truncate">
                      <span className="font-semibold" style={{ color: channel.color }}>{channel.label}</span>
                      {row.shopNames.length > 0 ? ` · ${row.shopNames.join(', ')}` : ''}
                      {row.productSku ? ` · ${row.productSku}` : ''}
                    </p>
                  </div>
                  <span className={`shrink-0 h-7 px-3 rounded-full text-[12px] font-semibold flex items-center ${row.needsFix ? 'bg-warning-container text-warning' : 'bg-success-container text-success'}`}>
                    {row.needsFix ? 'Cần sửa' : 'Đạt chuẩn'}
                  </span>
                  <Button variant="outline" onClick={() => navigate(`/products/${row.productId}/edit`)}>
                    Sửa nội dung
                  </Button>
                </div>
                <ul className="mt-4 grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="Điểm theo tiêu chí">
                  {row.criteria.map((criterion) => {
                    const meta = STATUS[criterion.status] ?? STATUS.pass;
                    return (
                      <li key={criterion.code} className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 ${meta.chip}`}>
                        <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${meta.dot}`}>
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{meta.icon}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-brand-ink truncate">{criterion.label}</span>
                          <span className="block text-[12px] text-brand-muted">
                            {meta.label} · {criterion.score}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {(problems.length > 0 || hits.length > 0) && (
                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    {hits.length > 0 && (
                      <div className="rounded-[16px] border border-error/20 bg-error-container/40 p-4">
                        <p className="text-[13px] font-semibold text-on-error-container">
                          {row.criticalRuleCount > 0 ? `Dính ${row.criticalRuleCount} từ bị cấm` : 'Từ ngữ nên thay'}
                        </p>
                        <ul className="mt-1.5 flex flex-col gap-1.5 text-[14px] text-brand-ink">
                          {hits.map((hit) => (
                            <li key={`${hit.code}-${hit.start}`}>
                              <span className="line-through decoration-error/60">{hit.matched}</span>
                              {hit.replacement ? (
                                <>
                                  {' '}
                                  <span className="text-brand-muted">→</span> <span className="font-semibold">{hit.replacement}</span>
                                </>
                              ) : (
                                <span className="text-brand-muted"> · bỏ cụm này</span>
                              )}
                              <span className="block text-[12px] text-brand-muted">{hit.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {problems.length > 0 && (
                      <div className="rounded-[16px] border border-brand-line bg-brand-paper p-4">
                        <p className="text-[13px] font-semibold text-brand-ink">Nên sửa trước</p>
                        <ul className="mt-1.5 flex flex-col gap-1.5 text-[14px] text-brand-ink">
                          {problems.map((problem) => (
                            <li key={problem.key} className="flex gap-2">
                              <span className={`mt-[7px] w-1.5 h-1.5 shrink-0 rounded-full ${problem.critical ? 'bg-error' : 'bg-[#D08A1E]'}`} aria-hidden="true" />
                              <span>{problem.text}</span>
                            </li>
                          ))}
                        </ul>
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
