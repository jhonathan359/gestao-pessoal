import { X, AlertTriangle, AlertCircle, CheckCircle2, Info } from 'lucide-react';

const VARIANTS = {
  warning: {
    wrap:  'bg-[#ffb000]/8  dark:bg-[#ffb000]/8  border-[#ffb000]/30 dark:border-[#ffb000]/25',
    text:  'text-amber-700  dark:text-[#ffb000]',
    Icon:  AlertTriangle,
  },
  critical: {
    wrap:  'bg-[#ff4466]/8  dark:bg-[#ff4466]/8  border-[#ff4466]/30 dark:border-[#ff4466]/25',
    text:  'text-red-700    dark:text-[#ff4466]',
    Icon:  AlertCircle,
  },
  success: {
    wrap:  'bg-[#00dc82]/8  dark:bg-[#00dc82]/8  border-[#00dc82]/30 dark:border-[#00dc82]/25',
    text:  'text-emerald-700 dark:text-[#00dc82]',
    Icon:  CheckCircle2,
  },
  'category-warning': {
    wrap:  'bg-orange-500/8  dark:bg-orange-500/8  border-orange-500/30 dark:border-orange-500/25',
    text:  'text-orange-700  dark:text-orange-400',
    Icon:  AlertTriangle,
  },
  info: {
    wrap:  'bg-[#00bffd]/8  dark:bg-[#00bffd]/8  border-[#00bffd]/30 dark:border-[#00bffd]/25',
    text:  'text-blue-700   dark:text-[#00bffd]',
    Icon:  Info,
  },
};

export const Alert = ({ type = 'warning', message, onClose }) => {
  const { wrap, text, Icon } = VARIANTS[type] ?? VARIANTS.info;

  return (
    <div className={`flex items-start gap-2.5 border px-3 py-2.5 rounded-xl text-xs ${wrap}`}>
      <Icon size={14} strokeWidth={2.2} className={`flex-shrink-0 mt-0.5 ${text}`} />
      <p className={`flex-1 leading-relaxed font-medium ${text}`}>{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          className={`flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity duration-150 cursor-pointer ${text}`}
        >
          <X size={13} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
};
