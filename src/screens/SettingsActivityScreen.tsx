import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActivityLogItem } from '../types';
import { auditApi, AuditLogResponseDto } from '../api/auditApi';
import { useAuth } from '../hooks/useAuth';

const mapAuditToLog = (log: AuditLogResponseDto): ActivityLogItem => {
  const createdDate = new Date(log.createdAt);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isToday = createdDate.toDateString() === today.toDateString();
  const isYesterday = createdDate.toDateString() === yesterday.toDateString();

  const dateGroup = isToday ? 'today' : isYesterday ? 'yesterday' : 'older';
  const dateLabel = createdDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return {
    id: `log-${log.id}`,
    code: `EVT-${log.id}`,
    dateGroup,
    dateLabel,
    time: createdDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    fullTimestamp: createdDate.toLocaleString('vi-VN'),
    user: {
      name: log.memberName || 'Hệ thống',
      initials: log.memberName
        ? log.memberName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
        : 'HT',
      role: log.memberRole || 'system',
    },
    category: log.actionType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    summaryTitle: log.description,
    needAttention: false,
    detailItem: log.beforeValue && log.afterValue ? {
      field: Object.keys(log.beforeValue)[0] || 'Dữ liệu',
      sku: '',
      before: String(Object.values(log.beforeValue)[0] ?? ''),
      after: String(Object.values(log.afterValue)[0] ?? ''),
      productName: '',
      store: '',
      canRollback: false,
    } : undefined,
  };
};

export const SettingsActivityScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isRollbackModalOpen, setIsRollbackModalOpen] = useState(false);
  const [staffFilter, setStaffFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    auditApi.getActivityLog(workspace.id, { page: 0, size: 50 })
      .then(res => {
        const mapped = res.data.data.items.map(mapAuditToLog);
        setLogs(mapped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSelectLog = (log: ActivityLogItem) => {
    setSelectedLog(log);
    setIsDrawerOpen(true);
  };

  const handleConfirmRollback = () => {
    if (!selectedLog) return;
    setIsRollbackModalOpen(false);

    // Update log state to show rolled back
    setLogs(prev =>
      prev.map(l =>
        l.id === selectedLog.id
          ? {
              ...l,
              needAttention: false,
              summaryTitle: `Đã khôi phục giá Máy xay mini về 450.000₫ (bởi Hoàng Lân)`,
              detailItem: l.detailItem
                ? {
                    ...l.detailItem,
                    before: '420.000₫',
                    after: '450.000₫',
                    canRollback: false,
                  }
                : undefined,
            }
          : l
      )
    );

    showToast('Đã khôi phục giá thành công và đồng bộ tới Shopee!');
  };

  const filteredLogs = logs.filter(log => {
    if (staffFilter === 'hoang-lan' && !log.user.name.includes('Hoàng Lân')) return false;
    if (staffFilter === 'minh-anh' && !log.user.name.includes('Minh Anh')) return false;
    if (staffFilter === 'thu-ha' && !log.user.name.includes('Thu Hà')) return false;

    if (typeFilter === 'price' && log.category !== 'Giá') return false;
    if (typeFilter === 'auth' && log.category !== 'Phân quyền') return false;
    if (typeFilter === 'product' && log.category !== 'Sản phẩm') return false;
    if (typeFilter === 'billing' && log.category !== 'Gói dịch vụ') return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const match =
        log.summaryTitle.toLowerCase().includes(q) ||
        log.user.name.toLowerCase().includes(q) ||
        (log.detailItem?.sku.toLowerCase().includes(q) ?? false);
      if (!match) return false;
    }

    return true;
  });

  const todayLogs = filteredLogs.filter(l => l.dateGroup === 'today');
  const yesterdayLogs = filteredLogs.filter(l => l.dateGroup === 'yesterday');

  return (
    <div className="w-full min-h-screen bg-surface pb-16 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-on-surface text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2  text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="bg-white px-6 shadow-xs border-b border-outline-border">
        <div className="flex items-center justify-between max-w-[1440px] mx-auto">
          <div className="flex items-center gap-8">
            <div className="py-4 pr-6 border-r border-outline-border flex items-center gap-2">
              <span className="material-symbols-outlined text-[22px] text-primary">settings</span>
              <span className="font-heading text-[16px] text-on-surface font-semibold">
                Cài đặt hệ thống
              </span>
            </div>
            <button
              onClick={() => navigate('/settings/staff')}
              className="py-4  text-[14px] text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">badge</span>
              <span>Nhân viên</span>
            </button>
            <button
              onClick={() => navigate('/settings/plans')}
              className="py-4  text-[14px] text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">loyalty</span>
              <span>Gói dịch vụ</span>
            </button>
            <button
              aria-current="page"
              className="py-4  text-[14px] text-primary font-semibold relative flex items-center gap-1.5 cursor-default"
            >
              <span className="material-symbols-outlined text-[18px]">history</span>
              <span>Nhật ký hoạt động</span>
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-container rounded-full"></span>
            </button>
          </div>
          <div className="flex items-center gap-2 text-on-surface-muted  text-[12px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Hệ thống ghi nhận thời gian thực</span>
          </div>
        </div>
      </div>

      {/* Main Layout Container */}
      <div className="p-4 lg:p-6 flex flex-col lg:flex-row gap-4 lg:gap-6 items-stretch lg:items-start relative max-w-[1440px] w-full mx-auto">
        {/* Left Activity Column */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Title Header */}
          <div className="bg-white p-4 rounded-xl shadow-xs border border-outline-border flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[24px]">manage_history</span>
              </div>
              <div>
                <h1 className="font-heading text-[18px] text-on-surface font-semibold tracking-tight">
                  Nhật ký sự kiện & phân quyền
                </h1>
                <p className=" text-[12px] text-on-surface-variant">
                  Lịch sử thay đổi tồn kho, cấu hình giá, nhân sự và tác vụ vận hành tự động AI.
                </p>
              </div>
            </div>
            <div className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant  text-[12px] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>{logs.length} sự kiện</span>
            </div>
          </div>

          {/* 2-Row Filter Bar */}
          <div className="bg-white p-4 rounded-xl shadow-xs border border-outline-border space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <label className="block  text-[12px] text-on-surface-variant mb-1 font-medium">
                  Nhân viên
                </label>
                <div className="relative">
                  <select
                    value={staffFilter}
                    onChange={(e) => setStaffFilter(e.target.value)}
                    className="w-full h-10 pl-9 pr-8 bg-surface-container-low text-on-surface  text-[12px] rounded-lg appearance-none focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary-container transition-all cursor-pointer border border-transparent"
                  >
                    <option value="all">Tất cả nhân viên (3)</option>
                    <option value="hoang-lan">Hoàng Lân (Chủ tài khoản)</option>
                    <option value="minh-anh">Trần Minh Anh (Quản lý)</option>
                    <option value="thu-ha">Lê Thu Hà (Nhân viên)</option>
                  </select>
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    person
                  </span>
                  <span className="material-symbols-outlined absolute right-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    arrow_drop_down
                  </span>
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="block  text-[12px] text-on-surface-variant mb-1 font-medium">
                  Loại thao tác
                </label>
                <div className="relative">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full h-10 pl-9 pr-8 bg-surface-container-low text-on-surface  text-[12px] rounded-lg appearance-none focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary-container transition-all cursor-pointer border border-transparent"
                  >
                    <option value="all">Tất cả thao tác</option>
                    <option value="price">Giá</option>
                    <option value="auth">Phân quyền</option>
                    <option value="product">Sản phẩm</option>
                    <option value="billing">Gói dịch vụ</option>
                  </select>
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    tune
                  </span>
                  <span className="material-symbols-outlined absolute right-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    arrow_drop_down
                  </span>
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="block  text-[12px] text-on-surface-variant mb-1 font-medium">
                  Khoảng ngày
                </label>
                <div className="relative">
                  <button
                    className="w-full h-10 px-3 pl-9 bg-surface-container-low text-on-surface  text-[12px] rounded-lg flex items-center justify-between text-left hover:bg-surface-container-high transition-colors cursor-pointer"
                    type="button"
                  >
                    <span className="truncate font-medium">01/10/2026 – 13/10/2026</span>
                    <span className="material-symbols-outlined text-[16px] text-on-surface-muted">calendar_month</span>
                  </button>
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    date_range
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-12">
                <label className="block  text-[12px] text-on-surface-variant mb-1 font-medium">
                  Từ khóa tìm kiếm
                </label>
                <div className="relative">
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 bg-surface-container-low text-on-surface  text-[12px] rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary-container placeholder:text-outline transition-all border border-transparent"
                    placeholder="Tìm theo nội dung, SKU, nhân viên..."
                    type="text"
                  />
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-on-surface-muted pointer-events-none">
                    search
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline Logs */}
          <div className="space-y-6">
            {loading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-3 border-primary-container border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}

            {!loading && filteredLogs.length === 0 && (
              <div className="bg-white rounded-xl border border-outline-border p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline-variant">event_busy</span>
                <p className=" text-[14px] text-on-surface-muted mt-3">Không có nhật ký hoạt động nào.</p>
              </div>
            )}

            {/* Group: Hôm nay */}
            {!loading && todayLogs.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-1">
                  <span className=" text-[13px] font-semibold text-on-surface uppercase tracking-wider">
                    Hôm nay
                  </span>
                  <div className="h-px flex-1 bg-outline-border"></div>
                  <span className=" text-[12px] text-on-surface-muted">
                    {new Date().toLocaleDateString('vi-VN')} • {todayLogs.length} thao tác
                  </span>
                </div>

                <div className="space-y-2">
                  {todayLogs.map(log => {
                    const isSelected = selectedLog?.id === log.id && isDrawerOpen;

                    return (
                      <div
                        key={log.id}
                        onClick={() => handleSelectLog(log)}
                        className={`p-4 rounded-xl shadow-xs transition-all flex items-center justify-between gap-4 cursor-pointer relative overflow-hidden border ${
                          isSelected
                            ? 'bg-surface-container-highest/30 border-primary-container'
                            : 'bg-white hover:bg-surface-container-low border-outline-border'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-primary-container text-white flex items-center justify-center font-semibold text-[13px] shrink-0 shadow-xs">
                            {log.user.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className=" text-[13px] font-semibold text-on-surface truncate">
                                {log.user.name}
                              </span>
                              <span className="text-on-surface-muted">•</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-surface-container text-on-surface-variant uppercase">
                                {log.user.role}
                              </span>
                              <span className="text-on-surface-muted">•</span>
                              <span className=" text-[11px] text-primary font-medium">
                                {log.category}
                              </span>
                              {log.platform && (
                                <>
                                  <span className="text-on-surface-muted">•</span>
                                  <span
                                    className="w-1.5 h-1.5 rounded-full inline-block"
                                    style={{ backgroundColor: log.platformColor || '#EE4D2D' }}
                                  ></span>
                                  <span className=" text-[11px] font-medium" style={{ color: log.platformColor }}>
                                    {log.platform}
                                  </span>
                                </>
                              )}
                              {log.storeName && (
                                <>
                                  <span className="text-on-surface-muted">•</span>
                                  <span className=" text-[11px] text-on-surface-muted font-medium">
                                    {log.storeName}
                                  </span>
                                </>
                              )}
                              {log.needAttention && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning-container text-warning border border-warning-container flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[13px]">warning</span>
                                  <span>Cần chú ý</span>
                                </span>
                              )}
                            </div>

                            <p className=" text-[14px] text-on-surface truncate">
                              {log.id === 'log-1' ? (
                                <span>
                                  Đổi giá <span className="font-semibold text-primary">Máy xay mini</span> từ{' '}
                                  <span className="line-through text-rose-500">450.000₫</span> thành{' '}
                                  <span className="font-semibold text-emerald-600">420.000₫</span>
                                </span>
                              ) : (
                                log.summaryTitle
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <span className=" text-[13px] text-on-surface-muted tabular-nums">
                            {log.time}
                          </span>
                          <button
                            className="px-3 py-1.5 rounded-lg bg-primary-container text-white  text-[12px] hover:bg-primary transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                            type="button"
                          >
                            <span>Chi tiết</span>
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Group: Hôm qua */}
            {!loading && yesterdayLogs.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-1">
                  <span className=" text-[13px] font-semibold text-on-surface uppercase tracking-wider">
                    Hôm qua
                  </span>
                  <div className="h-px flex-1 bg-outline-border"></div>
                  <span className=" text-[12px] text-on-surface-muted">
                    {(() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('vi-VN'); })()} • {yesterdayLogs.length} thao tác
                  </span>
                </div>

                <div className="space-y-2">
                  {yesterdayLogs.map(log => {
                    const isSelected = selectedLog?.id === log.id && isDrawerOpen;

                    return (
                      <div
                        key={log.id}
                        onClick={() => handleSelectLog(log)}
                        className={`p-4 rounded-xl shadow-xs transition-all flex items-center justify-between gap-4 cursor-pointer relative overflow-hidden border ${
                          isSelected
                            ? 'bg-surface-container-highest/30 border-primary-container'
                            : 'bg-white hover:bg-surface-container-low border-outline-border'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-surface-container-high text-primary flex items-center justify-center font-semibold text-[13px] shrink-0">
                            {log.user.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className=" text-[13px] font-semibold text-on-surface truncate">
                                {log.user.name}
                              </span>
                              <span className="text-on-surface-muted">•</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-surface-container text-on-surface-variant uppercase">
                                {log.user.role}
                              </span>
                              <span className="text-on-surface-muted">•</span>
                              <span className=" text-[11px] text-primary font-medium">
                                {log.category}
                              </span>
                              {log.platform && (
                                <>
                                  <span className="text-on-surface-muted">•</span>
                                  <span
                                    className="w-1.5 h-1.5 rounded-full inline-block"
                                    style={{ backgroundColor: log.platformColor || '#EE4D2D' }}
                                  ></span>
                                  <span className=" text-[11px] font-medium" style={{ color: log.platformColor }}>
                                    {log.platform}
                                  </span>
                                </>
                              )}
                              {log.storeName && (
                                <>
                                  <span className="text-on-surface-muted">•</span>
                                  <span className=" text-[11px] text-on-surface-muted font-medium">
                                    {log.storeName}
                                  </span>
                                </>
                              )}
                            </div>

                            <p className=" text-[14px] text-on-surface truncate">
                              {log.summaryTitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <span className=" text-[13px] text-on-surface-muted tabular-nums">
                            {log.time}
                          </span>
                          <button
                            className="px-3 py-1.5 rounded-lg text-primary hover:bg-surface-container-high  text-[12px] transition-colors flex items-center gap-1 cursor-pointer"
                            type="button"
                          >
                            <span>Chi tiết</span>
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Drawer: Chi tiết thay đổi dữ liệu */}
        {isDrawerOpen && selectedLog && (
          <div
            className="w-[380px] shrink-0 bg-white rounded-xl shadow-md p-6 sticky top-20 transition-all flex flex-col gap-4 border border-outline-border"
            id="detail-drawer"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 bg-surface-container-low -mx-6 -mt-6 p-6 rounded-t-xl border-b border-outline-border">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">receipt_long</span>
                <div>
                  <h2 className="font-heading text-[16px] text-on-surface leading-tight font-semibold">
                    Chi tiết thao tác
                  </h2>
                  <span className=" text-[12px] text-on-surface-muted">
                    Mã: {selectedLog.code}
                  </span>
                </div>
              </div>
              <button
                className="p-1 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                onClick={() => setIsDrawerOpen(false)}
                title="Đóng"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* User Info */}
            <div className="bg-surface-container-low p-3 rounded-lg flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary-container text-white flex items-center justify-center font-bold text-[18px] shadow-xs shrink-0">
                {selectedLog.user.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-[15px] font-semibold text-on-surface truncate">
                    {selectedLog.user.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-container text-white">
                    {selectedLog.user.role}
                  </span>
                </div>
                <p className=" text-[12px] text-on-surface-variant truncate">
                  Người thực hiện: {selectedLog.user.role}
                </p>
              </div>
            </div>

            {/* Metadata */}
            <div className="space-y-2 bg-white py-1 text-[13px] ">
              <div className="flex items-start justify-between py-1">
                <span className="text-on-surface-muted flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  Thời gian
                </span>
                <span className=" text-on-surface font-medium text-right tabular-nums">
                  {selectedLog.fullTimestamp}
                </span>
              </div>

              {selectedLog.storeName && (
                <div className="flex items-start justify-between py-1">
                  <span className="text-on-surface-muted flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">storefront</span>
                    Gian hàng
                  </span>
                  <div className="flex items-center gap-1.5 text-right">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: selectedLog.platformColor || '#EE4D2D' }}
                    ></span>
                    <span className=" text-on-surface font-medium">
                      {selectedLog.platform} • {selectedLog.storeName}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-start justify-between py-1">
                <span className="text-on-surface-muted flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">category</span>
                  Thao tác
                </span>
                <span className=" text-on-surface font-medium">
                  {selectedLog.category === 'Giá'
                    ? 'Cập nhật giá sản phẩm'
                    : selectedLog.summaryTitle}
                </span>
              </div>
            </div>

            {/* Comparison Table: Before & After */}
            {selectedLog.detailItem && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className=" text-[13px] font-semibold text-on-surface">
                    So sánh thay đổi
                  </span>
                  {selectedLog.needAttention && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-warning-container text-warning">
                      Cần chú ý
                    </span>
                  )}
                </div>

                <div className="bg-surface-container-low rounded-lg overflow-hidden border border-outline-border">
                  <div className="grid grid-cols-12 bg-surface-container-high px-4 py-2  text-[12px] text-on-surface-variant font-medium">
                    <div className="col-span-6">Trường dữ liệu</div>
                    <div className="col-span-3 text-right">Trước</div>
                    <div className="col-span-3 text-right">Sau</div>
                  </div>
                  <div className="grid grid-cols-12 px-4 py-3 items-center hover:bg-surface-container transition-colors">
                    <div className="col-span-6">
                      <p className=" text-[13px] font-semibold text-on-surface">
                        {selectedLog.detailItem.field}
                      </p>
                      <p className=" text-[11px] text-on-surface-muted">
                        {selectedLog.detailItem.sku}
                      </p>
                    </div>
                    <div className="col-span-3 text-right">
                      <span className=" text-[13px] text-rose-500 line-through tabular-nums">
                        {selectedLog.detailItem.before}
                      </span>
                    </div>
                    <div className="col-span-3 text-right">
                      <span className=" text-[13px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded tabular-nums">
                        {selectedLog.detailItem.after}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Drawer Action Footer */}
            <div className="pt-2 flex items-center gap-2 border-t border-outline-border">
              <button
                className="flex-1 h-10 rounded-lg border border-outline-border text-on-surface hover:bg-surface-container-low  text-[13px] font-semibold transition-colors flex items-center justify-center cursor-pointer"
                onClick={() => setIsDrawerOpen(false)}
                type="button"
              >
                Đóng
              </button>

              {selectedLog.detailItem?.canRollback && (
                <button
                  className="h-10 px-4 rounded-lg bg-primary-container hover:bg-primary text-white  text-[13px] font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer active:scale-98"
                  onClick={() => setIsRollbackModalOpen(true)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">undo</span>
                  <span>Khôi phục giá</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Rollback Preview Modal Popup */}
      {isRollbackModalOpen && selectedLog?.detailItem && (
        <div
          className="fixed inset-0 bg-inverse-surface/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          id="modal-rollback-preview"
        >
          <div className="bg-white rounded-xl shadow-xl border border-outline-border max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-outline-border">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">preview</span>
                <h3 className="font-heading text-[16px] text-on-surface font-semibold">
                  Xem trước thay đổi
                </h3>
              </div>
              <button
                className="p-1 text-on-surface-muted hover:text-on-surface rounded-lg cursor-pointer"
                onClick={() => setIsRollbackModalOpen(false)}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <p className=" text-[14px] text-on-surface leading-relaxed">
                Bạn đang chuẩn bị hoàn tác thiết lập giá cho sản phẩm{' '}
                <span className="font-semibold text-primary">
                  {selectedLog.detailItem.productName} ({selectedLog.detailItem.sku})
                </span>{' '}
                trên sàn Shopee.
              </p>

              <div className="bg-surface-container-low p-4 rounded-lg space-y-2 border border-outline-border">
                <div className="flex items-center justify-between text-[13px] ">
                  <span className="text-on-surface-muted">Giá hiện tại:</span>
                  <span className=" font-semibold text-emerald-600 tabular-nums">
                    {selectedLog.detailItem.after}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[13px] ">
                  <span className="text-on-surface-muted">Giá sau khôi phục:</span>
                  <span className=" font-bold text-primary text-[15px] tabular-nums">
                    {selectedLog.detailItem.before}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[13px] ">
                  <span className="text-on-surface-muted">Đồng bộ ngay tới:</span>
                  <span className="font-medium text-on-surface">
                    {selectedLog.detailItem.store}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-on-primary-container text-on-surface  text-[13px] transition-colors cursor-pointer"
                onClick={() => setIsRollbackModalOpen(false)}
                type="button"
              >
                Hủy bỏ
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-container  text-[13px] font-semibold transition-colors flex items-center gap-1 shadow-sm cursor-pointer active:scale-98"
                onClick={handleConfirmRollback}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Xác nhận khôi phục</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
