import Navbar from '@/components/Navbar';
import { 
  Bot, 
  Zap, 
  ShieldCheck, 
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import PricingBanner from '@/components/PricingBanner';

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="mesh-bg" />
      
      {/* Orbes Animados */}
      <div className="floating-orb w-96 h-96 bg-blue-600/20 top-20 left-10" style={{ animationDelay: '0s' }} />
      <div className="floating-orb w-[30rem] h-[30rem] bg-indigo-600/20 bottom-[-10%] right-10" style={{ animationDelay: '-5s' }} />
      <div className="floating-orb w-80 h-80 bg-blue-400/20 top-1/2 left-1/3" style={{ animationDelay: '-10s' }} />

      <Navbar />
      
      {/* Hero Section */}
      <section className="relative pt-40 pb-32 lg:pt-56 lg:pb-40 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative z-10 text-center animate-in">
          <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-xs font-black tracking-[0.3em] mb-12 uppercase text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
            <Zap size={14} className="fill-current" />
            A Evolução do Atendimento
          </div>
          
          <h1 className="text-6xl lg:text-[9rem] font-black mb-10 tracking-[-0.04em] leading-[0.9] text-white drop-shadow-2xl">
            Agenda<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300">
              Fluida.
            </span>
          </h1>
          
          <p className="max-w-3xl mx-auto text-xl lg:text-2xl text-blue-50/90 mb-16 leading-relaxed font-medium tracking-tight">
            IAs que confirmam seus compromissos e economizam seu tempo diretamente no WhatsApp. Diga adeus ao no-show.
          </p>
          
          <div className="flex justify-center">
            <Link 
              href="/register" 
              className="premium-button group"
            >
              Iniciar Experiência
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* Info Grid / Recursos */}
      <section id="features" className="max-w-7xl mx-auto px-6 pb-40 relative z-10">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter mb-4">Recursos de Elite</h2>
          <p className="text-blue-200/60 text-lg">Tecnologia de ponta para automatizar sua agenda</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {[
            { icon: Bot, title: 'IA Nativa', desc: 'Atendimento humanizado e inteligente 24/7. Sem robôs robóticos.' },
            { icon: Zap, title: 'Eficiência', desc: 'Sincronização instantânea com sua agenda. Tempo real.' },
            { icon: ShieldCheck, title: 'Seguro', desc: 'Proteção total e privacidade de dados de ponta a ponta.' }
          ].map((item, i) => (
             <div key={i} className="glass-card p-12 space-y-8 flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-white/10 to-transparent border border-white/10 flex items-center justify-center text-white transition-all shadow-[0_0_30px_rgba(255,255,255,0.05)]">
                   <item.icon size={36} strokeWidth={2} className="text-cyan-300" />
                </div>
                <h3 className="text-2xl font-black text-white tracking-tight">{item.title}</h3>
                <p className="text-blue-100/80 font-medium text-base leading-relaxed">{item.desc}</p>
             </div>
          ))}
        </div>
      </section>

      {/* Como Funciona */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 pb-40 relative z-10">
        <div className="glass-card p-12 md:p-24 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 blur-[100px] -mr-48 -mt-48" />
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <h2 className="text-4xl md:text-7xl font-black text-white uppercase tracking-tighter leading-none">Como Funciona?</h2>
              <div className="space-y-12">
                {[
                  { step: '01', title: 'Conecte seu WhatsApp', desc: 'Escaneie o QR Code e integre sua instância em segundos.' },
                  { step: '02', title: 'Configure sua IA', desc: 'Defina as instruções e a personalidade do seu agente.' },
                  { step: '03', title: 'Relaxe e Agende', desc: 'Nossa IA cuida das conversas e marca no seu calendário.' }
                ].map((item, i) => (
                  <div key={i} className="flex gap-8 group">
                    <span className="text-5xl font-black text-white/10 group-hover:text-cyan-400/20 transition-colors">{item.step}</span>
                    <div className="space-y-2">
                      <h4 className="text-xl font-black text-white uppercase tracking-tight">{item.title}</h4>
                      <p className="text-blue-200/60 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-[3rem] blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
              <div className="relative glass-card aspect-square rounded-[3rem] flex items-center justify-center border-white/20">
                <Bot size={120} className="text-white animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preços / Pricing Banner */}
      <section id="pricing" className="relative z-10 pb-40">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 text-[10px] font-black tracking-widest uppercase text-blue-300 mb-6">
            Planos & Investimento
          </div>
        </div>
        <PricingBanner />
      </section>

      <footer className="py-16 border-t border-white/5 text-center relative z-10">
         <span className="text-xs font-bold uppercase tracking-[0.4em] text-blue-200/50">© 2026 AgendaFlow · Cosmic Edition</span>
      </footer>
    </div>
  );
}
