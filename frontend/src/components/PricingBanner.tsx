'use client';

import React, { useState } from 'react';
import { apiUrl } from '@/lib/api-url';

export default function PricingBanner({ currentPlanStatus }: { currentPlanStatus?: string }) {
  const [loading, setLoading] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) => {
    return err instanceof Error ? err.message : fallback;
  };

  const handleCheckout = async (planType: 'MONTHLY' | 'ANNUAL') => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('Não autenticado');
      }

      const res = await fetch(`${apiUrl}/billing/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planType }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        const message = Array.isArray(payload?.message)
          ? payload.message.join(', ')
          : payload?.message;
        throw new Error(message || 'Erro ao gerar checkout');
      }

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Ocorreu um erro ao processar sua solicitação.'));
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Tem certeza que deseja cancelar sua assinatura? Você perderá o acesso premium ao final do período ativo.')) return;
    try {
      setCanceling(true);
      setError(null);
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('Não autenticado');
      }

      const res = await fetch(`${apiUrl}/billing/cancel`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        const message = Array.isArray(payload?.message)
          ? payload.message.join(', ')
          : payload?.message;
        throw new Error(message || 'Erro ao cancelar assinatura');
      }

      alert('Assinatura cancelada com sucesso.');
      window.location.reload();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Ocorreu um erro ao cancelar assinatura.'));
      setCanceling(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-12 relative z-10">
      <div className="mesh-bg"></div>
      <div className="text-center mb-12 animate-in" style={{ animationDelay: '0.1s' }}>
        <h2 className="text-4xl md:text-5xl font-black mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
          Escolha seu Plano
        </h2>
        <p className="text-xl text-blue-200/80 max-w-2xl mx-auto">
          Comece com 5 dias de teste grátis. Cancele a qualquer momento antes da primeira cobrança.
        </p>
        {error && (
          <div className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200">
            {error}
          </div>
        )}
        {currentPlanStatus === 'ACTIVE' && (
          <div className="mt-6 flex flex-col items-center gap-4">
            <span className="px-4 py-2 bg-green-500/20 text-green-300 rounded-full font-semibold border border-green-500/50">
              Sua assinatura está ATIVA
            </span>
            <button 
              onClick={handleCancel}
              disabled={canceling}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-300 rounded-md transition-colors border border-red-500/50"
            >
              {canceling ? 'Cancelando...' : 'Cancelar Assinatura'}
            </button>
          </div>
        )}
        {currentPlanStatus === 'TRIAL' && (
          <div className="mt-6 flex flex-col items-center gap-4">
            <span className="px-4 py-2 bg-blue-500/20 text-blue-300 rounded-full font-semibold border border-blue-500/50">
              Você está no período de TESTE (Trial)
            </span>
            <button 
              onClick={handleCancel}
              disabled={canceling}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-300 rounded-md transition-colors border border-red-500/50"
            >
              {canceling ? 'Cancelando...' : 'Cancelar Teste / Assinatura'}
            </button>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto px-4">
        {/* Plano Mensal */}
        <div className="glass-card p-8 flex flex-col animate-in relative" style={{ animationDelay: '0.2s' }}>
          <div className="absolute top-0 right-0 p-4">
            <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold tracking-wider text-blue-200 uppercase">Mensal</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Plano Pro</h3>
          <div className="flex items-baseline mb-6">
            <span className="text-4xl font-black text-white">R$ 50</span>
            <span className="text-blue-200/70 ml-2">/mês</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
            <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Agentes IA Ilimitados
            </li>
            <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Suporte a WhatsApp (Evolution)
            </li>
            <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Agendamentos Inteligentes
            </li>
          </ul>
          <button 
            onClick={() => handleCheckout('MONTHLY')} 
            disabled={loading || ['ACTIVE', 'TRIAL'].includes(currentPlanStatus || '')}
            className={`premium-button w-full ${['ACTIVE', 'TRIAL'].includes(currentPlanStatus || '') ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? 'Processando...' : 'Testar 5 dias Grátis'}
          </button>
        </div>

        {/* Plano Anual */}
        <div className="glass-card p-8 flex flex-col animate-in relative border-blue-500/30" style={{ animationDelay: '0.3s' }}>
          <div className="absolute top-0 right-0 p-4">
            <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_15px_rgba(67,97,238,0.5)]">Melhor Valor</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Plano Premium</h3>
          <div className="flex items-baseline mb-6">
            <span className="text-4xl font-black text-white">R$ 550</span>
            <span className="text-blue-200/70 ml-2">/ano</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
             <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Tudo do plano Pro
            </li>
            <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Economia de 1 mês
            </li>
            <li className="flex items-center text-blue-100">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Suporte Prioritário
            </li>
          </ul>
          <button 
            onClick={() => handleCheckout('ANNUAL')} 
            disabled={loading || ['ACTIVE', 'TRIAL'].includes(currentPlanStatus || '')}
            className={`premium-button w-full ${['ACTIVE', 'TRIAL'].includes(currentPlanStatus || '') ? 'opacity-50 cursor-not-allowed' : ''}`}
            style={{ background: 'linear-gradient(90deg, #7209b7, #3a0ca3)' }}
          >
            {loading ? 'Processando...' : 'Testar 5 dias Grátis'}
          </button>
        </div>
      </div>
    </div>
  );
}
