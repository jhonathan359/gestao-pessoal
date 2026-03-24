export const inputCls = `
  w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm
  text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700/60
  placeholder:text-slate-400 dark:placeholder:text-slate-500
  focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400
  dark:focus:border-emerald-500 transition-all duration-150
`;

export const selectCls = `
  w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm
  text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700/60
  focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400
  dark:focus:border-emerald-500 transition-all duration-150 cursor-pointer
`;

export const Label = ({ children, hint }) => (
  <div className="mb-1.5">
    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
      {children}
    </label>
    {hint && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{hint}</p>}
  </div>
);
