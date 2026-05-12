'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Search,
  Send,
  Sparkles,
  MoreVertical,
  Phone,
  Loader2,
  AlertCircle,
} from 'lucide-react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface ConversationMessage {
  id: string;
  content: string;
  type: string;
  status: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  client: {
    id: string;
    name: string;
    phone: string;
  };
  lastMessage: string;
  lastMessageAt: string;
  status: string;
  agentAction: string;
  messages: ConversationMessage[];
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchConversations() {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${apiUrl}/messages/conversations`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error('Falha ao carregar conversas');
        const data = (await res.json()) as Conversation[];
        setConversations(data);
        setSelectedId((current) => current || data[0]?.id || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar conversas');
      } finally {
        setLoading(false);
      }
    }

    fetchConversations();
  }, []);

  const filteredConversations = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) =>
      [conversation.client.name, conversation.client.phone, conversation.lastMessage]
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [conversations, query]);

  const selectedConversation =
    filteredConversations.find((conversation) => conversation.id === selectedId) ||
    filteredConversations[0] ||
    null;

  const initials = (name: string) =>
    name
      .split(' ')
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();

  const formatTime = (value: string) =>
    new Date(value).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-10 animate-in h-[calc(100vh-180px)] xl:h-[calc(100vh-220px)] flex flex-col">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-black text-white uppercase tracking-widest leading-none">Canal WhatsApp Ativo</span>
          </div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase leading-none">Central de Mensagens</h2>
          <p className="text-xl text-white/70 font-medium mt-1.5">Supervisão de mensagens registradas pelas automações.</p>
        </div>
      </div>

      {error && (
        <div className="p-6 glass-card border-white/20 text-white flex items-center gap-4">
          <AlertCircle size={24} />
          <span className="font-bold">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 flex-1 min-h-0">
        <div className="xl:col-span-1 glass-card bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col shadow-2xl">
          <div className="p-8 border-b border-white/5 space-y-6">
            <div className="relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-white transition-colors" size={20} />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar conversa..."
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 text-sm text-white focus:outline-none focus:border-white/30 transition-all font-bold placeholder:text-white/30"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-white" size={40} />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-white/30 font-black uppercase tracking-widest text-sm">
                Nenhuma conversa registrada.
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-left p-6 rounded-2xl cursor-pointer transition-all border border-transparent group relative ${
                    selectedConversation?.id === conv.id ? 'bg-white/10 border-white/10 shadow-xl' : 'hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-black text-white text-base tracking-tight uppercase leading-none">{conv.client.name}</span>
                    <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{formatTime(conv.lastMessageAt)}</span>
                  </div>
                  <p className="text-sm text-white/50 line-clamp-1 font-bold italic mb-5">{conv.lastMessage}</p>
                  <span className="text-[10px] px-4 py-2 rounded-full font-black uppercase tracking-widest border shadow-xl bg-white/10 border-white/5 text-white/70">
                    {conv.agentAction}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="xl:col-span-2 glass-card bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col relative shadow-2xl">
          {selectedConversation ? (
            <>
              <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.02] backdrop-blur-md z-10">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/10 shadow-2xl flex items-center justify-center font-black text-white text-2xl">
                    {initials(selectedConversation.client.name)}
                  </div>
                  <div>
                    <h4 className="font-black text-white text-3xl tracking-tighter leading-none mb-2 uppercase">{selectedConversation.client.name}</h4>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_#34d399]" />
                      <span className="text-[11px] font-black text-emerald-400 uppercase tracking-widest">{selectedConversation.client.phone}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button className="w-14 h-14 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-white/5 rounded-2xl border border-white/10 transition-all"><Phone size={22} /></button>
                  <button className="w-14 h-14 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-white/5 rounded-2xl border border-white/10 transition-all"><MoreVertical size={22} /></button>
                </div>
              </div>

              <div className="flex-1 p-10 space-y-10 overflow-y-auto custom-scrollbar bg-transparent">
                {selectedConversation.messages.map((message) => (
                  <div key={message.id} className="flex justify-start items-start gap-6 max-w-[85%] animate-in">
                    <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center flex-shrink-0 shadow-2xl ${
                      message.status === 'FAILED' ? 'bg-rose-500/20 border-rose-500/30' : 'bg-white/10 border-white/10'
                    }`}>
                      {message.status === 'SENT' ? <Bot size={28} className="text-white" /> : <Sparkles size={28} className="text-emerald-300" />}
                    </div>
                    <div className="space-y-4">
                      <div className="bg-white/10 border border-white/10 p-8 rounded-[2.5rem] rounded-tl-none shadow-2xl">
                        <p className="text-base text-white/90 leading-relaxed font-bold italic">&quot;{message.content}&quot;</p>
                      </div>
                      <span className="text-[11px] font-black text-white/40 uppercase tracking-[0.2em] ml-2 block">
                        {message.type} • {message.status} • {formatTime(message.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}

                {selectedConversation.status === 'SENT' && (
                  <div className="flex justify-start items-start gap-6 max-w-[85%] animate-in">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 shadow-2xl">
                      <CheckCircle2 size={28} className="text-emerald-300" />
                    </div>
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2.5rem] rounded-tl-none shadow-2xl">
                      <p className="text-base text-emerald-200 leading-relaxed font-bold italic">Mensagem enviada pela automação e registrada no histórico.</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-8 bg-white/5 border-t border-white/5 backdrop-blur-md">
                <div className="flex gap-6 items-center">
                  <input
                    type="text"
                    disabled
                    placeholder="Envio manual será habilitado após persistência de mensagens recebidas"
                    className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-10 py-6 text-base text-white/50 focus:outline-none font-bold placeholder:text-white/30 shadow-inner"
                  />
                  <button disabled className="w-20 h-20 bg-white/20 text-white/30 rounded-[2rem] shadow-2xl flex items-center justify-center shrink-0 cursor-not-allowed">
                    <Send size={28} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-12 text-center text-white/30 font-black uppercase tracking-widest">
              Selecione uma conversa para visualizar o histórico.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
