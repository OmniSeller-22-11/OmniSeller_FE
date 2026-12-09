import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import type { ProductDto } from '../api/productApi';
import { formatCount, formatVnd } from '../utils/format';

interface ProductDrawerProps {
  product: ProductDto | null;
  isOpen: boolean;
  onClose: () => void;
}

const STOCK_COPY: Record<string, { label: string; hint: string; className: string }> = {
  safe: { label: 'Còn hàng', hint: 'Tồn kho ở mức an toàn', className: 'bg-success-container text-success' },
  low: { label: 'Sắp hết', hint: 'Nên nhập thêm trong vài ngày tới', className: 'bg-warning-container text-warning' },
  out: { label: 'Hết hàng', hint: 'Khách không đặt được trên các kênh', className: 'bg-error-container text-on-error-container' },
};

export const ProductDrawer: React.FC<ProductDrawerProps> = ({ product, isOpen, onClose }) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(frame);
      previous?.focus();
    };
  }, [isOpen, onClose]);

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const stock = product ? STOCK_COPY[product.stockStatus] ?? STOCK_COPY.safe : STOCK_COPY.safe;
  const profit = product && product.costOfGoods !== null && product.costOfGoods !== undefined ? product.price - product.costOfGoods : null;
  const marginPct = product && profit !== null && product.price > 0 ? Math.round((profit / product.price) * 100) : null;

  return (
    <AnimatePresence>
      {isOpen && product && (
        <div className="fixed inset-0 z-[70]">
          <motion.button
            type="button"
            aria-label="Đóng chi tiết sản phẩm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-brand-ink/40 backdrop-blur-[2px] cursor-default"
          />
          <motion.aside
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            className="absolute top-0 right-0 h-full w-[460px] max-w-full bg-brand-paper flex flex-col outline-none shadow-[-30px_0_60px_-30px_rgba(20,20,20,0.5)]"
          >
            <header className="px-6 pt-6 pb-5 bg-white border-b border-brand-line">
              <div className="flex items-start gap-4">
                {product.images.length > 0 ? (
                  <img src={product.images[0]} alt="" className="w-16 h-16 rounded-[16px] object-cover bg-brand-sand shrink-0" />
                ) : (
                  <span className="w-16 h-16 rounded-[16px] bg-brand-ink text-brand-kraft font-display font-extrabold text-[24px] flex items-center justify-center shrink-0">
                    {product.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-brand-ink">{product.name}</h2>
                  <p className="mt-1 text-[13px] text-brand-muted">
                    {product.sku}
                    {product.categoryPath ? ` · ${product.categoryPath}` : ''}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold ${stock.className}`}>{stock.label}</span>
                    <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold bg-brand-sand text-brand-ink">
                      {product.status === 'paused' ? 'Đang tạm ẩn' : 'Đang bán'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[21px]">close</span>
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
              <section aria-label="Giá" className="grid grid-cols-3 rounded-[18px] bg-white border border-brand-line divide-x divide-brand-line">
                {[
                  { label: 'Giá bán', value: formatVnd(product.price), strong: true },
                  { label: 'Giá niêm yết', value: product.originalPrice ? formatVnd(product.originalPrice) : 'Chưa có', strong: false },
                  { label: 'Giá vốn', value: product.costOfGoods ? formatVnd(product.costOfGoods) : 'Chưa nhập', strong: false },
                ].map((cell) => (
                  <div key={cell.label} className="px-3 py-3.5">
                    <p className="text-[12px] text-brand-muted">{cell.label}</p>
                    <p className={`mt-1 text-[15px] tabular-nums ${cell.strong ? 'font-bold text-brand-ink' : 'font-semibold text-brand-ink/80'}`}>{cell.value}</p>
                  </div>
                ))}
              </section>

              <section aria-label="Lãi gộp" className="rounded-[18px] bg-white border border-brand-line p-4">
                {profit !== null && marginPct !== null ? (
                  <>
                    <div className="flex items-baseline justify-between">
                      <p className="text-[14px] font-semibold text-brand-ink">Lãi gộp mỗi sản phẩm</p>
                      <p className={`font-display text-[20px] font-bold tabular-nums ${profit < 0 ? 'text-brand-accent' : 'text-success'}`}>{formatVnd(profit)}</p>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-brand-sand overflow-hidden">
                      <div className={`h-full rounded-full ${marginPct < 15 ? 'bg-brand-accent' : 'bg-success'}`} style={{ width: `${Math.max(2, Math.min(100, marginPct))}%` }} />
                    </div>
                    <p className="mt-2 text-[13px] text-brand-muted">
                      Biên {marginPct}% trước phí sàn, vận chuyển và quảng cáo.{' '}
                      <button type="button" onClick={() => go('/pricing')} className="font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer">
                        Tính lợi nhuận thật
                      </button>
                    </p>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[14px] text-brand-muted">Nhập giá vốn để biết mỗi đơn lãi bao nhiêu.</p>
                    <button
                      type="button"
                      onClick={() => go(`/products/${product.id}/edit`)}
                      className="shrink-0 h-9 px-3.5 rounded-full border border-brand-line text-[13px] font-semibold text-brand-ink hover:border-brand-ink/40 cursor-pointer"
                    >
                      Nhập giá vốn
                    </button>
                  </div>
                )}
              </section>

              <section aria-label="Tồn kho" className="rounded-[18px] bg-white border border-brand-line p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] font-semibold text-brand-ink">Tồn kho chung</p>
                  <p className="text-[13px] text-brand-muted">{stock.hint}</p>
                </div>
                <p className={`font-display text-[26px] font-bold tabular-nums ${product.stockStatus === 'out' ? 'text-brand-accent' : 'text-brand-ink'}`}>{formatCount(product.stock)}</p>
              </section>

              {product.description && (
                <section>
                  <h3 className="text-[14px] font-semibold text-brand-ink">Mô tả</h3>
                  <p className="mt-1.5 text-[14px] leading-[23px] text-brand-ink/80 whitespace-pre-line">{product.description}</p>
                </section>
              )}

              {product.tags.length > 0 && (
                <section>
                  <h3 className="text-[14px] font-semibold text-brand-ink">Từ khóa</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.tags.map((tag) => (
                      <span key={tag} className="h-7 px-3 rounded-full bg-white border border-brand-line text-[13px] text-brand-ink flex items-center">
                        {tag}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              <section className="grid gap-2">
                {[
                  { icon: 'fact_check', label: 'Kiểm tra nội dung', hint: 'Soát từ cấm và từ khóa theo luật từng sàn', path: '/content-check' },
                  { icon: 'auto_awesome', label: 'Nhờ AI viết lại mô tả', hint: 'Giữ đúng giọng thương hiệu, thêm từ khóa mùa vụ', path: '/ai-tasks' },
                ].map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => go(item.path)}
                    className="w-full flex items-center gap-3 rounded-[16px] bg-white border border-brand-line p-3.5 text-left hover:border-brand-ink/30 cursor-pointer transition-colors"
                  >
                    <span className="w-10 h-10 rounded-[12px] bg-brand-sand text-brand-ink flex items-center justify-center">
                      <span className="material-symbols-outlined text-[21px]">{item.icon}</span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] font-semibold text-brand-ink">{item.label}</span>
                      <span className="block text-[13px] text-brand-muted">{item.hint}</span>
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-brand-muted">chevron_right</span>
                  </button>
                ))}
              </section>
            </div>

            <footer className="px-6 py-4 bg-white border-t border-brand-line flex gap-2">
              <button
                type="button"
                onClick={() => go('/pricing')}
                className="flex-1 h-11 rounded-full border border-brand-line text-[14px] font-semibold text-brand-ink hover:border-brand-ink/40 cursor-pointer"
              >
                Tính lợi nhuận
              </button>
              <button
                type="button"
                onClick={() => go(`/products/${product.id}/edit`)}
                className="flex-1 h-11 rounded-full bg-brand-ink text-brand-paper text-[14px] font-semibold hover:bg-[#2E2924] cursor-pointer"
              >
                Sửa sản phẩm
              </button>
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
