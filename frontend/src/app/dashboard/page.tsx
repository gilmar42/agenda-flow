'use client';

import { useState, useEffect } from 'react';
import DashboardStats from '@/components/DashboardStats';
import AppointmentModal from '@/components/AppointmentModal';
import { 
  Plus, 
  Calendar as CalendarIcon, 
  Loader2,
  Bot
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

interface Appointment {
  id: string;
  startTime: string;
  status: string;
  noShowRisk: string;
  client: {
    name: string;
    phone: string;
  };
}

export default function DashboardPage() {
  const { userName } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const h = new Date().getHours();
  const saudacao = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  
  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${apiUrl}/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      }
    } catch (err) {
      console.error('Erro ao carregar agendamentos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="max-w-[1600px] mx-auto space-y-12 animate-in pb-20">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-full shadow-2xl">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[13px] font-black text-white uppercase tracking-widest leading-none">Sistema Online</span>
          </div>
          <h1 className="text-7xl font-black text-white tracking-tighter leading-none uppercase">
            {saudacao}, <br/><span className="text-blue-100/80">{userName}!</span>
          </h1>
          <p className="text-2xl text-blue-50/90 font-medium tracking-tight">
            Gestão inteligente de <span className="text-white font-black underline decoration-white/20 underline-offset-8 decoration-4">{appointments.length} agendamentos</span> hoje.
          </p>
        </div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="premium-button h-24 px-16 group"
        >
          <Plus size={28} className="group-hover:rotate-90 transition-transform duration-500" />
          Novo Agendamento
        </button>

        <AppointmentModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSuccess={fetchData} 
        />
      </div>

      <DashboardStats />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-12">
        <div className="xl:col-span-2 space-y-10">
          <div className="flex items-center gap-6">
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">Próximos Compromissos</h2>
            <span className="bg-white/10 text-white text-sm px-4 py-1.5 rounded-full font-black border border-white/20 shadow-2xl">
              {appointments.length}
            </span>
          </div>

            <div className="glass-card p-12 min-h-[500px] flex flex-col items-center justify-center border-white/10 shadow-2xl">
             {loading ? (
                <div className="flex flex-col items-center gap-6">
                   <Loader2 className="animate-spin text-white" size={64} />
                   <span className="text-[13px] font-black text-blue-200/50 uppercase tracking-[0.2em]">Carregando Nuvem...</span>
                </div>
             ) : appointments.length === 0 ? (
                <div className="text-center space-y-8">
                   <div className="w-32 h-32 bg-white/5 rounded-[3rem] flex items-center justify-center mx-auto border border-white/10 shadow-inner">
                      <CalendarIcon size={48} className="text-blue-200/40" />
                   </div>
                   <div className="space-y-4">
                      <p className="text-blue-200/40 font-black uppercase text-xl tracking-widest">Nenhum agendamento para hoje</p>
                      <p className="text-blue-200/30 font-bold uppercase text-sm tracking-widest">Aguardando novos registros...</p>
                   </div>
                </div>
             ) : (
                <div className="w-full space-y-6">
                  {appointments.slice(0, 5).map((apt) => (
                    <div key={apt.id} className="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/5">
                      <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-white font-black">
                          {new Date(apt.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div>
                          <h4 className="text-xl font-black text-white uppercase tracking-tight">{apt.client.name}</h4>
                          <p className="text-sm text-blue-200/60 font-bold">{apt.client.phone}</p>
                        </div>
                      </div>
                      <div className="px-6 py-3 bg-white/5 rounded-full text-[11px] font-black text-white uppercase border border-white/5">
                        {apt.status}
                      </div>
                    </div>
                  ))}
                </div>
             )}
          </div>
        </div>

        <div className="space-y-10">
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">Motor IA</h2>
          <div className="glass-card p-12 text-center space-y-10 relative overflow-hidden border-white/10 shadow-2xl">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 blur-[80px] rounded-full" />
            <div className="w-32 h-32 bg-white/10 rounded-[3rem] flex items-center justify-center mx-auto border border-white/10 shadow-2xl transform hover:scale-110 transition-transform duration-500">
                <Bot className="text-white" size={64} />
            </div>
            <div className="space-y-4">
               <h4 className="text-4xl font-black text-white uppercase tracking-tighter leading-none">WhatsApp Ativo</h4>
               <p className="text-lg text-blue-200/70 leading-tight font-medium">Sua inteligência artificial está monitorando mensagens e confirmando horários 24/7 sem interrupções.</p>
            </div>
            <Link 
              href="/dashboard/agents"
              className="block w-full py-6 bg-white text-[#020820] rounded-[2rem] text-[13px] font-black uppercase tracking-widest transition-all hover:scale-105 shadow-2xl active:scale-95"
            >
                Configurar Agente
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
