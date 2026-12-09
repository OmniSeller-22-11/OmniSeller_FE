import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { ChannelMark } from './shared/ChannelMark';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { channelMeta, connectionMeta, needsReconnect } from '../config/channels';
import { formatCount, formatRelativeTime } from '../utils/format';

interface ImportFromStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (shopId: string) => Promise<void>;
}

export const ImportFromStoreModal: React.FC<ImportFromStoreModalProps> = ({ isOpen, onClose, onImport }) => {
  const navigate = useNavigate();
  const { shops } = useWorkspaceSignals();
  const usable = shops.filter((shop) => !needsReconnect(shop.connectionStatus));
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedShopId((current) => current ?? usable[0]?.id ?? null);
  }, [isOpen, usable]);

  const submit = async () => {
    if (!selectedShopId) return;
    setSubmitting(true);
    try {
      await onImport(selectedShopId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Kéo sản phẩm từ sàn"
      size="lg"
      footer={
        shops.length > 0 ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button onClick={submit} isLoading={submitting} disabled={!selectedShopId}>
              {submitting ? 'Đang gửi yêu cầu' : 'Kéo sản phẩm về'}
            </Button>
          </>
        ) : undefined
      }
    >
      {shops.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-[15px] font-semibold text-brand-ink">Bạn chưa kết nối gian hàng nào</p>
          <p className="mt-1 text-[14px] text-brand-muted">Kết nối Shopee, TikTok Shop hoặc website trước, rồi quay lại kéo sản phẩm.</p>
          <Button
            className="mt-5"
            onClick={() => {
              onClose();
              navigate('/stores');
            }}
          >
            Kết nối gian hàng
          </Button>
        </div>
      ) : (
        <div>
          <p className="text-[14px] text-brand-muted">
            Chọn gian hàng nguồn. 22.11 sẽ lấy tên, phân loại, giá và tồn kho hiện tại về kho chung, sản phẩm đã có sẽ được cập nhật chứ không bị nhân đôi.
          </p>
          <fieldset className="mt-4">
            <legend className="sr-only">Gian hàng nguồn</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {shops.map((shop) => {
                const disabled = needsReconnect(shop.connectionStatus);
                const selected = selectedShopId === shop.id;
                return (
                  <label
                    key={shop.id}
                    className={`relative flex items-center gap-3 rounded-[16px] border p-3.5 transition-colors ${
                      disabled
                        ? 'border-brand-line bg-brand-paper/60 opacity-70 cursor-not-allowed'
                        : selected
                          ? 'border-brand-ink bg-white ring-4 ring-brand-ink/8 cursor-pointer'
                          : 'border-brand-line bg-white hover:border-brand-ink/30 cursor-pointer'
                    }`}
                  >
                    <input
                      type="radio"
                      name="import-shop"
                      value={shop.id}
                      checked={selected}
                      disabled={disabled}
                      onChange={() => setSelectedShopId(shop.id)}
                      className="sr-only"
                    />
                    <ChannelMark channel={shop.channel} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-brand-ink">{shop.shopName}</span>
                      <span className="block truncate text-[12px] text-brand-muted">
                        {disabled
                          ? `${connectionMeta(shop.connectionStatus).label}, chưa kéo được`
                          : `${channelMeta(shop.channel).label} · ${formatCount(shop.productCount ?? 0)} sản phẩm · ${formatRelativeTime(shop.lastSyncedAt).toLowerCase()}`}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${selected ? 'border-brand-ink' : 'border-brand-line'}`}
                    >
                      {selected && <span className="w-2.5 h-2.5 rounded-full bg-brand-ink" />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          {usable.length < shops.length && (
            <p className="mt-3 text-[13px] text-brand-muted">
              Gian hàng mờ cần kết nối lại trong trang{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/stores');
                }}
                className="font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer"
              >
                Gian hàng
              </button>
              .
            </p>
          )}
        </div>
      )}
    </Modal>
  );
};
