'use client';

import { useState } from 'react';
import { X, Calendar, Clock, User, Phone, Loader2, CheckCircle2 } from 'lucide-react';

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AppointmentModal({ isOpen, onClose, onSuccess }: AppointmentModalProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    date: '',
    time: ''
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      
      const startTime = new Date(`${formData.date}T${formData.time}:00`);
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000); // 1h depois

      const res = await fetch(`${apiUrl}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          clientName: formData.clientName,
          clientPhone: formData.clientPhone,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString()
        })
      });

      if (!res.ok) throw new Error('Erro ao criar agendamento');
      
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onSuccess();
        onClose();
      }, 2000);
    } catch {
      alert('Falha ao criar agendamento. Verifique os dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative w-full max-w-lg glass-card rounded-[3.5rem] p-12 overflow-hidden border-white/10 shadow-2xl">
        <button onClick={onClose} className="absolute top-10 right-10 text-white/50 hover:text-white transition-colors">
          <X size={32} />
        </button>

        {success ? (
          <div className="py-20 text-center space-y-8">
             <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/20 rounded-[2.5rem] flex items-center justify-center mx-auto">
                <CheckCircle2 size={64} className="text-emerald-400" />
             </div>
             <div>
                <h3 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Sucesso!</h3>
                <p className="text-xl text-white/60 font-medium mt-4">A IA já assumiu o atendimento via WhatsApp.</p>
             </div>
          </div>
        ) : (
          <>
            <div className="mb-12">
               <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[12px] font-black tracking-[0.2em] uppercase mb-4 shadow-sm">
                  Sincronização 24/7
               </div>
              <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Novo Agendamento</h2>
              <p className="text-xl text-white/60 font-medium mt-4 tracking-tight">Registro inteligente na base de dados.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-3 text-left">
                <label className="text-[13px] font-black uppercase text-white/40 tracking-[0.2em] ml-2">Paciente / Cliente</label>
                <div className="relative group">
                  <User className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
                  <input
                    type="text" required
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold tracking-tight text-xl"
                    placeholder="Nome completo..."
                    value={formData.clientName}
                    onChange={e => setFormData({ ...formData, clientName: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-3 text-left">
                <label className="text-[13px] font-black uppercase text-white/40 tracking-[0.2em] ml-2">WhatsApp de Contato</label>
                <div className="relative group">
                  <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
                  <input
                    type="text" required
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold tracking-tight text-xl"
                    placeholder="Ex: 5511999998888"
                    value={formData.clientPhone}
                    onChange={e => setFormData({ ...formData, clientPhone: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 text-left">
                <div className="space-y-3">
                  <label className="text-[13px] font-black uppercase text-white/40 tracking-[0.2em] ml-2">Data</label>
                  <div className="relative group">
                    <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
                    <input
                      type="date" required
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-black uppercase text-sm"
                      value={formData.date}
                      onChange={e => setFormData({ ...formData, date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-3 text-left">
                  <label className="text-[13px] font-black uppercase text-white/40 tracking-[0.2em] ml-2">Horário</label>
                  <div className="relative group">
                    <Clock className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
                    <input
                      type="time" required
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-black text-xl"
                      value={formData.time}
                      onChange={e => setFormData({ ...formData, time: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="premium-button w-full h-20 text-sm shadow-2xl"
              >
                {loading ? <Loader2 className="animate-spin" size={32} /> : 'Agendar e Ativar IA'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
