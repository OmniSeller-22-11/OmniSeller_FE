import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { SocialLinks } from '../brand/SocialLinks';
import { BRAND } from '../../config/brand';
import { CHANNELS } from '../landing/channels';
import { useDemoOrderFeed } from '../../hooks/useDemoOrderFeed';
import { slotString, useSlot } from '../../hooks/useSlot';
import { useSiteRender } from '../../contexts/SiteContentContext';
import { formatVnd } from '../../utils/format';
import { toDemoOrders } from '../landing/demoOrders';
import { EBox, EText } from '../site/Editable';
import { CONTACT_DEFAULTS, CONTACT_META, HERO_ORDERS_DEFAULTS, HERO_ORDERS_META } from '../../config/sharedSlots';

const EASE = [0.22, 1, 0.36, 1] as const;

export const authStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

export const authItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const OrderFeedBody: React.FC<{ feed: ReturnType<typeof toDemoOrders>; caption: string }> = ({ feed, caption }) => {
  const reduceMotion = useReducedMotion();
  const { orders } = useDemoOrderFeed({ feed, isActive: true, visible: 3, intervalMs: 2600 });
  return (
    <div className="rounded-[22px] bg-brand-paper text-brand-ink p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
      <p className="flex items-center justify-between px-2 pt-1 pb-2 text-[12px]">
        <span className="font-semibold">Đơn mới, tất cả kênh</span>
        <span className="text-brand-muted">{caption}</span>
      </p>
      <ul className="min-h-[168px] [@media(max-height:760px)]:min-h-0 [@media(max-height:760px)]:max-h-[118px] overflow-hidden">
        <AnimatePresence initial={false}>
          {orders.map((order) => (
            <motion.li
              key={order.id}
              layout={!reduceMotion}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={reduceMotion ? { duration: 0.4 } : { type: 'spring', stiffness: 420, damping: 34 }}
              className="flex items-center gap-3 rounded-[14px] bg-white px-3 py-2.5 mb-1.5 last:mb-0"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${CHANNELS[order.channel].dotClass}`} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{order.product}</span>
                <span className="block text-[11px] text-brand-muted">{CHANNELS[order.channel].label}</span>
              </span>
              <span className="text-right">
                <span className="block text-[13px] font-semibold tabular-nums">{formatVnd(order.amount)}</span>
                <span className="block text-[11px] tabular-nums text-success">lãi {formatVnd(order.profit)}</span>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
};

const OrderFeed: React.FC = () => {
  const slot = useSlot('hero.orders', HERO_ORDERS_META, HERO_ORDERS_DEFAULTS);
  const caption = useSlot('hero.previewCaption', { label: 'Ghi chú số liệu minh hoạ', kind: 'text' }, { text: 'Số liệu minh hoạ' });
  const itemsKey = JSON.stringify(slot.items);
  const feed = useMemo(() => toDemoOrders(JSON.parse(itemsKey) as typeof slot.items), [itemsKey]);
  return (
    <div {...slot.bind}>
      <OrderFeedBody key={itemsKey} feed={feed} caption={caption.text} />
    </div>
  );
};

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  const reduceMotion = useReducedMotion();
  const { countdownTarget, isEditing } = useSiteRender();
  const contact = useSlot('brand.contact', CONTACT_META, CONTACT_DEFAULTS);
  const showCampaignNote = countdownTarget !== null || isEditing;

  return (
    <div data-brand-auth="" className="min-h-screen lg:h-dvh lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] bg-brand-paper font-brand text-brand-ink antialiased">
      <EBox as="aside" slot="auth.aside" label="Cột trái trang đăng nhập/đăng ký" className="hidden lg:flex relative overflow-hidden flex-col justify-between gap-6 bg-brand-ink text-brand-paper px-12 xl:px-16 py-[clamp(24px,5vh,48px)]">
        <div aria-hidden="true" className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.08)_1px,transparent_1px)] [background-size:22px_22px]" />
        <motion.div
          aria-hidden="true"
          className="absolute -left-32 -bottom-40 w-[520px] h-[520px] rounded-full bg-brand-red/35 blur-[120px]"
          animate={reduceMotion ? undefined : { x: [0, 50, 0], y: [0, -30, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />

        <Link to="/" aria-label="Về trang chủ 22.11 Creative" className="relative self-start rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-paper">
          <Logo size="md" tone="paper" />
        </Link>

        <div className="relative max-w-[460px] min-h-0">
          <EText
            as="h2"
            slot="auth.asideTitle"
            label="Tiêu đề cột trái"
            text="Đơn từ ba kênh, lãi trong một màn hình."
            className="font-display font-extrabold text-[clamp(34px,5.6vh,56px)] leading-[1.03] tracking-[-0.035em] text-balance"
          />
          <EText
            slot="auth.asideTagline"
            label="Mô tả cột trái"
            text={`${BRAND.tagline}.`}
            className="mt-[clamp(10px,2vh,20px)] text-[16px] leading-[1.6] opacity-70 [@media(max-height:760px)]:hidden"
          />
          <EBox slot="auth.feed" label="Bảng đơn hàng minh hoạ ở cột trái" styles={[]} className="mt-[clamp(16px,4vh,40px)] [@media(max-height:560px)]:hidden">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
            >
              <OrderFeed />
            </motion.div>
          </EBox>
        </div>

        <div className="relative flex items-end justify-between gap-6">
          {showCampaignNote ? (
            <EText
              slot="auth.campaignNote"
              label="Dòng nhắc sự kiện ở cột trái"
              text="Còn {ngay} ngày đến {su_kien}. Gian hàng của bạn đã sẵn sàng?"
              defaultHidden
              className="max-w-[300px] text-[13px] leading-[1.5] opacity-70"
            />
          ) : (
            <p className="text-[13px] opacity-70">{slotString(contact.data, 'location')}</p>
          )}
          <SocialLinks tone="paper" facebookUrl={slotString(contact.data, 'facebook')} tiktokUrl={slotString(contact.data, 'tiktok')} />
        </div>
      </EBox>

      <main className="no-scrollbar flex flex-col min-h-screen lg:min-h-0 lg:h-dvh lg:overflow-y-auto px-5 sm:px-10 lg:px-16 py-6 sm:py-[clamp(16px,3vh,32px)]">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="Về trang chủ 22.11 Creative" className="lg:invisible rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink">
            <Logo size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 h-9 pl-2 pr-3.5 rounded-full text-[13px] font-medium text-brand-muted hover:bg-brand-sand hover:text-brand-ink transition-colors focus-visible:outline-2 focus-visible:outline-brand-ink"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Trang chủ
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center py-[clamp(8px,3vh,40px)]">
          <motion.div
            className="w-full max-w-[420px]"
            variants={authStagger}
            initial={reduceMotion ? false : 'hidden'}
            animate="show"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export const authInputClass =
  'w-full h-12 [@media(max-height:820px)]:h-11 [@media(max-height:700px)]:h-10 pl-11 pr-4 rounded-[12px] border border-brand-line bg-white text-[15px] text-brand-ink placeholder:text-brand-muted/70 outline-none transition-[border-color,box-shadow] hover:border-brand-kraft focus:border-brand-ink focus:shadow-[0_0_0_4px_rgba(20,20,20,0.06)]';

export const authPrimaryButtonClass =
  'brand-shine w-full h-12 [@media(max-height:820px)]:h-11 [@media(max-height:700px)]:h-10 rounded-full bg-brand-accent text-white font-semibold text-[15px] shadow-[0_14px_30px_-16px_rgba(163,32,27,0.9)] transition-[background-color,transform] hover:bg-brand-accent-hover active:scale-[0.99] disabled:opacity-60 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';

export const AuthField: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <div className="relative">
    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted" aria-hidden="true">
      {icon}
    </span>
    {children}
  </div>
);

export const AuthDivider: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-center gap-3 my-[clamp(10px,2.4vh,24px)]" role="separator">
    <span className="h-px flex-1 bg-brand-line" />
    <span className="text-[13px] text-brand-muted">{label}</span>
    <span className="h-px flex-1 bg-brand-line" />
  </div>
);

export const AuthError: React.FC<{ message: string }> = ({ message }) => (
  <motion.div
    role="alert"
    initial={{ opacity: 0, y: -6 }}
    animate={{ opacity: 1, y: 0 }}
    className="mt-4 px-4 py-3 rounded-[12px] border border-[#F0C4BF] bg-[#FBEDEB] text-[14px] text-[#8E1B16]"
  >
    {message}
  </motion.div>
);
