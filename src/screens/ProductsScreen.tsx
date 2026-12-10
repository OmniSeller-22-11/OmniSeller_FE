import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { productApi, type ProductDto } from '../api/productApi';
import type { ImportReportType } from '../api/shopApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { ProductDrawer } from '../components/ProductDrawer';
import { ReportImportDialog } from '../components/stores/ReportImportDialog';
import { Button, EmptyState, PageContainer, PageHeader, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { formatCount, formatVnd } from '../utils/format';

type StockFilter = 'all' | 'low' | 'out' | 'paused';

const STOCK: Record<string, { label: string; className: string; dot: string }> = {
  safe: { label: 'Còn hàng', className: 'bg-success-container text-success', dot: 'bg-success' },
  low: { label: 'Sắp hết', className: 'bg-warning-container text-warning', dot: 'bg-[#D08A1E]' },
  out: { label: 'Hết hàng', className: 'bg-error-container text-on-error-container', dot: 'bg-error' },
};

function stockMeta(status: string) {
  return STOCK[status] ?? STOCK.safe;
}

function margin(product: ProductDto): number | null {
  if (product.costOfGoods === null || product.costOfGoods === undefined || product.price <= 0) return null;
  return Math.round(((product.price - product.costOfGoods) / product.price) * 100);
}

const ProductTile: React.FC<{ product: ProductDto; size?: 'md' | 'lg' }> = ({ product, size = 'md' }) => {
  const dimension = size === 'lg' ? 'w-14 h-14 rounded-[14px] text-[18px]' : 'w-11 h-11 rounded-[12px] text-[15px]';
  if (product.images.length > 0) {
    return <img src={product.images[0]} alt="" className={`${dimension} object-cover shrink-0 bg-brand-sand`} loading="lazy" />;
  }
  return (
    <span className={`${dimension} shrink-0 bg-brand-sand text-brand-ink font-display font-extrabold flex items-center justify-center`}>
      {product.name.trim().charAt(0).toUpperCase()}
    </span>
  );
};

const PRODUCT_IMPORT: ImportReportType[] = ['products'];

export const ProductsScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops, refreshShops } = useWorkspaceSignals();
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const [drawerProduct, setDrawerProduct] = useState<ProductDto | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const shopFilter = searchParams.get('shop') ?? '';
  const shopFieldId = useId();

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(handle);
  }, [query]);

  const loadProducts = useCallback(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    productApi
      .getProducts(workspace.id, 0, 100, search || undefined, shopFilter || undefined)
      .then((res) => {
        setProducts(res.data.data.content ?? []);
        setTotal(res.data.data.totalElements ?? 0);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace, search, shopFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const counts = useMemo(
    () => ({
      all: products.length,
      low: products.filter((p) => p.stockStatus === 'low').length,
      out: products.filter((p) => p.stockStatus === 'out').length,
      paused: products.filter((p) => p.status === 'paused').length,
    }),
    [products],
  );

  const visible = useMemo(() => {
    if (filter === 'all') return products;
    if (filter === 'paused') return products.filter((p) => p.status === 'paused');
    return products.filter((p) => p.stockStatus === filter);
  }, [products, filter]);

  const openImport = () => {
    if (shops.length === 0) {
      toast('info', 'Kết nối gian hàng trước, rồi nhập file sản phẩm cho gian hàng đó.');
      navigate('/stores');
      return;
    }
    setImportOpen(true);
  };

  const openDrawer = (product: ProductDto) => {
    setDrawerProduct(product);
    setDrawerOpen(true);
  };

  const filters: Array<{ key: StockFilter; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'low', label: 'Sắp hết' },
    { key: 'out', label: 'Hết hàng' },
    { key: 'paused', label: 'Đang tạm ẩn' },
  ];

  const hasAnyProduct = products.length > 0 || search.length > 0 || shopFilter !== '';

  const changeShop = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('shop', value);
    else next.delete('shop');
    setSearchParams(next, { replace: true });
  };

  return (
    <PageContainer>
      <ProductDrawer product={drawerProduct} isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ReportImportDialog
        open={importOpen}
        shops={shops}
        types={PRODUCT_IMPORT}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          loadProducts();
          void refreshShops();
        }}
      />

      <PageHeader
        title="Sản phẩm"
        description="Một kho chung cho Shopee, TikTok Shop và website để tính lãi từng sản phẩm và chấm listing. Thay đổi ở đây chưa tự ghi lên sàn."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/content-check')} leftIcon={<span className="material-symbols-outlined text-[19px]">fact_check</span>}>
              Kiểm tra nội dung
            </Button>
            <Button onClick={openImport} leftIcon={<span className="material-symbols-outlined text-[19px]">upload_file</span>}>
              Nhập từ Seller Center
            </Button>
          </>
        }
      />

      {(hasAnyProduct || loading) && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Lọc theo tồn kho" className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            {filters.map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.key)}
                  className={`h-9 shrink-0 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                    active ? 'bg-brand-ink text-brand-paper' : 'bg-white border border-brand-line text-brand-ink hover:border-brand-ink/30'
                  }`}
                >
                  {item.label}
                  <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] leading-5 tabular-nums ${active ? 'bg-white/15' : 'bg-brand-sand'} ${
                    item.key === 'out' && counts.out > 0 && !active ? 'text-brand-accent' : ''
                  }`}>
                    {counts[item.key]}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center w-full lg:w-auto">
            {shops.length > 1 && (
              <div className="relative">
                <label htmlFor={shopFieldId} className="sr-only">
                  Lọc theo gian hàng
                </label>
                <select
                  id={shopFieldId}
                  value={shopFilter}
                  onChange={(event) => changeShop(event.target.value)}
                  className="w-full sm:w-[220px] h-10 pl-4 pr-9 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink appearance-none cursor-pointer outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10"
                >
                  <option value="">Tất cả gian hàng</option>
                  {shops.map((shop) => (
                    <option key={shop.id} value={shop.id}>
                      {shop.shopName}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-brand-muted">expand_more</span>
              </div>
            )}
            <label className="relative w-full lg:w-[340px]">
              <span className="sr-only">Tìm sản phẩm</span>
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted text-[20px]">search</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm theo tên hoặc SKU"
                className="w-full h-10 pl-11 pr-10 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10 transition-[border-color,box-shadow]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-sand cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </label>
          </div>
        </div>
      )}

      {loading ? (
        <div className="rounded-[22px] bg-white border border-brand-line p-5 flex flex-col gap-4">
          {[0, 1, 2, 3, 4].map((key) => (
            <div key={key} className="flex items-center gap-4">
              <Skeleton className="w-11 h-11 rounded-[12px]" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-1/4" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="cloud_off"
            title="Chưa tải được danh sách sản phẩm"
            description="Máy chủ chưa phản hồi. Kiểm tra kết nối mạng rồi tải lại."
            action={<Button onClick={loadProducts}>Tải lại</Button>}
          />
        </div>
      ) : !hasAnyProduct ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="inventory_2"
            title="Kho chung đang trống"
            description="Nhập file sản phẩm xuất từ Seller Center của Shopee hoặc TikTok Shop để quản lý giá và tồn kho ở một nơi."
            action={
              <>
                <Button onClick={openImport}>Nhập file sản phẩm</Button>
                <Button variant="outline" onClick={() => navigate('/stores')}>
                  Kết nối gian hàng
                </Button>
              </>
            }
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="search_off"
            title={search ? `Không có sản phẩm khớp “${search}”` : 'Không có sản phẩm nào trong nhóm này'}
            description={search ? 'Thử tên ngắn hơn hoặc tìm theo SKU.' : 'Chọn nhóm khác để xem sản phẩm.'}
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                Xem tất cả sản phẩm
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="hidden md:block rounded-[22px] bg-white border border-brand-line overflow-hidden shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-12 text-[13px] text-brand-muted border-b border-brand-line bg-brand-paper/60">
                  <th scope="col" className="pl-5 pr-3 font-medium">Sản phẩm</th>
                  <th scope="col" className="px-3 font-medium text-right">Giá bán</th>
                  <th scope="col" className="px-3 font-medium text-right">Tồn kho</th>
                  <th scope="col" className="px-3 font-medium">Tình trạng</th>
                  <th scope="col" className="pl-3 pr-5 font-medium text-right"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {visible.map((product, index) => {
                  const stock = stockMeta(product.stockStatus);
                  const productMargin = margin(product);
                  return (
                    <motion.tr
                      key={product.id}
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(index, 12) * 0.025, duration: 0.2 }}
                      onClick={() => openDrawer(product)}
                      className="group hover:bg-brand-paper/70 transition-colors cursor-pointer"
                    >
                      <td className="pl-5 pr-3 py-3.5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <ProductTile product={product} />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-brand-ink truncate max-w-[440px]">{product.name}</p>
                            <p className="mt-0.5 flex items-center gap-2 text-[12px] text-brand-muted">
                              <span className="font-medium text-brand-ink/70">{product.sku}</span>
                              {product.categoryPath && <span className="truncate max-w-[260px]">{product.categoryPath}</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        <p className="text-[14px] font-semibold text-brand-ink tabular-nums">{formatVnd(product.price)}</p>
                        {productMargin !== null ? (
                          <p className={`text-[12px] tabular-nums ${productMargin < 15 ? 'text-brand-accent' : 'text-brand-muted'}`}>Lãi gộp {productMargin}%</p>
                        ) : product.originalPrice ? (
                          <p className="text-[12px] text-brand-muted line-through tabular-nums">{formatVnd(product.originalPrice)}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <span className={`text-[14px] font-semibold tabular-nums ${product.stockStatus === 'out' ? 'text-brand-accent' : 'text-brand-ink'}`}>{formatCount(product.stock)}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[12px] font-semibold ${stock.className}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${stock.dot}`} />
                            {stock.label}
                          </span>
                          {product.status === 'paused' && <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold bg-brand-sand text-brand-muted">Tạm ẩn</span>}
                        </div>
                      </td>
                      <td className="pl-3 pr-5 py-3.5 text-right" onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => navigate(`/products/${product.id}/edit`)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-brand-line text-[13px] font-semibold text-brand-ink hover:border-brand-ink/40 hover:bg-white transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">edit</span>
                          Sửa
                        </button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-5 h-12 border-t border-brand-line text-[13px] text-brand-muted">
              <span>
                Đang xem {formatCount(visible.length)} trên {formatCount(total)} sản phẩm
              </span>
              <span className="hidden lg:inline">Bấm vào một dòng để xem chi tiết và giá theo kênh</span>
            </div>
          </div>

          <ul className="md:hidden flex flex-col gap-2.5">
            {visible.map((product) => {
              const stock = stockMeta(product.stockStatus);
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => openDrawer(product)}
                    className="w-full flex items-center gap-3.5 rounded-[18px] bg-white border border-brand-line p-3.5 text-left cursor-pointer active:bg-brand-paper"
                  >
                    <ProductTile product={product} size="lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold text-brand-ink line-clamp-2">{product.name}</span>
                      <span className="mt-1 flex items-center gap-2 text-[13px]">
                        <span className="font-semibold tabular-nums text-brand-ink">{formatVnd(product.price)}</span>
                        <span className="text-brand-muted">·</span>
                        <span className="tabular-nums text-brand-muted">Kho {formatCount(product.stock)}</span>
                      </span>
                      <span className={`mt-1.5 inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[12px] font-semibold ${stock.className}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${stock.dot}`} />
                        {stock.label}
                      </span>
                    </span>
                    <span className="material-symbols-outlined text-[22px] text-brand-muted">chevron_right</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </PageContainer>
  );
};
