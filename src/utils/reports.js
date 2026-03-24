export const getMonthlyData = (transactions, months = 6) => {
  const today = new Date();
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (months - 1 - i), 1);
    const monthTx = transactions.filter(t => {
      const td = new Date(t.date + 'T12:00:00');
      return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
    });
    return {
      label: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      income:   monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      expenses: monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    };
  });
};

export const exportToCSV = (transactions, config) => {
  const rows = [
    ['Data', 'Tipo', 'Categoria', 'Forma de Pagamento', 'Descrição', 'Valor (R$)'],
    ...transactions
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map(t => {
        const isIncome = t.type === 'income';
        const cat = isIncome
          ? config.incomeCategories.find(c => c.id === t.categoryId)?.name ?? ''
          : config.categories.find(c => c.id === t.categoryId)?.name ?? '';
        return [
          new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR'),
          isIncome ? 'Receita' : 'Despesa',
          cat,
          t.paymentMethod ?? '',
          t.description ?? '',
          t.amount.toFixed(2).replace('.', ','),
        ];
      }),
  ];

  const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financeiro_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
