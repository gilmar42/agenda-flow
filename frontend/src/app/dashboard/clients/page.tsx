'use client';

import { useEffect, useMemo, useState } from 'react';
import { Mail, Phone, Plus, Search, Filter, Loader2, AlertCircle, X } from 'lucide-react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface Client {
  id: string;
  name: string;
  email?: string | null;
  phone: string;
  score: number;
  appointments?: Array<{ startTime: string }>;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });

  const fetchClients = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${apiUrl}/clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Falha ao carregar clientes');
      setClients(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter((client) =>
      [client.name, client.email || '', client.phone].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  }, [clients, query]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${apiUrl}/clients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone.replace(/\D/g, ''),
          email: formData.email || undefined,
        }),
      });

      if (!res.ok) throw new Error('Falha ao cadastrar cliente');
      setFormData({ name: '', email: '', phone: '' });
      setIsModalOpen(false);
      await fetchClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar cliente');
    } finally {
      setSaving(false);
    }
  };

  const lastAppointment = (client: Client) => {
    const dates = (client.appointments || [])
      .map((appointment) => new Date(appointment.startTime))
      .filter((date) => !Number.isNaN(date.getTime()))
      .sort((a, b) => b.getTime() - a.getTime());

    return dates[0]?.toLocaleDateString('pt-BR') || 'Sem visitas';
  };

  return (
    <div className="max-w-[1600px] mx-auto space-y-12 animate-in pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
        <div className="space-y-4">
          <h2 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">Clientes</h2>
          <p className="text-xl text-white/60 font-medium tracking-tight">Relacionamento inteligente com sua base de {clients.length} pessoas.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="premium-button h-24 px-16">
          <Plus size={28} />
          Cadastrar Cliente
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-3 relative group">
          <Search className="absolute left-8 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar por nome, e-mail ou telefone..."
            className="w-full bg-white/10 border border-white/10 rounded-[3rem] pl-20 pr-10 py-8 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20"
          />
        </div>
        <button className="glass-card hover:bg-white/20 p-8 rounded-[3rem] text-white transition-all flex items-center justify-center gap-4 font-black uppercase text-[13px] tracking-widest leading-none border-white/10 shadow-2xl">
          <Filter size={24} />
          Filtrar Base
        </button>
      </div>

      {error && (
        <div className="p-6 glass-card border-white/20 text-white flex items-center gap-4">
          <AlertCircle size={24} />
          <span className="font-bold">{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-32">
          <Loader2 className="animate-spin text-white" size={56} />
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="glass-card p-24 rounded-[4rem] text-center text-white/30 font-black uppercase text-xl tracking-widest border-white/10 shadow-2xl">
          Nenhum cliente encontrado.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
          {filteredClients.map((client, i) => (
            <div
              key={client.id}
              className="glass-card p-10 rounded-[4rem] space-y-8 relative overflow-hidden group animate-in border-white/10 shadow-2xl hover:bg-white/10 transition-all duration-500"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-[2.5rem] bg-white/10 border border-white/10 flex items-center justify-center text-white font-black text-3xl shadow-2xl group-hover:scale-110 transition-transform">
                  {client.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-black text-white text-3xl tracking-tighter leading-none transition-colors">{client.name}</h3>
                  <p className="text-[11px] font-black text-white/30 uppercase tracking-widest mt-2">Identificador #{client.id.slice(0, 8)}</p>
                </div>
              </div>

              <div className="space-y-6 pt-4">
                <div className="flex items-center text-lg font-bold text-white/80 gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 border border-white/10">
                    <Mail size={20} />
                  </div>
                  {client.email || 'Sem e-mail'}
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
                        style={{ width: `${Math.min(Math.max(client.score, 0), 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-black text-white">{Math.round(client.score)}%</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-black text-white/30 uppercase tracking-widest">Última Visita</p>
                  <p className="text-sm font-black text-white uppercase mt-2">{lastAppointment(client)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <form onSubmit={handleSubmit} className="relative w-full max-w-lg glass-card rounded-[3.5rem] p-12 overflow-hidden border-white/10 shadow-2xl space-y-8">
            <button type="button" onClick={() => setIsModalOpen(false)} className="absolute top-10 right-10 text-white/50 hover:text-white transition-colors">
              <X size={32} />
            </button>
            <div>
              <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Novo Cliente</h2>
              <p className="text-xl text-white/60 font-medium mt-4 tracking-tight">Cadastro direto na base do workspace.</p>
            </div>
            <input required value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} placeholder="Nome completo" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20" />
            <input required value={formData.phone} onChange={(event) => setFormData({ ...formData, phone: event.target.value })} placeholder="WhatsApp, ex: 5511999998888" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20" />
            <input type="email" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} placeholder="E-mail opcional" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20" />
            <button disabled={saving} className="premium-button w-full h-20 text-sm shadow-2xl">
              {saving ? <Loader2 className="animate-spin" size={28} /> : 'Salvar Cliente'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
