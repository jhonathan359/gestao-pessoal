import { useState, useEffect, useRef } from 'react';
import { api } from '../../utils/api';
import {
  Plus, X, Pencil, Trash2, ChevronRight, ChevronLeft,
  Calendar, Tag, Briefcase, User, Check,
  Circle, Clock, CheckCircle2, AlertCircle, ImagePlus, Search,
} from 'lucide-react';
import { inputCls, Label } from '../shared/Input';
import { Button } from '../shared/Button';
import { Modal } from '../shared/Modal';
import { DatePicker } from '../shared/DatePicker';

/* ─── Storage → API ─────────────────────────────────────────── */

/* ─── Compressor de imagem ──────────────────────────────────── */

const compressImage = (file, maxW = 600) =>
  new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const ratio  = Math.min(maxW / img.width, 1);
        const canvas = document.createElement('canvas');
        canvas.width  = img.width  * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

/* ─── Constantes ────────────────────────────────────────────── */

const COLUMNS = [
  { id: 'todo',  label: 'A Fazer',      Icon: Circle,       headerCls: 'text-slate-500 dark:text-slate-400',    dotCls: 'bg-slate-400'    },
  { id: 'doing', label: 'Em Progresso', Icon: Clock,        headerCls: 'text-blue-600 dark:text-blue-400',      dotCls: 'bg-blue-500'     },
  { id: 'done',  label: 'Concluído',    Icon: CheckCircle2, headerCls: 'text-emerald-600 dark:text-emerald-400', dotCls: 'bg-emerald-500'  },
];

const PRIORITIES = {
  low:    { label: 'Baixa',   border: 'border-l-[#00dc82]', badge: 'bg-[#00dc82]/10 dark:bg-[#00dc82]/10 text-emerald-700 dark:text-[#00dc82] border border-[#00dc82]/20' },
  medium: { label: 'Média',   border: 'border-l-[#ffb000]', badge: 'bg-[#ffb000]/10 dark:bg-[#ffb000]/10 text-amber-700 dark:text-[#ffb000] border border-[#ffb000]/20'   },
  high:   { label: 'Alta',    border: 'border-l-orange-400', badge: 'bg-orange-500/10 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400 border border-orange-500/20' },
  urgent: { label: 'Urgente', border: 'border-l-[#ff4466]', badge: 'bg-[#ff4466]/10 dark:bg-[#ff4466]/10 text-red-700 dark:text-[#ff4466] border border-[#ff4466]/20'     },
};

const BOARDS = [
  { id: 'professional', label: 'Profissional', Icon: Briefcase },
  { id: 'personal',     label: 'Pessoal',      Icon: User      },
];

const todayStr   = () => new Date().toISOString().split('T')[0];
const isOverdue  = (d) => d && d < todayStr();
const isDueToday = (d) => d === todayStr();
const fmtDate    = (d) => d ? new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : null;

/* ─── Checkbox ──────────────────────────────────────────────── */

const Checkbox = ({ checked, size = 13 }) => (
  checked
    ? <div style={{ width: size, height: size }} className="rounded border border-emerald-500 bg-emerald-500 flex items-center justify-center flex-shrink-0 transition-all duration-200 scale-110">
        <Check size={size * 0.7} strokeWidth={3} className="text-white" />
      </div>
    : <div style={{ width: size, height: size }} className="rounded border-2 border-slate-300 dark:border-slate-600 flex-shrink-0 transition-all duration-200 hover:border-emerald-400 hover:scale-110" />
);

/* ─── CardForm ──────────────────────────────────────────────── */

const EMPTY_FORM = { title: '', description: '', priority: 'medium', dueDate: '', tags: '', image: null };

const CardForm = ({ initial, onSave, onCancel }) => {
  const [form, setForm] = useState(
    initial
      ? { title: initial.title, description: initial.description || '', priority: initial.priority, dueDate: initial.dueDate || '', tags: (initial.tags || []).join(', '), image: initial.image || null }
      : { ...EMPTY_FORM }
  );
  const [checklist,  setChecklist]  = useState(initial?.checklist || []);
  const [checkInput, setCheckInput] = useState('');
  const set      = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const titleRef = useRef(null);
  const imgRef   = useRef(null);
  const checkRef = useRef(null);

  useEffect(() => { titleRef.current?.focus(); }, []);

  const handleImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    set('image', await compressImage(file));
    e.target.value = '';
  };

  const addCheckItem = () => {
    if (!checkInput.trim()) return;
    setChecklist(prev => [...prev, { id: Date.now().toString(), text: checkInput.trim(), done: false }]);
    setCheckInput('');
    checkRef.current?.focus();
  };

  const removeCheckItem = (id) => setChecklist(prev => prev.filter(c => c.id !== id));
  const toggleCheckItem = (id) => setChecklist(prev => prev.map(c => c.id === id ? { ...c, done: !c.done } : c));

  const handleSave = () => {
    if (!form.title.trim()) return;
    onSave({
      title:       form.title.trim(),
      description: form.description.trim(),
      priority:    form.priority,
      dueDate:     form.dueDate || null,
      tags:        form.tags.split(',').map(t => t.trim()).filter(Boolean),
      image:       form.image,
      checklist,
    });
  };

  return (
    <div className="space-y-4">
      {/* Imagem banner */}
      <div
        className="relative w-full h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700/60 border border-dashed border-slate-300 dark:border-slate-600 group cursor-pointer"
        onClick={() => !form.image && imgRef.current?.click()}
      >
        {form.image ? (
          <>
            <img src={form.image} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center gap-2">
              <button type="button" onClick={e => { e.stopPropagation(); imgRef.current?.click(); }}
                className="px-3 py-1.5 bg-white/90 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white transition-colors duration-150 cursor-pointer">
                Trocar
              </button>
              <button type="button" onClick={e => { e.stopPropagation(); set('image', null); }}
                className="px-3 py-1.5 bg-red-500/90 rounded-lg text-xs font-semibold text-white hover:bg-red-500 transition-colors duration-150 cursor-pointer">
                Remover
              </button>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-400 transition-colors duration-150">
            <ImagePlus size={20} strokeWidth={1.5} />
            <span className="text-[11px] font-medium">Adicionar imagem ao card</span>
          </div>
        )}
        <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
      </div>

      {/* Título */}
      <input
        ref={titleRef}
        type="text"
        placeholder="Título da tarefa..."
        value={form.title}
        onChange={e => set('title', e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onCancel(); }}
        className="w-full text-sm font-semibold bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none border-b border-slate-200 dark:border-slate-600 pb-2 transition-colors duration-150"
      />

      {/* Descrição */}
      <div>
        <Label>Descrição</Label>
        <textarea
          placeholder="Opcional..."
          value={form.description}
          onChange={e => set('description', e.target.value)}
          rows={2}
          className={`${inputCls} resize-none`}
        />
      </div>

      {/* Prioridade + Data */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Prioridade</Label>
          <div className="flex gap-1 flex-wrap">
            {Object.entries(PRIORITIES).map(([k, p]) => (
              <button key={k} type="button" onClick={() => set('priority', k)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all duration-150 cursor-pointer border
                  ${form.priority === k ? 'border-transparent scale-105 ' + p.badge : 'border-slate-200 dark:border-slate-600 text-slate-400 hover:border-slate-300'}`}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Data limite</Label>
          <DatePicker value={form.dueDate} onChange={v => set('dueDate', v)} />
        </div>
      </div>

      {/* Tags */}
      <div>
        <Label>Tags (vírgula)</Label>
        <input
          type="text"
          placeholder="ex: reunião, cliente, urgente"
          value={form.tags}
          onChange={e => set('tags', e.target.value)}
          className={inputCls}
        />
      </div>

      {/* Checklist */}
      <div>
        <Label>
          Checklist{checklist.length > 0 && ` (${checklist.filter(c => c.done).length}/${checklist.length})`}
        </Label>
        {checklist.length > 0 && (
          <div className="space-y-1 mb-2">
            {checklist.map(item => (
              <div key={item.id} className="flex items-center gap-2 group/item">
                <button type="button" onClick={() => toggleCheckItem(item.id)} className="cursor-pointer">
                  <Checkbox checked={item.done} size={13} />
                </button>
                <span className={`flex-1 text-sm transition-all duration-150 ${item.done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-200'}`}>
                  {item.text}
                </span>
                <button type="button" onClick={() => removeCheckItem(item.id)}
                  className="opacity-0 group-hover/item:opacity-100 text-slate-300 hover:text-red-400 transition-all duration-150 cursor-pointer">
                  <X size={11} strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            ref={checkRef}
            type="text"
            placeholder="Nova subtarefa..."
            value={checkInput}
            onChange={e => setCheckInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCheckItem(); } }}
            className={inputCls}
          />
          <button type="button" onClick={addCheckItem} disabled={!checkInput.trim()}
            className="w-10 flex-shrink-0 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700/60 text-slate-400 hover:text-emerald-500 hover:border-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer">
            <Plus size={14} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Ações */}
      <div className="flex gap-2 pt-1">
        <Button type="button" onClick={onCancel} variant="secondary" size="sm" className="flex-1 justify-center">
          Cancelar
        </Button>
        <Button type="button" onClick={handleSave} disabled={!form.title.trim()} variant="primary" size="sm" icon={Check} className="flex-1 justify-center">
          Salvar
        </Button>
      </div>
    </div>
  );
};

/* ─── KanbanCard ────────────────────────────────────────────── */

const KanbanCard = ({ task, colIndex, totalCols, onEdit, onDelete, onMove, onToggleCheck, isDragging, onDragStart }) => {
  const prio      = PRIORITIES[task.priority] || PRIORITIES.medium;
  const overdue   = isOverdue(task.dueDate);
  const dueToday  = isDueToday(task.dueDate);
  const checklist = task.checklist || [];
  const checkDone = checklist.filter(c => c.done).length;
  const checkPct  = checklist.length > 0 ? (checkDone / checklist.length) * 100 : 0;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`
        group rounded-xl overflow-hidden border-l-4 ${prio.border}
        cursor-grab active:cursor-grabbing select-none
        transition-all duration-200 ease-out
        glass card-shimmer
        bg-white dark:bg-transparent
        border border-slate-200 dark:border-white/5
        shadow-sm dark:shadow-none
        ${isDragging
          ? 'opacity-30 scale-95'
          : 'hover:-translate-y-0.5 hover:shadow-lg hover:border-slate-300 dark:hover:border-white/10 active:scale-[0.98]'
        }
        ${task.column === 'done' ? 'opacity-55' : ''}
      `}
    >
      {task.image && (
        <div className="w-full h-28 overflow-hidden">
          <img src={task.image} alt="" className="w-full h-full object-cover transition-transform duration-150 ease-out group-hover:scale-105" />
        </div>
      )}

      <div className="p-3">
        {/* Título + ações */}
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <p className={`text-sm font-semibold leading-tight flex-1 transition-colors duration-150
            ${task.column === 'done' ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-100'}`}>
            {task.title}
          </p>
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150 ease-out flex-shrink-0">
            <button onClick={() => onEdit(task)}
              className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all duration-150 cursor-pointer">
              <Pencil size={10} strokeWidth={2.5} />
            </button>
            <button onClick={() => onDelete(task.id)}
              className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all duration-150 cursor-pointer">
              <Trash2 size={10} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Descrição */}
        {task.description && (
          <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed mb-2 line-clamp-2">
            {task.description}
          </p>
        )}

        {/* Checklist */}
        {checklist.length > 0 && (
          <div className="mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 font-medium">{checkDone}/{checklist.length} subtarefas</span>
              <span className="text-[10px] font-semibold text-slate-400">{Math.round(checkPct)}%</span>
            </div>
            <div className="w-full h-1 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mb-1.5">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${checkPct}%`,
                  background: checkPct === 100 ? '#00dc82' : '#00bffd',
                  boxShadow: `0 0 6px ${checkPct === 100 ? '#00dc82' : '#00bffd'}90`,
                }}
              />
            </div>
            <div className="space-y-0.5">
              {checklist.map(item => (
                <button key={item.id}
                  onClick={e => { e.stopPropagation(); onToggleCheck(task.id, item.id); }}
                  className="w-full flex items-center gap-1.5 cursor-pointer py-0.5 group/check"
                >
                  <Checkbox checked={item.done} size={11} />
                  <span className={`text-[11px] text-left transition-all duration-150 leading-tight
                    ${item.done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-600 dark:text-slate-300 group-hover/check:text-slate-800 dark:group-hover/check:text-slate-100'}`}>
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {task.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {task.tags.map(tag => (
              <span key={tag} className="inline-flex items-center gap-0.5 text-[9px] font-medium px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/80 text-slate-500 dark:text-slate-400">
                <Tag size={7} strokeWidth={2} />{tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${prio.badge}`}>{prio.label}</span>
            {task.dueDate && (
              <span className={`flex items-center gap-0.5 text-[9px] font-medium transition-colors duration-150
                ${overdue ? 'text-red-500' : dueToday ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'}`}>
                {overdue && <AlertCircle size={9} strokeWidth={2.5} />}
                <Calendar size={9} strokeWidth={2} />
                {fmtDate(task.dueDate)}
                {overdue && ' (atrasado)'}
                {dueToday && ' (hoje)'}
              </span>
            )}
          </div>
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150 ease-out">
            {colIndex > 0 && (
              <button onClick={() => onMove(task.id, COLUMNS[colIndex - 1].id)}
                title={`← ${COLUMNS[colIndex - 1].label}`}
                className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-150 cursor-pointer active:scale-90">
                <ChevronLeft size={11} strokeWidth={2.5} />
              </button>
            )}
            {colIndex < totalCols - 1 && (
              <button onClick={() => onMove(task.id, COLUMNS[colIndex + 1].id)}
                title={`→ ${COLUMNS[colIndex + 1].label}`}
                className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-150 cursor-pointer active:scale-90">
                <ChevronRight size={11} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── KanbanColumn ──────────────────────────────────────────── */

const COL_BG = {
  todo:  'bg-slate-50 dark:bg-white/2',
  doing: 'bg-blue-50/50 dark:bg-[#00bffd]/4',
  done:  'bg-emerald-50/50 dark:bg-[#00dc82]/4',
};

const KanbanColumn = ({ col, colIndex, cards, onAddCard, onEditCard, onDeleteCard, onMoveCard, onToggleCheck, onClearDone, dragOver, dragId, onDragOver, onDragLeave, onDrop }) => {
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col min-w-0 flex-1">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <col.Icon size={14} strokeWidth={2.2} className={col.headerCls} />
          <span className={`text-xs font-bold uppercase tracking-wider ${col.headerCls}`}>{col.label}</span>
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white transition-all duration-150 ${col.dotCls}`}>
            {cards.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {col.id === 'done' && cards.length > 0 && (
            <button onClick={onClearDone} title="Remover todas as concluídas"
              className="px-2 py-1 rounded-lg text-[10px] font-medium text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-150 ease-out cursor-pointer">
              Limpar
            </button>
          )}
          <button onClick={() => setAdding(true)} title="Nova tarefa"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all duration-200 ease-out cursor-pointer active:scale-90 hover:rotate-90">
            <Plus size={14} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`
          flex-1 rounded-2xl p-2 space-y-2 min-h-[180px]
          transition-all duration-150 ease-out
          ${COL_BG[col.id]}
          ${dragOver ? 'ring-2 ring-emerald-400/70 ring-offset-1 ring-offset-white dark:ring-offset-slate-900 bg-emerald-50/80 dark:bg-emerald-900/25 scale-[1.01]' : ''}
        `}
      >
        {adding && (
          <div className="animate-in slide-in-from-top-2 fade-in duration-150">
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-600 shadow-lg p-4">
              <CardForm
                onSave={(data) => { onAddCard(col.id, data); setAdding(false); }}
                onCancel={() => setAdding(false)}
              />
            </div>
          </div>
        )}

        {cards.length === 0 && !adding && (
          <div className="flex flex-col items-center justify-center py-10 text-slate-300 dark:text-slate-600 animate-in fade-in zoom-in-90 duration-300">
            <col.Icon size={28} strokeWidth={1.5} />
            <p className="text-xs mt-2 font-medium">Nenhuma tarefa</p>
          </div>
        )}

        {cards.map(task => (
          <div key={task.id} className="animate-in fade-in slide-in-from-bottom-2 duration-200">
            <KanbanCard
              task={task}
              colIndex={colIndex}
              totalCols={COLUMNS.length}
              onEdit={onEditCard}
              onDelete={onDeleteCard}
              onMove={onMoveCard}
              onToggleCheck={onToggleCheck}
              isDragging={dragId === task.id}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('taskId', task.id);
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Main Kanban ───────────────────────────────────────────── */

export const Kanban = () => {
  const [tasks,          setTasks]          = useState([]);
  const [board,          setBoard]          = useState('professional');
  const [editTask,       setEditTask]       = useState(null);
  const [dragOver,       setDragOver]       = useState(null);
  const [dragId,         setDragId]         = useState(null);
  const [search,         setSearch]         = useState('');
  const [filterPriority, setFilterPriority] = useState('all');

  useEffect(() => {
    api.getKanbanTasks().then(data => setTasks(data || []));
  }, []);

  const boardTasks = tasks.filter(t => t.board === board);

  const visibleTasks = boardTasks.filter(t => {
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.tags?.some(tag => tag.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const addCard = (column, data) => {
    const newTask = { id: crypto.randomUUID(), board, column, checklist: [], createdAt: new Date().toISOString(), ...data };
    setTasks(prev => [...prev, newTask]);
    api.createKanbanTask(newTask);
  };

  const updateCard = (id, data) => {
    setTasks(prev => {
      const current = prev.find(t => t.id === id);
      if (current) api.updateKanbanTask(id, { ...current, ...data });
      return prev.map(t => t.id === id ? { ...t, ...data } : t);
    });
    setEditTask(null);
  };

  const deleteCard = (id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    api.deleteKanbanTask(id);
  };

  const moveCard = (id, toCol) => {
    setTasks(prev => {
      const current = prev.find(t => t.id === id);
      if (current) api.updateKanbanTask(id, { ...current, column: toCol });
      return prev.map(t => t.id === id ? { ...t, column: toCol } : t);
    });
  };

  const clearDone = () => {
    setTasks(prev => {
      prev.filter(t => t.board === board && t.column === 'done').forEach(t => api.deleteKanbanTask(t.id));
      return prev.filter(t => !(t.board === board && t.column === 'done'));
    });
  };

  const toggleCheck = (taskId, checkId) => {
    setTasks(prev => {
      const updated = prev.map(t =>
        t.id === taskId
          ? { ...t, checklist: (t.checklist || []).map(c => c.id === checkId ? { ...c, done: !c.done } : c) }
          : t
      );
      const task = updated.find(t => t.id === taskId);
      if (task) api.updateKanbanTask(taskId, task);
      return updated;
    });
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('taskId');
    if (id) moveCard(id, colId);
    setDragOver(null);
    setDragId(null);
  };

  const total      = boardTasks.length;
  const done       = boardTasks.filter(t => t.column === 'done').length;
  const overdue    = boardTasks.filter(t => isOverdue(t.dueDate) && t.column !== 'done').length;
  const pct        = total > 0 ? Math.round((done / total) * 100) : 0;
  const isFiltered = search || filterPriority !== 'all';

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl px-6 py-4 shadow-sm border border-slate-100 dark:border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3">
          {/* Board tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-700/80 rounded-xl p-1 gap-1">
            {BOARDS.map(b => (
              <button key={b.id} onClick={() => setBoard(b.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ease-out cursor-pointer
                  ${board === b.id
                    ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-100 shadow-sm scale-[1.02]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}>
                <b.Icon size={14} strokeWidth={2} />
                {b.label}
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-colors duration-150
                  ${board === b.id ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300' : 'bg-slate-200 dark:bg-slate-600 text-slate-500'}`}>
                  {tasks.filter(t => t.board === b.id).length}
                </span>
              </button>
            ))}
          </div>

          {/* Busca */}
          <div className="relative flex-1 min-w-36 max-w-52">
            <Search size={13} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar tarefas..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-7 py-2 text-xs bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all duration-150"
            />
            {search && (
              <button onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors duration-150 cursor-pointer">
                <X size={11} strokeWidth={2.5} />
              </button>
            )}
          </div>

          {/* Filtro de prioridade */}
          <div className="flex items-center gap-1">
            {[{ id: 'all', label: 'Todas' }, ...Object.entries(PRIORITIES).map(([k, p]) => ({ id: k, label: p.label }))].map(opt => (
              <button key={opt.id} onClick={() => setFilterPriority(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-150 cursor-pointer
                  ${filterPriority === opt.id
                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}>
                {opt.label}
              </button>
            ))}
          </div>

          {/* Stats */}
          {total > 0 && (
            <div className="flex items-center gap-4 ml-auto">
              {overdue > 0 && (
                <span className="flex items-center gap-1.5 text-xs font-medium text-red-500">
                  <AlertCircle size={13} strokeWidth={2.5} />
                  {overdue} atrasada{overdue > 1 ? 's' : ''}
                </span>
              )}
              <div className="flex items-center gap-2">
                <div className="w-28 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{done}/{total} feito{done !== 1 ? 's' : ''}</span>
              </div>
            </div>
          )}
        </div>

        {isFiltered && (
          <div className="mt-3 flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/60 animate-in slide-in-from-top-1 fade-in duration-150">
            <span className="text-[11px] text-slate-400">
              {visibleTasks.length} tarefa{visibleTasks.length !== 1 ? 's' : ''} encontrada{visibleTasks.length !== 1 ? 's' : ''}
            </span>
            <button onClick={() => { setSearch(''); setFilterPriority('all'); }}
              className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer font-medium">
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* ── Colunas ── */}
      <div key={board} className="grid grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-1 duration-200">
        {COLUMNS.map((col, colIndex) => {
          const cards = visibleTasks
            .filter(t => t.column === col.id)
            .sort((a, b) => ({ urgent: 0, high: 1, medium: 2, low: 3 }[a.priority] ?? 2) - ({ urgent: 0, high: 1, medium: 2, low: 3 }[b.priority] ?? 2));

          return (
            <KanbanColumn
              key={col.id}
              col={col}
              colIndex={colIndex}
              cards={cards}
              onAddCard={addCard}
              onEditCard={setEditTask}
              onDeleteCard={deleteCard}
              onMoveCard={moveCard}
              onToggleCheck={toggleCheck}
              onClearDone={clearDone}
              dragOver={dragOver === col.id}
              dragId={dragId}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.id); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null); }}
              onDrop={(e) => handleDrop(e, col.id)}
            />
          );
        })}
      </div>

      {/* ── Modal de edição ── */}
      <Modal isOpen={!!editTask} onClose={() => setEditTask(null)} title="Editar tarefa" maxWidth="max-w-sm">
        {editTask && (
          <CardForm
            initial={editTask}
            onSave={(data) => updateCard(editTask.id, data)}
            onCancel={() => setEditTask(null)}
          />
        )}
      </Modal>
    </div>
  );
};
