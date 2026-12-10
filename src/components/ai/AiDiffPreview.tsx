import React, { useMemo } from 'react';
import { Modal } from '../ui/Modal';
import type { ResolvedPatch } from '../../contexts/AiAssistantContext';
import { diffWords, type DiffPart } from '../../services/textDiff';

interface AiDiffPreviewProps {
  open: boolean;
  title: string;
  patches: ResolvedPatch[];
  onConfirm: () => void;
  onCopy: (text: string) => void;
  onClose: () => void;
}

const CONTEXT_CHARS = 80;
const COLLAPSE_AFTER = 220;

function renderPart(part: DiffPart, index: number): React.ReactNode {
  if (part.kind === 'added') {
    return (
      <ins key={index} className="no-underline rounded-[4px] bg-success-container text-success px-0.5">
        {part.text}
      </ins>
    );
  }
  if (part.kind === 'removed') {
    return (
      <del key={index} className="rounded-[4px] bg-error-container/70 text-on-error-container px-0.5">
        {part.text}
      </del>
    );
  }
  if (part.text.length > COLLAPSE_AFTER) {
    return (
      <span key={index} className="text-brand-muted">
        {part.text.slice(0, CONTEXT_CHARS)}
        <span aria-label="Đoạn không đổi được rút gọn"> … </span>
        {part.text.slice(-CONTEXT_CHARS)}
      </span>
    );
  }
  return (
    <span key={index} className="text-brand-muted">
      {part.text}
    </span>
  );
}

const PatchDiff: React.FC<{ patch: ResolvedPatch; onCopy: (text: string) => void }> = ({ patch, onCopy }) => {
  const parts = useMemo(() => diffWords(patch.before, patch.after), [patch.before, patch.after]);
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-brand-ink">{patch.label}</h3>
        <button type="button" onClick={() => onCopy(patch.after)} className="text-[12px] font-semibold text-brand-muted hover:text-brand-ink cursor-pointer">
          Sao chép bản mới
        </button>
      </div>
      {patch.applicable ? (
        <p className="max-h-64 overflow-y-auto rounded-[12px] border border-brand-line bg-white p-3 text-[14px] leading-[23px] whitespace-pre-wrap break-words">
          {parts.map(renderPart)}
        </p>
      ) : (
        <div className="rounded-[12px] bg-brand-paper p-3 flex flex-col gap-2">
          <p className="text-[13px] text-warning">{patch.reason}</p>
          <p className="text-[14px] leading-[22px] text-brand-ink whitespace-pre-wrap break-words">{patch.after}</p>
        </div>
      )}
    </section>
  );
};

export const AiDiffPreview: React.FC<AiDiffPreviewProps> = ({ open, title, patches, onConfirm, onCopy, onClose }) => {
  const applicable = patches.filter((patch) => patch.applicable).length;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 px-4 rounded-full text-[14px] font-semibold text-brand-muted hover:text-brand-ink cursor-pointer">
            Huỷ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={applicable === 0}
            className="h-10 px-5 rounded-full bg-brand-ink text-brand-paper text-[14px] font-semibold hover:bg-[#2E2924] disabled:opacity-40 cursor-pointer"
          >
            {applicable > 1 ? `Áp dụng ${applicable} thay đổi` : 'Áp dụng thay đổi'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4" data-ai-ignore="">
        <p className="text-[13px] text-brand-muted">
          Phần gạch là chữ bị bỏ, phần tô xanh là chữ được thêm. Áp dụng chỉ sửa trên màn hình, bạn vẫn cần bấm Lưu để giữ thay đổi.
        </p>
        {patches.map((patch) => (
          <PatchDiff key={patch.field} patch={patch} onCopy={onCopy} />
        ))}
      </div>
    </Modal>
  );
};
