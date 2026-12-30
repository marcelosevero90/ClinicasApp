'use client';

import { useEffect, useState } from 'react';
import {
  Flame,
  MessageCircle,
  Sparkles,
  RefreshCw,
  Loader2,
  Eye,
  Bot,
  CheckCircle2,
} from 'lucide-react';
import { formatCentsBRL, formatDateBR } from '@/lib/validators';

interface FollowupItem {
  id: string;
  title: string;
  finalCents: number;
  viewCount: number;
  daysOpen: number;
  followupStage: number;
  suggestedStage: number;
  heat: 'quente' | 'morno' | 'atencao' | 'novo';
  patientName: string;
  patientWhatsapp: string;
  publicUrl: string;
  defaultMessage: string;
  whatsappShareUrl: string;
}

interface RecallItem {
  id: string;
  name: string;
  whatsapp: string;
  recallDueAt: string;
  recallProcedure: string;
  dueDays: number;
  defaultMessage: string;
  whatsappShareUrl: string;
}

export default function RecuperacaoPage() {
  const [followups, setFollowups] = useState<FollowupItem[]>([]);
  const [recalls, setRecalls] = useState<RecallItem[]>([]);
  const [openValueCents, setOpenValueCents] = useState(0);
  const [autoBotEnabled, setAutoBotEnabled] = useState(false);
  const [hasWhatsappBot, setHasWhatsappBot] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [customUrls, setCustomUrls] = useState<Record<string, { message: string; url: string }>>({});

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/recovery');
      const data = await res.json();
      if (data.ok) {
        setFollowups(data.followups);
        setRecalls(data.recalls);
        setOpenValueCents(data.openValueCents);
        setAutoBotEnabled(data.autoBotEnabled);
        setHasWhatsappBot(data.hasWhatsappBot);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function generateAiMsg(item: FollowupItem) {
    setAiLoadingId(item.id);
    try {
      const res = await fetch(`/api/proposals/${item.id}/followup`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        setCustomUrls((prev) => ({
          ...prev,
          [item.id]: { message: data.message, url: data.whatsappShareUrl },
        }));
      }
    } finally {
      setAiLoadingId(null);
    }
  }

  async function generateRecallAi(rec: RecallItem) {
    setAiLoadingId(rec.id);
    try {
      const res = await fetch('/api/ai/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: rec.name,
          patientWhatsapp: rec.whatsapp,
          title: rec.recallProcedure,
          kind: 'recall',
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setCustomUrls((prev) => ({
          ...prev,
          [rec.id]: { message: data.message, url: data.whatsappShareUrl },
        }));
      }
    } finally {
      setAiLoadingId(null);
    }
  }

  async function markFollowupSent(id: string) {
    await fetch(`/api/proposals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markFollowupSent: true }),
    });
    load();
  }

  const heatBadge = (heat: FollowupItem['heat']) => {
    if (heat === 'quente') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (heat === 'morno') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (heat === 'atencao') return 'bg-sky-50 text-sky-800 border-sky-200';
    return 'bg-stone-100 text-stone-700 border-stone-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#152221]">Central de Recuperação</h1>
          <p className="text-sm text-[#5d6a68]">
            {formatCentsBRL(openValueCents)} em orçamentos abertos + {recalls.length} paciente(s) para retorno periódico.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-full bg-white border border-[#e5e2d9]">
          <Bot className={`w-4 h-4 ${autoBotEnabled && hasWhatsappBot ? 'text-emerald-600' : 'text-stone-400'}`} />
          {autoBotEnabled && hasWhatsappBot
            ? 'Robô WhatsApp ativo (D+2 / D+5 / D+15 / Recall)'
            : 'Envio manual em 1 clique'}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
        </div>
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#152221] flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-600" /> Orçamentos para acompanhar ({followups.length})
            </h2>
            {followups.length === 0 ? (
              <div className="card p-6 text-sm text-[#5d6a68]">
                Nenhum orçamento aberto pendente no momento.
              </div>
            ) : (
              followups.map((item) => {
                const custom = customUrls[item.id];
                const msg = custom?.message ?? item.defaultMessage;
                const url = custom?.url ?? item.whatsappShareUrl;
                return (
                  <div key={item.id} className="card p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#152221]">{item.patientName}</span>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border uppercase ${heatBadge(item.heat)}`}>
                            {item.heat}
                          </span>
                          {item.viewCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                              <Eye className="w-3.5 h-3.5" /> {item.viewCount} abertura(s)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5d6a68] mt-0.5">
                          {item.title} • {formatCentsBRL(item.finalCents)} • Há {item.daysOpen} dia(s) • Follow-up #{item.followupStage + 1}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => generateAiMsg(item)}
                          disabled={aiLoadingId === item.id}
                          className="btn-secondary text-xs py-2 px-3"
                        >
                          {aiLoadingId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-[#0f766e]" />
                          )}
                          Reescrever IA
                        </button>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-whatsapp text-xs py-2 px-3"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Abrir no WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => markFollowupSent(item.id)}
                          className="btn-secondary text-xs py-2 px-3"
                          title="Registrar que você enviou"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Feito
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#4a5755] bg-[#f7f6f2] border border-[#efede7] rounded-xl p-3 whitespace-pre-line">
                      {msg}
                    </p>
                  </div>
                );
              })
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#152221] flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-sky-600" /> Pacientes para retorno / Recall ({recalls.length})
            </h2>
            {recalls.length === 0 ? (
              <div className="card p-6 text-sm text-[#5d6a68]">
                Nenhum paciente com retorno vencendo nos próximos 7 dias. Você pode importar sua lista em <strong>Pacientes</strong>.
              </div>
            ) : (
              recalls.map((rec) => {
                const custom = customUrls[rec.id];
                const msg = custom?.message ?? rec.defaultMessage;
                const url = custom?.url ?? rec.whatsappShareUrl;
                return (
                  <div key={rec.id} className="card p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#152221]">{rec.name}</p>
                        <p className="text-xs text-[#5d6a68]">
                          {rec.recallProcedure} • Retorno previsto: {formatDateBR(rec.recallDueAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => generateRecallAi(rec)}
                          disabled={aiLoadingId === rec.id}
                          className="btn-secondary text-xs py-2 px-3"
                        >
                          {aiLoadingId === rec.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-[#0f766e]" />
                          )}
                          Personalizar IA
                        </button>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-whatsapp text-xs py-2 px-3"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Convidar retorno
                        </a>
                      </div>
                    </div>
                    <p className="text-xs text-[#4a5755] bg-[#f7f6f2] border border-[#efede7] rounded-xl p-3 whitespace-pre-line">
                      {msg}
                    </p>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}
    </div>
  );
}
