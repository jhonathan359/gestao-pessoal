import { useState } from 'react';
import {
  UtensilsCrossed, Home, Car, Gamepad2, ShoppingBag, Pill, BookOpen,
  Zap, CreditCard, Banknote, Building2, FileText, DollarSign,
  TrendingUp, Repeat2, AlertTriangle, Trash2, Search, X, Pencil, Check, Ban,
} from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { IconButton } from '../shared/Button';
import { Modal } from '../shared/Modal';
import { Label } from '../shared/Input';
import { NumberInput } from '../shared/NumberInput';
import { DatePicker } from '../shared/DatePicker';
import { CustomSelect } from '../shared/CustomSelect';
import { Button } from '../shared/Button';

const CAT_ICONS = {
  'Alimentação': UtensilsCrossed, 'Moradia': Home, 'Transporte': Car,
  'Lazer': Gamepad2, 'Compras': ShoppingBag, 'Saúde': Pill, 'Educação': BookOpen,
};

const PAY_ICONS = {
  'Pix': Zap, 'Crédito': CreditCard, 'Débito': CreditCard,
  'Dinheiro': Banknote, 'Transferência': Building2, 'Boleto': FileText,
};

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const inputCls = 'w-full rounded-xl px-3 py-2.5 text-sm transition-all duration-200 text-slate-800 dark:text-white/90 bg-slate-50 dark:bg-white/4 border border-slate-200 dark:border-white/8 placeholder:text-slate-400 dark:placeholder:text-[#2a3a50] focus:outline-none focus:border-[#00dc82]/60 dark:focus:border-[#00dc82]/50 focus:ring-2 focus:ring-[#00dc82]/20 dark:focus:ring-[#00dc82]/15 focus:bg-white dark:focus:bg-white/6 hover:border-slate-300 dark:hover:border-white/14';

// ─── Modal de edição ──────────────────────────────────────────────────────────
function EditTransactionForm({ tx, config, onSave, onClose }) {
  const isExpense = tx.type === 'expense';
  const [amount,     setAmount]     = useState(String(tx.amount));
  const [date,       setDate]       = useState(tx.date);
  const [desc,       setDesc]       = useState(tx.description || '');
  const [categoryId, setCategoryId] = useState(tx.categoryId || '');
  const [paymentId,  setPaymentId]  = useState(tx.paymentMethodId || '');
  const [err,        setErr]        = useState('');

  const catOptions = isExpense
    ? config.categories.map(c => ({ value: c.id, label: c.name, image: c.image, sub: c.type === 'essential' ? 'Essencial' : 'Lazer' }))
    : config.incomeCategories.map(c => ({ value: c.id, label: c.name, image: c.image }));

  const payOptions = config.paymentMethods.map(p => ({
    value: p.id, label: p.name, image: p.image,
    Icon: !p.image ? (PAY_ICONS[p.name] ?? DollarSign) : undefined,
  }));

  const submit = () => {
    const v = parseFloat(amount);
    if (!v || v <= 0) { setErr('Valor deve ser positivo'); return; }
    const payMethod = config.paymentMethods.find(p => p.id === paymentId);
    onSave({
      amount: v,
      date,
      description: desc.trim() || null,
      categoryId,
      paymentMethodId: isExpense ? paymentId : null,
      paymentMethod: isExpense && payMethod ? payMethod.name : null,
    });
  };

  return (
    <div className="space-y-4">
      {err && (
        <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          <Ban size={13} /> {err}
        </div>
      )}

      <div>
        <Label>Valor (R$)</Label>
        <NumberInput
          value={amount === '' ? '' : parseFloat(amount)}
          onChange={v => { setAmount(v === '' ? '' : String(v)); setErr(''); }}
          step={10} min={0.01} decimals={2} prefix="R$" placeholder="0,00"
        />
      </div>

      <div>
        <Label>Data</Label>
        <DatePicker value={date} onChange={setDate} />
      </div>

      <div>
        <Label>{isExpense ? 'Categoria' : 'Categoria da Receita'}</Label>
        <CustomSelect options={catOptions} value={categoryId} onChange={setCategoryId} />
      </div>

      {isExpense && (
        <div>
          <Label>Forma de Pagamento</Label>
          <CustomSelect options={payOptions} value={paymentId} onChange={setPaymentId} />
        </div>
      )}

      <div>
        <Label>Descrição</Label>
        <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Opcional" className={inputCls} />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="button" onClick={submit} variant={isExpense ? 'danger' : 'primary'} icon={Check} className="flex-1 justify-center py-2.5">
          Salvar Alterações
        </Button>
        <Button type="button" onClick={onClose} variant="outline" className="px-5 py-2.5">Cancelar</Button>
      </div>
    </div>
  );
}

// ─── Lista principal ──────────────────────────────────────────────────────────
export const TransactionList = () => {
  const { config, transactions, currentCycleTransactions, getCategory, getIncomeCategory, deleteTransaction, updateTransaction } = useFinancial();

  const [scope,      setScope]      = useState('cycle');
  const [filterType, setFilterType] = useState('all');
  const [search,     setSearch]     = useState('');
  const [editTx,     setEditTx]     = useState(null);

  const base = scope === 'cycle' ? currentCycleTransactions : transactions;

  const filtered = base
    .filter(t => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const cat = t.type === 'income' ? getIncomeCategory(t.categoryId) : getCategory(t.categoryId);
        return (
          (t.description   || '').toLowerCase().includes(q) ||
          (cat?.name       || '').toLowerCase().includes(q) ||
          (t.paymentMethod || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => new Date(b.date + 'T12:00:00') - new Date(a.date + 'T12:00:00'));

  const hasFilters = filterType !== 'all' || search.trim() !== '';
  const clearFilters = () => { setFilterType('all'); setSearch(''); };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 overflow-hidden">
      {/* Barra de filtros */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700/60 space-y-3">
        {/* Linha 1: título + toggle de escopo + contador */}
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide flex-shrink-0">Histórico</h3>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-600 text-xs font-semibold">
              {[['cycle', 'Ciclo'], ['all', 'Todos']].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setScope(v)}
                  className={`px-3 py-1.5 transition-colors cursor-pointer ${
                    scope === v
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >{l}</button>
              ))}
            </div>
            <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-full font-medium flex-shrink-0">
              {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
        </div>

        {/* Linha 2: busca + tipo */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={13} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por descrição, categoria..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
            />
          </div>
          <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-600 text-xs font-semibold flex-shrink-0">
            {[['all', 'Todos'], ['expense', 'Despesas'], ['income', 'Receitas']].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setFilterType(v)}
                className={`px-3 py-2 transition-colors cursor-pointer ${
                  filterType === v
                    ? v === 'expense' ? 'bg-red-500 text-white'
                    : v === 'income'  ? 'bg-emerald-500 text-white'
                    : 'bg-slate-700 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >{l}</button>
            ))}
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} title="Limpar filtros"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer flex-shrink-0">
              <X size={14} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <DollarSign size={32} strokeWidth={1.5} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            {hasFilters ? 'Nenhum resultado para os filtros aplicados' : scope === 'cycle' ? 'Nenhum lançamento no ciclo atual' : 'Nenhum lançamento registrado'}
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="mt-3 text-xs text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer">
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-50 dark:divide-slate-700/60">
          {filtered.map(t => {
            const isIncome = t.type === 'income';
            const category = t.categoryId
              ? (isIncome ? getIncomeCategory(t.categoryId) : getCategory(t.categoryId))
              : null;
            const CatIcon = category
              ? (CAT_ICONS[category.name] ?? DollarSign)
              : (isIncome ? TrendingUp : DollarSign);

            const payMethod = t.paymentMethodId
              ? config?.paymentMethods.find(p => p.id === t.paymentMethodId)
              : t.paymentMethod
                ? config?.paymentMethods.find(p => p.name === t.paymentMethod)
                : null;
            const PayIcon = t.paymentMethod ? (PAY_ICONS[t.paymentMethod] ?? DollarSign) : null;
            const isRecurr = !!t.recurringId;

            return (
              <div key={t.id}
                className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors duration-150 group"
              >
                {/* Ícone */}
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden transition-transform duration-150 group-hover:scale-105 ${
                  isIncome ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-50 dark:bg-red-900/20'
                }`}>
                  {category?.image
                    ? <img src={category.image} alt="" className="w-full h-full object-cover" />
                    : <CatIcon size={16} strokeWidth={2} className={isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'} />
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-medium text-slate-700 dark:text-slate-200 text-sm truncate">
                      {t.description || (isIncome ? 'Receita' : category?.name || 'Despesa')}
                    </p>
                    {t.isAtypical && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded-md font-semibold">
                        <AlertTriangle size={9} strokeWidth={2.5} /> ATÍPICO
                      </span>
                    )}
                    {isRecurr && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 px-1.5 py-0.5 rounded-md font-semibold">
                        <Repeat2 size={9} strokeWidth={2.5} /> AUTO
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {category && <span className="text-xs text-slate-400 dark:text-slate-500">{category.name}</span>}
                    {t.paymentMethod && (
                      <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                        {payMethod?.image
                          ? <img src={payMethod.image} alt="" className="w-3.5 h-3.5 rounded object-cover" />
                          : PayIcon ? <PayIcon size={10} strokeWidth={2} /> : null
                        }
                        {t.paymentMethod}
                      </span>
                    )}
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* Valor */}
                <div className="text-right flex-shrink-0">
                  <p className={`font-bold text-sm ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                    {isIncome ? '+' : '−'} {fmt(t.amount)}
                  </p>
                </div>

                {/* Ações */}
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150">
                  <IconButton
                    icon={Pencil} variant="ghost" size="sm"
                    onClick={() => setEditTx(t)}
                    title="Editar"
                  />
                  <IconButton
                    icon={Trash2} variant="ghost" size="sm"
                    onClick={() => deleteTransaction(t.id)}
                    title="Remover"
                    className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de edição */}
      <Modal
        isOpen={!!editTx}
        title={editTx?.type === 'income' ? 'Editar Receita' : 'Editar Despesa'}
        onClose={() => setEditTx(null)}
      >
        {editTx && config && (
          <EditTransactionForm
            tx={editTx}
            config={config}
            onClose={() => setEditTx(null)}
            onSave={(updates) => {
              updateTransaction(editTx.id, updates);
              setEditTx(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
};
