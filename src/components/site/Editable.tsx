import React from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus } from 'lucide-react';
import { useSlot } from '../../hooks/useSlot';
import type { SlotDefaults, SlotStyle, SlotStyleKey } from '../../types/site';

const TEXT_STYLES: SlotStyleKey[] = ['color', 'fontSize', 'fontWeight', 'fontFamily', 'textAlign'];
const LINK_STYLES: SlotStyleKey[] = ['color', 'backgroundColor', 'fontSize', 'fontWeight'];
const BOX_STYLES: SlotStyleKey[] = ['backgroundColor', 'color'];

type TextTag = 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div' | 'li' | 'dt' | 'dd' | 'figcaption' | 'strong';
type BoxTag = 'section' | 'div' | 'aside' | 'footer' | 'header' | 'figure' | 'ul';

interface EditableBase {
  slot: string;
  label: string;
  className?: string;
  help?: string;
}

interface ETextProps extends EditableBase {
  as?: TextTag;
  text: string;
  defaultStyle?: SlotStyle;
  defaultHidden?: boolean;
  styles?: SlotStyleKey[];
  variables?: Record<string, string>;
  multiline?: boolean;
  id?: string;
}

export const EText: React.FC<ETextProps> = ({
  slot: key,
  label,
  as = 'p',
  text,
  className,
  defaultStyle,
  defaultHidden,
  styles = TEXT_STYLES,
  variables,
  multiline,
  help,
  id,
}) => {
  const slot = useSlot(key, { label, kind: 'text', styles, multiline, help }, { text, style: defaultStyle, hidden: defaultHidden }, variables);
  if (!slot.shouldRender) return null;
  return React.createElement(as, { id, className, style: slot.style, ...slot.bind }, slot.text);
};

interface ELinkProps extends EditableBase {
  text: string;
  href: string;
  icon?: React.ReactNode;
  styles?: SlotStyleKey[];
  defaultHidden?: boolean;
  onClick?: () => void;
}

function isInternalRoute(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

export const ELink: React.FC<ELinkProps> = ({
  slot: key,
  label,
  text,
  href,
  icon,
  className,
  styles = LINK_STYLES,
  defaultHidden,
  help,
  onClick,
}) => {
  const slot = useSlot(key, { label, kind: 'link', styles, help }, { text, href, hidden: defaultHidden });
  if (!slot.shouldRender) return null;
  const content = (
    <>
      {icon}
      {slot.text}
    </>
  );
  if (isInternalRoute(slot.href)) {
    return (
      <Link to={slot.href} className={className} style={slot.style} onClick={onClick} {...slot.bind}>
        {content}
      </Link>
    );
  }
  return (
    <a
      href={slot.href}
      className={className}
      style={slot.style}
      onClick={onClick}
      target={isExternal(slot.href) ? '_blank' : undefined}
      rel={isExternal(slot.href) ? 'noopener noreferrer' : undefined}
      {...slot.bind}
    >
      {content}
    </a>
  );
};

interface EBoxProps extends EditableBase {
  as?: BoxTag;
  children: React.ReactNode;
  id?: string;
  defaultStyle?: SlotStyle;
  defaultHidden?: boolean;
  styles?: SlotStyleKey[];
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

export const EBox: React.FC<EBoxProps> = ({
  slot: key,
  label,
  as = 'div',
  children,
  className,
  id,
  defaultStyle,
  defaultHidden,
  styles = BOX_STYLES,
  ariaLabel,
  ariaLabelledBy,
  help,
}) => {
  const slot = useSlot(key, { label, kind: 'box', styles, help }, { style: defaultStyle, hidden: defaultHidden });
  if (!slot.shouldRender) return null;
  return React.createElement(
    as,
    { id, className, style: slot.style, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...slot.bind },
    children
  );
};

interface EImageProps extends EditableBase {
  src?: string;
  alt: string;
  imageClassName?: string;
  defaultHidden?: boolean;
  linkable?: boolean;
}

export const EImage: React.FC<EImageProps> = ({
  slot: key,
  label,
  src,
  alt,
  className,
  imageClassName,
  defaultHidden,
  linkable,
  help,
}) => {
  const slot = useSlot(
    key,
    { label, kind: 'image', help, fields: linkable ? [{ key: 'href', label: 'Bấm vào ảnh sẽ mở', type: 'url' }] : undefined },
    { src, alt, hidden: defaultHidden }
  );
  if (!slot.shouldRender) return null;
  if (!slot.src) {
    if (!slot.bind['data-slot']) return null;
    return (
      <div className={`${className ?? ''} flex flex-col items-center justify-center gap-2 border-2 border-dashed border-brand-kraft bg-brand-sand/60 text-brand-muted min-h-[160px]`} {...slot.bind}>
        <ImagePlus className="w-6 h-6" aria-hidden="true" />
        <span className="text-[13px] font-medium">{label}: bấm để thêm ảnh</span>
      </div>
    );
  }
  const image = <img src={slot.src} alt={slot.alt} loading="lazy" className={imageClassName} />;
  const linkHref = typeof slot.data.href === 'string' && slot.data.href ? slot.data.href : '';
  if (linkable && linkHref) {
    return (
      <a href={linkHref.startsWith('/') || linkHref.startsWith('#') || /^https?:\/\//i.test(linkHref) ? linkHref : '#'} className={className} {...slot.bind}>
        {image}
      </a>
    );
  }
  return (
    <div className={className} {...slot.bind}>
      {image}
    </div>
  );
};
