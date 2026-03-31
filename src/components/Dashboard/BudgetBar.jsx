import { TrendingUp } from 'lucide-react';
import { getBudgetStatus } from '../../utils/rules';

const STATUS = {
  healthy:  {
    label: 'Saudável',
    bar:   'bg-gradient-to-r from-[#00dc82] to-[#00bffd]',
    glow:  'bar-glow-green',
    badge: 'bg-[#00dc82]/10 text-[#00dc82] border-[#00dc82]/25',
    num:   'text-grad-green',
  },
  warning:  {
    label: 'Atenção leve',
    bar:   'bg-gradient-to-r from-[#ffb000] to-[#ffd060]',
    glow:  'bar-glow-amber',
    badge: 'bg-[#ffb000]/10 text-[#ffb000] border-[#ffb000]/25',
    num:   'text-[#ffb000]',
  },
  alert:    {
    label: 'Atenção',
    bar:   'bg-gradient-to-r from-[#ff8c00] to-[#ffb000]',
    glow:  'bar-glow-amber',
    badge: 'bg-orange-500/10 text-orange-400 border-orange-500/25',
    num:   'text-orange-400',
  },
  critical: {
    label: 'Crítico',
    bar:   'bg-gradient-to-r from-[#ff4466] to-[#ff8c6a]',
    glow:  'bar-glow-red',
    badge: 'bg-[#ff4466]/10 text-[#ff4466] border-[#ff4466]/25',
    num:   'text-grad-red',
  },
  exceeded: {
    label: 'Estourado',
    bar:   'bg-gradient-to-r from-[#ff0044] to-[#ff4466]',
    glow:  'bar-glow-red',
    badge: 'bg-[#ff0044]/15 text-[#ff0044] border-[#ff0044]/30',
    num:   'text-[#ff4466]',
  },
};

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const BudgetBar = ({ transactions, config }) => {
  const { percentUsed, status, totalExpenses, budgetLimit } = getBudgetStatus(transactions, config);
  const sc = STATUS[status];

  return (
    <div className="
      glass card-shimmer rounded-2xl p-6
      bg-white dark:bg-transparent
      border border-slate-100 dark:border-white/5
      shadow-sm dark:shadow-none
    ">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center
            bg-[#00dc82]/10 border border-[#00dc82]/20 dark:bg-[#00dc82]/10 dark:border-[#00dc82]/15">
            <TrendingUp size={15} strokeWidth={2.2} className="text-[#00dc82]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-white/80">Orçamento do Ciclo</h3>
            <p className="text-xs text-slate-400 dark:text-[#3a5070]">{fmt(totalExpenses)} de {fmt(budgetLimit)}</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${sc.badge}`}>{sc.label}</span>
      </div>

      {/* Barra neon */}
      <div className="relative mb-1">
        <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-4 overflow-hidden">
          <div
            className={`h-full rounded-full animate-bar-fill ${sc.bar} ${sc.glow}`}
            style={{ width: `${Math.min(percentUsed, 100)}%` }}
          />
        </div>
        {[50, 70, 90].map(m => (
          <div key={m} className="absolute top-0 bottom-0 flex items-center" style={{ left: `${m}%` }}>
            <div className="w-px h-4 bg-white/40 dark:bg-white/10" />
          </div>
        ))}
      </div>

      <div className="relative h-4">
        {[50, 70, 90].map(m => (
          <span key={m} className="absolute text-[10px] text-slate-400 dark:text-[#2a3a50] -translate-x-1/2 mt-0.5"
            style={{ left: `${m}%` }}>{m}%</span>
        ))}
        <span className="absolute right-0 text-[10px] text-slate-400 dark:text-[#2a3a50] mt-0.5">100%</span>
      </div>

      <div className="flex items-end justify-center gap-1 mt-4">
        <p className={`text-5xl font-black tracking-tight animate-count-in ${sc.num}`}>
          {percentUsed.toFixed(1)}
        </p>
        <p className={`text-xl font-bold mb-1.5 ${sc.num}`}>%</p>
      </div>
      <p className="text-center text-xs text-slate-400 dark:text-[#3a5070] mt-1">do orçamento consumido</p>
    </div>
  );
};
