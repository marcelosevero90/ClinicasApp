import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ClínicaVende — Propostas com IA e Recuperação de Pacientes',
  description:
    'Aumente o fechamento de avaliações na sua clínica odontológica, médica ou de estética com propostas interativas por IA, follow-up no WhatsApp e avaliações Google.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
