const THROTTLE_KEY = 'gp_notif_throttle';
const ENABLED_KEY  = 'gp_notif_enabled';
const THROTTLE_MS  = 24 * 60 * 60 * 1000; // 24h por alerta

export const isNotifSupported       = () => 'Notification' in window;
export const getNotifPermission     = () => (isNotifSupported() ? Notification.permission : 'denied');
export const requestNotifPermission = () =>
  isNotifSupported() ? Notification.requestPermission() : Promise.resolve('denied');
export const getNotifEnabled        = () => localStorage.getItem(ENABLED_KEY) === 'true';
export const setNotifEnabled        = (v) => localStorage.setItem(ENABLED_KEY, v ? 'true' : 'false');

function wasRecentlySent(id) {
  try {
    const store = JSON.parse(localStorage.getItem(THROTTLE_KEY) || '{}');
    return Date.now() - (store[id] ?? 0) < THROTTLE_MS;
  } catch { return false; }
}

function markSent(id) {
  try {
    const store = JSON.parse(localStorage.getItem(THROTTLE_KEY) || '{}');
    store[id] = Date.now();
    localStorage.setItem(THROTTLE_KEY, JSON.stringify(store));
  } catch {}
}

function send(id, title, body) {
  if (wasRecentlySent(id)) return;
  new Notification(title, { body });
  markSent(id);
}

export function runNotifications({ config, currentCycleTransactions, debts = [], goals = [] }) {
  if (!isNotifSupported() || getNotifPermission() !== 'granted' || !getNotifEnabled()) return;

  const today = new Date();

  // Orçamento global >= 70%
  const totalExpenses = currentCycleTransactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const budgetMax = (config.monthlyIncome * config.budgetLimit) / 100;
  const budgetPct = budgetMax > 0 ? (totalExpenses / budgetMax) * 100 : 0;
  if (budgetPct >= 70) {
    send(
      'budget_global',
      'Orçamento Global',
      `Você usou ${budgetPct.toFixed(0)}% do limite mensal.`,
    );
  }

  // Limite por categoria >= 70%
  config.categories.forEach(cat => {
    if (!cat.limitPercent) return;
    const spent = currentCycleTransactions
      .filter(t => t.type === 'expense' && t.categoryId === cat.id)
      .reduce((s, t) => s + t.amount, 0);
    const limit = (config.monthlyIncome * cat.limitPercent) / 100;
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    if (pct >= 70) {
      send(
        `cat_${cat.id}`,
        `Limite: ${cat.name}`,
        `Você usou ${pct.toFixed(0)}% do limite desta categoria.`,
      );
    }
  });

  // Dívidas com vencimento nos próximos 3 dias
  debts.forEach(debt => {
    if (!debt.dueDay || debt.remainingBalance <= 0) return;
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), debt.dueDay);
    const nextDue = thisMonth >= today
      ? thisMonth
      : new Date(today.getFullYear(), today.getMonth() + 1, debt.dueDay);
    const daysLeft = Math.ceil((nextDue - today) / 86400000);
    if (daysLeft <= 3) {
      send(
        `debt_${debt.id}`,
        `Dívida a vencer: ${debt.name}`,
        `Vencimento em ${daysLeft} dia${daysLeft !== 1 ? 's' : ''}.`,
      );
    }
  });

  // Metas com prazo em <= 7 dias
  goals.forEach(goal => {
    if (!goal.deadline || goal.savedAmount >= goal.targetAmount) return;
    const daysLeft = Math.ceil((new Date(goal.deadline + 'T12:00:00') - today) / 86400000);
    if (daysLeft >= 0 && daysLeft <= 7) {
      send(
        `goal_${goal.id}`,
        `Meta próxima do prazo: ${goal.name}`,
        `Faltam ${daysLeft} dia${daysLeft !== 1 ? 's' : ''} para o prazo.`,
      );
    }
  });

  // Tarefas Kanban atrasadas
  try {
    const tasks = JSON.parse(localStorage.getItem('kanban_tasks') || '[]');
    tasks
      .filter(t => t.status !== 'done' && t.dueDate)
      .forEach(task => {
        const daysLeft = Math.ceil((new Date(task.dueDate + 'T12:00:00') - today) / 86400000);
        if (daysLeft < 0) {
          const late = Math.abs(daysLeft);
          send(
            `task_${task.id}`,
            `Tarefa atrasada: ${task.title}`,
            `Atrasada há ${late} dia${late !== 1 ? 's' : ''}.`,
          );
        }
      });
  } catch {}
}
