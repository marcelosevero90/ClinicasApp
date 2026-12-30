import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth';
import { AppShell } from '@/components/AppShell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect('/login');
  }

  return (
    <AppShell
      user={{
        name: ctx.user.name,
        email: ctx.user.email,
        isSuperAdmin: ctx.user.isSuperAdmin,
        clinicName: ctx.activeClinic.name,
        planName: ctx.subscription?.planName ?? 'Sem plano',
        trialDaysRemaining: ctx.trialDaysRemaining,
        isReadOnly: ctx.isReadOnly,
      }}
    >
      {children}
    </AppShell>
  );
}
