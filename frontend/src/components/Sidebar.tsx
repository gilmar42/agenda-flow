'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Calendar, 
  CalendarClock,
  Users, 
  MessageSquare, 
  Settings, 
  LogOut,
  Zap,
  Bot,
  XCircle
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: Calendar, label: 'Agenda', href: '/dashboard/appointments' },
  { icon: CalendarClock, label: 'Auto Agenda', href: '/dashboard/auto-scheduling' },
  { icon: Bot, label: 'Agentes IA', href: '/dashboard/agents' },
  { icon: Users, label: 'Clientes', href: '/dashboard/clients' },
  { icon: MessageSquare, label: 'Mensagens', href: '/dashboard/messages' },
  { icon: Settings, label: 'Configurações', href: '/dashboard/settings' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Overlay para mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[55] lg:hidden animate-in fade-in duration-300"
          onClick={onClose}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 w-80 bg-[#020820]/80 backdrop-blur-2xl border-r border-white/5 flex flex-col z-[60] overflow-hidden transition-transform duration-500 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0`}>
        {/* Botão Fechar (Mobile) */}
        <button 
          onClick={onClose}
          className="lg:hidden absolute top-8 right-8 text-blue-200/50 hover:text-white p-2"
        >
          <XCircle size={32} />
        </button>
      <div className="p-16">
        <div className="flex flex-col items-center gap-6 group cursor-pointer text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-[1px] shadow-lg group-hover:scale-110 transition-transform">
            <div className="w-full h-full bg-[#020820] rounded-2xl flex items-center justify-center">
              <Zap size={28} className="text-blue-400" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tighter uppercase italic leading-none">
            Agenda<span className="text-blue-300/70">Flow</span>
          </h1>
        </div>
      </div>

      <nav className="flex-1 px-6 space-y-4 mt-8 overflow-y-auto custom-scrollbar overscroll-contain">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-4 px-6 py-4 rounded-2xl transition-all duration-300 font-black text-[13px] uppercase tracking-[0.15em] leading-none ${
                isActive 
                  ? 'bg-gradient-to-r from-blue-500/10 to-indigo-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(67,97,238,0.1)]' 
                  : 'text-blue-100/70 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'text-blue-400' : ''} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-8 mt-auto border-t border-white/5">
        <button className="w-full flex items-center justify-center space-x-4 px-6 py-5 rounded-2xl text-blue-200/60 hover:text-white hover:bg-white/5 transition-all font-black text-[13px] uppercase tracking-widest leading-none border border-transparent hover:border-white/10">
          <LogOut size={20} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  </>
  );
}
