import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { shopApi, type ShopResponseDto } from '../api/shopApi';

interface ImportFromStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

export const ImportFromStoreModal: React.FC<ImportFromStoreModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const { workspace } = useContext(AuthContext);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

  useEffect(() => {
    if (!isOpen || !workspace) return;
    shopApi.getShops(workspace.id).then(res => {
      const data = res.data.data;
      setShops(data);
      if (data.length > 0) setSelectedShopId(data[0].id);
    });
  }, [isOpen, workspace]);

  if (!isOpen) return null;

  const channelIcon = (ch: string) => {
    if (ch === 'shopee') return { icon: 'shopping_bag', color: 'bg-[#EE4D2D]/10 text-[#EE4D2D]', label: 'Shopee', brandColor: 'text-[#EE4D2D]' };
    if (ch === 'tiktok_shop') return { icon: 'music_note', color: 'bg-[#161823]/10 text-[#161823]', label: 'TikTok Shop', brandColor: 'text-[#161823]' };
    return { icon: 'language', color: 'bg-[#F59E0B]/10 text-[#B47303]', label: 'Website', brandColor: 'text-[#B47303]' };
  };

  const handleStartImport = () => {
    setIsPulling(true);
    setProgress(25);
    const t1 = setTimeout(() => setProgress(58), 400);
    const t2 = setTimeout(() => setProgress(85), 800);
    const t3 = setTimeout(() => {
      setProgress(100);
      setTimeout(() => {
        setIsPulling(false);
        setProgress(0);
        onImportComplete();
      }, 500);
    }, 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#211D3B]/40 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-[860px] bg-white rounded-2xl shadow-[0_24px_48px_-12px_rgba(33,29,59,0.22)] overflow-hidden flex flex-col my-auto border border-[#E6E4EE]">
        {/* Header */}
        <div className="px-6 py-5 bg-white flex items-center justify-between border-b border-[#F0EEF7]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F1EBFF] text-[#431DC1] flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">cloud_download</span>
            </div>
            <div className="flex flex-col">
              <h2 className="font-['Be_Vietnam_Pro'] font-bold text-[16px] text-[#1B1735] tracking-tight">
                Kéo sản phẩm từ sàn TMĐT về OmniSeller
              </h2>
              <span className="text-[12px] text-[#6B6785]">
                Đồng bộ tự động thông tin tiêu đề, phân loại, giá bán và tồn kho hiện tại
              </span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6B6785] hover:text-[#1B1735] hover:bg-[#F1EBFF] transition-colors cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5 bg-white">
          {/* Step 1: Choose store */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#431DC1] text-white text-[11px] font-bold flex items-center justify-center">1</span>
                <span className="font-semibold text-[13px] text-[#1B1735]">Chọn gian hàng nguồn để nhập</span>
              </div>
              <span className="text-[12px] text-[#6B6785]">{shops.length} gian hàng đang kết nối</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {shops.map(shop => {
                const ch = channelIcon(shop.channel);
                const isSelected = selectedShopId === shop.id;
                return (
                  <div
                    key={shop.id}
                    onClick={() => setSelectedShopId(shop.id)}
                    className={`relative flex flex-col p-3.5 rounded-xl cursor-pointer transition-all border ${
                      isSelected
                        ? 'bg-[#FAF8FF] border-[#431DC1] shadow-xs ring-2 ring-[#431DC1]/20'
                        : 'bg-[#F8F7FC] border-[#E6E4EE] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${ch.color}`}>
                          <span className="material-symbols-outlined text-[18px]">{ch.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-bold text-[13px] leading-none ${ch.brandColor}`}>{ch.label}</span>
                            {shop.connectionStatus === 'connected' && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0E7A3D]" />
                            )}
                          </div>
                          <span className="text-[12px] text-[#1B1735] font-semibold truncate mt-0.5">{shop.shopName}</span>
                        </div>
                      </div>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center mt-0.5 ${isSelected ? 'bg-[#431DC1]' : 'border border-[#C9C4D7]'}`}>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 flex items-center justify-between text-[#6B6785] text-[12px] border-t border-[#F0EEF7]">
                      <span>Sản phẩm trên sàn</span>
                      <span className={`font-bold tabular-nums ${isSelected ? 'text-[#431DC1]' : 'text-[#1B1735]'}`}>{shop.productCount ?? 0}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progress bar */}
          {isPulling && (
            <div className="rounded-xl p-3.5 bg-[#F1EBFF] border border-[#DDD6FE] flex flex-col gap-2 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#431DC1] text-[18px] animate-spin">sync</span>
                  <span className="text-[13px] text-[#431DC1] font-semibold">
                    Đang đồng bộ dữ liệu vào kho master...
                  </span>
                </div>
                <span className="text-[13px] text-[#431DC1] font-bold tabular-nums font-mono">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                <div className="h-full bg-[#431DC1] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8F7FC] border-t border-[#E6E4EE] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#6B6785] text-[12px]">
            <span className="w-2 h-2 rounded-full bg-[#431DC1]" />
            <span>
              Gian hàng: <strong className="text-[#1B1735]">{shops.find(s => s.id === selectedShopId)?.shopName ?? '—'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button type="button" onClick={onClose} className="h-10 px-4 rounded-xl bg-white text-[#1B1735] text-[13px] font-semibold border border-[#E6E4EE] hover:bg-[#F1EBFF] transition-colors cursor-pointer">
              Huỷ
            </button>
            <button
              type="button"
              onClick={handleStartImport}
              disabled={!selectedShopId || isPulling}
              className="h-10 px-6 rounded-xl bg-[#431DC1] text-white text-[13px] font-semibold flex items-center gap-2 hover:bg-[#5B3FD9] transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-[18px] ${isPulling ? 'animate-spin' : ''}`}>
                {isPulling ? 'refresh' : 'sync_alt'}
              </span>
              <span>{isPulling ? 'Đang kéo sản phẩm...' : 'Kéo sản phẩm về'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
