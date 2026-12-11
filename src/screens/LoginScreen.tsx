import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AuthDivider, AuthError, AuthField, AuthLayout, authInputClass, authItem, authPrimaryButtonClass } from '../components/auth/AuthLayout';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { authErrorMessage } from '../utils/authErrorMessage';
import { onboardingResumePath } from '../utils/onboarding';
import { EText } from '../components/site/Editable';

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  const afterLogin = next && next.startsWith('/invite/') ? next : '/overview';
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setIsSubmitting(true);
    try {
      const workspace = await auth.loginWithCredentials(email, password);
      navigate(next && next.startsWith('/invite/') ? afterLogin : onboardingResumePath(workspace) ?? afterLogin);
    } catch (err) {
      setServerError(authErrorMessage(err, 'Đăng nhập thất bại. Kiểm tra lại email và mật khẩu.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setServerError('');
    setIsSubmitting(true);
    try {
      const { isNewUser, workspace } = await auth.loginWithGoogle(credential);
      navigate(isNewUser ? '/onboarding/plan' : next && next.startsWith('/invite/') ? afterLogin : onboardingResumePath(workspace) ?? afterLogin);
    } catch (err) {
      setServerError(authErrorMessage(err, 'Đăng nhập Google thất bại. Thử lại hoặc dùng email.'));
    } finally {
      setIsSubmitting(false);
    }
  }, [auth, navigate, afterLogin, next]);

  return (
    <AuthLayout>
      <motion.div variants={authItem}>
        <EText
          as="h1"
          slot="login.title"
          label="Tiêu đề trang đăng nhập"
          text="Chào mừng trở lại"
          className="font-display font-extrabold text-[36px] sm:text-[clamp(34px,5vh,44px)] leading-[1.05] tracking-[-0.03em] text-brand-ink"
        />
        <EText
          slot="login.subtitle"
          label="Mô tả trang đăng nhập"
          text="Đăng nhập để tiếp tục quản lý gian hàng của bạn."
          className="mt-2 mb-[clamp(12px,3vh,32px)] text-[16px] text-brand-muted"
        />
      </motion.div>

      <motion.div variants={authItem}>
        <GoogleSignInButton text="signin_with" onCredential={handleGoogleCredential} />
        <AuthDivider label="hoặc dùng email" />
      </motion.div>

      <form className="flex flex-col" onSubmit={handleSubmit}>
        <motion.div variants={authItem}>
          <label className="block mb-1.5 font-medium text-[14px]" htmlFor="login-email">Email</label>
          <AuthField icon={<Mail className="w-[18px] h-[18px]" />}>
            <input
              className={authInputClass}
              id="login-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@cuahang.vn"
              type="email"
              autoComplete="email"
              required
            />
          </AuthField>
        </motion.div>

        <motion.div variants={authItem} className="mt-[clamp(12px,2.2vh,20px)]">
          <label className="block mb-1.5 font-medium text-[14px]" htmlFor="login-password">Mật khẩu</label>
          <AuthField icon={<Lock className="w-[18px] h-[18px]" />}>
            <input
              className={`${authInputClass} pr-12`}
              id="login-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-ink"
            >
              {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
            </button>
          </AuthField>
        </motion.div>

        <motion.div variants={authItem} className="mt-4 mb-[clamp(16px,3vh,28px)] flex items-center justify-between text-[14px]">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 accent-brand-ink cursor-pointer"
              type="checkbox"
            />
            <span>Ghi nhớ đăng nhập</span>
          </label>
          <button
            type="button"
            onClick={() => setForgotMsg('Chức năng đặt lại mật khẩu đang được hoàn thiện. Nhắn tin cho 22.11 Creative để được hỗ trợ.')}
            className="font-medium text-brand-ink underline underline-offset-4 decoration-brand-line hover:decoration-brand-ink cursor-pointer"
          >
            Quên mật khẩu?
          </button>
        </motion.div>

        {forgotMsg && (
          <p className="mb-4 px-4 py-3 rounded-[12px] bg-brand-sand text-[13px] leading-[1.5] text-brand-ink">{forgotMsg}</p>
        )}

        <motion.div variants={authItem}>
          <button className={authPrimaryButtonClass} type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Đang đăng nhập" /> : 'Đăng nhập'}
          </button>
        </motion.div>
      </form>

      {serverError && <AuthError message={serverError} />}

      <motion.p variants={authItem} className="mt-[clamp(16px,3vh,32px)] text-center text-[14px] text-brand-muted">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-semibold text-brand-accent underline underline-offset-4 decoration-brand-accent/30 hover:decoration-brand-accent">
          Tạo tài khoản
        </Link>
      </motion.p>
    </AuthLayout>
  );
};
