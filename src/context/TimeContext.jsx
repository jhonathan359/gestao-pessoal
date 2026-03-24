import { createContext, useContext, useEffect, useState } from 'react';
import { timeStorage } from '../utils/timeStorage';

const TimeContext = createContext();

export const TimeProvider = ({ children }) => {
  const [entries,    setEntries]    = useState([]);
  const [categories, setCategories] = useState([]);
  const [habits,     setHabits]     = useState([]);
  const [habitLogs,  setHabitLogs]  = useState([]);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    setEntries(timeStorage.getEntries());
    setCategories(timeStorage.getCategories());
    setHabits(timeStorage.getHabits());
    setHabitLogs(timeStorage.getHabitLogs());
    setWeekBlocks(timeStorage.getWeekBlocks());
    setLoading(false);
  }, []);

  useEffect(() => { if (!loading) timeStorage.setEntries(entries); },       [entries,    loading]);
  useEffect(() => { if (!loading) timeStorage.setCategories(categories); }, [categories, loading]);
  useEffect(() => { if (!loading) timeStorage.setHabits(habits); },         [habits,     loading]);
  useEffect(() => { if (!loading) timeStorage.setHabitLogs(habitLogs); },   [habitLogs,  loading]);
  useEffect(() => { if (!loading) timeStorage.setWeekBlocks(weekBlocks); }, [weekBlocks, loading]);

  const value = {
    entries,
    categories,
    habits,
    habitLogs,
    weekBlocks,
    loading,

    // Registros de tempo
    addEntry: (entry) =>
      setEntries(prev => [...prev, { id: Date.now().toString(), createdAt: new Date().toISOString(), ...entry }]),
    updateEntry: (id, updates) =>
      setEntries(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e)),
    deleteEntry: (id) =>
      setEntries(prev => prev.filter(e => e.id !== id)),

    // Categorias de tempo
    addCategory: (cat) =>
      setCategories(prev => [...prev, { id: Date.now().toString(), ...cat }]),
    updateCategory: (id, updates) =>
      setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c)),
    deleteCategory: (id) =>
      setCategories(prev => prev.filter(c => c.id !== id)),

    // Hábitos
    addHabit: (habit) =>
      setHabits(prev => [...prev, { id: Date.now().toString(), createdAt: new Date().toISOString(), order: prev.length, ...habit }]),
    updateHabit: (id, updates) =>
      setHabits(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h)),
    deleteHabit: (id) => {
      setHabits(prev => prev.filter(h => h.id !== id));
      setHabitLogs(prev => prev.filter(l => l.habitId !== id));
    },

    // Blocos do planejador semanal
    addWeekBlock: (block) =>
      setWeekBlocks(prev => [...prev, { id: Date.now().toString(), createdAt: new Date().toISOString(), ...block }]),
    updateWeekBlock: (id, updates) =>
      setWeekBlocks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b)),
    deleteWeekBlock: (id) =>
      setWeekBlocks(prev => prev.filter(b => b.id !== id)),
    copyWeekBlocks: (fromBlocks, targetWeekStart) =>
      setWeekBlocks(prev => {
        const fromStart = new Date(fromBlocks[0]?.date);
        const toStart   = new Date(targetWeekStart);
        const diffDays  = Math.round((toStart - fromStart) / 86400000);
        const newBlocks = fromBlocks.map(b => {
          const d = new Date(b.date);
          d.setDate(d.getDate() + diffDays);
          return { ...b, id: `${Date.now()}-${Math.random()}`, date: d.toISOString().split('T')[0] };
        });
        return [...prev, ...newBlocks];
      }),

    // Toggle check-in de um hábito para uma data
    toggleHabitLog: (habitId, date) =>
      setHabitLogs(prev => {
        const exists = prev.some(l => l.habitId === habitId && l.date === date);
        if (exists) return prev.filter(l => !(l.habitId === habitId && l.date === date));
        return [...prev, { id: Date.now().toString(), habitId, date }];
      }),
  };

  return <TimeContext.Provider value={value}>{children}</TimeContext.Provider>;
};

export const useTime = () => {
  const ctx = useContext(TimeContext);
  if (!ctx) throw new Error('useTime fora do TimeProvider');
  return ctx;
};
