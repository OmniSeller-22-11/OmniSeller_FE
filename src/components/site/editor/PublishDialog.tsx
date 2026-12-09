import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useSiteEditor } from '../../../contexts/SiteContentContext';
import { campaignStatus } from '../../../services/siteContent';
import { Dialog } from './Dialog';
import { TextField } from './fields';
import { CAMPAIGN_STATUS_CLASS, CAMPAIGN_STATUS_LABEL, formatDateTime } from './campaignLabels';

interface PublishDialogProps {
  onClose: () => void;
}

export const PublishDialog: React.FC<PublishDialogProps> = ({ onClose }) => {
  const editor = useSiteEditor();
  const [note, setNote] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const campaigns = editor.draft?.campaigns ?? [];
  const now = new Date();

  const submit = async () => {
    setIsPublishing(true);
    const ok = await editor.publish(note);
    setIsPublishing(false);
    if (ok) onClose();
  };

  return (
    <Dialog
      title="Xuất bản thay đổi"
      description="Toàn bộ bản nháp, gồm nội dung mặc định và lịch các chiến dịch, sẽ được áp dụng cho trang chủ, đăng nhập và đăng ký."
      onClose={onClose}
      width="max-w-[520px]"
      footer={
        <>
          <button type="button" onClick={onClose} className="h-10 px-4 rounded-full text-[14px] font-medium text-brand-muted hover:bg-brand-sand cursor-pointer">
            Để sau
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isPublishing}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-brand-accent text-white text-[14px] font-semibold hover:bg-brand-accent-hover disabled:opacity-60 cursor-pointer"
          >
            {isPublishing && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            Xuất bản
          </button>
        </>
      }
    >
      <TextField label="Ghi chú cho lần xuất bản này" value={note} onChange={setNote} placeholder="Ví dụ: Banner Tết, đổi số liệu tháng 12" help="Giúp tìm lại phiên bản này trong Lịch sử." />
      {campaigns.length > 0 && (
        <div className="mt-5">
          <p className="text-[13px] font-semibold">Lịch chiến dịch sẽ áp dụng</p>
          <ul className="mt-2 flex flex-col gap-2">
            {campaigns.map((campaign) => {
              const status = campaignStatus(campaign, now);
              return (
                <li key={campaign.id} className="flex items-center gap-2 text-[13px]">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CAMPAIGN_STATUS_CLASS[status]}`}>{CAMPAIGN_STATUS_LABEL[status]}</span>
                  <span className="font-medium">{campaign.name}</span>
                  <span className="text-brand-muted">
                    {formatDateTime(campaign.startAt)} đến {formatDateTime(campaign.endAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Dialog>
  );
};
