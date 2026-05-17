'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User, Mail, Lock, Building2, ArrowRight,
  CheckCircle2, Loader2, Eye, EyeOff, Zap
} from 'lucide-react';

const benefits = [
  'IA trabalha 24/7 na sua agenda',
  'Redução de no-show comprovada',
  'Integração nativa com WhatsApp',
  'Suporte VIP via chat e e-mail',
];

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [step, setStep]        = useState(0); // 0 = form, 1 = success

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', workspaceName: ''
  });

  const handleChange = (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/register`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erro ao cadastrar conta.');
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setStep(1);
      setTimeout(() => router.push('/dashboard'), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#526287] flex overflow-hidden selection:bg-white/20">

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex flex-col justify-between w-[40%] relative bg-[#3b4661] p-16 border-r border-white/5 overflow-hidden">
        {/* Subtle Branding Orb */}
        <div className="absolute top-[-20%] left-[-20%] w-[500px] h-[500px] rounded-full bg-white/5 blur-[120px] pointer-events-none" />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-4 relative z-10 group">
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
            <Zap size={24} className="text-[#3b4661] fill-[#3b4661]" />
          </div>
          <span className="text-3xl font-black tracking-tighter text-white uppercase italic">Agenda<span className="text-white/40">Flow</span></span>
        </Link>

        {/* Main copy */}
        <div className="relative z-10 space-y-12">
          <div>
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-white text-[10px] font-black tracking-[0.3em] mb-8 animate-fade-in uppercase">
              Transformação Digital
            </div>
            <h1 className="text-6xl font-black text-white leading-[0.95] tracking-tighter animate-fade-in uppercase italic" style={{ animationDelay: '150ms' }}>
              Sua agenda,<br />
              <span className="text-white/40 uppercase">inteligente e ativa.</span>
            </h1>
            <p className="mt-8 text-white/60 text-lg leading-relaxed max-w-sm font-medium animate-fade-in" style={{ animationDelay: '200ms' }}>
              Junte-se a centenas de empresas que já automatizaram seu atendimento via WhatsApp.
            </p>
          </div>

          <ul className="space-y-6">
            {benefits.map((b, i) => (
              <li key={b} className="flex items-center gap-4 animate-fade-in" style={{ animationDelay: `${250 + (i * 50)}ms` }}>
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0 border border-emerald-500/30">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                </div>
                <span className="text-sm text-white/80 font-black uppercase tracking-widest">{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Social Proof */}
        <div className="relative z-10 glass-card p-10 border-white/10 animate-fade-in shadow-2xl" style={{ animationDelay: '500ms' }}>
          <p className="text-lg text-white/70 italic leading-relaxed font-bold">
            &ldquo;A melhor decisão que tomei no ano. Meus no-shows caíram drasticamente e meus clientes amam o atendimento rápido.&rdquo;
          </p>
          <div className="flex items-center gap-4 mt-8">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-black text-white border border-white/10">GD</div>
            <div>
              <p className="text-sm font-black text-white leading-none uppercase tracking-tight">Gilmar Dutra</p>
              <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1">Founder @ AgendaFlow</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL (form) ── */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-20 relative bg-[#526287]">
        
        <div className="w-full max-w-sm animate-scale-in">

          {step === 1 ? (
            /* ── SUCCESS STATE ── */
            <div className="text-center space-y-8 glass-card p-12 border-white/10">
              <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-2xl">
                <CheckCircle2 size={48} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">Conta criada!</h2>
                <p className="text-white/40 text-sm font-black uppercase tracking-widest mt-4">Redirecionando para o dashboard...</p>
              </div>
              <div className="flex justify-center pt-6">
                <Loader2 size={32} className="text-white animate-spin" />
              </div>
            </div>
          ) : (
            <>
              <div className="mb-12 lg:text-left text-center">
                <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Começar Grátis</h2>
                <p className="text-white/40 text-[10px] mt-4 font-black uppercase tracking-[0.3em]">Experimente 10 dias sem limites.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-rose-500/20 border border-rose-500/30 rounded-2xl p-4 text-[11px] text-rose-300 font-black uppercase tracking-widest text-center animate-in zoom-in">
                    {error}
                  </div>
                )}

                {/* Nome */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-2">Nome Completo</label>
                  <div className="relative group">
                    <User size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                    <input
                      type="text" required autoFocus
                      value={formData.name}
                      onChange={handleChange('name')}
                      placeholder="Seu nome"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/10"
                    />
                  </div>
                </div>

                {/* Workspace */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-2">Sua Clínica / Negócio</label>
                  <div className="relative group">
                    <Building2 size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                    <input
                      type="text" required
                      value={formData.workspaceName}
                      onChange={handleChange('workspaceName')}
                      placeholder="Ex: Clínica Sorriso"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/10"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-2">E-mail Profissional</label>
                  <div className="relative group">
                    <Mail size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                    <input
                      type="email" required
                      value={formData.email}
                      onChange={handleChange('email')}
                      placeholder="voce@empresa.com"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/10"
                    />
                  </div>
                </div>

                {/* Senha */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-2">Senha Segura</label>
                  <div className="relative group">
                    <Lock size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                    <input
                      type={showPass ? 'text' : 'password'} required
                      value={formData.password}
                      onChange={handleChange('password')}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-14 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/10"
                    />
                    <button
                      type="button"
                      className="absolute right-6 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                      onClick={() => setShowPass(v => !v)}
                    >
                      {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="premium-button w-full h-18 text-sm shadow-2xl mt-4"
                >
                  {loading ? (
                    <Loader2 size={24} className="animate-spin" />
                  ) : (
                    <>
                      Criar minha conta grátis
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center mt-12 text-sm text-white/30 font-bold tracking-tight">
                Já faz parte da AgendaFlow?{' '}
                <Link href="/login" className="text-white font-black hover:underline underline-offset-8 transition-all">
                  Entrar na conta
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
