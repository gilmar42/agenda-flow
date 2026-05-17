'use client';

import { Mail, Phone, ArrowUpRight, Plus, Search, Filter } from 'lucide-react';

const clients = [
  { id: '1', name: 'João Silva', email: 'joao@email.com', phone: '(11) 99999-9999', lastAppointment: '2026-04-01', score: 85 },
  { id: '2', name: 'Maria Oliveira', email: 'maria@email.com', phone: '(11) 98888-8888', lastAppointment: '2026-03-28', score: 92 },
  { id: '3', name: 'Carlos Costa', email: 'carlos@email.com', phone: '(11) 97777-7777', lastAppointment: '2026-03-15', score: 45 },
];

export default function ClientsPage() {
  return (
    <div className="max-w-[1600px] mx-auto space-y-12 animate-in pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
        <div className="space-y-4">
          <h2 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">Clientes</h2>
          <p className="text-xl text-white/60 font-medium tracking-tight">Relacionamento inteligente com sua base de {clients.length} pessoas.</p>
        </div>
        <button className="premium-button h-24 px-16">
          <Plus size={28} />
          Cadastrar Cliente
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-3 relative group">
          <Search className="absolute left-8 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
          <input 
            type="text" 
            placeholder="Pesquisar por nome, e-mail ou telefone..." 
            className="w-full bg-white/10 border border-white/10 rounded-[3rem] pl-20 pr-10 py-8 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20"
          />
        </div>
        <button className="glass-card hover:bg-white/20 p-8 rounded-[3rem] text-white transition-all flex items-center justify-center gap-4 font-black uppercase text-[13px] tracking-widest leading-none border-white/10 shadow-2xl">
          <Filter size={24} />
          Filtrar Base
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
        {clients.map((client, i) => (
          <div 
            key={client.id} 
            className="glass-card p-10 rounded-[4rem] space-y-8 relative overflow-hidden group animate-in border-white/10 shadow-2xl hover:bg-white/10 transition-all duration-500"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-[2.5rem] bg-white/10 border border-white/10 flex items-center justify-center text-white font-black text-3xl shadow-2xl group-hover:scale-110 transition-transform">
                  {client.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-black text-white text-3xl tracking-tighter leading-none transition-colors">{client.name}</h3>
                  <p className="text-[11px] font-black text-white/30 uppercase tracking-widest mt-2">Identificador #{client.id}</p>
                </div>
              </div>
              <button className="w-16 h-16 rounded-[2rem] bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/20 transition-all border border-white/10">
                <ArrowUpRight size={24} />
              </button>
            </div>

            <div className="space-y-6 pt-4">
              <div className="flex items-center text-lg font-bold text-white/80 gap-5">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 border border-white/10">
                   <Mail size={20} />
                </div>
                {client.email}
              </div>
              <div className="flex items-center text-lg font-bold text-white/80 gap-5">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 border border-white/10">
                   <Phone size={20} />
                </div>
                <span className="font-black text-white">{client.phone}</span>
              </div>
            </div>

            <div className="pt-10 border-t border-white/10 flex items-center justify-between">
              <div className="space-y-3">
                <p className="text-[11px] font-black text-white/30 uppercase tracking-widest">Fidelidade do Cliente</p>
                <div className="flex items-center gap-5">
                   <div className="w-32 h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] ${client.score > 70 ? 'bg-emerald-500' : 'bg-white/20'}`} 
                        style={{ width: `${client.score}%` }} 
                      />
                   </div>
                   <span className="text-sm font-black text-white">{client.score}%</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-black text-white/30 uppercase tracking-widest">Última Visita</p>
                <p className="text-sm font-black text-white uppercase mt-2">{client.lastAppointment}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
