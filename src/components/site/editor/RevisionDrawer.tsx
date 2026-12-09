import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useSiteEditor } from '../../../contexts/SiteContentContext';
import { Dialog } from './Dialog';
import { smallButtonClass } from './fields';
import { formatDateTime } from './campaignLabels';

interface RevisionDrawerProps {
  onClose: () => void;
}

export const RevisionDrawer: React.FC<RevisionDrawerProps> = ({ onClose }) => {
  const editor = useSiteEditor();
  const [isLoading, setIsLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const { loadRevisions } = editor;

  useEffect(() => {
    loadRevisions().finally(() => setIsLoading(false));
  }, [loadRevisions]);

  return (
    <Dialog
      title="Lịch sử xuất bản"
      description="Chọn một phiên bản cũ để đưa vào bản nháp. Trang chỉ đổi khi bạn bấm Xuất bản."
      onClose={onClose}
      width="max-w-[560px]"
    >
      {isLoading ? (
        <p className="flex items-center justify-center gap-2 py-10 text-[14px] text-brand-muted">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          Đang tải lịch sử
        </p>
      ) : editor.revisions.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-brand-muted">Chưa có lần xuất bản nào. Sau lần xuất bản đầu tiên, các phiên bản sẽ hiện ở đây.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-brand-line">
          {editor.revisions.map((revision) => (
            <li key={revision.id} className="flex items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">
                  {revision.note || 'Không có ghi chú'}
                  {revision.status === 'published' && (
                    <span className="ml-2 rounded-full bg-success-container px-2 py-0.5 text-[11px] font-semibold text-success">Đang hiển thị</span>
                  )}
                </p>
                <p className="mt-0.5 text-[12px] text-brand-muted">
                  {formatDateTime(revision.publishedAt)}
                  {revision.publishedByName ? `, bởi ${revision.publishedByName}` : ''}
                </p>
              </div>
              <button
                type="button"
                className={smallButtonClass}
                disabled={restoringId !== null}
                onClick={async () => {
                  setRestoringId(revision.id);
                  await editor.restoreRevision(revision.id);
                  setRestoringId(null);
                  onClose();
                }}
              >
                {restoringId === revision.id && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                Đưa vào bản nháp
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
};
