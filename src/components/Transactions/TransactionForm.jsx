import { useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, AlertTriangle, Check, Ban, Zap, CreditCard, Banknote, Building2, FileText, DollarSign } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { validateTransaction, isAnomalousExpense } from '../../utils/rules';
import { Button } from '../shared/Button';
import { Label } from '../shared/Input';
import { DatePicker } from '../shared/DatePicker';
import { CustomSelect } from '../shared/CustomSelect';
import { NumberInput } from '../shared/NumberInput';

const PAY_ICONS = {
  'Pix': Zap, 'Crédito': CreditCard, 'Débito': CreditCard,
  'Dinheiro': Banknote, 'Transferência': Building2, 'Boleto': FileText,
};

export const TransactionForm = () => {
  const { config, currentCycleTransactions, transactions, addTransaction } = useFinancial();
  const [type, setType]             = useState('expense');
  const [amount, setAmount]         = useState('');
  const [categoryId, setCategoryId] = useState(config?.categories[0]?.id || '');
  const [incomeCatId, setIncomeCat] = useState(config?.incomeCategories[0]?.id || '');
  const [paymentId, setPaymentId]   = useState(config?.paymentMethods[0]?.id || '');
  const [description, setDesc]      = useState('');
  const [date, setDate]             = useState(new Date().toISOString().split('T')[0]);
  const [errors, setErrors]         = useState([]);
  const [success, setSuccess]       = useState(false);
  const [anomaly, setAnomaly]       = useState(false);

  if (!config) return null;

  const isExpense = type === 'expense';

  const handleTypeChange = (newType) => {
    if (newType === type) return;
    setType(newType);
    setErrors([]); setAnomaly(false);
  };

  const handleAmountChange = (val) => {
    setAmount(val === '' ? '' : val);
    if (isExpense && val && categoryId) {
      const catTx = transactions.filter(t => t.type === 'expense' && t.categoryId === categoryId);
      setAnomaly(isAnomalousExpense(catTx, parseFloat(val)));
    } else setAnomaly(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrors([]);
    const payMethod = config.paymentMethods.find(p => p.id === paymentId);

    const tx = {
      type,
      amount: parseFloat(amount),
      categoryId: isExpense ? categoryId : incomeCatId,
      paymentMethodId: isExpense ? paymentId : null,
      paymentMethod: isExpense && payMethod ? payMethod.name : null,
      description,
      date,
      isAtypical: anomaly,
    };

    if (!tx.amount || tx.amount <= 0) { setErrors(['Valor deve ser positivo']); return; }

    if (isExpense) {
      const v = validateTransaction(tx, config, currentCycleTransactions, []);
      if (!v.isValid) { setErrors(v.errors); return; }
    }

    addTransaction(tx);
    setSuccess(true);
    setAmount(''); setDesc(''); setAnomaly(false);
    setDate(new Date().toISOString().split('T')[0]);
    setTimeout(() => setSuccess(false), 3000);
  };

  // Opções para os CustomSelects
  const catOptions = config.categories.map(c => ({
    value: c.id, label: c.name, image: c.image,
    sub: c.type === 'essential' ? 'Essencial' : 'Lazer',
  }));

  const incomeCatOptions = config.incomeCategories.map(c => ({
    value: c.id, label: c.name, image: c.image,
  }));

  const payOptions = config.paymentMethods.map(p => ({
    value: p.id, label: p.name, image: p.image,
    Icon: !p.image ? (PAY_ICONS[p.name] ?? DollarSign) : undefined,
  }));

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">Novo Lançamento</h3>

      {/* Toggle com deslize */}
      <div className="relative flex p-1 bg-slate-100 dark:bg-slate-700/60 rounded-xl mb-5 select-none">
        {/* Pill deslizante */}
        <div
          className={`absolute top-1 left-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-white dark:bg-slate-800 shadow-sm transition-transform duration-300 ease-out ${isExpense ? 'translate-x-0' : 'translate-x-full'}`}
        />
        {[
          { v: 'expense', l: 'Despesa', Icon: ArrowDownCircle, color: 'text-red-500' },
          { v: 'income',  l: 'Receita', Icon: ArrowUpCircle,   color: 'text-emerald-600 dark:text-emerald-400' },
        ].map(opt => (
          <button key={opt.v} type="button"
            onClick={() => handleTypeChange(opt.v)}
            className={`
              relative flex-1 flex items-center justify-center gap-2 py-2
              text-sm font-semibold transition-all duration-300 cursor-pointer rounded-lg
              ${type === opt.v ? opt.color : 'text-slate-400 dark:text-slate-500'}
            `}
          >
            <opt.Icon size={15} strokeWidth={2.2} />
            {opt.l}
          </button>
        ))}
      </div>

      {/* Campos por tipo */}
      <div key={type} className="mb-4 space-y-3 animate-in fade-in duration-200">
        {isExpense ? (
          <>
            <div>
              <Label hint="Agrupa o gasto para controle de limite por categoria">Categoria</Label>
              <CustomSelect options={catOptions} value={categoryId} onChange={setCategoryId} />
            </div>
            <div>
              <Label hint="Como o pagamento foi realizado — útil para análise de hábitos">Forma de Pagamento</Label>
              <CustomSelect options={payOptions} value={paymentId} onChange={setPaymentId} />
            </div>
          </>
        ) : (
          <div>
            <Label hint="Classifica a origem da receita para análise nos relatórios">Categoria da Receita</Label>
            <CustomSelect options={incomeCatOptions} value={incomeCatId} onChange={setIncomeCat} />
          </div>
        )}
      </div>

      {/* Feedbacks */}
      {errors.map((e, i) => (
        <div key={i} className="mb-3 flex items-center gap-2.5 bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400 text-xs px-3 py-2.5 rounded-xl">
          <Ban size={14} strokeWidth={2.2} className="flex-shrink-0" /> {e}
        </div>
      ))}
      {anomaly && (
        <div className="mb-3 flex items-center gap-2.5 bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400 text-xs px-3 py-2.5 rounded-xl">
          <AlertTriangle size={14} strokeWidth={2.2} className="flex-shrink-0" />
          Gasto atípico — acima de 2× a média desta categoria
        </div>
      )}
      {success && (
        <div className="mb-3 flex items-center gap-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-xs px-3 py-2.5 rounded-xl">
          <Check size={14} strokeWidth={2.5} className="flex-shrink-0" />
          Lançamento registrado com sucesso!
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label hint="Valor exato da transação em reais">Valor (R$)</Label>
          <NumberInput
            value={amount === '' ? '' : parseFloat(amount)}
            onChange={(v) => handleAmountChange(v === '' ? '' : String(v))}
            step={10}
            min={0.01}
            decimals={2}
            prefix="R$"
            placeholder="0,00"
          />
        </div>

        <div>
          <Label hint="Data em que a transação ocorreu ou foi registrada">Data</Label>
          <DatePicker value={date} onChange={setDate} />
        </div>

        <div>
          <Label hint="Identificação livre — ex: Mercado Extra, Conta de Luz, Ifood">Descrição</Label>
          <input
            type="text"
            value={description}
            onChange={e => setDesc(e.target.value)}
            placeholder="Opcional"
            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
          />
        </div>

        <Button
          type="submit"
          variant={isExpense ? 'danger' : 'primary'}
          icon={isExpense ? ArrowDownCircle : ArrowUpCircle}
          className="w-full justify-center py-3"
        >
          {isExpense ? 'Registrar Despesa' : 'Registrar Receita'}
        </Button>
      </div>
    </form>
  );
};
