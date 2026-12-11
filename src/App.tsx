import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';

import { RegisterScreen } from './screens/RegisterScreen';
import { LoginScreen } from './screens/LoginScreen';
import { LandingScreen } from './screens/LandingScreen';
import { OnboardingPlanScreen } from './screens/OnboardingPlanScreen';
import { OnboardingConnectScreen } from './screens/OnboardingConnectScreen';
import { HealthReportScreen } from './screens/HealthReportScreen';
import { AdminAiCostsScreen } from './screens/AdminAiCostsScreen';
import { SettingsPlansScreen } from './screens/SettingsPlansScreen';
import { SettingsStaffScreen } from './screens/SettingsStaffScreen';
import { SettingsActivityScreen } from './screens/SettingsActivityScreen';
import { StoresScreen } from './screens/StoresScreen';
import { OverviewScreen } from './screens/OverviewScreen';
import { ProductsScreen } from './screens/ProductsScreen';
import { ProductEditScreen } from './screens/ProductEditScreen';
import { AiTasksScreen } from './screens/AiTasksScreen';
import { PricingScreen } from './screens/PricingScreen';
import { AdsScreen } from './screens/AdsScreen';
import { ReportScreen } from './screens/ReportScreen';
import { PromotionScreen } from './screens/PromotionScreen';
import { ContentCheckScreen } from './screens/ContentCheckScreen';
import { InviteAcceptScreen } from './screens/InviteAcceptScreen';
import { ToastProvider } from './components/ui/Toast';
import { SitePagesLayout } from './components/site/SitePagesLayout';
import { FeatureLockProvider } from './contexts/FeatureLockContext';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <FeatureLockProvider>
        <div className="min-h-screen bg-surface text-on-surface selection:bg-primary-container selection:text-white">
          <Routes>
            <Route element={<SitePagesLayout />}>
              <Route path="/" element={<LandingScreen />} />
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/register" element={<RegisterScreen />} />
              <Route path="/invite/:token" element={<InviteAcceptScreen />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding/plan" element={<OnboardingPlanScreen />} />
              <Route path="/onboarding/connect" element={<OnboardingConnectScreen />} />
              <Route path="/onboarding/health" element={<HealthReportScreen />} />

              <Route element={<DashboardLayout />}>
                <Route path="/overview" element={<OverviewScreen />} />
                <Route path="/products" element={<ProductsScreen />} />
                <Route path="/products/:productId/edit" element={<ProductEditScreen />} />
                <Route path="/stores" element={<StoresScreen />} />
                <Route path="/ai-tasks" element={<AiTasksScreen />} />
                <Route path="/pricing" element={<PricingScreen />} />
                <Route path="/ads" element={<AdsScreen />} />
                <Route path="/report" element={<ReportScreen />} />
                <Route path="/promotions" element={<PromotionScreen />} />
                <Route path="/content-check" element={<ContentCheckScreen />} />
                <Route path="/settings/plans" element={<SettingsPlansScreen />} />
                <Route path="/settings/staff" element={<SettingsStaffScreen />} />
                <Route path="/settings/activity" element={<SettingsActivityScreen />} />
                <Route path="/admin/ai-costs" element={<AdminAiCostsScreen />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        </FeatureLockProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
