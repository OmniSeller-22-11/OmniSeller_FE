import React from 'react';
import { useNavigate } from 'react-router-dom';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-on-surface/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-8 shadow-2xl border border-outline-border relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary-container/10 rounded-full blur-2xl pointer-events-none" />

        <button onClick={onClose} className="absolute top-5 right-5 text-on-surface-muted hover:text-on-surface rounded-full p-1.5 transition-colors cursor-pointer">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>

        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-full bg-primary-container/10 text-primary-container text-[11px] font-bold uppercase tracking-wider">
            22.11 CREATIVE PRO
          </span>
          <span className="text-[12px] text-amber-600 font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            Mở khoá sức mạnh AI không giới hạn
          </span>
        </div>

        <h2 className="font-heading font-bold tracking-[-0.015em] text-[22px] text-on-surface mb-2">
          Tối ưu hoá doanh số & tự động hoá vận hành với AI Commerce
        </h2>
        <p className=" text-[12px] text-on-surface-muted mb-6 leading-relaxed">
          Nâng cấp tài khoản để sử dụng toàn bộ tính năng tự động quét từ khoá cấm, định giá động đa sàn và tạo chiến dịch quảng cáo ROAS cao.
        </p>

        <div className="space-y-3 mb-8">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-surface border border-outline-border">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
            </div>
            <div>
              <h4 className=" text-[12px] font-bold text-on-surface">Quét tuân thủ chính sách sàn không giới hạn</h4>
              <p className=" text-[11px] text-on-surface-muted">
                Tự động bắt lỗi các từ khoá cấm, cam kết 100% không bị Shopee/TikTok khoá sản phẩm.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-surface border border-outline-border">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-brand-accent flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">waterfall_chart</span>
            </div>
            <div>
              <h4 className=" text-[12px] font-bold text-on-surface">Mô phỏng Thác Lợi Nhuận (Pricing Waterfall)</h4>
              <p className=" text-[11px] text-on-surface-muted">
                Tính toán chính xác biên lợi nhuận ròng sau chi phí ads, đóng gói và phí sàn.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-surface border border-outline-border">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            </div>
            <div>
              <h4 className=" text-[12px] font-bold text-on-surface">AI Copywriter & Tối ưu SEO Chuẩn sàn</h4>
              <p className=" text-[11px] text-on-surface-muted">
                Tạo mô tả sản phẩm chuẩn SEO cho 3 sàn cùng lúc chỉ với 1 click.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-primary-container/5 to-brand-kraft/10 p-4 rounded-xl border border-primary-container/20 mb-6 flex items-baseline justify-between">
          <div>
            <span className=" text-[12px] text-on-surface-muted block">Gói Pro thường niên</span>
            <span className="font-heading font-extrabold tracking-[-0.025em] text-[24px] font-black text-primary-container">499.000₫</span>
            <span className=" text-[12px] text-on-surface-muted"> / tháng (thanh toán năm)</span>
          </div>
          <span className="text-[11px] bg-emerald-500 text-white font-bold px-2 py-0.5 rounded-full">
            Tiết kiệm 30%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-outline-border text-on-surface-variant rounded-xl  text-[13px] font-semibold hover:bg-surface-container-low transition-all cursor-pointer"
          >
            Để sau
          </button>
          <button
            onClick={() => { navigate('/settings/plans'); onClose(); }}
            className="flex-1 py-3 bg-primary-container text-white rounded-xl  text-[13px] font-bold hover:bg-primary-hover shadow-lg shadow-primary-container/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
            <span>Nâng cấp ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
