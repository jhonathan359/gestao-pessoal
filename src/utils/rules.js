/**
 * Implementação das regras de negócio RN01-RN10
 */

/**
 * RN04 + RN09 - Validação de nova despesa
 * Retorna { isValid: boolean, errors: string[] }
 */
export const validateTransaction = (transaction, config, currentCycleTransactions, allTransactions) => {
  const errors = [];

  // Valor positivo
  if (!transaction.amount || transaction.amount <= 0) {
    errors.push('Valor deve ser positivo');
  }

  // Categoria válida
  const categoryExists = config.categories.some(c => c.id === transaction.categoryId);
  if (!categoryExists) {
    errors.push('Categoria inválida');
  }

  // Apenas para despesas, verificar limites
  if (transaction.type === 'expense') {
    // RN01 - Limite global: sempre calculado sobre a renda configurada
    const totalExpenses = currentCycleTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const newTotal = totalExpenses + transaction.amount;
    const budgetLimit = (config.monthlyIncome * config.budgetLimit) / 100;
    if (newTotal > budgetLimit) {
      errors.push(`Limite global excedido (máx: R$ ${budgetLimit.toFixed(2)})`);
    }

    // RN03 - Limite por categoria
    const category = config.categories.find(c => c.id === transaction.categoryId);
    if (category && category.limitPercent) {
      const categoryLimit = (config.monthlyIncome * category.limitPercent) / 100;
      const categoryTotal = currentCycleTransactions
        .filter(t => t.type === 'expense' && t.categoryId === transaction.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);

      const newCategoryTotal = categoryTotal + transaction.amount;
      if (newCategoryTotal > categoryLimit) {
        errors.push(`Limite da categoria "${category.name}" excedido (máx: R$ ${categoryLimit.toFixed(2)})`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * RN05 - Monitoramento progressivo do orçamento
 * Retorna: { status: 'healthy'|'warning'|'alert'|'critical'|'exceeded', percentUsed: number }
 */
export const getBudgetStatus = (currentCycleTransactions, config) => {
  // Renda real registrada no ciclo (para exibição nos KPIs)
  const totalIncome = currentCycleTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || config.monthlyIncome;

  const totalExpenses = currentCycleTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Limite sempre calculado sobre a renda CONFIGURADA — lançamentos de receita
  // não devem encolher os limites quando o valor lançado é menor que o salário
  const budgetLimit = (config.monthlyIncome * config.budgetLimit) / 100;
  const percentUsed = budgetLimit > 0 ? (totalExpenses / budgetLimit) * 100 : 0;

  let status = 'healthy';
  if (percentUsed > 100) status = 'exceeded';
  else if (percentUsed >= 91) status = 'critical';
  else if (percentUsed >= 71) status = 'alert';
  else if (percentUsed >= 51) status = 'warning';

  return {
    status,
    percentUsed: Math.min(percentUsed, 100),
    totalIncome,
    totalExpenses,
    budgetLimit,
  };
};

/**
 * RN06 - Alertas preventivos
 * Retorna array de alertas
 */
export const getAlerts = (currentCycleTransactions, config) => {
  const { status, percentUsed } = getBudgetStatus(currentCycleTransactions, config);
  const alerts = [];

  if (percentUsed >= 90) {
    alerts.push({
      type: 'critical',
      message: `⚠️ Orçamento em nível crítico: ${percentUsed.toFixed(1)}% consumido`,
    });
  } else if (percentUsed >= 70) {
    alerts.push({
      type: 'warning',
      message: `⚠️ Atenção: ${percentUsed.toFixed(1)}% do orçamento consumido`,
    });
  }

  // RN03 - Alertas por categoria (limite sempre sobre renda configurada)
  config.categories.forEach(category => {
    if (!category.limitPercent) return;

    const categoryTotal = currentCycleTransactions
      .filter(t => t.type === 'expense' && t.categoryId === category.id)
      .reduce((sum, t) => sum + t.amount, 0);

    const categoryLimit = (config.monthlyIncome * category.limitPercent) / 100;
    const categoryPercent = (categoryTotal / categoryLimit) * 100;

    if (categoryPercent >= 90) {
      alerts.push({
        type: 'category-warning',
        message: `⚠️ Categoria "${category.name}" em risco: ${categoryPercent.toFixed(1)}% do limite`,
      });
    }
  });

  return alerts;
};

/**
 * RN07 - Classificação de saúde financeira
 */
export const getHealthClassification = (currentCycleTransactions, config) => {
  const { percentUsed } = getBudgetStatus(currentCycleTransactions, config);

  if (percentUsed <= 50) return 'healthy';
  if (percentUsed <= 80) return 'controlled';
  if (percentUsed <= 100) return 'risk';
  return 'critical';
};

/**
 * RN02 - Reserva financeira obrigatória
 */
export const getReserveAmount = (config) => {
  return (config.monthlyIncome * config.reserveRate) / 100;
};

/**
 * RN10 - Dados para fechamento do mês
 */
export const getMonthClosureData = (currentCycleTransactions, config) => {
  const totalIncome = currentCycleTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || config.monthlyIncome;

  const totalExpenses = currentCycleTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpenses;
  const healthStatus = getHealthClassification(currentCycleTransactions, config);

  return {
    totalIncome,
    totalExpenses,
    balance,
    healthStatus,
    date: new Date().toLocaleDateString('pt-BR'),
  };
};

/**
 * Score Financeiro (0-100) com critérios ponderados
 */
export const getFinancialScore = (currentCycleTransactions, config, debts = [], goals = []) => {
  const { percentUsed, totalIncome } = getBudgetStatus(currentCycleTransactions, config);
  const reserve = getReserveAmount(config);
  const criteria = [];

  // 1. Controle de gastos (30 pts)
  let gastosPts = percentUsed <= 50 ? 30 : percentUsed <= 70 ? 20 : percentUsed <= 85 ? 10 : 0;
  criteria.push({ label: 'Controle de gastos', pts: gastosPts, max: 30 });

  // 2. Gestão de dívidas (25 pts)
  const activeDebts = debts.filter(d => d.remainingBalance > 0);
  const totalDebt = activeDebts.reduce((s, d) => s + d.remainingBalance, 0);
  let dividasPts = activeDebts.length === 0 ? 25
    : totalDebt <= config.monthlyIncome ? 15
    : totalDebt <= config.monthlyIncome * 3 ? 8
    : 0;
  criteria.push({ label: 'Gestão de dívidas', pts: dividasPts, max: 25 });

  // 3. Meta de reserva (20 pts)
  let reservaPts = totalIncome >= reserve ? 20 : totalIncome >= reserve * 0.5 ? 10 : 0;
  criteria.push({ label: 'Meta de reserva', pts: reservaPts, max: 20 });

  // 4. Metas financeiras (15 pts)
  let metasPts = 0;
  if (goals.length > 0) {
    const avgProg = goals.reduce((s, g) => s + Math.min(g.savedAmount / (g.targetAmount || 1), 1), 0) / goals.length;
    metasPts = avgProg >= 0.5 ? 15 : avgProg >= 0.1 ? 10 : 5;
  }
  criteria.push({ label: 'Progresso de metas', pts: metasPts, max: 15 });

  // 5. Sem gastos atípicos (10 pts)
  const atypical = currentCycleTransactions.filter(t => t.isAtypical).length;
  const atipicoPts = atypical === 0 ? 10 : atypical === 1 ? 5 : 0;
  criteria.push({ label: 'Sem gastos atípicos', pts: atipicoPts, max: 10 });

  const score = criteria.reduce((s, c) => s + c.pts, 0);
  const label = score >= 80 ? 'Excelente' : score >= 60 ? 'Bom' : score >= 40 ? 'Regular' : score >= 20 ? 'Atenção' : 'Crítico';
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : score >= 20 ? '#f97316' : '#ef4444';

  return { score, label, color, criteria };
};

/**
 * Projeção financeira para os próximos 3 meses
 * Baseada na média dos últimos 3 meses de transações
 */
export const getProjection = (transactions, config) => {
  const now = new Date();
  const history = [];

  for (let i = 3; i >= 1; i--) {
    const y = now.getMonth() - i < 0 ? now.getFullYear() - 1 : now.getFullYear();
    const m = ((now.getMonth() - i) + 12) % 12;
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);

    const monthTx = transactions.filter(t => {
      const d = new Date(t.date + 'T12:00:00');
      return d >= start && d <= end;
    });

    const income   = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    history.push({ income: income || config.monthlyIncome, expenses });
  }

  const avgIncome   = history.reduce((s, h) => s + h.income, 0) / history.length;
  const avgExpenses = history.reduce((s, h) => s + h.expenses, 0) / history.length;

  return Array.from({ length: 3 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    return {
      label: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      income: avgIncome,
      expenses: avgExpenses,
      balance: avgIncome - avgExpenses,
    };
  });
};

/**
 * Detecção de gasto atípico (anomalia) - estratégico
 */
export const isAnomalousExpense = (categoryTransactions, newAmount) => {
  if (categoryTransactions.length < 3) return false;

  const amounts = categoryTransactions.map(t => t.amount);
  const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const maxNormal = avg * 2; // 2x a média

  return newAmount > maxNormal;
};
