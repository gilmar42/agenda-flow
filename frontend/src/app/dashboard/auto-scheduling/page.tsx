'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Play,
  Plus,
  Power,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface Client {
  id: string;
  name: string;
  phone: string;
}

interface AutoSchedulingRule {
  id: string;
  clientId: string;
  active: boolean;
  strategy: string;
  config: {
    frequencyDays?: number;
    preferredHour?: number;
    durationMinutes?: number;
    maxAttempts?: number;
  };
  nextScheduleDate: string;
  notes?: string | null;
  client: Client;
}

export default function AutoSchedulingPage() {
  const [rules, setRules] = useState<AutoSchedulingRule[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    clientId: '',
    frequencyDays: '30',
    preferredHour: '9',
    durationMinutes: '60',
    maxAttempts: '7',
    nextScheduleDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('access_token')}`,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [rulesRes, clientsRes] = await Promise.all([
        fetch(`${apiUrl}/auto-scheduling`, { headers: headers() }),
        fetch(`${apiUrl}/clients`, { headers: headers() }),
      ]);

      if (!rulesRes.ok) throw new Error('Falha ao carregar regras automáticas');
      if (!clientsRes.ok) throw new Error('Falha ao carregar clientes');

      const rulesData = (await rulesRes.json()) as AutoSchedulingRule[];
      const clientsData = (await clientsRes.json()) as Client[];
      setRules(rulesData);
      setClients(clientsData);
      setFormData((current) => ({
        ...current,
        clientId: current.clientId || clientsData[0]?.id || '',
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar auto agenda');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRules = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rules;
    return rules.filter((rule) =>
      [rule.client.name, rule.client.phone, rule.notes || ''].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  }, [rules, query]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch(`${apiUrl}/auto-scheduling`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          clientId: formData.clientId,
          frequencyDays: Number(formData.frequencyDays),
          preferredHour: Number(formData.preferredHour),
          durationMinutes: Number(formData.durationMinutes),
          maxAttempts: Number(formData.maxAttempts),
          nextScheduleDate: formData.nextScheduleDate,
          notes: formData.notes || undefined,
          active: true,
        }),
      });

      if (!res.ok) throw new Error('Falha ao salvar regra automática');
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar regra');
    } finally {
      setSaving(false);
    }
  };

  const toggleRule = async (rule: AutoSchedulingRule) => {
    const res = await fetch(`${apiUrl}/auto-scheduling/${rule.id}/active`, {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify({ active: !rule.active }),
    });
    if (res.ok) await fetchData();
  };

  const removeRule = async (rule: AutoSchedulingRule) => {
    if (!confirm(`Remover auto agenda de ${rule.client.name}?`)) return;
    const res = await fetch(`${apiUrl}/auto-scheduling/${rule.id}`, {
      method: 'DELETE',
      headers: headers(),
    });
    if (res.ok) await fetchData();
  };

  const runDue = async () => {
    try {
      setRunning(true);
      setError(null);
      const res = await fetch(`${apiUrl}/auto-scheduling/run-due`, {
        method: 'POST',
        headers: headers(),
      });
      if (!res.ok) throw new Error('Falha ao processar regras vencidas');
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar regras');
    } finally {
      setRunning(false);
    }
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="max-w-[1600px] mx-auto space-y-12 animate-in pb-20">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-10">
        <div className="space-y-4">
          <h2 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">Auto Agenda</h2>
          <p className="text-xl text-white/70 font-medium tracking-tight">
            Crie recorrências que geram agendamentos automaticamente sem conflito de horário.
          </p>
        </div>
        <button onClick={runDue} disabled={running} className="premium-button h-20 px-12">
          {running ? <Loader2 className="animate-spin" size={24} /> : <Play size={24} />}
          Processar Agora
        </button>
      </div>

      {error && (
        <div className="p-6 glass-card border-white/20 text-white flex items-center gap-4">
          <AlertCircle size={24} />
          <span className="font-bold">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
        <form onSubmit={handleSubmit} className="glass-card p-10 rounded-[3rem] space-y-8 border-white/10 shadow-2xl">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-3xl bg-white/10 flex items-center justify-center text-white border border-white/10">
              <Plus size={30} />
            </div>
            <div>
              <h3 className="font-black text-white text-2xl uppercase tracking-tighter">Nova Regra</h3>
              <p className="text-sm text-white/40 font-bold uppercase tracking-widest">Uma regra por cliente</p>
            </div>
          </div>

          <label className="block space-y-3">
            <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Cliente</span>
            <select
              required
              value={formData.clientId}
              onChange={(event) => setFormData({ ...formData, clientId: event.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30"
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id} className="bg-[#020820]">
                  {client.name} - {client.phone}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-5">
            <label className="block space-y-3">
              <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Frequência</span>
              <input type="number" min="1" max="365" value={formData.frequencyDays} onChange={(event) => setFormData({ ...formData, frequencyDays: event.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30" />
            </label>
            <label className="block space-y-3">
              <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Hora</span>
              <input type="number" min="0" max="23" value={formData.preferredHour} onChange={(event) => setFormData({ ...formData, preferredHour: event.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <label className="block space-y-3">
              <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Duração min</span>
              <input type="number" min="15" max="480" value={formData.durationMinutes} onChange={(event) => setFormData({ ...formData, durationMinutes: event.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30" />
            </label>
            <label className="block space-y-3">
              <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Tentativas</span>
              <input type="number" min="1" max="30" value={formData.maxAttempts} onChange={(event) => setFormData({ ...formData, maxAttempts: event.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30" />
            </label>
          </div>

          <label className="block space-y-3">
            <span className="text-[12px] font-black text-white/40 uppercase tracking-widest ml-2">Próxima data</span>
            <input type="date" value={formData.nextScheduleDate} onChange={(event) => setFormData({ ...formData, nextScheduleDate: event.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30" />
          </label>

          <textarea
            value={formData.notes}
            onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
            placeholder="Observações internas..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white font-bold focus:outline-none focus:border-white/30 resize-none min-h-28 placeholder:text-white/20"
          />

          <button disabled={saving || clients.length === 0} className="premium-button w-full h-18">
            {saving ? <Loader2 className="animate-spin" size={24} /> : <Save size={24} />}
            Salvar Auto Agenda
          </button>
        </form>

        <div className="xl:col-span-2 space-y-8">
          <div className="relative group">
            <Search className="absolute left-8 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={24} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por cliente, telefone ou observação..."
              className="w-full bg-white/10 border border-white/10 rounded-[3rem] pl-20 pr-10 py-8 text-white focus:outline-none focus:border-white/30 transition-all font-bold text-xl placeholder:text-white/20"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-32">
              <Loader2 className="animate-spin text-white" size={56} />
            </div>
          ) : filteredRules.length === 0 ? (
            <div className="glass-card p-24 rounded-[4rem] text-center text-white/30 font-black uppercase text-xl tracking-widest border-white/10 shadow-2xl">
              Nenhuma regra automática cadastrada.
            </div>
          ) : (
            <div className="space-y-6">
              {filteredRules.map((rule) => (
                <div key={rule.id} className="glass-card p-8 rounded-[3rem] border-white/10 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex items-center gap-6">
                    <div className={`w-20 h-20 rounded-[2.5rem] border flex items-center justify-center shadow-2xl ${
                      rule.active ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-white/5 border-white/10 text-white/40'
                    }`}>
                      <CalendarClock size={34} />
                    </div>
                    <div>
                      <h3 className="font-black text-white text-3xl tracking-tighter uppercase leading-none">{rule.client.name}</h3>
                      <p className="text-sm text-white/50 font-bold mt-2">{rule.client.phone}</p>
                      <p className="text-[11px] text-white/30 font-black uppercase tracking-widest mt-3">
                        A cada {rule.config.frequencyDays || 30} dia(s), às {String(rule.config.preferredHour ?? 9).padStart(2, '0')}:00 por {rule.config.durationMinutes || 60} min
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className="px-6 py-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">Próximo disparo</p>
                      <p className="font-black text-white mt-1">{formatDate(rule.nextScheduleDate)}</p>
                    </div>
                    <button onClick={() => toggleRule(rule)} className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-all ${
                      rule.active ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-white/5 border-white/10 text-white/40'
                    }`}>
                      <Power size={24} />
                    </button>
                    <button onClick={() => removeRule(rule)} className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-center hover:bg-rose-500/20 transition-all">
                      <Trash2 size={24} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button onClick={fetchData} className="w-full glass-card p-6 rounded-[2rem] text-white/70 hover:text-white transition-all flex items-center justify-center gap-3 font-black uppercase text-[12px] tracking-widest border-white/10">
            <RefreshCw size={18} />
            Atualizar Lista
          </button>
        </div>
      </div>
    </div>
  );
}
