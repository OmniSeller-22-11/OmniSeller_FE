import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { adsApi, type AdCampaignDto } from '../api/adsApi';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton, StatStrip } from '../components/ui';
import { ChannelMark } from '../components/shared/ChannelMark';
import { formatVnd, formatVndCompact } from '../utils/format';

const OBJECTIVE: Record<string, string> = {
  conversions: 'Chuyển đổi',
  traffic: 'Lượt truy cập',
  awareness: 'Nhận diện',
};

const roas = (value: number) => `${Number(value).toFixed(1).replace('.', ',')}x`;

function formatDate(value: string | null) {
  if (!value) return 'chưa đặt';
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

const RoasTrack: React.FC<{ actual: number; breakeven: number }> = ({ actual, breakeven }) => {
  const reduceMotion = useReducedMotion();
  const scale = Math.max(actual, breakeven) * 1.35 || 1;
  const healthy = actual >= breakeven;
  return (
    <div>
      <div className="relative h-3 rounded-full bg-brand-paper">
        <motion.div
          className={`absolute inset-y-0 left-0 rounded-full ${healthy ? 'bg-success' : 'bg-brand-accent'}`}
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${(actual / scale) * 100}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        <span className="absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-brand-ink" style={{ left: `${(breakeven / scale) * 100}%` }} aria-hidden="true" />
      </div>
      <div className="relative mt-1.5 h-4 text-[12px] text-brand-muted">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(breakeven / scale) * 100}%` }}>
          Hòa vốn {roas(breakeven)}
        </span>
      </div>
    </div>
  );
};

export const AdsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [campaigns, setCampaigns] = useState<AdCampaignDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);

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

  const sorted = useMemo(() => [...campaigns].sort((a, b) => a.roasActual - a.roasBreakeven - (b.roasActual - b.roasBreakeven)), [campaigns]);
  const losing = campaigns.filter((campaign) => campaign.roasActual < campaign.roasBreakeven);
  const totalBudget = campaigns.reduce((sum, campaign) => sum + campaign.dailyBudget, 0);
  const totalRevenue = campaigns.reduce((sum, campaign) => sum + campaign.totalRevenue, 0);

  return (
    <PageContainer>
      <PageHeader
        title="Quảng cáo"
        description="So ROAS thực với điểm hòa vốn của từng chiến dịch. Thấp hơn vạch đen nghĩa là càng chạy càng lỗ."
        actions={
          <Button variant="outline" onClick={() => navigate('/pricing')} leftIcon={<span className="material-symbols-outlined text-[19px]">calculate</span>}>
            Xem lợi nhuận sản phẩm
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
            description="Khi gian hàng có chạy Shopee Ads hoặc TikTok Ads, 22.11 sẽ lấy về và báo ngay chiến dịch nào đang lỗ."
            action={<Button onClick={() => navigate('/stores')}>Kiểm tra kết nối gian hàng</Button>}
          />
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              { label: 'Ngân sách mỗi ngày', value: formatVndCompact(totalBudget), title: formatVnd(totalBudget) },
              { label: 'Doanh thu từ quảng cáo', value: formatVndCompact(totalRevenue), title: formatVnd(totalRevenue) },
              { label: 'Chiến dịch đang lỗ', value: losing.length, suffix: `/${campaigns.length}`, tone: losing.length > 0 ? 'bad' : 'default' },
            ]}
          />

          <ul className="flex flex-col gap-4">
            {sorted.map((campaign) => {
              const healthy = campaign.roasActual >= campaign.roasBreakeven;
              const channel = campaign.channelAdType === 'shopee_ads' ? 'shopee' : 'tiktok_shop';
              return (
                <li
                  key={campaign.id}
                  className={`rounded-[22px] bg-white border p-5 sm:p-6 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)] ${healthy ? 'border-brand-line' : 'border-brand-accent/30'}`}
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-3.5 lg:w-[38%] min-w-0">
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
                      <div className="flex items-baseline justify-between mb-2">
                        <span className="text-[13px] text-brand-muted">ROAS thực</span>
                        <span className={`font-display text-[24px] font-bold tabular-nums ${healthy ? 'text-success' : 'text-brand-accent'}`}>{roas(campaign.roasActual)}</span>
                      </div>
                      <RoasTrack actual={campaign.roasActual} breakeven={campaign.roasBreakeven} />
                    </div>
                    <div className="lg:w-[200px] shrink-0 flex lg:flex-col lg:items-end gap-2 justify-between items-center">
                      <span
                        className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold ${
                          healthy ? 'bg-success-container text-success' : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">{healthy ? 'trending_up' : 'trending_down'}</span>
                        {healthy ? 'Đang có lãi' : 'Dưới hòa vốn'}
                      </span>
                      <span className="text-[13px] text-brand-muted">
                        Doanh thu <span className="font-semibold text-brand-ink tabular-nums">{formatVndCompact(campaign.totalRevenue)}</span>
                      </span>
                    </div>
                  </div>
                  {!healthy && (
                    <p className="mt-4 rounded-[14px] bg-error-container/40 px-4 py-3 text-[13px] text-brand-ink">
                      Mỗi 1₫ quảng cáo đang mang về {roas(campaign.roasActual).replace('x', '₫')}, cần ít nhất {roas(campaign.roasBreakeven).replace('x', '₫')} để không lỗ. Thử giảm ngân sách hoặc tăng giá bán.{' '}
                      <button type="button" onClick={() => navigate('/pricing')} className="font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer">
                        Tính lại giá
                      </button>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </PageContainer>
  );
};
