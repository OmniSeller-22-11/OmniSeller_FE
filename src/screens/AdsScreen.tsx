import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { adsApi, type AdCampaignDto, type CampaignHealth } from '../api/adsApi';
import { shopApi, type ImportReportType, type ShopResponseDto } from '../api/shopApi';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton, StatStrip } from '../components/ui';
import { ChannelMark } from '../components/shared/ChannelMark';
import { ReportImportDialog } from '../components/stores/ReportImportDialog';
import { CampaignDetail, formatRoas } from '../components/ads/CampaignDetail';
import { formatVnd, formatVndCompact } from '../utils/format';

const ADS_IMPORT: ImportReportType[] = ['ads'];

const OBJECTIVE: Record<string, string> = {
  conversions: 'Chuyển đổi',
  traffic: 'Lượt truy cập',
  awareness: 'Nhận diện',
};

const HEALTH: Record<CampaignHealth, { label: string; icon: string; chip: string; value: string; border: string }> = {
  good: { label: 'Đạt mục tiêu', icon: 'trending_up', chip: 'bg-success-container text-success', value: 'text-success', border: 'border-brand-line' },
  below_target: { label: 'Có lãi, dưới mục tiêu', icon: 'trending_flat', chip: 'bg-warning-container text-warning', value: 'text-warning', border: 'border-brand-line' },
  below_breakeven: { label: 'Dưới hoà vốn', icon: 'trending_down', chip: 'bg-error-container text-on-error-container', value: 'text-brand-accent', border: 'border-brand-accent/30' },
  no_data: { label: 'Chưa đủ số liệu', icon: 'hourglass_empty', chip: 'bg-brand-paper text-brand-muted', value: 'text-brand-ink', border: 'border-brand-line' },
};

const SORT_ORDER: Record<CampaignHealth, number> = { below_breakeven: 0, below_target: 1, no_data: 2, good: 3 };

function formatDate(value: string | null) {
  if (!value) return 'chưa đặt';
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

const RoasTrack: React.FC<{ actual: number; breakeven: number; target: number | null; tone: string }> = ({ actual, breakeven, target, tone }) => {
  const reduceMotion = useReducedMotion();
  const scale = Math.max(actual, breakeven, target ?? 0) * 1.25 || 1;
  const at = (value: number) => `${Math.min(100, (value / scale) * 100)}%`;
  return (
    <div>
      <div className="relative h-3 rounded-full bg-brand-paper">
        <motion.div
          className={`absolute inset-y-0 left-0 rounded-full ${tone}`}
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: at(actual) }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        <span className="absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-brand-ink" style={{ left: at(breakeven) }} aria-hidden="true" />
        {target !== null && (
          <span className="absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-brand-kraft" style={{ left: at(target) }} aria-hidden="true" />
        )}
      </div>
      <div className="relative mt-1.5 h-4 text-[12px] text-brand-muted">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: at(breakeven) }}>
          Hoà vốn {formatRoas(breakeven)}
        </span>
      </div>
      {target !== null && <p className="mt-1 text-[12px] text-brand-muted">Mục tiêu {formatRoas(target)} (vạch nâu)</p>}
    </div>
  );
};

export const AdsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [campaigns, setCampaigns] = useState<AdCampaignDto[]>([]);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [searchParams] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(() => searchParams.get('campaign'));
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    const target = searchParams.get('campaign');
    if (loading || !target) return;
    document.getElementById(`campaign-${target}`)?.scrollIntoView({ block: 'start' });
  }, [loading, searchParams]);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    adsApi
      .getByWorkspace(workspace.id)
      .then((res) => setCampaigns(res.data.data ?? []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace, reload]);

  useEffect(() => {
    if (!workspace) return;
    shopApi
      .getShops(workspace.id)
      .then((res) => setShops(res.data.data ?? []))
      .catch(() => setShops([]));
  }, [workspace]);

  const onImported = useCallback(() => setReload((value) => value + 1), []);

  const sorted = useMemo(
    () => [...campaigns].sort((a, b) => SORT_ORDER[a.healthStatus ?? 'no_data'] - SORT_ORDER[b.healthStatus ?? 'no_data']),
    [campaigns],
  );
  const losing = campaigns.filter((campaign) => campaign.healthStatus === 'below_breakeven');
  const totalBudget = campaigns.reduce((sum, campaign) => sum + campaign.dailyBudget, 0);
  const spend7 = campaigns.reduce((sum, campaign) => sum + (campaign.shortWindow?.spend ?? 0), 0);
  const gmv7 = campaigns.reduce((sum, campaign) => sum + (campaign.shortWindow?.gmv ?? 0), 0);

  return (
    <PageContainer>
      <PageHeader
        title="Quảng cáo"
        description="So ROAS 7 ngày của từng chiến dịch với điểm hoà vốn và ROAS mục tiêu tính từ lãi thật. Thấp hơn vạch đen nghĩa là càng chạy càng lỗ."
        actions={
          <Button variant="outline" onClick={() => setImportOpen(true)} disabled={shops.length === 0} leftIcon={<span className="material-symbols-outlined text-[19px]">upload_file</span>}>
            Nhập báo cáo quảng cáo
          </Button>
        }
      />

      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton variant="rectangular" className="h-[96px] rounded-[22px]" />
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[150px] rounded-[22px]" />
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="cloud_off"
            title="Chưa tải được chiến dịch"
            description="Theo dõi quảng cáo có trong gói Highclass. Nếu bạn đã có gói, hãy tải lại."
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
      ) : campaigns.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="campaign"
            title="Chưa có chiến dịch quảng cáo nào"
            description="Tạo chiến dịch với đúng tên đang chạy trên sàn, rồi nhập báo cáo quảng cáo theo ngày để xem ROAS so với điểm hoà vốn."
            action={<Button onClick={() => navigate('/stores')}>Kiểm tra kết nối gian hàng</Button>}
          />
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              { label: 'Ngân sách mỗi ngày', value: formatVndCompact(totalBudget), title: formatVnd(totalBudget) },
              { label: 'Chi phí 7 ngày', value: formatVndCompact(spend7), title: formatVnd(spend7) },
              { label: 'Doanh thu từ quảng cáo 7 ngày', value: formatVndCompact(gmv7), title: formatVnd(gmv7) },
              { label: 'Chiến dịch dưới hoà vốn', value: losing.length, suffix: `/${campaigns.length}`, tone: losing.length > 0 ? 'bad' : 'default' },
            ]}
          />

          <ul className="flex flex-col gap-4">
            {sorted.map((campaign) => {
              const health = HEALTH[campaign.healthStatus ?? 'no_data'];
              const channel = campaign.channelAdType === 'shopee_ads' ? 'shopee' : 'tiktok_shop';
              const open = openId === campaign.id;
              const roas7 = campaign.roasActual;
              return (
                <li key={campaign.id} id={`campaign-${campaign.id}`} className={`scroll-mt-24 rounded-[22px] bg-white border p-5 sm:p-6 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)] ${health.border}`}>
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-3.5 lg:w-[36%] min-w-0">
                      <ChannelMark channel={channel} />
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-brand-ink">{campaign.name}</p>
                        <p className="text-[13px] text-brand-muted truncate">
                          {campaign.productName} · {campaign.shopName}
                        </p>
                        <p className="mt-1 text-[12px] text-brand-muted">
                          {OBJECTIVE[campaign.objective] ?? campaign.objective} · {formatVnd(campaign.dailyBudget)}/ngày · {formatDate(campaign.startDate)} đến {formatDate(campaign.endDate)}
                        </p>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-2 gap-3">
                        <span className="text-[13px] text-brand-muted">
                          ROAS 7 ngày
                          {campaign.longWindow?.roas !== null && campaign.longWindow?.roas !== undefined && (
                            <span className="ml-2">· 30 ngày {formatRoas(campaign.longWindow.roas)}</span>
                          )}
                        </span>
                        <span className={`font-display text-[24px] font-bold tabular-nums ${health.value}`}>{formatRoas(roas7)}</span>
                      </div>
                      {roas7 !== null && campaign.roasBreakeven !== null ? (
                        <RoasTrack
                          actual={Number(roas7)}
                          breakeven={Number(campaign.roasBreakeven)}
                          target={campaign.targetRoas === null ? null : Number(campaign.targetRoas)}
                          tone={campaign.healthStatus === 'below_breakeven' ? 'bg-brand-accent' : campaign.healthStatus === 'below_target' ? 'bg-warning' : 'bg-success'}
                        />
                      ) : (
                        <p className="text-[13px] text-brand-muted">
                          {campaign.roasBreakeven === null ? 'Chưa tính được ROAS hoà vốn, kiểm tra giá vốn sản phẩm.' : 'Chưa có số liệu 7 ngày gần nhất.'}
                        </p>
                      )}
                    </div>
                    <div className="lg:w-[200px] shrink-0 flex lg:flex-col lg:items-end gap-2 justify-between items-center">
                      <span className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold ${health.chip}`}>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{health.icon}</span>
                        {health.label}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-expanded={open}
                        aria-controls={`campaign-${campaign.id}`}
                        onClick={() => setOpenId(open ? null : campaign.id)}
                      >
                        {open ? 'Thu gọn' : 'Xem chi tiết'}
                      </Button>
                    </div>
                  </div>
                  {campaign.healthStatus === 'below_breakeven' && roas7 !== null && campaign.roasBreakeven !== null && (
                    <p className="mt-4 rounded-[14px] bg-error-container/40 px-4 py-3 text-[13px] text-brand-ink">
                      Mỗi 1₫ quảng cáo đang mang về {formatRoas(roas7)}₫ doanh thu, cần ít nhất {formatRoas(campaign.roasBreakeven)}₫ để không lỗ. Giảm ngân sách, đặt ROAS mục tiêu cao hơn hoặc tăng giá bán.{' '}
                      <button type="button" onClick={() => navigate('/pricing')} className="font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer">
                        Tính lại giá
                      </button>
                    </p>
                  )}
                  <div id={`campaign-${campaign.id}`}>{open && <CampaignDetail campaign={campaign} reloadKey={reload} />}</div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <ReportImportDialog open={importOpen} shops={shops} types={ADS_IMPORT} onClose={() => setImportOpen(false)} onImported={onImported} />
    </PageContainer>
  );
};
