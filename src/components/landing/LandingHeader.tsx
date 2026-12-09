import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { SocialLinks } from '../brand/SocialLinks';
import { ELink, EText } from '../site/Editable';
import { useSiteRender } from '../../contexts/SiteContentContext';
import { useSlot } from '../../hooks/useSlot';

export const NAV_ITEMS = [
  { href: '#giai-phap', label: 'Giải pháp', slot: 'header.nav.solutions' },
  { href: '#tinh-lai', label: 'Tính lãi', slot: 'header.nav.calculator' },
  { href: '#bang-gia', label: 'Bảng giá', slot: 'header.nav.pricing' },
  { href: '#ve-2211', label: 'Về 22.11', slot: 'header.nav.about' },
];

const NAV_STYLES: ('color' | 'fontWeight')[] = ['color', 'fontWeight'];

export const AnnouncementBar: React.FC = () => {
  const slot = useSlot(
    'announce.bar',
    {
      label: 'Thanh thông báo đầu trang',
      kind: 'link',
      styles: ['backgroundColor', 'color', 'fontWeight'],
      help: 'Dùng cho tin ngắn theo dịp, ví dụ lịch sale 3.3 hoặc ưu đãi tháng. Để trống đường dẫn nếu không cần bấm.',
    },
    { text: 'Thông báo mới từ 22.11 Creative', href: '', hidden: true }
  );
  if (!slot.shouldRender) return null;
  const isLink = slot.href !== '#' && slot.href !== '';
  const className = 'block w-full bg-brand-accent px-4 py-2.5 text-center text-[13px] sm:text-[14px] font-medium text-white';
  return isLink ? (
    <a href={slot.href} className={`${className} hover:underline underline-offset-4`} style={slot.style} {...slot.bind}>
      {slot.text}
    </a>
  ) : (
    <p className={className} style={slot.style} {...slot.bind}>
      {slot.text}
    </p>
  );
};

interface LandingHeaderProps {
  isAuthenticated: boolean;
}

export const LandingHeader: React.FC<LandingHeaderProps> = ({ isAuthenticated }) => {
  const { isEditing } = useSiteRender();
  const showGuestActions = !isAuthenticated || isEditing;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 border-b ${
        isScrolled || isMenuOpen ? 'bg-brand-paper/92 backdrop-blur-md border-brand-line' : 'bg-transparent border-transparent'
      }`}
    >
      <motion.div
        aria-hidden="true"
        className="absolute left-0 right-0 bottom-[-1px] h-[2px] bg-brand-accent origin-left"
        style={{ scaleX: reduceMotion ? scrollYProgress : progress }}
      />
      <div className="mx-auto max-w-[1200px] h-[72px] px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link to="/" aria-label="22.11 Creative, trang chủ" className="rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink">
          <Logo size="sm" />
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3.5 py-2 rounded-full text-[14px] font-medium text-brand-ink hover:bg-brand-sand transition-colors focus-visible:outline-2 focus-visible:outline-brand-ink"
            >
              <EText as="span" slot={item.slot} label={`Menu: ${item.label}`} text={item.label} styles={NAV_STYLES} />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {!showGuestActions ? (
            <Link to="/overview" className="hidden sm:inline-flex items-center h-10 px-5 rounded-full bg-brand-ink text-brand-paper font-semibold text-[14px] hover:bg-black transition-colors">
              Vào bảng điều khiển
            </Link>
          ) : (
            <>
              <ELink
                slot="header.login"
                label="Nút Đăng nhập trên menu"
                text="Đăng nhập"
                href="/login"
                className="hidden sm:inline-flex items-center h-10 px-4 rounded-full text-brand-ink font-semibold text-[14px] hover:bg-brand-sand transition-colors"
              />
              <ELink
                slot="header.cta"
                label="Nút Tạo tài khoản trên menu"
                text="Tạo tài khoản"
                href="/register"
                className="inline-flex items-center h-10 px-5 rounded-full bg-brand-accent text-white font-semibold text-[14px] hover:bg-brand-accent-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
              />
            </>
          )}
          <button
            type="button"
            onClick={() => setIsMenuOpen((value) => !value)}
            aria-expanded={isMenuOpen}
            aria-controls="landing-menu"
            aria-label={isMenuOpen ? 'Đóng menu' : 'Mở menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-brand-line text-brand-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-ink"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            id="landing-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="lg:hidden absolute inset-x-0 top-full h-[calc(100dvh-72px)] bg-brand-paper border-t border-brand-line px-4 pt-4 pb-8 flex flex-col"
          >
            <nav aria-label="Điều hướng trên điện thoại" className="flex flex-col">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  className="py-4 border-b border-brand-line font-display font-extrabold text-[28px] tracking-[-0.02em] text-brand-ink"
                >
                  <EText as="span" slot={item.slot} label={`Menu: ${item.label}`} text={item.label} styles={NAV_STYLES} />
                </a>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-3">
              {!showGuestActions ? (
                <Link to="/overview" className="inline-flex items-center justify-center h-12 rounded-full bg-brand-ink text-brand-paper font-semibold">
                  Vào bảng điều khiển
                </Link>
              ) : (
                <>
                  <ELink slot="header.cta" label="Nút Tạo tài khoản trên menu" text="Tạo tài khoản" href="/register" className="inline-flex items-center justify-center h-12 rounded-full bg-brand-accent text-white font-semibold" />
                  <ELink slot="header.login" label="Nút Đăng nhập trên menu" text="Đăng nhập" href="/login" className="inline-flex items-center justify-center h-12 rounded-full border border-brand-ink text-brand-ink font-semibold" />
                </>
              )}
              <SocialLinks className="justify-center mt-2" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
