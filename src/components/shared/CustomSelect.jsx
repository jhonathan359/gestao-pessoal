import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export const CustomSelect = ({
  options = [],       // [{ value, label, image, sub }]
  value,
  onChange,
  placeholder = 'Selecionar...',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const ref = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (
        ref.current && !ref.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      setOpen(false);
    };
    const closeResize = () => setOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', closeResize);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', closeResize);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setMenuStyle({ top: r.bottom + 6, left: r.left, width: r.width });
    }
    setOpen(o => !o);
  };

  const selected = options.find(o => o.value === value);

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className="
          w-full flex items-center gap-2.5 border border-slate-200 dark:border-slate-600
          rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60
          text-slate-800 dark:text-slate-100 cursor-pointer text-left
          hover:border-slate-300 dark:hover:border-slate-500
          focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400
          transition-all duration-150
        "
      >
        {selected?.image && (
          <img src={selected.image} alt="" className="w-5 h-5 rounded object-cover flex-shrink-0" />
        )}
        {!selected?.image && selected?.Icon && (
          <selected.Icon size={15} strokeWidth={2} className="text-slate-400 flex-shrink-0" />
        )}
        <span className={`flex-1 min-w-0 ${selected ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400'}`}>
          {selected?.label ?? placeholder}
        </span>
        {selected?.sub && (
          <span className="text-xs text-slate-400 flex-shrink-0">{selected.sub}</span>
        )}
        <ChevronDown
          size={15}
          strokeWidth={2}
          className={`text-slate-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          style={{ position: 'fixed', zIndex: 9999, ...menuStyle }}
          className="
            bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700
            rounded-xl shadow-2xl shadow-slate-200/60 dark:shadow-black/40
            py-1 max-h-56 overflow-y-auto scrollbar-thin
            animate-in fade-in slide-in-from-top-1 duration-150
          "
        >
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`
                  w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left cursor-pointer
                  transition-colors duration-100
                  ${isActive
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }
                `}
              >
                {opt.image ? (
                  <img src={opt.image} alt="" className="w-6 h-6 rounded-md object-cover flex-shrink-0 shadow-sm" />
                ) : opt.Icon ? (
                  <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <opt.Icon size={13} strokeWidth={2} className="text-slate-500 dark:text-slate-300" />
                  </div>
                ) : null}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{opt.label}</p>
                  {opt.sub && <p className="text-xs text-slate-400 dark:text-slate-500">{opt.sub}</p>}
                </div>
                {isActive && <Check size={14} strokeWidth={2.5} className="text-emerald-500 flex-shrink-0" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
};
