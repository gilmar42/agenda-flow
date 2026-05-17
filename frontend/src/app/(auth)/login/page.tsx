'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, Zap } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);

  const [formData, setFormData] = useState({ email: '', password: '' });

  const handleChange = (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/login`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'E-mail ou senha incorretos.');
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao realizar login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#526287] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-white/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-black/10 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10 animate-fade-in">
          <Link href="/" className="flex flex-col items-center group">
            <div className="w-16 h-16 rounded-[2rem] bg-white flex items-center justify-center shadow-2xl mb-4 group-hover:scale-110 transition-transform">
              <Zap size={32} className="text-[#526287] fill-[#526287]" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">Agenda<span className="text-white/40">Flow</span></h1>
          </Link>
          <p className="text-white/70 text-xs mt-4 font-black uppercase tracking-[0.3em] italic">Entre na sua conta</p>
        </div>

        {/* Card */}
        <div className="glass-card p-10 border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="bg-rose-500/20 border border-rose-500/30 rounded-2xl p-4 text-[11px] text-rose-300 font-black uppercase tracking-widest text-center animate-in zoom-in">
                {error}
              </div>
            )}

            {/* Email */}
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase text-white/70 tracking-widest ml-1">E-mail Corporativo</label>
              <div className="relative group">
                <Mail size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                <input
                  type="email" required autoFocus
                  value={formData.email}
                  onChange={handleChange('email')}
                  placeholder="voce@empresa.com"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/30"
                />
              </div>
            </div>

            {/* Senha */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black uppercase text-white/70 tracking-widest ml-1">Senha de Acesso</label>
                <button type="button" className="text-[10px] font-black text-white/70 uppercase tracking-widest hover:text-white transition-all underline underline-offset-4 decoration-white/10">Esqueceu?</button>
              </div>
              <div className="relative group">
                <Lock size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" />
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={formData.password}
                  onChange={handleChange('password')}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-14 py-5 text-white font-bold focus:outline-none focus:border-white/30 transition-all text-sm placeholder:text-white/30"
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
              className="premium-button w-full h-16 shadow-2xl"
            >
              {loading ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <>
                  Entrar agora
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          {/* Metrics Proof (Discreet) */}
          <div className="mt-10 pt-10 border-t border-white/5 grid grid-cols-3 gap-4 opacity-40">
             {[
               { val: '2.4k', label: 'Users' },
               { val: '98%', label: 'Hits' },
               { val: '24/7', label: 'IA' },
             ].map(s => (
               <div key={s.label} className="text-center">
                  <p className="text-[11px] font-black text-white uppercase">{s.val}</p>
                  <p className="text-[9px] font-black text-white/40 uppercase tracking-tighter">{s.label}</p>
               </div>
             ))}
          </div>
        </div>

        <p className="text-center mt-10 text-sm text-white/50 font-bold tracking-tight">
          Ainda não tem acesso?{' '}
          <Link href="/register" className="text-white font-black hover:underline underline-offset-8 transition-all">
            Criar conta gratuita
          </Link>
        </p>
      </div>
    </div>
  );
}
