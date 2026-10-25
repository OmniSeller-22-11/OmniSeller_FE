import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { StaffMember } from '../types';
import { workspaceApi, MembershipResponseDto } from '../api/workspaceApi';
import { useAuth } from '../hooks/useAuth';

const mapMemberToStaff = (m: MembershipResponseDto): StaffMember => ({
  id: m.id,
  name: m.userName,
  email: m.email,
  role: m.role.toLowerCase() as StaffMember['role'],
  roleLabel: m.role === 'OWNER' ? 'Chủ sở hữu' : m.role === 'MANAGER' ? 'Quản lý' : 'Nhân viên',
  initials: m.avatarInitials,
  isOwner: m.role === 'OWNER',
  storeAccessText: m.shopAccess.map(s => s.shopName).join(', ') || 'Chưa phân quyền',
  storeTags: m.shopAccess.map(s => ({
    label: `${s.channel === 'shopee' ? 'Shopee' : s.channel === 'tiktok' ? 'TikTok' : 'Website'} • ${s.shopName}`,
    icon: 'storefront',
    color: s.channel === 'shopee' ? 'bg-orange-50 text-orange-700' : s.channel === 'tiktok' ? 'bg-stone-100 text-stone-700' : 'bg-amber-50 text-amber-700',
  })),
  status: m.status === 'ACTIVE' ? 'active' : 'pending',
  statusLabel: m.status === 'ACTIVE' ? 'Đang hoạt động' : 'Chờ chấp nhận lời mời',
  statusSubtext: m.status === 'PENDING' ? 'Tự hết hạn sau 7 ngày' : undefined,
  lastActive: m.lastActiveAt ? new Date(m.lastActiveAt).toLocaleString('vi-VN') : '—',
  permissions: {
    products: m.permissions.products,
    stores: m.permissions.stores,
    aiTasks: m.permissions.aiTasks,
    settings: m.permissions.settings,
  },
});

export const SettingsStaffScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Invite modal state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'staff'>('manager');
  const [inviteStores, setInviteStores] = useState({
    shopee: true,
    tiktok: true,
    website: false,
  });

  const fetchMembers = useCallback(() => {
    if (!workspace) return;
    workspaceApi.getMembers(workspace.id)
      .then(res => {
        const mapped = res.data.data.map(mapMemberToStaff);
        setStaffList(mapped);
        if (!selectedStaff && mapped.length > 1) {
          setSelectedStaff(mapped[1]);
          setIsDrawerOpen(true);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleOpenDrawer = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setIsDrawerOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!selectedStaff || !workspace) return;
    try {
      await workspaceApi.updatePermissions(workspace.id, selectedStaff.id, {
        permissions: Object.entries(selectedStaff.permissions).map(([module, perm]) => ({
          module,
          canView: perm.view,
          canEdit: perm.edit,
        })),
      });
      showToast(`Đã lưu ma trận phân quyền cho ${selectedStaff.name}!`);
      setIsDrawerOpen(false);
      fetchMembers();
    } catch {
      showToast('Không thể lưu phân quyền. Vui lòng thử lại.');
    }
  };

  const handleResendInvite = (name: string) => {
    showToast(`Đã gửi lại email kích hoạt tài khoản tới ${name}!`);
  };

  const handleSubmitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    const shopIds: string[] = [];
    try {
      await workspaceApi.inviteMember(workspace.id, {
        email: inviteEmail,
        role: inviteRole.toUpperCase(),
        shopIds,
      });
      setIsInviteModalOpen(false);
      showToast(`Đã gửi lời mời thành công tới ${inviteEmail}!`);
      setInviteEmail('');
      fetchMembers();
    } catch {
      showToast('Không thể gửi lời mời. Vui lòng thử lại.');
    }
  };

  const filteredStaff = staffList.filter(
    s =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-full min-h-screen bg-surface pb-16 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-on-surface text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2  text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container - adds right padding when drawer is open */}
      <div
        className="px-6 py-4 flex flex-col gap-6 max-w-[1600px] mx-auto w-full transition-all duration-300"
        style={{ paddingRight: isDrawerOpen ? '400px' : '24px' }}
      >
        {/* Breadcrumb & Navigation Sub-Tabs */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1 text-on-surface-muted  text-[12px]">
            <span>Cài đặt hệ thống</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-on-surface font-semibold">Tổ chức & Phân quyền</span>
          </div>

          <div className="flex items-center justify-between border-b border-outline-border pt-1">
            <nav className="flex items-center gap-8">
              <button
                className="relative pb-3 font-heading text-[16px] text-primary flex items-center gap-1 font-semibold focus:outline-none cursor-default"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">group</span>
                <span>Nhân viên</span>
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-surface-container-high text-primary  text-[11px] font-semibold ml-1">
                  {staffList.length}
                </span>
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-container rounded-full"></div>
              </button>

              <button
                onClick={() => navigate('/settings/plans')}
                className="relative pb-3 font-heading text-[16px] text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1 focus:outline-none cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
                <span>Gói dịch vụ</span>
              </button>

              <button
                onClick={() => navigate('/settings/activity')}
                className="relative pb-3 font-heading text-[16px] text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1 focus:outline-none cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">history</span>
                <span>Nhật ký hoạt động</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Plan Staff Slot Usage Widget */}
        <div className="bg-white rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm border border-outline-border">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[22px]">badge</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className=" text-[14px] text-on-surface font-medium">
                  Đã dùng <strong>{staffList.length}/3</strong> tài khoản nhân viên theo gói Premium
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-outline"></span>
                <button
                  onClick={() => navigate('/settings/plans')}
                  className=" text-[12px] text-primary font-semibold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  type="button"
                >
                  <span>Nâng gói</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              </div>
              <p className=" text-[12px] text-on-surface-variant">
                {staffList.length < 3
                  ? `Còn lại ${3 - staffList.length} slot thành viên. Nâng cấp để mở rộng phân quyền chuyên sâu đa cửa hàng.`
                  : 'Đã đạt giới hạn nhân viên của gói. Vui lòng nâng cấp gói Highclass để thêm thành viên không giới hạn.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            <div className="relative hidden lg:block">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                search
              </span>
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 h-10 text-[12px]  rounded-lg bg-surface-container text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary w-56"
                placeholder="Tìm tên, email nhân viên..."
                type="text"
              />
            </div>
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="h-10 px-4 rounded-lg bg-primary-container text-white  text-[14px] font-semibold flex items-center gap-1.5 hover:opacity-95 shadow-sm transition-all active:scale-98 cursor-pointer"
              id="btnOpenInviteModal"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              <span>Mời nhân viên</span>
            </button>
          </div>
        </div>

        {/* Staff Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col border border-outline-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low h-10 text-on-surface-muted  text-[12px] uppercase tracking-wider border-b border-outline-border">
                  <th className="px-4 font-semibold">Nhân viên</th>
                  <th className="px-4 font-semibold">Vai trò</th>
                  <th className="px-4 font-semibold">Phạm vi truy cập</th>
                  <th className="px-4 font-semibold">Trạng thái</th>
                  <th className="px-4 font-semibold text-right">Hoạt động gần nhất</th>
                  <th className="px-4 font-semibold text-center w-28">Thao tác</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-border text-[14px] ">
                {loading ? (
                  <tr><td colSpan={5} className="py-16 text-center">
                    <span className="material-symbols-outlined text-[32px] text-primary-container animate-spin">progress_activity</span>
                  </td></tr>
                ) : filteredStaff.length === 0 ? (
                  <tr><td colSpan={5} className="py-16 text-center text-on-surface-muted text-[14px]">
                    Chưa có nhân viên nào.
                  </td></tr>
                ) : null}
                {filteredStaff.map((staff) => {
                  const isSelected = selectedStaff?.id === staff.id && isDrawerOpen;

                  return (
                    <motion.tr
                      key={staff.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(filteredStaff.indexOf(staff), 10) * 0.05, duration: 0.2 }}
                      onClick={() => handleOpenDrawer(staff)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-surface-container-high/70 border-l-2 border-primary-container'
                          : 'hover:bg-surface-container-low/60'
                      }`}
                    >
                      {/* Name & Avatar */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            {staff.avatar ? (
                              <img
                                className="w-9 h-9 rounded-full object-cover"
                                alt={staff.name}
                                src={staff.avatar}
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-surface-container-highest text-primary font-semibold flex items-center justify-center shrink-0 text-[13px]">
                                {staff.initials}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                                staff.status === 'active' ? 'bg-emerald-500' : 'bg-amber-400'
                              }`}
                            ></span>
                          </div>

                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={` text-[14px] font-semibold truncate ${
                                  isSelected ? 'text-primary' : 'text-on-surface'
                                }`}
                              >
                                {staff.name}
                              </span>
                              {staff.isOwner && (
                                <span className="material-symbols-outlined text-[16px] text-primary" title="Chủ tài khoản">
                                  verified
                                </span>
                              )}
                              {isSelected && (
                                <span className="px-1.5 py-0.2 bg-primary/10 text-primary text-[10px] font-semibold rounded">
                                  Đang xem
                                </span>
                              )}
                            </div>
                            <span className=" text-[12px] text-on-surface-muted truncate">
                              {staff.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="px-4 py-3">
                        {staff.role === 'owner' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-white  text-[12px] font-semibold">
                            <span className="material-symbols-outlined text-[13px]">shield_person</span>
                            <span>Chủ tài khoản</span>
                          </span>
                        )}
                        {staff.role === 'manager' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800  text-[12px] font-semibold">
                            <span className="material-symbols-outlined text-[13px]">manage_accounts</span>
                            <span>Quản lý</span>
                          </span>
                        )}
                        {staff.role === 'staff' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container  text-[12px] font-semibold">
                            <span className="material-symbols-outlined text-[13px]">person</span>
                            <span>Nhân viên</span>
                          </span>
                        )}
                      </td>

                      {/* Store Access Scope */}
                      <td className="px-4 py-3">
                        {staff.role === 'owner' ? (
                          <div className="flex items-center gap-1 text-on-surface  text-[13px] font-medium">
                            <span className="material-symbols-outlined text-[16px] text-primary">all_inclusive</span>
                            <span>Tất cả gian hàng (Toàn quyền)</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {staff.storeTags.map((tag, idx) => (
                              <span
                                key={idx}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium  ${tag.color}`}
                              >
                                <span className="material-symbols-outlined text-[13px]">{tag.icon}</span>
                                <span>{tag.label}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        {staff.status === 'active' ? (
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                            <span className=" text-[12px] text-emerald-800 font-medium">
                              Đang hoạt động
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800  text-[11px] font-medium w-fit">
                              <span className="material-symbols-outlined text-[12px]">schedule</span>
                              <span>Chờ chấp nhận lời mời</span>
                            </span>
                            <span className="text-[10px] text-outline italic pl-1">
                              Tự hết hạn sau 7 ngày
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Last Active */}
                      <td className="px-4 py-3 text-right  text-[13px] text-on-surface-muted tabular-nums">
                        {staff.lastActive}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        {staff.role === 'owner' && (
                          <button
                            type="button"
                            onClick={() => handleOpenDrawer(staff)}
                            className="px-2.5 py-1 text-primary  text-[12px] font-semibold hover:underline rounded hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            Xem quyền
                          </button>
                        )}
                        {staff.role === 'manager' && (
                          <button
                            type="button"
                            onClick={() => handleOpenDrawer(staff)}
                            className="px-2.5 py-1 rounded bg-primary-container text-white  text-[12px] font-semibold shadow-sm cursor-pointer hover:bg-primary"
                          >
                            Phân quyền
                          </button>
                        )}
                        {staff.role === 'staff' && (
                          <button
                            onClick={() => handleResendInvite(staff.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary text-primary  text-[12px] font-semibold hover:bg-surface-container-highest/40 transition-colors shadow-sm cursor-pointer"
                            title="Gửi lại thư mời qua email"
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[14px]">forward_to_inbox</span>
                            <span>Gửi lại</span>
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="p-4 bg-white flex items-center justify-between text-on-surface-muted  text-[12px] border-t border-outline-border">
            <div className="flex items-center gap-1">
              <span>
                Hiển thị <strong>{filteredStaff.length}</strong> trên tổng số <strong>{staffList.length}</strong> thành viên
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="px-2.5 py-1 rounded bg-surface-container text-outline opacity-60 cursor-not-allowed"
                disabled
                type="button"
              >
                Trước
              </button>
              <span className="px-2 font-semibold text-primary">1</span>
              <button
                className="px-2.5 py-1 rounded bg-surface-container text-outline opacity-60 cursor-not-allowed"
                disabled
                type="button"
              >
                Sau
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-over Drawer: Phân quyền */}
      {isDrawerOpen && selectedStaff && (
        <aside
          className="fixed top-16 right-0 bottom-0 w-[380px] bg-white shadow-2xl z-40 flex flex-col justify-between border-l border-outline-border animate-in slide-in-from-right duration-200"
          id="drawerPermission"
        >
          <div className="flex flex-col h-full overflow-y-auto">
            {/* Drawer Header */}
            <div className="p-6 bg-surface-container-low flex items-start justify-between border-b border-outline-border">
              <div className="flex items-center gap-3">
                {selectedStaff.avatar ? (
                  <img
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-primary-container"
                    alt={selectedStaff.name}
                    src={selectedStaff.avatar}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-primary-container text-white font-bold text-[16px] flex items-center justify-center ring-2 ring-primary-container">
                    {selectedStaff.initials}
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-heading text-[16px] font-semibold text-on-surface truncate">
                    Phân quyền: {selectedStaff.name}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className=" text-[12px] text-on-surface-variant">
                      Vai trò: <strong>{selectedStaff.roleLabel}</strong> • {selectedStaff.storeAccessText}
                    </span>
                  </div>
                </div>
              </div>
              <button
                aria-label="Đóng panel"
                className="p-1 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                onClick={() => setIsDrawerOpen(false)}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Scope Strip */}
            <div className="px-6 py-2 bg-surface-container-high/40 flex items-center justify-between border-b border-outline-border/60">
              <span className=" text-[12px] text-on-surface-variant">Phạm vi áp dụng:</span>
              <span className=" text-[12px] text-on-surface font-semibold bg-white px-2 py-0.5 rounded shadow-xs">
                {selectedStaff.storeAccessText}
              </span>
            </div>

            {/* Permission Matrix */}
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="font-heading text-[16px] text-on-surface font-semibold">
                  Ma trận quyền hạn
                </span>
                <span className=" text-[12px] text-on-surface-muted">Theo module chức năng</span>
              </div>

              <div className="bg-surface-container rounded-xl p-2 flex flex-col gap-2">
                <div className="grid grid-cols-12 items-center px-2 py-1  text-[12px] text-on-surface-muted uppercase tracking-wider font-semibold">
                  <span className="col-span-6">Chức năng</span>
                  <span className="col-span-3 text-center">Xem</span>
                  <span className="col-span-3 text-center">Chỉnh sửa</span>
                </div>

                {/* Module 1: Sản phẩm */}
                <div className="grid grid-cols-12 items-center bg-white p-2 rounded-lg shadow-xs">
                  <div className="col-span-6 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">inventory_2</span>
                    <span className=" text-[14px] font-semibold text-on-surface">Sản phẩm</span>
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.products.view}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            products: { ...selectedStaff.permissions.products, view: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.products.edit}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            products: { ...selectedStaff.permissions.products, edit: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                </div>

                {/* Module 2: Gian hàng */}
                <div className="grid grid-cols-12 items-center bg-white p-2 rounded-lg shadow-xs">
                  <div className="col-span-6 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">storefront</span>
                    <span className=" text-[14px] font-semibold text-on-surface">Gian hàng</span>
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.stores.view}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            stores: { ...selectedStaff.permissions.stores, view: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.stores.edit}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            stores: { ...selectedStaff.permissions.stores, edit: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                </div>

                {/* Module 3: Task vụ AI */}
                <div className="grid grid-cols-12 items-center bg-white p-2 rounded-lg shadow-xs">
                  <div className="col-span-6 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">smart_toy</span>
                    <span className=" text-[14px] font-semibold text-on-surface">Tác vụ AI</span>
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.aiTasks.view}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            aiTasks: { ...selectedStaff.permissions.aiTasks, view: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.aiTasks.edit}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            aiTasks: { ...selectedStaff.permissions.aiTasks, edit: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                </div>

                {/* Module 4: Cài đặt */}
                <div className="grid grid-cols-12 items-center bg-white p-2 rounded-lg shadow-xs">
                  <div className="col-span-6 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">settings</span>
                    <span className=" text-[14px] font-semibold text-on-surface">Cài đặt</span>
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.settings.view}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            settings: { ...selectedStaff.permissions.settings, view: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <input
                      type="checkbox"
                      checked={selectedStaff.permissions.settings.edit}
                      onChange={(e) =>
                        setSelectedStaff({
                          ...selectedStaff,
                          permissions: {
                            ...selectedStaff.permissions,
                            settings: { ...selectedStaff.permissions.settings, edit: e.target.checked },
                          },
                        })
                      }
                      className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                    />
                  </div>
                </div>
              </div>

              {/* Informational Callout */}
              <div className="p-3 rounded-lg bg-surface-container-high/60 flex items-start gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">info</span>
                <span className=" text-[12px] leading-relaxed">
                  Mọi thay đổi quyền sẽ có hiệu lực ngay trong phiên đăng nhập kế tiếp của nhân viên này.
                </span>
              </div>
            </div>
          </div>

          {/* Drawer Action Footer */}
          <div className="p-6 bg-white flex items-center justify-end gap-3 shadow-md border-t border-outline-border">
            <button
              className="h-10 px-4 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface  text-[14px] font-medium transition-colors cursor-pointer"
              onClick={() => setIsDrawerOpen(false)}
              type="button"
            >
              Đóng
            </button>
            <button
              className="h-10 px-4 rounded-lg bg-primary-container text-white  text-[14px] font-semibold hover:bg-primary shadow-sm transition-all active:scale-98 flex items-center gap-1 cursor-pointer"
              onClick={handleSavePermissions}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">check</span>
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </aside>
      )}

      {/* Invite Member Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="modalInviteMember">
          <div
            className="absolute inset-0 bg-inverse-surface/50 backdrop-blur-xs transition-opacity"
            onClick={() => setIsInviteModalOpen(false)}
          ></div>

          <div className="relative w-full max-w-[560px] max-h-[90vh] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col z-10 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 flex items-center justify-between bg-surface-container-low border-b border-outline-border shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">person_add</span>
                </div>
                <div className="flex flex-col">
                  <h2 className="font-heading text-[18px] text-on-surface font-semibold">
                    Mời nhân viên mới vào shop
                  </h2>
                  <span className=" text-[12px] text-on-surface-variant">
                    Phân bổ vai trò & cấp quyền gian hàng tương ứng
                  </span>
                </div>
              </div>
              <button
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                onClick={() => setIsInviteModalOpen(false)}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitInvite} className="p-6 flex flex-col gap-5 overflow-y-auto flex-1">
              {/* Input Email */}
              <div className="flex flex-col gap-1.5">
                <label className=" text-[14px] font-semibold text-on-surface flex items-center justify-between" htmlFor="inviteEmail">
                  <span>
                    Địa chỉ Email nhân viên <span className="text-red-500">*</span>
                  </span>
                  <span className=" text-[11px] text-on-surface-muted">
                    Hệ thống gửi thư mời qua email
                  </span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                    mail
                  </span>
                  <input
                    className="w-full pl-9 pr-3 py-2 text-[14px]  rounded-lg bg-white border border-outline-border text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
                    id="inviteEmail"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Role Radio Group */}
              <div className="flex flex-col gap-1.5">
                <label className=" text-[14px] font-semibold text-on-surface">
                  Chọn vai trò truy cập <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-lg cursor-pointer transition-all ${
                      inviteRole === 'manager'
                        ? 'bg-surface-container-high ring-2 ring-primary'
                        : 'bg-white border border-outline-border hover:bg-surface-container-low'
                    }`}
                  >
                    <input
                      checked={inviteRole === 'manager'}
                      onChange={() => setInviteRole('manager')}
                      className="mt-1 h-4 w-4 text-primary focus:ring-primary accent-primary"
                      name="inviteRole"
                      type="radio"
                      value="manager"
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1">
                        <span className=" text-[14px] font-semibold text-primary">
                          Quản lý
                        </span>
                        <span className="px-1.5 py-0.2 bg-primary-container text-white text-[10px] font-semibold rounded">
                          Khuyên dùng
                        </span>
                      </div>
                      <span className=" text-[12px] text-on-surface-variant mt-0.5">
                        Xem & cấu hình các tính năng vận hành AI
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-lg cursor-pointer transition-all ${
                      inviteRole === 'staff'
                        ? 'bg-surface-container-high ring-2 ring-primary'
                        : 'bg-white border border-outline-border hover:bg-surface-container-low'
                    }`}
                  >
                    <input
                      checked={inviteRole === 'staff'}
                      onChange={() => setInviteRole('staff')}
                      className="mt-1 h-4 w-4 text-primary focus:ring-primary accent-primary"
                      name="inviteRole"
                      type="radio"
                      value="staff"
                    />
                    <div className="flex flex-col">
                      <span className=" text-[14px] font-semibold text-on-surface">
                        Nhân viên
                      </span>
                      <span className=" text-[12px] text-on-surface-variant mt-0.5">
                        Chỉ xem và thực thi các tác vụ được chỉ định
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Stores Allowed to Access */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className=" text-[14px] font-semibold text-on-surface">
                    Gian hàng được phép truy cập
                  </label>
                  <button
                    type="button"
                    onClick={() => setInviteStores({ shopee: true, tiktok: true, website: true })}
                    className=" text-[11px] text-primary font-medium cursor-pointer hover:underline"
                  >
                    Chọn tất cả
                  </button>
                </div>

                <div className="flex flex-col gap-2 bg-surface-container-low p-3 rounded-lg border border-outline-border">
                  <label className="flex items-center gap-3 p-2 rounded bg-white hover:bg-surface-container-high/40 cursor-pointer shadow-xs transition-colors">
                    <input
                      checked={inviteStores.shopee}
                      onChange={(e) => setInviteStores({ ...inviteStores, shopee: e.target.checked })}
                      className="h-4 w-4 rounded text-primary focus:ring-primary accent-primary"
                      type="checkbox"
                    />
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[18px] text-orange-600">storefront</span>
                      <span className=" text-[13px] font-medium text-on-surface">
                        Shopee • 22.11 Official
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-2 rounded bg-white hover:bg-surface-container-high/40 cursor-pointer shadow-xs transition-colors">
                    <input
                      checked={inviteStores.tiktok}
                      onChange={(e) => setInviteStores({ ...inviteStores, tiktok: e.target.checked })}
                      className="h-4 w-4 rounded text-primary focus:ring-primary accent-primary"
                      type="checkbox"
                    />
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[18px] text-on-surface">shopping_bag</span>
                      <span className=" text-[13px] font-medium text-on-surface">
                        TikTok Shop • 22.11 Fashion
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-2 rounded bg-white hover:bg-surface-container-high/40 cursor-pointer shadow-xs transition-colors">
                    <input
                      checked={inviteStores.website}
                      onChange={(e) => setInviteStores({ ...inviteStores, website: e.target.checked })}
                      className="h-4 w-4 rounded text-primary focus:ring-primary accent-primary"
                      type="checkbox"
                    />
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[18px] text-amber-600">language</span>
                      <span className=" text-[13px] font-medium text-on-surface">
                        Website • vuongquocbep.vn
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-outline-border">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="h-10 px-4 rounded-lg bg-white border border-outline-border hover:bg-surface-container-low text-on-surface  text-[14px] font-medium transition-colors cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="h-10 px-6 rounded-lg bg-primary-container text-white  text-[14px] font-semibold hover:bg-primary shadow-sm transition-all active:scale-98 flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span>Gửi lời mời</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
