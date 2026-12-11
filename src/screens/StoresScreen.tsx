import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { shopApi, type ImportReportType, type ShopResponseDto, type SyncJobDto } from '../api/shopApi';
import { billingApi, type PlanResponse } from '../api/billingApi';
import { useAuth } from '../hooks/useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, ConfirmDialog, EmptyState, PageContainer, PageHeader, Skeleton, StatStrip } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { ChannelMark } from '../components/shared/ChannelMark';
import { ConnectShopModal } from '../components/stores/ConnectShopModal';
import { ReportImportDialog } from '../components/stores/ReportImportDialog';
import { CHANNELS, CONNECTION_TONE_CLASSES, channelMeta, connectionMeta, hasSyncProblem, needsReconnect, type ChannelKey } from '../config/channels';
import { formatCount, formatRelativeTime } from '../utils/format';

const SHOP_IMPORT: ImportReportType[] = ['products', 'orders'];
const SYNC_POLLS = 6;
const SYNC_POLL_MS = 2000;

const ShopMenu: React.FC<{ onDisconnect: () => void; onHistory: () => void; onSync: () => void }> = ({ onDisconnect, onHistory, onSync }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Thêm thao tác"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="w-10 h-10 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer"
      >
        <span className="material-symbols-outlined text-[21px]">more_horiz</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 bottom-full mb-2 w-56 rounded-[16px] bg-white border border-brand-line shadow-[0_24px_60px_-24px_rgba(20,20,20,0.45)] p-1.5 z-20">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSync();
            }}
            className="w-full flex items-center gap-2.5 h-10 px-2.5 rounded-[10px] text-[14px] text-brand-ink hover:bg-brand-paper cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px] text-brand-muted">sync</span>
            Đồng bộ qua API
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onHistory();
            }}
            className="w-full flex items-center gap-2.5 h-10 px-2.5 rounded-[10px] text-[14px] text-brand-ink hover:bg-brand-paper cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px] text-brand-muted">history</span>
            Xem nhật ký
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDisconnect();
            }}
            className="w-full flex items-center gap-2.5 h-10 px-2.5 rounded-[10px] text-[14px] text-error hover:bg-error-container/60 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">link_off</span>
            Ngắt kết nối
          </button>
        </div>
      )}
    </div>
  );
};

export const StoresScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops, loaded, subscription, refreshShops } = useWorkspaceSignals();
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<ShopResponseDto | null>(null);
  const [importShop, setImportShop] = useState<ShopResponseDto | null>(null);

  useEffect(() => {
    billingApi
      .getAllPlans()
      .then((res) => setPlans(res.data.data ?? []))
      .catch(() => setPlans([]));
  }, []);

  const currentPlan = useMemo(() => plans.find((plan) => plan.code === subscription?.planCode) ?? null, [plans, subscription?.planCode]);
  const maxShops = currentPlan?.maxShops ?? null;
  const limitReached = maxShops !== null && maxShops > 0 && shops.length >= maxShops;
  const problemShops = shops.filter((shop) => hasSyncProblem(shop.connectionStatus));
  const totalProducts = shops.reduce((sum, shop) => sum + (shop.productCount ?? 0), 0);

  const sync = async (shop: ShopResponseDto) => {
    if (!workspace) return;
    setBusyId(shop.id);
    try {
      let job: SyncJobDto = (await shopApi.triggerSync(workspace.id, shop.id)).data.data;
      for (let attempt = 0; attempt < SYNC_POLLS && (job.status === 'queued' || job.status === 'running' || job.status === 'retrying'); attempt++) {
        await new Promise((resolve) => window.setTimeout(resolve, SYNC_POLL_MS));
        job = (await shopApi.getSyncJob(workspace.id, shop.id, job.id)).data.data;
      }
      if (job.status === 'completed') toast('success', `Đã đồng bộ ${shop.shopName}.`);
      else if (job.status === 'failed') toast('warning', job.errorMessage ?? `Chưa đồng bộ được ${shop.shopName}. Dùng Nhập file từ Seller Center.`);
      else toast('info', `${shop.shopName} đang đồng bộ, kết quả có trong Nhật ký.`);
      await refreshShops();
    } catch {
      toast('error', `Chưa đồng bộ được ${shop.shopName}. Thử lại sau ít phút.`);
    } finally {
      setBusyId(null);
    }
  };

  const reconnect = async (shop: ShopResponseDto) => {
    if (!workspace) return;
    setBusyId(shop.id);
    try {
      await shopApi.reconnectShop(workspace.id, shop.id);
      toast('success', `Đã kết nối lại ${shop.shopName}.`);
      await refreshShops();
    } catch {
      toast('error', `Chưa kết nối lại được ${shop.shopName}. Thử lại hoặc kiểm tra quyền trên sàn.`);
    } finally {
      setBusyId(null);
    }
  };

  const disconnect = async () => {
    if (!workspace || !disconnectTarget) return;
    try {
      await shopApi.disconnectShop(workspace.id, disconnectTarget.id);
      toast('success', `Đã ngắt kết nối ${disconnectTarget.shopName}.`);
      setDisconnectTarget(null);
      await refreshShops();
    } catch {
      toast('error', 'Chưa ngắt kết nối được. Thử lại sau ít phút.');
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Gian hàng"
        description="Kết nối Shopee, TikTok Shop và website để gom đơn, sản phẩm và tồn kho về một nơi."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/settings/activity')} leftIcon={<span className="material-symbols-outlined text-[19px]">history</span>}>
              Nhật ký
            </Button>
            <Button onClick={() => setConnectOpen(true)} leftIcon={<span className="material-symbols-outlined text-[19px]">add</span>}>
              Kết nối gian hàng
            </Button>
          </>
        }
      />

      {loaded && shops.length > 0 && (
        <StatStrip
          items={[
            { label: 'Gian hàng', value: shops.length, suffix: maxShops !== null && maxShops > 0 ? `/${maxShops}` : undefined },
            { label: 'Đang hoạt động', value: shops.length - problemShops.length, tone: 'good' },
            { label: 'Cần xử lý', value: problemShops.length, tone: problemShops.length > 0 ? 'bad' : 'default' },
            { label: 'Sản phẩm trên các kênh', value: formatCount(totalProducts) },
          ]}
        />
      )}

      {problemShops.length > 0 && (
        <div role="alert" className="flex flex-col gap-3 rounded-[20px] border border-[#EBC98F] bg-warning-container/70 p-4 sm:flex-row sm:items-center">
          <span className="w-10 h-10 shrink-0 rounded-full bg-[#D08A1E] text-white flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">sync_problem</span>
          </span>
          <div className="flex-1">
            <p className="text-[15px] font-semibold text-brand-ink">
              {problemShops.length === 1 ? `${problemShops[0].shopName} đang ngừng đồng bộ` : `${problemShops.length} gian hàng đang ngừng đồng bộ`}
            </p>
            <p className="text-[13px] text-brand-muted">Đơn và tồn kho mới sẽ không về 22.11 cho đến khi bạn kết nối lại. Thường do phiên đăng nhập trên sàn đã hết hạn.</p>
          </div>
          {problemShops.length === 1 && (
            <Button onClick={() => reconnect(problemShops[0])} isLoading={busyId === problemShops[0].id}>
              Kết nối lại
            </Button>
          )}
        </div>
      )}

      {!loaded ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[220px] rounded-[22px]" />
          ))}
        </div>
      ) : shops.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="storefront"
            title="Chưa có gian hàng nào"
            description="Kết nối kênh bán đầu tiên để 22.11 gom đơn, sản phẩm và tồn kho về một chỗ. Mất khoảng 1 phút."
            action={<Button onClick={() => setConnectOpen(true)}>Kết nối gian hàng đầu tiên</Button>}
          />
          <div className="grid grid-cols-3 gap-3 px-6 pb-8 max-w-[520px] mx-auto">
            {(Object.keys(CHANNELS) as ChannelKey[]).map((key) => (
              <div key={key} className="flex flex-col items-center gap-2 text-[13px] text-brand-muted">
                <ChannelMark channel={key} />
                {CHANNELS[key].label}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shops.map((shop, index) => {
            const status = connectionMeta(shop.connectionStatus);
            const tone = CONNECTION_TONE_CLASSES[status.tone];
            const reconnectNeeded = needsReconnect(shop.connectionStatus);
            const busy = busyId === shop.id;
            return (
              <motion.li
                key={shop.id}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className={`flex flex-col rounded-[22px] bg-white border p-5 ${reconnectNeeded ? 'border-[#EBC98F]' : 'border-brand-line'} shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]`}
              >
                <div className="flex items-start gap-3.5">
                  <ChannelMark channel={shop.channel} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[16px] font-semibold text-brand-ink truncate">{shop.shopName}</p>
                    <p className="text-[13px] text-brand-muted truncate">
                      {channelMeta(shop.channel).label} · {shop.externalShopId || 'Chưa có mã shop'}
                    </p>
                  </div>
                </div>
                <span className={`mt-4 self-start inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold ${tone.pill}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                  {status.label}
                </span>
                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[16px] bg-brand-paper px-4 py-3">
                  <div>
                    <dt className="text-[12px] text-brand-muted">Sản phẩm</dt>
                    <dd className="text-[15px] font-semibold tabular-nums text-brand-ink">{formatCount(shop.productCount ?? 0)}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-brand-muted">Đồng bộ gần nhất</dt>
                    <dd className="text-[15px] font-semibold text-brand-ink" title={shop.lastSyncedAt ? new Date(shop.lastSyncedAt).toLocaleString('vi-VN') : undefined}>
                      {formatRelativeTime(shop.lastSyncedAt)}
                    </dd>
                  </div>
                </dl>
                {!shop.lastSyncedAt && !reconnectNeeded && (
                  <p className="mt-3 text-[13px] text-brand-muted">Chưa có dữ liệu. Nhập file sản phẩm và đơn hàng xuất từ Seller Center để 22.11 tính lãi.</p>
                )}
                <div className="mt-4 flex items-center gap-2">
                  {reconnectNeeded ? (
                    <Button className="flex-1" onClick={() => reconnect(shop)} isLoading={busy} leftIcon={<span className="material-symbols-outlined text-[18px]">link</span>}>
                      Kết nối lại
                    </Button>
                  ) : (
                    <Button
                      className="flex-1"
                      variant={shop.lastSyncedAt ? 'outline' : 'primary'}
                      onClick={() => setImportShop(shop)}
                      isLoading={busy}
                      disabled={shop.connectionStatus === 'syncing'}
                      leftIcon={<span className="material-symbols-outlined text-[18px]">upload_file</span>}
                    >
                      {shop.connectionStatus === 'syncing' ? 'Đang đồng bộ' : 'Nhập file'}
                    </Button>
                  )}
                  <ShopMenu onDisconnect={() => setDisconnectTarget(shop)} onHistory={() => navigate('/settings/activity')} onSync={() => void sync(shop)} />
                </div>
              </motion.li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setConnectOpen(true)}
              className="w-full h-full min-h-[220px] rounded-[22px] border-2 border-dashed border-brand-line flex flex-col items-center justify-center gap-2 text-brand-muted hover:border-brand-ink/30 hover:text-brand-ink hover:bg-white/60 cursor-pointer transition-colors"
            >
              <span className="w-12 h-12 rounded-full bg-brand-sand flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">add</span>
              </span>
              <span className="text-[15px] font-semibold">Kết nối gian hàng mới</span>
              {maxShops !== null && maxShops > 0 && (
                <span className="text-[13px]">{limitReached ? 'Đã dùng hết số gian hàng của gói' : `Còn ${maxShops - shops.length} chỗ trong gói ${currentPlan?.name ?? ''}`}</span>
              )}
            </button>
          </li>
        </ul>
      )}

      {currentPlan && shops.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-brand-muted">
          <span className="material-symbols-outlined text-[18px]">schedule</span>
          22.11 tự đồng bộ mỗi {currentPlan.syncIntervalMin} phút theo gói {currentPlan.name}. Cần nhanh hơn thì bấm Đồng bộ ngay.
          <button type="button" onClick={() => navigate('/settings/plans')} className="font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer">
            Xem các gói
          </button>
        </p>
      )}

      <ReportImportDialog
        open={importShop !== null}
        shops={importShop ? [importShop] : []}
        types={SHOP_IMPORT}
        initialShopId={importShop?.id ?? null}
        onClose={() => setImportShop(null)}
        onImported={() => void refreshShops()}
      />
      <ConnectShopModal
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        connectedChannels={shops.map((shop) => shop.channel)}
        limitReached={limitReached}
        onUpgrade={() => {
          setConnectOpen(false);
          navigate('/settings/plans');
        }}
        onConnect={async (values) => {
          if (!workspace) return false;
          try {
            await shopApi.connectShop(workspace.id, values);
            toast('success', `Đã kết nối ${values.shopName}. 22.11 đang lấy sản phẩm và đơn hàng về.`);
            await refreshShops();
            return true;
          } catch {
            toast('error', 'Chưa kết nối được gian hàng. Kiểm tra mã shop rồi thử lại.');
            return false;
          }
        }}
      />

      <ConfirmDialog
        open={disconnectTarget !== null}
        onClose={() => setDisconnectTarget(null)}
        title={`Ngắt kết nối ${disconnectTarget?.shopName ?? ''}?`}
        description="22.11 sẽ ngừng lấy đơn, sản phẩm và tồn kho từ gian hàng này. Dữ liệu đã đồng bộ vẫn được giữ lại, bạn có thể kết nối lại bất cứ lúc nào."
        confirmLabel="Ngắt kết nối"
        tone="danger"
        onConfirm={disconnect}
      />
    </PageContainer>
  );
};
