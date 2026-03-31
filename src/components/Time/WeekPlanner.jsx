import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, Copy, X, Check, BarChart2, CalendarDays,
  BookOpen, Plus,
} from 'lucide-react';
import { useTime } from '../../context/TimeContext';

/* ─── Constantes ────────────────────────────────────────────── */

const HOUR_H    = 60;   // px por hora (= 1px por minuto)
const TOTAL_H   = 24 * HOUR_H;
const SNAP_MINS = 15;   // snap ao clicar no grid

/* ─── Helpers de data/hora ──────────────────────────────────── */

const toYMD = (d) => {
  const y   = d.getFullYear();
  const m   = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDays = (d, n) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

const getMonday = (d) => {
  const dt  = new Date(d);
  const dow = dt.getDay();
  dt.setDate(dt.getDate() + (dow === 0 ? -6 : 1 - dow));
  dt.setHours(0, 0, 0, 0);
  return dt;
};

const timeToMins = (t) => {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const minsToTime = (m) => {
  const hh = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
};

const calcMins = (s, e) => Math.max(0, timeToMins(e) - timeToMins(s));

const fmtMins = (m) => {
  if (m <= 0) return '0min';
  const h = Math.floor(m / 60);
  const min = m % 60;
  return h > 0 ? (min > 0 ? `${h}h ${min}min` : `${h}h`) : `${min}min`;
};

const fmtWeek = (dates) => {
  const s = new Date(dates[0] + 'T12:00');
  const e = new Date(dates[6] + 'T12:00');
  return `${s.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} – ${e.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`;
};

const DAY_SHORT = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];

const dayIndex = (dateStr) => {
  const dow = new Date(dateStr + 'T12:00').getDay(); // 0=dom
  return dow === 0 ? 6 : dow - 1; // 0=seg ... 6=dom
};

/* ─── BlockForm (modal) ─────────────────────────────────────── */

const EMPTY_FORM = { startTime: '', endTime: '', categoryId: '', description: '', mode: 'registro' };

const BlockForm = ({ initial, date, categories, onSave, onCancel }) => {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const set  = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const dur  = calcMins(form.startTime, form.endTime);
  const valid = form.startTime && form.endTime && form.categoryId && dur > 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[600] p-4" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
          <div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-100">
              {initial ? 'Editar bloco' : 'Novo bloco'}
            </p>
            <p className="text-xs text-slate-400">
              {new Date(date + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'short' })}
              {dur > 0 && <span className="ml-2 text-emerald-500 font-medium">{fmtMins(dur)}</span>}
            </p>
          </div>
          <button onClick={onCancel} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <X size={15} strokeWidth={2.5} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Horários */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wide font-semibold">Início</label>
              <input type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/60" />
            </div>
            <div className="flex-1">
              <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wide font-semibold">Fim</label>
              <input type="time" value={form.endTime} onChange={e => set('endTime', e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/60" />
            </div>
          </div>

          {/* Categoria */}
          <div>
            <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wide font-semibold">Categoria</label>
            <select value={form.categoryId} onChange={e => set('categoryId', e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 cursor-pointer">
              <option value="">Selecione...</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wide font-semibold">Descrição</label>
            <input type="text" placeholder="O que você fez / vai fazer?" value={form.description}
              onChange={e => set('description', e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60" />
          </div>

          {/* Modo */}
          <div>
            <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wide font-semibold">Tipo</label>
            <div className="flex gap-2">
              {['registro', 'planejamento'].map(m => (
                <button key={m} type="button" onClick={() => set('mode', m)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer
                    ${form.mode === m
                      ? m === 'registro' ? 'bg-blue-500 text-white shadow-sm' : 'bg-violet-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                    }`}>
                  {m === 'registro' ? '📋 Registro' : '🗓 Planejamento'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-5 pb-5">
          <button onClick={onCancel} className="flex-1 py-2 text-sm font-medium text-slate-500 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-xl transition-all cursor-pointer">
            Cancelar
          </button>
          <button onClick={() => valid && onSave(form)} disabled={!valid}
            className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5
              ${valid ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'}`}>
            <Check size={14} strokeWidth={3} />
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── TimeBlock (bloco posicionado no calendário) ───────────── */

const TimeBlock = ({ block, cat, onClick, onDelete }) => {
  const top    = (timeToMins(block.startTime) / 60) * HOUR_H;
  const height = Math.max(18, (calcMins(block.startTime, block.endTime) / 60) * HOUR_H);
  const color  = cat?.color || '#94a3b8';
  const short  = height < 36; // bloco pequeno: compacto

  return (
    <div
      className="absolute left-0.5 right-0.5 rounded-md cursor-pointer group select-none overflow-hidden transition-all hover:brightness-95 hover:shadow-md z-10 animate-in fade-in zoom-in-95 duration-150"
      style={{
        top:             top + 1,
        height:          height - 2,
        backgroundColor: `${color}22`,
        borderLeft:      `3px solid ${color}`,
      }}
      onClick={() => onClick(block)}
    >
      {/* delete button */}
      <button
        className="absolute top-0.5 right-0.5 w-4 h-4 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 dark:bg-slate-800/80 text-slate-400 hover:text-red-500 z-20 cursor-pointer"
        onClick={e => { e.stopPropagation(); onDelete(block.id); }}
      >
        <X size={8} strokeWidth={3} />
      </button>

      <div className="px-1.5 py-0.5 leading-tight">
        {short ? (
          <p className="text-[9px] font-bold truncate" style={{ color }}>
            {block.startTime} {block.description || cat?.name || ''}
          </p>
        ) : (
          <>
            <p className="text-[9px] font-bold" style={{ color }}>{block.startTime}–{block.endTime}</p>
            {block.description && <p className="text-[9px] text-slate-600 dark:text-slate-300 truncate mt-0.5">{block.description}</p>}
            {cat && !block.description && <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{cat.name}</p>}
            {height > 52 && (
              <span className={`inline-block mt-0.5 text-[8px] font-semibold px-1 rounded ${block.mode === 'planejamento' ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'}`}>
                {block.mode === 'planejamento' ? 'Plan' : 'Reg'}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/* ─── DayColumn ─────────────────────────────────────────────── */

const DayColumn = ({ date, blocks, categories, isToday, nowMins, onGridClick, onBlockClick, onDeleteBlock }) => (
  <div className="relative flex-1 min-w-0" style={{ height: TOTAL_H }}>
    {/* Linhas de hora */}
    {Array.from({ length: 24 }, (_, h) => (
      <div key={h} className="absolute left-0 right-0 border-t border-slate-100 dark:border-slate-700/60" style={{ top: h * HOUR_H }} />
    ))}
    {/* Meia-hora tracejada */}
    {Array.from({ length: 24 }, (_, h) => (
      <div key={`h${h}`} className="absolute left-0 right-0 border-t border-dashed border-slate-50 dark:border-slate-700/30" style={{ top: h * HOUR_H + 30 }} />
    ))}

    {/* Área clicável */}
    <div className="absolute inset-0 cursor-crosshair z-0" onClick={e => onGridClick(e, date)} />

    {/* Linha de agora */}
    {isToday && nowMins >= 0 && (
      <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center" style={{ top: (nowMins / 60) * HOUR_H }}>
        <div className="w-2.5 h-2.5 rounded-full bg-red-500 -ml-1.5 flex-shrink-0 shadow-sm shadow-red-500/50" />
        <div className="flex-1 h-px bg-red-500 opacity-80" />
      </div>
    )}

    {/* Blocos */}
    {blocks.map(b => (
      <TimeBlock
        key={b.id}
        block={b}
        cat={categories.find(c => c.id === b.categoryId)}
        onClick={onBlockClick}
        onDelete={onDeleteBlock}
      />
    ))}
  </div>
);

/* ─── CategorySummary ───────────────────────────────────────── */

const CategorySummary = ({ blocks, categories }) => {
  const summary = useMemo(() => {
    const map = {};
    for (const b of blocks) {
      const m = calcMins(b.startTime, b.endTime);
      if (!map[b.categoryId]) map[b.categoryId] = { reg: 0, plan: 0 };
      if (b.mode === 'registro') map[b.categoryId].reg += m;
      else map[b.categoryId].plan += m;
    }
    return Object.entries(map)
      .map(([id, v]) => ({ cat: categories.find(c => c.id === id), ...v, total: v.reg + v.plan }))
      .filter(e => e.cat)
      .sort((a, b) => b.total - a.total);
  }, [blocks, categories]);

  const maxMins = summary[0]?.total || 1;

  if (!summary.length) return <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">Nenhum bloco nesta semana</p>;

  return (
    <div className="space-y-3">
      {summary.map(({ cat, reg, plan, total }) => (
        <div key={cat.id}>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: cat.color }} />
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{cat.name}</span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">{fmtMins(total)}</span>
          </div>
          <div className="flex gap-0.5 h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700">
            <div className="rounded-full transition-all duration-700" style={{ width: `${(reg / maxMins) * 100}%`, background: cat.color, opacity: 0.9 }} />
            <div className="rounded-full transition-all duration-700" style={{ width: `${(plan / maxMins) * 100}%`, background: cat.color, opacity: 0.4 }} />
          </div>
          <div className="flex gap-3 mt-0.5">
            {reg  > 0 && <span className="text-[9px] text-blue-500">Reg: {fmtMins(reg)}</span>}
            {plan > 0 && <span className="text-[9px] text-violet-500">Plan: {fmtMins(plan)}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};

/* ─── WeekInsights ──────────────────────────────────────────── */

const WeekInsights = ({ blocks, categories }) => {
  const reg  = blocks.filter(b => b.mode === 'registro');
  const plan = blocks.filter(b => b.mode === 'planejamento');
  const regMins  = reg.reduce((s, b)  => s + calcMins(b.startTime, b.endTime), 0);
  const planMins = plan.reduce((s, b) => s + calcMins(b.startTime, b.endTime), 0);

  const catMap = {};
  for (const b of reg) {
    const m = calcMins(b.startTime, b.endTime);
    catMap[b.categoryId] = (catMap[b.categoryId] || 0) + m;
  }
  const topCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id, mins]) => ({ cat: categories.find(c => c.id === id), mins })).filter(e => e.cat);

  const dayMap = {};
  for (const b of reg) dayMap[b.date] = (dayMap[b.date] || 0) + calcMins(b.startTime, b.endTime);
  const busiest = Object.entries(dayMap).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-3 text-center">
          <p className="text-[10px] text-blue-500 font-semibold uppercase tracking-wide">Registrado</p>
          <p className="text-lg font-bold text-blue-700 dark:text-blue-400 mt-1">{fmtMins(regMins)}</p>
          <p className="text-[9px] text-blue-400">{reg.length} blocos</p>
        </div>
        <div className="bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800 rounded-xl p-3 text-center">
          <p className="text-[10px] text-violet-500 font-semibold uppercase tracking-wide">Planejado</p>
          <p className="text-lg font-bold text-violet-700 dark:text-violet-400 mt-1">{fmtMins(planMins)}</p>
          <p className="text-[9px] text-violet-400">{plan.length} blocos</p>
        </div>
      </div>

      {topCats.length > 0 && (
        <div>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-2">Top categorias (registro)</p>
          {topCats.map(({ cat, mins }, i) => (
            <div key={cat.id} className="flex items-center gap-2 mb-1">
              <span className="text-[10px] text-slate-400 w-3">{i + 1}.</span>
              <div className="w-2 h-2 rounded-full" style={{ background: cat.color }} />
              <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 truncate">{cat.name}</span>
              <span className="text-xs font-medium text-slate-500">{fmtMins(mins)}</span>
            </div>
          ))}
        </div>
      )}

      {busiest && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2.5">
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wide">Dia mais movimentado</p>
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
            {new Date(busiest[0] + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'short' })}
            <span className="font-normal text-emerald-500 ml-1">({fmtMins(busiest[1])})</span>
          </p>
        </div>
      )}
    </div>
  );
};

/* ─── Main WeekPlanner ──────────────────────────────────────── */

export const WeekPlanner = () => {
  const { categories, weekBlocks, addWeekBlock, updateWeekBlock, deleteWeekBlock, copyWeekBlocks } = useTime();

  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [formState, setFormState] = useState(null); // { date, initial?, blockId? }
  const [view,      setView]      = useState('calendar'); // 'calendar' | 'summary'
  const scrollRef   = useRef(null);

  // Scroll para hora atual (ou 7h) ao montar
  useEffect(() => {
    if (!scrollRef.current) return;
    const now  = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const top  = Math.max(0, (mins / 60) * HOUR_H - 120);
    scrollRef.current.scrollTop = top;
  }, []);

  const weekDates = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => toYMD(addDays(weekStart, i))),
    [weekStart]
  );

  const thisWeekBlocks = useMemo(() =>
    weekBlocks.filter(b => weekDates.includes(b.date)),
    [weekBlocks, weekDates]
  );

  const prevWeekStart  = addDays(weekStart, -7);
  const prevWeekDates  = Array.from({ length: 7 }, (_, i) => toYMD(addDays(prevWeekStart, i)));
  const prevWeekBlocks = weekBlocks.filter(b => prevWeekDates.includes(b.date));

  const today  = toYMD(new Date());
  const now    = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  /* Clique no grid: calcula horário pelo offset Y */
  const handleGridClick = useCallback((e, date) => {
    if (e.target !== e.currentTarget) return; // ignora clique em blocos
    const rect      = e.currentTarget.getBoundingClientRect();
    const y         = e.clientY - rect.top;
    const rawMins   = (y / HOUR_H) * 60;
    const snapped   = Math.round(rawMins / SNAP_MINS) * SNAP_MINS;
    const startMins = Math.min(snapped, 23 * 60);
    const endMins   = Math.min(startMins + 60, 24 * 60);
    setFormState({
      date,
      initial: { startTime: minsToTime(startMins), endTime: minsToTime(endMins), categoryId: '', description: '', mode: 'registro' },
    });
  }, []);

  const handleBlockClick = (block) => {
    setFormState({
      date:    block.date,
      blockId: block.id,
      initial: { startTime: block.startTime, endTime: block.endTime, categoryId: block.categoryId, description: block.description, mode: block.mode },
    });
  };

  const handleSave = (form) => {
    if (formState.blockId) updateWeekBlock(formState.blockId, form);
    else addWeekBlock({ ...form, date: formState.date });
    setFormState(null);
  };

  const handleCopyPrev = () => {
    if (!prevWeekBlocks.length) return;
    const planBlocks = prevWeekBlocks.filter(b => b.mode === 'planejamento');
    const toCopy     = planBlocks.length > 0 ? planBlocks : prevWeekBlocks;
    copyWeekBlocks(toCopy, toYMD(weekStart));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── Header ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 shadow-sm border border-slate-100 dark:border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3">
          {/* Week nav */}
          <div className="flex items-center gap-1">
            <button onClick={() => setWeekStart(addDays(weekStart, -7))}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-90">
              <ChevronLeft size={16} strokeWidth={2.5} />
            </button>
            <div className="text-center px-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-100">{fmtWeek(weekDates)}</p>
            </div>
            <button onClick={() => setWeekStart(addDays(weekStart, 7))}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-90">
              <ChevronRight size={16} strokeWidth={2.5} />
            </button>
          </div>

          <button onClick={() => setWeekStart(getMonday(new Date()))}
            className="px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-all cursor-pointer">
            Hoje
          </button>

          <div className="ml-auto flex items-center gap-2">
            {prevWeekBlocks.length > 0 && (
              <button onClick={handleCopyPrev}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/40 border border-violet-200 dark:border-violet-800 rounded-xl transition-all cursor-pointer">
                <Copy size={12} strokeWidth={2} />
                Copiar semana anterior
              </button>
            )}

            {/* View toggle */}
            <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-0.5">
              {[['calendar', CalendarDays], ['summary', BarChart2]].map(([v, Icon]) => (
                <button key={v} onClick={() => setView(v)}
                  className={`w-8 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer
                    ${view === v ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-700 dark:text-slate-100' : 'text-slate-400 hover:text-slate-600'}`}>
                  <Icon size={13} strokeWidth={2} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-5 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-400 inline-block" />Registro (o que fiz)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-violet-400 inline-block" />Planejamento (o que farei)</span>
          <span className="ml-auto">{thisWeekBlocks.length} bloco{thisWeekBlocks.length !== 1 ? 's' : ''} • Clique no horário para adicionar</span>
        </div>
      </div>

      {view === 'calendar' ? (
        /* ── Grade calendário ── */
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/60 overflow-hidden animate-in fade-in duration-200">
          {/* Cabeçalho fixo dos dias */}
          <div className="flex border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 sticky top-0 z-30">
            {/* Espaço coluna de hora */}
            <div className="w-14 flex-shrink-0" />
            {weekDates.map((date, i) => {
              const isToday = date === today;
              const d       = new Date(date + 'T12:00');
              return (
                <div key={date} className={`flex-1 min-w-0 text-center py-2.5 border-l border-slate-100 dark:border-slate-700/60 ${isToday ? 'bg-emerald-50/60 dark:bg-emerald-900/10' : ''}`}>
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${isToday ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}>
                    {DAY_SHORT[i]}
                  </p>
                  <p className={`text-base font-bold leading-tight ${isToday ? 'text-white bg-emerald-500 w-7 h-7 rounded-full flex items-center justify-center mx-auto mt-0.5' : 'text-slate-700 dark:text-slate-200'}`}>
                    {d.getDate()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Área scrollável */}
          <div ref={scrollRef} className="overflow-y-auto" style={{ maxHeight: '65vh' }}>
            <div className="flex">
              {/* Coluna de horas */}
              <div className="w-14 flex-shrink-0 relative" style={{ height: TOTAL_H }}>
                {Array.from({ length: 24 }, (_, h) => (
                  <div key={h} className="absolute right-2 text-[10px] text-slate-400 dark:text-slate-500 leading-none" style={{ top: h * HOUR_H - 6, ...(h === 0 ? { display: 'none' } : {}) }}>
                    {String(h).padStart(2,'0')}:00
                  </div>
                ))}
              </div>

              {/* Colunas dos dias */}
              {weekDates.map((date, i) => (
                <div key={date} className={`flex-1 min-w-0 border-l border-slate-100 dark:border-slate-700/60 relative animate-in fade-in duration-150 ${date === today ? 'bg-emerald-50/20 dark:bg-emerald-900/5' : ''}`}>
                  <DayColumn
                    date={date}
                    blocks={thisWeekBlocks.filter(b => b.date === date)}
                    categories={categories}
                    isToday={date === today}
                    nowMins={date === today ? nowMins : -1}
                    onGridClick={handleGridClick}
                    onBlockClick={handleBlockClick}
                    onDeleteBlock={deleteWeekBlock}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ── Vista resumo ── */
        <div className="grid grid-cols-2 gap-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2 mb-4">
              <BarChart2 size={14} strokeWidth={2} className="text-slate-400" />
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Distribuição por Categoria</h3>
            </div>
            <CategorySummary blocks={thisWeekBlocks} categories={categories} />
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={14} strokeWidth={2} className="text-slate-400" />
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Insights da Semana</h3>
            </div>
            <WeekInsights blocks={thisWeekBlocks} categories={categories} />
          </div>
        </div>
      )}

      {/* ── Modal de form ── */}
      {formState && (
        <BlockForm
          date={formState.date}
          initial={formState.initial}
          categories={categories}
          onSave={handleSave}
          onCancel={() => setFormState(null)}
        />
      )}
    </div>
  );
};
