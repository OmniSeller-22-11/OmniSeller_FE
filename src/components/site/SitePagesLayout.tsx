import React from 'react';
import { Outlet } from 'react-router-dom';
import { SiteContentProvider } from '../../contexts/SiteContentContext';
import { AdminEditor } from './AdminEditor';

export const SitePagesLayout: React.FC = () => (
  <SiteContentProvider>
    <Outlet />
    <AdminEditor />
  </SiteContentProvider>
);
