'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Zap, Menu, X } from 'lucide-react';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const links = [
    { label: 'Recursos',       href: '#features'     },
    { label: 'Como Funciona',  href: '#how-it-works' },
    { label: 'Preços',         href: '#pricing'      },
  ];

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'bg-[#020820]/80 backdrop-blur-2xl border-b border-white/5 shadow-2xl'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between h-24">

            {/* Logo */}
            <Link href="/" className="flex items-center gap-4 group">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-[1px] shadow-lg group-hover:scale-110 transition-transform">
                <div className="w-full h-full bg-[#020820] rounded-2xl flex items-center justify-center">
                  <Zap size={22} className="text-blue-400" />
                </div>
              </div>
              <span className="font-black text-2xl tracking-tighter text-white uppercase italic">
                Agenda<span className="text-blue-300/70">Flow</span>
              </span>
            </Link>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-2">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-blue-100/80 hover:text-white rounded-full hover:bg-white/5 transition-all"
                >
                  {l.label}
                </a>
              ))}
            </div>

            {/* CTAs */}
            <div className="hidden md:flex items-center gap-6">
              <Link
                href="/login"
                className="text-xs font-bold uppercase tracking-[0.2em] text-blue-100/80 hover:text-white transition-colors"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="bg-white text-zinc-950 px-8 py-3.5 rounded-full font-black uppercase tracking-widest text-[11px] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_25px_rgba(255,255,255,0.3)]"
              >
                Experimentar
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-3 text-white bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#020820]/95 backdrop-blur-3xl md:hidden animate-in">
          <div className="flex flex-col items-center justify-center h-full gap-12 p-8 text-center">
            <Link href="/" className="flex flex-col items-center gap-6" onClick={() => setMobileOpen(false)}>
              <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-br from-blue-500 to-indigo-600 p-[2px] shadow-2xl">
                <div className="w-full h-full bg-[#020820] rounded-[2rem] flex items-center justify-center">
                  <Zap size={36} className="text-blue-400" />
                </div>
              </div>
              <span className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">Agenda<span className="text-blue-300/70">Flow</span></span>
            </Link>

            <div className="space-y-6">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="block text-xl font-black uppercase tracking-[0.2em] text-blue-100/70 hover:text-white transition-colors"
                  onClick={() => setMobileOpen(false)}
                >
                  {l.label}
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-6 w-full max-w-xs pt-12 border-t border-white/5">
              <Link href="/login" className="flex items-center justify-center py-5 font-black uppercase tracking-widest text-lg text-blue-100" onClick={() => setMobileOpen(false)}>
                Entrar
              </Link>
              <Link href="/register" className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white justify-center py-6 w-full rounded-full font-black uppercase tracking-widest text-sm flex items-center gap-3 shadow-[0_0_30px_rgba(67,97,238,0.3)]" onClick={() => setMobileOpen(false)}>
                Começar agora <ArrowRight size={20} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
