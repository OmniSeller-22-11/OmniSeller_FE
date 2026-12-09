import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { slotString, useSlot } from '../../hooks/useSlot';
import { useSiteRender } from '../../contexts/SiteContentContext';
import { EBox, ELink, EText } from '../site/Editable';
import { CONTACT_DEFAULTS, CONTACT_META, COUNTDOWN_DEFAULTS, COUNTDOWN_META, phoneHref } from '../../config/sharedSlots';

const UNITS = [
  { key: 'days', label: 'ngày' },
  { key: 'hours', label: 'giờ' },
  { key: 'minutes', label: 'phút' },
  { key: 'seconds', label: 'giây' },
] as const;

const Countdown: React.FC<{ target: string }> = ({ target }) => {
  const countdown = useCountdown(target);
  return (
    <>
      {UNITS.map((unit) => (
        <div key={unit.key} className="min-w-[68px] sm:min-w-[92px] rounded-[18px] bg-black/20 border border-white/20 px-2 py-3 text-center">
          <dd className="font-display font-extrabold text-[34px] sm:text-[48px] leading-none tabular-nums">
            {String(countdown[unit.key]).padStart(2, '0')}
          </dd>
          <dt className="mt-1.5 text-[12px] opacity-80">{unit.label}</dt>
        </div>
      ))}
    </>
  );
};

export const CampaignBand: React.FC = () => {
  const { countdownTarget, isEditing } = useSiteRender();
  const countdownSlot = useSlot('campaign.countdown', COUNTDOWN_META, COUNTDOWN_DEFAULTS);
  const contact = useSlot('brand.contact', CONTACT_META, CONTACT_DEFAULTS);
  const phone = slotString(contact.data, 'phone');
  const messenger = slotString(contact.data, 'messenger', '#');
  const showCountdown = countdownTarget !== null || isEditing;

  return (
    <EBox
      as="section"
      slot="campaign.band"
      label="Khối chiến dịch (nền đỏ)"
      id="tet"
      ariaLabelledBy="campaign-title"
      defaultHidden
      help="Bật khối này trong lớp chiến dịch để hiện theo lịch."
      className="relative overflow-clip bg-brand-accent text-brand-paper scroll-mt-20"
    >
      <EText
        as="span"
        slot="campaign.bigText"
        label="Chữ trang trí lớn phía sau"
        text=""
        styles={['fontSize']}
        className="pointer-events-none select-none absolute -right-6 -bottom-16 sm:-bottom-24 font-display font-extrabold leading-none tracking-[-0.06em] text-[180px] sm:text-[340px] text-transparent [-webkit-text-stroke:2px_rgba(248,243,235,0.14)]"
      />
      <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-12 items-end">
        <div className="max-w-[760px]">
          <EText
            as="h2"
            id="campaign-title"
            slot="campaign.title"
            label="Tiêu đề chiến dịch"
            text="Sẵn sàng cho mùa sale tiếp theo"
            className="font-display font-extrabold text-[44px] sm:text-[60px] xl:text-[64px] leading-[1.04] tracking-[-0.03em]"
          />
          <EText
            slot="campaign.body"
            label="Mô tả chiến dịch"
            multiline
            text="Đội ngũ 22.11 Creative nhận set up gian hàng, nội dung, media và vận hành để gian hàng của bạn kịp mùa cao điểm."
            className="mt-5 text-[18px] leading-[1.6] opacity-90"
          />
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <ELink
              slot="campaign.primaryCta"
              label="Nút chính của chiến dịch"
              text="Nhắn tin cho 22.11"
              href={messenger}
              icon={<MessageCircle className="w-4 h-4" aria-hidden="true" />}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-brand-paper text-brand-ink font-semibold text-[15px] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-paper"
            />
            <ELink
              slot="campaign.secondaryCta"
              label="Nút phụ của chiến dịch"
              text={`Gọi ${phone}`}
              href={phoneHref(phone)}
              icon={<Phone className="w-4 h-4" aria-hidden="true" />}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full border border-white/60 font-semibold text-[15px] hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-paper"
            />
          </div>
        </div>

        {showCountdown && (
          <div {...countdownSlot.bind}>
            <EText
              slot="campaign.countdownLabel"
              label="Dòng chữ trên đồng hồ đếm ngược"
              text="Còn đến {su_kien}"
              className="text-[14px] opacity-85"
            />
            {countdownTarget ? (
              <dl className="mt-3 grid grid-cols-4 gap-2 sm:gap-3" aria-live="off">
                <Countdown target={countdownTarget} />
              </dl>
            ) : (
              <p className="mt-3 rounded-[18px] border border-dashed border-white/50 px-5 py-6 text-[14px]">
                Chưa đặt ngày đếm ngược hoặc ngày đã qua. Bấm vào đây để đặt.
              </p>
            )}
          </div>
        )}
      </div>
    </EBox>
  );
};
