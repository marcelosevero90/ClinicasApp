'use client';

import { useState } from 'react';
import { Sparkles, Copy, Check, Loader2, MessageSquareHeart } from 'lucide-react';

interface ReplyOption {
  tone: string;
  label: string;
  text: string;
}

const EXAMPLES = [
  'Quanto custa o implante?',
  'Achei muito caro, vou pensar e depois te aviso.',
  'Tenho muito medo de sentir dor no procedimento.',
  'Vou conversar com meu esposo primeiro.',
];

export default function CopilotoPage() {
  const [objective, setObjective] = useState<'agendar' | 'preco' | 'medo' | 'retorno' | 'confirmacao'>('agendar');
  const [patientMessage, setPatientMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [replies, setReplies] = useState<ReplyOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objective, patientMessage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao gerar respostas.');
        return;
      }
      setReplies(data.replies || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#152221] flex items-center gap-2">
          <MessageSquareHeart className="w-6 h-6 text-[#0f766e]" /> Copiloto de Objeções (CRC)
        </h1>
        <p className="text-sm text-[#5d6a68]">
          Cole a dúvida ou objeção do paciente no WhatsApp e receba 3 respostas persuasivas e éticas na hora.
        </p>
      </div>

      <form onSubmit={generate} className="card p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPatientMessage(ex)}
              className="text-xs bg-[#f7f6f2] hover:bg-[#e6f4f2] hover:text-[#0f766e] border border-[#e5e2d9] rounded-full px-3 py-1.5 cursor-pointer"
            >
              “{ex}”
            </button>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">O que o paciente escreveu?</label>
          <textarea
            required
            rows={3}
            className="input text-sm"
            value={patientMessage}
            onChange={(e) => setPatientMessage(e.target.value)}
            placeholder="Cole aqui a mensagem do paciente..."
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-xs">
            <label className="block text-sm font-medium mb-1">Objetivo da resposta</label>
            <select
              className="input text-sm"
              value={objective}
              onChange={(e) => setObjective(e.target.value as typeof objective)}
            >
              <option value="agendar">Agendar avaliação</option>
              <option value="preco">Responder sobre preço</option>
              <option value="medo">Tratar medo / insegurança</option>
              <option value="retorno">Reativar paciente sumido</option>
              <option value="confirmacao">Confirmar horário</option>
            </select>
          </div>
          <button type="submit" disabled={loading} className="btn-primary text-sm">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Gerar 3 respostas prontas
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-sm">
            {error}
          </div>
        )}
      </form>

      {replies.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {replies.map((r, idx) => (
            <div key={idx} className="card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-[#0f766e] bg-[#e6f4f2] px-2.5 py-1 rounded-full">
                  {r.label}
                </span>
                <p className="text-sm text-[#2c3c3a] leading-relaxed">{r.text}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(r.text);
                  setCopiedIdx(idx);
                  setTimeout(() => setCopiedIdx(null), 1800);
                }}
                className="btn-secondary text-xs w-full"
              >
                {copiedIdx === idx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedIdx === idx ? 'Copiada!' : 'Copiar resposta'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
