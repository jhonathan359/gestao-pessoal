export const CategoryCards = ({ transactions, config }) => {
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || config.monthlyIncome;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {config.categories.map(category => {
        const categoryTransactions = transactions.filter(
          t => t.type === 'expense' && t.categoryId === category.id
        );

        const categoryTotal = categoryTransactions.reduce((sum, t) => sum + t.amount, 0);
        const categoryLimit = (totalIncome * category.limitPercent) / 100;
        const percentUsed = (categoryTotal / categoryLimit) * 100;

        const getProgressColor = () => {
          if (percentUsed > 100) return 'bg-red-500';
          if (percentUsed > 90) return 'bg-orange-500';
          if (percentUsed > 70) return 'bg-yellow-500';
          return 'bg-green-500';
        };

        return (
          <div key={category.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-semibold text-gray-800">{category.name}</h3>
              <span className={`text-xs px-2 py-1 rounded text-white ${
                category.type === 'essential' ? 'bg-blue-500' : 'bg-purple-500'
              }`}>
                {category.type === 'essential' ? 'Essencial' : 'Não essencial'}
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-3">
              R$ {categoryTotal.toFixed(2)} de R$ {categoryLimit.toFixed(2)}
            </p>

            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden mb-2">
              <div
                className={`h-full transition-all ${getProgressColor()}`}
                style={{ width: `${Math.min(percentUsed, 100)}%` }}
              />
            </div>

            <p className="text-xs text-gray-600 text-center">
              {percentUsed.toFixed(1)}% utilizado
            </p>

            {percentUsed > 100 && (
              <p className="text-xs text-red-600 font-semibold mt-2">
                Limite excedido em R$ {(categoryTotal - categoryLimit).toFixed(2)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};
