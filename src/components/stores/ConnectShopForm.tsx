import React, { useState } from 'react';
import { ChannelMark } from '../shared/ChannelMark';
import { CHANNELS, type ChannelKey } from '../../config/channels';
import { Field, fieldClass } from '../ui/Field';

export interface ConnectShopValues {
  channel: ChannelKey;
  shopName: string;
  externalShopId: string;
}

const COPY: Record<ChannelKey, { idLabel: string; idHint: string; namePlaceholder: string; idPlaceholder: string }> = {
  shopee: { idLabel: 'Mã shop Shopee', idHint: 'Xem trong Kênh Người Bán, mục Hồ sơ Shop', namePlaceholder: 'Shopee • Tên shop của bạn', idPlaceholder: 'Ví dụ: 221100345' },
  tiktok_shop: { idLabel: 'Mã shop TikTok', idHint: 'Xem trong Seller Center, mục Tài khoản', namePlaceholder: 'TikTok Shop • Tên shop', idPlaceholder: 'Ví dụ: VNLC8H2K' },
  website: { idLabel: 'Tên miền', idHint: 'Địa chỉ website bán hàng, không cần https://', namePlaceholder: 'Website chính thức', idPlaceholder: 'Ví dụ: 2211creative.vn' },
};

interface ConnectShopFormProps {
  initialChannel?: ChannelKey;
  connectedChannels?: string[];
  submitted: boolean;
  onChange: (values: ConnectShopValues, valid: boolean) => void;
}

export function validateConnectShop(values: ConnectShopValues): { shopName?: string; externalShopId?: string } {
  const errors: { shopName?: string; externalShopId?: string } = {};
  if (values.shopName.trim().length < 2) errors.shopName = 'Đặt tên gian hàng để dễ nhận ra, ít nhất 2 ký tự.';
  if (!values.externalShopId.trim()) errors.externalShopId = values.channel === 'website' ? 'Nhập tên miền website.' : 'Nhập mã shop để 22.11 nhận đúng gian hàng.';
  else if (values.channel === 'website' && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(values.externalShopId.trim().replace(/^https?:\/\//, '').replace(/\/$/, ''))) errors.externalShopId = 'Tên miền chưa đúng, ví dụ: tenshop.vn';
  return errors;
}

export const ConnectShopForm: React.FC<ConnectShopFormProps> = ({ initialChannel = 'shopee', connectedChannels = [], submitted, onChange }) => {
  const [values, setValues] = useState<ConnectShopValues>({ channel: initialChannel, shopName: '', externalShopId: '' });
  const errors = validateConnectShop(values);
  const copy = COPY[values.channel];

  const update = (patch: Partial<ConnectShopValues>) => {
    const next = { ...values, ...patch };
    setValues(next);
    onChange(next, Object.keys(validateConnectShop(next)).length === 0);
  };

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-[14px] font-medium text-brand-ink mb-2">Kênh bán</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CHANNELS) as ChannelKey[]).map((key) => {
            const selected = values.channel === key;
            const count = connectedChannels.filter((channel) => channel === key || (key === 'tiktok_shop' && channel === 'tiktok')).length;
            return (
              <label
                key={key}
                className={`relative flex flex-col items-center gap-2 rounded-[16px] border px-2 py-3.5 text-center cursor-pointer transition-colors ${
                  selected ? 'border-brand-ink bg-white ring-4 ring-brand-ink/8' : 'border-brand-line bg-white hover:border-brand-ink/30'
                }`}
              >
                <input type="radio" name="connect-channel" className="sr-only" checked={selected} onChange={() => update({ channel: key })} />
                <ChannelMark channel={key} />
                <span className="text-[13px] font-semibold text-brand-ink">{CHANNELS[key].label}</span>
                {count > 0 && <span className="text-[11px] text-brand-muted">Đã có {count}</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field label="Tên hiển thị" hint="Tên này chỉ dùng trong 22.11 để bạn phân biệt các gian hàng." error={submitted ? errors.shopName ?? null : null}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            value={values.shopName}
            onChange={(event) => update({ shopName: event.target.value })}
            placeholder={copy.namePlaceholder}
            className={fieldClass(invalid, 'h-11 px-3.5')}
          />
        )}
      </Field>
      <Field label={copy.idLabel} hint={copy.idHint} error={submitted ? errors.externalShopId ?? null : null}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            value={values.externalShopId}
            onChange={(event) => update({ externalShopId: event.target.value })}
            placeholder={copy.idPlaceholder}
            autoCapitalize="off"
            spellCheck={false}
            className={fieldClass(invalid, 'h-11 px-3.5')}
          />
        )}
      </Field>
    </div>
  );
};
