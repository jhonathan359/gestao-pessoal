import { getCycleRange } from './dateHelpers';

/**
 * Verifica se um lançamento recorrente deve gerar uma transação no ciclo atual
 * e retorna as transações a serem criadas
 */
export const getTransactionsToGenerate = (recurringList, cycleDay, existingTransactions) => {
  const { start, end } = getCycleRange(cycleDay);
  const toCreate = [];

  for (const rec of recurringList) {
    if (!rec.isActive) continue;

    const recStart = new Date(rec.startDate + 'T12:00:00');
    const recEnd = rec.endDate ? new Date(rec.endDate + 'T12:00:00') : null;

    // Fora do período de vigência
    if (recStart > end) continue;
    if (recEnd && recEnd < start) continue;

    // Verifica limite de ocorrências
    if (rec.occurrencesLimit && rec.occurrencesGenerated >= rec.occurrencesLimit) continue;

    // Já gerou transação para este ciclo?
    const alreadyGenerated = existingTransactions.some(
      t => t.recurringId === rec.id && new Date(t.date + 'T12:00:00') >= start && new Date(t.date + 'T12:00:00') <= end
    );

    if (alreadyGenerated) continue;

    // Data da transação = início do ciclo (ou startDate se posterior)
    const txDate = recStart > start ? recStart : start;

    toCreate.push({
      id: `rec_${rec.id}_${start.toISOString().split('T')[0]}`,
      type: rec.type,
      amount: rec.amount,
      categoryId: rec.categoryId,
      paymentMethod: rec.paymentMethod,
      description: `[Recorrente] ${rec.name}`,
      date: txDate.toISOString().split('T')[0],
      isAtypical: false,
      recurringId: rec.id,
    });
  }

  return toCreate;
};

export const FREQUENCY_LABELS = {
  monthly:   'Mensal',
  weekly:    'Semanal',
  biweekly:  'Quinzenal',
  yearly:    'Anual',
};
