'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Mic,
  MicOff,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  Copy,
  MessageCircle,
  ExternalLink,
  ArrowLeft,
} from 'lucide-react';
import { formatCentsBRL } from '@/lib/validators';

interface Patient {
  id: string;
  name: string;
  whatsapp: string;
}

interface Procedure {
  id: string;
  name: string;
  defaultPriceCents: number;
  patientFriendlyDesc: string | null;
}

interface Professional {
  id: string;
  name: string;
}

interface ProposalItem {
  name: string;
  quantity: number;
  unitPriceReais: string;
  description?: string;
}

export default function NovaPropostaPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);

  const [patientId, setPatientId] = useState('');
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientWhatsapp, setNewPatientWhatsapp] = useState('');
  const [showQuickPatient, setShowQuickPatient] = useState(false);

  const [professionalId, setProfessionalId] = useState('');
  const [rawDictation, setRawDictation] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const [items, setItems] = useState<ProposalItem[]>([]);
  const [discountReais, setDiscountReais] = useState('0');
  const [installmentsCount, setInstallmentsCount] = useState(6);
  const [paymentNotes, setPaymentNotes] = useState(
    'Aceitamos Pix, cartão de crédito e entrada + parcelas. Condição válida por 15 dias.'
  );

  // Campos gerados pela IA
  const [title, setTitle] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [aiBenefits, setAiBenefits] = useState<string[]>([]);
  const [aiRiskOfDelay, setAiRiskOfDelay] = useState('');
  const [aiCareSteps, setAiCareSteps] = useState<Array<{ step: string; detail: string }>>([]);
  const [aiWhatsappMessage, setAiWhatsappMessage] = useState('');
  const [aiSource, setAiSource] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    publicUrl: string;
    whatsappShareUrl: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/patients').then((r) => r.json()),
      fetch('/api/procedures').then((r) => r.json()),
      fetch('/api/professionals').then((r) => r.json()),
    ]).then(([p1, p2, p3]) => {
      if (p1.ok) setPatients(p1.items);
      if (p2.ok) setProcedures(p2.items);
      if (p3.ok) {
        setProfessionals(p3.items);
        if (p3.items[0]) setProfessionalId(p3.items[0].id);
      }
    });
  }, []);

  function parseReaisToCents(val: string): number {
    const clean = val.replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '');
    const num = Number(clean);
    return Number.isFinite(num) ? Math.round(num * 100) : 0;
  }

  const totalCents = items.reduce(
    (s, it) => s + it.quantity * parseReaisToCents(it.unitPriceReais),
    0
  );
  const discountCents = parseReaisToCents(discountReais);
  const finalCents = Math.max(0, totalCents - discountCents);
  const installmentCents = Math.round(finalCents / Math.max(1, installmentsCount));

  function toggleDictation() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Seu navegador não suporta ditado por voz. Use Chrome/Edge ou digite no campo.');
      return;
    }
    const rec = new SR();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' ';
      }
      setRawDictation((prev) => (prev ? `${prev} ${text.trim()}` : text.trim()));
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function addProcedure(proc: Procedure) {
    setItems((prev) => [
      ...prev,
      {
        name: proc.name,
        quantity: 1,
        unitPriceReais: (proc.defaultPriceCents / 100).toFixed(2).replace('.', ','),
        description: proc.patientFriendlyDesc || undefined,
      },
    ]);
  }

  async function ensurePatient(): Promise<string | null> {
    if (patientId) return patientId;
    if (!showQuickPatient || !newPatientName.trim() || !newPatientWhatsapp.trim()) {
      setError('Selecione um paciente ou cadastre um rápido.');
      return null;
    }
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newPatientName, whatsapp: newPatientWhatsapp }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Erro ao cadastrar paciente.');
      return null;
    }
    setPatients((prev) => [data.item, ...prev]);
    setPatientId(data.item.id);
    setShowQuickPatient(false);
    return data.item.id;
  }

  async function generateWithAI() {
    setError(null);
    if (items.length === 0) {
      setError('Adicione pelo menos um procedimento antes de gerar com IA.');
      return;
    }
    const pName =
      patients.find((p) => p.id === patientId)?.name || newPatientName || 'Paciente';

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: pName,
          rawDictation,
          items: items.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            unitPriceCents: parseReaisToCents(it.unitPriceReais),
            description: it.description,
          })),
          discountCents,
          installmentsCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao gerar proposta com IA.');
        return;
      }
      setTitle(data.title);
      setAiSummary(data.summary);
      setAiBenefits(data.benefits || []);
      setAiRiskOfDelay(data.riskOfDelay || '');
      setAiCareSteps(data.careSteps || []);
      setAiWhatsappMessage(data.whatsappMessage || '');
      setAiSource(data.source);
    } finally {
      setGenerating(false);
    }
  }

  async function saveProposal() {
    setError(null);
    const resolvedPatientId = await ensurePatient();
    if (!resolvedPatientId) return;
    if (items.length === 0) {
      setError('Adicione pelo menos um procedimento.');
      return;
    }

    const finalTitle = title.trim() || items[0].name;
    setSaving(true);
    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: resolvedPatientId,
          professionalId: professionalId || null,
          title: finalTitle,
          rawDictation,
          aiSummary: aiSummary || null,
          aiBenefits,
          aiRiskOfDelay: aiRiskOfDelay || null,
          aiCareSteps,
          aiWhatsappMessage: aiWhatsappMessage || null,
          items: items.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            unitPriceCents: parseReaisToCents(it.unitPriceReais),
            description: it.description,
          })),
          discountCents,
          installmentsCount,
          paymentNotes,
          markAsSent: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao salvar proposta.');
        return;
      }
      setCreatedResult({
        publicUrl: data.publicUrl,
        whatsappShareUrl: data.whatsappShareUrl,
      });
    } finally {
      setSaving(false);
    }
  }

  if (createdResult) {
    return (
      <div className="max-w-xl mx-auto card p-8 text-center space-y-5">
        <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#152221]">Proposta criada e pronta!</h1>
          <p className="text-sm text-[#5d6a68]">
            Envie agora no WhatsApp do paciente. Assim que ele abrir, você verá o alerta de visualização no painel.
          </p>
        </div>
        <div className="bg-[#f7f6f2] border border-[#e5e2d9] rounded-xl p-3 text-xs break-all text-[#344341]">
          {createdResult.publicUrl}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={createdResult.whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp text-sm"
          >
            <MessageCircle className="w-4 h-4" /> Enviar no WhatsApp
          </a>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(createdResult.publicUrl)}
            className="btn-secondary text-sm"
          >
            <Copy className="w-4 h-4" /> Copiar link
          </button>
          <a
            href={createdResult.publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-sm"
          >
            <ExternalLink className="w-4 h-4" /> Visualizar
          </a>
        </div>
        <div className="pt-3 border-t border-[#efede7]">
          <Link href="/app/propostas" className="text-sm font-semibold text-[#0f766e] hover:underline">
            Voltar para propostas
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/app/propostas" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-[#152221]">Nova Proposta Interativa com IA</h1>
          <p className="text-sm text-[#5d6a68]">Selecione os itens, dite as observações e gere uma página linda para o paciente.</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-[#152221]">1. Paciente e Profissional</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium">Paciente</label>
              <button
                type="button"
                onClick={() => setShowQuickPatient(!showQuickPatient)}
                className="text-xs font-semibold text-[#0f766e] hover:underline cursor-pointer"
              >
                {showQuickPatient ? 'Selecionar existente' : '+ Cadastro rápido'}
              </button>
            </div>
            {showQuickPatient ? (
              <div className="space-y-2">
                <input
                  className="input text-sm"
                  placeholder="Nome completo do paciente"
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                />
                <input
                  className="input text-sm"
                  placeholder="WhatsApp (ex.: 49999999999)"
                  value={newPatientWhatsapp}
                  onChange={(e) => setNewPatientWhatsapp(e.target.value)}
                />
              </div>
            ) : (
              <select
                className="input"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
              >
                <option value="">Selecione um paciente...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.whatsapp})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Profissional responsável</label>
            <select
              className="input"
              value={professionalId}
              onChange={(e) => setProfessionalId(e.target.value)}
            >
              <option value="">Não informar</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-[#152221]">2. Procedimentos do plano</h2>
        <div className="flex flex-wrap gap-2">
          {procedures.map((proc) => (
            <button
              key={proc.id}
              type="button"
              onClick={() => addProcedure(proc)}
              className="text-xs font-medium bg-[#f7f6f2] hover:bg-[#e6f4f2] hover:text-[#0f766e] border border-[#e5e2d9] rounded-full px-3 py-1.5 transition cursor-pointer"
            >
              + {proc.name} ({formatCentsBRL(proc.defaultPriceCents)})
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#f7f6f2] p-3 rounded-xl">
              <input
                className="input col-span-12 sm:col-span-6 text-sm"
                value={it.name}
                onChange={(e) =>
                  setItems(items.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                }
                placeholder="Procedimento"
              />
              <input
                type="number"
                min={1}
                className="input col-span-4 sm:col-span-2 text-sm"
                value={it.quantity}
                onChange={(e) =>
                  setItems(
                    items.map((x, i) =>
                      i === idx ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x
                    )
                  )
                }
              />
              <input
                className="input col-span-6 sm:col-span-3 text-sm"
                value={it.unitPriceReais}
                onChange={(e) =>
                  setItems(
                    items.map((x, i) => (i === idx ? { ...x, unitPriceReais: e.target.value } : x))
                  )
                }
                placeholder="Valor R$"
              />
              <button
                type="button"
                onClick={() => setItems(items.filter((_, i) => i !== idx))}
                className="col-span-2 sm:col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer justify-self-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setItems([...items, { name: '', quantity: 1, unitPriceReais: '0,00' }])}
            className="btn-secondary text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar item avulso
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#efede7]">
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Desconto (R$)</label>
            <input
              className="input text-sm"
              value={discountReais}
              onChange={(e) => setDiscountReais(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Parcelas máximas</label>
            <input
              type="number"
              min={1}
              max={36}
              className="input text-sm"
              value={installmentsCount}
              onChange={(e) => setInstallmentsCount(Math.max(1, Number(e.target.value)))}
            />
          </div>
          <div className="bg-[#e6f4f2] rounded-xl p-3 flex flex-col justify-center">
            <span className="text-xs text-[#0f766e] font-semibold">Total final</span>
            <span className="text-xl font-extrabold text-[#152221]">{formatCentsBRL(finalCents)}</span>
            {installmentsCount > 1 && (
              <span className="text-[11px] text-[#0f766e]">
                {installmentsCount}x de {formatCentsBRL(installmentCents)}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-[#152221]">3. Ditado ou resumo da avaliação (IA)</h2>
          <button
            type="button"
            onClick={toggleDictation}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full cursor-pointer transition ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-[#e6f4f2] text-[#0f766e] hover:bg-[#d2ece7]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {listening ? 'Parar gravação' : 'Ditar pelo microfone'}
          </button>
        </div>

        <textarea
          rows={3}
          className="input text-sm"
          value={rawDictation}
          onChange={(e) => setRawDictation(e.target.value)}
          placeholder="Ex.: Paciente quer fechar o elemento 14 que está ausente há 1 ano e clarear para o casamento da filha em 3 meses. Ficou preocupada com dor..."
        />

        <button
          type="button"
          disabled={generating}
          onClick={generateWithAI}
          className="btn-primary text-sm"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'Escrevendo proposta com IA...' : 'Gerar apresentação com IA'}
        </button>

        {(title || aiSummary) && (
          <div className="space-y-3 pt-4 border-t border-[#efede7]">
            {aiSource && (
              <p className="text-[11px] font-semibold text-[#0f766e] uppercase tracking-wider">
                Gerado via {aiSource === 'deepseek' ? 'DeepSeek IA' : 'Modelo Inteligente'} (você pode editar livremente)
              </p>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5d6a68] mb-1">Título do plano</label>
              <input className="input text-sm" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5d6a68] mb-1">Resumo acolhedor</label>
              <textarea
                rows={3}
                className="input text-sm"
                value={aiSummary}
                onChange={(e) => setAiSummary(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5d6a68] mb-1">Por que não adiar</label>
              <textarea
                rows={2}
                className="input text-sm"
                value={aiRiskOfDelay}
                onChange={(e) => setAiRiskOfDelay(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5d6a68] mb-1">Observações de pagamento</label>
              <input
                className="input text-sm"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-3 pb-6">
        <Link href="/app/propostas" className="btn-secondary">
          Cancelar
        </Link>
        <button type="button" disabled={saving} onClick={saveProposal} className="btn-primary px-6">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          Criar link e enviar no WhatsApp
        </button>
      </div>
    </div>
  );
}
