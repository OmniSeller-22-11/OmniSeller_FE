import React from 'react';

interface HeaderProps {
  onQuickSync?: () => void;
  isSyncing?: boolean;
  onNavigate: (route: string) => void;
  showSearchBar?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onQuickSync,
  isSyncing = false,
  onNavigate,
  showSearchBar = false,
}) => {
  return (
    <header className="fixed top-0 left-[240px] right-0 h-16 bg-white/95 backdrop-blur-md border-b border-[#E4E1F0] z-40 px-6 flex items-center justify-between">
      {/* Left zone: Status or Search */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        {showSearchBar ? (
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined text-[18px] text-[#6B6785] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              placeholder="Tìm sản phẩm, gian hàng, tác vụ AI…"
              className="w-full bg-[#f7f1ff] pl-9 pr-4 py-2 rounded-lg font-['Inter'] text-[13px] text-[#1b1735] placeholder:text-[#6B6785]/70 focus:outline-none focus:ring-2 focus:ring-[#5b3fd9]/20 transition-all border border-transparent focus:border-[#c9c4d7]"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[#484555] font-['Inter'] text-[12px]">
            <span className="material-symbols-outlined text-[16px]">sync</span>
            <span>
              Trạng thái: <strong className="text-[#1b1735]">Đã đồng bộ Shopee & TikTok Shop</strong>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ml-0.5"></span>
          </div>
        )}
      </div>

      {/* Right zone: Actions */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onQuickSync}
          disabled={isSyncing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E1F0] bg-white text-[#1b1735] font-['Inter'] text-[12px] font-medium hover:bg-[#f7f1ff] active:scale-95 transition-all shadow-xs cursor-pointer disabled:opacity-60"
          type="button"
        >
          <span className={`material-symbols-outlined text-[16px] ${isSyncing ? 'animate-spin text-[#5b3fd9]' : ''}`}>
            refresh
          </span>
          <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ nhanh'}</span>
        </button>

        <div className="h-4 w-px bg-[#E4E1F0]"></div>

        <button
          aria-label="Thông báo"
          onClick={() => onNavigate('settings-activity')}
          className="p-2 text-[#6B6785] hover:text-[#1b1735] hover:bg-[#f7f1ff] rounded-lg transition-colors relative cursor-pointer"
          type="button"
          title="Xem nhật ký sự kiện"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#5b3fd9]"></span>
        </button>

        <button
          onClick={() => onNavigate('settings-staff')}
          type="button"
          title="Tài khoản Hoàng Lân"
          className="w-8 h-8 rounded-full bg-[#e5deff] text-[#431dc1] flex items-center justify-center font-bold text-[12px] shrink-0 cursor-pointer hover:ring-2 hover:ring-[#5b3fd9]/40 transition-all"
        >
          HL
        </button>
      </div>
    </header>
  );
};
