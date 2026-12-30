import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth';
import { resolveDeepSeekConfig } from '@/lib/ai/deepseek';

export async function POST() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const cfg = await resolveDeepSeekConfig();
  if (!cfg.apiKey) {
    return NextResponse.json(
      { ok: false, error: 'Nenhuma chave DeepSeek configurada (nem no painel nem no ambiente).' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: 'user', content: 'Responda apenas: OK ClínicaVende' }],
        max_tokens: 15,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `HTTP ${res.status}: ${await res.text()}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const reply = String(data?.choices?.[0]?.message?.content ?? '').trim();
    return NextResponse.json({ ok: true, model: cfg.model, reply });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao conectar na DeepSeek.' },
      { status: 502 }
    );
  }
}
