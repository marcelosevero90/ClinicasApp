'use client';

import { useEffect, useState } from 'react';
import { Save, Download, Loader2, Plus, Trash2 } from 'lucide-react';

interface Professional {
  id: string;
  name: string;
  specialty: string | null;
  councilNumber: string | null;
}

export default function ConfiguracoesPage() {
  const [clinic, setClinic] = useState({
    name: '',
    segment: 'odontologia',
    cnpj: '',
    councilReg: '',
    whatsapp: '',
    city: '',
    uf: '',
    address: '',
    googleReviewUrl: '',
    brandColor: '#0f766e',
    autoBotEnabled: true,
    followupD2Enabled: true,
    followupD5Enabled: true,
    followupD15Enabled: true,
    recallEnabled: true,
    recallDaysDefault: 180,
  });
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [newProf, setNewProf] = useState({ name: '', specialty: '', councilNumber: '' });
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  async function load() {
    const [cRes, pRes] = await Promise.all([
      fetch('/api/clinics/current').then((r) => r.json()),
      fetch('/api/professionals').then((r) => r.json()),
    ]);
    if (cRes.ok && cRes.clinic) {
      const c = cRes.clinic;
      setClinic({
        name: c.name || '',
        segment: c.segment || 'odontologia',
        cnpj: c.cnpj || '',
        councilReg: c.councilReg || '',
        whatsapp: c.whatsapp || '',
        city: c.city || '',
        uf: c.uf || '',
        address: c.address || '',
        googleReviewUrl: c.googleReviewUrl || '',
        brandColor: c.brandColor || '#0f766e',
        autoBotEnabled: Boolean(c.autoBotEnabled),
        followupD2Enabled: Boolean(c.followupD2Enabled),
        followupD5Enabled: Boolean(c.followupD5Enabled),
        followupD15Enabled: Boolean(c.followupD15Enabled),
        recallEnabled: Boolean(c.recallEnabled),
        recallDaysDefault: Number(c.recallDaysDefault || 180),
      });
    }
    if (pRes.ok) setProfessionals(pRes.items);
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    try {
      const res = await fetch('/api/clinics/current', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clinic),
      });
      if (res.ok) {
        setSavedOk(true);
        setTimeout(() => setSavedOk(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  }

  async function addProf(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/professionals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProf),
    });
    if (res.ok) {
      setNewProf({ name: '', specialty: '', councilNumber: '' });
      load();
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#152221]">Configurações da Clínica</h1>
        <p className="text-sm text-[#5d6a68]">Personalize sua marca nas propostas, link do Google, equipe e automação do Robô WhatsApp.</p>
      </div>

      <form onSubmit={save} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Nome da clínica</label>
            <input className="input text-sm" value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Segmento</label>
            <select className="input text-sm" value={clinic.segment} onChange={(e) => setClinic({ ...clinic, segment: e.target.value })}>
              <option value="odontologia">Odontologia</option>
              <option value="medica">Clínica Médica</option>
              <option value="estetica">Estética / Harmonização</option>
              <option value="hibrida">Odonto & Médica</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">WhatsApp comercial</label>
            <input className="input text-sm" value={clinic.whatsapp} onChange={(e) => setClinic({ ...clinic, whatsapp: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Registro CRO / CRM</label>
            <input className="input text-sm" value={clinic.councilReg} onChange={(e) => setClinic({ ...clinic, councilReg: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Cor da marca nas propostas</label>
            <input type="color" className="h-10 w-24 rounded-lg border border-[#d9d5cb] cursor-pointer" value={clinic.brandColor} onChange={(e) => setClinic({ ...clinic, brandColor: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#5d6a68] mb-1">Link de avaliação do Google Meu Negócio</label>
            <input
              className="input text-sm"
              placeholder="https://g.page/r/..."
              value={clinic.googleReviewUrl}
              onChange={(e) => setClinic({ ...clinic, googleReviewUrl: e.target.value })}
            />
          </div>
        </div>

        <div className="border-t border-[#efede7] pt-4 space-y-2.5">
          <h2 className="font-bold text-sm text-[#152221]">Automação de Follow-up & Robô WhatsApp</h2>
          {[
            ['autoBotEnabled', 'Ativar fila automática para o Robô WhatsApp'],
            ['followupD2Enabled', 'Follow-up D+2 (após envio da proposta)'],
            ['followupD5Enabled', 'Follow-up D+5 (dúvidas e condições)'],
            ['followupD15Enabled', 'Follow-up D+15 (encerramento cordial)'],
            ['recallEnabled', 'Lembretes periódicos de retorno (Recall)'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2.5 text-sm text-[#344341] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(clinic[key as keyof typeof clinic])}
                onChange={(e) => setClinic({ ...clinic, [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="btn-primary text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar configurações
          </button>
          {savedOk && <span className="text-sm font-semibold text-emerald-700">Salvo com sucesso!</span>}
        </div>
      </form>

      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-[#152221]">Profissionais da clínica</h2>
        <form onSubmit={addProf} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input required className="input text-sm" placeholder="Nome (ex.: Dra. Ana)" value={newProf.name} onChange={(e) => setNewProf({ ...newProf, name: e.target.value })} />
          <input className="input text-sm" placeholder="Especialidade" value={newProf.specialty} onChange={(e) => setNewProf({ ...newProf, specialty: e.target.value })} />
          <input className="input text-sm" placeholder="CRO/CRM" value={newProf.councilNumber} onChange={(e) => setNewProf({ ...newProf, councilNumber: e.target.value })} />
          <button type="submit" className="btn-secondary text-sm">
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </form>
        <div className="divide-y divide-[#efede7]">
          {professionals.map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-[#152221]">{p.name}</span>
                <span className="text-xs text-[#5d6a68] ml-2">
                  {[p.specialty, p.councilNumber].filter(Boolean).join(' • ')}
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/professionals/${p.id}`, { method: 'DELETE' });
                  load();
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-[#152221]">Central LGPD</h2>
          <p className="text-xs text-[#5d6a68]">Baixe uma cópia completa dos dados da sua clínica em JSON.</p>
        </div>
        <a href="/api/lgpd/export" className="btn-secondary text-sm">
          <Download className="w-4 h-4" /> Exportar dados LGPD
        </a>
      </section>
    </div>
  );
}
