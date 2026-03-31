import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../utils/api';

const TimeContext = createContext();

// Sessão ativa do timer — mantida no localStorage por ser dado efêmero
const SESSION_KEY = 'time_active_session';
const getSession = () => { try { const v = localStorage.getItem(SESSION_KEY); return v ? JSON.parse(v) : null; } catch { return null; } };
const setSession = (s) => s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY);

export const TimeProvider = ({ children }) => {
  const [entries,    setEntries]    = useState([]);
  const [categories, setCategories] = useState([]);
  const [habits,     setHabits]     = useState([]);
  const [habitLogs,  setHabitLogs]  = useState([]);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [cats, ents, hbs, hbLogs, wbs] = await Promise.all([
          api.getTimeCategories(),
          api.getTimeEntries(),
          api.getHabits(),
          api.getHabitLogs(),
          api.getWeekBlocks(),
        ]);
        setCategories(cats || []);
        setEntries(ents || []);
        setHabits(hbs || []);
        setHabitLogs(hbLogs || []);
        setWeekBlocks(wbs || []);
      } catch (err) {
        console.error('Erro ao carregar módulo de tempo:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = {
    entries,
    categories,
    habits,
    habitLogs,
    weekBlocks,
    loading,
    getSession,
    setSession,

    // ── Registros de tempo ───────────────────────────────────────────────
    addEntry: (entry) => {
      const newEntry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...entry };
      setEntries(prev => [...prev, newEntry]);
      api.createTimeEntry(newEntry);
    },

    updateEntry: (id, updates) => {
      setEntries(prev => {
        const current = prev.find(e => e.id === id);
        if (current) api.updateTimeEntry(id, { ...current, ...updates });
        return prev.map(e => e.id === id ? { ...e, ...updates } : e);
      });
    },

    deleteEntry: (id) => {
      setEntries(prev => prev.filter(e => e.id !== id));
      api.deleteTimeEntry(id);
    },

    // ── Categorias de tempo ──────────────────────────────────────────────
    addCategory: (cat) => {
      const newCat = { id: crypto.randomUUID(), ...cat };
      setCategories(prev => [...prev, newCat]);
      api.addTimeCategory(newCat);
    },

    updateCategory: (id, updates) => {
      setCategories(prev => {
        const current = prev.find(c => c.id === id);
        if (current) api.updateTimeCategory(id, { ...current, ...updates });
        return prev.map(c => c.id === id ? { ...c, ...updates } : c);
      });
    },

    deleteCategory: (id) => {
      setCategories(prev => prev.filter(c => c.id !== id));
      api.deleteTimeCategory(id);
    },

    // ── Hábitos ──────────────────────────────────────────────────────────
    addHabit: (habit) => {
      const newHabit = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), order: 0, ...habit };
      setHabits(prev => {
        const withOrder = { ...newHabit, order: prev.length };
        api.createHabit(withOrder);
        return [...prev, withOrder];
      });
    },

    updateHabit: (id, updates) => {
      setHabits(prev => {
        const current = prev.find(h => h.id === id);
        if (current) api.updateHabit(id, { ...current, ...updates });
        return prev.map(h => h.id === id ? { ...h, ...updates } : h);
      });
    },

    deleteHabit: (id) => {
      setHabits(prev => prev.filter(h => h.id !== id));
      setHabitLogs(prev => prev.filter(l => l.habitId !== id));
      api.deleteHabit(id); // o servidor remove os logs associados
    },

    // ── Blocos do planejador semanal ─────────────────────────────────────
    addWeekBlock: (block) => {
      const newBlock = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...block };
      setWeekBlocks(prev => [...prev, newBlock]);
      api.createWeekBlock(newBlock);
    },

    updateWeekBlock: (id, updates) => {
      setWeekBlocks(prev => {
        const current = prev.find(b => b.id === id);
        if (current) api.updateWeekBlock(id, { ...current, ...updates });
        return prev.map(b => b.id === id ? { ...b, ...updates } : b);
      });
    },

    deleteWeekBlock: (id) => {
      setWeekBlocks(prev => prev.filter(b => b.id !== id));
      api.deleteWeekBlock(id);
    },

    copyWeekBlocks: (fromBlocks, targetWeekStart) => {
      const fromStart = new Date(fromBlocks[0]?.date);
      const toStart   = new Date(targetWeekStart);
      const diffDays  = Math.round((toStart - fromStart) / 86400000);

      const newBlocks = fromBlocks.map(b => {
        const d = new Date(b.date);
        d.setDate(d.getDate() + diffDays);
        return { ...b, id: crypto.randomUUID(), date: d.toISOString().split('T')[0] };
      });

      setWeekBlocks(prev => [...prev, ...newBlocks]);
      api.batchCreateWeekBlocks(newBlocks);
    },

    // ── Toggle check-in de hábito ────────────────────────────────────────
    toggleHabitLog: (habitId, date) => {
      const exists = habitLogs.some(l => l.habitId === habitId && l.date === date);
      if (exists) {
        setHabitLogs(prev => prev.filter(l => !(l.habitId === habitId && l.date === date)));
      } else {
        setHabitLogs(prev => [...prev, { id: crypto.randomUUID(), habitId, date }]);
      }
      api.toggleHabitLog(habitId, date);
    },
  };

  return <TimeContext.Provider value={value}>{children}</TimeContext.Provider>;
};

export const useTime = () => {
  const ctx = useContext(TimeContext);
  if (!ctx) throw new Error('useTime fora do TimeProvider');
  return ctx;
};
