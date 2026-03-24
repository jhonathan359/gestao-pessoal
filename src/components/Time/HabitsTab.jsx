import { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X, Flame, Sparkles } from 'lucide-react';
import { useTime } from '../../context/TimeContext';
import { Button, IconButton } from '../shared/Button';
import { Label } from '../shared/Input';

// ─── helpers ─────────────────────────────────────────────────────────────────
const todayStr = () => new Date().toISOString().split('T')[0];

const getLast7Days = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

const getStreak = (habitId, logs) => {
  const today = todayStr();
  const doneDates = new Set(logs.filter(l => l.habitId === habitId).map(l => l.date));
  const todayDone = doneDates.has(today);

  let streak = 0;
  for (let i = todayDone ? 0 : 1; i < 400; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    if (doneDates.has(ds)) streak++;
    else if (i > (todayDone ? 0 : 0)) break;
  }
  return streak;
};

// ─── Sugestões de hábitos rápidos ─────────────────────────────────────────────
const SUGGESTIONS = [
  { emoji: '💧', name: 'Beber 2L de água',       color: '#06b6d4' },
  { emoji: '🥗', name: 'Comer de forma saudável', color: '#10b981' },
  { emoji: '🏋️', name: 'Exercitar',              color: '#ef4444' },
  { emoji: '😴', name: 'Dormir 8h',               color: '#8b5cf6' },
  { emoji: '📚', name: 'Ler 30 minutos',           color: '#f59e0b' },
  { emoji: '🧹', name: 'Organizar a casa',         color: '#f97316' },
  { emoji: '🚶', name: 'Caminhar',                color: '#3b82f6' },
  { emoji: '🧘', name: 'Meditar / Respirar',       color: '#a78bfa' },
  { emoji: '🍎', name: 'Comer fruta',              color: '#84cc16' },
  { emoji: '📵', name: 'Menos tempo de tela',      color: '#6b7280' },
  { emoji: '✍️', name: 'Escrever no diário',       color: '#ec4899' },
  { emoji: '💊', name: 'Tomar remédio / vitamina', color: '#fb7185' },
  { emoji: '🚿', name: 'Banho frio',               color: '#14b8a6' },
  { emoji: '🧺', name: 'Lavar / dobrar roupas',    color: '#d97706' },
  { emoji: '🍳', name: 'Cozinhar em casa',          color: '#059669' },
  { emoji: '💰', name: 'Registrar gastos',          color: '#7c3aed' },
];

const EMOJI_GRID = [
  '💧','🥗','🏋️','😴','📚','🧹','🚶','🧘','🍎','📵',
  '✍️','💊','🚿','🧺','🍳','💰','❤️','🎯','💪','🌙',
  '🏃','🚴','🥦','🫁','🧠','⏰','🎵','😊','🌿','🍽️',
];

const COLORS = [
  '#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6',
  '#ec4899','#06b6d4','#f97316','#84cc16','#a78bfa',
  '#fb7185','#14b8a6','#d97706','#059669','#7c3aed',
];

// ─── Formulário de hábito ─────────────────────────────────────────────────────
function HabitForm({ initial = {}, onSave, onClose }) {
  const [name,   setName]   = useState(initial.name  ?? '');
  const [emoji,  setEmoji]  = useState(initial.emoji ?? '⭐');
  const [color,  setColor]  = useState(initial.color ?? COLORS[0]);
  const [err,    setErr]    = useState('');

  const submit = () => {
    if (!name.trim()) { setErr('Informe o nome do hábito'); return; }
    onSave({ name: name.trim(), emoji, color });
  };

  const inputCls = 'w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all';

  return (
    <div className="space-y-4">
      {err && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          {err}
        </div>
      )}

      <div>
        <Label hint="Ex: Beber água, Exercitar, Lavar louça">Nome do Hábito</Label>
        <input value={name} onChange={e => setName(e.target.value)}
          placeholder="Ex: Beber 2L de água" className={inputCls} />
      </div>

      <div>
        <Label hint="Clique para escolher — ou digite qualquer emoji">Emoji</Label>
        <div className="flex items-center gap-2 mb-2">
          <input value={emoji} onChange={e => setEmoji(e.target.value)}
            className="w-16 text-center text-xl border border-slate-200 dark:border-slate-600 rounded-xl px-2 py-2 bg-white dark:bg-slate-700/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 transition-all"
          />
          <span className="text-xs text-slate-400">← edite ou clique abaixo</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EMOJI_GRID.map(e => (
            <button key={e} type="button" onClick={() => setEmoji(e)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg text-base transition-all cursor-pointer ${
                emoji === e
                  ? 'ring-2 ring-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 scale-110'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}>
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label>Cor</Label>
        <div className="flex flex-wrap gap-2 mt-1">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                color === c ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 scale-110' : 'hover:scale-105'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="button" onClick={submit} variant="primary" icon={Check} className="flex-1 justify-center py-2.5">
          Salvar Hábito
        </Button>
        <Button type="button" onClick={onClose} variant="outline" className="px-5 py-2.5">
          Cancelar
        </Button>
      </div>
    </div>
  );
}

// ─── Card de hábito ───────────────────────────────────────────────────────────
function HabitCard({ habit, logs, onToggle, onEdit, onDelete }) {
  const today   = todayStr();
  const days    = getLast7Days();
  const doneDates = new Set(logs.filter(l => l.habitId === habit.id).map(l => l.date));
  const isDone  = doneDates.has(today);
  const streak  = getStreak(habit.id, logs);

  const streakColor = streak >= 30 ? '#ef4444' : streak >= 7 ? '#f97316' : '#f59e0b';

  return (
    <div className={`relative bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border transition-all duration-300 ${
      isDone
        ? 'border-emerald-200 dark:border-emerald-700/50 bg-emerald-50/40 dark:bg-emerald-900/10'
        : 'border-slate-100 dark:border-slate-700/60 hover:border-slate-200 dark:hover:border-slate-600'
    }`}>
      <div className="flex items-center gap-3">
        {/* Checkbox */}
        <button
          type="button"
          onClick={() => onToggle(habit.id, today)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 cursor-pointer ${
            isDone
              ? 'text-white shadow-md'
              : 'border-2 border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 hover:scale-105'
          }`}
          style={isDone ? { backgroundColor: habit.color, boxShadow: `0 4px 12px ${habit.color}55` } : {}}
        >
          {isDone
            ? <Check size={18} strokeWidth={3} />
            : <span className="text-xl">{habit.emoji}</span>
          }
        </button>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {isDone && (
              <span className="text-base">{habit.emoji}</span>
            )}
            <p className={`text-sm font-semibold truncate ${
              isDone ? 'text-emerald-700 dark:text-emerald-400 line-through opacity-70' : 'text-slate-700 dark:text-slate-200'
            }`}>
              {habit.name}
            </p>
          </div>

          {/* 7 dias */}
          <div className="flex items-center gap-1 mt-1.5">
            {days.map((d, i) => {
              const done = doneDates.has(d);
              const isToday = d === today;
              return (
                <div key={d} title={new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' })}
                  className={`rounded-full transition-all ${isToday ? 'w-3 h-3' : 'w-2.5 h-2.5'}`}
                  style={{
                    backgroundColor: done ? habit.color : '#e2e8f0',
                    opacity: done ? 1 : 0.5,
                    outline: isToday ? `2px solid ${habit.color}` : 'none',
                    outlineOffset: '1px',
                  }}
                />
              );
            })}
            <span className="text-xs text-slate-400 dark:text-slate-500 ml-1">7d</span>
          </div>
        </div>

        {/* Streak */}
        {streak > 0 && (
          <div className="flex flex-col items-center flex-shrink-0">
            <Flame size={16} strokeWidth={2} style={{ color: streakColor }} />
            <span className="text-xs font-bold mt-0.5" style={{ color: streakColor }}>{streak}</span>
          </div>
        )}

        {/* Ações */}
        <div className="flex gap-0.5 flex-shrink-0">
          <IconButton icon={Pencil} size="sm" variant="ghost" onClick={() => onEdit(habit)} title="Editar" />
          <IconButton icon={Trash2} size="sm" variant="ghost" onClick={() => onDelete(habit.id)} title="Excluir"
            className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500" />
        </div>
      </div>
    </div>
  );
}

// ─── HabitsTab principal ──────────────────────────────────────────────────────
export const HabitsTab = () => {
  const { habits, habitLogs, addHabit, updateHabit, deleteHabit, toggleHabitLog } = useTime();
  const [showForm,    setShowForm]    = useState(false);
  const [editHabit,   setEditHabit]   = useState(null);
  const [showSuggest, setShowSuggest] = useState(false);

  const today = todayStr();
  const todayDone  = habits.filter(h => habitLogs.some(l => l.habitId === h.id && l.date === today)).length;
  const totalHabits = habits.length;
  const allDone = totalHabits > 0 && todayDone === totalHabits;

  const dateLabel = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  const handleSave = (data) => {
    if (editHabit) { updateHabit(editHabit.id, data); setEditHabit(null); }
    else           { addHabit(data); setShowForm(false); }
  };

  const handleEdit = (habit) => { setEditHabit(habit); setShowForm(false); setShowSuggest(false); };

  return (
    <div className="space-y-5">

      {/* ── Cabeçalho do dia ── */}
      <div className={`rounded-2xl p-5 border transition-all ${
        allDone
          ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700/50'
          : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/60 shadow-sm'
      }`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide capitalize">
              {dateLabel}
            </p>
            {totalHabits > 0 ? (
              <p className={`text-2xl font-black mt-1 ${allDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-100'}`}>
                {allDone ? '🎉 Todos feitos!' : `${todayDone} de ${totalHabits} feitos`}
              </p>
            ) : (
              <p className="text-lg font-bold text-slate-500 dark:text-slate-400 mt-1">
                Nenhum hábito ainda
              </p>
            )}
            {totalHabits > 0 && (
              <p className="text-xs text-slate-400 mt-1">
                {allDone ? 'Incrível! Continue assim.' : `${totalHabits - todayDone} restante${totalHabits - todayDone !== 1 ? 's' : ''} para hoje`}
              </p>
            )}
          </div>

          {/* Barra de progresso circular */}
          {totalHabits > 0 && (
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none"
                  stroke={allDone ? '#10b981' : '#3b82f6'}
                  strokeWidth="3"
                  strokeDasharray={`${(todayDone / totalHabits) * 100} 100`}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-700 dark:text-slate-200">
                {Math.round((todayDone / totalHabits) * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Lista de hábitos ── */}
      {habits.length > 0 && (
        <div className="space-y-2.5">
          {habits.map(habit => (
            <HabitCard
              key={habit.id}
              habit={habit}
              logs={habitLogs}
              onToggle={toggleHabitLog}
              onEdit={handleEdit}
              onDelete={deleteHabit}
            />
          ))}
        </div>
      )}

      {/* ── Formulário inline de novo/editar hábito ── */}
      {(showForm || editHabit) && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">
            {editHabit ? 'Editar Hábito' : 'Novo Hábito'}
          </h3>
          <HabitForm
            initial={editHabit ?? {}}
            onSave={handleSave}
            onClose={() => { setShowForm(false); setEditHabit(null); }}
          />
        </div>
      )}

      {/* ── Botões de ação ── */}
      {!showForm && !editHabit && (
        <div className="flex gap-3 flex-wrap">
          <Button type="button" onClick={() => { setShowForm(true); setShowSuggest(false); }}
            variant="primary" icon={Plus}>
            Criar Hábito
          </Button>
          <Button type="button" onClick={() => setShowSuggest(p => !p)}
            variant="secondary" icon={Sparkles}>
            Sugestões Prontas
          </Button>
        </div>
      )}

      {/* ── Painel de sugestões ── */}
      {showSuggest && !showForm && !editHabit && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">
              Sugestões para você mudar de vida
            </h3>
            <button type="button" onClick={() => setShowSuggest(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
              <X size={15} strokeWidth={2.5} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUGGESTIONS.map(s => {
              const alreadyAdded = habits.some(h => h.name === s.name);
              return (
                <button key={s.name} type="button"
                  disabled={alreadyAdded}
                  onClick={() => { addHabit({ name: s.name, emoji: s.emoji, color: s.color }); }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
                    alreadyAdded
                      ? 'border-emerald-200 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-900/10 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <span className="text-2xl flex-shrink-0">{s.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{s.name}</p>
                  </div>
                  <div className="ml-auto flex-shrink-0">
                    {alreadyAdded
                      ? <Check size={14} strokeWidth={2.5} className="text-emerald-500" />
                      : <Plus size={14} strokeWidth={2.5} className="text-slate-400" />
                    }
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Estado vazio ── */}
      {habits.length === 0 && !showForm && !showSuggest && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 shadow-sm border border-slate-100 dark:border-slate-700/60 text-center">
          <p className="text-4xl mb-3">🌱</p>
          <p className="text-slate-600 dark:text-slate-300 font-semibold text-sm">Comece a construir sua nova rotina</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 mb-6 max-w-xs mx-auto">
            Pequenos hábitos diários são a base de uma vida saudável. Adicione os seus e marque cada dia!
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Button type="button" onClick={() => { setShowSuggest(true); }} variant="primary" icon={Sparkles}>
              Ver Sugestões
            </Button>
            <Button type="button" onClick={() => setShowForm(true)} variant="outline" icon={Plus}>
              Criar do zero
            </Button>
          </div>
        </div>
      )}

      {/* ── Resumo semanal de hábitos ── */}
      {habits.length > 0 && (
        <WeeklySummary habits={habits} habitLogs={habitLogs} />
      )}
    </div>
  );
};

// ─── Resumo semanal ───────────────────────────────────────────────────────────
function WeeklySummary({ habits, habitLogs }) {
  const days = getLast7Days();

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">
        Calendário da Semana
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="text-left text-xs text-slate-400 dark:text-slate-500 font-semibold pb-3 pr-4 min-w-36">
                Hábito
              </th>
              {days.map(d => {
                const isToday = d === todayStr();
                const label = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' });
                return (
                  <th key={d} className="text-center pb-3 px-1 w-10">
                    <span className={`text-[10px] font-bold uppercase ${
                      isToday ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                    }`}>{label}</span>
                  </th>
                );
              })}
              <th className="text-center pb-3 px-2 text-[10px] font-bold text-slate-400 uppercase">%</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/40">
            {habits.map(habit => {
              const doneDates = new Set(habitLogs.filter(l => l.habitId === habit.id).map(l => l.date));
              const weekDone = days.filter(d => doneDates.has(d)).length;
              const pct = Math.round((weekDone / 7) * 100);
              return (
                <tr key={habit.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors">
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{habit.emoji}</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate max-w-28">
                        {habit.name}
                      </span>
                    </div>
                  </td>
                  {days.map(d => {
                    const done = doneDates.has(d);
                    const isToday = d === todayStr();
                    return (
                      <td key={d} className="text-center px-1 py-2.5">
                        <div className={`w-6 h-6 rounded-full mx-auto flex items-center justify-center transition-all ${
                          done
                            ? 'text-white shadow-sm'
                            : isToday
                            ? 'border-2 border-dashed border-slate-300 dark:border-slate-600'
                            : 'bg-slate-100 dark:bg-slate-700'
                        }`}
                        style={done ? { backgroundColor: habit.color } : {}}>
                          {done && <Check size={11} strokeWidth={3} />}
                        </div>
                      </td>
                    );
                  })}
                  <td className="text-center px-2 py-2.5">
                    <span className={`text-xs font-bold ${
                      pct >= 80 ? 'text-emerald-600 dark:text-emerald-400' :
                      pct >= 50 ? 'text-amber-600 dark:text-amber-400' :
                      'text-slate-400 dark:text-slate-500'
                    }`}>{pct}%</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
