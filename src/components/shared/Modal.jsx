import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export const Modal = ({ isOpen, title, children, onClose, maxWidth = 'max-w-md' }) => {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center p-4
        bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`
        w-full ${maxWidth} max-h-[90vh] flex flex-col animate-scale-in
        rounded-2xl shadow-2xl
        bg-white dark:bg-[#080e1c]
        border border-slate-200/80 dark:border-white/6
        dark:shadow-[0_0_60px_rgba(0,0,0,0.7),0_0_30px_rgba(0,220,130,0.04)]
      `}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/5 flex-shrink-0">
          <h2 className="text-base font-bold text-slate-800 dark:text-white/90 tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="
              p-1.5 rounded-lg cursor-pointer transition-all duration-150
              text-slate-400 dark:text-[#3a5070]
              hover:bg-slate-100 dark:hover:bg-white/6
              hover:text-slate-600 dark:hover:text-slate-200
            "
          >
            <X size={15} strokeWidth={2.5} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
};
