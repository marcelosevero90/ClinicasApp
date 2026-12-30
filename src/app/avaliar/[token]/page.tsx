'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Star, Loader2, CheckCircle2, Copy, ExternalLink, Gift } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

interface ReviewInfo {
  patientName: string;
  clinicName: string;
  googleReviewUrl: string | null;
  referralCode: string | null;
  brandColor: string;
  status: string;
}

export default function PublicReviewPage() {
  const params = useParams<{ token: string }>();
  const [info, setInfo] = useState<ReviewInfo | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    isHigh: boolean;
    suggestedReview: string | null;
    googleReviewUrl: string | null;
    referralCode: string | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!params?.token) return;
    fetch(`/api/public/reviews/${params.token}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setInfo(j.review);
      });
  }, [params?.token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/reviews/${params.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });
      const j = await res.json();
      if (j.ok) setResult(j);
    } finally {
      setSubmitting(false);
    }
  }

  if (!info) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f6f2]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0f766e]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f6f2] flex flex-col items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 sm:p-8 space-y-5 text-center">
        <div className="flex justify-center">
          <BrandLogo size="sm" />
        </div>

        {!result ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0f766e]">
                {info.clinicName}
              </p>
              <h1 className="text-2xl font-bold text-[#152221] mt-1">
                Olá, {info.patientName}! Como foi seu atendimento?
              </h1>
              <p className="text-sm text-[#5d6a68] mt-1">Leva menos de 10 segundos.</p>
            </div>

            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="input text-sm"
              placeholder={
                rating >= 4
                  ? 'Quer contar em uma frase o que mais gostou? (opcional)'
                  : 'Conte o que podemos melhorar para a diretoria resolver com atenção...'
              }
            />

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar avaliação'}
            </button>
          </form>
        ) : result.isHigh ? (
          <div className="space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold text-[#152221]">Que alegria receber seu carinho!</h2>
            <p className="text-sm text-[#5d6a68]">
              Se puder compartilhar sua experiência no Google, ajuda muito outros pacientes a encontrarem a <strong>{info.clinicName}</strong>.
            </p>
            {result.suggestedReview && (
              <div className="bg-[#f7f6f2] border border-[#e5e2d9] rounded-xl p-3 text-xs text-left text-[#33413f]">
                “{result.suggestedReview}”
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(result.suggestedReview!);
                    setCopied(true);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[#0f766e] font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied ? 'Texto copiado!' : 'Copiar texto pronto'}
                </button>
              </div>
            )}
            {result.googleReviewUrl && (
              <a
                href={result.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full py-3"
              >
                Avaliar no Google <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {result.referralCode && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 inline-flex items-center gap-2 justify-center w-full">
                <Gift className="w-4 h-4 shrink-0" />
                <span>
                  Seu código de indicação: <strong>{result.referralCode}</strong>
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#0f766e] mx-auto" />
            <h2 className="text-xl font-bold text-[#152221]">Obrigado por nos avisar</h2>
            <p className="text-sm text-[#5d6a68]">
              Seu retorno foi encaminhado diretamente à diretoria da <strong>{info.clinicName}</strong> para cuidarmos disso o quanto antes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
