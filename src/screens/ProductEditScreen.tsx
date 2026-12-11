import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { productApi, type ListingDraftRequest, type ProductDto, type ProductRequest } from '../api/productApi';
import type { AiListingInputs } from '../api/aiApi';
import { useAiAssistant, useAiPageContext, type AiApplyTarget } from '../contexts/AiAssistantContext';
import { Button, EmptyState, Field, MoneyInput, PageContainer, SectionCard, Skeleton, fieldClass } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { formatVnd } from '../utils/format';
import { useListingCheck } from '../hooks/useListingCheck';
import { useProductInsights } from '../hooks/useProductInsights';
import { ListingScoreCard } from '../components/products/ListingScoreCard';
import { ProductChannelsCard } from '../components/products/ProductChannelsCard';

const NAME_MAX = 120;
const DESCRIPTION_MAX = 3000;
const LISTING_QUESTION = 'Chấm listing này theo tiêu đề, mô tả, từ khoá, danh mục và hình ảnh, kèm bản viết lại nếu cần';

function toForm(product: ProductDto): ProductRequest {
  return {
    name: product.name,
    description: product.description ?? undefined,
    categoryPath: product.categoryPath ?? undefined,
    brand: product.brand ?? undefined,
    price: product.price,
    originalPrice: product.originalPrice ?? undefined,
    costOfGoods: product.costOfGoods ?? undefined,
    stock: product.stock,
    images: product.images,
    tags: product.tags,
    leadTimeDays: product.leadTimeDays ?? undefined,
  };
}

function sameList(a: string[] | undefined, b: string[] | undefined): boolean {
  return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
}

function sameForm(a: ProductRequest, b: ProductRequest): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export const ProductEditScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { productId } = useParams<{ productId: string }>();
  const { workspace } = useAuth();
  const { toast } = useToast();
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState<ProductRequest>({ name: '', price: 0, stock: 0 });
  const [initial, setInitial] = useState<ProductRequest>({ name: '', price: 0, stock: 0 });
  const [tagDraft, setTagDraft] = useState('');
  const assistant = useAiAssistant();
  const formRef = useRef(form);
  formRef.current = form;

  const aiTargets = useMemo<Record<string, AiApplyTarget>>(
    () => ({
      'product.name': {
        label: 'Tên sản phẩm',
        read: () => formRef.current.name,
        write: (value) => setForm((current) => ({ ...current, name: value })),
      },
      'product.description': {
        label: 'Mô tả',
        read: () => formRef.current.description ?? '',
        write: (value) => setForm((current) => ({ ...current, description: value })),
      },
      'product.price': {
        label: 'Giá bán',
        read: () => (formRef.current.price ? String(formRef.current.price) : ''),
        write: (value) => {
          const price = Number(value.replace(/[^\d]/g, ''));
          if (price > 0) setForm((current) => ({ ...current, price }));
        },
      },
    }),
    [],
  );

  const listingDraft = useMemo<ListingDraftRequest | null>(
    () => (product ? { name: form.name, description: form.description, categoryPath: form.categoryPath, tags: form.tags, images: form.images } : null),
    [product, form.name, form.description, form.categoryPath, form.tags, form.images],
  );
  const listing = useListingCheck(listingDraft);
  const insights = useProductInsights(productId);
  const listingChanged =
    form.name !== initial.name || form.description !== initial.description || form.categoryPath !== initial.categoryPath || !sameList(form.tags, initial.tags);
  const listingKey = listingChanged ? JSON.stringify(listingDraft) : '';
  const listingInputs = useMemo<AiListingInputs | undefined>(() => (listingKey ? (JSON.parse(listingKey) as AiListingInputs) : undefined), [listingKey]);

  useAiPageContext({ screen: 'product_edit', label: product?.name, productId, template: 'listing_check', targets: aiTargets, listingInputs });

  const askListingAi = () => {
    assistant.openAssistant(false);
    void assistant.ask(LISTING_QUESTION, 'listing_check');
  };

  useEffect(() => {
    if (!workspace || !productId) return;
    setLoading(true);
    productApi
      .getProduct(workspace.id, productId)
      .then((res) => {
        const loaded = res.data.data;
        setProduct(loaded);
        setForm(toForm(loaded));
        setInitial(toForm(loaded));
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [workspace, productId]);

  const dirty = useMemo(() => !sameForm(form, initial), [form, initial]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const errors = useMemo(() => {
    const result: Partial<Record<'name' | 'price' | 'stock' | 'description' | 'leadTimeDays', string>> = {};
    if (!form.name.trim()) result.name = 'Nhập tên sản phẩm.';
    else if (form.name.length > NAME_MAX) result.name = `Tên dài quá ${NAME_MAX} ký tự, Shopee sẽ cắt bớt.`;
    if (!form.price || form.price <= 0) result.price = 'Giá bán phải lớn hơn 0.';
    if (form.stock < 0 || Number.isNaN(form.stock)) result.stock = 'Tồn kho không được âm.';
    if (form.leadTimeDays !== undefined && (form.leadTimeDays < 1 || form.leadTimeDays > 180)) result.leadTimeDays = 'Thời gian nhập hàng từ 1 đến 180 ngày.';
    if ((form.description ?? '').length > DESCRIPTION_MAX) result.description = `Mô tả dài quá ${DESCRIPTION_MAX} ký tự.`;
    return result;
  }, [form]);
  const hasErrors = Object.keys(errors).length > 0;
  const showError = (key: keyof typeof errors) => (submitted ? errors[key] ?? null : null);

  const preview = useMemo(() => {
    const price = form.price || 0;
    const cost = form.costOfGoods;
    const profit = cost !== undefined ? price - cost : null;
    const marginPct = profit !== null && price > 0 ? Math.round((profit / price) * 100) : null;
    const discountPct = form.originalPrice && form.originalPrice > price ? Math.round(((form.originalPrice - price) / form.originalPrice) * 100) : null;
    return { profit, marginPct, discountPct };
  }, [form.price, form.costOfGoods, form.originalPrice]);

  const leave = () => {
    if (dirty && !window.confirm('Bạn có thay đổi chưa lưu. Rời trang và bỏ các thay đổi này?')) return;
    navigate('/products');
  };

  const handleSave = async () => {
    setSubmitted(true);
    if (hasErrors) {
      toast('warning', 'Còn vài ô cần sửa trước khi lưu.');
      return;
    }
    if (!workspace || !productId) return;
    setSaving(true);
    try {
      const res = await productApi.updateProduct(workspace.id, productId, { ...form, name: form.name.trim() });
      setProduct(res.data.data);
      setForm(toForm(res.data.data));
      setInitial(toForm(res.data.data));
      setSubmitted(false);
      toast('success', 'Đã lưu sản phẩm trong 22.11. Thay đổi chưa tự ghi lên sàn, nhớ cập nhật trên Seller Center nếu cần.');
    } catch {
      toast('error', 'Chưa lưu được sản phẩm. Kiểm tra kết nối mạng rồi thử lại.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        document.getElementById('product-save')?.click();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const addTag = () => {
    const value = tagDraft.trim().replace(/^#/, '');
    if (!value) return;
    setForm((current) => ({ ...current, tags: Array.from(new Set([...(current.tags ?? []), value])) }));
    setTagDraft('');
  };

  if (loading) {
    return (
      <PageContainer width="wide">
        <Skeleton className="h-9 w-72" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton variant="rectangular" className="lg:col-span-2 h-[420px] rounded-[22px]" />
          <Skeleton variant="rectangular" className="h-[260px] rounded-[22px]" />
        </div>
      </PageContainer>
    );
  }

  if (!product) {
    return (
      <PageContainer>
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="search_off"
            title="Không tìm thấy sản phẩm này"
            description="Sản phẩm có thể đã bị xóa hoặc bạn không còn quyền xem."
            action={<Button onClick={() => navigate('/products')}>Về danh sách sản phẩm</Button>}
          />
        </div>
      </PageContainer>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)]">
      <div className="min-w-0">
        <PageContainer width="wide" className="pb-32">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <button
                type="button"
                onClick={leave}
                aria-label="Quay lại danh sách sản phẩm"
                className="mt-1 w-10 h-10 shrink-0 rounded-full border border-brand-line bg-white flex items-center justify-center text-brand-ink hover:border-brand-ink/40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[21px]">arrow_back</span>
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-[clamp(24px,2.2vw,30px)] leading-[1.15] font-bold tracking-[-0.03em] text-brand-ink line-clamp-2">{form.name || product.name}</h1>
                <p className="mt-1 text-[14px] text-brand-muted">
                  SKU {product.sku} · {product.status === 'paused' ? 'Đang tạm ẩn' : 'Đang bán'}
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={() => assistant.openAssistant(true)} leftIcon={<span className="material-symbols-outlined text-[19px]">auto_awesome</span>}>
              Hỏi Trợ lý AI
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2 flex flex-col gap-5">
              <SectionCard title="Thông tin hiển thị" description="Khách thấy phần này đầu tiên trên Shopee, TikTok Shop và website.">
                <div className="flex flex-col gap-5">
                  <Field label="Tên sản phẩm" error={showError('name')} counter={{ value: form.name.length, max: NAME_MAX }}>
                    {({ id, describedBy, invalid }) => (
                      <input
                        id={id}
                        data-ai-field="product.name"
                        aria-describedby={describedBy}
                        aria-invalid={invalid || undefined}
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        className={fieldClass(invalid, 'h-11 px-3.5')}
                      />
                    )}
                  </Field>
                  <Field
                    label="Mô tả"
                    error={showError('description')}
                    hint="Bôi đen một đoạn rồi bấm Hỏi AI (Ctrl J) để kiểm tra luật sàn hoặc viết lại, xem trước thay đổi rồi mới áp dụng."
                    counter={{ value: (form.description ?? '').length, max: DESCRIPTION_MAX }}
                  >
                    {({ id, describedBy, invalid }) => (
                      <textarea
                        id={id}
                        data-ai-field="product.description"
                        aria-describedby={describedBy}
                        aria-invalid={invalid || undefined}
                        value={form.description ?? ''}
                        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                        rows={8}
                        className={fieldClass(invalid, 'px-3.5 py-3 leading-[23px] resize-y min-h-[180px]')}
                      />
                    )}
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Danh mục" hint="Ví dụ: Thời trang > Áo thun">
                      {({ id, describedBy }) => (
                        <input
                          id={id}
                          aria-describedby={describedBy}
                          value={form.categoryPath ?? ''}
                          onChange={(event) => setForm((current) => ({ ...current, categoryPath: event.target.value || undefined }))}
                          className={fieldClass(false, 'h-11 px-3.5')}
                        />
                      )}
                    </Field>
                    <Field label="Thương hiệu">
                      {({ id }) => (
                        <input
                          id={id}
                          value={form.brand ?? ''}
                          onChange={(event) => setForm((current) => ({ ...current, brand: event.target.value || undefined }))}
                          className={fieldClass(false, 'h-11 px-3.5')}
                        />
                      )}
                    </Field>
                  </div>
                  <Field label="Từ khóa" hint="Nhấn Enter để thêm. Từ khóa giúp khách tìm thấy sản phẩm trên sàn.">
                    {({ id, describedBy }) => (
                      <div className="flex flex-wrap items-center gap-1.5 rounded-[12px] border border-brand-line bg-white px-2 py-2 focus-within:border-brand-ink focus-within:ring-4 focus-within:ring-brand-ink/10">
                        {(form.tags ?? []).map((tag) => (
                          <span key={tag} className="inline-flex items-center gap-1 h-7 pl-3 pr-1 rounded-full bg-brand-sand text-[13px] text-brand-ink">
                            {tag}
                            <button
                              type="button"
                              aria-label={`Bỏ từ khóa ${tag}`}
                              onClick={() => setForm((current) => ({ ...current, tags: (current.tags ?? []).filter((item) => item !== tag) }))}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-brand-muted hover:bg-white hover:text-brand-ink cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">close</span>
                            </button>
                          </span>
                        ))}
                        <input
                          id={id}
                          aria-describedby={describedBy}
                          value={tagDraft}
                          onChange={(event) => setTagDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ',') {
                              event.preventDefault();
                              addTag();
                            } else if (event.key === 'Backspace' && !tagDraft && (form.tags ?? []).length > 0) {
                              setForm((current) => ({ ...current, tags: (current.tags ?? []).slice(0, -1) }));
                            }
                          }}
                          onBlur={addTag}
                          placeholder={(form.tags ?? []).length === 0 ? 'quà tết, unisex, cotton' : ''}
                          className="flex-1 min-w-[140px] h-7 px-1.5 bg-transparent text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none"
                        />
                      </div>
                    )}
                  </Field>
                </div>
              </SectionCard>

              <SectionCard title="Giá và tồn kho" description="Giá vốn chỉ dùng để tính lợi nhuận, khách không nhìn thấy.">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Giá bán" error={showError('price')}>
                    {({ id, describedBy, invalid }) => (
                      <MoneyInput id={id} aria-describedby={describedBy} invalid={invalid} value={form.price || undefined} onValueChange={(value) => setForm((current) => ({ ...current, price: value ?? 0 }))} />
                    )}
                  </Field>
                  <Field label="Giá niêm yết" hint={preview.discountPct ? `Khách thấy giảm ${preview.discountPct}%` : 'Giá gạch ngang, để trống nếu không giảm giá'}>
                    {({ id, describedBy }) => (
                      <MoneyInput id={id} aria-describedby={describedBy} value={form.originalPrice} onValueChange={(value) => setForm((current) => ({ ...current, originalPrice: value }))} />
                    )}
                  </Field>
                  <Field label="Giá vốn" hint="Tiền nhập hàng hoặc sản xuất cho một sản phẩm">
                    {({ id, describedBy }) => (
                      <MoneyInput id={id} aria-describedby={describedBy} value={form.costOfGoods} onValueChange={(value) => setForm((current) => ({ ...current, costOfGoods: value }))} />
                    )}
                  </Field>
                  <Field label="Tồn kho" error={showError('stock')}>
                    {({ id, describedBy, invalid }) => (
                      <MoneyInput
                        id={id}
                        aria-describedby={describedBy}
                        invalid={invalid}
                        suffix="cái"
                        value={form.stock}
                        onValueChange={(value) => setForm((current) => ({ ...current, stock: value ?? 0 }))}
                        className="pr-12"
                      />
                    )}
                  </Field>
                  <Field label="Thời gian nhập hàng" error={showError('leadTimeDays')} hint="Từ lúc đặt hàng đến khi về kho. 22.11 dùng số này để nhắc nhập kịp trước khi hết hàng, để trống thì dùng mức mặc định.">
                    {({ id, describedBy, invalid }) => (
                      <MoneyInput
                        id={id}
                        aria-describedby={describedBy}
                        invalid={invalid}
                        suffix="ngày"
                        value={form.leadTimeDays}
                        onValueChange={(value) => setForm((current) => ({ ...current, leadTimeDays: value }))}
                        className="pr-14"
                      />
                    )}
                  </Field>
                </div>
              </SectionCard>

              <ProductChannelsCard channels={insights.channels} orders={insights.orders} />
            </div>

            <div className="flex flex-col gap-5 xl:sticky xl:top-24 self-start w-full">
              <section className="relative overflow-hidden rounded-[22px] bg-brand-ink text-brand-paper p-5 sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -bottom-20 w-56 h-56 rounded-full bg-brand-accent/30 blur-[80px]" />
                <h2 className="relative text-[14px] text-brand-paper/70">Mỗi sản phẩm bán ra lãi gộp</h2>
                {preview.profit !== null ? (
                  <>
                    <p className={`relative mt-1 font-display text-[38px] leading-none font-extrabold tracking-[-0.04em] tabular-nums ${preview.profit < 0 ? 'text-[#F2A49E]' : ''}`}>
                      {formatVnd(preview.profit)}
                    </p>
                    <div className="relative mt-4 h-2 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${preview.marginPct !== null && preview.marginPct < 15 ? 'bg-brand-red' : 'bg-brand-kraft'}`}
                        animate={{ width: `${Math.max(2, Math.min(100, preview.marginPct ?? 0))}%` }}
                        transition={{ duration: reduceMotion ? 0 : 0.4 }}
                      />
                    </div>
                    <p className="relative mt-2.5 text-[13px] text-brand-paper/70">
                      Biên {preview.marginPct}% trước phí sàn, vận chuyển và quảng cáo.
                    </p>
                  </>
                ) : (
                  <p className="relative mt-2 text-[15px] text-brand-paper/80">Nhập giá vốn để xem ngay mỗi đơn lãi bao nhiêu.</p>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="relative mt-5 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-brand-paper text-brand-ink text-[14px] font-semibold hover:bg-white cursor-pointer"
                >
                  Tính lợi nhuận sau phí sàn
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </section>

              <ListingScoreCard
                check={listing.result}
                loading={listing.loading}
                error={listing.error}
                onAskAi={askListingAi}
                onOpenContentCheck={() => navigate('/content-check')}
              />
            </div>
          </div>
        </PageContainer>

        <AnimatePresence>
          {dirty && (
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              className={`fixed bottom-4 left-4 right-4 lg:left-[calc(264px+2rem)] lg:right-8 z-30 flex justify-center pointer-events-none ${assistant.open ? 'xl:right-[calc(420px+2rem)]' : ''}`}
            >
              <div className="pointer-events-auto w-full max-w-[720px] flex items-center gap-3 rounded-full bg-brand-ink text-brand-paper pl-5 pr-2 py-2 shadow-[0_24px_50px_-20px_rgba(20,20,20,0.7)]">
                <span className="w-2 h-2 rounded-full bg-brand-kraft animate-pulse shrink-0" />
                <span className="flex-1 text-[14px] truncate">Bạn có thay đổi chưa lưu</span>
                <button
                  type="button"
                  onClick={() => {
                    setForm(initial);
                    setSubmitted(false);
                  }}
                  className="h-10 px-4 rounded-full text-[14px] font-semibold text-brand-paper/80 hover:text-brand-paper hover:bg-white/10 cursor-pointer"
                >
                  Hoàn tác
                </button>
                <button
                  id="product-save"
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="h-10 px-5 rounded-full bg-brand-paper text-brand-ink text-[14px] font-semibold hover:bg-white disabled:opacity-60 cursor-pointer flex items-center gap-2"
                >
                  {saving && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                  {saving ? 'Đang lưu' : 'Lưu thay đổi'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
