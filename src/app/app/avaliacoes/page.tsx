'use client';

import { useEffect, useState } from 'react';
import { Star, MessageCircle, Sparkles, Loader2, CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import { formatDateBR } from '@/lib/validators';

interface ReviewItem {
  id: string;
  patientName: string;
  rating: number | null;
  comment: string | null;
  referralCode: string | null;
  status: string;
  redirectedToGoogle: boolean;
  reviewUrl: string;
  whatsappShareUrl: string;
  createdAt: string;
}

interface Patient {
  id: string;
  name: string;
}

export default function AvaliacoesPage() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [stats, setStats] = useState({ total: 0, answered: 0, avgRating: 0, needsAttention: 0, redirected: 0 });
  const [googleReviewUrl, setGoogleReviewUrl] = useState<string | null>(null);
  const [patientId, setPatientId] = useState('');
  const [creating, setCreating] = useState(false);

  const [replyComment, setReplyComment] = useState('');
  const [replyRating, setReplyRating] = useState(5);
  const [aiReply, setAiReply] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);

  async function load() {
    const [r1, r2] = await Promise.all([
      fetch('/api/reviews').then((r) => r.json()),
      fetch('/api/patients').then((r) => r.json()),
    ]);
    if (r1.ok) {
      setItems(r1.items);
      setStats(r1.stats);
      setGoogleReviewUrl(r1.googleReviewUrl);
    }
    if (r2.ok) setPatients(r2.items);
  }

  useEffect(() => {
    load();
  }, []);

  async function createInvite() {
    if (!patientId) return;
    setCreating(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId }),
      });
      const data = await res.json();
      if (data.ok) {
        setPatientId('');
        await load();
        window.open(data.whatsappShareUrl, '_blank', 'noopener,noreferrer');
      } else {
        alert(data.error || 'Não foi possível criar o convite.');
      }
    } finally {
      setCreating(false);
    }
  }

  async function generateGoogleReply() {
    if (!replyComment.trim()) return;
    setReplyLoading(true);
    try {
      const res = await fetch('/api/ai/review-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: replyRating, comment: replyComment }),
      });
      const data = await res.json();
      if (data.ok) setAiReply(data.reply);
    } finally {
      setReplyLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#152221]">Avaliações Google & Indicações</h1>
        <p className="text-sm text-[#5d6a68]">
          Notas 4–5 vão para o Google Maps com código de indicação. Notas 1–3 ficam privadas para você resolver antes.
        </p>
      </div>

      {!googleReviewUrl && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm">
          Cadastre o link de avaliação do seu Google Meu Negócio em <strong>Configurações</strong> para direcionar os pacientes automaticamente.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs text-[#5d6a68] font-semibold">Nota média</p>
          <p className="text-2xl font-extrabold text-[#152221] mt-1">{stats.avgRating || '—'} ★</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-[#5d6a68] font-semibold">Enviados ao Google</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.redirected}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-[#5d6a68] font-semibold">Respostas recebidas</p>
          <p className="text-2xl font-extrabold text-[#152221] mt-1">{stats.answered}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-[#5d6a68] font-semibold">Alertas privados (1–3★)</p>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">{stats.needsAttention}</p>
        </div>
      </div>

      <section className="card p-5 space-y-3">
        <h2 className="font-bold text-[#152221]">Enviar pedido de avaliação no WhatsApp</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <select className="input flex-1" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">Selecione um paciente...</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button type="button" disabled={creating || !patientId} onClick={createInvite} className="btn-whatsapp text-sm">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
            Gerar link e abrir WhatsApp
          </button>
        </div>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-bold text-[#152221] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#0f766e]" /> Responder avaliações do Google com IA (SEO Local)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select className="input text-sm" value={replyRating} onChange={(e) => setReplyRating(Number(e.target.value))}>
            <option value={5}>5 estrelas</option>
            <option value={4}>4 estrelas</option>
            <option value={3}>3 estrelas</option>
            <option value={2}>2 estrelas</option>
            <option value={1}>1 estrela</option>
          </select>
          <input
            className="input text-sm sm:col-span-3"
            placeholder="Cole o comentário do paciente no Google..."
            value={replyComment}
            onChange={(e) => setReplyComment(e.target.value)}
          />
        </div>
        <button type="button" onClick={generateGoogleReply} disabled={replyLoading} className="btn-primary text-xs">
          {replyLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Gerar resposta otimizada
        </button>
        {aiReply && (
          <div className="bg-[#f7f6f2] border border-[#e5e2d9] rounded-xl p-3 text-sm space-y-2">
            <p>{aiReply}</p>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(aiReply)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f766e] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copiar resposta
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-bold text-[#152221]">Histórico de convites e respostas</h2>
        {items.length === 0 ? (
          <div className="card p-6 text-sm text-[#5d6a68]">Nenhum convite enviado ainda.</div>
        ) : (
          items.map((r) => (
            <div key={r.id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#152221]">{r.patientName}</span>
                  {r.rating ? (
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}/5
                    </span>
                  ) : (
                    <span className="text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">Pendente</span>
                  )}
                  {r.status === 'needs_attention' && (
                    <span className="inline-flex items-center gap-1 text-[11px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full font-semibold">
                      <AlertTriangle className="w-3 h-3" /> Atenção privada
                    </span>
                  )}
                </div>
                {r.comment && <p className="text-xs text-[#4a5755] mt-1">“{r.comment}”</p>}
                <p className="text-[11px] text-[#6a7674] mt-0.5">
                  Criado em {formatDateBR(r.createdAt)} {r.referralCode ? `• Indicação: ${r.referralCode}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                {r.status === 'needs_attention' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/reviews/${r.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: 'resolved' }),
                      });
                      load();
                    }}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolvido
                  </button>
                )}
                {r.status === 'pending' && (
                  <a href={r.whatsappShareUrl} target="_blank" rel="noopener noreferrer" className="btn-whatsapp text-xs py-1.5 px-3">
                    <MessageCircle className="w-3.5 h-3.5" /> Reenviar
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
