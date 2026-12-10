import React from 'react';
import type { PromotionDto } from '../../api/promotionApi';
import { Button, Skeleton } from '../ui';
import { useSavedPromotionSimulation } from '../../hooks/usePromotionSimulation';
import { useAiAssistant, useAiPageContext } from '../../contexts/AiAssistantContext';
import { PromotionSimulationView } from './PromotionSimulationView';

const PROMO_QUESTION = 'Khuyến mãi này có làm SKU nào lỗ và điều kiện đã hợp lý chưa?';

interface PromotionDetailProps {
  promotion: PromotionDto;
  label: string;
}

export const PromotionDetail: React.FC<PromotionDetailProps> = ({ promotion, label }) => {
  const assistant = useAiAssistant();
  const { simulation, loading, error } = useSavedPromotionSimulation(promotion.id);
  useAiPageContext({
    screen: 'promotions',
    label,
    shopId: promotion.appliedShopIds[0],
    template: 'promo_check',
    promotionId: promotion.id,
  });

  const askAi = () => {
    assistant.openAssistant(false);
    void assistant.ask(PROMO_QUESTION, 'promo_check');
  };

  return (
    <div className="mt-4 border-t border-brand-line pt-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="text-[14px] font-semibold text-brand-ink">Lãi từng SKU</h3>
        <Button size="sm" variant="outline" onClick={askAi} leftIcon={<span className="material-symbols-outlined text-[18px]">auto_awesome</span>}>
          Hỏi AI
        </Button>
      </div>
      {loading && !simulation ? (
        <Skeleton variant="rectangular" className="h-[160px] rounded-[16px]" />
      ) : error ? (
        <p className="text-[13px] text-error">{error}</p>
      ) : simulation ? (
        <PromotionSimulationView simulation={simulation} maxRows={6} />
      ) : null}
    </div>
  );
};
