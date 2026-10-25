import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { contentApi, type ContentCheckDto } from '../api/contentApi';
import { costProfileApi, type CostProfileDto } from '../api/costProfileApi';
import { aiApi, type AiInteractionResponse } from '../api/aiApi';
import { billingApi, type SubscriptionResponse } from '../api/billingApi';
import { productApi, type ProductDto } from '../api/productApi';

export const AiTasksScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const workspaceId = workspace?.id || '';

  const [activeTab, setActiveTab] = useState<'content' | 'pricing' | 'assistant'>('content');

  // Subscription (AI quota)
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);

  // Tab 1: Content check
  const [contentChecks, setContentChecks] = useState<ContentCheckDto[]>([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');

  // Tab 2: Cost profiles (P&L)
  const [costProfiles, setCostProfiles] = useState<CostProfileDto[]>([]);
  const [costLoading, setCostLoading] = useState(false);

  // Tab 3: AI Assistant
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState<AiInteractionResponse | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState('');

  // Load subscription + products on mount
  useEffect(() => {
    if (!workspaceId) return;

    billingApi.getSubscription(workspaceId)
      .then(res => setSubscription(res.data?.data ?? null))
      .catch(() => {});

    productApi.getProducts(workspaceId, 0, 100)
      .then(res => {
        const page = res.data?.data;
        if (page?.content) setProducts(page.content);
      })
      .catch(() => {});
  }, [workspaceId]);

  // Load content checks when tab = content
  const loadContentChecks = useCallback(() => {
    if (!workspaceId) return;
    setContentLoading(true);
    contentApi.getByWorkspace(workspaceId)
      .then(res => setContentChecks(res.data?.data ?? []))
      .catch(() => setContentChecks([]))
      .finally(() => setContentLoading(false));
  }, [workspaceId]);

  useEffect(() => {
    if (activeTab === 'content') loadContentChecks();
  }, [activeTab, loadContentChecks]);

  // Load cost profiles when tab = pricing
  const loadCostProfiles = useCallback(() => {
    if (!workspaceId) return;
    setCostLoading(true);
    costProfileApi.getByWorkspace(workspaceId)
      .then(res => setCostProfiles(res.data?.data ?? []))
      .catch(() => setCostProfiles([]))
      .finally(() => setCostLoading(false));
  }, [workspaceId]);

  useEffect(() => {
    if (activeTab === 'pricing') loadCostProfiles();
  }, [activeTab, loadCostProfiles]);

  // Trigger content check for selected product
  const handleTriggerCheck = async () => {
    if (!workspaceId || !selectedProductId) return;
    setScanLoading(true);
    setScanError('');
    try {
      await contentApi.triggerCheck(workspaceId, selectedProductId);
      await loadContentChecks();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể quét nội dung. Vui lòng thử lại.';
      setScanError(msg);
    } finally {
      setScanLoading(false);
    }
  };

  // Ask AI
  const handleAskAi = async () => {
    if (!workspaceId || !assistantQuestion.trim()) return;
    setIsAsking(true);
    setAskError('');
    setAssistantAnswer(null);
    try {
      const res = await aiApi.askAi(workspaceId, {
        selectedText: '',
        userQuestion: assistantQuestion.trim(),
      });
      setAssistantAnswer(res.data?.data ?? null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể kết nối AI. Vui lòng thử lại.';
      setAskError(msg);
    } finally {
      setIsAsking(false);
    }
  };

  // Helpers
  const formatVnd = (amount: number): string => {
    if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1).replace('.0', '')}B₫`;
    if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1).replace('.0', '')}M₫`;
    return new Intl.NumberFormat('vi-VN').format(amount) + '₫';
  };

  const resultLabel = (result: string) => {
    switch (result) {
      case 'PASS': return { text: 'Đạt', color: 'text-emerald-600 bg-emerald-50' };
      case 'FAIL': return { text: 'Vi phạm', color: 'text-rose-600 bg-rose-50' };
      case 'WARN': return { text: 'Cảnh báo', color: 'text-amber-600 bg-amber-50' };
      default: return { text: result || '—', color: 'text-gray-500 bg-gray-50' };
    }
  };

  const aiQuotaText = subscription
    ? `Còn ${(subscription.aiQuotaMonthly - subscription.aiUsedCount)} lượt`
    : '—';

  return (
    <div className="w-full min-h-screen bg-surface pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-[28px] font-bold text-on-surface tracking-tight">
                Trung tâm Tác vụ AI (OmniSeller AI)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-white  text-[11px] font-semibold">
                3 công cụ tự động
              </span>
            </div>
            <p className=" text-[14px] text-on-surface-variant mt-0.5">
              Tự động kiểm tra nội dung vi phạm sàn, phân tích biên lợi nhuận ròng và giải đáp thông minh
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/settings/plans')}
              className="h-10 px-4 rounded-lg bg-white border border-outline-border text-on-surface  text-[13px] font-medium hover:bg-surface-container-high transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">workspace_premium</span>
              <span>Hạn mức: {aiQuotaText}</span>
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
              <span className="font-heading text-[13px] font-bold">{item.label}</span>
              <span className="text-[11px] opacity-70">{item.desc}</span>
            </button>
          ))}
        </div>

        {/* AI Tabs */}
        <div className="flex items-center gap-2 bg-surface-container p-1.5 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('content')}
            className={`px-4 py-2 rounded-lg  text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'content'
                ? 'bg-primary-container text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            <span>1. Kiểm tra nội dung tự động</span>
          </button>

          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 rounded-lg  text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pricing'
                ? 'bg-primary-container text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">query_stats</span>
            <span>2. Phân tích lợi nhuận theo sản phẩm</span>
          </button>

          <button
            onClick={() => setActiveTab('assistant')}
            className={`px-4 py-2 rounded-lg  text-[13px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'assistant'
                ? 'bg-primary-container text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span>3. Trợ lý AI bôi đen để hỏi</span>
          </button>
        </div>

        {/* Tab 1: Kiểm tra nội dung tự động */}
        {activeTab === 'content' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trigger panel */}
            <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="font-heading text-[16px] font-semibold text-on-surface mb-1">
                  Kiểm duyệt nội dung trước khi đẩy lên sàn
                </h3>
                <p className=" text-[12px] text-on-surface-muted mb-4">
                  Phát hiện từ khóa nhạy cảm, từ cấm quảng cáo, tuyên bố quá mức gây khóa shop
                </p>

                <div className="space-y-3">
                  <label className="block text-[13px] font-medium text-on-surface ">
                    Chọn sản phẩm để quét:
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full p-3 rounded-lg border border-outline-border  text-[13px] text-on-surface focus:outline-none focus:border-primary-container bg-white"
                  >
                    <option value="">— Chọn sản phẩm —</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name}
                      </option>
                    ))}
                  </select>
                  {scanError && (
                    <p className="text-rose-600 text-[12px] ">{scanError}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-outline-border mt-4">
                <span className=" text-[12px] text-on-surface-muted">
                  Hỗ trợ Shopee Mall, TikTok Shop VN & WooCommerce
                </span>
                <button
                  onClick={handleTriggerCheck}
                  disabled={!selectedProductId || scanLoading}
                  className="px-4 py-2 rounded-lg bg-primary-container text-white  text-[13px] font-semibold hover:bg-primary transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className={`material-symbols-outlined text-[18px] ${scanLoading ? 'animate-spin' : ''}`}>
                    {scanLoading ? 'refresh' : 'search_check'}
                  </span>
                  <span>{scanLoading ? 'Đang quét...' : 'Quét vi phạm ngay'}</span>
                </button>
              </div>
            </div>

            {/* Results Panel */}
            <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-outline-border">
                <h3 className="font-heading text-[16px] font-semibold text-on-surface">
                  Kết quả kiểm tra gần đây
                </h3>
                {contentChecks.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary-container text-[11px] font-semibold">
                    {contentChecks.length} kết quả
                  </span>
                )}
              </div>

              {contentLoading ? (
                <div className="flex-1 flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-primary-container border-t-transparent rounded-full animate-spin" />
                </div>
              ) : contentChecks.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                  <span className="material-symbols-outlined text-[40px] text-outline-variant mb-2">fact_check</span>
                  <p className=" text-[13px] text-on-surface-muted">
                    Chưa có kết quả kiểm tra nào. Chọn sản phẩm và bấm "Quét vi phạm ngay" để bắt đầu.
                  </p>
                </div>
              ) : (
                <div className="py-4 space-y-3 overflow-y-auto max-h-[400px]">
                  {contentChecks.slice(0, 10).map(check => (
                    <div
                      key={check.id}
                      className="p-3 rounded-lg border border-outline-border space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className=" text-[13px] font-semibold text-on-surface">
                          Điểm: {check.score}/{check.maxScore}
                        </span>
                        <span className=" text-[11px] text-on-surface-muted">
                          {new Date(check.checkedAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { label: 'Từ cấm', value: check.bannedWordsResult },
                          { label: 'Tiêu đề', value: check.titleLengthResult },
                          { label: 'SEO', value: check.seoKeywordsResult },
                          { label: 'Quy tắc', value: check.listingRulesResult },
                          { label: 'Định dạng', value: check.formattingResult },
                        ].map(item => {
                          const rl = resultLabel(item.value);
                          return (
                            <span
                              key={item.label}
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${rl.color}`}
                            >
                              {item.label}: {rl.text}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Phân tích lợi nhuận theo sản phẩm */}
        {activeTab === 'pricing' && (
          <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs space-y-6">
            <div>
              <h3 className="font-heading text-[18px] font-semibold text-on-surface">
                Phân tích lợi nhuận ròng sau chi phí sàn (P&L Breakdown)
              </h3>
              <p className=" text-[13px] text-on-surface-muted">
                Tự động tính phí sàn, phí vận chuyển, chi phí quảng cáo theo từng sản phẩm
              </p>
            </div>

            {costLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-6 h-6 border-2 border-primary-container border-t-transparent rounded-full animate-spin" />
              </div>
            ) : costProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline-variant mb-3">calculate</span>
                <p className=" text-[14px] text-on-surface-muted mb-1">
                  Chưa có dữ liệu chi phí nào được thiết lập.
                </p>
                <p className=" text-[12px] text-outline">
                  Vào trang chi tiết sản phẩm để cấu hình chi phí sàn, vận chuyển và quảng cáo.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {costProfiles.map(cp => (
                    <div
                      key={cp.id}
                      className="p-5 rounded-xl border border-outline-border bg-surface space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-heading font-bold text-on-surface text-[14px] block">
                            {cp.productName}
                          </span>
                          <span className=" text-[11px] text-on-surface-muted">
                            {cp.productSku} • {cp.shopName}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1.5  text-[13px]">
                        <div className="flex justify-between">
                          <span className="text-on-surface-muted">Phí sàn:</span>
                          <span className="text-on-surface">{cp.platformFeePct}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-on-surface-muted">Phí vận chuyển:</span>
                          <span className="text-on-surface">{formatVnd(cp.shippingCost)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-on-surface-muted">Chi phí QC/đơn:</span>
                          <span className="text-on-surface">{formatVnd(cp.adCostPerOrder)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-on-surface-muted">Giá hòa vốn:</span>
                          <span className="text-amber-600 font-medium">{formatVnd(cp.breakevenPrice)}</span>
                        </div>
                        <div className="pt-2 border-t border-outline-border flex justify-between font-bold text-[14px]">
                          <span className="text-on-surface">Lợi nhuận ròng:</span>
                          <span className={cp.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                            {formatVnd(cp.netProfit)} ({cp.netMarginPct.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary insight */}
                {costProfiles.length > 0 && (
                  <div className="p-4 rounded-xl bg-surface-container-low flex items-center gap-3 border border-outline-border">
                    <span className="material-symbols-outlined text-primary text-[24px]">insights</span>
                    <span className=" text-[13px] text-on-surface">
                      Biên lợi nhuận trung bình:{' '}
                      <strong>
                        {(costProfiles.reduce((sum, cp) => sum + cp.netMarginPct, 0) / costProfiles.length).toFixed(1)}%
                      </strong>
                      {' '}trên {costProfiles.length} sản phẩm đã cấu hình chi phí.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 3: Trợ lý AI bôi đen để hỏi */}
        {activeTab === 'assistant' && (
          <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs space-y-6">
            <div>
              <h3 className="font-heading text-[18px] font-semibold text-on-surface">
                Trợ lý AI bôi đen để hỏi (Contextual AI Assistant)
              </h3>
              <p className=" text-[13px] text-on-surface-muted">
                Đặt câu hỏi về doanh thu, chi phí, sản phẩm — AI sẽ phân tích và trả lời dựa trên dữ liệu workspace
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-[13px] font-medium text-on-surface ">
                Nhập câu hỏi hoặc chọn câu hỏi mẫu:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={assistantQuestion}
                  onChange={(e) => setAssistantQuestion(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !isAsking) handleAskAi(); }}
                  placeholder="Ví dụ: Sản phẩm nào có biên lợi nhuận cao nhất?"
                  className="flex-1 px-4 py-2.5 rounded-lg border border-outline-border  text-[14px] text-on-surface focus:outline-none focus:border-primary-container"
                />
                <button
                  onClick={handleAskAi}
                  disabled={isAsking || !assistantQuestion.trim()}
                  className="px-5 py-2.5 rounded-lg bg-primary-container text-white  text-[14px] font-semibold hover:bg-primary transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className={`material-symbols-outlined text-[18px] ${isAsking ? 'animate-spin' : ''}`}>
                    {isAsking ? 'refresh' : 'send'}
                  </span>
                  <span>Hỏi AI</span>
                </button>
              </div>

              {/* Sample Queries */}
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <span className=" text-[12px] text-on-surface-muted">Gợi ý:</span>
                {[
                  'So sánh phí sàn Shopee vs TikTok',
                  'Sản phẩm nào sắp hết hàng trong 7 ngày tới?',
                  'Doanh thu tuần này so với tuần trước',
                ].map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAssistantQuestion(q)}
                    className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-container-high text-primary  text-[11px] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Answer Display */}
            {isAsking && (
              <div className="p-5 rounded-xl bg-surface-container-low border border-outline-border flex items-center justify-center gap-3 py-10">
                <div className="w-5 h-5 border-2 border-primary-container border-t-transparent rounded-full animate-spin" />
                <span className=" text-[13px] text-on-surface-muted">AI đang phân tích...</span>
              </div>
            )}

            {askError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700  text-[13px]">
                {askError}
              </div>
            )}

            {assistantAnswer && !isAsking && (
              <div className="p-5 rounded-xl bg-surface-container-low border border-outline-border space-y-3">
                <div className="flex items-center gap-2 text-primary font-heading text-[14px] font-bold">
                  <span className="material-symbols-outlined text-[20px]">psychology</span>
                  <span>Câu trả lời từ OmniSeller AI:</span>
                  {assistantAnswer.verdict && (
                    <span className={`ml-auto px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      assistantAnswer.verdict === 'ok'
                        ? 'bg-emerald-100 text-emerald-700'
                        : assistantAnswer.verdict === 'needs_improvement'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {assistantAnswer.verdict === 'ok' ? 'Tốt' :
                       assistantAnswer.verdict === 'needs_improvement' ? 'Cần cải thiện' : 'Rủi ro'}
                    </span>
                  )}
                </div>

                {assistantAnswer.aiReason && (
                  <p className=" text-[14px] text-on-surface leading-relaxed whitespace-pre-line">
                    {assistantAnswer.aiReason}
                  </p>
                )}

                {assistantAnswer.aiSuggestion && (
                  <div className="mt-2 p-3 rounded-lg bg-white border border-outline-border">
                    <span className=" text-[12px] font-semibold text-primary block mb-1">
                      Đề xuất:
                    </span>
                    <p className=" text-[13px] text-on-surface-variant whitespace-pre-line">
                      {assistantAnswer.aiSuggestion}
                    </p>
                  </div>
                )}
              </div>
            )}

            {!assistantAnswer && !isAsking && !askError && (
              <div className="p-5 rounded-xl bg-surface-container-low border border-outline-border flex flex-col items-center justify-center py-10 text-center">
                <span className="material-symbols-outlined text-[40px] text-outline-variant mb-2">psychology</span>
                <p className=" text-[13px] text-on-surface-muted">
                  Nhập câu hỏi và bấm "Hỏi AI" để nhận phân tích từ OmniSeller AI.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
