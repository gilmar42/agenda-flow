'use client';

import { useState } from 'react';
import { 
  Bot, 
  CheckCircle2, 
  Search, 
  Send, 
  Sparkles,
  MoreVertical,
  Phone
} from 'lucide-react';

const conversations = [
  { id: '1', client: 'João Silva', lastMessage: 'Confirmado, estarei aí no horário!', time: '10:30', status: 'CONFIRMADO_PELA_IA', agentAction: 'Confirmação Automática' },
  { id: '2', client: 'Maria Oliveira', lastMessage: 'Poderia ser às 16:00?', time: '09:45', status: 'EM_NEGOCIACAO', agentAction: 'Reagendamento Sugerido' },
  { id: '3', client: 'Carlos Costa', lastMessage: 'Não vou conseguir ir hoje.', time: 'Ontem', status: 'CANCELADO_PELA_IA', agentAction: 'Cancelamento Processado' },
];

export default function MessagesPage() {
  const [selectedId, setSelectedId] = useState('1');

  return (
    <div className="space-y-10 animate-in h-[calc(100vh-180px)] xl:h-[calc(100vh-220px)] flex flex-col">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-black text-white uppercase tracking-widest leading-none">Canal WhatsApp Ativo</span>
          </div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase leading-none">Central de Mensagens</h2>
          <p className="text-xl text-white/70 font-medium mt-1.5">Supervisão de conversas inteligentes em tempo real.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 flex-1 min-h-0">
        {/* Sidebar de Conversas */}
        <div className="xl:col-span-1 glass-card bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col shadow-2xl">
          <div className="p-8 border-b border-white/5 space-y-6">
             <div className="relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-white transition-colors" size={20} />
              <input 
                type="text" 
                placeholder="Buscar conversa..." 
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-sm text-white focus:outline-none focus:border-white/30 transition-all font-bold placeholder:text-white/30"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
            {conversations.map((conv) => (
              <div 
                key={conv.id} 
                onClick={() => setSelectedId(conv.id)}
                className={`p-6 rounded-2xl cursor-pointer transition-all border border-transparent group relative ${
                  selectedId === conv.id ? 'bg-white/10 border-white/10 shadow-xl' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-black text-white text-base tracking-tight uppercase leading-none">{conv.client}</span>
                  <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{conv.time}</span>
                </div>
                <p className="text-sm text-white/50 line-clamp-1 font-bold italic mb-5">{conv.lastMessage}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-4 py-2 rounded-full font-black uppercase tracking-widest border shadow-xl ${
                    conv.status === 'CONFIRMADO_PELA_IA' ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' :
                    'bg-white/10 border-white/5 text-white/70'
                  }`}>
                    {conv.agentAction}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="xl:col-span-2 glass-card bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col relative shadow-2xl">
          {/* Header do Chat */}
          <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.02] backdrop-blur-md z-10">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/10 shadow-2xl flex items-center justify-center font-black text-white text-2xl">JS</div>
              <div>
                <h4 className="font-black text-white text-3xl tracking-tighter leading-none mb-2 uppercase">João Silva</h4>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_#34d399]" />
                   <span className="text-[11px] font-black text-emerald-400 uppercase tracking-widest">Agente IA Sincronizado</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <button className="w-14 h-14 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-white/5 rounded-2xl border border-white/10 transition-all"><Phone size={22} /></button>
              <button className="w-14 h-14 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-white/5 rounded-2xl border border-white/10 transition-all"><MoreVertical size={22} /></button>
            </div>
          </div>

          {/* Mensagens */}
          <div className="flex-1 p-10 space-y-12 overflow-y-auto custom-scrollbar bg-transparent">
            {/* IA Message */}
            <div className="flex justify-start items-start gap-6 max-w-[85%] animate-in">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center flex-shrink-0 shadow-2xl">
                <Bot size={28} className="text-white" />
              </div>
              <div className="space-y-4">
                <div className="bg-white/10 border border-white/10 p-8 rounded-[2.5rem] rounded-tl-none shadow-2xl">
                  <p className="text-base text-white/90 leading-relaxed font-bold italic">&quot;Olá João! Notamos que seu agendamento para hoje às 14:00 está próximo. Poderia confirmar se conseguirá comparecer?&quot;</p>
                </div>
                <span className="text-[11px] font-black text-white/40 uppercase tracking-[0.2em] ml-2 block">Agente IA • 10:25</span>
              </div>
            </div>

            {/* User Message */}
            <div className="flex justify-end items-start gap-6 ml-auto max-w-[85%] animate-in" style={{ animationDelay: '200ms' }}>
              <div className="space-y-4 text-right">
                <div className="bg-white text-[#526287] p-8 rounded-[2.5rem] rounded-tr-none shadow-2xl">
                  <p className="text-lg font-black leading-relaxed">Confirmado, estarei aí no horário!</p>
                </div>
                <span className="text-[11px] font-black text-white/60 uppercase tracking-[0.2em] mr-2 block">Lido via WhatsApp • 10:30</span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center flex-shrink-0 font-black text-white text-base shadow-2xl">JS</div>
            </div>

            {/* IA Action Message */}
            <div className="flex justify-start items-start gap-6 max-w-[85%] animate-in" style={{ animationDelay: '400ms' }}>
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 shadow-2xl">
                <Sparkles size={28} className="text-emerald-300" />
              </div>
              <div className="space-y-4">
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2.5rem] rounded-tl-none flex flex-col gap-6 shadow-2xl">
                  <div className="flex items-center gap-3 px-4 py-2 bg-emerald-500 text-white rounded-full w-fit shadow-xl">
                    <CheckCircle2 size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Confirmação Processada</span>
                  </div>
                  <p className="text-base text-emerald-200 leading-relaxed font-bold italic">&quot;Ótimo, João! Seu agendamento foi confirmado com sucesso. Estaremos te esperando cuidadosamente no horário combinado!&quot;</p>
                </div>
                <span className="text-[11px] font-black text-emerald-400/70 uppercase tracking-widest ml-2 block">Supervisor IA • 10:30</span>
              </div>
            </div>
          </div>

          {/* Chat Input Area */}
          <div className="p-8 bg-white/5 border-t border-white/5 backdrop-blur-md">
             <div className="flex gap-6 items-center">
              <div className="flex-1 relative group">
                <input 
                  type="text" 
                  placeholder="Assumir conversa manual..." 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-10 py-6 text-base text-white focus:outline-none focus:border-white/30 transition-all font-bold placeholder:text-white/30 shadow-inner"
                />
              </div>
              <button className="w-20 h-20 bg-white text-[#526287] rounded-[2rem] shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all group shrink-0">
                <Send size={28} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </button>
            </div>
            <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mt-6 text-center">A intervenção manual desliga a automação temporariamente</p>
          </div>
        </div>
      </div>
    </div>
  );
}
