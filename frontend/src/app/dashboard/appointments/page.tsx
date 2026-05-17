'use client';

import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Search, Plus, Filter, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { formatStatus, formatRisk } from '@/hooks/useFormat';
import AppointmentModal from '@/components/AppointmentModal';

interface Appointment {
  id: string;
  client: {
    name: string;
    phone: string;
  };
  startTime: string;
  status: string;
  noShowRisk: number;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const response = await fetch(`${apiUrl}/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Falha ao carregar agendamentos');
      const data = await response.json();
      setAppointments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateLabel = () => {
    return new Date().toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 animate-pulse">
        <Loader2 className="animate-spin text-white" size={64} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 glass-card border-white/20 text-white flex items-center gap-6">
        <AlertCircle size={32} />
        <span className="text-xl font-bold">{error}</span>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto space-y-12 animate-in pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
        <div className="space-y-4">
          <h2 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">Agenda</h2>
          <p className="text-xl text-white/80 font-medium tracking-tight">Controle total dos seus compromissos inteligentes.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="premium-button h-24 px-16"
        >
          <Plus size={28} />
          Novo Agendamento
        </button>
      </div>

      <AppointmentModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchAppointments} 
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-3 relative group">
          <Search className="absolute left-8 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
          <input 
            type="text" 
            placeholder="Buscar por cliente, telefone ou status..." 
            className="w-full bg-white/10 border border-white/10 rounded-[3rem] pl-20 pr-10 py-8 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20"
          />
        </div>
        <button className="glass-card hover:bg-white/20 p-8 rounded-[3rem] text-white transition-all flex items-center justify-center gap-4 font-black uppercase text-[13px] tracking-widest leading-none border-white/10 shadow-2xl">
          <Filter size={24} />
          Filtros
        </button>
      </div>

      <div className="space-y-10">
        <div className="flex items-center justify-between px-4">
           <div className="flex items-center gap-4">
              <CalendarIcon className="text-white" size={32} />
              <h3 className="font-black text-white uppercase tracking-tighter text-3xl">Próximos Compromissos</h3>
           </div>
           <span className="text-[13px] font-black text-white/70 uppercase tracking-[0.2em] bg-white/10 px-6 py-2 rounded-full border border-white/10">{formatDateLabel()}</span>
        </div>

        <div className="space-y-6">
          {appointments.length === 0 ? (
            <div className="glass-card p-40 rounded-[4rem] text-center text-white/30 font-black uppercase text-xl tracking-widest border-white/10 shadow-2xl">
              Nenhum agendamento encontrado.
            </div>
          ) : (
            appointments.map((apt, i) => (
              <div 
                key={apt.id} 
                className="glass-card p-8 md:p-12 rounded-[4rem] flex flex-col xl:flex-row xl:items-center justify-between gap-12 animate-in border-white/10 shadow-2xl hover:bg-white/10 transition-all duration-500 group"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex flex-col md:flex-row items-center gap-12">
                  <div className="flex-shrink-0 w-32 h-32 rounded-[3.5rem] bg-white/10 border border-white/10 shadow-inner flex flex-col items-center justify-center group-hover:bg-white/20 transition-colors">
                    <span className="text-3xl font-black text-white leading-none">{formatTime(apt.startTime)}</span>
                    <Clock size={20} className="text-white mt-3 opacity-40" />
                  </div>
                  <div className="text-center md:text-left">
                    <h3 className="font-black text-white text-5xl tracking-tighter leading-none mb-4 uppercase">{apt.client.name}</h3>
                    <div className="flex items-center justify-center md:justify-start gap-4">
                       <span className="px-5 py-2 bg-white/10 rounded-full text-sm text-white/60 font-black tracking-widest uppercase border border-white/5">{apt.client.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center xl:justify-end gap-12">
                  <div className="hidden sm:block min-w-[200px]">
                    <div className="flex items-center justify-between mb-4 px-2">
                      <p className="text-[11px] font-black text-white/50 uppercase tracking-widest">Análise IA</p>
                      <span className={`text-[11px] font-black uppercase tracking-widest ${apt.noShowRisk > 0.7 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {formatRisk(apt.noShowRisk)}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(0,0,0,0.5)] ${
                          apt.noShowRisk > 0.7 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${apt.noShowRisk * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className={`px-10 py-6 rounded-[2.5rem] border-2 flex items-center gap-5 shadow-2xl transition-all duration-500 ${
                    apt.status === 'CONFIRMED' 
                      ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' 
                      : 'bg-white/5 border-white/10 text-white/40'
                  }`}>
                    <div className={`w-4 h-4 rounded-full ${apt.status === 'CONFIRMED' ? 'bg-emerald-400 animate-pulse shadow-[0_0_10px_#34d399]' : 'bg-white/20'}`} />
                    <span className="text-[13px] font-black uppercase tracking-widest leading-none">{formatStatus(apt.status)}</span>
                  </div>

                  <button className="w-20 h-20 rounded-[3rem] bg-white/5 hover:bg-rose-500/20 flex items-center justify-center text-white/40 hover:text-rose-400 transition-all border border-white/10 hover:border-rose-500/30 shadow-2xl">
                    <Plus size={32} className="rotate-45" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
