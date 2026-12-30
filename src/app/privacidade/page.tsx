import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { SUPPORT_EMAIL } from '@/lib/support';

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-[#f7f6f2] pb-16">
      <header className="bg-white border-b border-[#e5e2d9]">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link href="/" className="btn-secondary text-sm py-2 px-3">
            <ArrowLeft className="w-4 h-4" /> Início
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 pt-10">
        <div className="card p-6 sm:p-10 space-y-5 text-sm leading-relaxed text-[#344341]">
          <div className="flex items-center gap-2 text-[#0f766e] font-semibold">
            <ShieldCheck className="w-5 h-5" /> Conformidade LGPD
          </div>
          <h1 className="text-3xl font-extrabold text-[#152221]">Política de Privacidade e Termos de Uso</h1>
          <p>
            O <strong>ClínicaVende</strong> (uma solução da <strong>FMS Sistemas</strong>) adota boas práticas de segurança e isolamento de dados por clínica (`clinic_id`), em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
          </p>
          <h2 className="text-lg font-bold text-[#152221]">1. Papel das partes</h2>
          <p>
            Cada clínica cadastrada atua como <strong>Controladora</strong> dos dados de seus pacientes; o ClínicaVende atua como <strong>Operador</strong>, processando informações estritamente para gerar propostas, acompanhamentos e avaliações solicitados pela clínica.
          </p>
          <h2 className="text-lg font-bold text-[#152221]">2. Segurança e Criptografia</h2>
          <p>
            Senhas são armazenadas com hash `scrypt` e salt individual. Chaves de integração de IA são criptografadas com `AES-256-GCM`. A clínica pode exportar seus dados a qualquer momento em <em>Configurações → Exportar dados LGPD</em>.
          </p>
          <h2 className="text-lg font-bold text-[#152221]">3. Ética em Saúde (CRO / CFM)</h2>
          <p>
            As mensagens geradas por IA possuem caráter informativo e consultivo, evitando promessas de resultado garantido e não substituindo a avaliação clínica presencial.
          </p>
          <h2 className="text-lg font-bold text-[#152221]">4. Contato do Encarregado (DPO)</h2>
          <p>
            Para solicitações relacionadas a dados pessoais, entre em contato pelo e-mail <strong>{SUPPORT_EMAIL}</strong>.
          </p>
        </div>
      </main>
    </div>
  );
}
