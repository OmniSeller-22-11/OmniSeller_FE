import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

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

  const getPasswordStrength = () => {
    if (password.length === 0) return 'weak';
    if (password.length < 8 || /^[a-zA-Z]+$/.test(password)) return 'weak';
    if (/[^a-zA-Z0-9]/.test(password)) return 'strong';
    return 'medium';
  };
  const strength = getPasswordStrength();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setIsSubmitting(true);
    try {
      await auth.registerUser({ email, password, name: fullName, workspaceName: storeName });
      navigate('/onboarding/plan');
    } catch (err: any) {
      setServerError(err.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] flex">
      <div className="min-h-screen grid grid-cols-1 md:grid-cols-2 w-full">
        {/* Left Column (Violet #F6F4FF) */}
        <div className="hidden md:flex items-center justify-center p-12 bg-[#F6F4FF]">
          <div className="max-w-[440px] w-full flex flex-col">
            {/* Logo & Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#5B3FD9] flex items-center justify-center text-white font-['Be_Vietnam_Pro'] font-bold text-[22px] shadow-sm select-none">
                O
              </div>
              <div className="flex flex-col">
                <span className="font-['Be_Vietnam_Pro'] font-semibold text-[22px] text-[#211D3B] leading-none">
                  OmniSeller
                </span>
                <span className="font-['Inter'] text-[12px] text-[#6B6785] mt-1">
                  AI Commerce OS
                </span>
              </div>
            </div>

            {/* Tagline */}
            <h2 className="mt-8 font-['Be_Vietnam_Pro'] font-semibold text-[20px] text-[#211D3B] leading-[1.45]">
              Quản lý bán hàng đa kênh thông minh hơn với AI
            </h2>

            {/* 3 Bullets with Check SVG */}
            <div className="mt-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#5B3FD9] flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 16 16">
                    <polyline points="3.5 8.5 6.5 11.5 12.5 5"></polyline>
                  </svg>
                </div>
                <span className="font-['Inter'] text-[15px] text-[#211D3B]">
                  Kiểm tra nội dung tự động
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#5B3FD9] flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 16 16">
                    <polyline points="3.5 8.5 6.5 11.5 12.5 5"></polyline>
                  </svg>
                </div>
                <span className="font-['Inter'] text-[15px] text-[#211D3B]">
                  Phân tích lợi nhuận theo kênh
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#5B3FD9] flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 16 16">
                    <polyline points="3.5 8.5 6.5 11.5 12.5 5"></polyline>
                  </svg>
                </div>
                <span className="font-['Inter'] text-[15px] text-[#211D3B]">
                  Trợ lý AI bôi đen để hỏi
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (White #FFFFFF) */}
        <div className="flex items-center justify-center p-8 md:p-12 bg-white overflow-y-auto min-h-screen">
          <div className="w-full max-w-[400px] py-4">
            {/* Header */}
            <h1 className="font-['Be_Vietnam_Pro'] font-semibold text-[28px] text-[#211D3B] leading-tight">
              Tạo tài khoản
            </h1>
            <p className="font-['Inter'] text-[14px] text-[#6B6785] mt-2 mb-6">
              Bắt đầu miễn phí, nâng cấp khi bạn cần
            </p>

            {/* Registration Form */}
            <form onSubmit={handleSubmit}>
              {/* Input 1: Họ và tên */}
              <div>
                <label className="block text-[14px] font-medium text-[#211D3B] mb-1.5 font-['Inter']" htmlFor="full-name">
                  Họ và tên
                </label>
                <input
                  className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E1F0] text-[14px] text-[#211D3B] placeholder:text-[#9E9BAE] outline-none focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] transition-all font-['Inter']"
                  id="full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  type="text"
                  required
                />
              </div>

              {/* Input 2: Email */}
              <div className="mt-4">
                <label className="block text-[14px] font-medium text-[#211D3B] mb-1.5 font-['Inter']" htmlFor="email">
                  Email
                </label>
                <input
                  className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E1F0] text-[14px] text-[#211D3B] placeholder:text-[#9E9BAE] outline-none focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] transition-all font-['Inter']"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  type="email"
                  required
                />
              </div>

              {/* Input 3: Tên cửa hàng / doanh nghiệp */}
              <div className="mt-4">
                <label className="block text-[14px] font-medium text-[#211D3B] mb-1.5 font-['Inter']" htmlFor="store-name">
                  Tên cửa hàng / doanh nghiệp
                </label>
                <input
                  className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E1F0] text-[14px] text-[#211D3B] placeholder:text-[#9E9BAE] outline-none focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] transition-all font-['Inter']"
                  id="store-name"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Ví dụ: 22.11 Creatives"
                  type="text"
                  required
                />
              </div>

              {/* Input 4: Mật khẩu */}
              <div className="mt-4">
                <label className="block text-[14px] font-medium text-[#211D3B] mb-1.5 font-['Inter']" htmlFor="password-input">
                  Mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-11 pl-3.5 pr-10 rounded-[8px] border border-[#E4E1F0] text-[14px] text-[#211D3B] placeholder:text-[#9E9BAE] outline-none focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] transition-all font-['Inter']"
                    id="password-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    type={showPassword ? 'text' : 'password'}
                    required
                  />
                  <button
                    aria-label="Ẩn/hiện mật khẩu"
                    className="absolute right-2.5 text-[#6B6785] hover:text-[#211D3B] p-1 flex items-center justify-center transition-colors cursor-pointer"
                    id="toggle-password"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75"></path>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Password Strength Indicator */}
              <div className="flex items-center gap-2 mt-2 mb-4">
                <div className="flex items-center gap-1.5 flex-1">
                  <div className={`h-1.5 rounded-full flex-1 ${strength === 'weak' ? 'bg-red-400' : strength === 'medium' ? 'bg-[#D98E04]' : 'bg-[#12A150]'}`}></div>
                  <div className={`h-1.5 rounded-full flex-1 ${strength === 'medium' ? 'bg-[#D98E04]' : strength === 'strong' ? 'bg-[#12A150]' : 'bg-[#E4E1F0]'}`}></div>
                  <div className={`h-1.5 rounded-full flex-1 ${strength === 'strong' ? 'bg-[#12A150]' : 'bg-[#E4E1F0]'}`}></div>
                </div>
                <span className={`text-[12px] font-medium font-['Inter'] shrink-0 ${strength === 'weak' ? 'text-red-500' : strength === 'medium' ? 'text-[#8A5A00]' : 'text-[#0E7A3D]'}`}>
                  {strength === 'weak' ? 'Yếu' : strength === 'medium' ? 'Trung bình' : 'Mạnh'}
                </span>
              </div>

              {/* Terms & Privacy Checkbox */}
              <div className="mt-4 flex items-start gap-2.5">
                <input
                  className="w-4 h-4 mt-0.5 rounded border border-[#E4E1F0] text-[#5B3FD9] focus:ring-[#5B3FD9] cursor-pointer shrink-0 accent-[#5B3FD9]"
                  id="terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  required
                />
                <label className="text-[13px] leading-[1.45] text-[#211D3B] font-['Inter'] cursor-pointer" htmlFor="terms">
                  Tôi đồng ý với{' '}
                  <span className="underline text-[#5B3FD9] font-medium hover:opacity-80">
                    Điều khoản sử dụng
                  </span>{' '}
                  và{' '}
                  <span className="underline text-[#5B3FD9] font-medium hover:opacity-80">
                    Chính sách bảo mật
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                className="w-full h-11 bg-[#5B3FD9] hover:bg-[#4a32b6] text-white rounded-[8px] font-semibold text-[15px] font-['Inter'] mt-6 transition-colors shadow-sm flex items-center justify-center cursor-pointer active:scale-[0.99] disabled:opacity-60"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Tạo tài khoản'
                )}
              </button>
            </form>

            {serverError && (
              <div className="mt-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-[13px] text-red-700 font-['Inter']">
                {serverError}
              </div>
            )}

            {/* Divider */}
            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E4E1F0]"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[13px] text-[#6B6785] font-['Inter']">hoặc</span>
              </div>
            </div>

            {/* Google Button */}
            <button
              onClick={() => navigate('/onboarding/plan')}
              className="w-full h-11 border border-[#E4E1F0] hover:bg-slate-50 bg-white rounded-[8px] flex items-center justify-center gap-3 transition-colors text-[#211D3B] font-medium text-[14px] font-['Inter'] cursor-pointer"
              type="button"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"></path>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"></path>
              </svg>
              <span>Đăng ký bằng Google</span>
            </button>

            {/* Footer Link */}
            <div className="mt-6 text-center text-[14px] text-[#6B6785] font-['Inter']">
              <span>Đã có tài khoản?</span>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-[#5B3FD9] font-semibold ml-1 hover:underline cursor-pointer"
              >
                Đăng nhập
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
