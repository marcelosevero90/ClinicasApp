'use client';

import { useEffect, useState } from 'react';
import { Plus, Upload, Trash2, Loader2, Search } from 'lucide-react';
import { formatDateBR, formatPhoneBR } from '@/lib/validators';

interface Patient {
  id: string;
  name: string;
  whatsapp: string;
  email: string | null;
  recallDueAt: string | null;
  recallProcedure: string | null;
}

export default function PacientesPage() {
  const [items, setItems] = useState<Patient[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', whatsapp: '', email: '', recallProcedure: '', recallDueAt: '' });
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  async function load(search = '') {
    setLoading(true);
    try {
      const res = await fetch(`/api/patients${search ? `?q=${encodeURIComponent(search)}` : ''}`);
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
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setForm({ name: '', whatsapp: '', email: '', recallProcedure: '', recallDueAt: '' });
      load(q);
    } else {
      alert(data.error || 'Erro ao cadastrar.');
    }
  }

  async function handleImport() {
    const res = await fetch('/api/patients/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawText: importText }),
    });
    const data = await res.json();
    if (res.ok) {
      alert(`${data.imported} paciente(s) importado(s) para retorno!`);
      setImportText('');
      setShowImport(false);
      load(q);
    } else {
      alert(data.error || 'Erro na importação.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#152221]">Pacientes & Retornos</h1>
          <p className="text-sm text-[#5d6a68]">Cadastre pacientes ou cole uma lista rápida para ativar lembretes de retorno.</p>
        </div>
        <button type="button" onClick={() => setShowImport(!showImport)} className="btn-secondary text-sm">
          <Upload className="w-4 h-4" /> Importar lista rápida
        </button>
      </div>

      {showImport && (
        <div className="card p-5 space-y-3 border-[#0f766e]">
          <p className="text-sm font-bold text-[#152221]">Cole 1 paciente por linha: Nome;WhatsApp;Procedimento</p>
          <textarea
            rows={4}
            className="input text-xs font-mono"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={'Maria Silva;49999991111;Limpeza 6 meses\nJoão Souza;49988882222;Revisão de Implante'}
          />
          <button type="button" onClick={handleImport} className="btn-primary text-sm">
            Importar agora
          </button>
        </div>
      )}

      <form onSubmit={handleCreate} className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-[#5d6a68] mb-1">Nome</label>
          <input required className="input text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome do paciente" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5d6a68] mb-1">WhatsApp</label>
          <input required className="input text-sm" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="49999999999" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5d6a68] mb-1">Retorno de</label>
          <input className="input text-sm" value={form.recallProcedure} onChange={(e) => setForm({ ...form, recallProcedure: e.target.value })} placeholder="Limpeza / Botox" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5d6a68] mb-1">Data retorno</label>
          <input type="date" className="input text-sm" value={form.recallDueAt} onChange={(e) => setForm({ ...form, recallDueAt: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary text-sm py-2.5">
          <Plus className="w-4 h-4" /> Adicionar
        </button>
      </form>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6a7674]" />
          <input
            className="input pl-9 text-sm"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              load(e.target.value);
            }}
            placeholder="Buscar paciente..."
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f7f6f2] text-left text-xs uppercase text-[#5d6a68]">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3">Retorno</th>
                <th className="px-4 py-3">Data prevista</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efede7]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#5d6a68]">
                    Nenhum paciente cadastrado ainda.
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-[#152221]">{p.name}</td>
                    <td className="px-4 py-3 text-[#4a5755]">{formatPhoneBR(p.whatsapp)}</td>
                    <td className="px-4 py-3 text-[#4a5755]">{p.recallProcedure || '—'}</td>
                    <td className="px-4 py-3 text-[#4a5755]">{formatDateBR(p.recallDueAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm(`Remover ${p.name}?`)) return;
                          await fetch(`/api/patients/${p.id}`, { method: 'DELETE' });
                          load(q);
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
