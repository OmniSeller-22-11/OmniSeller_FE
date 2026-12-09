import React, { useEffect, useRef, useState } from 'react';

type GoogleButtonText = 'signin_with' | 'signup_with' | 'continue_with';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: GoogleButtonText;
      shape?: 'rectangular' | 'pill';
      logo_alignment?: 'left' | 'center';
      width?: number;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } };
  }
}

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const MAX_BUTTON_WIDTH = 400;

export const GOOGLE_CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
export const isGoogleSignInEnabled = GOOGLE_CLIENT_ID.length > 0;

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('google-script-failed'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

const FALLBACK_LABEL: Record<GoogleButtonText, string> = {
  signin_with: 'Đăng nhập bằng Google',
  signup_with: 'Đăng ký bằng Google',
  continue_with: 'Tiếp tục với Google',
};

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const GoogleFallbackButton: React.FC<{ text: GoogleButtonText }> = ({ text }) => {
  const [showNote, setShowNote] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setShowNote(true)}
        aria-describedby={showNote ? 'google-unavailable' : undefined}
        className="w-full h-11 inline-flex items-center justify-center gap-3 rounded-full border border-[#DADCE0] bg-white text-[14px] font-medium text-[#1F1F1F] hover:bg-[#F8FAFF] hover:border-[#D2E3FC] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
      >
        <GoogleMark />
        {FALLBACK_LABEL[text]}
      </button>
      {showNote && (
        <p id="google-unavailable" role="status" className="mt-2 text-[12px] leading-[1.5] text-brand-muted text-center">
          Đăng nhập bằng Google chưa được bật trên máy chủ này. Bạn dùng email bên dưới, hoặc nhắn 22.11 Creative để được hỗ trợ.
        </p>
      )}
    </div>
  );
};

interface GoogleSignInButtonProps {
  text: GoogleButtonText;
  onCredential: (credential: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ text, onCredential }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!isGoogleSignInEnabled) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        const googleId = window.google?.accounts?.id;
        const container = containerRef.current;
        if (cancelled || !googleId || !container) return;
        googleId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => onCredentialRef.current(response.credential),
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
        });
        container.innerHTML = '';
        googleId.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'pill',
          logo_alignment: 'center',
          width: Math.min(MAX_BUTTON_WIDTH, Math.max(200, container.offsetWidth)),
          locale: 'vi',
        });
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!isGoogleSignInEnabled) return <GoogleFallbackButton text={text} />;

  if (loadFailed) {
    return (
      <p role="alert" className="text-[13px] text-brand-muted">
        Không tải được nút đăng nhập Google. Kiểm tra kết nối mạng rồi tải lại trang.
      </p>
    );
  }

  return <div ref={containerRef} className="w-full min-h-[44px] flex justify-center" />;
};
