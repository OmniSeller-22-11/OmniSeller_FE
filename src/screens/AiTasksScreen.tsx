import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const AiTasksScreen: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'content' | 'pricing' | 'assistant'>('content');
  const [sampleContent, setSampleContent] = useState(
    'Nồi chiên không dầu đỉnh cao cam kết trị dứt điểm mọi bệnh mỡ máu, bảo hành vĩnh viễn không đối thủ!'
  );
  const [scanResult, setScanResult] = useState<{
    status: 'warning' | 'clean' | 'none';
    flaggedWords: string[];
    recommendations: string[];
  }>({
    status: 'warning',
    flaggedWords: ['trị dứt điểm mọi bệnh', 'vĩnh viễn không đối thủ', 'đỉnh cao'],
    recommendations: [
      'Shopee cấm các từ ngữ cam kết tuyệt đối: "trị dứt điểm", "vĩnh viễn không đối thủ".',
      'TikTok Shop: Cần thay bằng "Hỗ trợ giảm đến 85% lượng dầu mỡ thừa khi nấu nướng".',
      'Đề xuất tiêu đề chuẩn SEO: "Nồi chiên không dầu điện tử 6.5L nướng đối lưu đa năng chính hãng".',
    ],
  });

  // Assistant interactive simulator
  const [assistantQuestion, setAssistantQuestion] = useState(
    'Tại sao biên lợi nhuận Shopee tháng này giảm 3% so với TikTok Shop?'
  );
  const [assistantAnswer, setAssistantAnswer] = useState(
    'Dựa trên phân tích 142 đơn hàng gần nhất: Shopee đã tăng 1.5% phí cố định thanh toán từ ngày 01/10, đồng thời tỷ lệ khách hàng sử dụng Voucher Extra 50k trên gian hàng "Shopee • 22.11 Official" chiếm 68% doanh số. Đề xuất: Bạn nên điều chỉnh giá niêm yết thêm 20.000₫ cho các sản phẩm SKU gia dụng để bù trừ khoản phí sàn này.'
  );
  const [isAsking, setIsAsking] = useState(false);

  const handleAskAi = () => {
    setIsAsking(true);
    setTimeout(() => {
      setIsAsking(false);
      setAssistantAnswer(
        `Phân tích cho câu hỏi: "${assistantQuestion}":\n\n1. Doanh thu đang tập trung tại gian hàng Shopee Official với 62% tỷ trọng.\n2. Tồn kho SKU MX-MINI-01 còn 64 cái, tốc độ bán 12 cái/ngày. Nên tạo chương trình Flash-sale lúc 20:00 ngày 15/10 để kích cầu.\n3. Biên lợi nhuận ròng hiện đạt 24.8%, vượt 2.3% so với trung bình ngành gia dụng.`
      );
    }, 900);
  };

  const handleScanContent = () => {
    setScanResult({
      status: 'clean',
      flaggedWords: [],
      recommendations: [
        'Nội dung đã được chuẩn hóa theo quy chuẩn Shopee Mall & TikTok Shop Shop Safe Content.',
        'Độ dài tiêu đề tối ưu: 65/120 ký tự.',
      ],
    });
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
                Trung tâm Tác vụ AI (OmniSeller AI)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#5B3FD9] text-white font-['Inter'] text-[11px] font-semibold">
                3 công cụ tự động
              </span>
            </div>
            <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
              Tự động kiểm tra nội dung vi phạm sàn, phân tích biên lợi nhuận ròng và giải đáp thông minh
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/settings/plans')}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#1b1735] font-['Inter'] text-[13px] font-medium hover:bg-[#ebe5ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">workspace_premium</span>
              <span>Hạn mức: Còn 182 lượt</span>
            </button>
          </div>
        </div>

        {/* Task Hub Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { icon: 'calculate', label: 'Lợi nhuận P&L', desc: 'Waterfall theo sàn', route: '/pricing', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { icon: 'campaign', label: 'Quảng cáo', desc: 'ROAS & chiến dịch', route: '/ads', color: 'text-blue-700 bg-blue-50 border-blue-200' },
            { icon: 'loyalty', label: 'Khuyến mãi', desc: 'Voucher & giảm giá', route: '/promotions', color: 'text-amber-700 bg-amber-50 border-amber-200' },
            { icon: 'verified', label: 'Kiểm tra nội dung', desc: 'Quét tuân thủ sàn', route: '/content-check', color: 'text-purple-700 bg-purple-50 border-purple-200' },
            { icon: 'bar_chart', label: 'Báo cáo', desc: 'GMV, đơn, lợi nhuận', route: '/report', color: 'text-rose-700 bg-rose-50 border-rose-200' },
          ].map(item => (
            <button
              key={item.route}
              onClick={() => navigate(item.route)}
              className={`p-3.5 rounded-xl border ${item.color} flex flex-col items-start gap-1.5 hover:shadow-md transition-all cursor-pointer text-left`}
            >
              <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
              <span className="font-['Be_Vietnam_Pro'] text-[13px] font-bold">{item.label}</span>
              <span className="text-[11px] opacity-70">{item.desc}</span>
            </button>
          ))}
        </div>

        {/* AI Tabs */}
        <div className="flex items-center gap-2 bg-[#f1ebff] p-1.5 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('content')}
            className={`px-4 py-2 rounded-lg font-['Inter'] text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'content'
                ? 'bg-[#5B3FD9] text-white shadow-xs'
                : 'text-[#484555] hover:text-[#1b1735]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            <span>1. Kiểm tra nội dung tự động</span>
          </button>

          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 rounded-lg font-['Inter'] text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pricing'
                ? 'bg-[#5B3FD9] text-white shadow-xs'
                : 'text-[#484555] hover:text-[#1b1735]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">query_stats</span>
            <span>2. Phân tích lợi nhuận theo kênh</span>
          </button>

          <button
            onClick={() => setActiveTab('assistant')}
            className={`px-4 py-2 rounded-lg font-['Inter'] text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'assistant'
                ? 'bg-[#5B3FD9] text-white shadow-xs'
                : 'text-[#484555] hover:text-[#1b1735]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span>3. Trợ lý AI bôi đen để hỏi</span>
          </button>
        </div>

        {/* Tab 1: Kiểm tra nội dung tự động */}
        {activeTab === 'content' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735] mb-1">
                  Kiểm duyệt nội dung trước khi đẩy lên sàn
                </h3>
                <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-4">
                  Phát hiện từ khóa nhạy cảm, từ cấm quảng cáo, tuyên bố quá mức gây khóa shop
                </p>

                <div className="space-y-3">
                  <label className="block text-[13px] font-medium text-[#1b1735] font-['Inter']">
                    Tiêu đề hoặc mô tả sản phẩm:
                  </label>
                  <textarea
                    rows={5}
                    value={sampleContent}
                    onChange={(e) => setSampleContent(e.target.value)}
                    className="w-full p-3.5 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[13px] text-[#1b1735] focus:outline-none focus:border-[#5B3FD9]"
                  ></textarea>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E4E1F0] mt-4">
                <span className="font-['Inter'] text-[12px] text-[#6B6785]">
                  Hỗ trợ Shopee Mall, TikTok Shop VN & WooCommerce
                </span>
                <button
                  onClick={handleScanContent}
                  className="px-4 py-2 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-[18px]">search_check</span>
                  <span>Quét vi phạm ngay</span>
                </button>
              </div>
            </div>

            {/* Results Panel */}
            <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#E4E1F0]">
                  <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    Kết quả đánh giá từ OmniSeller AI
                  </h3>
                  {scanResult.status === 'warning' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-[#8A5A00] text-[11px] font-semibold">
                      Phát hiện 3 lỗi cần sửa
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#0E7A3D] text-[11px] font-semibold">
                      Nội dung an toàn 100%
                    </span>
                  )}
                </div>

                <div className="py-4 space-y-4">
                  {scanResult.flaggedWords.length > 0 && (
                    <div>
                      <span className="font-['Inter'] text-[12px] font-semibold text-rose-600 block mb-2">
                        Từ ngữ vi phạm quy định sàn:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {scanResult.flaggedWords.map((word, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[12px] font-medium"
                          >
                            ✕ {word}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="font-['Inter'] text-[12px] font-semibold text-[#1b1735] block mb-2">
                      Đề xuất chỉnh sửa thông minh:
                    </span>
                    <ul className="space-y-2">
                      {scanResult.recommendations.map((rec, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 font-['Inter'] text-[13px] text-[#484555] bg-[#f7f1ff] p-2.5 rounded-lg border border-[#E4E1F0]/60"
                        >
                          <span className="material-symbols-outlined text-[16px] text-[#431dc1] shrink-0 mt-0.5">
                            check_circle
                          </span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E1F0]">
                <button
                  onClick={() => {
                    setSampleContent(
                      'Nồi chiên không dầu điện tử 6.5L nướng đối lưu đa năng, hỗ trợ giảm đến 85% lượng dầu mỡ thừa khi nấu nướng, chính hãng bảo hành 12 tháng.'
                    );
                    setScanResult({
                      status: 'clean',
                      flaggedWords: [],
                      recommendations: [
                        'Đã áp dụng mẫu câu chuẩn hóa. Tiêu đề sẵn sàng đăng bán!',
                      ],
                    });
                  }}
                  className="w-full py-2 rounded-lg bg-[#f1ebff] hover:bg-[#ebe5ff] text-[#431dc1] font-['Inter'] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Áp dụng đề xuất AI tự động
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Phân tích lợi nhuận theo kênh */}
        {activeTab === 'pricing' && (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs space-y-6">
            <div>
              <h3 className="font-['Be_Vietnam_Pro'] text-[18px] font-semibold text-[#1b1735]">
                Phân tích lợi nhuận ròng sau chi phí sàn (P&L Breakdown)
              </h3>
              <p className="font-['Inter'] text-[13px] text-[#6B6785]">
                Tự động trừ phí cố định, phí thanh toán, phí dịch vụ Freeship Extra theo chính sách từng sàn
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Shopee breakdown */}
              <div className="p-5 rounded-xl border border-[#EE4D2D]/30 bg-orange-50/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-['Be_Vietnam_Pro'] font-bold text-[#EE4D2D]">Shopee Official</span>
                  <span className="text-[12px] font-semibold bg-orange-100 text-[#EE4D2D] px-2 py-0.5 rounded-full">
                    62% doanh số
                  </span>
                </div>
                <div className="space-y-1.5 font-['Inter'] text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá bán trung bình:</span>
                    <span className="font-semibold text-[#1b1735]">420.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá vốn (COGS):</span>
                    <span className="text-[#1b1735]">250.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Phí cố định + TT (10.5%):</span>
                    <span className="text-rose-600">-44.100₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Phí đóng gói & VC:</span>
                    <span className="text-[#1b1735]">-21.000₫</span>
                  </div>
                  <div className="pt-2 border-t border-[#EE4D2D]/20 flex justify-between font-bold text-[14px]">
                    <span className="text-[#1b1735]">Lợi nhuận ròng:</span>
                    <span className="text-emerald-600">104.900₫ (24.9%)</span>
                  </div>
                </div>
              </div>

              {/* TikTok Shop breakdown */}
              <div className="p-5 rounded-xl border border-stone-300 bg-stone-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-['Be_Vietnam_Pro'] font-bold text-[#161823]">TikTok Shop</span>
                  <span className="text-[12px] font-semibold bg-stone-200 text-stone-800 px-2 py-0.5 rounded-full">
                    29% doanh số
                  </span>
                </div>
                <div className="space-y-1.5 font-['Inter'] text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá bán trung bình:</span>
                    <span className="font-semibold text-[#1b1735]">419.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá vốn (COGS):</span>
                    <span className="text-[#1b1735]">250.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Phí sàn + Affiliate (11.5%):</span>
                    <span className="text-rose-600">-48.185₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Phí đóng gói & VC:</span>
                    <span className="text-[#1b1735]">-21.000₫</span>
                  </div>
                  <div className="pt-2 border-t border-stone-300 flex justify-between font-bold text-[14px]">
                    <span className="text-[#1b1735]">Lợi nhuận ròng:</span>
                    <span className="text-emerald-600">99.815₫ (23.8%)</span>
                  </div>
                </div>
              </div>

              {/* Website breakdown */}
              <div className="p-5 rounded-xl border border-amber-300 bg-amber-50/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-['Be_Vietnam_Pro'] font-bold text-[#B45309]">Website 2211.vn</span>
                  <span className="text-[12px] font-semibold bg-amber-100 text-[#B45309] px-2 py-0.5 rounded-full">
                    9% doanh số
                  </span>
                </div>
                <div className="space-y-1.5 font-['Inter'] text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá bán trung bình:</span>
                    <span className="font-semibold text-[#1b1735]">440.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Giá vốn (COGS):</span>
                    <span className="text-[#1b1735]">250.000₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Cổng thanh toán (1.8%):</span>
                    <span className="text-rose-600">-7.920₫</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6785]">Phí đóng gói & VC:</span>
                    <span className="text-[#1b1735]">-22.000₫</span>
                  </div>
                  <div className="pt-2 border-t border-amber-300 flex justify-between font-bold text-[14px]">
                    <span className="text-[#1b1735]">Lợi nhuận ròng:</span>
                    <span className="text-emerald-600">160.080₫ (36.4%)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#f7f1ff] flex items-center justify-between border border-[#E4E1F0]">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#431dc1] text-[24px]">insights</span>
                <span className="font-['Inter'] text-[13px] text-[#1b1735]">
                  AI Đề xuất: Nên kéo traffic từ TikTok Live về mua trực tiếp tại Website 2211.vn để tối ưu biên lợi nhuận ròng thêm <strong>+12.6%</strong>.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Trợ lý AI bôi đen để hỏi */}
        {activeTab === 'assistant' && (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs space-y-6">
            <div>
              <h3 className="font-['Be_Vietnam_Pro'] text-[18px] font-semibold text-[#1b1735]">
                Trợ lý AI bôi đen để hỏi (Contextual AI Assistant)
              </h3>
              <p className="font-['Inter'] text-[13px] text-[#6B6785]">
                Bôi đen bất kỳ đoạn văn bản, con số SKU, doanh thu nào trên màn hình, AI sẽ lập tức trả lời!
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-[13px] font-medium text-[#1b1735] font-['Inter']">
                Nhập câu hỏi hoặc chọn câu hỏi mẫu:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={assistantQuestion}
                  onChange={(e) => setAssistantQuestion(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] text-[#1b1735] focus:outline-none focus:border-[#5B3FD9]"
                />
                <button
                  onClick={handleAskAi}
                  disabled={isAsking}
                  className="px-5 py-2.5 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[14px] font-semibold hover:bg-[#431dc1] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60"
                >
                  <span className={`material-symbols-outlined text-[18px] ${isAsking ? 'animate-spin' : ''}`}>
                    {isAsking ? 'refresh' : 'send'}
                  </span>
                  <span>Hỏi AI</span>
                </button>
              </div>

              {/* Sample Queries */}
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <span className="font-['Inter'] text-[12px] text-[#6B6785]">Gợi ý:</span>
                {[
                  'So sánh phí sàn Shopee vs TikTok',
                  'Sản phẩm nào sắp hết hàng trong 7 ngày tới?',
                  'Dự báo doanh thu tuần tới',
                ].map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setAssistantQuestion(q);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#f1ebff] hover:bg-[#ebe5ff] text-[#431dc1] font-['Inter'] text-[11px] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Answer Display */}
            <div className="p-5 rounded-xl bg-[#f7f1ff] border border-[#E4E1F0] space-y-3">
              <div className="flex items-center gap-2 text-[#431dc1] font-['Be_Vietnam_Pro'] text-[14px] font-bold">
                <span className="material-symbols-outlined text-[20px]">psychology</span>
                <span>Câu trả lời từ OmniSeller AI:</span>
              </div>
              <p className="font-['Inter'] text-[14px] text-[#1b1735] leading-relaxed whitespace-pre-line">
                {assistantAnswer}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
