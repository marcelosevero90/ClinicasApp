'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  RefreshCw,
  MessageSquareHeart,
  Star,
  Users,
  Stethoscope,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
  CreditCard,
  Plus,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FmsBrandBadge } from './FmsBrandBadge';
import { FmsEcosystemPromo } from './FmsEcosystemPromo';

export interface AppShellUser {
  name: string;
  email: string;
  isSuperAdmin: boolean;
  clinicName: string;
  planName: string;
  trialDaysRemaining: number | null;
  isReadOnly: boolean;
}

const NAV_ITEMS = [
  { href: '/app', label: 'Visão Geral', icon: LayoutDashboard },
  { href: '/app/propostas', label: 'Propostas', icon: FileText },
  { href: '/app/recuperacao', label: 'Recuperação', icon: RefreshCw },
  { href: '/app/copiloto', label: 'Copiloto IA', icon: MessageSquareHeart },
  { href: '/app/avaliacoes', label: 'Avaliações Google', icon: Star },
  { href: '/app/pacientes', label: 'Pacientes', icon: Users },
  { href: '/app/procedimentos', label: 'Procedimentos', icon: Stethoscope },
  { href: '/app/configuracoes', label: 'Configurações', icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: AppShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-[#e5e2d9]">
        <Link href="/app" onClick={() => setOpen(false)}>
          <BrandLogo size="md" />
        </Link>
        <p className="text-xs font-medium text-[#5d6a68] mt-2 truncate">{user.clinicName}</p>
      </div>

      <div className="p-3">
        <Link
          href="/app/propostas/nova"
          onClick={() => setOpen(false)}
          className="btn-primary w-full text-sm py-2.5"
        >
          <Plus className="w-4 h-4" /> Nova proposta IA
        </Link>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/app'
              ? pathname === '/app'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-[#e6f4f2] text-[#0f766e]'
                  : 'text-[#42504e] hover:bg-[#f2f0e9]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user.isSuperAdmin && (
          <Link
            href="/admin"
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition mt-3 border-t border-[#efede7] pt-3 ${
              pathname.startsWith('/admin')
                ? 'bg-[#e6f4f2] text-[#0f766e]'
                : 'text-[#42504e] hover:bg-[#f2f0e9]'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>Painel Admin</span>
          </Link>
        )}
      </nav>

      <div className="p-3 border-t border-[#e5e2d9] space-y-2">
        <FmsEcosystemPromo variant="sidebar" />

        <Link
          href="/planos"
          className="block rounded-xl bg-[#f7f6f2] border border-[#e5e2d9] p-3 hover:border-[#0f766e] transition"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#152221]">
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#0f766e]" />
              {user.planName}
            </span>
          </div>
          <p className="text-[11px] text-[#5d6a68] mt-1">
            {user.isReadOnly
              ? 'Assinatura expirada — clique para ativar'
              : user.trialDaysRemaining !== null
              ? `Teste grátis: ${user.trialDaysRemaining} dia(s)`
              : 'Plano ativo — gerenciar'}
          </p>
        </Link>

        <div className="flex items-center justify-between px-1">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#152221] truncate">{user.name}</p>
            <p className="text-[11px] text-[#5d6a68] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sair"
            className="p-2 rounded-lg text-[#5d6a68] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-1 flex justify-center">
          <FmsBrandBadge />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f6f2] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-[#e5e2d9] flex-col sticky top-0 h-screen shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl flex flex-col">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[#f2f0e9]"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#e5e2d9] h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-[#f2f0e9]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo size="sm" />
          <Link href="/app/propostas/nova" className="p-2 rounded-lg bg-[#0f766e] text-white">
            <Plus className="w-4 h-4" />
          </Link>
        </header>

        {user.isReadOnly && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-900">
            Seu período de teste ou assinatura expirou.{' '}
            <Link href="/planos" className="font-bold underline">
              Ative um plano via Mercado Pago
            </Link>{' '}
            para continuar criando propostas e usando a IA.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
