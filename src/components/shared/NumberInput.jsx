import { useRef } from 'react';
import { Minus, Plus } from 'lucide-react';

export const NumberInput = ({
  value,
  onChange,
  step    = 1,
  min,
  max,
  prefix,
  suffix,
  placeholder = '0',
  decimals = 0,
}) => {
  const inputRef = useRef(null);

  const clamp = (v) => {
    let n = parseFloat(v);
    if (isNaN(n)) n = min ?? 0;
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    return parseFloat(n.toFixed(decimals));
  };

  const decrement = () => onChange(clamp((value ?? 0) - step));
  const increment = () => onChange(clamp((value ?? 0) + step));

  const handleWheel = (e) => {
    e.preventDefault();
    e.deltaY < 0 ? increment() : decrement();
  };

  const handleChange = (e) => {
    const raw = e.target.value;
    if (raw === '' || raw === '-') { onChange(raw); return; }
    const n = parseFloat(raw);
    if (!isNaN(n)) onChange(clamp(n));
  };

  return (
    <div className="
      flex items-center border border-slate-200 dark:border-slate-600 rounded-xl
      bg-white dark:bg-slate-700/60 overflow-hidden
      focus-within:ring-2 focus-within:ring-emerald-400/60 focus-within:border-emerald-400
      dark:focus-within:border-emerald-500 transition-all duration-150
    ">
      <button
        type="button"
        onClick={decrement}
        className="
          flex items-center justify-center w-9 h-full py-2.5 flex-shrink-0
          text-slate-400 hover:text-slate-700 dark:hover:text-slate-100
          hover:bg-slate-50 dark:hover:bg-slate-600/60
          border-r border-slate-200 dark:border-slate-600
          transition-colors duration-150 cursor-pointer
        "
      >
        <Minus size={13} strokeWidth={2.5} />
      </button>

      {prefix && (
        <span className="pl-2 text-sm text-slate-400 flex-shrink-0 select-none">{prefix}</span>
      )}

      <input
        ref={inputRef}
        type="number"
        value={value ?? ''}
        onChange={handleChange}
        onWheel={handleWheel}
        placeholder={placeholder}
        className="
          flex-1 py-2.5 text-sm text-center bg-transparent
          text-slate-800 dark:text-slate-100
          focus:outline-none min-w-0
          [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none
        "
      />

      {suffix && (
        <span className="pr-2 text-sm text-slate-400 flex-shrink-0 select-none">{suffix}</span>
      )}

      <button
        type="button"
        onClick={increment}
        className="
          flex items-center justify-center w-9 h-full py-2.5 flex-shrink-0
          text-slate-400 hover:text-slate-700 dark:hover:text-slate-100
          hover:bg-slate-50 dark:hover:bg-slate-600/60
          border-l border-slate-200 dark:border-slate-600
          transition-colors duration-150 cursor-pointer
        "
      >
        <Plus size={13} strokeWidth={2.5} />
      </button>
    </div>
  );
};
