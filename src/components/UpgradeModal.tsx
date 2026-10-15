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
    <div className="fixed inset-0 z-50 bg-[#1b1735]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-8 shadow-2xl border border-[#E4E1F0] relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#5B3FD9]/10 rounded-full blur-2xl pointer-events-none" />

        <button onClick={onClose} className="absolute top-5 right-5 text-[#6B6785] hover:text-[#1b1735] rounded-full p-1.5 transition-colors cursor-pointer">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>

        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-full bg-[#5B3FD9]/10 text-[#5B3FD9] text-[11px] font-bold uppercase tracking-wider">
            OMNISELLER PRO
          </span>
          <span className="text-[12px] text-amber-600 font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            Mở khoá sức mạnh AI không giới hạn
          </span>
        </div>

        <h2 className="font-['Be_Vietnam_Pro'] text-[22px] font-bold text-[#1b1735] tracking-tight mb-2">
          Tối ưu hoá doanh số & tự động hoá vận hành với AI Commerce
        </h2>
        <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-6 leading-relaxed">
          Nâng cấp tài khoản để sử dụng toàn bộ tính năng tự động quét từ khoá cấm, định giá động đa sàn và tạo chiến dịch quảng cáo ROAS cao.
        </p>

        <div className="space-y-3 mb-8">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-[#fdf8ff] border border-[#E4E1F0]">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
            </div>
            <div>
              <h4 className="font-['Inter'] text-[12px] font-bold text-[#1b1735]">Quét tuân thủ chính sách sàn không giới hạn</h4>
              <p className="font-['Inter'] text-[11px] text-[#6B6785]">
                Tự động bắt lỗi các từ khoá cấm, cam kết 100% không bị Shopee/TikTok khoá sản phẩm.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-[#fdf8ff] border border-[#E4E1F0]">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">waterfall_chart</span>
            </div>
            <div>
              <h4 className="font-['Inter'] text-[12px] font-bold text-[#1b1735]">Mô phỏng Thác Lợi Nhuận (Pricing Waterfall)</h4>
              <p className="font-['Inter'] text-[11px] text-[#6B6785]">
                Tính toán chính xác biên lợi nhuận ròng sau chi phí ads, đóng gói và phí sàn.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-[#fdf8ff] border border-[#E4E1F0]">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            </div>
            <div>
              <h4 className="font-['Inter'] text-[12px] font-bold text-[#1b1735]">AI Copywriter & Tối ưu SEO Chuẩn sàn</h4>
              <p className="font-['Inter'] text-[11px] text-[#6B6785]">
                Tạo mô tả sản phẩm chuẩn SEO cho 3 sàn cùng lúc chỉ với 1 click.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-[#5B3FD9]/5 to-purple-500/5 p-4 rounded-xl border border-[#5B3FD9]/20 mb-6 flex items-baseline justify-between">
          <div>
            <span className="font-['Inter'] text-[12px] text-[#6B6785] block">Gói Pro thường niên</span>
            <span className="font-['Be_Vietnam_Pro'] text-[24px] font-black text-[#5B3FD9]">499.000₫</span>
            <span className="font-['Inter'] text-[12px] text-[#6B6785]"> / tháng (thanh toán năm)</span>
          </div>
          <span className="text-[11px] bg-emerald-500 text-white font-bold px-2 py-0.5 rounded-full">
            Tiết kiệm 30%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-[#E4E1F0] text-[#484555] rounded-xl font-['Inter'] text-[13px] font-semibold hover:bg-[#f7f1ff] transition-all cursor-pointer"
          >
            Để sau
          </button>
          <button
            onClick={() => { navigate('/settings/plans'); onClose(); }}
            className="flex-1 py-3 bg-[#5B3FD9] text-white rounded-xl font-['Inter'] text-[13px] font-bold hover:bg-[#431dc1] shadow-lg shadow-[#5B3FD9]/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
            <span>Nâng cấp ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
