import { useEffect, useState } from 'react';
import { authApi, type WorkspaceSummaryDto } from '../api/authApi';
import { useAuth } from './useAuth';

export function useWorkspaces(): WorkspaceSummaryDto[] {
  const { user, workspace } = useAuth();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummaryDto[]>([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    authApi
      .workspaces()
      .then((res) => active && setWorkspaces(res.data.data ?? []))
      .catch(() => active && setWorkspaces([]));
    return () => {
      active = false;
    };
  }, [user, workspace]);

  return workspaces;
}
