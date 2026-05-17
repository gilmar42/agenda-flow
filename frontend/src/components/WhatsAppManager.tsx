'use client';

import { useState, useEffect } from 'react';
import NextImage from 'next/image';
import { 
  RefreshCw, 
  Loader2, 
  QrCode, 
  Smartphone, 
  Clock,
  Zap
} from 'lucide-react';

type ConnectionState = 'open' | 'connecting' | 'disconnected' | 'loading' | 'close' | 'refused';

export default function WhatsAppManager() {
  const [status, setStatus] = useState<ConnectionState>('loading');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPairingForm, setShowPairingForm] = useState(false);

  const fetchStatus = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/whatsapp/status`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      const state = data.state?.toLowerCase() as ConnectionState;
      setStatus(state || 'disconnected');
      
      if (state === 'open') {
        setQrCode(null);
        setPairingCode(null);
      }
    } catch {
      setStatus('disconnected');
    }
  };

  const generateQRCode = async () => {
    setLoading(true);
    setError(null);
    setPairingCode(null);
    setShowPairingForm(false);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/whatsapp/qrcode`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      if (data.base64) {
        setQrCode(data.base64);
      } else {
        throw new Error('QR Code não disponível.');
      }
    } catch {
      setError('Falha ao gerar QR Code.');
    } finally {
      setLoading(false);
    }
  };

  const generatePairingCode = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      setError('Número inválido.');
      return;
    }
    setLoading(true);
    setError(null);
    setQrCode(null);
    try {
      const cleanNumber = phoneNumber.replace(/\D/g, '');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/whatsapp/qrcode?number=${cleanNumber}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      if (data.pairingCode) {
        setPairingCode(data.pairingCode);
      } else {
        throw new Error('Erro ao gerar código.');
      }
    } catch {
      setError('Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!confirm('Desconectar aparelho?')) return;
    setLoading(true);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/whatsapp/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      setQrCode(null);
      setPairingCode(null);
      await fetchStatus();
    } catch {
      setError('Erro ao desconectar.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between pb-8 border-b border-white/10">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white text-[#526287] rounded-3xl flex items-center justify-center shadow-2xl">
            <Zap size={32} />
          </div>
          <div>
            <h3 className="text-3xl font-black text-white tracking-tight uppercase leading-none">Conexão Business</h3>
            <p className="text-[13px] font-black text-white/50 uppercase tracking-[0.2em] mt-3">Ative o envio de mensagens inteligentes</p>
          </div>
        </div>
        <button 
          onClick={fetchStatus}
          className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-all border border-white/10"
        >
          <RefreshCw size={24} className={status === 'loading' ? 'animate-spin text-white' : 'text-white/40'} />
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-4 text-sm font-bold text-rose-200">
          {error}
        </div>
      )}

      <div className="space-y-10">
        {/* Status Display Card */}
        <div className={`p-10 rounded-[3rem] border-2 transition-all duration-500 flex flex-col md:flex-row items-center justify-between gap-8 ${
          status === 'open' ? 'bg-emerald-500/10 border-emerald-500/30' : 
          status === 'connecting' ? 'bg-white/10 border-white/20' : 
          'bg-white/5 border-white/10'
        }`}>
          <div className="text-center md:text-left">
            <span className="block text-[13px] font-black text-white/30 uppercase tracking-[0.2em] mb-4">Estado do Servidor</span>
            <div className="flex items-center justify-center md:justify-start">
              {status === 'open' ? (
                <div className="flex items-center text-emerald-400 font-black text-2xl uppercase tracking-tighter">
                  <div className="w-4 h-4 rounded-full bg-emerald-500 mr-4 animate-pulse shadow-[0_0_15px_#10b981]" />
                  Aparelho Conectado
                </div>
              ) : status === 'connecting' ? (
                <div className="flex items-center text-white font-black text-2xl uppercase tracking-tighter">
                  <Loader2 size={24} className="mr-4 animate-spin text-white" />
                  Sincronizando...
                </div>
              ) : (
                <div className="flex items-center text-white/40 font-black text-2xl uppercase tracking-tighter">
                  <div className="w-4 h-4 rounded-full bg-white/20 mr-4" />
                  Aparelho Offline
                </div>
              )}
            </div>
          </div>
          {status === 'open' && (
            <button 
              onClick={handleLogout}
              className="px-10 py-5 bg-rose-500/20 text-rose-400 text-[11px] font-black rounded-2xl border border-rose-500/30 hover:bg-rose-500/30 transition-all uppercase tracking-widest shadow-2xl"
            >
              Desconectar Agora
            </button>
          )}
        </div>

        {/* Action Buttons */}
        {status !== 'open' && !qrCode && !pairingCode && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <button 
              onClick={generateQRCode}
              disabled={loading}
              className="group p-10 bg-white/5 border border-white/10 hover:border-white/30 rounded-[3.5rem] transition-all flex flex-col items-center text-center space-y-6 shadow-2xl hover:bg-white/10"
            >
              <div className="w-20 h-20 rounded-[2.5rem] bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-white group-hover:text-[#526287] transition-all shadow-xl">
                <QrCode size={40} />
              </div>
              <div className="space-y-3">
                <span className="block text-white font-black uppercase text-xl tracking-tighter leading-none">Escanear QR Code</span>
                <span className="text-[11px] text-white/40 font-bold uppercase tracking-widest leading-none">Conexão instantânea via câmera</span>
              </div>
            </button>

            <button 
              onClick={() => setShowPairingForm(!showPairingForm)}
              className="group p-10 bg-white/5 border border-white/10 hover:border-white/30 rounded-[3.5rem] transition-all flex flex-col items-center text-center space-y-6 shadow-2xl hover:bg-white/10"
            >
              <div className="w-20 h-20 rounded-[2.5rem] bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-white group-hover:text-[#526287] transition-all shadow-xl">
                <Smartphone size={40} />
              </div>
              <div className="space-y-3">
                <span className="block text-white font-black uppercase text-xl tracking-tighter leading-none">Código de Pareamento</span>
                <span className="text-[11px] text-white/40 font-bold uppercase tracking-widest leading-none">Digitar código no WhatsApp</span>
              </div>
            </button>
          </div>
        )}

        {/* Pairing Form */}
        {showPairingForm && !pairingCode && status !== 'open' && (
          <div className="p-10 bg-white/5 rounded-[3.5rem] space-y-8 animate-in border border-white/10 shadow-2xl">
            <h4 className="text-xl font-black text-white uppercase tracking-tighter">Vincular Celular</h4>
            <div className="flex flex-col md:flex-row gap-6">
              <input 
                type="text"
                placeholder="Ex: 5511999990000"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-white font-bold text-xl focus:outline-none focus:border-white/30 transition-all placeholder:text-white/10"
              />
              <button 
                onClick={generatePairingCode}
                disabled={loading}
                className="premium-button h-20 px-12"
              >
                {loading ? <Loader2 className="animate-spin" size={24} /> : 'RECEBER CÓDIGO'}
              </button>
            </div>
          </div>
        )}

        {/* QR Display */}
        {qrCode && status !== 'open' && (
          <div className="flex flex-col items-center space-y-10 p-12 bg-white rounded-[4rem] animate-in zoom-in border border-white/10 shadow-[0_50px_100px_rgba(0,0,0,0.3)]">
            <div className="p-6 bg-white rounded-[3rem] shadow-inner border-8 border-[#526287]/10">
              <NextImage src={qrCode} alt="QR Code" width={320} height={320} unoptimized className="w-80 h-80" />
            </div>
            <div className="text-center space-y-4">
              <h4 className="font-black text-[#526287] uppercase tracking-tighter text-3xl">Aponte a Câmera</h4>
              <p className="text-[#526287]/60 text-sm font-bold uppercase tracking-widest">Acesse: Menu {'>'} Aparelhos Conectados {'>'} Conectar</p>
            </div>
            <button 
              onClick={() => setQrCode(null)}
              className="text-[11px] font-black text-[#526287]/40 uppercase tracking-[0.2em] hover:text-[#526287] transition-all border-b-2 border-transparent hover:border-[#526287] pb-1"
            >
              FECHAR E VOLTAR
            </button>
          </div>
        )}

        {/* Pairing Code Display */}
        {pairingCode && status !== 'open' && (
          <div className="flex flex-col items-center space-y-10 p-12 bg-[#3b4661] border-4 border-white/20 rounded-[4rem] animate-in zoom-in relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 inset-x-0 h-2 bg-white animate-pulse" />
            <h3 className="text-3xl font-black text-white text-center uppercase tracking-tighter">Seu Código IA</h3>
            <div className="flex flex-wrap justify-center gap-4">
              {pairingCode.split('').map((char, i) => (
                <div key={i} className="w-16 h-20 bg-white/10 border border-white/20 rounded-3xl flex items-center justify-center text-5xl font-black text-white shadow-inner">
                  {char}
                </div>
              ))}
            </div>
            <p className="text-white/60 text-lg text-center font-medium max-w-md leading-tight">
              No seu WhatsApp, selecione <span className="text-white font-black">&quot;Conectar com número de telefone&quot;</span> e insira este código.
            </p>
            <button onClick={() => setPairingCode(null)} className="text-[11px] font-black text-white/30 uppercase tracking-widest hover:text-white transition-all underline underline-offset-8 decoration-white/10">CANCELAR E FECHAR</button>
          </div>
        )}

        {/* Help Tip */}
        <div className="p-10 bg-white/5 border border-white/10 rounded-[3rem] flex items-start gap-6 shadow-2xl">
          <Clock size={24} className="text-white mt-1 shrink-0" />
          <p className="text-[13px] text-white/40 leading-relaxed font-bold uppercase tracking-[0.1em]">
            Se a sincronização demorar mais de 30 segundos, tente atualizar o status ou reiniciar o aplicativo móvel do WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
