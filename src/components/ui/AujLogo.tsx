interface AujLogoProps {
  variant?: 'default' | 'inverse' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official AUJ Brand System 1.0 SVG Mark (exact approved geometry).
 */
export function AujLogo({ variant = 'default', size = 'md', className = '' }: AujLogoProps) {
  const outerColor = variant === 'inverse' ? '#FFFFFF' : '#153653';
  const markSize = size === 'sm' ? 'h-7 w-8' : size === 'lg' ? 'h-11 w-12' : 'h-8 w-9';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 84 72"
        className={`${markSize} shrink-0`}
        role="img"
        aria-label="AUJ logo"
      >
        <path
          d="M7 61 L38 10 Q42 3 46 10 L77 61 L60 61 L42 31 L24 61 Z"
          fill={outerColor}
        />
        <path
          d="M27 61 L47 30 L64 61 L48 61 L43 51 L37 61 Z"
          fill="#147F91"
        />
        <path
          d="M36 61 L43 49 L50 61 Z"
          fill="#C74713"
        />
      </svg>
      {variant !== 'mark' && (
        <span className="inline-flex items-baseline gap-1.5 leading-none whitespace-nowrap">
          <span
            className={`font-extrabold tracking-tight ${
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl'
            } ${variant === 'inverse' ? 'text-white' : 'text-[#153653]'}`}
          >
            AUJ
          </span>
          <span
            className={`font-bold ${
              size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base'
            } ${variant === 'inverse' ? 'text-white/85' : 'text-[#147F91]'}`}
          >
            أوج
          </span>
        </span>
      )}
    </span>
  );
}
