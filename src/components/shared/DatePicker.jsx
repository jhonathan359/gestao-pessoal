import { useState, useRef, useEffect } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

const MONTHS = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];
const DAYS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

export const DatePicker = ({ value, onChange }) => {
  const today    = new Date();
  const initDate = value ? new Date(value + 'T12:00:00') : today;

  const [open, setOpen]           = useState(false);
  const [viewYear, setViewYear]   = useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getMonth());
  const ref = useRef(null);

  const selected = value ? new Date(value + 'T12:00:00') : null;

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay    = new Date(viewYear, viewMonth, 1).getDay();

  const handleSelect = (day) => {
    const d = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange(d);
    setOpen(false);
  };

  const isSelected = (day) =>
    selected &&
    selected.getDate() === day &&
    selected.getMonth() === viewMonth &&
    selected.getFullYear() === viewYear;

  const isToday = (day) =>
    today.getDate() === day &&
    today.getMonth() === viewMonth &&
    today.getFullYear() === viewYear;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="
          w-full flex items-center gap-2.5 border border-slate-200 dark:border-slate-600
          rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60
          text-slate-800 dark:text-slate-100 cursor-pointer
          hover:border-slate-300 dark:hover:border-slate-500
          focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400
          transition-all duration-150
        "
      >
        <CalendarDays size={15} strokeWidth={2} className="text-slate-400 flex-shrink-0" />
        <span className={`flex-1 text-left ${value ? '' : 'text-slate-400'}`}>
          {value ? new Date(value + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : 'Selecionar data'}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="
          absolute top-full mt-2 left-0 z-50 w-72
          bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700
          rounded-2xl shadow-2xl shadow-slate-200/60 dark:shadow-black/40
          p-4 animate-in fade-in slide-in-from-top-2 duration-200
        ">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <button type="button" onClick={prevMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer">
              <ChevronLeft size={16} strokeWidth={2.5} />
            </button>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={nextMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer">
              <ChevronRight size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map(d => (
              <div key={d} className="h-8 flex items-center justify-center text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {Array.from({ length: firstDay }, (_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const sel = isSelected(day);
              const tod = isToday(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={`
                    h-8 w-8 mx-auto flex items-center justify-center rounded-lg text-sm
                    transition-all duration-150 cursor-pointer font-medium
                    ${sel
                      ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200 dark:shadow-emerald-900/40'
                      : tod
                        ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-300 dark:ring-emerald-700'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }
                  `}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Atalhos */}
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex gap-2">
            {[
              { label: 'Hoje',    action: () => { const d = new Date(); handleSelect(d.getDate()); setViewMonth(d.getMonth()); setViewYear(d.getFullYear()); } },
              { label: 'Ontem',   action: () => { const d = new Date(); d.setDate(d.getDate() - 1); handleSelect(d.getDate()); setViewMonth(d.getMonth()); setViewYear(d.getFullYear()); } },
            ].map(s => (
              <button key={s.label} type="button" onClick={s.action}
                className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer">
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
