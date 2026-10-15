import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { productApi, type ProductDto } from '../api/productApi';
import { ProductDrawer } from '../components/ProductDrawer';
import { ImportFromStoreModal } from '../components/ImportFromStoreModal';

export const ProductsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useContext(AuthContext);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [drawerProduct, setDrawerProduct] = useState<ProductDto | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const loadProducts = () => {
    if (!workspace) return;
    setLoading(true);
    productApi.getProducts(workspace.id, 0, 50, search || undefined).then(res => {
      setProducts(res.data.data.content);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, [workspace, search]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  const stockBadge = (status: string) => {
    if (status === 'safe') return { text: 'An toàn', color: 'text-emerald-700 bg-emerald-50' };
    if (status === 'low') return { text: 'Sắp hết', color: 'text-amber-700 bg-amber-50' };
    return { text: 'Hết hàng', color: 'text-red-700 bg-red-50' };
  };

  const handleOpenDrawer = (p: ProductDto) => {
    setDrawerProduct(p);
    setDrawerOpen(true);
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#211D3B] text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 font-['Inter'] text-[13px]">
          <span className="material-symbols-outlined text-[18px] text-[#12A150]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <ProductDrawer product={drawerProduct} isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ImportFromStoreModal isOpen={importOpen} onClose={() => setImportOpen(false)} onImportComplete={() => { setImportOpen(false); showToast('Đã kéo sản phẩm thành công!'); loadProducts(); }} />

      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
              Danh mục sản phẩm đa kênh
            </h1>
            <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
              Đồng bộ giá, tồn kho và kiểm duyệt nội dung tự động với AI
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setImportOpen(true)}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#f7f1ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">cloud_download</span>
              <span>Kéo từ sàn</span>
            </button>
            <button
              onClick={() => navigate('/ai-tasks')}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#f7f1ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">auto_fix_high</span>
              <span>Kiểm tra AI</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6785] text-[18px]">search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm sản phẩm theo tên..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] bg-white focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none"
          />
        </div>

        {/* Products Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-[#D4D0E8] mb-3 block">inventory_2</span>
            <p className="font-['Inter'] text-[15px] text-[#6B6785] mb-4">Chưa có sản phẩm nào</p>
            <button
              onClick={() => setImportOpen(true)}
              className="h-10 px-5 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-all shadow-sm cursor-pointer"
            >
              Kéo sản phẩm từ sàn
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-[#E4E1F0] overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f7f1ff] h-11 text-[#6B6785] font-['Inter'] text-[12px] uppercase tracking-wider border-b border-[#E4E1F0]">
                    <th className="px-5 font-semibold">Sản phẩm & SKU</th>
                    <th className="px-4 font-semibold text-right">Giá bán</th>
                    <th className="px-4 font-semibold text-center">Tồn kho</th>
                    <th className="px-4 font-semibold text-center">Trạng thái</th>
                    <th className="px-4 font-semibold text-center w-40">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E1F0] text-[14px] font-['Inter']">
                  {products.map(p => {
                    const sb = stockBadge(p.stockStatus);
                    return (
                      <tr key={p.id} className="hover:bg-[#f7f1ff]/50 transition-colors cursor-pointer" onClick={() => handleOpenDrawer(p)}>
                        <td className="px-5 py-4">
                          <div>
                            <p className="font-['Be_Vietnam_Pro'] text-[14px] font-semibold text-[#1b1735]">{p.name}</p>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6B6785]">
                              <span className="font-mono bg-[#f1ebff] px-1.5 py-0.5 rounded text-[#431dc1]">{p.sku}</span>
                              {p.categoryPath && <><span>•</span><span>{p.categoryPath}</span></>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span className="font-semibold text-[#1b1735] tabular-nums">{fmt(p.price)}</span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className="font-semibold text-[#1b1735] tabular-nums">{p.stock}</span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${sb.color}`}>{sb.text}</span>
                        </td>
                        <td className="px-4 py-4 text-center" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => navigate(`/products/${p.id}/edit`)}
                              className="px-3 py-1.5 rounded-lg border border-[#E4E1F0] hover:bg-[#f1ebff] text-[#431dc1] font-['Inter'] text-[12px] font-semibold transition-colors cursor-pointer"
                              type="button"
                            >
                              Sửa
                            </button>
                            <button
                              onClick={() => handleOpenDrawer(p)}
                              className="px-3 py-1.5 rounded-lg border border-[#E4E1F0] hover:bg-[#f1ebff] text-[#6B6785] font-['Inter'] text-[12px] font-semibold transition-colors cursor-pointer"
                              type="button"
                            >
                              Chi tiết
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
