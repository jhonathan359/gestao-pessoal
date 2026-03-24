import { Info } from 'lucide-react';

export const InfoTooltip = ({ text, position = 'top' }) => (
  <div className="relative group inline-flex items-center">
    <Info
      size={13}
      strokeWidth={2}
      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-help transition-colors"
    />
    <div
      className={`
        absolute ${position === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2'}
        left-1/2 -translate-x-1/2 w-56 px-3 py-2
        bg-slate-800 dark:bg-slate-700 text-white text-xs rounded-xl shadow-xl
        opacity-0 group-hover:opacity-100 pointer-events-none
        transition-opacity duration-150 z-[200] leading-relaxed whitespace-normal text-center
      `}
    >
      {text}
      <div
        className={`
          absolute left-1/2 -translate-x-1/2 border-4 border-transparent
          ${position === 'bottom'
            ? 'bottom-full border-b-slate-800 dark:border-b-slate-700'
            : 'top-full border-t-slate-800 dark:border-t-slate-700'}
        `}
      />
    </div>
  </div>
);
