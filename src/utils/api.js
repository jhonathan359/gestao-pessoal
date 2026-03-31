const BASE = '/api';

const req = async (method, path, body) => {
  const opts = {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };
  const res = await fetch(BASE + path, opts);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
};

export const api = {
  // ── Configuração ──────────────────────────────────────────────────────────
  getConfig: ()          => req('GET',    '/config'),
  updateConfig: (data)   => req('PUT',    '/config', data),

  addCategory:    (cat)      => req('POST',   '/categories', cat),
  updateCategory: (id, cat)  => req('PUT',    `/categories/${id}`, cat),
  deleteCategory: (id)       => req('DELETE', `/categories/${id}`),

  addIncomeCategory:    (cat)     => req('POST',   '/income-categories', cat),
  updateIncomeCategory: (id, cat) => req('PUT',    `/income-categories/${id}`, cat),
  deleteIncomeCategory: (id)      => req('DELETE', `/income-categories/${id}`),

  addPaymentMethod:    (pm)     => req('POST',   '/payment-methods', pm),
  updatePaymentMethod: (id, pm) => req('PUT',    `/payment-methods/${id}`, pm),
  deletePaymentMethod: (id)     => req('DELETE', `/payment-methods/${id}`),

  // ── Transações ────────────────────────────────────────────────────────────
  getTransactions:         ()        => req('GET',    '/transactions'),
  createTransaction:       (tx)      => req('POST',   '/transactions', tx),
  batchCreateTransactions: (txs)     => req('POST',   '/transactions/batch', txs),
  updateTransaction:       (id, tx)  => req('PUT',    `/transactions/${id}`, tx),
  deleteTransaction:       (id)      => req('DELETE', `/transactions/${id}`),

  // ── Recorrentes ───────────────────────────────────────────────────────────
  getRecurring:     ()        => req('GET',    '/recurring'),
  createRecurring:  (rec)     => req('POST',   '/recurring', rec),
  updateRecurring:  (id, rec) => req('PUT',    `/recurring/${id}`, rec),
  deleteRecurring:  (id)      => req('DELETE', `/recurring/${id}`),

  // ── Metas ─────────────────────────────────────────────────────────────────
  getGoals:    ()          => req('GET',    '/goals'),
  createGoal:  (goal)      => req('POST',   '/goals', goal),
  updateGoal:  (id, goal)  => req('PUT',    `/goals/${id}`, goal),
  deleteGoal:  (id)        => req('DELETE', `/goals/${id}`),

  // ── Dívidas ───────────────────────────────────────────────────────────────
  getDebts:           ()                  => req('GET',    '/debts'),
  createDebt:         (debt)              => req('POST',   '/debts', debt),
  updateDebt:         (id, debt)          => req('PUT',    `/debts/${id}`, debt),
  deleteDebt:         (id)                => req('DELETE', `/debts/${id}`),
  addDebtPayment:     (debtId, payment)   => req('POST',   `/debts/${debtId}/payments`, payment),
  deleteDebtPayment:  (debtId, pid)       => req('DELETE', `/debts/${debtId}/payments/${pid}`),

  // ── Categorias de tempo ───────────────────────────────────────────────────
  getTimeCategories:    ()        => req('GET',    '/time/categories'),
  addTimeCategory:      (cat)     => req('POST',   '/time/categories', cat),
  updateTimeCategory:   (id, cat) => req('PUT',    `/time/categories/${id}`, cat),
  deleteTimeCategory:   (id)      => req('DELETE', `/time/categories/${id}`),

  // ── Registros de tempo ────────────────────────────────────────────────────
  getTimeEntries:    ()           => req('GET',    '/time/entries'),
  createTimeEntry:   (entry)      => req('POST',   '/time/entries', entry),
  updateTimeEntry:   (id, entry)  => req('PUT',    `/time/entries/${id}`, entry),
  deleteTimeEntry:   (id)         => req('DELETE', `/time/entries/${id}`),

  // ── Hábitos ───────────────────────────────────────────────────────────────
  getHabits:       ()          => req('GET',    '/habits'),
  createHabit:     (habit)     => req('POST',   '/habits', habit),
  updateHabit:     (id, habit) => req('PUT',    `/habits/${id}`, habit),
  deleteHabit:     (id)        => req('DELETE', `/habits/${id}`),

  // ── Logs de hábitos ───────────────────────────────────────────────────────
  getHabitLogs:    ()                    => req('GET',  '/habit-logs'),
  toggleHabitLog:  (habitId, date)       => req('POST', '/habit-logs/toggle', { habitId, date }),

  // ── Planejador semanal ────────────────────────────────────────────────────
  getWeekBlocks:          ()          => req('GET',    '/week-blocks'),
  createWeekBlock:        (block)     => req('POST',   '/week-blocks', block),
  batchCreateWeekBlocks:  (blocks)    => req('POST',   '/week-blocks/batch', blocks),
  updateWeekBlock:        (id, block) => req('PUT',    `/week-blocks/${id}`, block),
  deleteWeekBlock:        (id)        => req('DELETE', `/week-blocks/${id}`),

  // ── Kanban ────────────────────────────────────────────────────────────────
  getKanbanTasks:    ()          => req('GET',    '/kanban/tasks'),
  createKanbanTask:  (task)      => req('POST',   '/kanban/tasks', task),
  updateKanbanTask:  (id, task)  => req('PUT',    `/kanban/tasks/${id}`, task),
  deleteKanbanTask:  (id)        => req('DELETE', `/kanban/tasks/${id}`),
};
