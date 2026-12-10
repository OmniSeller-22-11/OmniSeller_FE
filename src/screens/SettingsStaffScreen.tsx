import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { workspaceApi, type MembershipResponseDto, type PermissionSetDto } from '../api/workspaceApi';
import { billingApi, type PlanResponse } from '../api/billingApi';
import { useAuth } from '../hooks/useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, ConfirmDialog, EmptyState, Field, Modal, Skeleton, fieldClass } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { SettingsShell } from '../components/settings/SettingsShell';
import { ChannelMark } from '../components/shared/ChannelMark';
import { formatRelativeTime } from '../utils/format';

type ModuleKey = keyof PermissionSetDto;

const MODULES: Array<{ key: ModuleKey; api: string; label: string; view: string; edit: string }> = [
  { key: 'products', api: 'product', label: 'Sản phẩm', view: 'Xem danh sách, mô tả, tồn kho', edit: 'Sửa mô tả, tồn kho, kiểm tra nội dung' },
  { key: 'pricing', api: 'price', label: 'Giá và lợi nhuận', view: 'Xem giá bán, giá vốn, lãi', edit: 'Sửa giá bán, giá vốn, chi phí' },
  { key: 'ads', api: 'ads', label: 'Quảng cáo', view: 'Xem chiến dịch và ROAS', edit: 'Tạo, sửa chiến dịch, nhập báo cáo ads' },
  { key: 'promotions', api: 'promotion', label: 'Khuyến mãi', view: 'Xem chương trình và lãi sau giảm', edit: 'Tạo, sửa chương trình' },
  { key: 'reports', api: 'report', label: 'Báo cáo', view: 'Xem doanh thu, lãi, đơn hàng', edit: 'Không có thao tác sửa' },
  { key: 'stores', api: 'shop', label: 'Gian hàng', view: 'Xem trạng thái đồng bộ', edit: 'Kết nối, đồng bộ, ngắt kết nối' },
  { key: 'aiTasks', api: 'task_ai', label: 'Trợ lý AI', view: 'Xem việc AI nhắc', edit: 'Hỏi AI, dùng lượt của workspace' },
  { key: 'settings', api: 'settings', label: 'Cài đặt', view: 'Xem gói và nhân viên', edit: 'Đổi gói, mời và phân quyền' },
];

const ROLE: Record<string, { label: string; className: string }> = {
  owner: { label: 'Chủ tài khoản', className: 'bg-brand-ink text-brand-paper' },
  manager: { label: 'Quản lý', className: 'bg-brand-sand text-brand-ink' },
  staff: { label: 'Nhân viên', className: 'bg-white border border-brand-line text-brand-ink' },
};

const PRESETS: Record<'manager' | 'staff', PermissionSetDto> = {
  manager: {
    products: { view: true, edit: true },
    pricing: { view: true, edit: true },
    ads: { view: true, edit: true },
    promotions: { view: true, edit: true },
    reports: { view: true, edit: false },
    stores: { view: true, edit: true },
    aiTasks: { view: true, edit: true },
    settings: { view: true, edit: false },
  },
  staff: {
    products: { view: true, edit: true },
    pricing: { view: true, edit: false },
    ads: { view: true, edit: false },
    promotions: { view: true, edit: false },
    reports: { view: true, edit: false },
    stores: { view: true, edit: false },
    aiTasks: { view: true, edit: true },
    settings: { view: false, edit: false },
  },
};

function formatDay(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

const Toggle: React.FC<{ checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative w-11 h-6 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${checked ? 'bg-brand-ink' : 'bg-brand-line'}`}
  >
    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
  </button>
);

export const SettingsStaffScreen: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const { workspace, user } = useAuth();
  const { toast } = useToast();
  const { shops, subscription } = useWorkspaceSignals();
  const [members, setMembers] = useState<MembershipResponseDto[]>([]);
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<MembershipResponseDto | null>(null);
  const [draft, setDraft] = useState<PermissionSetDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<MembershipResponseDto | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'staff'>('staff');
  const [inviteShops, setInviteShops] = useState<string[]>([]);
  const [inviteSubmitted, setInviteSubmitted] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteResult, setInviteResult] = useState<{ emailSent: boolean; expiresAt: string | null } | null>(null);
  const [draftRole, setDraftRole] = useState<'manager' | 'staff'>('staff');
  const [draftShops, setDraftShops] = useState<string[]>([]);
  const [draftAllShops, setDraftAllShops] = useState(true);

  const load = useCallback(() => {
    if (!workspace) return;
    setLoading(true);
    workspaceApi
      .getMembers(workspace.id)
      .then((res) => setMembers(res.data.data ?? []))
      .catch(() => toast('error', 'Chưa tải được danh sách nhân viên.'))
      .finally(() => setLoading(false));
  }, [workspace, toast]);

  useEffect(() => {
    load();
    billingApi
      .getAllPlans()
      .then((res) => setPlans(res.data.data ?? []))
      .catch(() => setPlans([]));
  }, [load]);

  const plan = plans.find((item) => item.code === subscription?.planCode) ?? null;
  const seatLimit = plan && plan.maxStaff > 0 ? plan.maxStaff : null;
  const seatsFull = seatLimit !== null && members.length >= seatLimit;
  const isOwner = members.some((member) => member.role === 'owner' && member.email.toLowerCase() === (user?.email ?? '').toLowerCase());
  const sorted = useMemo(() => [...members].sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : a.userName.localeCompare(b.userName, 'vi'))), [members]);

  const openEditor = (member: MembershipResponseDto) => {
    setEditing(member);
    setDraft(JSON.parse(JSON.stringify(member.permissions)) as PermissionSetDto);
    setDraftRole(member.role === 'manager' ? 'manager' : 'staff');
    setDraftAllShops(member.allShops);
    setDraftShops(member.shopAccess.map((access) => access.shopId));
  };

  const writeClipboard = async (link: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(link);
      return true;
    } catch {
      return false;
    }
  };

  const copyLink = async (link: string) => {
    if (await writeClipboard(link)) toast('success', 'Đã sao chép link mời.');
    else toast('info', 'Trình duyệt chặn sao chép, hãy chọn link và sao chép thủ công.');
  };

  const resend = async (member: MembershipResponseDto) => {
    if (!workspace) return;
    try {
      const res = await workspaceApi.resendInvite(workspace.id, member.id);
      const link = res.data.data.inviteUrl;
      const copied = link ? await writeClipboard(link) : false;
      if (res.data.data.inviteEmailSent) {
        toast('success', `Đã gửi lại email mời tới ${member.email}.${copied ? ' Link mới cũng đã được sao chép.' : ''}`);
      } else {
        toast('warning', copied ? 'Chưa gửi được email. Link mới đã được sao chép, hãy gửi cho nhân viên.' : 'Chưa gửi được email. Mở lại lời mời để lấy link mới.');
      }
      load();
    } catch {
      toast('error', 'Chưa gửi lại được lời mời. Thử lại sau ít phút.');
    }
  };

  const setPermission = (key: ModuleKey, field: 'view' | 'edit', value: boolean) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, [key]: { ...current[key], [field]: value } };
      if (field === 'edit' && value) next[key].view = true;
      if (field === 'view' && !value) next[key].edit = false;
      return next;
    });
  };

  const savePermissions = async () => {
    if (!workspace || !editing || !draft) return;
    setSaving(true);
    try {
      await workspaceApi.updatePermissions(workspace.id, editing.id, {
        permissions: MODULES.map((module) => ({ module: module.api, canView: draft[module.key].view, canEdit: draft[module.key].edit })),
        role: draftRole,
        allShops: draftAllShops,
        shopIds: draftAllShops ? [] : draftShops,
      });
      toast('success', `Đã lưu quyền cho ${editing.userName}.`);
      setEditing(null);
      load();
    } catch {
      toast('error', 'Chưa lưu được quyền. Thử lại sau ít phút.');
    } finally {
      setSaving(false);
    }
  };

  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())
    ? 'Nhập email hợp lệ, ví dụ: ten@gmail.com'
    : members.some((member) => member.email.toLowerCase() === inviteEmail.trim().toLowerCase())
      ? 'Email này đã có trong workspace.'
      : null;

  const submitInvite = async () => {
    setInviteSubmitted(true);
    if (emailError || !workspace) return;
    setInviting(true);
    try {
      const allShops = inviteShops.length === shops.length;
      const res = await workspaceApi.inviteMember(workspace.id, { email: inviteEmail.trim(), role: inviteRole, shopIds: allShops ? [] : inviteShops });
      setInviteLink(res.data.data.inviteUrl);
      setInviteResult({ emailSent: Boolean(res.data.data.inviteEmailSent), expiresAt: res.data.data.inviteExpiresAt });
      load();
    } catch {
      toast('error', 'Chưa gửi được lời mời. Kiểm tra số chỗ trong gói hoặc thử lại.');
    } finally {
      setInviting(false);
    }
  };

  const removeMember = async () => {
    if (!workspace || !removeTarget) return;
    try {
      await workspaceApi.removeMember(workspace.id, removeTarget.id);
      toast('success', `Đã gỡ ${removeTarget.userName} khỏi workspace.`);
      setRemoveTarget(null);
      setEditing(null);
      load();
    } catch {
      toast('error', 'Chưa gỡ được nhân viên. Thử lại sau ít phút.');
    }
  };

  return (
    <SettingsShell
      description="Mời người cùng bán và chọn mỗi người được xem, được sửa phần nào."
      actions={
        isOwner && (
          <Button
            onClick={() => {
              setInviteEmail('');
              setInviteRole('staff');
              setInviteShops(shops.map((shop) => shop.id));
              setInviteSubmitted(false);
              setInviteLink(null);
              setInviteResult(null);
              setInviteOpen(true);
            }}
            leftIcon={<span className="material-symbols-outlined text-[19px]">person_add</span>}
          >
            Mời nhân viên
          </Button>
        )
      }
    >
      {seatLimit !== null && !loading && (
        <p className="text-[14px] text-brand-muted">
          Đang dùng <span className="font-semibold text-brand-ink tabular-nums">{members.length}/{seatLimit}</span> tài khoản của gói {plan?.name}.
          {seatsFull && ' Nâng gói để mời thêm người.'}
        </p>
      )}

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[88px] rounded-[20px]" />
          ))}
        </div>
      ) : members.length <= 1 ? (
        <>
          {sorted.map((member) => (
            <div key={member.id} className="rounded-[20px] bg-white border border-brand-line p-4 flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-full bg-brand-ink text-brand-paper text-[14px] font-bold flex items-center justify-center">{member.avatarInitials}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-brand-ink">{member.userName}</p>
                <p className="text-[13px] text-brand-muted truncate">{member.email}</p>
              </div>
              <span className={`h-7 px-3 rounded-full text-[12px] font-semibold flex items-center ${ROLE[member.role]?.className ?? ROLE.staff.className}`}>{ROLE[member.role]?.label ?? member.role}</span>
            </div>
          ))}
          <div className="rounded-[22px] bg-white border border-brand-line">
            <EmptyState
              icon="group_add"
              title="Bạn đang bán một mình"
              description="Mời người đóng gói, trực chat hay chạy quảng cáo. Mỗi người chỉ thấy đúng phần bạn cho phép."
            />
          </div>
        </>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((member) => {
            const role = ROLE[member.role] ?? ROLE.staff;
            const pending = member.status === 'invited';
            const editable = isOwner && member.role !== 'owner';
            return (
              <li key={member.id} className="rounded-[20px] bg-white border border-brand-line p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="flex items-center gap-3.5 lg:w-[34%] min-w-0">
                  <span className={`w-11 h-11 shrink-0 rounded-full text-[14px] font-bold flex items-center justify-center ${pending ? 'border-2 border-dashed border-brand-line text-brand-muted' : 'bg-brand-ink text-brand-paper'}`}>
                    {member.avatarInitials || member.email.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-brand-ink truncate">{pending ? member.email : member.userName}</p>
                    <p className="text-[13px] text-brand-muted truncate">{pending ? 'Chờ nhận lời mời' : member.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                  <span className={`h-7 px-3 rounded-full text-[12px] font-semibold flex items-center ${role.className}`}>{role.label}</span>
                  {member.role === 'owner' ? (
                    <span className="text-[13px] text-brand-muted">Toàn quyền mọi gian hàng</span>
                  ) : member.allShops ? (
                    <span className="text-[13px] text-brand-muted">Mọi gian hàng</span>
                  ) : member.shopAccess.length === 0 ? (
                    <span className="text-[13px] text-brand-accent">Chưa được giao gian hàng nào</span>
                  ) : (
                    member.shopAccess.map((access) => (
                      <span key={access.shopId} className="inline-flex items-center gap-1.5 h-7 pl-0.5 pr-2.5 rounded-full border border-brand-line text-[12px] text-brand-ink">
                        <ChannelMark channel={access.channel} size="sm" />
                        <span className="truncate max-w-[160px]">{access.shopName}</span>
                      </span>
                    ))
                  )}
                </div>
                <div className="flex items-center gap-3 lg:justify-end lg:w-[260px] shrink-0">
                  <span className="text-[13px] text-brand-muted flex-1 lg:flex-none lg:text-right">
                    {pending
                      ? member.inviteExpiresAt && new Date(member.inviteExpiresAt).getTime() < Date.now()
                        ? 'Lời mời đã hết hạn'
                        : `Lời mời hết hạn ${formatDay(member.inviteExpiresAt)}`
                      : member.lastActiveAt ? `Hoạt động ${formatRelativeTime(member.lastActiveAt).toLowerCase()}` : 'Chưa đăng nhập'}
                  </span>
                  {editable && pending && (
                    <Button variant="ghost" size="sm" onClick={() => resend(member)}>
                      Gửi lại lời mời
                    </Button>
                  )}
                  {editable && (
                    <Button variant="outline" size="sm" onClick={() => openEditor(member)}>
                      Phân quyền
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AnimatePresence>
        {editing && draft && (
          <div className="fixed inset-0 z-[70]">
            <motion.button
              type="button"
              aria-label="Đóng"
              onClick={() => !saving && setEditing(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-brand-ink/40 backdrop-blur-[2px] cursor-default"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`Phân quyền cho ${editing.userName}`}
              initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 40 }}
              className="absolute top-0 right-0 h-full w-[460px] max-w-full bg-brand-paper flex flex-col shadow-[-30px_0_60px_-30px_rgba(20,20,20,0.5)]"
            >
              <header className="px-6 pt-6 pb-5 bg-white border-b border-brand-line flex items-start gap-3.5">
                <span className="w-12 h-12 shrink-0 rounded-full bg-brand-ink text-brand-paper text-[15px] font-bold flex items-center justify-center">{editing.avatarInitials}</span>
                <div className="flex-1 min-w-0">
                  <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-brand-ink">{editing.userName}</h2>
                  <p className="text-[13px] text-brand-muted truncate">{editing.email}</p>
                </div>
                <button type="button" onClick={() => setEditing(null)} aria-label="Đóng" className="w-9 h-9 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-sand cursor-pointer">
                  <span className="material-symbols-outlined text-[21px]">close</span>
                </button>
              </header>
              <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
                <fieldset>
                  <legend className="text-[14px] font-medium text-brand-ink">Vai trò</legend>
                  <div className="mt-2 flex gap-2">
                    {(['manager', 'staff'] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        aria-pressed={draftRole === role}
                        onClick={() => {
                          setDraftRole(role);
                          setDraft(JSON.parse(JSON.stringify(PRESETS[role])) as PermissionSetDto);
                        }}
                        className={`h-9 px-4 rounded-full border text-[13px] font-semibold cursor-pointer ${draftRole === role ? 'border-brand-ink bg-brand-ink text-brand-paper' : 'border-brand-line bg-white text-brand-ink hover:border-brand-ink/40'}`}
                      >
                        {ROLE[role].label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[12px] text-brand-muted">Đổi vai trò sẽ áp mẫu quyền của vai trò đó, bạn vẫn chỉnh lại được bên dưới.</p>
                </fieldset>
                <fieldset className="rounded-[18px] bg-white border border-brand-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <legend className="text-[15px] font-semibold text-brand-ink">Mọi gian hàng</legend>
                    <Toggle checked={draftAllShops} onChange={setDraftAllShops} label="Cho làm việc với mọi gian hàng" />
                  </div>
                  <p className="mt-1 text-[13px] text-brand-muted">
                    {draftAllShops ? 'Gồm cả gian hàng kết nối sau này.' : 'Chỉ thấy đơn, quảng cáo, khuyến mãi và báo cáo của gian hàng được chọn.'}
                  </p>
                  {!draftAllShops && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {shops.map((shop) => {
                        const checked = draftShops.includes(shop.id);
                        return (
                          <label key={shop.id} className={`flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border cursor-pointer text-[13px] font-medium ${checked ? 'border-brand-ink text-brand-ink' : 'border-brand-line text-brand-muted'}`}>
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={checked}
                              onChange={() => setDraftShops((current) => (checked ? current.filter((value) => value !== shop.id) : [...current, shop.id]))}
                            />
                            <ChannelMark channel={shop.channel} size="sm" />
                            {shop.shopName}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
                <ul className="rounded-[18px] bg-white border border-brand-line divide-y divide-brand-line">
                  {MODULES.map((module) => (
                    <li key={module.key} className="p-4">
                      <p className="text-[15px] font-semibold text-brand-ink">{module.label}</p>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="text-[13px] text-brand-muted">
                          <span className="font-medium text-brand-ink">Xem</span> · {module.view}
                        </span>
                        <Toggle checked={draft[module.key].view} onChange={(value) => setPermission(module.key, 'view', value)} label={`Cho xem ${module.label}`} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <span className="text-[13px] text-brand-muted">
                          <span className="font-medium text-brand-ink">Sửa</span> · {module.edit}
                        </span>
                        <Toggle checked={draft[module.key].edit} onChange={(value) => setPermission(module.key, 'edit', value)} label={`Cho sửa ${module.label}`} />
                      </div>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => setRemoveTarget(editing)} className="self-start inline-flex items-center gap-1.5 text-[14px] font-semibold text-error hover:underline cursor-pointer">
                  <span className="material-symbols-outlined text-[19px]">person_remove</span>
                  Gỡ khỏi workspace
                </button>
              </div>
              <footer className="px-6 py-4 bg-white border-t border-brand-line flex gap-2">
                <Button variant="ghost" className="flex-1" onClick={() => setEditing(null)} disabled={saving}>
                  Hủy
                </Button>
                <Button className="flex-1" onClick={savePermissions} isLoading={saving} disabled={!draftAllShops && draftShops.length === 0}>
                  Lưu quyền
                </Button>
              </footer>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <Modal
        open={inviteOpen}
        onClose={() => !inviting && setInviteOpen(false)}
        title={inviteLink ? (inviteResult?.emailSent ? 'Đã gửi email mời' : 'Gửi link mời') : 'Mời nhân viên'}
        size="md"
        footer={
          inviteLink ? (
            <>
              <Button variant="ghost" onClick={() => setInviteOpen(false)}>
                Xong
              </Button>
              <Button onClick={() => copyLink(inviteLink)} leftIcon={<span className="material-symbols-outlined text-[18px]">content_copy</span>}>
                Sao chép link
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setInviteOpen(false)} disabled={inviting}>
                Hủy
              </Button>
              <Button onClick={submitInvite} isLoading={inviting} disabled={seatsFull || (shops.length > 0 && inviteShops.length === 0)}>
                Gửi lời mời
              </Button>
            </>
          )
        }
      >
        {inviteLink ? (
          <div className="flex flex-col gap-3">
            {inviteResult?.emailSent ? (
              <p className="text-[14px] text-brand-ink">
                Đã gửi email mời tới <span className="font-semibold">{inviteEmail.trim()}</span>. Nếu họ không thấy email, nhắc kiểm tra mục Spam hoặc gửi link dưới đây qua Zalo.
              </p>
            ) : (
              <p className="text-[14px] text-brand-ink">
                Chưa gửi được email tự động. Gửi link này cho <span className="font-semibold">{inviteEmail.trim()}</span> qua Zalo hoặc email.
              </p>
            )}
            <p className="text-[13px] text-brand-muted">
              Link chỉ dùng được một lần{inviteResult?.expiresAt ? `, hết hạn lúc ${new Date(inviteResult.expiresAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}` : ''}.
            </p>
            <input readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} aria-label="Link mời" className={fieldClass(false, 'h-11 px-3.5 text-[13px]')} />
          </div>
        ) : (
        <div className="flex flex-col gap-5">
          {seatsFull && <p className="rounded-[14px] bg-warning-container px-4 py-3 text-[13px] text-brand-ink">Gói hiện tại đã đủ {seatLimit} tài khoản. Nâng gói trong tab Gói dịch vụ để mời thêm.</p>}
          <Field label="Email" error={inviteSubmitted ? emailError : null} hint="22.11 gửi email kèm link mời, bạn cũng nhận link để gửi qua Zalo. Họ đặt mật khẩu và vào thẳng workspace.">
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="email"
                autoComplete="off"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="ten@gmail.com"
                className={fieldClass(invalid, 'h-11 px-3.5')}
              />
            )}
          </Field>
          <fieldset>
            <legend className="text-[14px] font-medium text-brand-ink mb-2">Vai trò</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['staff', 'manager'] as const).map((role) => (
                <label
                  key={role}
                  className={`rounded-[16px] border p-3.5 cursor-pointer ${inviteRole === role ? 'border-brand-ink ring-4 ring-brand-ink/8 bg-white' : 'border-brand-line bg-white hover:border-brand-ink/30'}`}
                >
                  <input type="radio" name="invite-role" className="sr-only" checked={inviteRole === role} onChange={() => setInviteRole(role)} />
                  <span className="block text-[14px] font-semibold text-brand-ink">{ROLE[role].label}</span>
                  <span className="block text-[12px] text-brand-muted">
                    {role === 'manager' ? 'Sửa giá, quảng cáo, khuyến mãi, gian hàng. Không đổi gói.' : 'Sửa sản phẩm, dùng AI. Chỉ xem giá, quảng cáo, báo cáo.'}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[14px] font-medium text-brand-ink mb-2">Được làm việc với gian hàng</legend>
            {shops.length > 0 && <p className="-mt-1 mb-2 text-[12px] text-brand-muted">Chọn hết nghĩa là mọi gian hàng, kể cả gian hàng thêm sau.</p>}
            {shops.length === 0 ? (
              <p className="text-[14px] text-brand-muted">Chưa có gian hàng nào. Bạn có thể giao gian hàng sau.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {shops.map((shop) => {
                  const checked = inviteShops.includes(shop.id);
                  return (
                    <label key={shop.id} className={`flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-full border cursor-pointer text-[13px] font-medium ${checked ? 'border-brand-ink text-brand-ink bg-white' : 'border-brand-line text-brand-muted bg-white'}`}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() => setInviteShops((current) => (checked ? current.filter((value) => value !== shop.id) : [...current, shop.id]))}
                      />
                      <ChannelMark channel={shop.channel} size="sm" />
                      {shop.shopName}
                      {checked && <span className="material-symbols-outlined text-[17px]">check</span>}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        </div>
        )}
      </Modal>

      <ConfirmDialog
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        title={`Gỡ ${removeTarget?.userName ?? ''} khỏi workspace?`}
        description="Người này sẽ không đăng nhập vào workspace được nữa. Lịch sử thao tác của họ vẫn được giữ trong nhật ký."
        confirmLabel="Gỡ khỏi workspace"
        tone="danger"
        onConfirm={removeMember}
      />
    </SettingsShell>
  );
};
