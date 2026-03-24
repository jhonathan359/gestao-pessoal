import { startOfDay, endOfDay, isSameMonth } from 'date-fns';

/**
 * Retorna o período do ciclo mensal baseado no cycleDay
 * @param {number} cycleDay - Dia do mês que inicia o ciclo (1-31)
 * @param {Date} referenceDate - Data de referência (padrão: hoje)
 * @returns {Object} { start: Date, end: Date }
 */
export const getCycleRange = (cycleDay, referenceDate = new Date()) => {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  let start, end;

  if (day >= cycleDay) {
    // Neste mês
    start = new Date(year, month, cycleDay);
    // Próximo mês
    end = new Date(year, month + 1, cycleDay - 1);
  } else {
    // Mês anterior
    start = new Date(year, month - 1, cycleDay);
    end = new Date(year, month, cycleDay - 1);
  }

  return {
    start: startOfDay(start),
    end: endOfDay(end),
  };
};

/**
 * Filtra transações dentro do ciclo mensal atual
 */
export const filterTransactionsByCurrentCycle = (transactions, cycleDay) => {
  const { start, end } = getCycleRange(cycleDay);
  return transactions.filter(t => {
    // Usa T12:00:00 para evitar problema de timezone (datas ISO sem hora são UTC)
    const date = new Date(t.date + 'T12:00:00');
    return date >= start && date <= end;
  });
};

/**
 * Retorna os últimos N ciclos completos anteriores ao atual
 */
export const getPastCycles = (cycleDay, n = 6) => {
  const { start: currentStart } = getCycleRange(cycleDay);
  const cycles = [];

  for (let i = n; i >= 1; i--) {
    const y = currentStart.getMonth() - i < 0
      ? currentStart.getFullYear() - Math.ceil((i - currentStart.getMonth()) / 12)
      : currentStart.getFullYear();
    const m = ((currentStart.getMonth() - i) % 12 + 12) % 12;

    const start = startOfDay(new Date(y, m, cycleDay));
    const endRaw = new Date(y, m + 1, cycleDay - 1);
    const end = endOfDay(endRaw);

    const month = start.toLocaleDateString('pt-BR', { month: 'short' });
    const yearShort = start.toLocaleDateString('pt-BR', { year: '2-digit' });
    cycles.push({ start, end, label: `${month} ${yearShort}` });
  }

  return cycles;
};

/**
 * Agrupa transações por categoria
 */
export const groupByCategory = (transactions) => {
  return transactions.reduce((acc, t) => {
    if (!acc[t.categoryId]) {
      acc[t.categoryId] = [];
    }
    acc[t.categoryId].push(t);
    return acc;
  }, {});
};
