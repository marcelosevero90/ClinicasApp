'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { FmsBrandBadge } from '@/components/FmsBrandBadge';

export default function CadastroPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    clinicName: '',
    segment: 'odontologia',
    whatsapp: '',
    city: '',
    uf: '',
    acceptLgpd: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao criar conta.');
        return;
      }
      window.location.href = '/app';
    } catch {
      setError('Erro de conexão.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f6f2] flex flex-col items-center justify-center p-4 py-10">
      <div className="card w-full max-w-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <Link href="/">
            <BrandLogo size="lg" />
          </Link>
          <p className="text-sm text-[#5d6a68]">
            Comece seus <strong>14 dias grátis</strong> com todos os recursos liberados
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Nome da clínica ou consultório</label>
              <input
                required
                className="input"
                value={form.clinicName}
                onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                placeholder="Ex.: Clínica OdontoSorriso"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Segmento principal</label>
              <select
                className="input"
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value })}
              >
                <option value="odontologia">Odontologia</option>
                <option value="medica">Clínica Médica</option>
                <option value="estetica">Estética / Harmonização</option>
                <option value="hibrida">Odonto & Médica</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">WhatsApp da clínica</label>
              <input
                className="input"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="(49) 99999-9999"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Seu nome</label>
              <input
                required
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr(a). Ana Paula"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cidade</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Chapecó"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">UF</label>
              <input
                maxLength={2}
                className="input uppercase"
                value={form.uf}
                onChange={(e) => setForm({ ...form, uf: e.target.value })}
                placeholder="SC"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">E-mail de acesso</label>
              <input
                type="email"
                required
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="voce@suaclinica.com.br"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Crie uma senha</label>
              <input
                type="password"
                required
                minLength={6}
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#5d6a68] cursor-pointer">
            <input
              type="checkbox"
              checked={form.acceptLgpd}
              onChange={(e) => setForm({ ...form, acceptLgpd: e.target.checked })}
              className="mt-0.5"
            />
            <span>
              Concordo com os Termos de Uso e a{' '}
              <Link href="/privacidade" className="text-[#0f766e] underline">
                Política de Privacidade (LGPD)
              </Link>
              .
            </span>
          </label>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar minha clínica grátis'}
          </button>
        </form>

        <p className="text-center text-sm text-[#5d6a68]">
          Já tem conta?{' '}
          <Link href="/login" className="font-semibold text-[#0f766e] hover:underline">
            Entrar
          </Link>
        </p>

        <div className="flex justify-center pt-2 border-t border-[#efede7]">
          <FmsBrandBadge />
        </div>
      </div>
    </div>
  );
}
