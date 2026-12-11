import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiApi, type HealthItem, type HealthSection } from '../api/aiApi';
import { shopApi, type ImportReportType, type ShopResponseDto } from '../api/shopApi';
import { ReportImportDialog } from '../components/stores/ReportImportDialog';
import { useAuth } from '../hooks/useAuth';
import { useHealthReport } from '../hooks/useHealthReport';
import { usePlans } from '../hooks/usePlans';
import { Button, Skeleton } from '../components/ui';
import { OnboardingShell } from '../components/onboarding/OnboardingShell';
import { formatVnd } from '../utils/format';

const EMPTY_COPY: Record<HealthSection['key'], string> = {
  loss_skus: 'Không có SKU nào lỗ sau phí trong khoảng này.',
  losing_campaigns: 'Không có chiến dịch nào dưới hoà vốn 3 ngày liền.',
  listing_violations: 'Không thấy từ nào dễ bị sàn ẩn hoặc khoá.',
};

const percent = (value: number): string => `${Math.round(value * 100)}%`;

const IMPORT_TYPES: ImportReportType[] = ['products', 'orders'];

export const HealthReportScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, advanceOnboarding } = useAuth();
  const { report, failed, reload } = useHealthReport();
  const plans = usePlans(Boolean(report?.sections.some((section) => section.locked)));
  const scanned = useRef(false);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [importType, setImportType] = useState<ImportReportType | null>(null);

  useEffect(() => {
    if (!workspace) return;
    shopApi
      .getShops(workspace.id)
      .then((res) => setShops(res.data.data ?? []))
      .catch(() => setShops([]));
  }, [workspace, report?.ready]);

  const imported = useCallback(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!workspace || !report?.ready || scanned.current) return;
    scanned.current = true;
    void aiApi.scanReminders(workspace.id).catch(() => undefined);
  }, [workspace, report?.ready]);

  const money = report?.sections.filter((section) => section.key !== 'listing_violations').reduce((sum, section) => sum + section.weeklyTotal, 0) ?? 0;
  const listings = report?.sections.find((section) => section.key === 'listing_violations');
  const description = !report
    ? 'Đang tải báo cáo.'
    : !report.ready
      ? 'Báo cáo mở ngay khi bạn nhập file đơn hàng hoặc lần đồng bộ đầu tiên xong.'
      : `Dựa trên ${report.windowDays} ngày gần nhất của ${report.syncedShopCount}/${report.shopCount} gian hàng đã đồng bộ.`;

  return (
    <OnboardingShell step={4} title="Báo cáo sức khoẻ lãi" description={description}>
      <div className="max-w-[980px] mx-auto flex flex-col gap-5">
        {failed && !report ? (
          <section className="rounded-[24px] bg-white border border-brand-line p-6 text-center">
            <p className="text-[15px] text-brand-ink">Chưa tải được báo cáo.</p>
            <Button className="mt-4" variant="outline" onClick={() => void reload()}>
              Thử lại
            </Button>
          </section>
        ) : !report ? (
          <div className="flex flex-col gap-4">
            <Skeleton variant="rectangular" className="h-[140px] rounded-[24px]" />
            <Skeleton variant="rectangular" className="h-[220px] rounded-[24px]" />
          </div>
        ) : report.shopCount === 0 ? (
          <section className="rounded-[24px] bg-white border border-brand-line p-6 sm:p-8 text-center">
            <p className="font-display text-[20px] font-bold text-brand-ink">Chưa có gian hàng nào</p>
            <p className="mt-2 text-[14px] text-brand-muted">Kết nối một gian hàng để 22.11 đồng bộ đơn và soi lãi cho bạn.</p>
            <Button className="mt-5" onClick={() => navigate('/onboarding/connect')}>
              Kết nối gian hàng
            </Button>
          </section>
        ) : !report.ready ? (
          <section className="rounded-[24px] bg-white border border-brand-line p-6 sm:p-8" aria-live="polite">
            <p className="font-display text-[20px] font-bold text-brand-ink">Cần dữ liệu để soi lãi</p>
            <p className="mt-1 text-[14px] leading-relaxed text-brand-muted">
              Đồng bộ tự động qua API sẽ chạy khi sàn cấp quyền. Trong lúc chờ, nhập file sản phẩm và đơn hàng 14 ngày gần nhất xuất từ Seller Center. Đọc xong file, báo cáo mở ngay tại đây.
            </p>
            {shops.some((shop) => shop.connectionStatus === 'syncing') && (
              <div className="mt-4 h-2 rounded-full bg-brand-sand overflow-hidden" role="progressbar" aria-label="Đang đồng bộ">
                <div className="h-full w-1/3 rounded-full bg-brand-ink animate-[auth-progress_1.6s_ease-in-out_infinite] motion-reduce:animate-none" />
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => setImportType('products')} leftIcon={<span className="material-symbols-outlined text-[18px]">upload_file</span>}>
                Nhập file sản phẩm
              </Button>
              <Button variant="outline" onClick={() => setImportType('orders')} leftIcon={<span className="material-symbols-outlined text-[18px]">receipt_long</span>}>
                Nhập file đơn hàng
              </Button>
            </div>
          </section>
        ) : (
          <>
            <section className="relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-6 sm:p-7">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-brand-accent/30 blur-[100px]" />
              <p className="relative text-[14px] text-brand-paper/70">Tiền đang mất mỗi tuần vì SKU lỗ và quảng cáo dưới hoà vốn</p>
              <p className="relative mt-1 font-display text-[clamp(34px,4vw,48px)] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                {money > 0 ? `≈ ${formatVnd(money)}` : 'Chưa thấy khoản lỗ'}
              </p>
              {listings && !listings.locked && listings.count > 0 && (
                <p className="relative mt-3 text-[14px] text-brand-paper/80">Thêm {listings.count} sản phẩm có từ dễ bị sàn ẩn listing.</p>
              )}
            </section>

            {report.soldProductCount === 0 && (
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-warning/30 bg-warning-container px-5 py-4">
                <p className="text-[14px] text-brand-ink flex-1 min-w-[220px]">
                  {report.productCount === 0
                    ? 'Chưa có sản phẩm và đơn nào. Nhập file sản phẩm và đơn hàng từ Seller Center để 22.11 tính lãi.'
                    : `Chưa có đơn trong ${report.windowDays} ngày qua nên chưa tính được lãi và quảng cáo. Nhập file đơn hàng từ Seller Center để có số liệu.`}
                </p>
                <Button size="sm" onClick={() => setImportType(report.productCount === 0 ? 'products' : 'orders')}>
                  {report.productCount === 0 ? 'Nhập file sản phẩm' : 'Nhập file đơn hàng'}
                </Button>
              </section>
            )}

            {report.sections.map((section) => (
              <SectionBlock
                key={section.key}
                section={section}
                planName={plans.find((plan) => plan.code === section.requiredPlan)?.name ?? null}
                onAction={(item) => item.actionPath && navigate(item.actionPath)}
                onViewPlan={() => navigate(section.requiredPlan ? `/settings/plans?plan=${section.requiredPlan}` : '/settings/plans')}
              />
            ))}

            <div className="flex flex-col items-center gap-2 pt-2">
              <Button
                size="lg"
                onClick={async () => {
                  await advanceOnboarding('done');
                  navigate('/overview');
                }}
              >
                Vào trang tổng quan
              </Button>
              <p className="text-[13px] text-brand-muted">Các việc này cũng có trong thẻ "Việc nên làm hôm nay".</p>
            </div>
          </>
        )}
      </div>
      <ReportImportDialog
        open={importType !== null}
        shops={shops}
        types={IMPORT_TYPES}
        initialType={importType ?? undefined}
        onClose={() => setImportType(null)}
        onImported={imported}
      />
    </OnboardingShell>
  );
};

const SectionBlock: React.FC<{
  section: HealthSection;
  planName: string | null;
  onAction: (item: HealthItem) => void;
  onViewPlan: () => void;
}> = ({ section, planName, onAction, onViewPlan }) => (
  <section aria-labelledby={`health-${section.key}`} className="rounded-[24px] bg-white border border-brand-line p-5 sm:p-6 shadow-[0_24px_50px_-40px_rgba(20,20,20,0.5)]">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={`health-${section.key}`} className="font-display text-[19px] font-bold tracking-[-0.02em] text-brand-ink">
          {section.title}
          {!section.locked && <span className="ml-2 text-[14px] font-semibold text-brand-muted tabular-nums">{section.count}</span>}
        </h2>
        <p className="mt-0.5 text-[14px] text-brand-muted">{section.description}</p>
      </div>
      {!section.locked && section.weeklyTotal > 0 && (
        <p className="font-display text-[18px] font-bold text-brand-ink tabular-nums">
          ≈ {formatVnd(section.weeklyTotal)}
          <span className="text-[13px] font-medium text-brand-muted">/tuần</span>
        </p>
      )}
    </div>

    {section.locked ? (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-brand-paper px-4 py-3">
        <p className="text-[14px] text-brand-ink">Mục này có trong gói {planName ?? section.requiredPlan ?? 'cao hơn'}.</p>
        <Button size="sm" variant="outline" onClick={onViewPlan}>
          Xem gói {planName ?? ''}
        </Button>
      </div>
    ) : section.failed ? (
      <p className="mt-4 text-[14px] text-brand-muted">Chưa kiểm tra được mục này, 22.11 sẽ thử lại ở lần quét sau.</p>
    ) : section.items.length === 0 ? (
      <p className="mt-4 flex items-center gap-2 text-[14px] text-brand-ink">
        <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
        {EMPTY_COPY[section.key]}
      </p>
    ) : (
      <ul className="mt-3 flex flex-col divide-y divide-brand-line">
        {section.items.map((item) => (
          <li key={`${item.title}-${item.actionPath}`} className="py-3.5 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1 basis-[240px]">
                <p className="text-[14px] font-semibold text-brand-ink">{item.title}</p>
                {item.subtitle && <p className="text-[13px] text-brand-muted">{item.subtitle}</p>}
              </div>
              {item.impactWeekly > 0 && (
                <p className="text-[14px] font-semibold text-brand-ink tabular-nums">
                  ≈ {formatVnd(item.impactWeekly)}/tuần <span className="font-normal text-brand-muted">· tin cậy {percent(item.confidence)}</span>
                </p>
              )}
            </div>
            {item.suggestion && (
              <p className="text-[13px] text-brand-ink">
                <span className="font-semibold">Nên làm:</span> {item.suggestion}
              </p>
            )}
            <details className="text-[13px]">
              <summary className="cursor-pointer text-brand-muted hover:text-brand-ink">Cách tính</summary>
              <p className="mt-1 rounded-[12px] bg-brand-paper px-3 py-2 text-brand-ink">{item.basis}</p>
            </details>
            {item.actionPath && (
              <div>
                <Button size="sm" variant="outline" onClick={() => onAction(item)}>
                  Xử lý
                </Button>
              </div>
            )}
          </li>
        ))}
        {section.count > section.items.length && (
          <li className="pt-3 text-[13px] text-brand-muted">Còn {section.count - section.items.length} mục nhỏ hơn.</li>
        )}
      </ul>
    )}
  </section>
);
