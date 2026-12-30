'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { formatCentsBRL } from '@/lib/validators';

interface Procedure {
  id: string;
  name: string;
  category: string | null;
  defaultPriceCents: number;
  recallDays: number;
  patientFriendlyDesc: string | null;
}

export default function ProcedimentosPage() {
  const [items, setItems] = useState<Procedure[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    category: '',
    priceReais: '',
    recallDays: '180',
    patientFriendlyDesc: '',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/procedures');
      const data = await res.json();
      if (data.ok) setItems(data.items);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const priceNum = Number(form.priceReais.replace(/\./g, '').replace(',', '.'));
    const res = await fetch('/api/procedures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        category: form.category || null,
        defaultPriceCents: Number.isFinite(priceNum) ? Math.round(priceNum * 100) : 0,
        recallDays: Number(form.recallDays) || 180,
        patientFriendlyDesc: form.patientFriendlyDesc || null,
      }),
    });
    if (res.ok) {
      setForm({ name: '', category: '', priceReais: '', recallDays: '180', patientFriendlyDesc: '' });
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#152221]">Catálogo de Procedimentos</h1>
        <p className="text-sm text-[#5d6a68]">Seus procedimentos e valores base para montar propostas em segundos.</p>
      </div>

      <form onSubmit={handleCreate} className="card p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            className="input text-sm sm:col-span-2"
            placeholder="Nome do procedimento"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="input text-sm"
            placeholder="Valor R$ (ex.: 1500,00)"
            value={form.priceReais}
            onChange={(e) => setForm({ ...form, priceReais: e.target.value })}
          />
          <input
            type="number"
            className="input text-sm"
            placeholder="Retorno (dias)"
            value={form.recallDays}
            onChange={(e) => setForm({ ...form, recallDays: e.target.value })}
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            className="input text-sm flex-1"
            placeholder="Descrição simples para o paciente (opcional)"
            value={form.patientFriendlyDesc}
            onChange={(e) => setForm({ ...form, patientFriendlyDesc: e.target.value })}
          />
          <button type="submit" className="btn-primary text-sm">
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((p) => (
            <div key={p.id} className="card p-5 flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-[#152221]">{p.name}</p>
                {p.category && <p className="text-[11px] uppercase tracking-wider text-[#0f766e] font-semibold">{p.category}</p>}
                {p.patientFriendlyDesc && <p className="text-xs text-[#5d6a68] mt-1">{p.patientFriendlyDesc}</p>}
                <p className="text-sm font-bold text-[#152221] mt-2">
                  {formatCentsBRL(p.defaultPriceCents)}
                  <span className="text-xs font-normal text-[#5d6a68]"> • retorno {p.recallDays} dias</span>
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/procedures/${p.id}`, { method: 'DELETE' });
                  load();
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
