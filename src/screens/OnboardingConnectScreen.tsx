import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { shopApi, type ShopResponseDto } from '../api/shopApi';
import { useAuth } from '../hooks/useAuth';
import { Button, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { OnboardingShell } from '../components/onboarding/OnboardingShell';
import { ConnectShopForm, type ConnectShopValues } from '../components/stores/ConnectShopForm';
import { ChannelMark } from '../components/shared/ChannelMark';
import { CONNECTION_TONE_CLASSES, channelMeta, connectionMeta } from '../config/channels';

export const OnboardingConnectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, advanceOnboarding } = useAuth();
  const { toast } = useToast();
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState<ConnectShopValues | null>(null);
  const [valid, setValid] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(() => {
    if (!workspace) return;
    shopApi
      .getShops(workspace.id)
      .then((res) => setShops(res.data.data ?? []))
      .catch(() => setShops([]))
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => {
    load();
  }, [load]);

  const connect = async () => {
    setSubmitted(true);
    if (!workspace || !values || !valid) return;
    setBusy(true);
    try {
      await shopApi.connectShop(workspace.id, {
        ...values,
        shopName: values.shopName.trim(),
        externalShopId: values.externalShopId.trim().replace(/^https?:\/\//, '').replace(/\/$/, ''),
      });
      toast('success', `Đã kết nối ${values.shopName.trim()}.`);
      setValues(null);
      setValid(false);
      setSubmitted(false);
      setFormKey((key) => key + 1);
      load();
    } catch {
      toast('error', 'Chưa kết nối được gian hàng. Kiểm tra mã shop rồi thử lại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OnboardingShell step={3} title="Kết nối gian hàng đầu tiên" description="22.11 sẽ lấy sản phẩm, đơn và tồn kho về một nơi. Bạn có thể thêm các kênh khác bất cứ lúc nào.">
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr] max-w-[980px] mx-auto items-start">
        <section className="rounded-[24px] bg-white border border-brand-line p-5 sm:p-7 shadow-[0_24px_50px_-40px_rgba(20,20,20,0.5)]">
          <ConnectShopForm key={formKey} connectedChannels={shops.map((shop) => shop.channel)} submitted={submitted} onChange={(next, isValid) => {
            setValues(next);
            setValid(isValid);
          }} />
          <Button className="mt-6 w-full" size="lg" onClick={connect} isLoading={busy}>
            {busy ? 'Đang kết nối' : 'Kết nối gian hàng'}
          </Button>
        </section>

        <section className="rounded-[24px] bg-brand-ink text-brand-paper p-5 sm:p-7 relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-24 w-64 h-64 rounded-full bg-brand-accent/30 blur-[90px]" />
          <h2 className="relative font-display text-[20px] font-bold tracking-[-0.02em]">Đã kết nối</h2>
          {loading ? (
            <div className="relative mt-4 flex flex-col gap-3">
              <Skeleton tone="ink" className="h-14 w-full rounded-[14px]" />
            </div>
          ) : shops.length === 0 ? (
            <p className="relative mt-2 text-[14px] text-brand-paper/70">Chưa có gian hàng nào. Gian hàng bạn kết nối sẽ hiện ở đây.</p>
          ) : (
            <ul className="relative mt-4 flex flex-col gap-2">
              {shops.map((shop) => {
                const status = connectionMeta(shop.connectionStatus);
                return (
                  <li key={shop.id} className="flex items-center gap-3 rounded-[16px] bg-white/[0.06] border border-white/10 px-3 py-2.5">
                    <ChannelMark channel={shop.channel} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{shop.shopName}</span>
                      <span className="block text-[12px] text-brand-paper/60">{channelMeta(shop.channel).label}</span>
                    </span>
                    <span className={`w-2 h-2 rounded-full ${CONNECTION_TONE_CLASSES[status.tone].dot}`} aria-label={status.label} title={status.label} />
                  </li>
                );
              })}
            </ul>
          )}
          <ul className="relative mt-6 flex flex-col gap-3 text-[14px] text-brand-paper/80">
            <li className="flex gap-2.5">
              <span className="material-symbols-outlined text-[19px] text-brand-kraft">lock</span>
              22.11 chỉ đọc sản phẩm, đơn và tồn kho. Không tự đổi gì trên sàn khi chưa có bạn bấm.
            </li>
            <li className="flex gap-2.5">
              <span className="material-symbols-outlined text-[19px] text-brand-kraft">schedule</span>
              Lần đồng bộ đầu tiên mất vài phút, tùy số sản phẩm.
            </li>
          </ul>
          {shops.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                await advanceOnboarding('health');
                navigate('/onboarding/health');
              }}
              className="relative mt-6 w-full h-12 rounded-full bg-brand-paper text-brand-ink text-[15px] font-semibold hover:bg-white cursor-pointer flex items-center justify-center gap-2"
            >
              Xem báo cáo sức khoẻ lãi
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
          )}
        </section>
      </div>
    </OnboardingShell>
  );
};
