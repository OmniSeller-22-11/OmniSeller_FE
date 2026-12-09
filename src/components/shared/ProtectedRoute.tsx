import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Logo } from '../brand/Logo';

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="w-full h-dvh flex flex-col items-center justify-center gap-6 bg-brand-paper" role="status" aria-label="Đang mở không gian làm việc">
        <Logo size="md" />
        <span className="relative block w-40 h-1 rounded-full bg-brand-sand overflow-hidden">
          <span className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-brand-ink animate-[auth-progress_1.1s_ease-in-out_infinite]" />
        </span>
      </div>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
};
