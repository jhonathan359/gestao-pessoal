import { useState } from 'react';
import { CreditCard, Plus, Trash2, Pencil, Check, X, TrendingDown, DollarSign, Calendar, AlertTriangle, ChevronDown, ChevronUp, Ban } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { Button, IconButton } from '../shared/Button';
import { Label } from '../shared/Input';
import { NumberInput } from '../shared/NumberInput';
import { DatePicker } from '../shared/DatePicker';
import { Modal } from '../shared/Modal';

const DEBT_COLORS = ['#ef4444','#f97316','#f59e0b','#8b5cf6','#3b82f6','#ec4899','#10b981','#06b6d4'];

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const fmtPct = (v) => `${Number(v).toFixed(2)}%`;

const monthsToPayoff = (balance, monthlyRate, payment) => {
  if (balance <= 0) return 0;
  if (payment <= 0) return Infinity;
  if (monthlyRate === 0) return Math.ceil(balance / payment);
  const r = monthlyRate / 100;
  if (payment <= balance * r) return Infinity;
  return Math.ceil(-Math.log(1 - (r * balance) / payment) / Math.log(1 + r));
};

const estimatedTotalInterest = (balance, monthlyRate, payment) => {
  const months = monthsToPayoff(balance, monthlyRate, payment);
  if (!isFinite(months) || months <= 0) return null;
  return Math.max(0, payment * months - balance);
};

const inputCls = 'w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all';

// ─── Formulário de dívida ────────────────────────────────────────────────────
function DebtForm({ initial = {}, onSave, onCancel }) {
  const [name,       setName]       = useState(initial.name ?? '');
  const [creditor,   setCreditor]   = useState(initial.creditor ?? '');
  const [origAmount, setOrigAmount] = useState(initial.originalAmount ?? '');
  const [remaining,  setRemaining]  = useState(initial.remainingBalance ?? '');
  const [rate,       setRate]       = useState(initial.monthlyRate ?? '');
  const [minPay,     setMinPay]     = useState(initial.minPayment ?? '');
  const [dueDay,     setDueDay]     = useState(initial.dueDay ?? '');
  const [notes,      setNotes]      = useState(initial.notes ?? '');
  const [color,      setColor]      = useState(initial.color ?? DEBT_COLORS[0]);
  const [err,        setErr]        = useState('');

  const submit = () => {
    if (!name.trim())               { setErr('Informe um nome para a dívida'); return; }
    const rem = parseFloat(remaining);
    if (!rem || rem < 0)            { setErr('Informe o saldo devedor'); return; }
    const orig = parseFloat(origAmount) || rem;
    onSave({
      name: name.trim(),
      creditor: creditor.trim() || null,
      originalAmount: orig,
      remainingBalance: rem,
      monthlyRate: parseFloat(rate) || 0,
      minPayment: parseFloat(minPay) || 0,
      dueDay: parseInt(dueDay, 10) || null,
      notes: notes.trim() || null,
      color,
    });
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">
        {initial.id ? 'Editar Dívida' : 'Nova Dívida'}
      </h3>

      {err && (
        <div className="mb-4 flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          <Ban size={13} strokeWidth={2} /> {err}
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label hint="Ex: Cartão Nubank, Empréstimo CEF, Cheque Especial">Nome da Dívida</Label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Cartão Nubank" className={inputCls} />
          </div>
          <div>
            <Label hint="Banco, financeira ou pessoa para quem deve">Credor (opcional)</Label>
            <input value={creditor} onChange={e => setCreditor(e.target.value)} placeholder="Ex: Nubank, Caixa" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label hint="Valor total da dívida quando foi contraída">Valor Original (R$)</Label>
            <NumberInput value={origAmount === '' ? '' : parseFloat(origAmount)} onChange={v => setOrigAmount(v === '' ? '' : String(v))} step={100} min={0} decimals={2} prefix="R$" placeholder="0,00" />
          </div>
          <div>
            <Label hint="Quanto ainda falta pagar hoje">Saldo Devedor (R$)</Label>
            <NumberInput value={remaining === '' ? '' : parseFloat(remaining)} onChange={v => setRemaining(v === '' ? '' : String(v))} step={100} min={0} decimals={2} prefix="R$" placeholder="0,00" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label hint="Juros cobrados por mês sobre o saldo devedor">Taxa Mensal (%)</Label>
            <NumberInput value={rate === '' ? '' : parseFloat(rate)} onChange={v => setRate(v === '' ? '' : String(v))} step={0.1} min={0} decimals={2} placeholder="0,00" />
          </div>
          <div>
            <Label hint="Valor mínimo pago por mês — use um valor maior para quitar mais rápido">Pgto Mensal (R$)</Label>
            <NumberInput value={minPay === '' ? '' : parseFloat(minPay)} onChange={v => setMinPay(v === '' ? '' : String(v))} step={10} min={0} decimals={2} prefix="R$" placeholder="0,00" />
          </div>
          <div>
            <Label hint="Dia do mês em que vence a parcela">Vencimento (dia)</Label>
            <input type="number" min={1} max={31} value={dueDay} onChange={e => setDueDay(e.target.value)} placeholder="Ex: 10" className={inputCls} />
          </div>
        </div>

        <div>
          <Label hint="Notas adicionais sobre a dívida">Observações</Label>
          <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Opcional" className={inputCls} />
        </div>

        <div>
          <Label>Cor</Label>
          <div className="flex gap-2 flex-wrap mt-1">
            {DEBT_COLORS.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${color === c ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 scale-110' : 'hover:scale-105'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="button" onClick={submit} variant="danger" icon={Check} className="flex-1 justify-center py-2.5">Salvar</Button>
          <Button type="button" onClick={onCancel} variant="outline" className="px-5 py-2.5">Cancelar</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal de pagamento ───────────────────────────────────────────────────────
function PaymentModal({ debt, onClose, onConfirm }) {
  const [amount, setAmount] = useState(debt.minPayment || '');
  const [date,   setDate]   = useState(new Date().toISOString().split('T')[0]);
  const [note,   setNote]   = useState('');
  const [err,    setErr]    = useState('');

  const submit = () => {
    const v = parseFloat(amount);
    if (!v || v <= 0) { setErr('Informe um valor válido'); return; }
    if (v > debt.remainingBalance) { setErr('Valor maior que o saldo devedor'); return; }
    onConfirm({ amount: v, date, note: note.trim() || null });
    onClose();
  };

  return (
    <div className="space-y-4">
      {err && (
        <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          <Ban size={13} /> {err}
        </div>
      )}
      <div>
        <Label hint="Valor que está sendo pago agora">Valor do Pagamento (R$)</Label>
        <NumberInput
          value={amount === '' ? '' : parseFloat(amount)}
          onChange={v => { setAmount(v === '' ? '' : String(v)); setErr(''); }}
          step={10} min={0.01} decimals={2} prefix="R$" placeholder="0,00"
        />
        <p className="text-xs text-slate-400 mt-1">Saldo atual: {fmt(debt.remainingBalance)}</p>
      </div>
      <div>
        <Label>Data do Pagamento</Label>
        <DatePicker value={date} onChange={setDate} />
      </div>
      <div>
        <Label>Observação (opcional)</Label>
        <input
          value={note} onChange={e => setNote(e.target.value)}
          placeholder="Ex: Parcela 3/12"
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-1">
        <Button type="button" onClick={submit} variant="primary" icon={Check} className="flex-1 justify-center py-2.5">Confirmar Pagamento</Button>
        <Button type="button" onClick={onClose} variant="outline" className="px-5 py-2.5">Cancelar</Button>
      </div>
    </div>
  );
}

// ─── Card de dívida ───────────────────────────────────────────────────────────
function DebtCard({ debt, onEdit, onDelete, onPayment }) {
  const [expanded, setExpanded] = useState(false);

  const paidAmount = debt.originalAmount - debt.remainingBalance;
  const paidPct    = debt.originalAmount > 0 ? Math.min((paidAmount / debt.originalAmount) * 100, 100) : 0;
  const done       = debt.remainingBalance <= 0;

  const months    = monthsToPayoff(debt.remainingBalance, debt.monthlyRate, debt.minPayment);
  const interest  = estimatedTotalInterest(debt.remainingBalance, debt.monthlyRate, debt.minPayment);
  const isNoPay   = !isFinite(months);
  const isHighRate = debt.monthlyRate >= 5;

  const payoffLabel = done
    ? 'Quitada!'
    : isNoPay
    ? 'Nunca quita'
    : months === 0
    ? 'Quitada!'
    : `${months} mes${months !== 1 ? 'es' : ''} restante${months !== 1 ? 's' : ''}`;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: debt.color + '22' }}>
            <CreditCard size={16} strokeWidth={2} style={{ color: debt.color }} />
          </div>
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-100 text-sm leading-tight">{debt.name}</p>
            {debt.creditor && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{debt.creditor}</p>}
          </div>
        </div>
        <div className="flex gap-0.5">
          {!done && (
            <button type="button" onClick={() => onPayment(debt)}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors cursor-pointer">
              Pagar
            </button>
          )}
          <IconButton icon={Pencil} size="sm" variant="ghost" onClick={() => onEdit(debt)} title="Editar" />
          <IconButton icon={Trash2} size="sm" variant="ghost" onClick={() => onDelete(debt.id)} title="Excluir"
            className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500" />
        </div>
      </div>

      {/* Alertas */}
      {isHighRate && !done && (
        <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2.5 py-1.5 rounded-lg mb-3 border border-amber-200 dark:border-amber-800/50">
          <AlertTriangle size={11} strokeWidth={2.5} />
          Taxa alta ({fmtPct(debt.monthlyRate)}/mês) — quite com urgência
        </div>
      )}
      {isNoPay && !done && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2.5 py-1.5 rounded-lg mb-3 border border-red-200 dark:border-red-800/50">
          <AlertTriangle size={11} strokeWidth={2.5} />
          Pagamento mínimo não cobre os juros!
        </div>
      )}

      {/* Progresso */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-slate-500 dark:text-slate-400">{paidPct.toFixed(1)}% pago</span>
          {done
            ? <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Quitada!</span>
            : <span className="text-slate-500 dark:text-slate-400">{fmt(debt.remainingBalance)} restante</span>}
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${paidPct}%`, backgroundColor: done ? '#10b981' : debt.color }} />
        </div>
      </div>

      {/* Valores principais */}
      <div className="flex items-end justify-between">
        <div>
          <span className="font-bold text-sm" style={{ color: done ? '#10b981' : debt.color }}>{fmt(debt.remainingBalance)}</span>
          <span className="text-xs text-slate-400 dark:text-slate-500"> / {fmt(debt.originalAmount)}</span>
        </div>
        {debt.dueDay && !done && (
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Calendar size={11} strokeWidth={2} />
            dia {debt.dueDay}
          </div>
        )}
      </div>

      {/* Stats compactas */}
      {!done && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl px-2.5 py-2 text-center">
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">Taxa</p>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">{fmtPct(debt.monthlyRate)}/m</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl px-2.5 py-2 text-center">
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">Parcela</p>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">{debt.minPayment > 0 ? fmt(debt.minPayment) : '—'}</p>
          </div>
          <div className={`rounded-xl px-2.5 py-2 text-center ${isNoPay ? 'bg-red-50 dark:bg-red-900/20' : 'bg-slate-50 dark:bg-slate-700/50'}`}>
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">Quitação</p>
            <p className={`text-xs font-bold mt-0.5 ${isNoPay ? 'text-red-500' : 'text-slate-700 dark:text-slate-200'}`}>{payoffLabel}</p>
          </div>
        </div>
      )}

      {/* Juros total estimado */}
      {interest !== null && !done && (
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <span>Juros estimado no período:</span>
          <span className="font-semibold text-red-500 dark:text-red-400">{fmt(interest)}</span>
        </div>
      )}

      {/* Histórico de pagamentos */}
      {debt.payments && debt.payments.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setExpanded(p => !p)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer transition-colors">
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {debt.payments.length} pagamento{debt.payments.length !== 1 ? 's' : ''} registrado{debt.payments.length !== 1 ? 's' : ''}
          </button>
          {expanded && (
            <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
              {[...debt.payments].reverse().map(p => (
                <div key={p.id} className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <span className="text-slate-500 dark:text-slate-400">{new Date(p.date + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                  {p.note && <span className="text-slate-400 truncate max-w-[80px]">{p.note}</span>}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{fmt(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export const Debts = () => {
  const { debts, addDebt, updateDebt, deleteDebt, addDebtPayment } = useFinancial();
  const [showForm,    setShowForm]    = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);
  const [payDebt,     setPayDebt]     = useState(null);

  const handleSave = (data) => {
    if (editingDebt) { updateDebt(editingDebt.id, data); setEditingDebt(null); }
    else             { addDebt(data); setShowForm(false); }
  };

  const handleEdit = (debt) => { setEditingDebt(debt); setShowForm(false); };

  const activeDebts  = debts.filter(d => d.remainingBalance > 0);
  const paidDebts    = debts.filter(d => d.remainingBalance <= 0);
  const totalDebt    = activeDebts.reduce((s, d) => s + d.remainingBalance, 0);
  const totalMonthly = activeDebts.reduce((s, d) => s + (d.minPayment || 0), 0);
  const totalInterest = activeDebts.reduce((s, d) => {
    const i = estimatedTotalInterest(d.remainingBalance, d.monthlyRate, d.minPayment);
    return s + (i ?? 0);
  }, 0);

  return (
    <div className="space-y-5">
      {/* Cards de resumo */}
      {debts.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Dívida Total',        value: fmt(totalDebt),    sub: `${activeDebts.length} dívida${activeDebts.length !== 1 ? 's' : ''} ativa${activeDebts.length !== 1 ? 's' : ''}`, color: 'text-red-500' },
            { label: 'Juros Estimados',     value: fmt(totalInterest), sub: 'no período de quitação',                                                                                         color: 'text-amber-500' },
            { label: 'Compromisso Mensal',  value: fmt(totalMonthly),  sub: 'soma dos pagamentos mínimos',                                                                                    color: 'text-violet-600 dark:text-violet-400' },
          ].map(k => (
            <div key={k.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">{k.label}</p>
              <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
              <p className="text-xs text-slate-400 mt-1">{k.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Formulário criação / edição */}
      {(showForm || editingDebt) && (
        <DebtForm
          initial={editingDebt ?? {}}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditingDebt(null); }}
        />
      )}

      {/* Lista de dívidas ativas */}
      {activeDebts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeDebts.map(d => (
              <DebtCard
                key={d.id}
                debt={d}
                onEdit={handleEdit}
                onDelete={deleteDebt}
                onPayment={setPayDebt}
              />
            ))}
          </div>
          {!showForm && !editingDebt && (
            <Button type="button" onClick={() => setShowForm(true)} variant="danger" icon={Plus}>
              Nova Dívida
            </Button>
          )}
        </>
      ) : !showForm && !editingDebt && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 shadow-sm border border-slate-100 dark:border-slate-700/60 text-center">
          <TrendingDown size={40} strokeWidth={1.5} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Nenhuma dívida cadastrada</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 mb-5">
            Cadastre suas dívidas para acompanhar o progresso de quitação
          </p>
          <Button type="button" onClick={() => setShowForm(true)} variant="danger" icon={Plus}>
            Cadastrar Dívida
          </Button>
        </div>
      )}

      {/* Dívidas quitadas */}
      {paidDebts.length > 0 && (
        <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-5 border border-emerald-200 dark:border-emerald-700/40">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide mb-3">
            Dívidas Quitadas ({paidDebts.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {paidDebts.map(d => (
              <div key={d.id} className="flex items-center gap-1.5 bg-white dark:bg-slate-800 rounded-xl px-3 py-1.5 text-xs border border-emerald-200 dark:border-emerald-700/40 group">
                <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">{d.name}</span>
                <span className="text-slate-400 dark:text-slate-500">{fmt(d.originalAmount)}</span>
                <button type="button" onClick={() => deleteDebt(d.id)}
                  className="ml-1 text-slate-300 dark:text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                  <X size={11} strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de pagamento */}
      <Modal isOpen={!!payDebt} title={`Registrar Pagamento — ${payDebt?.name}`} onClose={() => setPayDebt(null)}>
        {payDebt && (
          <PaymentModal
            debt={payDebt}
            onClose={() => setPayDebt(null)}
            onConfirm={(payment) => {
              addDebtPayment(payDebt.id, payment);
              setPayDebt(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
};
