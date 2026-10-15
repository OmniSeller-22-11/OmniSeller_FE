import React, { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { productApi, type ProductDto, type ProductRequest } from '../api/productApi';
import { AiCopilotDock } from '../components/ai/AiCopilotDock';
import { HistoryDrawer } from '../components/ai/HistoryDrawer';
import type { AiInteractionResponse } from '../api/aiApi';

export const ProductEditScreen: React.FC = () => {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const { workspace } = useContext(AuthContext);
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProductRequest>({
    name: '', price: 0, stock: 0,
  });

  // AI states
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState('');
  const [floatingBtn, setFloatingBtn] = useState<{ x: number; y: number; text: string } | null>(null);
  const [restoredInteraction, setRestoredInteraction] = useState<AiInteractionResponse | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!workspace || !productId) return;
    productApi.getProduct(workspace.id, productId).then(res => {
      const p = res.data.data;
      setProduct(p);
      setForm({
        name: p.name,
        description: p.description ?? undefined,
        categoryPath: p.categoryPath ?? undefined,
        brand: p.brand ?? undefined,
        price: p.price,
        originalPrice: p.originalPrice ?? undefined,
        costOfGoods: p.costOfGoods ?? undefined,
        stock: p.stock,
        images: p.images,
        tags: p.tags,
      });
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [workspace, productId]);

  const handleSave = async () => {
    if (!workspace || !productId) return;
    setSaving(true);
    try {
      const res = await productApi.updateProduct(workspace.id, productId, form);
      setProduct(res.data.data);
      navigate('/products');
    } finally {
      setSaving(false);
    }
  };

  const handleTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setFloatingBtn(null);
      return;
    }
    const text = selection.toString().trim();
    if (text.split(/\s+/).length < 3) {
      setFloatingBtn(null);
      return;
    }
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    setFloatingBtn({
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
      text,
    });
  }, []);

  const handleAskAi = () => {
    if (floatingBtn) {
      setSelectedQuote(floatingBtn.text);
      setFloatingBtn(null);
      setIsAiOpen(true);
      setIsHistoryOpen(false);
      setRestoredInteraction(null);
    }
  };

  const openAiManual = () => {
    setSelectedQuote('');
    setIsAiOpen(true);
    setIsHistoryOpen(false);
    setRestoredInteraction(null);
  };

  const handleApplySuggestion = (suggestion: string) => {
    setForm(f => ({ ...f, description: suggestion }));
  };

  const handleHistorySelect = (item: AiInteractionResponse) => {
    setRestoredInteraction(item);
    setSelectedQuote(item.selectedText);
    setIsHistoryOpen(false);
    setIsAiOpen(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFloatingBtn(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-[#fdf8ff] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="w-full min-h-screen bg-[#fdf8ff] flex items-center justify-center">
        <p className="text-[#6B6785]">Không tìm thấy sản phẩm</p>
      </div>
    );
  }

  const contextLabel = product ? `${product.name}` : undefined;
  const sidePanel = isHistoryOpen ? 'history' : isAiOpen ? 'ai' : null;

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] flex">
      {/* Main content */}
      <div className={`flex-1 min-w-0 pb-16 transition-all ${sidePanel ? 'mr-0' : ''}`}>
        <div className="px-6 py-6 flex flex-col gap-6 max-w-[1200px] w-full mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/products')} className="p-2 rounded-lg hover:bg-[#f1ebff] transition-colors">
                <span className="material-symbols-outlined text-[20px] text-[#6B6785]">arrow_back</span>
              </button>
              <div>
                <h1 className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#1b1735]">Chỉnh sửa sản phẩm</h1>
                <p className="font-['Inter'] text-[13px] text-[#6B6785] mt-0.5">
                  <span className="font-mono bg-[#f1ebff] px-1.5 py-0.5 rounded text-[#431dc1]">{product.sku}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={openAiManual}
                className="h-10 px-4 rounded-lg bg-[#f1ebff] border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#ebe5ff] transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                Kiểm tra bằng Trợ lý AI
              </button>
              <button onClick={() => navigate('/products')} className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#484555] font-['Inter'] text-[13px] font-semibold hover:bg-gray-50 transition-colors">
                Huỷ
              </button>
              <button onClick={handleSave} disabled={saving} className="h-10 px-5 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-all shadow-sm disabled:opacity-50">
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* Basic Info */}
              <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-sm">
                <h2 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735] mb-4">Thông tin cơ bản</h2>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Tên sản phẩm</label>
                    <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none" />
                  </div>
                  <div className="relative">
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Mô tả</label>
                    <textarea
                      ref={descriptionRef}
                      value={form.description ?? ''}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      onMouseUp={handleTextSelection}
                      onTouchEnd={handleTextSelection}
                      rows={6}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Danh mục</label>
                      <input value={form.categoryPath ?? ''} onChange={e => setForm(f => ({ ...f, categoryPath: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none" />
                    </div>
                    <div>
                      <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Thương hiệu</label>
                      <input value={form.brand ?? ''} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-sm">
                <h2 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735] mb-4">Giá & Tồn kho</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Giá bán (₫)</label>
                    <input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Giá gốc (₫)</label>
                    <input type="number" value={form.originalPrice ?? ''} onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value ? Number(e.target.value) : undefined }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Giá vốn (₫)</label>
                    <input type="number" value={form.costOfGoods ?? ''} onChange={e => setForm(f => ({ ...f, costOfGoods: e.target.value ? Number(e.target.value) : undefined }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-['Inter'] text-[13px] font-medium text-[#484555] mb-1">Tồn kho</label>
                    <input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none tabular-nums" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="flex flex-col gap-6">
              <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-sm">
                <h2 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735] mb-4">Trạng thái</h2>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-['Inter'] text-[13px] text-[#6B6785]">Trạng thái</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${product.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {product.status === 'active' ? 'Đang bán' : 'Tạm dừng'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-['Inter'] text-[13px] text-[#6B6785]">Tồn kho</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${product.stockStatus === 'safe' ? 'bg-emerald-50 text-emerald-700' : product.stockStatus === 'low' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                      {product.stockStatus === 'safe' ? 'An toàn' : product.stockStatus === 'low' ? 'Sắp hết' : 'Hết hàng'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-['Inter'] text-[13px] text-[#6B6785]">Giá bán</span>
                    <span className="font-['Inter'] text-[14px] font-semibold text-[#1b1735] tabular-nums">{fmt(product.price)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-sm">
                <h2 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735] mb-4">Hành động nhanh</h2>
                <div className="flex flex-col gap-2">
                  <button onClick={() => navigate(`/pricing`)} className="w-full h-9 rounded-lg border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#f1ebff] transition-colors flex items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">calculate</span>
                    Phân tích lợi nhuận
                  </button>
                  <button onClick={() => navigate(`/content-check`)} className="w-full h-9 rounded-lg border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#f1ebff] transition-colors flex items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    Kiểm tra nội dung
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating "Hỏi AI" button */}
      {floatingBtn && (
        <button
          onClick={handleAskAi}
          style={{ position: 'fixed', left: floatingBtn.x, top: floatingBtn.y, transform: 'translate(-50%, -100%)' }}
          className="h-8 px-3 rounded-full bg-white border border-[#E4E1F0] shadow-lg text-[#5B3FD9] font-['Inter'] text-[12px] font-semibold hover:bg-[#5B3FD9] hover:text-white transition-all flex items-center gap-1.5 z-50"
        >
          <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
          Hỏi AI
        </button>
      )}

      {/* AI Panel */}
      {sidePanel === 'ai' && (
        <AiCopilotDock
          selectedText={selectedQuote}
          contextLabel={contextLabel}
          productId={productId}
          onClose={() => { setIsAiOpen(false); setRestoredInteraction(null); }}
          onApply={handleApplySuggestion}
          onOpenHistory={() => { setIsHistoryOpen(true); setIsAiOpen(false); }}
          interaction={restoredInteraction}
        />
      )}

      {/* History Panel */}
      {sidePanel === 'history' && (
        <HistoryDrawer
          onClose={() => { setIsHistoryOpen(false); setIsAiOpen(true); }}
          onSelectItem={handleHistorySelect}
        />
      )}
    </div>
  );
};
