import React, { useEffect, useId, useState } from 'react';
import { Button, Modal } from '../ui';
import type { ShopResponseDto } from '../../api/shopApi';
import { useReportImport } from '../../hooks/useReportImport';

interface AdsImportDialogProps {
  open: boolean;
  shops: ShopResponseDto[];
  onClose: () => void;
  onImported: () => void;
}

const STATUS_TEXT: Record<string, string> = {
  queued: 'Đang chờ xử lý',
  running: 'Đang nhập',
  retrying: 'Đang thử lại',
  completed: 'Đã nhập xong',
  failed: 'Nhập không thành công',
};

export const AdsImportDialog: React.FC<AdsImportDialogProps> = ({ open, shops, onClose, onImported }) => {
  const shopFieldId = useId();
  const fileFieldId = useId();
  const [shopId, setShopId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { job, uploading, error, start, reset, finished } = useReportImport('ads');

  useEffect(() => {
    if (open) {
      reset();
      setFile(null);
      setShopId((current) => current || shops[0]?.id || '');
    }
  }, [open, shops, reset]);

  useEffect(() => {
    if (finished && job && job.processedItems > 0) onImported();
  }, [finished, job, onImported]);

  const busy = uploading || (job !== null && !finished);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nhập báo cáo quảng cáo"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {finished ? 'Đóng' : 'Huỷ'}
          </Button>
          <Button onClick={() => file && shopId && start(shopId, file)} disabled={!file || !shopId || busy}>
            {busy ? 'Đang nhập' : 'Nhập báo cáo'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-brand-muted">
          Xuất báo cáo theo ngày từ Shopee Ads hoặc TikTok GMV Max (CSV hoặc XLSX). Tệp cần cột Ngày, Tên chiến dịch, Chi phí và Doanh thu. Tên chiến dịch phải trùng tên đã tạo ở đây.
        </p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={shopFieldId} className="text-[14px] font-medium text-brand-ink">
            Gian hàng
          </label>
          <select
            id={shopFieldId}
            value={shopId}
            onChange={(event) => setShopId(event.target.value)}
            className="h-11 rounded-[12px] border border-brand-line bg-white px-3 text-[14px] text-brand-ink"
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.shopName}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={fileFieldId} className="text-[14px] font-medium text-brand-ink">
            Tệp báo cáo
          </label>
          <input
            id={fileFieldId}
            type="file"
            accept=".csv,.xlsx"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="text-[14px] text-brand-ink file:mr-3 file:h-9 file:rounded-full file:border-0 file:bg-brand-paper file:px-4 file:font-semibold file:text-brand-ink"
          />
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-error">
            {error}
          </p>
        )}
        {job && (
          <div role="status" className="rounded-[14px] bg-brand-paper px-4 py-3 text-[13px] text-brand-ink">
            <p className="font-semibold">{STATUS_TEXT[job.status] ?? job.status}</p>
            <p className="mt-0.5 text-brand-muted">
              Đã nhập {job.processedItems}/{job.totalItems} dòng{job.failedItems > 0 ? `, ${job.failedItems} dòng lỗi` : ''}.
            </p>
            {job.errorMessage && <p className="mt-1 text-error">{job.errorMessage}</p>}
            {job.errors.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 text-brand-muted">
                {job.errors.slice(0, 5).map((item, index) => (
                  <li key={`${item.row}-${index}`}>
                    {item.row ? `Dòng ${item.row}: ` : ''}
                    {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
