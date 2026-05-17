'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  MessageSquare, 
  Settings, 
  Bot,
  Zap,
  LogOut
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: Calendar, label: 'Agenda', href: '/dashboard/appointments' },
  { icon: Bot, label: 'Agentes IA', href: '/dashboard/agents' },
  { icon: Users, label: 'Clientes', href: '/dashboard/clients' },
  { icon: MessageSquare, label: 'Mensagens', href: '/dashboard/messages' },
  { icon: Settings, label: 'Configurações', href: '/dashboard/settings' },
];

export default function DashboardNavbar() {
  const pathname = usePathname();

  return (
    <nav className="h-24 bg-[#020820]/80 backdrop-blur-2xl border-b border-white/5 flex items-center justify-between px-12 fixed top-0 inset-x-0 z-[60] transition-all duration-300">
      {/* Brand */}
      <Link href="/dashboard" className="flex items-center gap-4 group mr-12">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-[1px] shadow-lg group-hover:scale-110 transition-transform">
          <div className="w-full h-full bg-[#020820] rounded-2xl flex items-center justify-center">
            <Zap size={22} className="text-blue-400" />
          </div>
        </div>
        <span className="font-black text-2xl tracking-tighter text-white uppercase italic hidden sm:block">
          Agenda<span className="text-blue-300/70">Flow</span>
        </span>
      </Link>

      {/* Navigation Links (Moved from Sidebar) */}
      <div className="hidden lg:flex items-center gap-2 flex-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-3 px-6 py-3 rounded-2xl transition-all duration-300 font-black text-[11px] uppercase tracking-[0.1em] leading-none ${
                isActive 
                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(67,97,238,0.1)]' 
                  : 'text-blue-100/60 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'text-blue-400' : ''} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => {
            localStorage.removeItem('access_token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }}
          className="flex items-center gap-3 px-6 py-3 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all font-black text-[11px] uppercase tracking-widest border border-red-500/20 shadow-lg shadow-red-500/5"
        >
          <LogOut size={18} strokeWidth={3} />
          <span className="hidden md:block">Sair do Sistema</span>
        </button>
      </div>
    </nav>
  );
}
