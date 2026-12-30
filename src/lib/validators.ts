export function onlyDigits(value: string | null | undefined): string {
  return String(value ?? '').replace(/\D/g, '');
}

export function formatBRL(reais: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(reais) ? reais : 0);
}

export function formatCentsBRL(cents: number | null | undefined): string {
  return formatBRL(Number(cents ?? 0) / 100);
}

export function formatDateBR(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateTimeBR(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatPhoneBR(raw: string | null | undefined): string {
  const d = onlyDigits(raw).replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return raw ? String(raw) : '—';
}

export function segmentLabel(segment: string | null | undefined): string {
  switch (segment) {
    case 'odontologia':
      return 'Odontologia';
    case 'medica':
      return 'Clínica Médica';
    case 'estetica':
      return 'Estética & Harmonização';
    case 'hibrida':
      return 'Odonto & Médica';
    default:
      return 'Saúde';
  }
}

export function proposalStatusMeta(status: string): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'approved':
      return { label: 'Aprovada', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'viewed':
      return { label: 'Visualizada', className: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 'sent':
      return { label: 'Enviada', className: 'bg-sky-50 text-sky-800 border-sky-200' };
    case 'lost':
      return { label: 'Não fechou', className: 'bg-rose-50 text-rose-800 border-rose-200' };
    case 'expired':
      return { label: 'Expirada', className: 'bg-stone-100 text-stone-700 border-stone-200' };
    default:
      return { label: 'Rascunho', className: 'bg-stone-100 text-stone-700 border-stone-200' };
  }
}

export function getMonthStartUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
}

export function getBrDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getBaseUrl(req?: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  if (envUrl) return envUrl;
  if (req) {
    const origin = req.headers.get('origin')?.replace(/\/$/, '');
    if (origin) return origin;
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    if (host) return `${proto}://${host}`;
  }
  return 'http://localhost:3020';
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
