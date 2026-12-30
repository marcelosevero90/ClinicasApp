'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Eye,
  Copy,
  Check,
  MessageCircle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { formatCentsBRL, formatDateBR, proposalStatusMeta } from '@/lib/validators';

interface ProposalRow {
  id: string;
  title: string;
  status: string;
  finalCents: number;
  installmentsCount: number;
  viewCount: number;
  patientName: string;
  professionalName: string | null;
  publicUrl: string;
  whatsappShareUrl: string;
  createdAt: string;
}

export default function PropostasPage() {
  const [items, setItems] = useState<ProposalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/proposals');
      const data = await res.json();
      if (data.ok) setItems(data.items);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/proposals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    load();
  }

  const visible = filter === 'all' ? items : items.filter((i) => i.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#152221]">Propostas Interativas</h1>
          <p className="text-sm text-[#5d6a68]">Acompanhe envios, aberturas e aprovações dos seus pacientes.</p>
        </div>
        <Link href="/app/propostas/nova" className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> Nova proposta com IA
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'Todas'],
          ['sent', 'Enviadas'],
          ['viewed', 'Visualizadas'],
          ['approved', 'Aprovadas'],
          ['lost', 'Não fechou'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border transition ${
              filter === key
                ? 'bg-[#0f766e] text-white border-[#0f766e]'
                : 'bg-white text-[#4a5755] border-[#e5e2d9] hover:border-[#0f766e]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-8 text-center text-sm text-[#5d6a68]">
          Nenhuma proposta encontrada neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((p) => {
            const meta = proposalStatusMeta(p.status);
            return (
              <div key={p.id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#152221]">{p.patientName}</span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${meta.className}`}>
                      {meta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5d6a68] bg-[#f7f6f2] px-2 py-0.5 rounded-full">
                      <Eye className="w-3 h-3" /> {p.viewCount} view(s)
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#344341] truncate">{p.title}</p>
                  <p className="text-xs text-[#5d6a68]">
                    {formatCentsBRL(p.finalCents)}
                    {p.installmentsCount > 1 ? ` (até ${p.installmentsCount}x)` : ''} • Criada em {formatDateBR(p.createdAt)}
                    {p.professionalName ? ` • ${p.professionalName}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(p.publicUrl);
                      setCopiedId(p.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="btn-secondary text-xs py-2 px-3"
                  >
                    {copiedId === p.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === p.id ? 'Copiado' : 'Link'}
                  </button>
                  <a
                    href={p.publicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary text-xs py-2 px-3"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Abrir
                  </a>
                  <a
                    href={p.whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp text-xs py-2 px-3"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                  {p.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(p.id, 'approved')}
                      title="Marcar como aprovada"
                      className="p-2 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {p.status !== 'lost' && p.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(p.id, 'lost')}
                      title="Marcar como não fechou"
                      className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
