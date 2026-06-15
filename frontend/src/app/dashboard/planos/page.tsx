'use client';

import React, { useEffect, useState } from 'react';
import PricingBanner from '@/components/PricingBanner';
import { apiJson } from '@/lib/api-client';

export default function PlanosPage() {
  const [currentPlanStatus, setCurrentPlanStatus] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await apiJson<{ status?: string | null }>('/billing/status');
        setCurrentPlanStatus(data.status || undefined);
      } catch (err) {
        console.error('Erro ao buscar status do plano', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="text-white text-lg">Carregando planos...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <PricingBanner currentPlanStatus={currentPlanStatus} />
    </div>
  );
}
