import { TrendingUp } from 'lucide-react';
import { getBudgetStatus } from '../../utils/rules';

const STATUS = {
  healthy:  { label: 'Saudável',     bar: 'bg-emerald-500', badge: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-700/60', num: 'text-emerald-600 dark:text-emerald-400' },
  warning:  { label: 'Atenção leve', bar: 'bg-yellow-400',  badge: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-700/60',     num: 'text-yellow-600 dark:text-yellow-400'  },
  alert:    { label: 'Atenção',      bar: 'bg-orange-500',  badge: 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-700/60',     num: 'text-orange-600 dark:text-orange-400'  },
  critical: { label: 'Crítico',      bar: 'bg-red-500',     badge: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700/60',                       num: 'text-red-600 dark:text-red-400'        },
  exceeded: { label: 'Estourado',    bar: 'bg-red-700',     badge: 'bg-red-200 dark:bg-red-900/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700',                          num: 'text-red-700 dark:text-red-300'        },
};

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const BudgetBar = ({ transactions, config }) => {
  const { percentUsed, status, totalExpenses, budgetLimit } = getBudgetStatus(transactions, config);
  const sc = STATUS[status];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <TrendingUp size={15} strokeWidth={2.2} className="text-slate-500 dark:text-slate-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100">Orçamento do Ciclo</h3>
            <p className="text-xs text-slate-400">{fmt(totalExpenses)} de {fmt(budgetLimit)}</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${sc.badge}`}>{sc.label}</span>
      </div>

      {/* Barra */}
      <div className="relative mb-1">
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-4 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${sc.bar}`}
            style={{ width: `${percentUsed}%` }}
          />
        </div>
        {[50, 70, 90].map(m => (
          <div key={m} className="absolute top-0 bottom-0 flex items-center" style={{ left: `${m}%` }}>
            <div className="w-px h-4 bg-white/60 dark:bg-slate-900/60" />
          </div>
        ))}
      </div>

      {/* Marcadores */}
      <div className="relative h-4">
        {[50, 70, 90].map(m => (
          <span key={m} className="absolute text-[10px] text-slate-400 -translate-x-1/2 mt-0.5" style={{ left: `${m}%` }}>{m}%</span>
        ))}
        <span className="absolute right-0 text-[10px] text-slate-400 mt-0.5">100%</span>
      </div>

      <div className="flex items-end justify-center gap-1 mt-3">
        <p className={`text-4xl font-extrabold tracking-tight ${sc.num}`}>{percentUsed.toFixed(1)}</p>
        <p className={`text-lg font-bold mb-1 ${sc.num}`}>%</p>
      </div>
      <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-0.5">do orçamento consumido</p>
    </div>
  );
};
