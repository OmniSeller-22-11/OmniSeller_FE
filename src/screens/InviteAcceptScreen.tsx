import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Loader2, Lock, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useInvitation } from '../hooks/useInvitation';
import { AuthError, AuthField, AuthLayout, authInputClass, authItem, authPrimaryButtonClass } from '../components/auth/AuthLayout';
import { authErrorMessage } from '../utils/authErrorMessage';

const ROLE_LABEL: Record<string, string> = { manager: 'Quản lý', staff: 'Nhân viên' };
const MIN_PASSWORD = 8;

export const InviteAcceptScreen: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const auth = useAuth();
  const { invitation, loading, error } = useInvitation(token);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const signedInAsInvitee = Boolean(invitation && auth.user && auth.user.email.toLowerCase() === invitation.email.toLowerCase());
  const signedInAsOther = Boolean(invitation && auth.user && !signedInAsInvitee);
  const canSetPassword = Boolean(invitation?.needsPassword && !auth.user);
  const passwordError = canSetPassword && password.length > 0 && password.length < MIN_PASSWORD ? `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.` : '';

  const accept = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!token) return;
    if (canSetPassword && (!name.trim() || password.length < MIN_PASSWORD)) {
      setServerError(`Nhập tên và mật khẩu ít nhất ${MIN_PASSWORD} ký tự.`);
      return;
    }
    setServerError('');
    setSubmitting(true);
    try {
      await auth.acceptInvitation(token, canSetPassword ? name.trim() : undefined, canSetPassword ? password : undefined);
      navigate('/overview', { replace: true });
    } catch (err) {
      setServerError(authErrorMessage(err, 'Chưa nhận được lời mời. Thử lại sau ít phút.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <motion.div variants={authItem}>
        <h1 className="font-display font-extrabold text-[34px] leading-[1.05] tracking-[-0.03em] text-brand-ink">
          {invitation ? `Tham gia ${invitation.workspaceName}` : 'Lời mời vào workspace'}
        </h1>
        {invitation && (
          <p className="mt-2 mb-6 text-[16px] text-brand-muted">
            {invitation.invitedBy ? `${invitation.invitedBy} mời ` : 'Bạn được mời '}
            <span className="font-semibold text-brand-ink">{invitation.email}</span> làm {ROLE_LABEL[invitation.role] ?? invitation.role}.
          </p>
        )}
      </motion.div>

      {loading || auth.isLoading ? (
        <div className="flex items-center gap-2 text-[15px] text-brand-muted"><Loader2 className="w-4 h-4 animate-spin" /> Đang kiểm tra lời mời</div>
      ) : error || !invitation ? (
        <motion.div variants={authItem}>
          <AuthError message={error ?? 'Link mời không hợp lệ.'} />
          <Link to="/login" className="mt-6 inline-block text-[15px] font-semibold text-brand-ink underline underline-offset-4">Về trang đăng nhập</Link>
        </motion.div>
      ) : invitation.expired ? (
        <motion.div variants={authItem}>
          <AuthError message="Lời mời đã hết hạn. Nhờ chủ shop gửi lại link mới trong Cài đặt, Nhân viên." />
        </motion.div>
      ) : signedInAsOther ? (
        <motion.div variants={authItem} className="flex flex-col gap-4">
          <AuthError message={`Bạn đang đăng nhập bằng ${auth.user?.email}. Lời mời này dành cho ${invitation.email}.`} />
          <button type="button" className={authPrimaryButtonClass} onClick={() => void auth.logout()}>Đăng xuất để dùng email được mời</button>
        </motion.div>
      ) : signedInAsInvitee ? (
        <motion.div variants={authItem}>
          <button type="button" className={authPrimaryButtonClass} disabled={submitting} onClick={() => void accept()}>
            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Nhận lời mời'}
          </button>
          {serverError && <AuthError message={serverError} />}
        </motion.div>
      ) : canSetPassword ? (
        <form className="flex flex-col gap-4" onSubmit={accept} noValidate>
          <motion.div variants={authItem}>
            <label className="block mb-1.5 font-medium text-[14px]" htmlFor="invite-name">Tên hiển thị</label>
            <AuthField icon={<User className="w-[18px] h-[18px]" />}>
              <input id="invite-name" className={authInputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Nguyễn Lan" />
            </AuthField>
          </motion.div>
          <motion.div variants={authItem}>
            <label className="block mb-1.5 font-medium text-[14px]" htmlFor="invite-password">Mật khẩu</label>
            <AuthField icon={<Lock className="w-[18px] h-[18px]" />}>
              <input id="invite-password" type="password" className={authInputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-invalid={passwordError ? true : undefined} aria-describedby="invite-password-hint" />
            </AuthField>
            <p id="invite-password-hint" className={`mt-1.5 text-[13px] ${passwordError ? 'text-[#8E1B16]' : 'text-brand-muted'}`}>{passwordError || `Ít nhất ${MIN_PASSWORD} ký tự. Bạn dùng mật khẩu này để đăng nhập lần sau.`}</p>
          </motion.div>
          <motion.div variants={authItem}>
            <button type="submit" className={authPrimaryButtonClass} disabled={submitting}>
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Tạo mật khẩu và tham gia'}
            </button>
            {serverError && <AuthError message={serverError} />}
          </motion.div>
        </form>
      ) : (
        <motion.div variants={authItem} className="flex flex-col gap-3">
          <p className="text-[15px] text-brand-ink">Email này đã có tài khoản. Đăng nhập rồi bạn sẽ quay lại đây để nhận lời mời.</p>
          <button type="button" className={authPrimaryButtonClass} onClick={() => navigate(`/login?next=${encodeURIComponent(`/invite/${token}`)}`)}>
            Đăng nhập để nhận lời mời
          </button>
        </motion.div>
      )}
    </AuthLayout>
  );
};
