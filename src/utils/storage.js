const KEYS = {
  CONFIG:       'financial_config',
  TRANSACTIONS: 'financial_transactions',
  RECURRING:    'financial_recurring',
  GOALS:        'financial_goals',
  DEBTS:        'financial_debts',
};

const DEFAULT_CONFIG = {
  monthlyIncome: 5000,
  budgetLimit:   80,
  reserveRate:   20,
  cycleDay:      1,
  categories: [
    { id: '1', name: 'Alimentação', type: 'essential', limitPercent: 25, image: null },
    { id: '2', name: 'Moradia',     type: 'essential', limitPercent: 30, image: null },
    { id: '3', name: 'Transporte',  type: 'essential', limitPercent: 15, image: null },
    { id: '4', name: 'Saúde',       type: 'essential', limitPercent: 10, image: null },
    { id: '5', name: 'Lazer',       type: 'leisure',   limitPercent: 10, image: null },
    { id: '6', name: 'Compras',     type: 'leisure',   limitPercent: 10, image: null },
  ],
  incomeCategories: [
    { id: 'inc1', name: 'Salário',       image: null },
    { id: 'inc2', name: 'Freelance',     image: null },
    { id: 'inc3', name: 'Investimentos', image: null },
    { id: 'inc4', name: 'Outros',        image: null },
  ],
  paymentMethods: [
    { id: 'pm1', name: 'Pix',          image: null },
    { id: 'pm2', name: 'Crédito',      image: null },
    { id: 'pm3', name: 'Débito',       image: null },
    { id: 'pm4', name: 'Dinheiro',     image: null },
    { id: 'pm5', name: 'Transferência',image: null },
    { id: 'pm6', name: 'Boleto',       image: null },
  ],
};

const get = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
};
const set = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// Migra formatos antigos para o novo
const migrate = (stored) => {
  if (!stored) return { ...DEFAULT_CONFIG };

  // paymentMethods: string[] → objeto[]
  if (stored.paymentMethods && typeof stored.paymentMethods[0] === 'string') {
    stored.paymentMethods = stored.paymentMethods.map((name, i) => ({
      id: `pm_${i}`, name, image: null,
    }));
  }
  // Garante campos nas paymentMethods
  if (Array.isArray(stored.paymentMethods)) {
    stored.paymentMethods = stored.paymentMethods.map((m, i) =>
      typeof m === 'string'
        ? { id: `pm_${i}`, name: m, image: null }
        : { id: m.id || `pm_${i}`, name: m.name, image: m.image ?? null }
    );
  }
  // Adiciona incomeCategories se não existir
  if (!stored.incomeCategories) {
    stored.incomeCategories = DEFAULT_CONFIG.incomeCategories;
  }
  // Adiciona image null em categorias antigas
  if (Array.isArray(stored.categories)) {
    stored.categories = stored.categories.map(c => ({ image: null, ...c }));
  }

  return { ...DEFAULT_CONFIG, ...stored };
};

export const storage = {
  getConfig: () => migrate(get(KEYS.CONFIG, null)),
  setConfig: (c) => set(KEYS.CONFIG, c),

  getTransactions: () => get(KEYS.TRANSACTIONS, []),
  setTransactions: (t) => set(KEYS.TRANSACTIONS, t),

  getRecurring: () => get(KEYS.RECURRING, []),
  setRecurring: (r) => set(KEYS.RECURRING, r),

  getGoals: () => get(KEYS.GOALS, []),
  setGoals: (g) => set(KEYS.GOALS, g),

  getDebts: () => get(KEYS.DEBTS, []),
  setDebts: (d) => set(KEYS.DEBTS, d),
};
