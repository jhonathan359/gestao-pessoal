import { createContext, useContext, useEffect, useState } from 'react';
import { storage } from '../utils/storage';
import { filterTransactionsByCurrentCycle } from '../utils/dateHelpers';
import { getTransactionsToGenerate } from '../utils/recurring';

const FinancialContext = createContext();

export const FinancialProvider = ({ children }) => {
  const [config, setConfig] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [goals, setGoals] = useState([]);
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadedConfig = storage.getConfig();
    const loadedTx = storage.getTransactions();
    const loadedRec = storage.getRecurring();
    const loadedGoals = storage.getGoals();
    const loadedDebts = storage.getDebts();

    // Gera transações recorrentes pendentes para o ciclo atual
    const toCreate = getTransactionsToGenerate(loadedRec, loadedConfig.cycleDay, loadedTx);
    const allTx = toCreate.length > 0 ? [...loadedTx, ...toCreate] : loadedTx;

    // Atualiza occurrencesGenerated dos recorrentes que geraram
    const updatedRec = toCreate.length > 0
      ? loadedRec.map(r => {
          const generated = toCreate.filter(t => t.recurringId === r.id).length;
          return generated > 0
            ? { ...r, occurrencesGenerated: (r.occurrencesGenerated || 0) + generated }
            : r;
        })
      : loadedRec;

    setConfig(loadedConfig);
    setTransactions(allTx);
    setRecurring(updatedRec);
    setGoals(loadedGoals);
    setDebts(loadedDebts);
    if (toCreate.length > 0) storage.setTransactions(allTx);
    if (toCreate.length > 0) storage.setRecurring(updatedRec);
    setLoading(false);
  }, []);

  useEffect(() => { if (config && !loading) storage.setConfig(config); }, [config, loading]);
  useEffect(() => { if (!loading) storage.setTransactions(transactions); }, [transactions, loading]);
  useEffect(() => { if (!loading) storage.setRecurring(recurring); }, [recurring, loading]);
  useEffect(() => { if (!loading) storage.setGoals(goals); }, [goals, loading]);
  useEffect(() => { if (!loading) storage.setDebts(debts); }, [debts, loading]);

  const value = {
    config,
    transactions,
    recurring,
    loading,
    currentCycleTransactions: config
      ? filterTransactionsByCurrentCycle(transactions, config.cycleDay)
      : [],

    updateConfig: (updates) => setConfig(prev => ({ ...prev, ...updates })),

    addTransaction: (tx) =>
      setTransactions(prev => [
        ...prev,
        { id: Date.now().toString(), date: new Date().toISOString().split('T')[0], ...tx },
      ]),

    updateTransaction: (id, updates) =>
      setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t)),

    deleteTransaction: (id) =>
      setTransactions(prev => prev.filter(t => t.id !== id)),

    getCategory: (id) => config?.categories.find(c => c.id === id),
    getIncomeCategory: (id) => config?.incomeCategories.find(c => c.id === id),
    getPaymentMethod: (id) => config?.paymentMethods.find(p => p.id === id),

    // Metas
    goals,
    addGoal: (goal) =>
      setGoals(prev => [...prev, { id: Date.now().toString(), createdAt: new Date().toISOString(), ...goal }]),
    updateGoal: (id, updates) =>
      setGoals(prev => prev.map(g => g.id === id ? { ...g, ...updates } : g)),
    deleteGoal: (id) =>
      setGoals(prev => prev.filter(g => g.id !== id)),

    // Dívidas
    debts,
    addDebt: (debt) =>
      setDebts(prev => [...prev, { id: Date.now().toString(), createdAt: new Date().toISOString(), payments: [], ...debt }]),
    updateDebt: (id, updates) =>
      setDebts(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d)),
    deleteDebt: (id) =>
      setDebts(prev => prev.filter(d => d.id !== id)),
    addDebtPayment: (debtId, payment) =>
      setDebts(prev => prev.map(d => {
        if (d.id !== debtId) return d;
        const newBalance = Math.max(0, d.remainingBalance - payment.amount);
        return { ...d, remainingBalance: newBalance, payments: [...(d.payments || []), { id: Date.now().toString(), ...payment }] };
      })),

    // Recorrentes
    addRecurring: (rec) => {
      const newRec = { id: Date.now().toString(), occurrencesGenerated: 0, isActive: true, ...rec };
      // Gera imediatamente a transação do ciclo atual, sem esperar o próximo carregamento
      const toCreate = getTransactionsToGenerate([newRec], config.cycleDay, transactions);
      const finalRec = toCreate.length > 0
        ? { ...newRec, occurrencesGenerated: toCreate.length }
        : newRec;
      setRecurring(prev => [...prev, finalRec]);
      if (toCreate.length > 0) {
        setTransactions(prev => [...prev, ...toCreate]);
      }
    },

    updateRecurring: (id, updates) => {
      setRecurring(prev => {
        const updated = prev.map(r => (r.id === id ? { ...r, ...updates } : r));
        // Se está reativando, regenera a transação do ciclo atual se estiver faltando
        if (updates.isActive === true) {
          const rec = updated.find(r => r.id === id);
          if (rec) {
            const toCreate = getTransactionsToGenerate([rec], config.cycleDay, transactions);
            if (toCreate.length > 0) {
              setTransactions(t => [...t, ...toCreate]);
              return updated.map(r => r.id === id
                ? { ...r, occurrencesGenerated: (r.occurrencesGenerated || 0) + toCreate.length }
                : r
              );
            }
          }
        }
        return updated;
      });
    },

    deleteRecurring: (id) => {
      setRecurring(prev => prev.filter(r => r.id !== id));
      // Remove também as transações geradas por este recorrente
      setTransactions(prev => prev.filter(t => t.recurringId !== id));
    },

    // Backup & Restaurar
    importData: ({ config: c, transactions: t, recurring: r, goals: g, debts: d }) => {
      if (c) setConfig(c);
      if (Array.isArray(t)) setTransactions(t);
      if (Array.isArray(r)) setRecurring(r);
      if (Array.isArray(g)) setGoals(g);
      if (Array.isArray(d)) setDebts(d);
    },
  };

  return (
    <FinancialContext.Provider value={value}>
      {children}
    </FinancialContext.Provider>
  );
};

export const useFinancial = () => {
  const ctx = useContext(FinancialContext);
  if (!ctx) throw new Error('useFinancial fora do FinancialProvider');
  return ctx;
};
