import { useEffect, useState } from 'react';
import { authApi, type InvitationDto } from '../api/authApi';
import { authErrorMessage } from '../utils/authErrorMessage';

export interface InvitationState {
  invitation: InvitationDto | null;
  loading: boolean;
  error: string | null;
}

export function useInvitation(token: string | undefined): InvitationState {
  const [state, setState] = useState<InvitationState>({ invitation: null, loading: true, error: null });

  useEffect(() => {
    if (!token) {
      setState({ invitation: null, loading: false, error: 'Link mời không hợp lệ.' });
      return;
    }
    let active = true;
    authApi
      .getInvitation(token)
      .then((res) => active && setState({ invitation: res.data.data, loading: false, error: null }))
      .catch((err: unknown) => active && setState({ invitation: null, loading: false, error: authErrorMessage(err, 'Link mời không hợp lệ hoặc đã được dùng.') }));
    return () => {
      active = false;
    };
  }, [token]);

  return state;
}
