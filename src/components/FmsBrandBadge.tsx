import { ExternalLink } from 'lucide-react';
import { FMS_SITE_LABEL, FMS_SITE_URL } from '@/lib/support';

export function FmsBrandBadge({ variant = 'compact' }: { variant?: 'footer' | 'compact' }) {
  if (variant === 'footer') {
    return (
      <a
        href={FMS_SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-3.5 bg-white border border-[#e5e2d9] rounded-xl px-4 py-2.5 shadow-2xs hover:border-[#0f766e] transition-colors group"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/fms-sistemas-logo.jpg"
          alt="FMS Sistemas"
          className="h-9 w-auto object-contain shrink-0"
        />
        <div className="border-l border-[#e5e2d9] pl-3.5 leading-tight text-left">
          <span className="block text-[11px] font-medium text-[#5d6a68]">
            Uma solução da FMS Sistemas
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#152221] group-hover:text-[#0f766e] transition-colors">
            {FMS_SITE_LABEL}
            <ExternalLink className="w-3 h-3 opacity-70" />
          </span>
        </div>
      </a>
    );
  }

  return (
    <a
      href={FMS_SITE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 text-xs text-[#5d6a68] hover:text-[#0f766e] transition-colors group"
    >
      <span>Por</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/fms-sistemas-logo.jpg"
        alt="FMS Sistemas"
        className="h-5 w-auto object-contain shrink-0 rounded-sm bg-white px-0.5"
      />
      <span className="inline-flex items-center gap-1 font-medium group-hover:underline">
        {FMS_SITE_LABEL}
        <ExternalLink className="w-3 h-3 opacity-70" />
      </span>
    </a>
  );
}
