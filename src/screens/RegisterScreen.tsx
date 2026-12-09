import React, { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, Loader2, Lock, Mail, Store, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AuthDivider, AuthError, AuthField, AuthLayout, authInputClass, authItem, authPrimaryButtonClass } from '../components/auth/AuthLayout';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { authErrorMessage } from '../utils/authErrorMessage';
import { EText } from '../components/site/Editable';

type Strength = 'weak' | 'medium' | 'strong';

const STRENGTH_LABEL: Record<Strength, string> = { weak: 'Yếu', medium: 'Trung bình', strong: 'Mạnh' };
const STRENGTH_TEXT: Record<Strength, string> = { weak: 'text-[#B42318]', medium: 'text-warning', strong: 'text-success' };
const STRENGTH_BAR: Record<Strength, string> = { weak: 'bg-[#B42318]', medium: 'bg-warning', strong: 'bg-success' };
const STRENGTH_LEVEL: Record<Strength, number> = { weak: 1, medium: 2, strong: 3 };

function passwordStrength(password: string): Strength {
  if (password.length < 8 || /^[a-zA-Z]+$/.test(password)) return 'weak';
  if (/[^a-zA-Z0-9]/.test(password)) return 'strong';
  return 'medium';
}

export const RegisterScreen: React.FC = () => {
  const navigate = useNavigate();
  const auth = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [storeName, setStoreName] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const strength = passwordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setIsSubmitting(true);
    try {
      await auth.registerUser({ email, password, name: fullName, workspaceName: storeName });
      navigate('/onboarding/plan');
    } catch (err) {
      setServerError(authErrorMessage(err, 'Đăng ký thất bại'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setServerError('');
    setIsSubmitting(true);
    try {
      const { isNewUser } = await auth.loginWithGoogle(credential);
      navigate(isNewUser ? '/onboarding/plan' : '/overview');
    } catch (err) {
      setServerError(authErrorMessage(err, 'Đăng ký bằng Google thất bại'));
    } finally {
      setIsSubmitting(false);
    }
  }, [auth, navigate]);

  return (
    <AuthLayout>
      <motion.div variants={authItem}>
        <EText
          as="h1"
          slot="register.title"
          label="Tiêu đề trang đăng ký"
          text="Tạo tài khoản"
          className="font-display font-extrabold text-[36px] sm:text-[clamp(34px,5vh,44px)] leading-[1.05] tracking-[-0.03em] text-brand-ink [@media(max-height:680px)]:mb-3"
        />
        <EText
          slot="register.subtitle"
          label="Mô tả trang đăng ký"
          text="Chưa đến một phút. Bạn chọn gói ở bước tiếp theo."
          className="mt-2 mb-[clamp(12px,3vh,32px)] text-[16px] text-brand-muted [@media(max-height:680px)]:hidden"
        />
      </motion.div>

      <motion.div variants={authItem}>
        <GoogleSignInButton text="signup_with" onCredential={handleGoogleCredential} />
        <p className="mt-2 text-[12px] leading-[1.5] text-brand-muted text-center">
          Tiếp tục với Google là đồng ý Điều khoản và Chính sách bảo mật.
        </p>
        <AuthDivider label="hoặc dùng email" />
      </motion.div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[clamp(8px,1.6vh,16px)]">
        <motion.div variants={authItem} className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(8px,1.6vh,16px)]">
          <div>
            <label className="block mb-1.5 font-medium text-[14px]" htmlFor="full-name">Họ và tên</label>
            <AuthField icon={<User className="w-[18px] h-[18px]" />}>
              <input className={authInputClass} id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Văn A" type="text" autoComplete="name" required />
            </AuthField>
          </div>
          <div>
            <label className="block mb-1.5 font-medium text-[14px]" htmlFor="store-name">Tên cửa hàng</label>
            <AuthField icon={<Store className="w-[18px] h-[18px]" />}>
              <input className={authInputClass} id="store-name" value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Gia Dụng An Nhiên" type="text" autoComplete="organization" required />
            </AuthField>
          </div>
        </motion.div>

        <motion.div variants={authItem}>
          <label className="block mb-1.5 font-medium text-[14px]" htmlFor="email">Email</label>
          <AuthField icon={<Mail className="w-[18px] h-[18px]" />}>
            <input className={authInputClass} id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@cuahang.vn" type="email" autoComplete="email" required />
          </AuthField>
        </motion.div>

        <motion.div variants={authItem}>
          <label className="block mb-1.5 font-medium text-[14px]" htmlFor="password-input">Mật khẩu</label>
          <AuthField icon={<Lock className="w-[18px] h-[18px]" />}>
            <input
              className={`${authInputClass} pr-12`}
              id="password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              aria-describedby="password-strength"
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
          <div id="password-strength" className={`flex items-center gap-3 ${password.length > 0 ? 'mt-2.5' : ''}`} aria-live="polite">
            {password.length > 0 && (
              <>
                <div className="flex gap-1.5 flex-1">
                  {[1, 2, 3].map((level) => (
                    <span key={level} className="h-1 flex-1 rounded-full bg-brand-line overflow-hidden">
                      <motion.span
                        className={`block h-full ${STRENGTH_BAR[strength]}`}
                        initial={false}
                        animate={{ width: level <= STRENGTH_LEVEL[strength] ? '100%' : '0%' }}
                        transition={{ duration: 0.3 }}
                      />
                    </span>
                  ))}
                </div>
                <span className={`text-[12px] font-medium shrink-0 ${STRENGTH_TEXT[strength]}`}>Độ mạnh: {STRENGTH_LABEL[strength]}</span>
              </>
            )}
          </div>
        </motion.div>

        <motion.label variants={authItem} className="flex items-start gap-2.5 cursor-pointer text-[13px] leading-[1.55]" htmlFor="terms">
          <input className="w-4 h-4 mt-0.5 accent-brand-ink cursor-pointer shrink-0" id="terms" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
          <span>
            Tôi đồng ý với <span className="font-medium underline underline-offset-4">Điều khoản sử dụng</span> và{' '}
            <span className="font-medium underline underline-offset-4">Chính sách bảo mật</span>
          </span>
        </motion.label>

        <motion.div variants={authItem} className="mt-2">
          <button className={authPrimaryButtonClass} type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Đang tạo tài khoản" /> : 'Tạo tài khoản'}
          </button>
        </motion.div>
      </form>

      {serverError && <AuthError message={serverError} />}

      <motion.p variants={authItem} className="mt-[clamp(16px,3vh,32px)] text-center text-[14px] text-brand-muted">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-semibold text-brand-accent underline underline-offset-4 decoration-brand-accent/30 hover:decoration-brand-accent">
          Đăng nhập
        </Link>
      </motion.p>
    </AuthLayout>
  );
};
