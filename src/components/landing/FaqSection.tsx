import React, { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { slotString, useSlot } from '../../hooks/useSlot';

const FAQS = [
  {
    question: 'Nền tảng kết nối được những kênh nào?',
    answer: 'Shopee, TikTok Shop và website bán hàng của bạn. Số gian hàng kết nối được tùy theo gói, xem chi tiết ở bảng giá.',
  },
  {
    question: 'Tôi đổi gói giữa chừng được không?',
    answer: 'Được. Vào Cài đặt hệ thống để đổi sang gói khác bất cứ lúc nào.',
  },
  {
    question: 'Hết lượt dùng trợ lý AI trong tháng thì sao?',
    answer: 'Lượt AI được làm mới theo chu kỳ tháng của gói. Nếu cần nhiều hơn, bạn nâng lên gói có hạn mức cao hơn.',
  },
  {
    question: 'Nhân viên có phải dùng chung tài khoản với chủ shop không?',
    answer: 'Không. Chủ cửa hàng mời nhân viên bằng email và phân quyền theo từng mục như sản phẩm, quảng cáo, báo cáo.',
  },
  {
    question: '22.11 Creative có nhận làm nội dung và livestream không?',
    answer: `Có. Đội ngũ nhận production, marketing, livestream và coaching. Nhắn tin qua Facebook hoặc gọi ${BRAND.contact.phone}.`,
  },
];

export const FaqSection: React.FC = () => {
  const slot = useSlot(
    'faq.items',
    {
      label: 'Câu hỏi thường gặp',
      kind: 'list',
      itemLabel: 'Câu hỏi',
      maxItems: 12,
      fields: [
        { key: 'question', label: 'Câu hỏi', type: 'text' },
        { key: 'answer', label: 'Trả lời', type: 'textarea' },
      ],
    },
    { items: FAQS }
  );
  const faqs = slot.items
    .map((item) => ({ question: slotString(item, 'question'), answer: slotString(item, 'answer') }))
    .filter((item) => item.question.trim().length > 0);
  const [open, setOpen] = useState<number | null>(0);
  const reduceMotion = useReducedMotion();
  const baseId = useId();

  return (
    <ul className="divide-y divide-brand-line border-y border-brand-line" {...slot.bind}>
      {faqs.map((item, index) => {
        const isOpen = open === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        return (
          <li key={`${item.question}-${index}`}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : index)}
                className="w-full flex items-center justify-between gap-6 py-5 text-left text-[16px] sm:text-[17px] font-semibold text-brand-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink rounded-[6px]"
              >
                {item.question}
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  className={`flex w-8 h-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isOpen ? 'bg-brand-ink border-brand-ink text-brand-paper' : 'border-brand-line text-brand-ink'
                  }`}
                  aria-hidden="true"
                >
                  <Plus className="w-4 h-4" />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="pb-5 pr-12 text-[15px] leading-[1.7] text-brand-muted">{item.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
};
