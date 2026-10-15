import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductDto } from '../api/productApi';

interface ProductDrawerProps {
  product: ProductDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ProductDrawer: React.FC<ProductDrawerProps> = ({ product, isOpen, onClose }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'info' | 'stock' | 'actions'>('info');

  if (!product) return null;

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  const stockLabel = product.stockStatus === 'safe'
    ? { text: 'An toàn', color: 'bg-[#EBFDF0] text-[#0E7A3D] border-[#D1FADF]' }
    : product.stockStatus === 'low'
    ? { text: 'Sắp hết', color: 'bg-[#FEF3C7] text-[#8A5A00] border-[#FDE68A]' }
    : { text: 'Hết hàng', color: 'bg-red-50 text-red-700 border-red-200' };

  const tabClass = (tab: string) =>
    `pb-2.5 text-[13px] font-medium transition-colors relative cursor-pointer ${
      activeTab === tab
        ? 'text-[#431DC1] font-bold after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#431DC1]'
        : 'text-[#6B6785] hover:text-[#1B1735]'
    }`;

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-[#1b1735]/40 backdrop-blur-[2px] z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`fixed top-0 right-0 h-full w-[440px] max-w-full bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col border-l border-[#E6E4EE] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 px-5 bg-[#F7F6FA] flex items-center justify-between border-b border-[#E6E4EE] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#5B3FD9] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[22px]">inventory_2</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-['Be_Vietnam_Pro'] text-[15px] text-[#1B1735] font-bold truncate">
                  {product.name}
                </h2>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap border ${stockLabel.color}`}>
                  {stockLabel.text}
                </span>
              </div>
              <span className="text-[12px] text-[#6B6785] mt-0.5 font-mono">{product.sku}</span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg text-[#6B6785] hover:text-[#1B1735] hover:bg-[#F1EBFF] flex items-center justify-center transition-colors cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-5 pt-2 bg-[#F7F6FA] flex items-center gap-6 border-b border-[#E6E4EE] flex-shrink-0">
          <button type="button" onClick={() => setActiveTab('info')} className={tabClass('info')}>Thông tin</button>
          <button type="button" onClick={() => setActiveTab('stock')} className={tabClass('stock')}>Tồn kho ({product.stock})</button>
          <button type="button" onClick={() => setActiveTab('actions')} className={tabClass('actions')}>Hành động</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {activeTab === 'info' && (
            <div className="flex flex-col gap-4">
              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2 bg-[#F8F7FC] p-3 rounded-xl border border-[#E6E4EE] text-center">
                <div className="flex flex-col">
                  <span className="text-[11px] text-[#6B6785]">Giá bán</span>
                  <span className="font-bold text-[#1B1735] text-[13px] mt-0.5 tabular-nums">{fmt(product.price)}</span>
                </div>
                <div className="flex flex-col border-l border-[#E6E4EE] pl-1">
                  <span className="text-[11px] text-[#6B6785]">Giá gốc</span>
                  <span className="font-bold text-[#1B1735] text-[13px] mt-0.5 tabular-nums">{product.originalPrice ? fmt(product.originalPrice) : '—'}</span>
                </div>
                <div className="flex flex-col border-l border-[#E6E4EE] pl-1">
                  <span className="text-[11px] text-[#6B6785]">Giá vốn</span>
                  <span className="font-bold text-[#0E7A3D] text-[13px] mt-0.5 tabular-nums">{product.costOfGoods ? fmt(product.costOfGoods) : '—'}</span>
                </div>
              </div>

              {/* Description */}
              {product.description && (
                <div className="p-4 rounded-xl bg-[#F8F7FC] flex flex-col gap-2 border border-[#E6E4EE]">
                  <span className="text-[11px] text-[#6B6785] uppercase tracking-wider font-bold">Mô tả sản phẩm</span>
                  <p className="text-[13px] text-[#1B1735] leading-relaxed">{product.description}</p>
                </div>
              )}

              {/* Details */}
              <div className="flex flex-col gap-2 text-[12px]">
                {product.categoryPath && (
                  <div className="flex justify-between py-2 border-b border-[#F0EEF7]">
                    <span className="text-[#6B6785]">Danh mục:</span>
                    <span className="font-semibold text-[#1B1735]">{product.categoryPath}</span>
                  </div>
                )}
                {product.brand && (
                  <div className="flex justify-between py-2 border-b border-[#F0EEF7]">
                    <span className="text-[#6B6785]">Thương hiệu:</span>
                    <span className="font-semibold text-[#1B1735]">{product.brand}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b border-[#F0EEF7]">
                  <span className="text-[#6B6785]">Trạng thái:</span>
                  <span className="font-semibold text-[#1B1735] capitalize">{product.status === 'active' ? 'Đang bán' : 'Tạm dừng'}</span>
                </div>
              </div>

              {/* Tags */}
              {product.tags.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-[#6B6785] uppercase tracking-wider font-bold">Từ khoá (Tags)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {product.tags.map((t, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-full bg-[#F1EBFF] text-[#431DC1] text-[11px] font-medium">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'stock' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 rounded-xl bg-[#F8F7FC] flex justify-between items-center border border-[#E6E4EE]">
                <div>
                  <div className="text-[13px] font-bold text-[#1B1735]">Tồn kho khả dụng</div>
                  <div className="text-[11px] text-[#6B6785]">Tổng tồn các kênh sàn</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#1B1735] text-[14px] tabular-nums">{product.stock} chiếc</div>
                  <div className={`text-[11px] font-medium ${product.stockStatus === 'low' ? 'text-[#8A5A00]' : product.stockStatus === 'out' ? 'text-red-600' : 'text-[#0E7A3D]'}`}>
                    {product.stockStatus === 'safe' ? 'Mức an toàn' : product.stockStatus === 'low' ? 'Sắp hết hàng' : 'Hết hàng'}
                  </div>
                </div>
              </div>

              {product.costOfGoods && (
                <div className="p-3.5 rounded-xl bg-[#F8F7FC] flex justify-between items-center border border-[#E6E4EE]">
                  <div>
                    <div className="text-[13px] font-bold text-[#1B1735]">Biên lợi nhuận ước tính</div>
                    <div className="text-[11px] text-[#6B6785]">Giá bán - Giá vốn</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#0E7A3D] text-[14px] tabular-nums">{fmt(product.price - product.costOfGoods)}</div>
                    <div className="text-[11px] text-[#6B6785] tabular-nums">
                      {((product.price - product.costOfGoods) / product.price * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'actions' && (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => { onClose(); navigate(`/products/${product.id}/edit`); }}
                className="w-full p-3.5 rounded-xl bg-white border border-[#E6E4EE] hover:border-[#431DC1] hover:bg-[#FAF8FF] transition-all flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F1EBFF] text-[#431DC1] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">edit</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold text-[13px] text-[#1B1735]">Chỉnh sửa sản phẩm</div>
                  <div className="text-[11px] text-[#6B6785]">Cập nhật thông tin, giá, tồn kho</div>
                </div>
              </button>
              <button
                onClick={() => { onClose(); navigate('/pricing'); }}
                className="w-full p-3.5 rounded-xl bg-white border border-[#E6E4EE] hover:border-[#431DC1] hover:bg-[#FAF8FF] transition-all flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F1EBFF] text-[#431DC1] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">calculate</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold text-[13px] text-[#1B1735]">Phân tích lợi nhuận</div>
                  <div className="text-[11px] text-[#6B6785]">Waterfall P&L theo sàn</div>
                </div>
              </button>
              <button
                onClick={() => { onClose(); navigate('/content-check'); }}
                className="w-full p-3.5 rounded-xl bg-white border border-[#E6E4EE] hover:border-[#431DC1] hover:bg-[#FAF8FF] transition-all flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F1EBFF] text-[#431DC1] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">verified</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold text-[13px] text-[#1B1735]">Kiểm tra nội dung</div>
                  <div className="text-[11px] text-[#6B6785]">Quét tuân thủ nội dung sàn</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F8F7FC] border-t border-[#E6E4EE] flex items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => { onClose(); navigate(`/products/${product.id}/edit`); }}
            className="flex-1 h-10 px-4 rounded-xl bg-white text-[#1B1735] border border-[#E6E4EE] hover:bg-[#F1EBFF] font-medium text-[13px] transition-colors cursor-pointer"
          >
            Chỉnh sửa
          </button>
          <button
            type="button"
            onClick={() => { onClose(); navigate('/pricing'); }}
            className="flex-1 h-10 px-4 rounded-xl bg-[#431DC1] text-white hover:bg-[#5B3FD9] font-semibold text-[13px] shadow-sm transition-colors cursor-pointer"
          >
            Phân tích P&L
          </button>
        </div>
      </aside>
    </>
  );
};
