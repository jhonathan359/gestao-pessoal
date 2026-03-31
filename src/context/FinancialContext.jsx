import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../utils/api';
import { filterTransactionsByCurrentCycle } from '../utils/dateHelpers';
import { getTransactionsToGenerate } from '../utils/recurring';

const FinancialContext = createContext();

// Sincroniza um array de objetos (ex: categories) com o backend,
// detectando adds, removes e updates por comparação de IDs.
const syncArray = (oldArr, newArr, fns) => {
  const { add, update, del } = fns;
  newArr.filter(n => !oldArr.find(o => o.id === n.id)).forEach(add);
  oldArr.filter(o => !newArr.find(n => n.id === o.id)).forEach(c => del(c.id));
  newArr
    .filter(n => { const o = oldArr.find(x => x.id === n.id); return o && JSON.stringify(o) !== JSON.stringify(n); })
    .forEach(n => update(n.id, n));
};

export const FinancialProvider = ({ children }) => {
  const [config,       setConfig]       = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [recurring,    setRecurring]    = useState([]);
  const [goals,        setGoals]        = useState([]);
  const [debts,        setDebts]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [apiError,     setApiError]     = useState(null);

  // Ref para acessar config atual de dentro de closures sem stale state
  const configRef = useRef(null);
  configRef.current = config;

  useEffect(() => {
    (async () => {
      try {
        const [cfg, txs, recs, gls, dbs] = await Promise.all([
          api.getConfig(),
          api.getTransactions(),
          api.getRecurring(),
          api.getGoals(),
          api.getDebts(),
        ]);

        // Gera transações recorrentes pendentes para o ciclo atual
        const toCreate = getTransactionsToGenerate(recs, cfg.cycleDay, txs);
        let allTx  = txs;
        let allRec = recs;

        if (toCreate.length > 0) {
          const created = await api.batchCreateTransactions(toCreate);
          allTx = [...txs, ...created];

          allRec = recs.map(r => {
            const gen = created.filter(t => t.recurringId === r.id).length;
            return gen > 0 ? { ...r, occurrencesGenerated: (r.occurrencesGenerated || 0) + gen } : r;
          });

          // Persiste contadores atualizados
          const changed = allRec.filter((r, i) => r.occurrencesGenerated !== recs[i].occurrencesGenerated);
          await Promise.all(changed.map(r => api.updateRecurring(r.id, r)));
        }

        setConfig(cfg);
        setTransactions(allTx);
        setRecurring(allRec);
        setGoals(gls);
        setDebts(dbs);
      } catch (err) {
        setApiError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = {
    config,
    transactions,
    recurring,
    goals,
    debts,
    loading,
    apiError,

    currentCycleTransactions: config
      ? filterTransactionsByCurrentCycle(transactions, config.cycleDay)
      : [],

    // ── Config ────────────────────────────────────────────────────────────
    updateConfig: (updates) => {
      const current = configRef.current;
      setConfig(prev => ({ ...prev, ...updates }));

      const scalarKeys = ['monthlyIncome', 'budgetLimit', 'reserveRate', 'cycleDay'];
      if (scalarKeys.some(k => k in updates)) {
        api.updateConfig({
          monthlyIncome: updates.monthlyIncome ?? current.monthlyIncome,
          budgetLimit:   updates.budgetLimit   ?? current.budgetLimit,
          reserveRate:   updates.reserveRate   ?? current.reserveRate,
          cycleDay:      updates.cycleDay      ?? current.cycleDay,
        });
      }

      if (updates.categories) {
        syncArray(current.categories, updates.categories, {
          add:    c       => api.addCategory(c),
          update: (id, c) => api.updateCategory(id, c),
          del:    id      => api.deleteCategory(id),
        });
      }

      if (updates.incomeCategories) {
        syncArray(current.incomeCategories, updates.incomeCategories, {
          add:    c       => api.addIncomeCategory(c),
          update: (id, c) => api.updateIncomeCategory(id, c),
          del:    id      => api.deleteIncomeCategory(id),
        });
      }

      if (updates.paymentMethods) {
        syncArray(current.paymentMethods, updates.paymentMethods, {
          add:    c       => api.addPaymentMethod(c),
          update: (id, c) => api.updatePaymentMethod(id, c),
          del:    id      => api.deletePaymentMethod(id),
        });
      }
    },

    getCategory:       (id) => config?.categories.find(c => c.id === id),
    getIncomeCategory: (id) => config?.incomeCategories.find(c => c.id === id),
    getPaymentMethod:  (id) => config?.paymentMethods.find(p => p.id === id),

    // ── Transações ────────────────────────────────────────────────────────
    addTransaction: (tx) => {
      const newTx = { id: crypto.randomUUID(), date: new Date().toISOString().split('T')[0], ...tx };
      setTransactions(prev => [...prev, newTx]);
      api.createTransaction(newTx);
    },

    updateTransaction: (id, updates) => {
      setTransactions(prev => {
        const current = prev.find(t => t.id === id);
        if (current) api.updateTransaction(id, { ...current, ...updates });
        return prev.map(t => t.id === id ? { ...t, ...updates } : t);
      });
    },

    deleteTransaction: (id) => {
      setTransactions(prev => prev.filter(t => t.id !== id));
      api.deleteTransaction(id);
    },

    // ── Metas ─────────────────────────────────────────────────────────────
    addGoal: (goal) => {
      const newGoal = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...goal };
      setGoals(prev => [...prev, newGoal]);
      api.createGoal(newGoal);
    },

    updateGoal: (id, updates) => {
      setGoals(prev => {
        const current = prev.find(g => g.id === id);
        if (current) api.updateGoal(id, { ...current, ...updates });
        return prev.map(g => g.id === id ? { ...g, ...updates } : g);
      });
    },

    deleteGoal: (id) => {
      setGoals(prev => prev.filter(g => g.id !== id));
      api.deleteGoal(id);
    },

    // ── Dívidas ───────────────────────────────────────────────────────────
    addDebt: (debt) => {
      const newDebt = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), payments: [], ...debt };
      setDebts(prev => [...prev, newDebt]);
      api.createDebt(newDebt);
    },

    updateDebt: (id, updates) => {
      setDebts(prev => {
        const current = prev.find(d => d.id === id);
        if (current) api.updateDebt(id, { ...current, ...updates });
        return prev.map(d => d.id === id ? { ...d, ...updates } : d);
      });
    },

    deleteDebt: (id) => {
      setDebts(prev => prev.filter(d => d.id !== id));
      api.deleteDebt(id); // o servidor remove os pagamentos associados
    },

    addDebtPayment: (debtId, payment) => {
      const payWithId = { id: crypto.randomUUID(), ...payment };
      setDebts(prev => prev.map(d => {
        if (d.id !== debtId) return d;
        const newBalance = Math.max(0, d.remainingBalance - payment.amount);
        return { ...d, remainingBalance: newBalance, payments: [...(d.payments || []), payWithId] };
      }));
      api.addDebtPayment(debtId, payWithId);
    },

    // ── Recorrentes ───────────────────────────────────────────────────────
    addRecurring: (rec) => {
      const cfg = configRef.current;
      const newRec = { id: crypto.randomUUID(), occurrencesGenerated: 0, isActive: true, ...rec };
      setTransactions(prev => {
        const toCreate = getTransactionsToGenerate([newRec], cfg.cycleDay, prev);
        const finalRec = toCreate.length > 0
          ? { ...newRec, occurrencesGenerated: toCreate.length }
          : newRec;

        setRecurring(r => [...r, finalRec]);
        api.createRecurring(finalRec);

        if (toCreate.length > 0) {
          api.batchCreateTransactions(toCreate);
          return [...prev, ...toCreate];
        }
        return prev;
      });
    },

    updateRecurring: (id, updates) => {
      const cfg = configRef.current;
      setRecurring(prev => {
        const updated = prev.map(r => r.id === id ? { ...r, ...updates } : r);
        const rec = updated.find(r => r.id === id);
        api.updateRecurring(id, rec);

        // Se está reativando, verifica se precisa gerar transação do ciclo atual
        if (updates.isActive === true && rec) {
          setTransactions(txs => {
            const toCreate = getTransactionsToGenerate([rec], cfg.cycleDay, txs);
            if (toCreate.length > 0) {
              api.batchCreateTransactions(toCreate);
              const finalRec = { ...rec, occurrencesGenerated: (rec.occurrencesGenerated || 0) + toCreate.length };
              api.updateRecurring(id, finalRec);
              setRecurring(r => r.map(x => x.id === id ? finalRec : x));
              return [...txs, ...toCreate];
            }
            return txs;
          });
        }

        return updated;
      });
    },

    deleteRecurring: (id) => {
      setRecurring(prev => prev.filter(r => r.id !== id));
      setTransactions(prev => prev.filter(t => t.recurringId !== id));
      api.deleteRecurring(id); // o servidor remove as transações associadas
    },

    // ── Backup & Restaurar ────────────────────────────────────────────────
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
