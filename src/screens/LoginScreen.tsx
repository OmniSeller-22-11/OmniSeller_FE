import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const auth = useAuth();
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
      await auth.loginWithCredentials(email, password);
      navigate('/overview');
    } catch (err: any) {
      setServerError(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-surface flex">
      <div className="min-h-screen grid grid-cols-1 md:grid-cols-2 w-full">
        {/* Left Column (Violet #F6F4FF) */}
        <div className="hidden md:flex items-center justify-center p-12 bg-surface-container-low">
          <div className="max-w-[440px] w-full flex flex-col">
            {/* Logo & Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-md)] bg-primary-container flex items-center justify-center text-white font-heading font-bold text-[22px] shadow-sm select-none">
                O
              </div>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-[22px] leading-tight text-on-surface">
                  OmniSeller
                </span>
                <span className=" text-[12px] text-on-surface-muted">
                  AI Commerce OS
                </span>
              </div>
            </div>

            {/* Tagline */}
            <h1 className="mt-8 font-heading font-semibold text-[20px] leading-[1.45] text-on-surface">
              Quản lý bán hàng đa kênh thông minh hơn với AI
            </h1>

            {/* 3 Bullets with Check SVG */}
            <div className="mt-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-primary-container flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <span className=" text-[15px] text-on-surface">
                  Kiểm tra nội dung tự động
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-primary-container flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <span className=" text-[15px] text-on-surface">
                  Phân tích lợi nhuận theo kênh
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-primary-container flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <span className=" text-[15px] text-on-surface">
                  Trợ lý AI bôi đen để hỏi
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (White #FFFFFF) */}
        <div className="flex items-center justify-center p-8 md:p-12 bg-white min-h-screen">
          <div className="w-full max-w-[400px] flex flex-col">
            {/* Header */}
            <h2 className="font-heading font-semibold text-[28px] text-on-surface leading-tight">
              Đăng nhập
            </h2>
            <p className="mt-2 mb-8  text-[14px] text-on-surface-muted">
              Chào mừng bạn quay lại OmniSeller
            </p>

            {/* Form */}
            <form className="flex flex-col" onSubmit={handleSubmit}>
              {/* Input Email */}
              <div className="flex flex-col">
                <label className="block mb-2  font-medium text-[14px] text-on-surface" htmlFor="login-email">
                  Email
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-on-surface-muted flex items-center pointer-events-none">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                      <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" strokeLinecap="round" strokeLinejoin="round"></path>
                    </svg>
                  </span>
                  <input
                    className="w-full h-[44px] pl-10 pr-3.5 border border-outline-border rounded-[var(--radius-md)] bg-white text-[14px] text-on-surface  focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
                    id="login-email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    type="email"
                    required
                  />
                </div>
              </div>

              {/* Input Mật khẩu */}
              <div className="flex flex-col mt-5">
                <label className="block mb-2  font-medium text-[14px] text-on-surface" htmlFor="login-password">
                  Mật khẩu
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-on-surface-muted flex items-center pointer-events-none">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                      <path d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" strokeLinecap="round" strokeLinejoin="round"></path>
                    </svg>
                  </span>
                  <input
                    className="w-full h-[44px] pl-10 pr-10 border border-outline-border rounded-[var(--radius-md)] bg-white text-[14px] text-on-surface  focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
                    id="login-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    type={showPassword ? 'text' : 'password'}
                    required
                  />
                  <button
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 text-on-surface-muted hover:text-on-surface flex items-center cursor-pointer transition-colors"
                    id="toggle-password-btn"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" strokeLinecap="round" strokeLinejoin="round"></path>
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round"></path>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Checkbox & Quên mật khẩu */}
              <div className="mt-4 mb-6 flex items-center justify-between text-[14px]">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-outline-border text-primary-container focus:ring-primary-container accent-primary-container cursor-pointer"
                    type="checkbox"
                  />
                  <span className=" text-on-surface">Ghi nhớ đăng nhập</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotMsg('Tính năng đặt lại mật khẩu đang phát triển. Vui lòng liên hệ hỗ trợ.')}
                  className=" text-primary-container hover:underline transition-all cursor-pointer text-[14px]"
                >
                  Quên mật khẩu?
                </button>
              </div>

              {forgotMsg && (
                <div className="mb-4 px-3 py-2 bg-surface-container-low border border-outline-border rounded-lg text-[13px] text-primary-container ">
                  {forgotMsg}
                </div>
              )}

              {/* Nút Đăng nhập chính */}
              <button
                className="w-full h-[44px] bg-primary-container hover:bg-primary-hover text-white  font-semibold text-[15px] rounded-[var(--radius-md)] transition-colors flex items-center justify-center cursor-pointer active:scale-[0.99] shadow-sm disabled:opacity-60"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Đăng nhập'
                )}
              </button>
            </form>

            {serverError && (
              <div className="mt-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-[13px] text-red-700 ">
                {serverError}
              </div>
            )}

            {/* Hoặc divider */}
            <div className="relative my-6 text-center flex items-center justify-center">
              <div className="w-full h-[1px] bg-outline-border"></div>
              <span className="absolute bg-white px-3  text-[13px] text-on-surface-muted">
                hoặc
              </span>
            </div>

            {/* Đăng nhập bằng Google */}
            <button
              disabled
              className="w-full h-[44px] border border-outline-border bg-white rounded-[var(--radius-md)] flex items-center justify-center gap-3 text-on-surface-muted  font-medium text-[14px] cursor-not-allowed opacity-60"
              type="button"
            >
              <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24">
                <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" fill="#4285F4"></path>
                <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" fill="#34A853"></path>
                <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" fill="#FBBC05"></path>
                <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" fill="#EA4335"></path>
              </svg>
              <span>Đăng nhập bằng Google (Sắp ra mắt)</span>
            </button>

            {/* Chưa có tài khoản */}
            <div className="mt-8 text-center  text-[14px] text-on-surface-muted">
              Chưa có tài khoản?
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="font-semibold text-primary-container ml-1 hover:underline cursor-pointer"
              >
                Đăng ký miễn phí
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
