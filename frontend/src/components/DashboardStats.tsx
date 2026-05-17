'use client';

import { useState, useEffect } from 'react';
import { 
  Users, 
  CheckCircle2, 
  AlertCircle, 
  XCircle,
  TrendingUp
} from 'lucide-react';

interface StatsData {
  total: number;
  confirmed: number;
  cancelled: number;
  avoided: number;
}

export default function DashboardStats() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const token = localStorage.getItem('access_token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${apiUrl}/dashboard/stats`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Erro ao buscar stats', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const items = [
    { 
      label: 'TOTAL AGENDAMENTOS', 
      value: stats?.total || 0, 
      icon: Users, 
      bgColor: 'bg-white/10',
      iconColor: 'text-white'
    },
    { 
      label: 'CONFIRMADOS', 
      value: stats?.confirmed || 0, 
      icon: CheckCircle2, 
      bgColor: 'bg-emerald-500/20',
      iconColor: 'text-emerald-300'
    },
    { 
      label: 'IA EVITOU', 
      value: stats?.avoided || 0, 
      icon: AlertCircle, 
      bgColor: 'bg-amber-500/20',
      iconColor: 'text-amber-300'
    },
    { 
      label: 'CANCELADOS', 
      value: stats?.cancelled || 0, 
      icon: XCircle, 
      bgColor: 'bg-rose-500/20',
      iconColor: 'text-rose-300'
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white/5 h-48 rounded-[3.5rem] border border-white/10 animate-pulse shadow-sm" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
      {items.map((stat) => {
        const Icon = stat.icon;
        return (
          <div 
            key={stat.label} 
            className="glass-card p-8 group"
          >
            <div className="flex justify-between items-start mb-14">
              <div className={`w-16 h-16 rounded-3xl ${stat.bgColor} flex items-center justify-center ${stat.iconColor} border border-white/5 shadow-xl`}>
                <Icon size={32} strokeWidth={2.5} />
              </div>
              <div className="flex items-center space-x-1 text-[13px] font-black px-4 py-2 rounded-full bg-white/10 text-white">
                <TrendingUp size={14} />
                <span>ATIVO</span>
              </div>
            </div>

            <div>
              <p className="text-[13px] font-black text-blue-100/80 uppercase tracking-[0.2em] leading-none mb-3">{stat.label}</p>
              <h3 className="text-7xl font-black text-white tracking-tighter leading-none">{stat.value}</h3>
            </div>
          </div>
        );
      })}
    </div>
  );
}
