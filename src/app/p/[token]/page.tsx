'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { ProposalPublicView, type PublicProposalViewData } from '@/components/ProposalPublicView';

export default function PublicProposalPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<PublicProposalViewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.token) return;
    fetch(`/api/public/proposals/${params.token}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Proposta não encontrada.');
        setData(j.proposal);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erro ao carregar proposta.'));
  }, [params?.token]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f6f2] p-6">
        <div className="card p-8 max-w-md text-center space-y-2">
          <h1 className="text-xl font-bold text-[#152221]">Link indisponível</h1>
          <p className="text-sm text-[#5d6a68]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f6f2]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0f766e]" />
      </div>
    );
  }

  return <ProposalPublicView data={data} publicToken={params.token} />;
}
