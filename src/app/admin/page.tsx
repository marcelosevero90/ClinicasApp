'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  Bot,
  Sparkles,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatCentsBRL, formatDateTimeBR } from '@/lib/validators';

interface OverviewData {
  metrics: {
    totalClinics: number;
    totalUsers: number;
    totalProposals: number;
    totalApprovedCents: number;
    totalPaidCents: number;
    activePaidSubs: number;
    trialSubs: number;
  };
  clinics: Array<{
    id: string;
    name: string;
    segment: string;
    planName: string;
    subscriptionStatus: string;
    proposalsCount: number;
    approvedCents: number;
    blockedAt: string | null;
  }>;
  payments: Array<{
    id: string;
    clinicName: string;
    planName: string;
    amountCents: number;
    status: string;
    createdAt: string;
  }>;
  settings: {
    aiEnabled: boolean;
    deepseekModel: string;
    hasDeepseekKey: boolean;
    keySource: string;
    whatsappConnected: boolean;
    notifyWhatsappNumber: string | null;
    whatsappConnectedAt: string | null;
  };
}

export default function AdminPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deepseekKey, setDeepseekKey] = useState('');
  const [model, setModel] = useState('deepseek-chat');
  const [aiEnabled, setAiEnabled] = useState(true);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch('/api/admin/overview');
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Acesso restrito.');
      return;
    }
    setData(json);
    setModel(json.settings.deepseekModel);
    setAiEnabled(json.settings.aiEnabled);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deepseekApiKey: deepseekKey.trim() || undefined,
          deepseekModel: model,
          aiEnabled,
        }),
      });
      if (res.ok) {
        setDeepseekKey('');
        setTestResult('Configurações salvas!');
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function testAi() {
    setTestResult('Testando...');
    const res = await fetch('/api/admin/ai-test', { method: 'POST' });
    const json = await res.json();
    setTestResult(json.ok ? `OK (${json.model}): ${json.reply}` : `Erro: ${json.error}`);
  }

  async function toggleBlock(id: string, blocked: boolean) {
    await fetch(`/api/admin/clinics/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked }),
    });
    load();
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f7f6f2] flex items-center justify-center p-4">
        <div className="card p-8 max-w-md text-center space-y-3">
          <h1 className="text-xl font-bold text-[#152221]">Acesso restrito</h1>
          <p className="text-sm text-[#5d6a68]">{error}</p>
          <Link href="/app" className="btn-primary text-sm">Voltar ao app</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#f7f6f2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0f766e]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f6f2] p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-7 h-7 text-[#0f766e]" />
            <div>
              <h1 className="text-2xl font-extrabold text-[#152221]">Painel Super Admin — ClínicaVende</h1>
              <p className="text-xs text-[#5d6a68]">Clínicas, receita Mercado Pago, IA DeepSeek e Robô WhatsApp.</p>
            </div>
          </div>
          <Link href="/app" className="btn-secondary text-sm">
            <ArrowLeft className="w-4 h-4" /> Voltar ao painel
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4">
            <p className="text-xs text-[#5d6a68] font-semibold">Clínicas</p>
            <p className="text-2xl font-extrabold mt-1">{data.metrics.totalClinics}</p>
            <p className="text-xs text-[#5d6a68]">{data.metrics.activePaidSubs} paga(s) • {data.metrics.trialSubs} trial</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[#5d6a68] font-semibold">Receita SaaS paga</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatCentsBRL(data.metrics.totalPaidCents)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[#5d6a68] font-semibold">Vendas geradas nas clínicas</p>
            <p className="text-2xl font-extrabold text-[#0f766e] mt-1">{formatCentsBRL(data.metrics.totalApprovedCents)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[#5d6a68] font-semibold flex items-center gap-1.5">
              <Bot className="w-4 h-4" /> Robô WhatsApp
            </p>
            <p className={`text-lg font-extrabold mt-1 inline-flex items-center gap-1.5 ${data.settings.whatsappConnected ? 'text-emerald-700' : 'text-rose-700'}`}>
              {data.settings.whatsappConnected ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              {data.settings.whatsappConnected ? 'Conectado' : 'Offline'}
            </p>
            <p className="text-[11px] text-[#5d6a68]">
              {data.settings.notifyWhatsappNumber || 'Aguardando heartbeat (porta 4547)'}
            </p>
          </div>
        </div>

        <form onSubmit={saveSettings} className="card p-6 space-y-4">
          <h2 className="font-bold text-[#152221] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0f766e]" /> Motor de IA (DeepSeek)
          </h2>
          <p className="text-xs text-[#5d6a68]">
            Status atual da chave: <strong>{data.settings.hasDeepseekKey ? `Ativa (${data.settings.keySource})` : 'Não configurada (usando fallback)'}</strong>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              className="input text-sm sm:col-span-2"
              placeholder="Nova chave DeepSeek (deixe vazio para manter atual)"
              value={deepseekKey}
              onChange={(e) => setDeepseekKey(e.target.value)}
            />
            <input
              className="input text-sm"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="deepseek-chat"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} />
              IA habilitada
            </label>
            <button type="submit" disabled={saving} className="btn-primary text-xs">
              Salvar chave/modelo
            </button>
            <button type="button" onClick={testAi} className="btn-secondary text-xs">
              Testar conexão DeepSeek
            </button>
            {testResult && <span className="text-xs font-medium text-[#0f766e]">{testResult}</span>}
          </div>
        </form>

        <section className="card overflow-x-auto">
          <div className="p-4 border-b border-[#efede7]">
            <h2 className="font-bold text-[#152221]">Clínicas cadastradas</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[#f7f6f2] text-left text-xs uppercase text-[#5d6a68]">
              <tr>
                <th className="px-4 py-3">Clínica</th>
                <th className="px-4 py-3">Segmento</th>
                <th className="px-4 py-3">Plano</th>
                <th className="px-4 py-3">Propostas</th>
                <th className="px-4 py-3">Aprovado</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efede7]">
              {data.clinics.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold">{c.name}</td>
                  <td className="px-4 py-3 text-xs">{c.segment}</td>
                  <td className="px-4 py-3 text-xs">{c.planName} ({c.subscriptionStatus})</td>
                  <td className="px-4 py-3">{c.proposalsCount}</td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{formatCentsBRL(c.approvedCents)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleBlock(c.id, !c.blockedAt)}
                      className="btn-secondary text-xs py-1 px-2.5"
                    >
                      {c.blockedAt ? 'Desbloquear' : 'Bloquear'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card overflow-x-auto">
          <div className="p-4 border-b border-[#efede7]">
            <h2 className="font-bold text-[#152221]">Últimos pagamentos (Mercado Pago)</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[#f7f6f2] text-left text-xs uppercase text-[#5d6a68]">
              <tr>
                <th className="px-4 py-3">Clínica</th>
                <th className="px-4 py-3">Plano</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efede7]">
              {data.payments.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-[#5d6a68]">Sem pagamentos registrados.</td></tr>
              ) : (
                data.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-medium">{p.clinicName}</td>
                    <td className="px-4 py-2.5 text-xs">{p.planName}</td>
                    <td className="px-4 py-2.5 font-semibold">{formatCentsBRL(p.amountCents)}</td>
                    <td className="px-4 py-2.5 text-xs uppercase">{p.status}</td>
                    <td className="px-4 py-2.5 text-xs text-[#5d6a68]">{formatDateTimeBR(p.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
