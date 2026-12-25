import type { ButtonHTMLAttributes, ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
  FlaskConical,
  Loader2,
} from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'outlineInverse' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-[12px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#147F91] focus-visible:outline-offset-2';
  const sizes = {
    sm: 'min-h-[38px] px-3.5 text-sm',
    md: 'min-h-[44px] px-5 text-sm md:text-[15px]',
    lg: 'min-h-[48px] px-6 text-base',
  };
  const variants = {
    primary: 'bg-[#C74713] text-white hover:bg-[#A93C10]',
    secondary: 'bg-[#153653] text-white hover:bg-[#0E2B45]',
    outline: 'bg-white text-[#153653] border border-[#153653]/30 hover:border-[#153653] hover:bg-[#F8FAFC]',
    outlineInverse: 'bg-transparent text-white border border-white/45 hover:bg-white/12 hover:border-white',
    ghost: 'bg-transparent text-[#18344E] hover:bg-[#153653]/6',
    danger: 'bg-[#B93838] text-white hover:bg-[#992B2B]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Card({
  children,
  className = '',
  padding = 'md',
  tone = 'white',
}: {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  tone?: 'white' | 'subtle' | 'navy' | 'dangerSoft';
}) {
  const pads = {
    none: '',
    sm: 'p-4',
    md: 'p-5 md:p-6',
    lg: 'p-6 md:p-8',
  };
  const tones = {
    white: 'bg-white border-[#DCE5EE]',
    subtle: 'bg-[#F8FAFC] border-[#DCE5EE]',
    navy: 'bg-[#153653] border-[#153653] text-white',
    dangerSoft: 'bg-[#FCEBEC]/30 border-[#B93838]/35',
  };
  return (
    <div
      className={`border rounded-[16px] auj-shadow-card ${tones[tone]} ${pads[padding]} ${className}`}
    >
      {children}
    </div>
  );
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'teal';

export function StatusBadge({
  tone = 'neutral',
  label,
  icon = true,
  className = '',
}: {
  tone?: BadgeTone;
  label: string;
  icon?: boolean;
  className?: string;
}) {
  const styles: Record<BadgeTone, string> = {
    success: 'bg-[#E7F5EF] text-[#16835D] border-[#16835D]/20',
    warning: 'bg-[#FFF4DC] text-[#8F5808] border-[#A96A12]/25',
    danger: 'bg-[#FCEBEC] text-[#B93838] border-[#B93838]/20',
    info: 'bg-[#EAF2FC] text-[#2463A6] border-[#2463A6]/20',
    teal: 'bg-[#E6F4F6] text-[#116978] border-[#147F91]/25',
    neutral: 'bg-[#F1F5FA] text-[#455A6E] border-[#DCE5EE]',
  };
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
      ? Clock
      : tone === 'danger'
      ? XCircle
      : tone === 'info'
      ? Info
      : AlertTriangle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border text-xs font-semibold whitespace-nowrap ${styles[tone]} ${className}`}
    >
      {icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

export function LtrText({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={`auj-ltr-isolate inline-block ${className}`}>
      {children}
    </bdi>
  );
}

export function Alert({
  tone = 'info',
  title,
  children,
  className = '',
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: 'bg-[#EAF2FC] border-[#2463A6]/25 text-[#18344E]',
    warning: 'bg-[#FFF4DC] border-[#A96A12]/30 text-[#5C3A06]',
    danger: 'bg-[#FCEBEC] border-[#B93838]/25 text-[#6F1D1D]',
    success: 'bg-[#E7F5EF] border-[#16835D]/25 text-[#0F5139]',
  };
  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'warning' ? AlertTriangle : tone === 'danger' ? XCircle : Info;
  const iconColor =
    tone === 'success' ? 'text-[#16835D]' : tone === 'warning' ? 'text-[#A96A12]' : tone === 'danger' ? 'text-[#B93838]' : 'text-[#2463A6]';

  return (
    <div
      role="status"
      className={`flex items-start gap-3 p-4 rounded-[12px] border text-sm leading-relaxed ${styles[tone]} ${className}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function DemoBanner({ label, text }: { label: string; text: string }) {
  return (
    <div className="bg-[#0E2B45] text-white/95 text-xs border-b border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-2 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#147F91]/40 text-white font-semibold shrink-0">
          <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
          {label}
        </span>
        <span className="text-white/80 leading-snug">{text}</span>
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'teal',
  label,
}: {
  value: number;
  tone?: 'teal' | 'success' | 'warning' | 'danger';
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const color =
    tone === 'success'
      ? 'bg-[#16835D]'
      : tone === 'warning'
      ? 'bg-[#A96A12]'
      : tone === 'danger'
      ? 'bg-[#B93838]'
      : 'bg-[#147F91]';

  return (
    <div className="w-full">
      <div
        className="h-2.5 w-full bg-[#DCE5EE] rounded-[999px] overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={`h-full rounded-[999px] transition-all duration-300 ${color}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-12 px-4 rounded-[16px] border border-dashed border-[#C8D4DF] bg-[#F8FAFC]">
      <Info className="w-8 h-8 mx-auto mb-3 text-[#64778A]" aria-hidden="true" />
      <p className="font-bold text-[#153653] text-base">{title}</p>
      {description && <p className="text-sm text-[#64778A] mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-[#E3EAF2] rounded-[10px]" />
      ))}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'secondary',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'primary' | 'secondary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E2B45]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auj-confirm-title"
    >
      <div className="bg-white rounded-[20px] border border-[#DCE5EE] auj-shadow-modal max-w-md w-full p-6">
        <h3 id="auj-confirm-title" className="text-lg font-bold text-[#153653]">
          {title}
        </h3>
        <p className="text-sm text-[#4F6478] mt-2 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ToastNotice({
  message,
  tone = 'success',
  onClose,
}: {
  message: string | null;
  tone?: 'success' | 'danger' | 'info';
  onClose: () => void;
}) {
  if (!message) return null;
  const bg =
    tone === 'danger' ? 'bg-[#B93838]' : tone === 'info' ? 'bg-[#153653]' : 'bg-[#16835D]';
  return (
    <div className="fixed bottom-5 end-5 z-50 max-w-sm" aria-live="polite">
      <div className={`${bg} text-white px-4 py-3 rounded-[12px] auj-shadow-menu flex items-center gap-3 text-sm font-medium`}>
        <span className="flex-1">{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="text-white/80 hover:text-white text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
          aria-label="Close notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
