import React, { useEffect, useId, useRef, useState } from 'react';
import { Button, Modal } from '../ui';
import type { ImportReportType, ShopResponseDto, SyncJobDto } from '../../api/shopApi';
import { useReportImport } from '../../hooks/useReportImport';
import { useWorkspaceSignals } from '../../contexts/WorkspaceSignalsContext';
import { RADAR_REFRESH_DELAY_MS } from '../../config/radar';

interface ReportImportDialogProps {
  open: boolean;
  shops: ShopResponseDto[];
  types: ImportReportType[];
  initialType?: ImportReportType;
  initialShopId?: string | null;
  onClose: () => void;
  onImported: (job: SyncJobDto, type: ImportReportType) => void;
}

const TYPE_META: Record<ImportReportType, { label: string; title: string; help: string }> = {
  products: {
    label: 'Sản phẩm',
    title: 'Nhập file sản phẩm',
    help: 'Tệp sản phẩm xuất từ Seller Center (CSV hoặc XLSX). Cần cột Tên sản phẩm và Giá; nên có SKU phân loại và Kho hàng để theo dõi tồn kho. Sản phẩm đã có được cập nhật, không bị nhân đôi.',
  },
  orders: {
    label: 'Đơn hàng',
    title: 'Nhập file đơn hàng',
    help: 'Tệp đơn hàng xuất từ Seller Center (CSV hoặc XLSX). Cần cột Mã đơn hàng, Ngày đặt hàng, Trạng thái và Số lượng; nên có SKU và Giá bán để tính lãi. Đơn đã có được cập nhật, không bị nhân đôi.',
  },
  ads: {
    label: 'Quảng cáo',
    title: 'Nhập báo cáo quảng cáo',
    help: 'Xuất báo cáo theo ngày từ Shopee Ads hoặc TikTok GMV Max (CSV hoặc XLSX). Tệp cần cột Ngày, Tên chiến dịch, Chi phí và Doanh thu. Tên chiến dịch phải trùng tên đã tạo ở đây.',
  },
};

const STATUS_TEXT: Record<string, string> = {
  queued: 'Đang chờ xử lý',
  running: 'Đang nhập',
  retrying: 'Đang thử lại',
  completed: 'Đã nhập xong',
  failed: 'Nhập không thành công',
};

export const ReportImportDialog: React.FC<ReportImportDialogProps> = ({ open, shops, types, initialType, initialShopId, onClose, onImported }) => {
  const shopFieldId = useId();
  const fileFieldId = useId();
  const [type, setType] = useState<ImportReportType>(initialType ?? types[0]);
  const [shopId, setShopId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const { job, uploading, error, start, reset, finished } = useReportImport(type);
  const { refreshReminders } = useWorkspaceSignals();
  const handledJob = useRef<number | null>(null);

  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      reset();
      setFile(null);
      setFileKey((key) => key + 1);
      setType(initialType ?? types[0]);
    }
    wasOpen.current = open;
  }, [open, initialType, types, reset]);

  useEffect(() => {
    if (open && !shops.some((shop) => shop.id === shopId)) setShopId(initialShopId ?? shops[0]?.id ?? '');
  }, [open, shops, shopId, initialShopId]);

  useEffect(() => {
    if (!finished || !job || job.status !== 'completed' || job.processedItems <= 0 || handledJob.current === job.id) return;
    handledJob.current = job.id;
    onImported(job, type);
    window.setTimeout(() => void refreshReminders(), RADAR_REFRESH_DELAY_MS);
  }, [finished, job, type, onImported, refreshReminders]);

  const busy = uploading || (job !== null && !finished);
  const meta = TYPE_META[type];

  const another = () => {
    reset();
    setFile(null);
    setFileKey((key) => key + 1);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={types.length > 1 ? 'Nhập dữ liệu từ Seller Center' : meta.title}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {finished ? 'Đóng' : 'Huỷ'}
          </Button>
          {finished ? (
            <Button variant="outline" onClick={another}>
              Nhập tệp khác
            </Button>
          ) : (
            <Button onClick={() => file && shopId && start(shopId, file)} disabled={!file || !shopId || busy} isLoading={busy}>
              {busy ? 'Đang nhập' : 'Nhập tệp'}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {types.length > 1 && (
          <div role="radiogroup" aria-label="Loại dữ liệu" className="inline-flex self-start rounded-full bg-brand-paper p-1">
            {types.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={type === item}
                disabled={busy}
                onClick={() => {
                  setType(item);
                  another();
                }}
                className={`h-9 px-4 rounded-full text-[14px] font-semibold cursor-pointer disabled:cursor-not-allowed ${
                  type === item ? 'bg-brand-ink text-brand-paper' : 'text-brand-ink hover:bg-brand-sand'
                }`}
              >
                {TYPE_META[item].label}
              </button>
            ))}
          </div>
        )}
        <p className="text-[14px] text-brand-muted">{meta.help}</p>
        {shops.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={shopFieldId} className="text-[14px] font-medium text-brand-ink">
              Gian hàng
            </label>
            <select
              id={shopFieldId}
              value={shopId}
              disabled={busy}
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
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={fileFieldId} className="text-[14px] font-medium text-brand-ink">
            Tệp {meta.label.toLowerCase()}
          </label>
          <input
            key={fileKey}
            id={fileFieldId}
            type="file"
            accept=".csv,.xlsx"
            disabled={busy}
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
