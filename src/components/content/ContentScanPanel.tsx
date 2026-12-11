import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ContentChannel, ContentRuleHitDto, ContentScope, ContentScanRequest } from '../../api/contentApi';
import { useContentScan } from '../../hooks/useContentScan';
import { useAiAssistant, useAiPageContext, type AiApplyTarget } from '../../contexts/AiAssistantContext';
import { Button, Skeleton, fieldClass } from '../ui';

const FIELD = 'content.draft';
const MAX_LENGTH = 20000;
const AI_QUESTION = 'Viết lại đoạn này để không vi phạm quy định sàn và luật quảng cáo, giữ đúng thông tin sản phẩm.';

const CHANNELS: Array<{ value: ContentChannel; label: string }> = [
  { value: 'shopee', label: 'Shopee' },
  { value: 'tiktok_shop', label: 'TikTok Shop' },
];

const SCOPE_LABEL: Record<ContentScope, string> = {
  law_vn: 'Luật Việt Nam',
  shopee: 'Quy định Shopee',
  tiktok_shop: 'Quy định TikTok Shop',
};

const SEVERITY = {
  critical: { label: 'Vi phạm', dot: 'bg-error', chip: 'bg-error-container text-on-error-container' },
  warning: { label: 'Nên sửa', dot: 'bg-[#D08A1E]', chip: 'bg-warning-container text-warning' },
  info: { label: 'Lưu ý', dot: 'bg-brand-muted', chip: 'bg-brand-paper text-brand-muted' },
} as const;

function formatDay(iso: string): string {
  const [year, month, day] = iso.split('-');
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

function fixLabel(hit: ContentRuleHitDto): string {
  if (hit.replacement === null) return 'Cần bạn viết lại';
  if (hit.replacement === '') return 'Bỏ cụm này';
  return `Thay bằng “${hit.replacement}”`;
}

function locate(text: string, hit: ContentRuleHitDto): [number, number] | null {
  if (text.slice(hit.start, hit.end) === hit.matched) return [hit.start, hit.end];
  const found = text.normalize('NFC').toLowerCase().indexOf(hit.matched.toLowerCase());
  return found < 0 ? null : [found, found + hit.matched.length];
}

export const ContentScanPanel: React.FC = () => {
  const assistant = useAiAssistant();
  const [text, setText] = useState('');
  const [channel, setChannel] = useState<ContentChannel>('shopee');
  const [pendingAsk, setPendingAsk] = useState(false);
  const textRef = useRef(text);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  textRef.current = text;

  const request = useMemo<ContentScanRequest | null>(() => (text.trim() ? { text, channel } : null), [text, channel]);
  const { result, loading, error } = useContentScan(request);
  const scan = request ? result : null;

  const targets = useMemo<Record<string, AiApplyTarget>>(
    () => ({ [FIELD]: { label: 'Đoạn văn kiểm tra', read: () => textRef.current, write: setText } }),
    [],
  );
  useAiPageContext({ screen: 'content_check', label: 'Đoạn văn đang kiểm tra', template: 'content_check', targets });

  const { pinnedSelection, ask } = assistant;
  useEffect(() => {
    if (!pendingAsk || pinnedSelection?.field !== FIELD) return;
    setPendingAsk(false);
    void ask(AI_QUESTION, 'content_check');
  }, [pendingAsk, pinnedSelection, ask]);

  const selectRange = (range: [number, number] | null) => {
    const area = areaRef.current;
    if (!area || !range) return;
    area.focus();
    area.setSelectionRange(range[0], range[1]);
  };

  const askAi = () => {
    selectRange([0, text.length]);
    assistant.openAssistant(true);
    setPendingAsk(true);
  };

  const remaining = scan ? scan.hits.filter((hit) => hit.replacement === null).length : 0;

  return (
    <section aria-labelledby="content-scan-title" className="rounded-[22px] bg-white border border-brand-line p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="content-scan-title" className="font-display text-[19px] font-semibold text-brand-ink">
            Kiểm tra một đoạn văn
          </h2>
          <p className="mt-1 text-[14px] text-brand-muted">Dán tiêu đề, mô tả hoặc caption. Kết quả cập nhật ngay khi bạn gõ.</p>
        </div>
        <div role="radiogroup" aria-label="Sàn đăng bán" className="inline-flex rounded-full border border-brand-line p-1 bg-brand-paper">
          {CHANNELS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={channel === item.value}
              onClick={() => setChannel(item.value)}
              className={`h-8 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                channel === item.value ? 'bg-brand-ink text-brand-paper' : 'text-brand-ink hover:bg-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2 items-start">
        <div className="flex flex-col">
          <label htmlFor="content-scan-text" className="sr-only">
            Đoạn văn cần kiểm tra
          </label>
          <textarea
            id="content-scan-text"
            ref={areaRef}
            data-ai-field={FIELD}
            value={text}
            maxLength={MAX_LENGTH}
            rows={9}
            onChange={(event) => setText(event.target.value)}
            placeholder="Ví dụ: Bình giữ nhiệt giá rẻ nhất thị trường, chính hãng 100%, ib zalo để được giá sỉ"
            className={fieldClass(false, 'px-3.5 py-3 leading-relaxed resize-y min-h-[180px]')}
          />
          <p className="mt-1.5 text-[12px] text-brand-muted tabular-nums">{text.length.toLocaleString('vi-VN')} ký tự</p>
        </div>

        <div aria-live="polite" className="min-w-0">
          {!request ? (
            <div className="rounded-[16px] bg-brand-paper p-4 text-[14px] text-brand-muted">
              Mỗi cụm vi phạm sẽ hiện ở đây kèm lý do, thuộc luật hay quy định sàn, và cách sửa.
            </div>
          ) : error ? (
            <p className="rounded-[16px] bg-error-container/40 p-4 text-[14px] text-on-error-container">{error}</p>
          ) : !scan ? (
            <div className="flex flex-col gap-2">
              <Skeleton variant="rectangular" className="h-[22px] w-1/2 rounded-[8px]" />
              <Skeleton variant="rectangular" className="h-[92px] rounded-[16px]" />
            </div>
          ) : (
            <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <p className="flex items-center gap-2 text-[15px] font-semibold text-brand-ink">
                <span className={`material-symbols-outlined text-[20px] ${scan.hits.length === 0 ? 'text-success' : scan.criticalCount > 0 ? 'text-error' : 'text-warning'}`}>
                  {scan.hits.length === 0 ? 'verified' : 'report'}
                </span>
                {scan.hits.length === 0
                  ? 'Không phát hiện vi phạm'
                  : [scan.criticalCount > 0 ? `${scan.criticalCount} vi phạm` : null, scan.warningCount > 0 ? `${scan.warningCount} chỗ nên sửa` : null]
                      .filter(Boolean)
                      .join(', ')}
              </p>

              {scan.hits.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {scan.hits.map((hit) => {
                    const meta = SEVERITY[hit.severity] ?? SEVERITY.info;
                    return (
                      <li key={`${hit.code}-${hit.start}`} className="rounded-[16px] border border-brand-line p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`h-6 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 ${meta.chip}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => selectRange(locate(text, hit))}
                            title="Chọn cụm này trong ô"
                            className="text-[14px] font-semibold text-brand-ink underline decoration-dotted underline-offset-4 cursor-pointer hover:decoration-solid"
                          >
                            {hit.matched}
                          </button>
                          <span className="text-[13px] text-brand-muted">{fixLabel(hit)}</span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-brand-ink first-letter:uppercase">{hit.reason}.</p>
                        <p className="mt-1 text-[12px] text-brand-muted">
                          <span className="font-semibold text-brand-ink/80">{SCOPE_LABEL[hit.scope] ?? hit.scope}</span>
                          {', '}
                          {hit.sourceUrl ? (
                            <a href={hit.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-brand-ink">
                              {hit.source}
                            </a>
                          ) : (
                            hit.source
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}

              {scan.hits.length > 0 && (
                <div className="rounded-[16px] bg-brand-paper p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-brand-ink">Bản sửa tự động</p>
                    <span className={`h-6 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center ${scan.rewriteClean ? 'bg-success-container text-success' : 'bg-warning-container text-warning'}`}>
                      {scan.rewriteClean ? 'Đã hết vi phạm' : `Còn ${remaining} cụm cần tự sửa`}
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-brand-ink whitespace-pre-line break-words">{scan.rewritten}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setText(scan.rewritten)} disabled={scan.rewritten === text}>
                      Dùng bản này
                    </Button>
                    <Button size="sm" onClick={askAi} leftIcon={<span className="material-symbols-outlined text-[18px]">auto_awesome</span>}>
                      Hỏi AI viết lại
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-[12px] text-brand-muted">
                Bộ luật {scan.rulePack.version}, hiệu lực từ {formatDay(scan.rulePack.effectiveFrom)}.{scan.rulePack.reviewNote ? ` ${scan.rulePack.reviewNote}.` : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
