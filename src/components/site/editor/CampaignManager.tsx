import React, { useState } from 'react';
import { Copy, PenLine, Plus, Trash2 } from 'lucide-react';
import { useSiteEditor } from '../../../contexts/SiteContentContext';
import { campaignStatus } from '../../../services/siteContent';
import { Dialog } from './Dialog';
import { DateTimeField, TextField, ToggleField, smallButtonClass } from './fields';
import { CAMPAIGN_STATUS_CLASS, CAMPAIGN_STATUS_LABEL } from './campaignLabels';

interface CampaignManagerProps {
  onClose: () => void;
}

export const CampaignManager: React.FC<CampaignManagerProps> = ({ onClose }) => {
  const editor = useSiteEditor();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const campaigns = editor.draft?.campaigns ?? [];
  const now = new Date();

  const editContent = (campaignId: string) => {
    editor.setPreviewAt(null);
    editor.setLayer({ type: 'campaign', campaignId });
    onClose();
  };

  return (
    <Dialog
      title="Chiến dịch theo lịch"
      description="Mỗi chiến dịch tự hiện trong khoảng thời gian bạn đặt, hết hạn tự ẩn. Nếu nhiều chiến dịch chạy cùng lúc, chiến dịch bắt đầu sau được ưu tiên. Ngoài các khoảng này, trang dùng nội dung Mặc định."
      onClose={onClose}
      footer={
        <button
          type="button"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-brand-ink text-brand-paper text-[14px] font-semibold hover:bg-black cursor-pointer"
          onClick={() => editContent(editor.addCampaign())}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Thêm chiến dịch
        </button>
      }
    >
      {campaigns.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-brand-muted">
          Chưa có chiến dịch nào. Thêm chiến dịch cho dịp sắp tới như 8/3, 3.3 hay 11.11 để trang tự đổi nội dung đúng ngày.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {campaigns.map((campaign) => {
            const status = campaignStatus(campaign, now);
            const invalidRange = new Date(campaign.endAt).getTime() <= new Date(campaign.startAt).getTime();
            return (
              <li key={campaign.id} className="rounded-[16px] border border-brand-line bg-white p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${CAMPAIGN_STATUS_CLASS[status]}`}>
                    {CAMPAIGN_STATUS_LABEL[status]}
                  </span>
                  <span className="flex-1" />
                  <button type="button" className={smallButtonClass} onClick={() => editContent(campaign.id)}>
                    <PenLine className="w-4 h-4" aria-hidden="true" />
                    Sửa nội dung
                  </button>
                  <button type="button" className={smallButtonClass} onClick={() => editor.duplicateCampaign(campaign.id)} aria-label={`Nhân bản ${campaign.name}`}>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {pendingDelete === campaign.id ? (
                    <button
                      type="button"
                      className="inline-flex items-center h-9 px-3 rounded-[10px] bg-brand-accent text-white text-[13px] font-semibold cursor-pointer"
                      onClick={() => {
                        editor.removeCampaign(campaign.id);
                        setPendingDelete(null);
                      }}
                    >
                      Xác nhận xoá
                    </button>
                  ) : (
                    <button type="button" className={smallButtonClass} onClick={() => setPendingDelete(campaign.id)} aria-label={`Xoá ${campaign.name}`}>
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <TextField label="Tên chiến dịch" value={campaign.name} onChange={(name) => editor.updateCampaign(campaign.id, { name })} />
                  </div>
                  <DateTimeField label="Bắt đầu hiện" value={campaign.startAt} onChange={(startAt) => editor.updateCampaign(campaign.id, { startAt })} />
                  <DateTimeField
                    label="Tự ẩn lúc"
                    value={campaign.endAt}
                    onChange={(endAt) => editor.updateCampaign(campaign.id, { endAt })}
                    error={invalidRange ? 'Thời điểm kết thúc phải sau thời điểm bắt đầu.' : undefined}
                  />
                  <div className="sm:col-span-2">
                    <ToggleField
                      label="Bật chiến dịch"
                      checked={campaign.enabled}
                      onChange={(enabled) => editor.updateCampaign(campaign.id, { enabled })}
                      help="Tắt để giữ lại nội dung mà không cho hiện, dù đang trong thời gian chạy."
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
};
