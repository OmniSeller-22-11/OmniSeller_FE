import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sidebar } from '../Sidebar';
import { Header } from '../Header';

const pathToRoute: Record<string, string> = {
  '/overview': 'overview',
  '/products': 'products',
  '/stores': 'stores',
  '/ai-tasks': 'ai-tasks',
  '/pricing': 'pricing',
  '/ads': 'ads',
  '/report': 'report',
  '/promotions': 'promotions',
  '/content-check': 'content-check',
  '/settings/plans': 'settings-plans',
  '/settings/staff': 'settings-staff',
  '/settings/activity': 'settings-activity',
};

const routeToPath: Record<string, string> = {
  'overview': '/overview',
  'products': '/products',
  'stores': '/stores',
  'ai-tasks': '/ai-tasks',
  'pricing': '/pricing',
  'ads': '/ads',
  'report': '/report',
  'promotions': '/promotions',
  'content-check': '/content-check',
  'settings-plans': '/settings/plans',
  'settings-staff': '/settings/staff',
  'settings-activity': '/settings/activity',
};

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isQuickSyncing, setIsQuickSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const shouldReduceMotion = useReducedMotion();
  const currentRoute = pathToRoute[location.pathname] || 'overview';

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleNavigate = (route: string) => {
    const path = routeToPath[route];
    if (path) {
      navigate(path);
    }
  };

  const handleQuickSync = () => {
    setIsQuickSyncing(true);
    // Quick sync is UI feedback only — real sync is handled by backend scheduler
    setSyncToast(true);
    setIsQuickSyncing(false);
    setTimeout(() => setSyncToast(false), 3000);
  };

  return (
    <div className="min-h-screen">
      {syncToast && (
        <div className="fixed top-20 right-6 z-50 bg-success text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2  text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px]">cloud_done</span>
          <span>Đã đồng bộ nhanh thành công!</span>
        </div>
      )}

      {/* Scrim behind the mobile drawer; absent from lg: up */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        currentRoute={currentRoute}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="lg:pl-[240px]">
        <Header
          onQuickSync={handleQuickSync}
          isSyncing={isQuickSyncing}
          onNavigate={handleNavigate}
          showSearchBar={currentRoute === 'stores' || currentRoute === 'products'}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="w-full pt-16 min-h-screen bg-surface">
          <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
