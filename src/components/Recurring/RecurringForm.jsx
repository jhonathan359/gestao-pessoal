import { useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, RefreshCw, Check, Ban, Infinity, Calendar, Hash, Zap, CreditCard, Banknote, Building2, FileText, DollarSign } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { FREQUENCY_LABELS } from '../../utils/recurring';
import { Button } from '../shared/Button';
import { Label } from '../shared/Input';
import { CustomSelect } from '../shared/CustomSelect';
import { NumberInput } from '../shared/NumberInput';
import { DatePicker } from '../shared/DatePicker';

const PAY_ICONS = {
  'Pix': Zap, 'Crédito': CreditCard, 'Débito': CreditCard,
  'Dinheiro': Banknote, 'Transferência': Building2, 'Boleto': FileText,
};

export const RecurringForm = ({ onSuccess }) => {
  const { config, addRecurring } = useFinancial();
  const [type, setType]               = useState('expense');
  const [name, setName]               = useState('');
  const [amount, setAmount]           = useState('');
  const [categoryId, setCategoryId]   = useState(config?.categories[0]?.id || '');
  const [incomeCatId, setIncomeCat]   = useState(config?.incomeCategories[0]?.id || '');
  const [paymentId, setPaymentId]     = useState(config?.paymentMethods[0]?.id || '');
  const [frequency, setFrequency]     = useState('monthly');
  const [startDate, setStartDate]     = useState(new Date().toISOString().split('T')[0]);
  const [endType, setEndType]         = useState('indefinite');
  const [endDate, setEndDate]         = useState('');
  const [occurrences, setOccurrences] = useState('');
  const [success, setSuccess]         = useState(false);
  const [error, setError]             = useState('');

  if (!config) return null;

  const isExpense = type === 'expense';

  const handleTypeChange = (newType) => {
    if (newType === type) return;
    setType(newType);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim())                       { setError('Informe um nome'); return; }
    if (!amount || parseFloat(amount) <= 0) { setError('Informe um valor válido'); return; }

    const payMethod = config.paymentMethods.find(p => p.id === paymentId);

    addRecurring({
      name: name.trim(),
      type,
      amount: parseFloat(amount),
      categoryId: isExpense ? categoryId : incomeCatId,
      paymentMethodId: isExpense ? paymentId : null,
      paymentMethod: isExpense && payMethod ? payMethod.name : null,
      frequency,
      startDate,
      endDate: endType === 'date' ? endDate : null,
      occurrencesLimit: endType === 'occurrences' ? parseInt(occurrences, 10) || null : null,
    });

    setSuccess(true);
    setName(''); setAmount(''); setOccurrences(''); setEndDate('');
    setTimeout(() => setSuccess(false), 3000);
    if (onSuccess) onSuccess();
  };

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

  const freqOptions = Object.entries(FREQUENCY_LABELS).map(([k, v]) => ({
    value: k, label: v,
  }));

  const END_OPTS = [
    { v: 'indefinite',  l: 'Indefinido',  Icon: Infinity  },
    { v: 'date',        l: 'Por data',    Icon: Calendar  },
    { v: 'occurrences', l: 'Ocorrências', Icon: Hash      },
  ];

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">Novo Recorrente</h3>

      {/* Toggle com deslize */}
      <div className="relative flex p-1 bg-slate-100 dark:bg-slate-700/60 rounded-xl mb-5 select-none">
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

      {error && (
        <div className="mb-4 flex items-center gap-2.5 bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400 text-xs px-3 py-2.5 rounded-xl">
          <Ban size={14} strokeWidth={2.2} className="flex-shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="mb-4 flex items-center gap-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-xs px-3 py-2.5 rounded-xl">
          <Check size={14} strokeWidth={2.5} className="flex-shrink-0" /> Lançamento recorrente criado!
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label hint="Identifique o recorrente — ex: Netflix, Aluguel, Salário, Plano de saúde">Nome / Descrição</Label>
          <input
            type="text" value={name} onChange={e => setName(e.target.value)}
            placeholder="Ex: Aluguel, Salário, Netflix..."
            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label hint="Valor lançado automaticamente a cada ocorrência do recorrente">Valor (R$)</Label>
            <NumberInput
              value={amount === '' ? '' : parseFloat(amount)}
              onChange={v => setAmount(v === '' ? '' : String(v))}
              step={10} min={0.01} decimals={2}
              prefix="R$" placeholder="0,00"
            />
          </div>
          <div>
            <Label hint="Com que periodicidade o lançamento é gerado automaticamente">Frequência</Label>
            <CustomSelect options={freqOptions} value={frequency} onChange={setFrequency} />
          </div>
        </div>

        {/* Campos por tipo */}
        <div key={type} className="space-y-3 animate-in fade-in duration-200">
          {isExpense ? (
            <>
              <div>
                <Label>Categoria</Label>
                <CustomSelect options={catOptions} value={categoryId} onChange={setCategoryId} />
              </div>
              <div>
                <Label>Forma de Pagamento</Label>
                <CustomSelect options={payOptions} value={paymentId} onChange={setPaymentId} />
              </div>
            </>
          ) : (
            <div>
              <Label>Categoria da Receita</Label>
              <CustomSelect options={incomeCatOptions} value={incomeCatId} onChange={setIncomeCat} />
            </div>
          )}
        </div>

        <div>
          <Label hint="A partir desta data o sistema gera os lançamentos automaticamente a cada ciclo">Data de Início</Label>
          <DatePicker value={startDate} onChange={setStartDate} />
        </div>

        {/* Encerramento */}
        <div>
          <Label hint="Indefinido = sem fim · Por data = para em uma data específica · Ocorrências = para após N repetições">Encerramento</Label>
          <div className="flex gap-2 mb-3">
            {END_OPTS.map(opt => (
              <button key={opt.v} type="button" onClick={() => setEndType(opt.v)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 border cursor-pointer ${
                  endType === opt.v
                    ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                    : 'bg-transparent text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                <opt.Icon size={12} strokeWidth={2.2} />
                {opt.l}
              </button>
            ))}
          </div>
          {endType === 'date' && (
            <DatePicker value={endDate || ''} onChange={setEndDate} />
          )}
          {endType === 'occurrences' && (
            <NumberInput
              value={occurrences === '' ? '' : parseInt(occurrences, 10)}
              onChange={v => setOccurrences(v === '' ? '' : String(v))}
              step={1} min={1} decimals={0}
              placeholder="Nº de ocorrências"
            />
          )}
        </div>

        <Button type="submit" variant={isExpense ? 'danger' : 'primary'}
          icon={RefreshCw} className="w-full justify-center py-3">
          Criar Recorrente
        </Button>
      </div>
    </form>
  );
};
