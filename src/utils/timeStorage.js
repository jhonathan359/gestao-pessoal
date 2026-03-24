const KEYS = {
  ENTRIES:     'time_entries',
  CATEGORIES:  'time_categories',
  SESSION:     'time_active_session',
  HABITS:      'time_habits',
  HABIT_LOGS:  'time_habit_logs',
  WEEK_BLOCKS: 'time_week_blocks',
};

// Categorias que cobrem toda a rotina de vida
export const DEFAULT_TIME_CATEGORIES = [
  { id: 'tc1',  name: 'Trabalho',          color: '#3b82f6', hourlyRate: null },
  { id: 'tc2',  name: 'Trânsito',          color: '#f97316', hourlyRate: null },
  { id: 'tc3',  name: 'Tarefas de Casa',   color: '#f59e0b', hourlyRate: null },
  { id: 'tc4',  name: 'Alimentação',       color: '#10b981', hourlyRate: null },
  { id: 'tc5',  name: 'Exercício',         color: '#ef4444', hourlyRate: null },
  { id: 'tc6',  name: 'Estudo',            color: '#8b5cf6', hourlyRate: null },
  { id: 'tc7',  name: 'Lazer',             color: '#ec4899', hourlyRate: null },
  { id: 'tc8',  name: 'Sono / Descanso',   color: '#06b6d4', hourlyRate: null },
  { id: 'tc9',  name: 'Saúde / Médico',    color: '#84cc16', hourlyRate: null },
  { id: 'tc10', name: 'Compras / Banco',   color: '#a78bfa', hourlyRate: null },
  { id: 'tc11', name: 'Higiene Pessoal',   color: '#fb7185', hourlyRate: null },
  { id: 'tc12', name: 'Freelance',         color: '#14b8a6', hourlyRate: null },
];

const get = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
};
const set = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const remove = (key) => localStorage.removeItem(key);

export const timeStorage = {
  getEntries:    () => get(KEYS.ENTRIES, []),
  setEntries:    (e) => set(KEYS.ENTRIES, e),

  getCategories: () => get(KEYS.CATEGORIES, null) ?? DEFAULT_TIME_CATEGORIES,
  setCategories: (c) => set(KEYS.CATEGORIES, c),

  getSession:    () => get(KEYS.SESSION, null),
  setSession:    (s) => s ? set(KEYS.SESSION, s) : remove(KEYS.SESSION),

  getHabits:     () => get(KEYS.HABITS, []),
  setHabits:     (h) => set(KEYS.HABITS, h),

  getHabitLogs:  () => get(KEYS.HABIT_LOGS, []),
  setHabitLogs:  (l) => set(KEYS.HABIT_LOGS, l),

  getWeekBlocks: () => get(KEYS.WEEK_BLOCKS, []),
  setWeekBlocks: (b) => set(KEYS.WEEK_BLOCKS, b),
};
