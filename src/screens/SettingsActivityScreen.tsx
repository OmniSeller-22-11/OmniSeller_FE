import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { auditApi, type AuditLogResponseDto } from '../api/auditApi';
import { workspaceApi, type MembershipResponseDto } from '../api/workspaceApi';
import { useAuth } from '../hooks/useAuth';
import { Button, EmptyState, Skeleton } from '../components/ui';
import { SettingsShell } from '../components/settings/SettingsShell';
import { formatVnd } from '../utils/format';

const ACTIONS: Record<string, { label: string; icon: string }> = {
  login: { label: 'Đăng nhập', icon: 'login' },
  product: { label: 'Sản phẩm', icon: 'inventory_2' },
  price: { label: 'Giá bán', icon: 'sell' },
  permission: { label: 'Phân quyền', icon: 'admin_panel_settings' },
  plan: { label: 'Gói dịch vụ', icon: 'workspace_premium' },
};

const ROLE_LABEL: Record<string, string> = { owner: 'Chủ tài khoản', manager: 'Quản lý', staff: 'Nhân viên' };

function initials(name: string | null): string {
  if (!name) return '22';
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? `${words[words.length - 2][0]}${words[words.length - 1][0]}` : words[0].slice(0, 2)).toUpperCase();
}

function dayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (date.toDateString() === today.toDateString()) return 'Hôm nay';
  if (date.toDateString() === yesterday.toDateString()) return 'Hôm qua';
  return date.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}

function renderValue(key: string, value: unknown): string {
  if (typeof value === 'number' && /price|cost|amount|gia/i.test(key)) return formatVnd(value);
  if (typeof value === 'number') return new Intl.NumberFormat('vi-VN').format(value);
  if (typeof value === 'boolean') return value ? 'Bật' : 'Tắt';
  if (value === null || value === undefined || value === '') return 'Trống';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

const Diff: React.FC<{ before: Record<string, unknown> | null; after: Record<string, unknown> | null }> = ({ before, after }) => {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])).slice(0, 4);
  if (keys.length === 0) return null;
  return (
    <ul className="mt-2.5 flex flex-col gap-1.5">
      {keys.map((key) => (
        <li key={key} className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-brand-muted">{key}</span>
          <span className="h-6 px-2 rounded-[7px] bg-error-container/50 text-on-error-container line-through decoration-on-error-container/40 tabular-nums flex items-center">
            {renderValue(key, before?.[key])}
          </span>
          <span className="material-symbols-outlined text-[16px] text-brand-muted">arrow_forward</span>
          <span className="h-6 px-2 rounded-[7px] bg-success-container text-success font-semibold tabular-nums flex items-center">{renderValue(key, after?.[key])}</span>
        </li>
      ))}
    </ul>
  );
};

export const SettingsActivityScreen: React.FC = () => {
  const { workspace } = useAuth();
  const [logs, setLogs] = useState<AuditLogResponseDto[]>([]);
  const [members, setMembers] = useState<MembershipResponseDto[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [actionType, setActionType] = useState('');
  const [memberId, setMemberId] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    const handle = window.setTimeout(() => setKeyword(query.trim()), 350);
    return () => window.clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (!workspace) return;
    workspaceApi
      .getMembers(workspace.id)
      .then((res) => setMembers(res.data.data ?? []))
      .catch(() => setMembers([]));
  }, [workspace]);

  const fetchPage = useCallback(
    async (target: number) => {
      if (!workspace) return;
      const res = await auditApi.getActivityLog(workspace.id, {
        page: target,
        size: 30,
        keyword: keyword || undefined,
        actionType: actionType || undefined,
        membershipId: memberId || undefined,
      });
      const data = res.data.data;
      setLogs((current) => (target === 0 ? data.items ?? [] : [...current, ...(data.items ?? [])]));
      setPage(target);
      setTotalPages(data.totalPages ?? 0);
      setTotalItems(data.totalItems ?? 0);
    },
    [workspace, keyword, actionType, memberId],
  );

  useEffect(() => {
    setLoading(true);
    setFailed(false);
    fetchPage(0)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [fetchPage]);

  const groups = useMemo(() => {
    const map = new Map<string, AuditLogResponseDto[]>();
    logs.forEach((log) => {
      const label = dayLabel(new Date(log.createdAt));
      map.set(label, [...(map.get(label) ?? []), log]);
    });
    return Array.from(map.entries());
  }, [logs]);

  const filtered = Boolean(keyword || actionType || memberId);
  const selectClass =
    'h-10 pl-3.5 pr-9 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10 appearance-none bg-[length:18px] bg-[right_12px_center] bg-no-repeat cursor-pointer';
  const chevron = { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%235F574E'%3E%3Cpath d='M7 10l5 5 5-5z'/%3E%3C/svg%3E\")" };

  return (
    <SettingsShell description="Ai đã làm gì, lúc nào. Dùng khi cần kiểm tra lại một lần đổi giá, đổi quyền hay đổi gói.">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <label className="relative flex-1 lg:max-w-[360px]">
          <span className="sr-only">Tìm trong nhật ký</span>
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted text-[20px]">search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo mô tả, ví dụ: giá áo thun"
            className="w-full h-10 pl-11 pr-4 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10"
          />
        </label>
        <div className="flex gap-2.5">
          <label className="sr-only" htmlFor="activity-type">
            Loại thao tác
          </label>
          <select id="activity-type" value={actionType} onChange={(event) => setActionType(event.target.value)} className={selectClass} style={chevron}>
            <option value="">Mọi thao tác</option>
            {Object.entries(ACTIONS).map(([key, value]) => (
              <option key={key} value={key}>
                {value.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="activity-member">
            Người thực hiện
          </label>
          <select id="activity-member" value={memberId} onChange={(event) => setMemberId(event.target.value)} className={selectClass} style={chevron}>
            <option value="">Mọi người</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.userName || member.email}
              </option>
            ))}
          </select>
        </div>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActionType('');
              setMemberId('');
            }}
            className="self-start lg:self-auto h-10 px-3 text-[14px] font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer"
          >
            Xóa bộ lọc
          </button>
        )}
        {!loading && totalItems > 0 && <span className="lg:ml-auto text-[13px] text-brand-muted">{new Intl.NumberFormat('vi-VN').format(totalItems)} thao tác</span>}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[76px] rounded-[18px]" />
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState icon="cloud_off" title="Chưa tải được nhật ký" description="Kiểm tra kết nối mạng rồi tải lại." action={<Button onClick={() => void fetchPage(0)}>Tải lại</Button>} />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="history"
            title={filtered ? 'Không có thao tác nào khớp bộ lọc' : 'Chưa có thao tác nào'}
            description={filtered ? 'Thử bỏ bớt điều kiện lọc.' : 'Mỗi lần đăng nhập, đổi giá, đổi quyền hay đổi gói sẽ được ghi lại ở đây.'}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map(([label, items]) => (
            <section key={label}>
              <h2 className="text-[13px] font-semibold text-brand-muted first-letter:uppercase">{label}</h2>
              <ol className="mt-2 rounded-[20px] bg-white border border-brand-line divide-y divide-brand-line">
                {items.map((log) => {
                  const action = ACTIONS[log.actionType] ?? { label: log.actionType, icon: 'bolt' };
                  const open = expanded === log.id;
                  const hasDiff = Boolean(log.beforeValue || log.afterValue);
                  return (
                    <li key={log.id}>
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : log.id)}
                        aria-expanded={open}
                        className="w-full flex items-start gap-3.5 px-4 sm:px-5 py-4 text-left hover:bg-brand-paper/60 cursor-pointer"
                      >
                        <span className="w-10 h-10 shrink-0 rounded-full bg-brand-sand text-brand-ink text-[13px] font-bold flex items-center justify-center">{initials(log.memberName)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] text-brand-ink">
                            <span className="font-semibold">{log.memberName ?? 'Hệ thống 22.11'}</span>{' '}
                            {log.memberRole && <span className="text-brand-muted">· {ROLE_LABEL[log.memberRole] ?? log.memberRole}</span>}
                          </span>
                          <span className="block mt-0.5 text-[14px] text-brand-ink/85">{log.description}</span>
                          {hasDiff && <Diff before={log.beforeValue} after={log.afterValue} />}
                          {open && (
                            <span className="mt-2.5 block text-[12px] text-brand-muted">
                              {new Date(log.createdAt).toLocaleString('vi-VN')}
                              {log.ipAddress ? ` · IP ${log.ipAddress}` : ''} · Mã #{log.id}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 flex flex-col items-end gap-1.5">
                          <span className="text-[13px] text-brand-muted tabular-nums">{new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span className="hidden sm:inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-brand-paper text-[12px] font-medium text-brand-ink">
                            <span className="material-symbols-outlined text-[15px] text-brand-muted">{action.icon}</span>
                            {action.label}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {page + 1 < totalPages && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                isLoading={loadingMore}
                onClick={async () => {
                  setLoadingMore(true);
                  try {
                    await fetchPage(page + 1);
                  } finally {
                    setLoadingMore(false);
                  }
                }}
              >
                Xem thêm
              </Button>
            </div>
          )}
        </div>
      )}
    </SettingsShell>
  );
};
