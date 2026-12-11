import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { adminApi, type AiCostBudgetDto, type AiCostReportDto } from '../api/adminApi';
import { Button, EmptyState, PageContainer, PageHeader, SectionCard, Skeleton, StatStrip } from '../components/ui';

const PERIODS = [7, 30, 90] as const;

const usd = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—';
  const amount = Number(value);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Math.abs(amount) < 1 ? 4 : 2 }).format(amount);
};

const pct = (value: number | null | undefined) => (value === null || value === undefined ? '—' : `${Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);

const TONE: Record<AiCostBudgetDto['status'], 'good' | 'warn' | 'bad'> = { ok: 'good', warn: 'warn', over: 'bad' };

const budgetLine = (budget: AiCostBudgetDto) => (budget.budgetUsd ? `/${usd(budget.budgetUsd)}` : '');

const dayLabel = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

const DailyColumns: React.FC<{ days: AiCostReportDto['daily']; budget?: number }> = ({ days, budget }) => {
  const values = days.map((day) => Number(day.costUsd));
  const max = Math.max(...values, budget ?? 0, 0.0001);
  const over = days.filter((day) => budget !== undefined && Number(day.costUsd) > budget).length;
  return (
    <div>
      <div
        role="img"
        aria-label={`Chi phí ${days.length} ngày, cao nhất ${usd(Math.max(...values, 0))} một ngày${budget !== undefined ? `, ${over} ngày vượt ngân sách` : ''}`}
        className="relative h-[220px] flex items-end gap-[3px] border-b border-brand-line"
      >
        {budget !== undefined && (
          <div className="absolute left-0 right-0 border-t border-dashed border-brand-red pointer-events-none" style={{ bottom: `${(budget / max) * 100}%` }}>
            <span className="absolute left-0 -top-[22px] px-1.5 rounded-[6px] bg-white text-[11px] font-semibold text-brand-red">Ngân sách {usd(budget)}</span>
          </div>
        )}
        {days.map((day) => {
          const value = Number(day.costUsd);
          const height = value > 0 ? Math.max((value / max) * 100, 2) : 0;
          return (
            <div
              key={day.day}
              title={`${dayLabel(day.day)}: ${usd(value)}, ${day.requests + day.background} lượt`}
              className={`flex-1 min-w-0 rounded-t-[4px] ${budget !== undefined && value > budget ? 'bg-brand-red' : 'bg-brand-ink'}`}
              style={{ height: `${height}%` }}
            />
          );
        })}
      </div>
      {days.length > 0 && (
        <div className="mt-2 flex justify-between text-[12px] text-brand-muted tabular-nums">
          <span>{dayLabel(days[0].day)}</span>
          <span>{dayLabel(days[days.length - 1].day)}</span>
        </div>
      )}
    </div>
  );
};

export const AdminAiCostsScreen: React.FC = () => {
  const { user } = useAuth();
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [report, setReport] = useState<AiCostReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const isAdmin = user?.platformAdmin === true;

  useEffect(() => {
    if (!isAdmin) return;
    setLoading(true);
    setFailed(false);
    adminApi
      .getAiCosts(days)
      .then((res) => setReport(res.data.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [isAdmin, days, reload]);

  if (!isAdmin) {
    return (
      <PageContainer>
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState icon="lock" title="Trang dành cho admin 22.11" description="Bảng chi phí AI chỉ mở cho tài khoản quản trị nền tảng." />
        </div>
      </PageContainer>
    );
  }

  const dailyBudget = report?.today.budgetUsd ?? undefined;

  return (
    <PageContainer>
      <PageHeader
        title="Chi phí AI"
        description="Tiền gọi mô hình AI của toàn nền tảng, gồm câu hỏi của khách và câu trả lời AI soạn sẵn cho radar. Câu trả lời dùng lại từ bộ nhớ đệm không tốn tiền."
        actions={
          <div role="tablist" aria-label="Khoảng thời gian" className="flex gap-1.5">
            {PERIODS.map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={days === value}
                onClick={() => setDays(value)}
                className={`h-9 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer ${
                  days === value ? 'bg-brand-ink text-brand-paper' : 'bg-white border border-brand-line text-brand-ink hover:border-brand-ink/30'
                }`}
              >
                {value} ngày
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton variant="rectangular" className="h-[96px] rounded-[22px]" />
          <Skeleton variant="rectangular" className="h-[300px] rounded-[22px]" />
        </div>
      ) : failed || !report ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState icon="cloud_off" title="Chưa tải được chi phí AI" description="Kiểm tra kết nối mạng rồi thử lại." action={<Button onClick={() => setReload((value) => value + 1)}>Thử lại</Button>} />
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              { label: `Chi phí ${report.days} ngày`, value: usd(report.totalCostUsd) },
              { label: 'Hôm nay', value: usd(report.today.spentUsd), suffix: budgetLine(report.today), tone: TONE[report.today.status] },
              { label: 'Tháng này', value: usd(report.month.spentUsd), suffix: budgetLine(report.month), tone: TONE[report.month.status] },
              { label: 'Dùng lại câu trả lời', value: pct(report.cachedPct) },
            ]}
          />
          <p className="-mt-1 mb-5 text-[13px] text-brand-muted">
            {report.requests.toLocaleString('vi-VN')} câu hỏi của khách và {report.background.toLocaleString('vi-VN')} câu trả lời soạn sẵn · trung bình {usd(report.costPerRequestUsd)} mỗi lượt · 95% câu trả lời xong trong{' '}
            {report.latencyP95Ms === null ? '—' : `${(report.latencyP95Ms / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây`} · {pct(report.fallbackPct)} phải dùng gợi ý theo quy tắc · {report.provider}
            {report.model ? ` ${report.model}` : ''}
          </p>

          <div className="grid gap-5 xl:grid-cols-12">
            <SectionCard className="xl:col-span-7" title="Chi phí theo ngày" description={dailyBudget ? `Đường ngang là ngân sách ngày ${usd(dailyBudget)}.` : 'Chưa đặt ngân sách ngày.'}>
              <DailyColumns days={report.daily} budget={dailyBudget ? Number(dailyBudget) : undefined} />
            </SectionCard>
            <SectionCard className="xl:col-span-5" title="Workspace tốn nhiều nhất" description={`Trong ${report.days} ngày qua.`} bodyClassName="pb-2">
              {report.topWorkspaces.length === 0 ? (
                <p className="px-5 sm:px-6 py-6 text-[14px] text-brand-muted">Chưa có lượt gọi AI nào trong khoảng này.</p>
              ) : (
                <ul className="flex flex-col">
                  {report.topWorkspaces.map((item) => (
                    <li key={item.workspaceId} className="flex items-center gap-3 px-5 sm:px-6 py-3 border-t border-brand-line first:border-t-0">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-brand-ink truncate">{item.workspaceName}</span>
                        <span className="block text-[12px] text-brand-muted">
                          {item.requests.toLocaleString('vi-VN')} câu hỏi · {item.background.toLocaleString('vi-VN')} soạn sẵn
                        </span>
                      </span>
                      <span className="shrink-0 text-[14px] font-semibold text-brand-ink tabular-nums">{usd(item.costUsd)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </PageContainer>
  );
};
