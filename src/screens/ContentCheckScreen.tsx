import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { contentApi, type ContentCheckDto } from '../api/contentApi';

export const ContentCheckScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const [checks, setChecks] = useState<ContentCheckDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    contentApi.getByWorkspace(workspace.id).then(res => {
      setChecks(res.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [workspace]);

  const resultIcon = (r: string) => {
    if (r === 'pass') return { icon: 'check_circle', color: 'text-emerald-500' };
    if (r === 'warning') return { icon: 'warning', color: 'text-amber-500' };
    return { icon: 'cancel', color: 'text-red-500' };
  };

  const resultLabel = (r: string) => {
    if (r === 'pass') return 'Đạt';
    if (r === 'warning') return 'Cảnh báo';
    return 'Không đạt';
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div>
          <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
            Kiểm tra nội dung
          </h1>
          <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
            Đánh giá tuân thủ nội dung theo quy chuẩn từng sàn TMĐT
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
          </div>
        ) : checks.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-[#D4D0E8] mb-3 block">verified</span>
            <p className="font-['Inter'] text-[15px] text-[#6B6785]">Chưa có kiểm tra nội dung nào</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {checks.map(c => {
              const scoreColor = c.score >= 4 ? 'text-emerald-600' : c.score >= 3 ? 'text-amber-600' : 'text-red-600';
              const scoreBg = c.score >= 4 ? 'bg-emerald-50' : c.score >= 3 ? 'bg-amber-50' : 'bg-red-50';
              const criteria = [
                { label: 'Từ cấm', result: c.bannedWordsResult },
                { label: 'Độ dài tiêu đề', result: c.titleLengthResult },
                { label: 'SEO Keywords', result: c.seoKeywordsResult },
                { label: 'Quy tắc listing', result: c.listingRulesResult },
                { label: 'Định dạng', result: c.formattingResult },
              ];

              return (
                <div key={c.id} className="bg-white rounded-xl border border-[#E4E1F0] shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-[#E4E1F0] flex items-center justify-between">
                    <div>
                      <p className="font-['Inter'] text-[13px] text-[#6B6785]">
                        Kiểm tra lúc {new Date(c.checkedAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${scoreBg}`}>
                      <span className={`font-['Be_Vietnam_Pro'] text-[18px] font-bold ${scoreColor} tabular-nums`}>
                        {c.score}/{c.maxScore}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {criteria.map(cr => {
                        const ri = resultIcon(cr.result);
                        return (
                          <div key={cr.label} className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-[#fdf8ff]">
                            <span className={`material-symbols-outlined text-[24px] ${ri.color}`}>{ri.icon}</span>
                            <span className="font-['Inter'] text-[12px] font-medium text-[#1b1735]">{cr.label}</span>
                            <span className={`font-['Inter'] text-[11px] font-semibold ${ri.color}`}>{resultLabel(cr.result)}</span>
                          </div>
                        );
                      })}
                    </div>

                    {c.seoKeywordsDetail && (c.seoKeywordsDetail as Record<string, string[]>).missing?.length > 0 && (
                      <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
                        <p className="font-['Inter'] text-[12px] font-semibold text-amber-800 mb-1">Từ khóa SEO còn thiếu:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {((c.seoKeywordsDetail as Record<string, string[]>).missing).map((kw: string) => (
                            <span key={kw} className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
