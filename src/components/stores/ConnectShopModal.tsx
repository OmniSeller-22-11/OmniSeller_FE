import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { ConnectShopForm, type ConnectShopValues } from './ConnectShopForm';

interface ConnectShopModalProps {
  open: boolean;
  onClose: () => void;
  connectedChannels: string[];
  limitReached: boolean;
  onUpgrade: () => void;
  onConnect: (values: ConnectShopValues) => Promise<boolean>;
}

export const ConnectShopModal: React.FC<ConnectShopModalProps> = ({ open, onClose, connectedChannels, limitReached, onUpgrade, onConnect }) => {
  const [values, setValues] = useState<ConnectShopValues | null>(null);
  const [valid, setValid] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    setValues(null);
    setValid(false);
    setSubmitted(false);
    setFormKey((key) => key + 1);
  }, [open]);

  const submit = async () => {
    setSubmitted(true);
    if (!values || !valid) return;
    setBusy(true);
    try {
      const ok = await onConnect({ ...values, shopName: values.shopName.trim(), externalShopId: values.externalShopId.trim().replace(/^https?:\/\//, '').replace(/\/$/, '') });
      if (ok) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Kết nối gian hàng"
      size="md"
      footer={
        limitReached ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Để sau
            </Button>
            <Button onClick={onUpgrade}>Xem gói lớn hơn</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Hủy
            </Button>
            <Button onClick={submit} isLoading={busy}>
              {busy ? 'Đang kết nối' : 'Kết nối'}
            </Button>
          </>
        )
      }
    >
      {limitReached ? (
        <div className="py-2">
          <p className="text-[15px] font-semibold text-brand-ink">Gói hiện tại đã dùng hết số gian hàng</p>
          <p className="mt-1 text-[14px] text-brand-muted">Nâng gói để kết nối thêm kênh bán, hoặc ngắt kết nối một gian hàng không còn dùng.</p>
        </div>
      ) : (
        <ConnectShopForm
          key={formKey}
          connectedChannels={connectedChannels}
          submitted={submitted}
          onChange={(next, isValid) => {
            setValues(next);
            setValid(isValid);
          }}
        />
      )}
    </Modal>
  );
};
