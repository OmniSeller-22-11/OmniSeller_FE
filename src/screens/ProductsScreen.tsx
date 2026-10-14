import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface ProductItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  priceShopee: string;
  priceTiktok: string;
  priceWeb: string;
  stock: number;
  complianceStatus: 'pass' | 'warning' | 'checking';
  complianceNote: string;
}

export const ProductsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductItem[]>([
    {
      id: 'p-1',
      name: 'Máy xay mini đa năng 300W cầm tay',
      sku: 'MX-MINI-01',
      category: 'Gia dụng bếp',
      priceShopee: '420.000₫',
      priceTiktok: '419.000₫',
      priceWeb: '440.000₫',
      stock: 64,
      complianceStatus: 'pass',
      complianceNote: 'Đạt chuẩn nội dung cả 3 sàn',
    },
    {
      id: 'p-2',
      name: 'Bình giữ nhiệt inox 316 900ml cao cấp',
      sku: 'BGN-900ML-BLACK',
      category: 'Gia dụng đời sống',
      priceShopee: '289.000₫',
      priceTiktok: '285.000₫',
      priceWeb: '295.000₫',
      stock: 45,
      complianceStatus: 'pass',
      complianceNote: 'Hình ảnh & mô tả chuẩn SEO sàn',
    },
    {
      id: 'p-3',
      name: 'Nồi chiên không dầu điện tử 6.5L nướng đối lưu',
      sku: 'NCKD-65L-PRO',
      category: 'Thiết bị nhà bếp',
      priceShopee: '1.250.000₫',
      priceTiktok: '1.240.000₫',
      priceWeb: '1.290.000₫',
      stock: 18,
      complianceStatus: 'warning',
      complianceNote: 'TikTok: Cần bổ sung nhãn năng lượng',
    },
    {
      id: 'p-4',
      name: 'Chảo chống dính vân đá đáy từ 24cm',
      sku: 'CHAO-VD-24',
      category: 'Đồ dùng nấu nướng',
      priceShopee: '195.000₫',
      priceTiktok: '190.000₫',
      priceWeb: '210.000₫',
      stock: 82,
      complianceStatus: 'pass',
      complianceNote: 'Đã tối ưu từ khóa tìm kiếm',
    },
  ]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleRunAiCheck = (id: string) => {
    setProducts(prev =>
      prev.map(p =>
        p.id === id ? { ...p, complianceStatus: 'checking', complianceNote: 'Đang phân tích...' } : p
      )
    );

    setTimeout(() => {
      setProducts(prev =>
        prev.map(p =>
          p.id === id
            ? { ...p, complianceStatus: 'pass', complianceNote: 'AI đã kiểm duyệt: 100% tuân thủ quy chế' }
            : p
        )
      );
      showToast('Kiểm tra nội dung tự động AI hoàn tất!');
    }, 1200);
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#211D3B] text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 font-['Inter'] text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-[#12A150]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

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
              onClick={() => navigate('/ai-tasks')}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[13px] font-semibold hover:bg-[#f7f1ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">auto_fix_high</span>
              <span>Kiểm tra hàng loạt với AI</span>
            </button>
            <button
              onClick={() => navigate('/stores')}
              className="h-10 px-4 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">sync</span>
              <span>Đồng bộ tồn kho tức thì</span>
            </button>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E4E1F0] overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f7f1ff] h-11 text-[#6B6785] font-['Inter'] text-[12px] uppercase tracking-wider border-b border-[#E4E1F0]">
                  <th className="px-5 font-semibold">Sản phẩm & SKU</th>
                  <th className="px-4 font-semibold text-center">Shopee</th>
                  <th className="px-4 font-semibold text-center">TikTok Shop</th>
                  <th className="px-4 font-semibold text-center">Website</th>
                  <th className="px-4 font-semibold text-center">Tồn kho</th>
                  <th className="px-5 font-semibold">Kiểm duyệt AI</th>
                  <th className="px-4 font-semibold text-center w-32">Thao tác</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E4E1F0] text-[14px] font-['Inter']">
                {products.map(p => (
                  <tr key={p.id} className="hover:bg-[#f7f1ff]/50 transition-colors">
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-['Be_Vietnam_Pro'] text-[14px] font-semibold text-[#1b1735]">
                          {p.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6B6785]">
                          <span className="font-mono bg-[#f1ebff] px-1.5 py-0.5 rounded text-[#431dc1]">
                            {p.sku}
                          </span>
                          <span>•</span>
                          <span>{p.category}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="font-semibold text-[#EE4D2D] tabular-nums">{p.priceShopee}</span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="font-semibold text-[#161823] tabular-nums">{p.priceTiktok}</span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="font-semibold text-[#B45309] tabular-nums">{p.priceWeb}</span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="font-semibold text-[#1b1735] tabular-nums">{p.stock} cái</span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-0.5">
                        {p.complianceStatus === 'pass' && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-800">
                            <span className="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
                            <span>Hợp quy sàn</span>
                          </span>
                        )}
                        {p.complianceStatus === 'warning' && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-amber-800">
                            <span className="material-symbols-outlined text-[15px] text-amber-600">warning</span>
                            <span>Cần lưu ý</span>
                          </span>
                        )}
                        {p.complianceStatus === 'checking' && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#5B3FD9]">
                            <span className="material-symbols-outlined text-[15px] animate-spin">refresh</span>
                            <span>Đang kiểm tra...</span>
                          </span>
                        )}
                        <span className="text-[11px] text-[#6B6785]">{p.complianceNote}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => handleRunAiCheck(p.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#E4E1F0] hover:bg-[#f1ebff] text-[#431dc1] font-['Inter'] text-[12px] font-semibold transition-colors cursor-pointer"
                        type="button"
                      >
                        Quét AI
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
