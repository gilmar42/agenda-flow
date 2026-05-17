'use client';

import { useState } from 'react';
import WhatsAppManager from '@/components/WhatsAppManager';
import { 
  User, 
  Bell, 
  Zap,
  Save,
  Loader2,
  Camera
} from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('whatsapp');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const tabs = [
    { id: 'whatsapp', label: 'Conexão', icon: Zap },
    { id: 'profile', label: 'Meu Perfil', icon: User },
    { id: 'notifications', label: 'Notificações', icon: Bell },
  ];

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }, 1000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-in pb-20">
      {/* Header */}
      <div className="flex items-center justify-between gap-10">
        <div className="space-y-4">
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase leading-none">Configurações</h1>
          <p className="text-xl text-white/60 font-medium tracking-tight">Personalize sua experiência e conexão de IA.</p>
        </div>
        
        {activeTab !== 'whatsapp' && (
          <button 
            onClick={handleSave}
            disabled={loading}
            className="premium-button h-20 px-12"
          >
            {loading ? <Loader2 size={24} className="animate-spin" /> : <Save size={24} />}
            {saved ? 'Salvo!' : 'Salvar Alterações'}
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Navigation Tabs */}
        <aside className="lg:w-80 space-y-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-6 px-8 py-6 rounded-[2.5rem] font-black text-[13px] uppercase tracking-[0.15em] transition-all duration-300 ${
                  isActive 
                  ? 'bg-white text-[#526287] shadow-2xl shadow-black/10' 
                  : 'text-white/40 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon size={24} strokeWidth={isActive ? 3 : 2} />
                {tab.label}
              </button>
            );
          })}
        </aside>

        {/* Content Area */}
        <div className="flex-1">
          {activeTab === 'whatsapp' && (
            <div className="space-y-8">
               <div className="glass-card p-12 rounded-[4rem] border-white/10 relative overflow-hidden shadow-2xl">
                 <WhatsAppManager />
               </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="glass-card p-12 rounded-[4rem] space-y-12 border-white/10 shadow-2xl">
               <div className="flex items-center gap-10">
                 <div className="w-32 h-32 rounded-[3.5rem] bg-white/10 border border-white/10 flex items-center justify-center text-white font-black text-4xl relative group cursor-pointer overflow-hidden shadow-2xl">
                    GD
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                       <Camera size={32} />
                    </div>
                 </div>
                 <div>
                    <h3 className="text-white font-black text-4xl tracking-tighter uppercase">Gilmar Dutra</h3>
                    <p className="text-lg text-white/50 font-bold italic mt-2">gilmar@agendaflow.com</p>
                    <div className="flex gap-6 mt-6">
                       <button className="text-white text-[11px] font-black uppercase tracking-widest bg-white/10 px-6 py-2 rounded-full border border-white/10 hover:brightness-125 transition-all">Alterar Foto</button>
                    </div>
                 </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-4">
                 <div className="space-y-4">
                    <label className="text-[13px] font-black text-white/40 uppercase tracking-widest ml-2">Seu Nome Profissional</label>
                    <input type="text" defaultValue="Gilmar Dutra" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white focus:border-white/30 transition-all outline-none font-bold text-xl" />
                 </div>
                 <div className="space-y-4">
                    <label className="text-[13px] font-black text-white/40 uppercase tracking-widest ml-2">WhatsApp de Contato</label>
                    <input type="text" defaultValue="(11) 99999-0000" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white focus:border-white/30 transition-all outline-none font-bold text-xl" />
                 </div>
               </div>
            </div>
          )}


        </div>
      </div>
    </div>
  );
}
