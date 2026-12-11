import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { ArrowDownRight, BadgePercent, ChartColumn, Check, History, MapPin, Megaphone, MessageCircle, Phone, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { slotString, useSlot } from '../hooks/useSlot';
import { useSiteRender } from '../contexts/SiteContentContext';
import { billingApi, type PlanResponse } from '../api/billingApi';
import { Logo } from '../components/brand/Logo';
import { SocialLinks } from '../components/brand/SocialLinks';
import { AnnouncementBar, LandingHeader, NAV_ITEMS } from '../components/landing/LandingHeader';
import { ChannelSplit, ProductPreview, stockRows, useStockSlot } from '../components/landing/ProductPreview';
import { DisciplineMarquee } from '../components/landing/DisciplineMarquee';
import { ProfitCalculator } from '../components/landing/ProfitCalculator';
import { AiContentDemo } from '../components/landing/AiContentDemo';
import { CampaignBand } from '../components/landing/TetCampaign';
import { PricingSection } from '../components/landing/PricingSection';
import { FaqSection } from '../components/landing/FaqSection';
import { ActivityTicker } from '../components/landing/ActivityTicker';
import { CHANNELS, CHANNEL_ORDER } from '../components/landing/channels';
import { EBox, EImage, ELink, EText } from '../components/site/Editable';
import { CONTACT_DEFAULTS, CONTACT_META, phoneHref } from '../config/sharedSlots';
import { BRAND } from '../config/brand';
import { formatVnd } from '../utils/format';
import { resolveImageSrc } from '../services/siteContent';

const EASE = [0.22, 1, 0.36, 1] as const;

const heroContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const heroItem: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const MODULE_ICONS = [Megaphone, BadgePercent, ChartColumn, Users, History];

const primaryCta =
  'brand-shine inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-full bg-brand-accent text-white font-semibold text-[16px] shadow-[0_14px_30px_-14px_rgba(163,32,27,0.8)] transition-[background-color,transform] hover:bg-brand-accent-hover active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';
const secondaryCta =
  'inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-full border border-brand-ink/80 text-brand-ink font-semibold text-[16px] transition-colors hover:bg-brand-ink hover:text-brand-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';
const sectionTitle = 'font-display font-extrabold text-[38px] sm:text-[52px] leading-[1.04] tracking-[-0.03em] text-balance';
const featureTitle = 'font-display font-extrabold text-[28px] sm:text-[36px] leading-[1.1] tracking-[-0.025em] text-balance';

const RotatingChannel: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const slot = useSlot(
    'hero.rotating',
    {
      label: 'Các chữ đổi luân phiên trong tiêu đề',
      kind: 'list',
      itemLabel: 'Chữ',
      maxItems: 6,
      fields: [
        { key: 'label', label: 'Chữ', type: 'text' },
        { key: 'color', label: 'Màu gạch chân', type: 'color' },
      ],
    },
    {
      items: [
        { label: 'Shopee', color: '#EE4D2D' },
        { label: 'TikTok Shop', color: '#161823' },
        { label: 'Website', color: '#2563EB' },
      ],
    }
  );
  const words = slot.items
    .map((item) => ({ label: slotString(item, 'label'), color: slotString(item, 'color', '#A3201B') }))
    .filter((word) => word.label.trim().length > 0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return;
    const id = window.setInterval(() => setIndex((value) => (value + 1) % words.length), 2600);
    return () => window.clearInterval(id);
  }, [words.length]);

  if (words.length === 0) return null;
  const word = words[index % words.length];
  return (
    <span className="relative inline-flex overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom" {...slot.bind}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={word.label}
          className="relative inline-block whitespace-nowrap"
          initial={reduceMotion ? { opacity: 0 } : { y: '105%' }}
          animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { y: '-105%' }}
          transition={{ duration: reduceMotion ? 0.35 : 0.45, ease: EASE }}
        >
          {word.label}
          <motion.span
            aria-hidden="true"
            className="absolute left-0 right-0 bottom-[0.02em] h-[0.09em] rounded-full origin-left"
            style={{ backgroundColor: word.color }}
            initial={reduceMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
          />
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const CampaignPill: React.FC = () => {
  const { countdownTarget } = useSiteRender();
  const pill = useSlot(
    'campaign.pill',
    {
      label: 'Nhãn sự kiện trên tiêu đề',
      kind: 'link',
      styles: ['backgroundColor', 'color'],
      help: 'Bấm vào nhãn sẽ cuộn tới khối chiến dịch. Ngày đếm ngược sửa ở khối đồng hồ trong khối chiến dịch.',
      fields: [{ key: 'mobileText', label: 'Chữ ngắn trên điện thoại', type: 'text' }],
    },
    { text: 'Gian hàng của bạn đã sẵn sàng cho mùa sale?', href: '#tet', hidden: true, data: { mobileText: 'Sẵn sàng cho mùa sale?' } }
  );
  if (!pill.shouldRender) return null;
  const mobileText = pill.fill(slotString(pill.data, 'mobileText')) || pill.text;
  return (
    <a
      href={pill.href}
      style={pill.style}
      {...pill.bind}
      className="group inline-flex items-center gap-2.5 rounded-full border border-brand-line bg-white/80 pl-1.5 pr-4 py-1.5 text-[13px] text-brand-ink hover:border-brand-ink transition-colors focus-visible:outline-2 focus-visible:outline-brand-ink"
    >
      {countdownTarget && (
        <EText
          as="span"
          slot="campaign.pillBadge"
          label="Số ngày còn lại trên nhãn"
          text="Còn {ngay} ngày"
          styles={['backgroundColor', 'color']}
          className="whitespace-nowrap rounded-full bg-brand-accent px-2.5 py-0.5 text-[12px] font-semibold text-white tabular-nums"
        />
      )}
      <span className="sm:hidden">{mobileText}</span>
      <span className="hidden sm:inline">{pill.text}</span>
    </a>
  );
};

interface StartLinkProps {
  slot: string;
  label: string;
  className: string;
  isAuthenticated: boolean;
}

const StartLink: React.FC<StartLinkProps> = ({ slot, label, className, isAuthenticated }) => {
  const { isEditing } = useSiteRender();
  if (isAuthenticated && !isEditing) {
    return (
      <Link to="/overview" className={className}>
        Vào bảng điều khiển
      </Link>
    );
  }
  return <ELink slot={slot} label={label} text="Tạo tài khoản" href="/register" className={className} />;
};

interface PointListProps {
  slot: string;
  label: string;
  points: string[];
}

const PointList: React.FC<PointListProps> = ({ slot: key, label, points }) => {
  const slot = useSlot(
    key,
    { label, kind: 'list', itemLabel: 'Ý', maxItems: 5, fields: [{ key: 'text', label: 'Nội dung', type: 'text' }] },
    { items: points.map((text) => ({ text })) }
  );
  const items = slot.items.map((item) => slotString(item, 'text')).filter((text) => text.trim().length > 0);
  if (!slot.shouldRender || items.length === 0) return null;
  return (
    <ul className="mt-6 flex flex-col gap-3" {...slot.bind}>
      {items.map((text, index) => (
        <li key={`${text}-${index}`} className="flex items-start gap-3 text-[15px] leading-[1.55] text-brand-ink">
          <span className="mt-0.5 flex w-5 h-5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-white">
            <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
};

const FeatureRows: React.FC = () => {
  const stock = useStockSlot();
  const revenue = useSlot(
    'features.revenue',
    {
      label: 'Tiêu đề thẻ doanh thu',
      kind: 'fields',
      fields: [
        { key: 'label', label: 'Tên chỉ số', type: 'text' },
        { key: 'total', label: 'Tổng doanh thu hiển thị', type: 'text' },
      ],
    },
    { data: { label: 'Doanh thu 30 ngày', total: '842,6M₫' } }
  );
  const modules = useSlot(
    'features.modules',
    {
      label: 'Các tính năng đi kèm',
      kind: 'list',
      itemLabel: 'Tính năng',
      maxItems: 10,
      fields: [{ key: 'label', label: 'Tên tính năng', type: 'text' }],
    },
    {
      items: [
        { label: 'Quảng cáo' },
        { label: 'Khuyến mãi' },
        { label: 'Báo cáo lãi lỗ' },
        { label: 'Nhân viên và phân quyền' },
        { label: 'Nhật ký hoạt động' },
      ],
    }
  );

  return (
    <>
      <div className="mt-16 lg:mt-24 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        <div>
          <EText as="h3" slot="features.channels.title" label="Tiêu đề tính năng đa kênh" text="Đơn, doanh thu và tồn kho về chung một nơi" className={featureTitle} />
          <EText
            slot="features.channels.body"
            label="Mô tả tính năng đa kênh"
            multiline
            text="Không còn mở ba tab để đối soát cuối ngày. Thấy ngay kênh nào đang kéo doanh số và mặt hàng nào sắp hết."
            className="mt-4 max-w-[460px] text-[16px] leading-[1.7] text-brand-muted"
          />
          <PointList
            slot="features.channels.points"
            label="Lợi ích của tính năng đa kênh"
            points={['Gom sản phẩm và đơn hàng từ Shopee, TikTok Shop, website về một chỗ', 'Cảnh báo khi mặt hàng sắp hết', 'Doanh thu và lãi tách theo từng kênh']}
          />
        </div>
        <EBox slot="features.channels.card" label="Thẻ doanh thu minh hoạ" className="rounded-[28px] border border-brand-line bg-white p-6 sm:p-8">
          <div className="flex items-baseline justify-between gap-4" {...revenue.bind}>
            <p className="text-[14px] font-semibold">{slotString(revenue.data, 'label')}</p>
            <p className="font-display font-extrabold text-[22px] tabular-nums">{slotString(revenue.data, 'total')}</p>
          </div>
          <div className="mt-5">
            <ChannelSplit />
          </div>
          {stock.shouldRender && (
            <ul className="mt-7 pt-5 border-t border-brand-line flex flex-col gap-3" {...stock.bind}>
              {stockRows(stock.items).map((item, index) => (
                <li key={`${item.product}-${index}`} className="flex items-center justify-between gap-4 text-[14px]">
                  <span className="text-brand-ink">{item.product}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums ${
                      item.low ? 'bg-[#FBEDEB] text-brand-accent' : 'bg-brand-sand text-brand-muted'
                    }`}
                  >
                    {item.low ? `Sắp hết, còn ${item.left}` : `Còn ${item.left}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </EBox>
      </div>

      <div className="mt-20 lg:mt-28 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        <div className="lg:order-2">
          <EText as="h3" slot="features.ai.title" label="Tiêu đề tính năng trợ lý AI" text="Bôi đen nội dung, trợ lý sửa ngay tại chỗ" className={featureTitle} />
          <EText
            slot="features.ai.body"
            label="Mô tả tính năng trợ lý AI"
            multiline
            text="Soát tiêu đề, mô tả và quảng cáo theo quy định của sàn trước khi đăng. Thử bấm vào ví dụ bên cạnh."
            className="mt-4 max-w-[460px] text-[16px] leading-[1.7] text-brand-muted"
          />
          <PointList
            slot="features.ai.points"
            label="Lợi ích của trợ lý AI"
            points={['Kiểm tra tiêu đề, mô tả và nội dung quảng cáo', 'Gợi ý câu thay thế ngay tại chỗ', 'Lưu lịch sử câu hỏi để xem lại']}
          />
        </div>
        <div className="lg:order-1">
          <AiContentDemo />
        </div>
      </div>

      <div className="mt-20 lg:mt-24 flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-8">
        <EText as="p" slot="features.modules.title" label="Tiêu đề dòng tính năng đi kèm" text="Đi kèm trong các gói" className="text-[15px] font-semibold text-brand-ink shrink-0" />
        {modules.shouldRender && (
          <ul className="flex flex-wrap gap-2.5" {...modules.bind}>
            {modules.items.map((item, index) => {
              const Icon = MODULE_ICONS[index % MODULE_ICONS.length];
              return (
                <li key={`${slotString(item, 'label')}-${index}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink">
                  <Icon className="w-4 h-4 text-brand-accent" aria-hidden="true" />
                  {slotString(item, 'label')}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
};

const StepsList: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const steps = useSlot(
    'steps.items',
    {
      label: 'Các bước bắt đầu',
      kind: 'list',
      itemLabel: 'Bước',
      maxItems: 4,
      fields: [
        { key: 'title', label: 'Tên bước', type: 'text' },
        { key: 'body', label: 'Mô tả', type: 'textarea' },
      ],
    },
    {
      items: [
        { title: 'Tạo tài khoản, chọn gói', body: 'Điền email và tên cửa hàng, rồi chọn gói theo số gian hàng bạn đang có.' },
        { title: 'Thêm gian hàng, nhập dữ liệu', body: 'Thêm gian hàng Shopee, TikTok Shop hoặc website, rồi nhập file sản phẩm và đơn hàng xuất từ Seller Center. Đồng bộ tự động bật khi sàn cấp quyền API.' },
        { title: 'Nhập giá vốn, xem lãi thật', body: 'Thêm giá vốn và chi phí. Nền tảng tính lãi từng đơn và gợi ý giá bán.' },
      ],
    }
  );
  if (!steps.shouldRender) return null;
  return (
    <ol className="relative mt-14 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8" {...steps.bind}>
      <motion.span
        aria-hidden="true"
        className="hidden md:block absolute left-0 right-0 top-[30px] h-px bg-brand-ink/20 origin-left"
        initial={reduceMotion ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '0px 0px -20% 0px' }}
        transition={{ duration: 1.1, ease: EASE }}
      />
      {steps.items.map((step, index) => (
        <motion.li
          key={`${slotString(step, 'title')}-${index}`}
          className="relative"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -20% 0px' }}
          transition={{ duration: 0.55, delay: 0.25 + index * 0.18, ease: EASE }}
        >
          <span className="relative inline-flex w-[60px] h-[60px] items-center justify-center rounded-full bg-brand-paper border border-brand-ink font-display font-extrabold text-[26px] tabular-nums">
            {index + 1}
          </span>
          <h3 className="mt-6 font-display font-extrabold text-[24px] tracking-[-0.02em]">{slotString(step, 'title')}</h3>
          <p className="mt-3 max-w-[340px] text-[16px] leading-[1.7] text-brand-muted">{slotString(step, 'body')}</p>
        </motion.li>
      ))}
    </ol>
  );
};

const AboutSection: React.FC = () => {
  const site = useSiteRender();
  const contact = useSlot('brand.contact', CONTACT_META, CONTACT_DEFAULTS);
  const stats = useSlot(
    'about.stats',
    {
      label: 'Số liệu về 22.11',
      kind: 'list',
      itemLabel: 'Số liệu',
      maxItems: 4,
      fields: [
        { key: 'label', label: 'Tên', type: 'text' },
        { key: 'value', label: 'Giá trị', type: 'text' },
      ],
    },
    {
      items: [
        { label: 'Thành lập', value: String(BRAND.foundedYear) },
        { label: 'Theo dõi trên Facebook', value: BRAND.facebookFollowers },
        { label: 'Dịch vụ', value: String(BRAND.services.length) },
      ],
    }
  );
  const photos = useSlot(
    'about.photos',
    {
      label: 'Ảnh đội ngũ',
      kind: 'list',
      itemLabel: 'Ảnh',
      maxItems: 6,
      fields: [
        { key: 'src', label: 'Ảnh', type: 'image' },
        { key: 'alt', label: 'Mô tả ảnh', type: 'text' },
      ],
    },
    { items: [] }
  );
  const phone = slotString(contact.data, 'phone');
  const photoItems = photos.items
    .map((item) => ({ src: slotString(item, 'src'), alt: slotString(item, 'alt', 'Đội ngũ 22.11 Creative') }))
    .filter((item) => resolveImageSrc(item.src, site.apiBaseUrl) !== undefined);

  return (
    <EBox as="section" slot="about.section" label="Khối Về chúng tôi" id="ve-2211" ariaLabelledBy="ve-2211-title" className="border-t border-brand-line bg-white/50 scroll-mt-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32 grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20">
        <div>
          <Logo size="lg" />
          <EText as="h2" id="ve-2211-title" slot="about.title" label="Tiêu đề Về chúng tôi" text="Đội ngũ đứng sau nền tảng" className="mt-10 font-display font-extrabold text-[34px] sm:text-[44px] leading-[1.08] tracking-[-0.03em] text-balance" />
          <EText
            slot="about.body"
            label="Giới thiệu đội ngũ"
            multiline
            text={`22.11 Creative Space là agency Digital Marketing và E-commerce ở ${BRAND.location}. Chúng tôi set up gian hàng, sản xuất nội dung, livestream và đào tạo cho nhà bán hàng, rồi đưa chính quy trình đó vào nền tảng này.`}
            className="mt-5 max-w-[520px] text-[17px] leading-[1.7] text-brand-muted"
          />
          {stats.shouldRender && (
            <dl className="mt-8 grid grid-cols-3 gap-4 max-w-[520px]" {...stats.bind}>
              {stats.items.map((item, index) => (
                <div key={`${slotString(item, 'label')}-${index}`}>
                  <dt className="text-[13px] text-brand-muted">{slotString(item, 'label')}</dt>
                  <dd className="mt-1 font-display font-extrabold text-[26px] tabular-nums">{slotString(item, 'value')}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-3" {...contact.bind}>
            <SocialLinks variant="button" facebookUrl={slotString(contact.data, 'facebook')} tiktokUrl={slotString(contact.data, 'tiktok')} />
            {phone && (
              <a
                href={phoneHref(phone)}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-brand-line text-[14px] font-medium text-brand-ink hover:bg-brand-ink hover:text-brand-paper transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
              >
                <Phone className="w-[18px] h-[18px]" aria-hidden="true" />
                {phone}
              </a>
            )}
          </div>
          {(photoItems.length > 0 || site.isEditing) && (
            <div className="mt-10 grid grid-cols-2 gap-4 min-h-[80px]" {...photos.bind}>
              {photoItems.length === 0 && (
                <p className="col-span-2 rounded-[18px] border-2 border-dashed border-brand-kraft px-4 py-6 text-center text-[13px] text-brand-muted">
                  Bấm vào đây để thêm ảnh đội ngũ
                </p>
              )}
              {photoItems.map((photo) => (
                <img key={photo.src} src={resolveImageSrc(photo.src, site.apiBaseUrl)} alt={photo.alt} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-[18px]" />
              ))}
            </div>
          )}
        </div>
        <div>
          <EText as="h2" slot="faq.title" label="Tiêu đề Câu hỏi thường gặp" text="Câu hỏi thường gặp" className="font-display font-extrabold text-[34px] sm:text-[44px] leading-[1.08] tracking-[-0.03em]" />
          <div className="mt-8">
            <FaqSection />
          </div>
        </div>
      </div>
    </EBox>
  );
};

const SiteFooter: React.FC = () => {
  const contact = useSlot('brand.contact', CONTACT_META, CONTACT_DEFAULTS);
  const phone = slotString(contact.data, 'phone');
  const messenger = slotString(contact.data, 'messenger');
  const location = slotString(contact.data, 'location');
  const columnHeading = 'text-[14px] font-semibold';
  return (
    <EBox as="footer" slot="footer" label="Chân trang" className="bg-brand-ink text-brand-paper pb-24 lg:pb-0">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] gap-10">
        <div>
          <Logo size="lg" tone="paper" />
          <EText slot="footer.tagline" label="Câu giới thiệu ở chân trang" text={BRAND.tagline} className="mt-6 max-w-[320px] text-[14px] leading-[1.65] opacity-70" />
          <SocialLinks tone="paper" className="mt-6" facebookUrl={slotString(contact.data, 'facebook')} tiktokUrl={slotString(contact.data, 'tiktok')} />
        </div>
        <nav aria-label="Liên kết chân trang">
          <EText slot="footer.col1" label="Tiêu đề cột Nền tảng" text="Nền tảng" className={columnHeading} />
          <ul className="mt-4 flex flex-col gap-2.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="text-[14px] opacity-70 hover:opacity-100 transition-opacity">{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <EText slot="footer.col2" label="Tiêu đề cột Tài khoản" text="Tài khoản" className={columnHeading} />
          <ul className="mt-4 flex flex-col gap-2.5">
            <li><Link to="/login" className="text-[14px] opacity-70 hover:opacity-100 transition-opacity">Đăng nhập</Link></li>
            <li><Link to="/register" className="text-[14px] opacity-70 hover:opacity-100 transition-opacity">Tạo tài khoản</Link></li>
          </ul>
        </div>
        <div>
          <EText slot="footer.col3" label="Tiêu đề cột Liên hệ" text="Liên hệ" className={columnHeading} />
          <ul className="mt-4 flex flex-col gap-2.5 text-[14px] opacity-70" {...contact.bind}>
            {phone && <li><a href={phoneHref(phone)} className="hover:opacity-100">{phone}</a></li>}
            {messenger && <li><a href={messenger} target="_blank" rel="noopener noreferrer" className="hover:opacity-100">Nhắn tin qua Messenger</a></li>}
            {location && (
              <li className="flex items-start gap-1.5">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                {location}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <EText slot="footer.copyright" label="Dòng bản quyền" text="© {nam} 22.11 Creative" className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 text-[13px] opacity-70" />
      </div>
    </EBox>
  );
};

export const LandingScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { isEditing } = useSiteRender();
  const reduceMotion = useReducedMotion();
  const contact = useSlot('brand.contact', CONTACT_META, CONTACT_DEFAULTS);
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(false);
  const [showStickyCta, setShowStickyCta] = useState(false);

  const loadPlans = useCallback(() => {
    setPlansLoading(true);
    setPlansError(false);
    billingApi
      .getAllPlans()
      .then(({ data }) => setPlans([...data.data].sort((a, b) => a.priceMonthly - b.priceMonthly)))
      .catch(() => setPlansError(true))
      .finally(() => setPlansLoading(false));
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    const onScroll = () => {
      const nearBottom = window.innerHeight + window.scrollY > document.body.scrollHeight - 520;
      setShowStickyCta(window.scrollY > 640 && !nearBottom);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const lowestPrice = plans.length > 0 ? formatVnd(plans[0].priceMonthly) : '';

  return (
    <div data-brand-site="" className="min-h-screen bg-brand-paper font-brand text-brand-ink antialiased">
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-brand-ink focus:text-brand-paper focus:px-4 focus:py-2 focus:rounded-full"
      >
        Bỏ qua tới nội dung
      </a>

      <AnnouncementBar />
      <LandingHeader isAuthenticated={isAuthenticated} />

      <main id="noi-dung" className="-mt-[72px]">
        <EBox as="section" slot="hero.section" label="Khối đầu trang" className="relative overflow-clip pt-[72px]">
          <div aria-hidden="true" className="absolute inset-0 brand-grain [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_70%)]" />
          <motion.div
            aria-hidden="true"
            className="absolute -right-40 top-10 w-[620px] h-[620px] rounded-full bg-brand-red/15 blur-[110px]"
            animate={reduceMotion ? undefined : { x: [0, -40, 0], y: [0, 30, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6 pt-10 pb-20 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] gap-14 lg:gap-10 items-center">
            <motion.div variants={heroContainer} initial={reduceMotion ? false : 'hidden'} animate="show">
              <motion.div variants={heroItem}>
                <CampaignPill />
              </motion.div>
              <motion.h1 variants={heroItem} className="mt-7 font-display font-extrabold text-[40px] sm:text-[60px] xl:text-[68px] leading-[1.04] tracking-[-0.035em] text-brand-ink">
                <EText as="span" slot="hero.titleLine1" label="Tiêu đề chính, dòng 1" text="Bứt phá doanh số" className="block sm:whitespace-nowrap" />
                <span className="block whitespace-nowrap">
                  <EText as="span" slot="hero.titlePrefix" label="Tiêu đề chính, chữ trước phần đổi luân phiên" text="trên" />{' '}
                  <RotatingChannel />
                </span>
              </motion.h1>
              <motion.div variants={heroItem}>
                <EText
                  slot="hero.subtitle"
                  label="Mô tả dưới tiêu đề"
                  multiline
                  text="Đơn hàng, tồn kho và lãi thật của mọi gian hàng về chung một màn hình. Trợ lý AI soát nội dung trước khi bạn đăng lên sàn."
                  className="mt-7 max-w-[500px] text-[17px] sm:text-[18px] leading-[1.65] text-brand-muted"
                />
              </motion.div>
              <motion.div variants={heroItem} className="mt-9 flex flex-col sm:flex-row gap-3">
                <StartLink slot="hero.primaryCta" label="Nút chính ở phần mở đầu" className={primaryCta} isAuthenticated={isAuthenticated} />
                <ELink slot="hero.secondaryCta" label="Nút phụ ở phần mở đầu" text="Tính thử lãi sản phẩm" href="#tinh-lai" className={secondaryCta} />
              </motion.div>
              {(lowestPrice || isEditing) && (
                <motion.div variants={heroItem}>
                  <EText
                    slot="hero.priceNote"
                    label="Dòng giá dưới nút"
                    text="Từ {gia_thap_nhat} mỗi tháng. Đổi gói bất cứ lúc nào."
                    variables={{ gia_thap_nhat: lowestPrice || '299.000₫' }}
                    help="{gia_thap_nhat} tự lấy giá gói rẻ nhất trong hệ thống."
                    className="mt-5 text-[14px] text-brand-muted"
                  />
                </motion.div>
              )}
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 40, rotate: 1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
            >
              <ProductPreview />
            </motion.div>
          </div>
        </EBox>

        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <EImage
            slot="promo.banner"
            label="Banner sự kiện"
            alt="Banner chương trình của 22.11 Creative"
            defaultHidden
            linkable
            help="Ảnh ngang khoảng 2400×600px hiển thị đẹp nhất. Bật trong lớp chiến dịch để chỉ hiện theo lịch."
            className="block mb-14 overflow-hidden rounded-[24px]"
            imageClassName="w-full h-auto object-cover"
          />
        </div>

        <DisciplineMarquee />

        <section id="giai-phap" aria-labelledby="giai-phap-title" className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32 scroll-mt-16">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-12 lg:gap-16 items-center">
            <div>
              <EText as="h2" id="giai-phap-title" slot="features.title" label="Tiêu đề phần Giải pháp" text="Một màn hình cho cả ba kênh bán" className="font-display font-extrabold text-[38px] sm:text-[56px] leading-[1.04] tracking-[-0.03em] text-balance" />
              <EText
                slot="features.subtitle"
                label="Mô tả phần Giải pháp"
                multiline
                text="Làm ra từ kinh nghiệm set up và vận hành gian hàng thật của đội ngũ 22.11 Creative. Mọi việc lặt vặt mỗi ngày, từ đơn mới, hàng sắp hết đến mô tả bị sàn nhắc, đều hiện ở một nơi."
                className="mt-5 max-w-[560px] text-[17px] leading-[1.7] text-brand-muted"
              />
              <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Các kênh kết nối">
                {CHANNEL_ORDER.map((key) => (
                  <li key={key} className="inline-flex items-center gap-2 h-10 pl-3 pr-4 rounded-full bg-white border border-brand-line text-[14px] font-medium">
                    <span className={`w-2.5 h-2.5 rounded-full ${CHANNELS[key].dotClass}`} aria-hidden="true" />
                    {CHANNELS[key].label}
                  </li>
                ))}
              </ul>
              <ELink
                slot="features.cta"
                label="Liên kết dưới phần Giải pháp"
                text="Xem cách nền tảng tính lãi"
                href="#tinh-lai"
                icon={<ArrowDownRight className="w-4 h-4" aria-hidden="true" />}
                className="mt-8 inline-flex flex-row-reverse items-center gap-1.5 text-[15px] font-semibold text-brand-accent underline underline-offset-4 decoration-brand-accent/30 hover:decoration-brand-accent"
              />
            </div>
            <ActivityTicker />
          </div>
          <FeatureRows />
        </section>

        <EBox as="section" slot="calc.section" label="Khối máy tính lãi" id="tinh-lai" ariaLabelledBy="tinh-lai-title" className="bg-brand-sand scroll-mt-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32 grid grid-cols-1 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.6fr)] gap-12 lg:gap-14 items-start">
            <div className="lg:sticky lg:top-28">
              <EText as="h2" id="tinh-lai-title" slot="calc.title" label="Tiêu đề máy tính lãi" text="Giảm giá 10% còn lãi không?" className={sectionTitle} />
              <EText
                slot="calc.body"
                label="Mô tả máy tính lãi"
                multiline
                text="Kéo thử các thanh trượt. Con số bên cạnh là lãi sau giá vốn, phí sàn, quảng cáo và vận hành, đúng cách nền tảng tính cho từng sản phẩm của bạn."
                className="mt-5 text-[17px] leading-[1.7] text-brand-muted"
              />
              <EText
                slot="calc.note"
                label="Ghi chú phí sàn"
                multiline
                text="Phí sàn khác nhau theo ngành hàng và chương trình bạn tham gia. Nhập đúng mức phí của gian hàng để có kết quả sát nhất."
                className="mt-5 text-[14px] leading-[1.6] text-brand-muted"
              />
            </div>
            <ProfitCalculator />
          </div>
        </EBox>

        <section aria-labelledby="bat-dau-title" className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32">
          <EText as="h2" id="bat-dau-title" slot="steps.title" label="Tiêu đề phần các bước" text="Bắt đầu trong ba bước" className={sectionTitle} />
          <StepsList />
        </section>

        <CampaignBand />

        <section id="bang-gia" aria-labelledby="bang-gia-title" className="scroll-mt-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32">
            <div className="max-w-[780px]">
              <EText as="h2" id="bang-gia-title" slot="pricing.title" label="Tiêu đề bảng giá" text="Chọn gói theo số gian hàng" className={sectionTitle} />
              <EText slot="pricing.subtitle" label="Mô tả bảng giá" text="Thanh toán theo tháng. Đổi gói bất cứ lúc nào trong phần Cài đặt." className="mt-5 text-[17px] leading-[1.7] text-brand-muted" />
            </div>
            <div className="mt-14">
              <PricingSection plans={plans} isLoading={plansLoading} hasError={plansError} onRetry={loadPlans} />
            </div>
          </div>
        </section>

        <AboutSection />

        <section aria-labelledby="cta-title" className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 lg:py-32">
          <EText
            as="h2"
            id="cta-title"
            slot="cta.title"
            label="Câu kêu gọi cuối trang"
            text="Đơn về từ ba kênh. Lãi nằm gọn trong một màn hình."
            className="max-w-[900px] font-display font-extrabold text-[44px] sm:text-[72px] leading-[1.02] tracking-[-0.04em] text-balance"
          />
          <div className="mt-10 flex flex-col sm:flex-row gap-3">
            <StartLink slot="cta.primary" label="Nút chính cuối trang" className={primaryCta} isAuthenticated={isAuthenticated} />
            <ELink
              slot="cta.secondary"
              label="Nút phụ cuối trang"
              text="Hỏi đội ngũ 22.11"
              href={slotString(contact.data, 'messenger', '#')}
              icon={<MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />}
              className={secondaryCta}
            />
          </div>
        </section>
      </main>

      <SiteFooter />

      <AnimatePresence>
        {showStickyCta && !isEditing && (
          <motion.div
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: EASE }}
            className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-brand-line bg-brand-paper/95 backdrop-blur-md px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]"
          >
            <StartLink slot="hero.primaryCta" label="Nút chính ở phần mở đầu" isAuthenticated={isAuthenticated} className="flex w-full items-center justify-center h-12 rounded-full bg-brand-accent text-white font-semibold text-[15px]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
