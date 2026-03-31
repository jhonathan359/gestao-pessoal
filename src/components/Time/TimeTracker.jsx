import { useState, useEffect, useRef } from 'react';
import {
  Play, Pause, RotateCcw, Plus, Trash2, Pencil,
  Check, X, ChevronDown, ChevronUp, Clock, Timer, Tag, CalendarCheck, CalendarDays,
} from 'lucide-react';
import { HabitsTab } from './HabitsTab';
import { WeekPlanner } from './WeekPlanner';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { useTime } from '../../context/TimeContext';
import { Button, IconButton } from '../shared/Button';
import { Label } from '../shared/Input';
import { Modal } from '../shared/Modal';
import { DatePicker } from '../shared/DatePicker';

// ─── helpers ─────────────────────────────────────────────────────────────────
const todayStr = () => new Date().toISOString().split('T')[0];

const fmtTimer = (secs) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const fmtDuration = (mins) => {
  if (!mins || mins <= 0) return '0min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
};

const getEntriesFrom = (entries, days) => {
  if (days >= 3650) return entries;
  const from = new Date();
  from.setDate(from.getDate() - days + 1);
  from.setHours(0, 0, 0, 0);
  return entries.filter(e => new Date(e.date + 'T12:00:00') >= from);
};

const sumMins = (entries) => entries.reduce((s, e) => s + (e.duration || 0), 0);

const inputCls = 'w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all';

// ─── Category pills ───────────────────────────────────────────────────────────
function CatPills({ categories, value, onChange, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map(c => (
        <button key={c.id} type="button"
          onClick={() => onChange(c.id)}
          disabled={disabled}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            value === c.id
              ? 'text-white border-transparent shadow-sm'
              : 'bg-white dark:bg-slate-700/60 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
          }`}
          style={value === c.id ? { backgroundColor: c.color, borderColor: c.color } : {}}
        >
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}

// ─── Entry Form (manual / edit) ───────────────────────────────────────────────
function EntryForm({ initial = {}, categories, onSave, onClose }) {
  const [catId, setCatId]   = useState(initial.categoryId || categories[0]?.id || '');
  const [desc,  setDesc]    = useState(initial.description || '');
  const [date,  setDate]    = useState(initial.date || todayStr());
  const [hours, setHours]   = useState(initial.duration != null ? String(Math.floor(initial.duration / 60)) : '');
  const [mins,  setMins]    = useState(initial.duration != null ? String(initial.duration % 60) : '30');
  const [err,   setErr]     = useState('');

  const submit = () => {
    const h = parseInt(hours, 10) || 0;
    const m = parseInt(mins, 10) || 0;
    const duration = h * 60 + m;
    if (duration <= 0) { setErr('Informe uma duração válida'); return; }
    if (!catId)        { setErr('Selecione uma categoria'); return; }
    onSave({ categoryId: catId, description: desc.trim() || null, date, duration });
  };

  return (
    <div className="space-y-4">
      {err && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800">
          {err}
        </div>
      )}

      <div>
        <Label>Categoria</Label>
        <div className="mt-1.5">
          <CatPills categories={categories} value={catId} onChange={id => { setCatId(id); setErr(''); }} />
        </div>
      </div>

      <div>
        <Label>Data</Label>
        <DatePicker value={date} onChange={setDate} />
      </div>

      <div>
        <Label hint="Quanto tempo foi dedicado a esta atividade">Duração</Label>
        <div className="flex gap-2 items-center">
          <input type="number" min="0" max="23" value={hours}
            onChange={e => setHours(e.target.value)}
            placeholder="0"
            className="w-20 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm text-center bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
          />
          <span className="text-slate-500 dark:text-slate-400 font-semibold text-sm">h</span>
          <input type="number" min="0" max="59" value={mins}
            onChange={e => setMins(e.target.value)}
            placeholder="30"
            className="w-20 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm text-center bg-white dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
          />
          <span className="text-slate-500 dark:text-slate-400 font-semibold text-sm">min</span>
        </div>
      </div>

      <div>
        <Label hint="Ex: Reunião com cliente, Estudando React, Treino na academia">Descrição</Label>
        <input value={desc} onChange={e => setDesc(e.target.value)}
          placeholder="Opcional" className={inputCls} />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="button" onClick={submit} variant="primary" icon={Check} className="flex-1 justify-center py-2.5">
          Salvar
        </Button>
        <Button type="button" onClick={onClose} variant="outline" className="px-5 py-2.5">
          Cancelar
        </Button>
      </div>
    </div>
  );
}

// ─── Cronômetro ───────────────────────────────────────────────────────────────
function TimerPanel({ categories, onSave }) {
  const [running,  setRunning]  = useState(false);
  const [elapsed,  setElapsed]  = useState(0);   // segundos
  const [catId,    setCatId]    = useState(categories[0]?.id || '');
  const [desc,     setDesc]     = useState('');
  const startRef   = useRef(null);
  const intervalRef = useRef(null);
  const elapsedRef  = useRef(0);

  // Sincroniza ref para uso no efeito sem stale closure
  useEffect(() => { elapsedRef.current = elapsed; }, [elapsed]);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now() - elapsedRef.current * 1000;
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const handleSave = () => {
    setRunning(false);
    const duration = Math.round(elapsedRef.current / 60);
    if (duration < 1) { setElapsed(0); return; }
    onSave({ categoryId: catId, description: desc.trim() || null, date: todayStr(), duration });
    setElapsed(0);
    setDesc('');
  };

  const handleReset = () => { setRunning(false); setElapsed(0); };

  const cat = categories.find(c => c.id === catId);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-5">
        <Timer size={15} strokeWidth={2} className="text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">
          Cronômetro
        </h3>
        {running && (
          <span className="ml-auto flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Gravando
          </span>
        )}
      </div>

      {/* Display grande */}
      <div className="flex-1 flex flex-col items-center justify-center py-4">
        <p
          className="text-7xl font-black tabular-nums tracking-tight transition-colors duration-500 select-none"
          style={{ color: running ? (cat?.color ?? '#10b981') : '#94a3b8' }}
        >
          {fmtTimer(elapsed)}
        </p>
        {elapsed > 0 && !running && (
          <p className="text-xs text-slate-400 mt-2">Pausado — {fmtDuration(Math.round(elapsed / 60))}</p>
        )}
      </div>

      {/* Categoria */}
      <div className="mb-4">
        <CatPills categories={categories} value={catId} onChange={setCatId} disabled={running && elapsed > 0} />
      </div>

      {/* Descrição */}
      <input
        type="text"
        value={desc}
        onChange={e => setDesc(e.target.value)}
        placeholder="O que você está fazendo? (opcional)"
        className={inputCls + ' mb-4'}
      />

      {/* Controles */}
      <div className="flex gap-2">
        {!running ? (
          <Button
            type="button"
            onClick={() => setRunning(true)}
            variant="primary"
            icon={elapsed > 0 ? Play : Play}
            className="flex-1 justify-center py-3"
          >
            {elapsed > 0 ? 'Retomar' : 'Iniciar'}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => setRunning(false)}
            variant="secondary"
            icon={Pause}
            className="flex-1 justify-center py-3"
          >
            Pausar
          </Button>
        )}

        {elapsed > 0 && (
          <>
            <Button
              type="button"
              onClick={handleSave}
              variant="primary"
              icon={Check}
              className="px-4 py-3 !bg-emerald-500 hover:!bg-emerald-600"
            >
              Salvar
            </Button>
            <button
              type="button"
              onClick={handleReset}
              title="Descartar"
              className="px-3 py-3 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
            >
              <RotateCcw size={15} strokeWidth={2.2} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Gráfico semanal ──────────────────────────────────────────────────────────
function WeekChart({ entries }) {
  const data = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const mins = sumMins(entries.filter(e => e.date === dateStr));
    return {
      label: d.toLocaleDateString('pt-BR', { weekday: 'short' }),
      hours: parseFloat((mins / 60).toFixed(2)),
      isToday: dateStr === todayStr(),
    };
  });

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} barSize={28} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis
          tickFormatter={v => v === 0 ? '' : `${v}h`}
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          axisLine={false} tickLine={false} width={28}
        />
        <Tooltip
          formatter={v => [`${v}h`, 'Horas']}
          contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
          cursor={{ fill: 'rgba(148,163,184,0.1)', radius: 6 }}
        />
        <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i}
              fill={d.isToday ? '#10b981' : '#3b82f6'}
              fillOpacity={d.isToday ? 1 : 0.65}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export const TimeTracker = () => {
  const { entries, categories, addEntry, updateEntry, deleteEntry, addCategory, deleteCategory } = useTime();

  const [tab,          setTab]          = useState('timer');
  const [filter,       setFilter]       = useState('week');
  const [editEntry,    setEditEntry]    = useState(null);
  const [showManual,   setShowManual]   = useState(false);
  const [showCatMgr,   setShowCatMgr]   = useState(false);
  const [newCatName,   setNewCatName]   = useState('');
  const [newCatColor,  setNewCatColor]  = useState('#3b82f6');

  // Stats
  const todayEntries = getEntriesFrom(entries, 1);
  const weekEntries  = getEntriesFrom(entries, 7);
  const monthEntries = getEntriesFrom(entries, 30);

  // Filtered list
  const daysMap = { today: 1, week: 7, month: 30, all: 9999 };
  const listEntries = getEntriesFrom(entries, daysMap[filter]);
  const sortedEntries = [...listEntries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
  );

  // Group by date
  const grouped = sortedEntries.reduce((acc, e) => {
    (acc[e.date] = acc[e.date] || []).push(e);
    return acc;
  }, {});

  // Category breakdown (semana)
  const catBreakdown = categories
    .map(cat => ({ ...cat, mins: sumMins(weekEntries.filter(e => e.categoryId === cat.id)) }))
    .filter(c => c.mins > 0)
    .sort((a, b) => b.mins - a.mins);

  const weekTotal = sumMins(weekEntries);

  return (
    <div className="space-y-5 max-w-7xl mx-auto">

      {/* ── Tabs ── */}
      <div className="flex gap-1 p-1 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 w-fit">
        {[
          { id: 'timer',    label: 'Cronômetro',   Icon: Timer         },
          { id: 'habits',   label: 'Hábitos',      Icon: CalendarCheck },
          { id: 'planner',  label: 'Planejador',   Icon: CalendarDays  },
        ].map(t => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              tab === t.id
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}>
            <t.Icon size={14} strokeWidth={2.2} />
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Conteúdo da aba Hábitos ── */}
      {tab === 'habits' && <HabitsTab />}

      {/* ── Conteúdo da aba Planejador ── */}
      {tab === 'planner' && <WeekPlanner />}

      {/* ── Conteúdo da aba Cronômetro ── */}
      {tab === 'timer' && <>

      {/* ── Row 1: Timer + Stats ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <TimerPanel categories={categories} onSave={addEntry} />
        </div>

        <div className="flex flex-col gap-4">
          {[
            { label: 'Hoje',       mins: sumMins(todayEntries),  color: 'text-emerald-600 dark:text-emerald-400',  dot: 'bg-emerald-500' },
            { label: 'Semana',     mins: sumMins(weekEntries),   color: 'text-blue-600 dark:text-blue-400',        dot: 'bg-blue-500'    },
            { label: 'Mês',        mins: sumMins(monthEntries),  color: 'text-violet-600 dark:text-violet-400',    dot: 'bg-violet-500'  },
          ].map(s => (
            <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 shadow-sm border border-slate-100 dark:border-slate-700/60 flex items-center justify-between flex-1">
              <div className="flex items-center gap-2.5">
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${s.dot}`} />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{s.label}</p>
              </div>
              <p className={`text-xl font-black ${s.color}`}>{fmtDuration(s.mins)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Row 2: Gráfico + Breakdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">
            Atividade — Últimos 7 Dias
          </h3>
          <WeekChart entries={entries} />
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">
            Por Categoria (semana)
          </h3>
          {catBreakdown.length > 0 ? (
            <div className="space-y-3.5">
              {catBreakdown.slice(0, 6).map(cat => {
                const pct = weekTotal > 0 ? (cat.mins / weekTotal) * 100 : 0;
                return (
                  <div key={cat.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="font-medium text-slate-700 dark:text-slate-200">{cat.name}</span>
                      </div>
                      <span className="text-slate-500 dark:text-slate-400">{fmtDuration(cat.mins)}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-28 text-slate-300 dark:text-slate-600">
              <Clock size={28} strokeWidth={1.5} />
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Nenhum registro esta semana</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Row 3: Histórico ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">Histórico</h3>
            <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 rounded-full font-medium">
              {listEntries.length} {listEntries.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-600 text-xs font-semibold">
              {[['today','Hoje'],['week','Semana'],['month','Mês'],['all','Todos']].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setFilter(v)}
                  className={`px-3 py-1.5 transition-colors cursor-pointer ${
                    filter === v
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}>{l}</button>
              ))}
            </div>
            <Button type="button" onClick={() => setShowManual(true)} variant="primary" icon={Plus} size="sm">
              Registrar
            </Button>
          </div>
        </div>

        {/* Lista */}
        {Object.keys(grouped).length === 0 ? (
          <div className="p-10 text-center">
            <Clock size={32} strokeWidth={1.5} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Nenhum registro encontrado</p>
            <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
              Inicie o cronômetro ou clique em "Registrar" para adicionar manualmente
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50 dark:divide-slate-700/40">
            {Object.entries(grouped).map(([date, dayEntries]) => {
              const isToday = date === todayStr();
              const dateObj = new Date(date + 'T12:00:00');
              const dateLabel = isToday
                ? 'Hoje'
                : dateObj.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' });

              return (
                <div key={date}>
                  {/* Cabeçalho do dia */}
                  <div className="flex items-center justify-between px-6 py-2 bg-slate-50 dark:bg-slate-700/30">
                    <span className={`text-xs font-bold uppercase tracking-wide capitalize ${
                      isToday ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                    }`}>
                      {dateLabel}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {fmtDuration(sumMins(dayEntries))}
                    </span>
                  </div>

                  {/* Entradas do dia */}
                  {dayEntries.map(entry => {
                    const cat = categories.find(c => c.id === entry.categoryId);
                    return (
                      <div key={entry.id}
                        className="flex items-center gap-4 px-6 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group"
                      >
                        {/* Cor da categoria */}
                        <div className="w-1 h-8 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cat?.color ?? '#94a3b8' }} />

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                            {entry.description || cat?.name || 'Sem descrição'}
                          </p>
                          {entry.description && cat && (
                            <p className="text-xs mt-0.5" style={{ color: cat.color }}>{cat.name}</p>
                          )}
                        </div>

                        {/* Badge de duração */}
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold flex-shrink-0 tabular-nums"
                          style={{
                            backgroundColor: (cat?.color ?? '#94a3b8') + '22',
                            color: cat?.color ?? '#94a3b8',
                          }}>
                          {fmtDuration(entry.duration || 0)}
                        </span>

                        {/* Ações */}
                        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150">
                          <IconButton icon={Pencil} size="sm" variant="ghost"
                            onClick={() => setEditEntry(entry)} title="Editar" />
                          <IconButton icon={Trash2} size="sm" variant="ghost"
                            onClick={() => deleteEntry(entry.id)} title="Excluir"
                            className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Row 4: Gerenciador de categorias (colapsível) ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 overflow-hidden">
        <button type="button"
          onClick={() => setShowCatMgr(p => !p)}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Tag size={14} strokeWidth={2} className="text-slate-400" />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">
              Categorias
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">({categories.length})</span>
          </div>
          {showCatMgr
            ? <ChevronUp size={15} className="text-slate-400" />
            : <ChevronDown size={15} className="text-slate-400" />}
        </button>

        {showCatMgr && (
          <div className="px-6 pb-6 border-t border-slate-100 dark:border-slate-700/60 pt-5">
            {/* Lista de categorias existentes */}
            <div className="flex flex-wrap gap-2 mb-5">
              {categories.map(cat => (
                <div key={cat.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40 group"
                >
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="text-slate-700 dark:text-slate-200">{cat.name}</span>
                  <button type="button" onClick={() => deleteCategory(cat.id)}
                    className="ml-1 text-slate-300 dark:text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                    <X size={11} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
            </div>

            {/* Adicionar nova */}
            <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">
                Adicionar categoria
              </p>
              <div className="flex gap-2 items-center flex-wrap">
                <input
                  type="color"
                  value={newCatColor}
                  onChange={e => setNewCatColor(e.target.value)}
                  title="Escolher cor"
                  className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-600 p-1 bg-white dark:bg-slate-700"
                />
                <input
                  type="text"
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newCatName.trim()) {
                      addCategory({ name: newCatName.trim(), color: newCatColor, hourlyRate: null });
                      setNewCatName('');
                    }
                  }}
                  placeholder="Nome da categoria"
                  className="flex-1 min-w-32 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all"
                />
                <Button
                  type="button"
                  icon={Plus}
                  size="sm"
                  disabled={!newCatName.trim()}
                  onClick={() => {
                    addCategory({ name: newCatName.trim(), color: newCatColor, hourlyRate: null });
                    setNewCatName('');
                  }}
                >
                  Adicionar
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Registro manual */}
      <Modal isOpen={showManual} title="Registro Manual" onClose={() => setShowManual(false)}>
        <EntryForm
          categories={categories}
          onSave={(data) => { addEntry(data); setShowManual(false); }}
          onClose={() => setShowManual(false)}
        />
      </Modal>

      {/* Modal: Editar registro */}
      <Modal isOpen={!!editEntry} title="Editar Registro" onClose={() => setEditEntry(null)}>
        {editEntry && (
          <EntryForm
            initial={editEntry}
            categories={categories}
            onSave={(data) => { updateEntry(editEntry.id, data); setEditEntry(null); }}
            onClose={() => setEditEntry(null)}
          />
        )}
      </Modal>

      {/* Fecha bloco condicional da aba Cronômetro */}
      </>}
    </div>
  );
};
