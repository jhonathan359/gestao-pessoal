import { TrendingDown, TrendingUp, ArrowLeftRight } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { RecurringForm } from './RecurringForm';
import { RecurringList } from './RecurringList';

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const Recurring = () => {
  const { recurring } = useFinancial();

  const totalExp = recurring.filter(r => r.isActive && r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  const totalInc = recurring.filter(r => r.isActive && r.type === 'income').reduce((s, r) => s + r.amount, 0);
  const balance  = totalInc - totalExp;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {recurring.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Despesas fixas/mês', value: totalExp, color: 'text-red-500',                          Icon: TrendingDown,   iconBg: 'bg-red-100 dark:bg-red-900/30',         iconCls: 'text-red-500' },
            { label: 'Receitas fixas/mês', value: totalInc, color: 'text-emerald-600 dark:text-emerald-400', Icon: TrendingUp,    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30', iconCls: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'Saldo fixo/mês',     value: balance,  color: balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500', Icon: ArrowLeftRight, iconBg: 'bg-slate-100 dark:bg-slate-700', iconCls: 'text-slate-500 dark:text-slate-300' },
          ].map(k => (
            <div key={k.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-start justify-between mb-3">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{k.label}</p>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.iconBg}`}>
                  <k.Icon size={15} strokeWidth={2.2} className={k.iconCls} />
                </div>
              </div>
              <p className={`text-xl font-bold ${k.color}`}>{fmt(k.value)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        <div className="lg:col-span-2">
          <RecurringForm />
        </div>
        <div className="lg:col-span-3">
          <RecurringList />
        </div>
      </div>
    </div>
  );
};
