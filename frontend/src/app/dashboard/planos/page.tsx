'use client';

import React, { useEffect, useState } from 'react';
import PricingBanner from '@/components/PricingBanner';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function PlanosPage() {
  const [currentPlanStatus, setCurrentPlanStatus] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const res = await fetch(`${apiUrl}/billing/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setCurrentPlanStatus(data.status);
        }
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
