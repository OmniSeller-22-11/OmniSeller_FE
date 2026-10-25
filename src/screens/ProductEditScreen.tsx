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
      <div className="w-full min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-3 border-primary-container border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="w-full min-h-screen bg-surface flex items-center justify-center">
        <p className="text-on-surface-muted">Không tìm thấy sản phẩm</p>
      </div>
    );
  }

  const contextLabel = product ? `${product.name}` : undefined;
  const sidePanel = isHistoryOpen ? 'history' : isAiOpen ? 'ai' : null;

  return (
    <div className="w-full min-h-screen bg-surface flex">
      {/* Main content */}
      <div className={`flex-1 min-w-0 pb-16 transition-all ${sidePanel ? 'mr-0' : ''}`}>
        <div className="px-6 py-6 flex flex-col gap-6 max-w-[1200px] w-full mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/products')} className="p-2 rounded-lg hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined text-[20px] text-on-surface-muted">arrow_back</span>
              </button>
              <div>
                <h1 className="font-heading text-[24px] font-bold text-on-surface">Chỉnh sửa sản phẩm</h1>
                <p className=" text-[13px] text-on-surface-muted mt-0.5">
                  <span className="font-mono bg-surface-container px-1.5 py-0.5 rounded text-primary">{product.sku}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={openAiManual}
                className="h-10 px-4 rounded-lg bg-surface-container border border-outline-border text-primary  text-[13px] font-semibold hover:bg-surface-container-high transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                Kiểm tra bằng Trợ lý AI
              </button>
              <button onClick={() => navigate('/products')} className="h-10 px-4 rounded-lg bg-white border border-outline-border text-on-surface-variant  text-[13px] font-semibold hover:bg-gray-50 transition-colors">
                Huỷ
              </button>
              <button onClick={handleSave} disabled={saving} className="h-10 px-5 rounded-lg bg-primary-container text-white  text-[13px] font-semibold hover:bg-primary transition-all shadow-sm disabled:opacity-50">
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* Basic Info */}
              <div className="bg-white rounded-xl border border-outline-border p-6 shadow-sm">
                <h2 className="font-heading text-[16px] font-bold text-on-surface mb-4">Thông tin cơ bản</h2>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Tên sản phẩm</label>
                    <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none" />
                  </div>
                  <div className="relative">
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Mô tả</label>
                    <textarea
                      ref={descriptionRef}
                      value={form.description ?? ''}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      onMouseUp={handleTextSelection}
                      onTouchEnd={handleTextSelection}
                      rows={6}
                      className="w-full px-3 py-2 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Danh mục</label>
                      <input value={form.categoryPath ?? ''} onChange={e => setForm(f => ({ ...f, categoryPath: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none" />
                    </div>
                    <div>
                      <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Thương hiệu</label>
                      <input value={form.brand ?? ''} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="bg-white rounded-xl border border-outline-border p-6 shadow-sm">
                <h2 className="font-heading text-[16px] font-bold text-on-surface mb-4">Giá & Tồn kho</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Giá bán (₫)</label>
                    <input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Giá gốc (₫)</label>
                    <input type="number" value={form.originalPrice ?? ''} onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value ? Number(e.target.value) : undefined }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Giá vốn (₫)</label>
                    <input type="number" value={form.costOfGoods ?? ''} onChange={e => setForm(f => ({ ...f, costOfGoods: e.target.value ? Number(e.target.value) : undefined }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none tabular-nums" />
                  </div>
                  <div>
                    <label className="block  text-[13px] font-medium text-on-surface-variant mb-1">Tồn kho</label>
                    <input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-outline-border  text-[14px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none tabular-nums" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="flex flex-col gap-6">
              <div className="bg-white rounded-xl border border-outline-border p-6 shadow-sm">
                <h2 className="font-heading text-[16px] font-bold text-on-surface mb-4">Trạng thái</h2>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className=" text-[13px] text-on-surface-muted">Trạng thái</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${product.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {product.status === 'active' ? 'Đang bán' : 'Tạm dừng'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className=" text-[13px] text-on-surface-muted">Tồn kho</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${product.stockStatus === 'safe' ? 'bg-emerald-50 text-emerald-700' : product.stockStatus === 'low' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                      {product.stockStatus === 'safe' ? 'An toàn' : product.stockStatus === 'low' ? 'Sắp hết' : 'Hết hàng'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className=" text-[13px] text-on-surface-muted">Giá bán</span>
                    <span className=" text-[14px] font-semibold text-on-surface tabular-nums">{fmt(product.price)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-outline-border p-6 shadow-sm">
                <h2 className="font-heading text-[16px] font-bold text-on-surface mb-4">Hành động nhanh</h2>
                <div className="flex flex-col gap-2">
                  <button onClick={() => navigate(`/pricing`)} className="w-full h-9 rounded-lg border border-outline-border text-primary  text-[13px] font-semibold hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">calculate</span>
                    Phân tích lợi nhuận
                  </button>
                  <button onClick={() => navigate(`/content-check`)} className="w-full h-9 rounded-lg border border-outline-border text-primary  text-[13px] font-semibold hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5">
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
          className="h-8 px-3 rounded-full bg-white border border-outline-border shadow-lg text-primary-container  text-[12px] font-semibold hover:bg-primary-container hover:text-white transition-all flex items-center gap-1.5 z-50"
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
