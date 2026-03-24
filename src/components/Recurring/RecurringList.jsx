import {
  Repeat2, Pause, Play, Trash2, Infinity, Calendar, Hash,
  Zap, CreditCard, Banknote, Building2, FileText, DollarSign,
  TrendingUp, TrendingDown, ArrowUpDown,
} from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { FREQUENCY_LABELS } from '../../utils/recurring';
import { IconButton } from '../shared/Button';

const PAY_ICONS = {
  'Pix': Zap, 'Crédito': CreditCard, 'Débito': CreditCard,
  'Dinheiro': Banknote, 'Transferência': Building2, 'Boleto': FileText,
};

export const RecurringList = () => {
  const { config, recurring, updateRecurring, deleteRecurring, getCategory, getIncomeCategory } = useFinancial();

  if (recurring.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-10 shadow-sm border border-slate-100 dark:border-slate-700/60 text-center">
        <Repeat2 size={36} strokeWidth={1.5} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Nenhum lançamento recorrente</p>
        <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">Crie um ao lado para automatizar pagamentos e receitas</p>
      </div>
    );
  }

  const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700/60">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">Recorrentes Configurados</h3>
          <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-full font-medium">
            {recurring.filter(r => r.isActive).length} ativo{recurring.filter(r => r.isActive).length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      <div className="divide-y divide-slate-50 dark:divide-slate-700/60">
        {recurring.map(rec => {
          const isIncome = rec.type === 'income';
          const category = rec.categoryId
            ? (isIncome ? getIncomeCategory(rec.categoryId) : getCategory(rec.categoryId))
            : null;
          const TypeIcon = isIncome ? TrendingUp : TrendingDown;

          // Forma de pagamento — busca pelo id ou pelo nome (retrocompatibilidade)
          const payMethod = rec.paymentMethodId
            ? config?.paymentMethods.find(p => p.id === rec.paymentMethodId)
            : rec.paymentMethod
              ? config?.paymentMethods.find(p => p.name === rec.paymentMethod)
              : null;
          const PayIcon = rec.paymentMethod ? (PAY_ICONS[rec.paymentMethod] ?? DollarSign) : null;

          const endInfo = rec.occurrencesLimit
            ? { Icon: Hash,     text: `${rec.occurrencesGenerated || 0}/${rec.occurrencesLimit} ocorrências` }
            : rec.endDate
              ? { Icon: Calendar, text: `Até ${new Date(rec.endDate + 'T12:00:00').toLocaleDateString('pt-BR')}` }
              : { Icon: Infinity, text: 'Sem fim' };

          return (
            <div key={rec.id}
              className={`flex items-center gap-4 px-6 py-4 transition-all duration-150 group ${
                rec.isActive
                  ? 'hover:bg-slate-50 dark:hover:bg-slate-700/30'
                  : 'opacity-50 bg-slate-50/50 dark:bg-slate-900/20'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden transition-transform duration-150 group-hover:scale-105 ${
                isIncome ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-50 dark:bg-red-900/20'
              }`}>
                {category?.image
                  ? <img src={category.image} alt="" className="w-full h-full object-cover" />
                  : <TypeIcon size={16} strokeWidth={2} className={isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'} />
                }
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="font-semibold text-slate-700 dark:text-slate-100 text-sm">{rec.name}</p>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                    isIncome
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                      : 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400'
                  }`}>
                    {FREQUENCY_LABELS[rec.frequency]}
                  </span>
                  {!rec.isActive && (
                    <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-500 px-1.5 py-0.5 rounded-md font-semibold">
                      PAUSADO
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {category && <span className="text-xs text-slate-400 dark:text-slate-500">{category.name}</span>}
                  {rec.paymentMethod && (
                    <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                      {payMethod?.image
                        ? <img src={payMethod.image} alt="" className="w-3.5 h-3.5 rounded object-cover" />
                        : PayIcon ? <PayIcon size={10} strokeWidth={2} /> : null
                      }
                      {rec.paymentMethod}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                    <endInfo.Icon size={10} strokeWidth={2} /> {endInfo.text}
                  </span>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <p className={`font-bold text-sm ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                  {isIncome ? '+' : '−'} {fmt(rec.amount)}
                </p>
                <p className="text-[10px] text-slate-400">/mês</p>
              </div>

              <div className="flex gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                <IconButton
                  icon={ArrowUpDown}
                  variant="ghost" size="sm"
                  onClick={() => updateRecurring(rec.id, {
                    type: isIncome ? 'expense' : 'income',
                    categoryId: '',
                  })}
                  title={isIncome ? 'Mudar para Despesa' : 'Mudar para Receita'}
                  className="hover:!bg-violet-50 dark:hover:!bg-violet-900/20 hover:!text-violet-500"
                />
                <IconButton
                  icon={rec.isActive ? Pause : Play}
                  variant="ghost" size="sm"
                  onClick={() => updateRecurring(rec.id, { isActive: !rec.isActive })}
                  title={rec.isActive ? 'Pausar' : 'Ativar'}
                  className="hover:!bg-amber-50 dark:hover:!bg-amber-900/20 hover:!text-amber-500"
                />
                <IconButton
                  icon={Trash2} variant="ghost" size="sm"
                  onClick={() => deleteRecurring(rec.id)}
                  title="Remover"
                  className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
