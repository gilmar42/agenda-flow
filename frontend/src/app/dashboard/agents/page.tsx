'use client';

import { useState, useEffect } from 'react';
import {
  Bot,
  Save,
  Loader2,
  Sparkles,
  ShieldCheck,
  Lock,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  PenLine,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001/api';

export default function AgentsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [retraining, setRetraining] = useState(false);
  const [baseTrainingOpen, setBaseTrainingOpen] = useState(false);
  const [baseTraining, setBaseTraining] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [agent, setAgent] = useState({
    name: '',
    customInstructions: '',
    isActive: true,
  });

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function init() {
      try {
        const token = localStorage.getItem('access_token');
        const headers = { Authorization: `Bearer ${token}` };

        const [agentRes, baseRes] = await Promise.all([
          fetch(`${apiUrl}/ai/agent`, { headers }),
          fetch(`${apiUrl}/ai/agent/base-training`, { headers }),
        ]);

        if (agentRes.ok) {
          const data = await agentRes.json();
          setAgent({
            name: data.name || '',
            customInstructions: data.customInstructions || '',
            isActive: data.isActive ?? true,
          });
        }

        if (baseRes.ok) {
          const data = await baseRes.json();
          setBaseTraining(data.baseTraining || '');
        }
      } catch (err) {
        console.error('Erro ao carregar agente:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${apiUrl}/ai/agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(agent),
      });
      if (res.ok) {
        showToast('success', 'Treinamento salvo com sucesso!');
      } else {
        showToast('error', 'Erro ao salvar. Tente novamente.');
      }
    } catch {
      showToast('error', 'Erro de conexão. Verifique o servidor.');
    } finally {
      setSaving(false);
    }
  };

  const handleRetrain = async () => {
    if (!confirm('Isso vai remover todas as instruções adicionais e manter apenas o treinamento base. Confirma?')) return;
    setRetraining(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${apiUrl}/ai/agent/retrain`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setAgent(prev => ({ ...prev, customInstructions: '' }));
        showToast('success', 'Agente retreinado! Instruções adicionais removidas.');
      } else {
        showToast('error', 'Erro ao retreinar. Tente novamente.');
      }
    } catch {
      showToast('error', 'Erro de conexão.');
    } finally {
      setRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 animate-pulse">
        <Loader2 className="animate-spin text-blue-400" size={64} />
        <p className="text-blue-200/50 font-black uppercase tracking-[0.2em] text-[13px] mt-8">Sincronizando com a Rede Neural...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-in pb-20">

      {/* Toast notification */}
      {toast && (
        <div className={`fixed top-8 right-8 z-50 flex items-center gap-4 px-8 py-5 rounded-3xl border shadow-2xl backdrop-blur-xl transition-all animate-in
          ${toast.type === 'success'
            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
            : 'bg-red-500/20 border-red-500/40 text-red-300'}`}>
          {toast.type === 'success'
            ? <CheckCircle2 size={22} />
            : <AlertCircle size={22} />}
          <span className="font-bold text-sm">{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-full">
            <Sparkles size={14} className="text-white" />
            <span className="text-[11px] font-black text-white uppercase tracking-widest leading-none">Inteligência Generativa</span>
          </div>
          <h1 className="text-6xl font-black text-white flex items-center gap-4 tracking-tighter uppercase leading-none">
            Configurar Agente de IA
          </h1>
          <p className="text-xl text-blue-100/80 font-medium tracking-tight">
            Base de treinamento profissional + personalize com instruções da sua clínica.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left column — Form */}
        <div className="lg:col-span-2 space-y-8">

          {/* ── Seção 1: Base de Treinamento (read-only, colapsável) ── */}
          <div className="glass-card overflow-hidden border border-blue-500/20 shadow-[0_0_40px_rgba(67,97,238,0.08)]">
            <button
              type="button"
              onClick={() => setBaseTrainingOpen(v => !v)}
              className="w-full flex items-center justify-between px-10 py-8 hover:bg-white/5 transition-all group"
            >
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                  <Lock size={20} className="text-blue-400" />
                </div>
                <div className="text-left">
                  <p className="font-black text-white text-lg tracking-tight">Base de Treinamento</p>
                  <p className="text-[12px] text-blue-200/60 font-bold uppercase tracking-widest mt-0.5">
                    Protocolo Padrão · Somente Leitura · Protegido pelo Sistema
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-black text-blue-400 uppercase tracking-widest bg-blue-500/10 px-4 py-2 rounded-full border border-blue-500/20">
                  {baseTrainingOpen ? 'Recolher' : 'Visualizar'}
                </span>
                {baseTrainingOpen
                  ? <ChevronUp size={20} className="text-blue-400/60" />
                  : <ChevronDown size={20} className="text-blue-400/60" />}
              </div>
            </button>

            {baseTrainingOpen && (
              <div className="px-10 pb-10 border-t border-white/5">
                <div className="mt-6 relative">
                  <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 rounded-full border border-blue-500/20">
                    <Lock size={11} className="text-blue-400" />
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Bloqueado</span>
                  </div>
                  <pre className="whitespace-pre-wrap text-sm text-blue-100/70 leading-relaxed font-mono bg-white/3 rounded-[2rem] p-8 pt-12 border border-white/5 max-h-96 overflow-y-auto custom-scrollbar">
                    {baseTraining}
                  </pre>
                </div>
                <p className="text-[12px] text-blue-200/40 font-bold mt-4 text-center">
                  ⚡ Este protocolo garante que todos os fluxos de agendamento, retenção e segurança estejam sempre ativos.
                </p>
              </div>
            )}
          </div>

          {/* ── Seção 2: Formulário de customização ── */}
          <form onSubmit={handleSave} className="glass-card p-12 space-y-12 relative overflow-hidden shadow-2xl">

            {/* Nome do Agente */}
            <div className="space-y-4 text-left">
              <label className="text-[13px] font-black uppercase text-blue-200/70 tracking-[0.2em] ml-2">
                Identidade e Nome do Agente
              </label>
              <div className="relative group">
                <Bot className="absolute left-6 top-1/2 -translate-y-1/2 text-blue-300/40 group-focus-within:text-blue-400 transition-colors" size={28} />
                <input
                  type="text"
                  className="w-full bg-white/5 border border-white/10 rounded-3xl pl-16 pr-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl tracking-tight"
                  placeholder="Ex: Lara - Assistente Comercial"
                  value={agent.name}
                  onChange={e => setAgent({ ...agent, name: e.target.value })}
                />
              </div>
            </div>

            {/* Treinamento Adicional */}
            <div className="space-y-4 text-left">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-3">
                  <PenLine size={18} className="text-emerald-400" />
                  <label className="text-[13px] font-black uppercase text-blue-200/70 tracking-[0.2em]">
                    Instruções Adicionais da Clínica
                  </label>
                </div>
                <span className="text-[11px] text-emerald-300 font-black uppercase tracking-widest bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20">
                  ✏️ Editável
                </span>
              </div>
              <p className="text-sm text-blue-200/50 font-medium ml-2 leading-relaxed">
                Adicione informações específicas da sua clínica: endereço, especialidades, nome dos profissionais, regras de pagamento, horários de funcionamento, etc.
              </p>
              <textarea
                rows={10}
                className="w-full bg-white/5 border border-white/10 rounded-[2.5rem] px-10 py-8 text-white focus:outline-none focus:border-emerald-400/40 transition-all font-medium leading-relaxed resize-none text-base shadow-inner placeholder:text-white/20"
                placeholder={`Exemplos do que você pode adicionar:

📍 Endereço: Rua das Flores, 123 - Centro, São Paulo/SP
🕐 Horário de Funcionamento: Seg-Sex das 08h às 19h, Sábado das 08h às 13h
👩‍⚕️ Profissionais: Dra. Ana Lima (Dermatologista), Dr. Carlos Melo (Fisioterapeuta)
💳 Pagamentos: Aceitamos cartão, PIX e planos de saúde Unimed e Bradesco
🅿️ Estacionamento: Disponível na Rua das Acácias (gratuito por 2h com validação)
📋 Procedimentos: Limpeza de pele, toxina botulínica, drenagem linfática`}
                value={agent.customInstructions}
                onChange={e => setAgent({ ...agent, customInstructions: e.target.value })}
              />
              <p className="text-[11px] text-blue-200/30 font-bold text-right mr-2">
                {agent.customInstructions.length} caracteres
              </p>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-10 pt-12 border-t border-white/10">
              {/* Toggle status */}
              <div className="flex items-center gap-6">
                <div
                  className={`w-16 h-10 rounded-full relative cursor-pointer transition-all duration-500 border border-white/10 shadow-xl ${agent.isActive ? 'bg-emerald-500/50' : 'bg-white/10'}`}
                  onClick={() => setAgent({ ...agent, isActive: !agent.isActive })}
                >
                  <div className={`absolute top-1 w-8 h-8 bg-white rounded-full transition-all duration-500 shadow-2xl ${agent.isActive ? 'right-1' : 'left-1'}`} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[13px] font-black text-white uppercase tracking-widest leading-none">Status da IA</span>
                  <span className="text-[11px] text-blue-200/70 font-bold uppercase mt-1">
                    {agent.isActive ? 'Ativa — Respondendo 24/7' : 'Inativa — Pausada'}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                <button
                  type="button"
                  onClick={handleRetrain}
                  disabled={retraining}
                  className="flex items-center justify-center gap-3 h-16 px-10 rounded-3xl border border-orange-500/30 bg-orange-500/10 text-orange-300 font-black text-sm uppercase tracking-widest hover:bg-orange-500/20 transition-all disabled:opacity-50"
                >
                  {retraining
                    ? <Loader2 className="animate-spin" size={20} />
                    : <RefreshCw size={20} />}
                  Retreinar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="premium-button flex items-center justify-center gap-3 h-16 px-12 text-sm"
                >
                  {saving
                    ? <Loader2 className="animate-spin" size={22} />
                    : <><Save size={22} /> Salvar Treinamento</>}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Right column — Info panel */}
        <div className="space-y-8">
          <div className="glass-card p-10 space-y-8 border border-blue-400/20 shadow-[0_0_30px_rgba(67,97,238,0.1)]">
            <h3 className="font-black text-white uppercase tracking-tighter flex items-center gap-4 text-2xl leading-none">
              <ShieldCheck className="text-blue-400" size={30} />
              Como funciona
            </h3>

            <div className="space-y-6">
              <div className="p-6 bg-blue-900/20 rounded-[2rem] space-y-3 border border-blue-500/20">
                <div className="flex items-center gap-2 text-[11px] font-black text-blue-300 uppercase tracking-widest">
                  <Lock size={14} /> Base Imutável
                </div>
                <p className="text-sm text-blue-50/80 leading-relaxed font-medium">
                  O protocolo base define os fluxos de agendamento, confirmação 24h, reativação e regras de segurança clínica. Ele <strong>nunca</strong> pode ser apagado.
                </p>
              </div>

              <div className="p-6 bg-emerald-900/20 rounded-[2rem] space-y-3 border border-emerald-500/20">
                <div className="flex items-center gap-2 text-[11px] font-black text-emerald-300 uppercase tracking-widest">
                  <PenLine size={14} /> Camada Customizável
                </div>
                <p className="text-sm text-blue-50/80 leading-relaxed font-medium">
                  Suas instruções adicionais são concatenadas <strong>após</strong> a base, personalizando o agente com dados específicos da sua clínica.
                </p>
              </div>

              <div className="p-6 bg-orange-900/20 rounded-[2rem] space-y-3 border border-orange-500/20">
                <div className="flex items-center gap-2 text-[11px] font-black text-orange-300 uppercase tracking-widest">
                  <RefreshCw size={14} /> Retreinar
                </div>
                <p className="text-sm text-blue-50/80 leading-relaxed font-medium">
                  O botão &quot;Retreinar&quot; apaga apenas as instruções adicionais, restaurando o agente ao comportamento padrão clínico. A base permanece intacta.
                </p>
              </div>

              <div className="pt-4 border-t border-white/5">
                <p className="text-[11px] font-black text-blue-300/50 uppercase tracking-widest text-center">
                  Modelo: GPT-4o-mini · Temperatura: 0.4
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
