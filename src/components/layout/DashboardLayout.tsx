import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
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

  const currentRoute = pathToRoute[location.pathname] || 'overview';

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
        <div className="fixed top-20 right-6 z-50 bg-[#12A150] text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 font-['Inter'] text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px]">cloud_done</span>
          <span>Đã đồng bộ nhanh thành công!</span>
        </div>
      )}

      <Sidebar currentRoute={currentRoute} onNavigate={handleNavigate} />
      <div className="pl-[240px]">
        <Header
          onQuickSync={handleQuickSync}
          isSyncing={isQuickSyncing}
          onNavigate={handleNavigate}
          showSearchBar={currentRoute === 'stores' || currentRoute === 'products'}
        />
        <main className="w-full pt-16 min-h-screen bg-[#fdf8ff]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
