import { useState } from 'react';
import { Target, Plus, Trash2, Pencil, Check, X, Calendar } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { DatePicker } from '../shared/DatePicker';
import { Label } from '../shared/Input';
import { Button, IconButton } from '../shared/Button';

const GOAL_COLORS = ['#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#f97316'];

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const inputCls = 'w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all';

function GoalForm({ initial = {}, onSave, onCancel }) {
  const [name,     setName]     = useState(initial.name ?? '');
  const [target,   setTarget]   = useState(initial.targetAmount ?? '');
  const [saved,    setSaved]    = useState(initial.savedAmount ?? '');
  const [deadline, setDeadline] = useState(initial.deadline ?? '');
  const [color,    setColor]    = useState(initial.color ?? GOAL_COLORS[0]);
  const [notes,    setNotes]    = useState(initial.notes ?? '');
  const [err,      setErr]      = useState('');

  const submit = () => {
    if (!name.trim())                     { setErr('Informe um nome para a meta'); return; }
    const t = parseFloat(target);
    if (!t || t <= 0)                     { setErr('Informe o valor alvo'); return; }
    onSave({
      name: name.trim(),
      targetAmount: t,
      savedAmount: parseFloat(saved) || 0,
      deadline: deadline || null,
      color,
      notes: notes.trim(),
    });
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">
        {initial.id ? 'Editar Meta' : 'Nova Meta'}
      </h3>

      {err && (
        <div className="mb-4 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          {err}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label hint="Nome claro para identificar o objetivo — ex: Viagem Europa, Fundo de emergência, Notebook">Nome</Label>
          <input value={name} onChange={e => setName(e.target.value)}
            placeholder="Ex: Viagem, Reserva de emergência, Carro..."
            className={inputCls} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label hint="Total que precisa ser acumulado para atingir esta meta">Valor Alvo (R$)</Label>
            <input type="number" value={target} onChange={e => setTarget(e.target.value)}
              min="0.01" step="100" placeholder="0,00" className={inputCls} />
          </div>
          <div>
            <Label hint="Quanto você já tem reservado. Clique no valor no card para atualizar depois">Já Guardado (R$)</Label>
            <input type="number" value={saved} onChange={e => setSaved(e.target.value)}
              min="0" step="100" placeholder="0,00" className={inputCls} />
          </div>
        </div>

        <div>
          <Label hint="Data limite para atingir a meta. Opcional, mas ajuda no planejamento e exibe contagem regressiva">Prazo (opcional)</Label>
          <DatePicker value={deadline} onChange={setDeadline} />
        </div>

        <div>
          <Label hint="Cor de identificação visual desta meta no painel">Cor</Label>
          <div className="flex gap-2 flex-wrap mt-1">
            {GOAL_COLORS.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                  color === c ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 scale-110' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <Label hint="Notas extras sobre a meta — motivação, estratégia ou qualquer detalhe relevante">Observações</Label>
          <input value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="Opcional" className={inputCls} />
        </div>

        <div className="flex gap-3">
          <Button type="button" onClick={submit} variant="primary" icon={Check} className="flex-1 justify-center py-2.5">
            Salvar
          </Button>
          <Button type="button" onClick={onCancel} variant="outline" className="px-5 py-2.5">
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}

function GoalCard({ goal, onEdit, onDelete, onUpdateSaved }) {
  const [editing,  setEditing]  = useState(false);
  const [newSaved, setNewSaved] = useState('');

  const pct       = goal.targetAmount > 0 ? Math.min((goal.savedAmount / goal.targetAmount) * 100, 100) : 0;
  const done      = pct >= 100;
  const remaining = Math.max(goal.targetAmount - goal.savedAmount, 0);
  const daysLeft  = goal.deadline
    ? Math.ceil((new Date(goal.deadline + 'T12:00:00') - new Date()) / 86400000)
    : null;

  const confirmSaved = () => {
    const v = parseFloat(newSaved);
    if (!isNaN(v) && v >= 0) onUpdateSaved(goal.id, v);
    setEditing(false);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: goal.color + '22' }}>
            <Target size={17} strokeWidth={2} style={{ color: goal.color }} />
          </div>
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-100 text-sm leading-tight">{goal.name}</p>
            {daysLeft !== null && (
              <p className={`text-xs mt-0.5 flex items-center gap-1 ${
                daysLeft < 0 ? 'text-red-500' : daysLeft < 30 ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'
              }`}>
                <Calendar size={10} strokeWidth={2} />
                {daysLeft < 0
                  ? `Venceu há ${Math.abs(daysLeft)}d`
                  : daysLeft === 0 ? 'Vence hoje'
                  : `${daysLeft}d restantes`}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-0.5">
          <IconButton icon={Pencil} size="sm" variant="ghost" onClick={() => onEdit(goal)} title="Editar" />
          <IconButton icon={Trash2} size="sm" variant="ghost" onClick={() => onDelete(goal.id)} title="Excluir"
            className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500" />
        </div>
      </div>

      {/* Barra de progresso */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-slate-500 dark:text-slate-400">{pct.toFixed(1)}% concluído</span>
          {done
            ? <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Concluído!</span>
            : <span className="text-slate-500 dark:text-slate-400">faltam {fmt(remaining)}</span>
          }
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, backgroundColor: goal.color }} />
        </div>
      </div>

      {/* Valor guardado / total */}
      <div className="flex items-center justify-between gap-2">
        {editing ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              type="number"
              autoFocus
              defaultValue={goal.savedAmount}
              onChange={e => setNewSaved(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') confirmSaved(); if (e.key === 'Escape') setEditing(false); }}
              className="flex-1 border border-slate-200 dark:border-slate-600 rounded-lg px-2.5 py-1.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
            />
            <button type="button" onClick={confirmSaved}
              className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors cursor-pointer">
              <Check size={12} strokeWidth={2.5} />
            </button>
            <button type="button" onClick={() => setEditing(false)}
              className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer">
              <X size={12} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <button type="button"
            onClick={() => { setNewSaved(String(goal.savedAmount)); setEditing(true); }}
            className="text-left hover:opacity-75 transition-opacity cursor-pointer"
            title="Clique para atualizar o valor guardado"
          >
            <span className="font-bold text-sm" style={{ color: goal.color }}>{fmt(goal.savedAmount)}</span>
            <span className="text-xs text-slate-400 dark:text-slate-500"> / {fmt(goal.targetAmount)}</span>
          </button>
        )}
        {goal.notes && !editing && (
          <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[120px]">{goal.notes}</p>
        )}
      </div>
    </div>
  );
}

export const Goals = () => {
  const { goals, addGoal, updateGoal, deleteGoal } = useFinancial();
  const [showForm,     setShowForm]     = useState(false);
  const [editingGoal,  setEditingGoal]  = useState(null);

  const handleSave = (data) => {
    if (editingGoal) { updateGoal(editingGoal.id, data); setEditingGoal(null); }
    else             { addGoal(data); setShowForm(false); }
  };

  const handleEdit = (goal) => { setEditingGoal(goal); setShowForm(false); };

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved  = goals.reduce((s, g) => s + g.savedAmount,  0);
  const doneCount   = goals.filter(g => g.savedAmount >= g.targetAmount).length;

  return (
    <div className="space-y-5">
      {/* Cards de resumo */}
      {goals.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total das Metas', value: fmt(totalTarget), sub: `${goals.length} meta${goals.length !== 1 ? 's' : ''}` },
            { label: 'Total Guardado',  value: fmt(totalSaved),  sub: totalTarget > 0 ? `${((totalSaved / totalTarget) * 100).toFixed(1)}% do total` : '—' },
            { label: 'Concluídas',      value: doneCount,        sub: `de ${goals.length} meta${goals.length !== 1 ? 's' : ''}` },
          ].map(k => (
            <div key={k.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">{k.label}</p>
              <p className="text-xl font-bold text-slate-700 dark:text-slate-100">{k.value}</p>
              <p className="text-xs text-slate-400 mt-1">{k.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Formulário de criação / edição */}
      {(showForm || editingGoal) && (
        <GoalForm
          initial={editingGoal ?? {}}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditingGoal(null); }}
        />
      )}

      {/* Grid de metas */}
      {goals.length > 0 ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {goals.map(g => (
              <GoalCard
                key={g.id}
                goal={g}
                onEdit={handleEdit}
                onDelete={deleteGoal}
                onUpdateSaved={(id, v) => updateGoal(id, { savedAmount: v })}
              />
            ))}
          </div>
          {!showForm && !editingGoal && (
            <Button type="button" onClick={() => setShowForm(true)} variant="primary" icon={Plus}>
              Nova Meta
            </Button>
          )}
        </>
      ) : !showForm && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 shadow-sm border border-slate-100 dark:border-slate-700/60 text-center">
          <Target size={40} strokeWidth={1.5} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Nenhuma meta criada</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 mb-5">
            Defina objetivos e acompanhe seu progresso
          </p>
          <Button type="button" onClick={() => setShowForm(true)} variant="primary" icon={Plus}>
            Criar Primeira Meta
          </Button>
        </div>
      )}
    </div>
  );
};
