import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sidebar } from '../Sidebar';
import { Header } from '../Header';
import { CommandPalette, type PaletteAction } from './CommandPalette';
import { initialsOf, routeForPath } from './navigation';
import { useAuth } from '../../hooks/useAuth';
import { useWorkspaces } from '../../hooks/useWorkspaces';
import { useToast } from '../ui/Toast';
import { WorkspaceSignalsProvider, useWorkspaceSignals } from '../../contexts/WorkspaceSignalsContext';
import { AiAssistantProvider, useAiAssistant } from '../../contexts/AiAssistantContext';
import { AiSidePanel } from '../ai/AiSidePanel';
import { AskAiFloatingButton } from '../ai/AskAiFloatingButton';
import { BillingNotice } from '../billing/BillingNotice';

function formatClock(date: Date): string {
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

const DashboardShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { user, workspace, logout, switchWorkspace } = useAuth();
  const workspaces = useWorkspaces();
  const { toast } = useToast();
  const { shops, openReminders, subscription, aiUsage, syncing, lastSyncRequestedAt, quickSync } = useWorkspaceSignals();
  const assistant = useAiAssistant();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const current = routeForPath(location.pathname);
  const isProductEdit = /^\/products\/[^/]+\/edit$/.test(location.pathname);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.title = `${current.label} · 22.11 Creative`;
  }, [current.label]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const go = useCallback((path: string) => navigate(path), [navigate]);

  const handleQuickSync = useCallback(async () => {
    if (shops.length === 0) {
      toast('info', 'Chưa có gian hàng nào để đồng bộ. Kết nối Shopee, TikTok Shop hoặc website trước nhé.');
      navigate('/stores');
      return;
    }
    const result = await quickSync();
    if (result.requested === 0) {
      toast('warning', 'Các gian hàng đều đã hết hạn kết nối. Kết nối lại trong trang Gian hàng để đồng bộ.');
      return;
    }
    if (result.unsent === result.requested) {
      toast('error', 'Không gửi được yêu cầu đồng bộ. Kiểm tra kết nối mạng rồi thử lại.');
      return;
    }
    if (result.failed > 0) {
      const done = result.completed > 0 ? `Đã đồng bộ ${result.completed}/${result.requested} gian hàng. ` : '';
      toast('warning', `${done}${result.failed} gian hàng chưa đồng bộ được: ${result.failureMessage ?? 'sàn chưa trả dữ liệu'}. Trong lúc chờ, dùng Nhập file ở trang Gian hàng.`);
      return;
    }
    if (result.pending > 0 || result.unsent > 0) {
      toast('info', `Đã đồng bộ ${result.completed}/${result.requested} gian hàng. Số còn lại vẫn đang chạy, kết quả có trong Nhật ký ở trang Gian hàng.`);
      return;
    }
    toast('success', `Đã đồng bộ ${result.completed} gian hàng.`);
  }, [shops.length, quickSync, toast, navigate]);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  const paletteActions = useMemo<PaletteAction[]>(
    () => [
      { id: 'ask-ai', label: 'Hỏi Trợ lý AI', hint: 'Ctrl J, dùng đoạn đang bôi đen', icon: 'auto_awesome', run: () => assistant.openAssistant(true) },
      { id: 'sync', label: 'Đồng bộ tất cả gian hàng', hint: 'Lấy đơn và tồn kho mới', icon: 'sync', run: () => void handleQuickSync() },
      { id: 'connect', label: 'Kết nối gian hàng mới', hint: 'Shopee, TikTok Shop, website', icon: 'add_link', run: () => go('/stores') },
      { id: 'reminders', label: 'Xem việc AI nhắc', hint: `${openReminders.length} việc đang mở`, icon: 'notifications', run: () => go('/ai-tasks') },
      { id: 'profit', label: 'Tính lợi nhuận một sản phẩm', hint: 'Phí sàn, giá vốn, quảng cáo', icon: 'calculate', run: () => go('/pricing') },
      { id: 'logout', label: 'Đăng xuất', hint: user?.email ?? '', icon: 'logout', run: () => void handleLogout() },
    ],
    [handleQuickSync, handleLogout, go, openReminders.length, user?.email, assistant],
  );

  const userName = user?.name || 'Người dùng';
  const syncHint = lastSyncRequestedAt
    ? `Đã gửi yêu cầu đồng bộ lúc ${formatClock(lastSyncRequestedAt)}`
    : shops.length > 0
      ? `Đồng bộ ${shops.length} gian hàng`
      : 'Chưa kết nối gian hàng';

  return (
    <div className="min-h-dvh bg-brand-paper">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setSidebarOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-brand-ink/50 backdrop-blur-[1px] lg:hidden cursor-default"
          />
        )}
      </AnimatePresence>

      <Sidebar
        currentRoute={current.route}
        onNavigate={go}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        workspaceName={workspace?.name ?? ''}
        planName={subscription?.planName ?? workspace?.planName ?? ''}
        aiUsed={aiUsage ? aiUsage.used : null}
        aiQuota={aiUsage ? aiUsage.quota : null}
        reminderCount={openReminders.length}
        showAdmin={user?.platformAdmin === true}
      />

      <div className={`lg:pl-[264px] transition-[padding] duration-200 ${assistant.open ? 'xl:pr-[420px]' : ''}`}>
        <Header
          workspaceName={workspace?.name ?? ''}
          pageLabel={current.label}
          subPageLabel={isProductEdit ? 'Chỉnh sửa' : undefined}
          onParentClick={() => go('/products')}
          onMenuClick={() => setSidebarOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onQuickSync={() => void handleQuickSync()}
          syncing={syncing}
          syncHint={syncHint}
          reminders={openReminders}
          onOpenReminders={() => go('/ai-tasks')}
          userName={userName}
          userEmail={user?.email ?? ''}
          userInitials={initialsOf(userName)}
          onNavigate={go}
          onLogout={() => void handleLogout()}
          workspaces={workspaces}
          currentWorkspaceId={workspace?.id}
          onSwitchWorkspace={(workspaceId) => {
            switchWorkspace(workspaceId)
              .then(() => {
                toast('success', 'Đã chuyển workspace.');
                navigate('/overview');
              })
              .catch(() => toast('error', 'Chưa chuyển được workspace. Thử lại sau ít phút.'));
          }}
        />
        <main id="main" className="w-full pt-16 min-h-dvh">
          {location.pathname !== '/settings/plans' && <BillingNotice subscription={subscription} onOpenPlans={() => go('/settings/plans')} />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {assistant.liveSelection && <AskAiFloatingButton selection={assistant.liveSelection} onAsk={() => assistant.openAssistant(true)} />}

      <AnimatePresence>
        {assistant.open && (
          <motion.div
            key="ai-panel"
            initial={reduceMotion ? { opacity: 0 } : { x: 24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { x: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-16 right-0 bottom-0 z-40 w-full sm:w-[420px]"
          >
            <AiSidePanel />
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={go} actions={paletteActions} />
    </div>
  );
};

export const DashboardLayout: React.FC = () => (
  <WorkspaceSignalsProvider>
    <AiAssistantProvider>
      <DashboardShell />
    </AiAssistantProvider>
  </WorkspaceSignalsProvider>
);
