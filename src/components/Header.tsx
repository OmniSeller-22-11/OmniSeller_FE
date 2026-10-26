import React from 'react';

interface HeaderProps {
  onQuickSync?: () => void;
  isSyncing?: boolean;
  onNavigate: (route: string) => void;
  showSearchBar?: boolean;
  /** Opens the mobile sidebar drawer. Hidden from `lg:` up. */
  onMenuClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onQuickSync,
  isSyncing = false,
  onNavigate,
  showSearchBar = false,
  onMenuClick,
}) => {
  return (
    <header className="fixed top-0 left-0 lg:left-[240px] right-0 h-16 bg-white/95 backdrop-blur-md border-b border-outline-border z-40 px-4 lg:px-6 flex items-center justify-between gap-2">
      {/* Left zone: Menu (mobile) + Status or Search */}
      <div className="flex items-center gap-2 lg:gap-4 flex-1 max-w-xl min-w-0">
        <button
          type="button"
          aria-label="Mở menu điều hướng"
          onClick={onMenuClick}
          className="lg:hidden shrink-0 w-9 h-9 -ml-1 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">menu</span>
        </button>
        {showSearchBar ? (
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              placeholder="Tìm sản phẩm, gian hàng, tác vụ AI…"
              className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-lg  text-[13px] text-on-surface placeholder:text-on-surface-muted/70 focus:outline-none focus:ring-2 focus:ring-primary-container/20 transition-all border border-transparent focus:border-outline-variant"
            />
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2 text-on-surface-variant  text-[12px]">
            <span className="material-symbols-outlined text-[16px]">sync</span>
            <span>
              Trạng thái: <strong className="text-on-surface">Đã đồng bộ Shopee & TikTok Shop</strong>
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-border bg-white text-on-surface  text-[12px] font-medium hover:bg-surface-container-low active:scale-95 transition-all shadow-xs cursor-pointer disabled:opacity-60"
          type="button"
        >
          <span className={`material-symbols-outlined text-[16px] ${isSyncing ? 'animate-spin text-primary-container' : ''}`}>
            refresh
          </span>
          <span className="hidden sm:inline">{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ nhanh'}</span>
        </button>

        <div className="h-4 w-px bg-outline-border"></div>

        <button
          aria-label="Thông báo"
          onClick={() => onNavigate('settings-activity')}
          className="p-2 text-on-surface-muted hover:text-on-surface hover:bg-surface-container-low rounded-lg transition-colors relative cursor-pointer"
          type="button"
          title="Xem nhật ký sự kiện"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-container"></span>
        </button>

        <button
          onClick={() => onNavigate('settings-staff')}
          type="button"
          title="Tài khoản Hoàng Lân"
          className="w-8 h-8 rounded-full bg-surface-container-highest text-primary flex items-center justify-center font-bold text-[12px] shrink-0 cursor-pointer hover:ring-2 hover:ring-primary-container/40 transition-all"
        >
          HL
        </button>
      </div>
    </header>
  );
};
