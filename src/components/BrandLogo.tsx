import { Sparkles } from 'lucide-react';

export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconBox =
    size === 'lg' ? 'w-11 h-11 rounded-2xl' : size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-9 h-9 rounded-xl';
  const textClass =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconBox} bg-[#0f766e] text-white inline-flex items-center justify-center shadow-xs shrink-0`}
      >
        <Sparkles className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </span>
      <span className={`${textClass} font-bold tracking-tight text-[#152221]`}>
        Clínica<span className="text-[#0f766e]">Vende</span>
      </span>
    </span>
  );
}
