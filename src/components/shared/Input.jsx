export const inputCls = `
  w-full rounded-xl px-3 py-2.5 text-sm transition-all duration-200
  text-slate-800 dark:text-white/90
  bg-slate-50 dark:bg-white/4
  border border-slate-200 dark:border-white/8
  placeholder:text-slate-400 dark:placeholder:text-[#2a3a50]
  focus:outline-none
  focus:border-[#00dc82]/60 dark:focus:border-[#00dc82]/50
  focus:ring-2 focus:ring-[#00dc82]/20 dark:focus:ring-[#00dc82]/15
  focus:bg-white dark:focus:bg-white/6
  hover:border-slate-300 dark:hover:border-white/14
`;

export const selectCls = `
  w-full rounded-xl px-3 py-2.5 text-sm transition-all duration-200
  text-slate-800 dark:text-white/90
  bg-slate-50 dark:bg-white/4
  border border-slate-200 dark:border-white/8
  focus:outline-none
  focus:border-[#00dc82]/60 dark:focus:border-[#00dc82]/50
  focus:ring-2 focus:ring-[#00dc82]/20 dark:focus:ring-[#00dc82]/15
  hover:border-slate-300 dark:hover:border-white/14
  cursor-pointer
`;

export const Label = ({ children, hint }) => (
  <div className="mb-1.5">
    <label className="block text-[11px] font-semibold uppercase tracking-wider
      text-slate-500 dark:text-[#3a5070]">
      {children}
    </label>
    {hint && (
      <p className="text-[11px] text-slate-400 dark:text-[#2a3a50] mt-0.5 leading-relaxed">{hint}</p>
    )}
  </div>
);
