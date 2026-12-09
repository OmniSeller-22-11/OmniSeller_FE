import React from 'react';
import { BRAND } from '../../config/brand';

type SocialTone = 'ink' | 'paper';
type SocialVariant = 'icon' | 'button';

interface SocialLinksProps {
  tone?: SocialTone;
  variant?: SocialVariant;
  className?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
}

const FacebookIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
  </svg>
);

const TikTokIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48" />
  </svg>
);

const SAFE_SOCIAL_URL = /^https:\/\//i;

export const SocialLinks: React.FC<SocialLinksProps> = ({
  tone = 'ink',
  variant = 'icon',
  className = '',
  facebookUrl = BRAND.socials.facebook,
  tiktokUrl = BRAND.socials.tiktok,
}) => {
  const links = [
    { key: 'facebook', label: 'Facebook', href: SAFE_SOCIAL_URL.test(facebookUrl) ? facebookUrl : BRAND.socials.facebook, Icon: FacebookIcon },
    { key: 'tiktok', label: 'TikTok', href: SAFE_SOCIAL_URL.test(tiktokUrl) ? tiktokUrl : BRAND.socials.tiktok, Icon: TikTokIcon },
  ];
  const iconTone =
    tone === 'ink'
      ? 'text-brand-ink border-brand-line hover:bg-brand-ink hover:text-brand-paper focus-visible:outline-brand-ink'
      : 'text-brand-paper border-white/25 hover:bg-brand-paper hover:text-brand-ink focus-visible:outline-brand-paper';

  return (
    <ul className={`flex items-center gap-3 ${className}`}>
      {links.map(({ key, label, href, Icon }) => (
        <li key={key}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} của 22.11 Creative (mở tab mới)`}
            className={
              variant === 'icon'
                ? `inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${iconTone}`
                : `inline-flex items-center gap-2 h-11 px-5 rounded-full border font-brand font-medium text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${iconTone}`
            }
          >
            <Icon className="w-[18px] h-[18px]" />
            {variant === 'button' && <span>{label}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
};
