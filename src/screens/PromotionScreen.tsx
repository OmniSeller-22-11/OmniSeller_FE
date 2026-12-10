import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { promotionApi, type PromotionDto } from '../api/promotionApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { ChannelMark } from '../components/shared/ChannelMark';
import { PromotionFormModal } from '../components/promotions/PromotionFormModal';
import { PromotionDetail } from '../components/promotions/PromotionDetail';
import { formatVnd } from '../utils/format';

type Tab = 'active' | 'draft' | 'ended';

const TYPE: Record<string, { label: string; icon: string }> = {
  voucher: { label: 'Voucher', icon: 'confirmation_number' },
  flash_sale: { label: 'Flash sale', icon: 'bolt' },
  combo: { label: 'Combo', icon: 'stacks' },
};

const STATUS: Record<Tab, { label: string; className: string }> = {
  active: { label: 'Đang chạy', className: 'bg-success-container text-success' },
  draft: { label: 'Nháp', className: 'bg-brand-sand text-brand-ink' },
  ended: { label: 'Đã kết thúc', className: 'bg-brand-paper text-brand-muted border border-brand-line' },
};

function headline(promotion: PromotionDto): string {
  const amount = promotion.discountMode === 'percent' ? `Giảm ${promotion.discountValue}%` : `Giảm ${formatVnd(promotion.discountValue)}`;
  const cap = promotion.discountMode === 'percent' && promotion.maxDiscount ? ` tối đa ${formatVnd(promotion.maxDiscount)}` : '';
  return `${amount}${cap}`;
}

function range(promotion: PromotionDto): string {
  const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
  return `${new Date(promotion.startsAt).toLocaleString('vi-VN', options)} đến ${new Date(promotion.endsAt).toLocaleString('vi-VN', options)}`;
}

function timeLeft(promotion: PromotionDto, now: number): { label: string; progress: number } | null {
  const start = new Date(promotion.startsAt).getTime();
  const end = new Date(promotion.endsAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  if (now < start) {
    const days = Math.ceil((start - now) / 86_400_000);
    return { label: days <= 1 ? 'Bắt đầu trong 24 giờ tới' : `Bắt đầu sau ${days} ngày`, progress: 0 };
  }
  if (now >= end) return { label: 'Đã hết hạn', progress: 1 };
  const hours = Math.ceil((end - now) / 3_600_000);
  return { label: hours < 24 ? `Còn ${hours} giờ` : `Còn ${Math.ceil(hours / 24)} ngày`, progress: (now - start) / (end - start) };
}

export const PromotionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops } = useWorkspaceSignals();
  const [promotions, setPromotions] = useState<PromotionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('active');
  const [formOpen, setFormOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const [searchParams] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(() => searchParams.get('promotion'));

  useEffect(() => {
    const target = searchParams.get('promotion');
    if (loading || !target) return;
    document.getElementById(`promotion-${target}`)?.scrollIntoView({ block: 'start' });
  }, [loading, searchParams]);

  const load = useCallback(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    promotionApi
      .getByWorkspace(workspace.id)
      .then((res) => setPromotions(res.data.data ?? []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      active: promotions.filter((p) => p.status === 'active').length,
      draft: promotions.filter((p) => p.status === 'draft').length,
      ended: promotions.filter((p) => p.status === 'ended').length,
    }),
    [promotions],
  );

  useEffect(() => {
    if (loading || promotions.length === 0) return;
    if (counts[tab] === 0) {
      const firstWithItems = (['active', 'draft', 'ended'] as Tab[]).find((key) => counts[key] > 0);
      if (firstWithItems) setTab(firstWithItems);
    }
  }, [loading, promotions.length, counts, tab]);

  const visible = promotions.filter((promotion) => promotion.status === tab);
  const shopById = useMemo(() => new Map(shops.map((shop) => [shop.id, shop])), [shops]);

  return (
    <PageContainer>
      <PageHeader
        title="Khuyến mãi"
        description="Voucher, flash sale và combo cho từng gian hàng. Đặt mức giảm tối đa và đơn tối thiểu để không bán lỗ."
        actions={
          <Button onClick={() => setFormOpen(true)} leftIcon={<span className="material-symbols-outlined text-[19px]">add</span>}>
            Tạo khuyến mãi
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[200px] rounded-[22px]" />
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="cloud_off"
            title="Chưa tải được khuyến mãi"
            description="Quản lý khuyến mãi có trong gói Highclass. Nếu bạn đã có gói, hãy tải lại."
            action={
              <>
                <Button onClick={load}>Tải lại</Button>
                <Button variant="outline" onClick={() => navigate('/settings/plans')}>
                  Xem gói
                </Button>
              </>
            }
          />
        </div>
      ) : promotions.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="sell"
            title="Chưa có chương trình khuyến mãi nào"
            description="Tạo voucher hoặc flash sale cho dịp 12.12, Tết hay 8/3. Bạn có thể lưu nháp và bật khi sẵn sàng."
            action={<Button onClick={() => setFormOpen(true)}>Tạo khuyến mãi đầu tiên</Button>}
          />
        </div>
      ) : (
        <>
          <div role="tablist" aria-label="Trạng thái khuyến mãi" className="flex gap-1.5">
            {(['active', 'draft', 'ended'] as Tab[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`h-9 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-2 cursor-pointer ${
                  tab === key ? 'bg-brand-ink text-brand-paper' : 'bg-white border border-brand-line text-brand-ink hover:border-brand-ink/30'
                }`}
              >
                {STATUS[key].label}
                <span className="tabular-nums opacity-70">{counts[key]}</span>
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-brand-muted">Không có khuyến mãi nào ở mục này.</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {visible.map((promotion) => {
                const type = TYPE[promotion.promoType] ?? { label: promotion.promoType, icon: 'sell' };
                const status = STATUS[(promotion.status as Tab) ?? 'draft'] ?? STATUS.draft;
                const left = timeLeft(promotion, now);
                const open = openId === promotion.id;
                const losing = (promotion.lossSkuCount ?? 0) > 0;
                return (
                  <li key={promotion.id} id={`promotion-${promotion.id}`} className={`scroll-mt-24 rounded-[22px] bg-white border p-5 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)] flex flex-col ${losing ? 'border-brand-accent/40' : 'border-brand-line'}`}>
                    <div className="flex items-start gap-3.5">
                      <span className="w-11 h-11 shrink-0 rounded-[13px] bg-brand-ink text-brand-kraft flex items-center justify-center">
                        <span className="material-symbols-outlined text-[22px]">{type.icon}</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-brand-muted">{type.label}</p>
                        <p className="font-display text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-brand-ink">{headline(promotion)}</p>
                        <p className="text-[13px] text-brand-muted">{promotion.minOrderValue ? `Đơn từ ${formatVnd(promotion.minOrderValue)}` : 'Áp dụng cho mọi đơn'}</p>
                      </div>
                      <span className={`shrink-0 inline-flex items-center h-7 px-3 rounded-full text-[12px] font-semibold ${status.className}`}>{status.label}</span>
                    </div>
                    <div className="mt-4 rounded-[16px] bg-brand-paper px-4 py-3">
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="text-brand-muted">{range(promotion)}</span>
                        {left && promotion.status !== 'ended' && <span className="font-semibold text-brand-ink whitespace-nowrap">{left.label}</span>}
                      </div>
                      {left && promotion.status === 'active' && (
                        <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden">
                          <div className="h-full rounded-full bg-brand-ink" style={{ width: `${Math.max(3, left.progress * 100)}%` }} />
                        </div>
                      )}
                    </div>
                    {(losing || (promotion.lowSkuCount ?? 0) > 0) && (
                      <p className={`mt-3 rounded-[12px] px-3 py-2 text-[13px] font-semibold ${losing ? 'bg-error-container text-on-error-container' : 'bg-warning-container text-warning'}`}>
                        {losing ? `${promotion.lossSkuCount} SKU lỗ sau khuyến mãi` : `${promotion.lowSkuCount} SKU lãi dưới biên mục tiêu`}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {promotion.appliedShopIds.length === 0 && <span className="text-[13px] text-brand-muted">Chưa gắn gian hàng</span>}
                      {promotion.appliedShopIds.map((shopId) => {
                        const shop = shopById.get(shopId);
                        return (
                          <span key={shopId} className="inline-flex items-center gap-1.5 h-8 pl-1 pr-3 rounded-full border border-brand-line text-[12px] text-brand-ink">
                            {shop ? <ChannelMark channel={shop.channel} size="sm" /> : <span className="w-6 h-6 rounded-[7px] bg-brand-sand" />}
                            {shop?.shopName ?? 'Gian hàng đã ngắt'}
                          </span>
                        );
                      })}
                    </div>
                    {promotion.appliedShopIds.length > 0 && (
                      <div className="mt-3">
                        <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpenId(open ? null : promotion.id)}>
                          {open ? 'Thu gọn' : 'Xem lãi từng SKU'}
                        </Button>
                      </div>
                    )}
                    {open && <PromotionDetail promotion={promotion} label={`${type.label} ${headline(promotion)}`} />}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <PromotionFormModal
        open={formOpen}
        shops={shops}
        onClose={() => setFormOpen(false)}
        onSubmit={async (request) => {
          if (!workspace) return false;
          try {
            await promotionApi.create(workspace.id, request);
            toast('success', 'Đã lưu khuyến mãi ở dạng nháp.');
            setTab('draft');
            load();
            return true;
          } catch {
            toast('error', 'Chưa lưu được khuyến mãi. Kiểm tra gói dịch vụ hoặc thử lại sau.');
            return false;
          }
        }}
      />
    </PageContainer>
  );
};
