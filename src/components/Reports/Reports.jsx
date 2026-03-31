import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { TrendingUp, TrendingDown, Wallet, Download } from 'lucide-react';
import { useFinancial } from '../../context/FinancialContext';
import { getMonthlyData, exportToCSV } from '../../utils/reports';
import { getPastCycles } from '../../utils/dateHelpers';
import { getHealthClassification } from '../../utils/rules';

const COLORS = ['#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16'];
const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const fmtAxis = (v) => v >= 1000 ? `R$${(v / 1000).toFixed(1)}k` : `R$${v}`;

const TooltipContent = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 shadow-lg text-sm">
      <p className="font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.fill }}>
          {p.dataKey === 'income' ? 'Receita' : 'Despesa'}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

export const Reports = () => {
  const { transactions, config } = useFinancial();
  const [period, setPeriod] = useState(6);

  if (!config) return null;

  const monthly = getMonthlyData(transactions, period);
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth() - period + 1, 1);
  const periodTx = transactions.filter(t => new Date(t.date + 'T12:00:00') >= from);

  const totalIncome   = periodTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = periodTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance       = totalIncome - totalExpenses;

  const catData = config.categories.map((cat, i) => ({
    name:  cat.name,
    value: periodTx.filter(t => t.type === 'expense' && t.categoryId === cat.id).reduce((s, t) => s + t.amount, 0),
    color: COLORS[i % COLORS.length],
  })).filter(c => c.value > 0).sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Controles */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2">
          {[3, 6, 12].map(m => (
            <button key={m} type="button" onClick={() => setPeriod(m)}
              className={`px-4 py-1.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                period === m
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              {m} meses
            </button>
          ))}
        </div>
        <button type="button" onClick={() => exportToCSV(periodTx, config)}
          className="flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all cursor-pointer"
        >
          <Download size={14} strokeWidth={2} /> Exportar CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Receitas',  value: totalIncome,   color: 'text-emerald-600 dark:text-emerald-400', Icon: TrendingUp,   bg: 'bg-emerald-100 dark:bg-emerald-900/40' },
          { label: 'Despesas',  value: totalExpenses, color: 'text-red-500',                           Icon: TrendingDown, bg: 'bg-red-100 dark:bg-red-900/30' },
          { label: 'Saldo',     value: balance,       color: balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500', Icon: Wallet, bg: 'bg-slate-100 dark:bg-slate-700' },
        ].map(k => (
          <div key={k.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
            <div className="flex items-start justify-between mb-3">
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.bg}`}>
                <k.Icon size={15} strokeWidth={2.2} className={k.color} />
              </div>
            </div>
            <p className={`text-xl font-bold ${k.color}`}>{fmt(k.value)}</p>
            <p className="text-xs text-slate-400 mt-1">últimos {period} meses</p>
          </div>
        ))}
      </div>

      {/* Gráfico de evolução mensal */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-5">Evolução Mensal</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={monthly} barGap={4} barSize={22}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={fmtAxis} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<TooltipContent />} cursor={{ fill: '#f1f5f9', radius: 6 }} />
            <Legend formatter={v => v === 'income' ? 'Receita' : 'Despesa'} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income"   name="income"   fill="#10b981" radius={[5, 5, 0, 0]} />
            <Bar dataKey="expenses" name="expenses" fill="#ef4444" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Breakdown por categoria */}
      {catData.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">Gastos por Categoria</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {catData.map((d, i) => <Cell key={i} fill={d.color} stroke="transparent" />)}
                </Pie>
                <Tooltip formatter={v => [fmt(v), 'Gastos']} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">Detalhamento</h3>
            <div className="space-y-3 overflow-y-auto max-h-[220px] scrollbar-thin pr-1">
              {catData.map(cat => {
                const pct = totalExpenses > 0 ? (cat.value / totalExpenses) * 100 : 0;
                return (
                  <div key={cat.name}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{cat.name}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {fmt(cat.value)} <span className="text-slate-300 dark:text-slate-600">({pct.toFixed(1)}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-100 dark:border-slate-700/60 text-center">
          <p className="text-slate-400 dark:text-slate-500 text-sm">Nenhum gasto registrado nos últimos {period} meses</p>
        </div>
      )}

      {/* Histórico de Ciclos */}
      <CycleHistory transactions={transactions} config={config} />
    </div>
  );
};

function CycleHistory({ transactions, config }) {
  const cycles = getPastCycles(config.cycleDay, 6);

  const rows = cycles.map(cycle => {
    const cycleTx = transactions.filter(t => {
      const d = new Date(t.date + 'T12:00:00');
      return d >= cycle.start && d <= cycle.end;
    });
    const income   = cycleTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = cycleTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance  = income - expenses;
    const health   = cycleTx.length > 0
      ? getHealthClassification(cycleTx, config)
      : null;
    return { ...cycle, income, expenses, balance, health, count: cycleTx.length };
  }).filter(r => r.count > 0);

  if (rows.length === 0) return null;

  const HEALTH_COLOR = {
    healthy: 'text-emerald-600 dark:text-emerald-400',
    controlled: 'text-blue-600 dark:text-blue-400',
    risk: 'text-amber-600 dark:text-amber-400',
    critical: 'text-red-600 dark:text-red-400',
  };
  const HEALTH_LABEL = { healthy: 'Saudável', controlled: 'Controlado', risk: 'Em Risco', critical: 'Crítico' };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide mb-4">Histórico de Ciclos</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-700">
              {['Ciclo', 'Receita', 'Despesas', 'Saldo', 'Lançamentos', 'Saúde'].map(h => (
                <th key={h} className="text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide pb-3 pr-4">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/60">
            {rows.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-200 capitalize">{row.label}</td>
                <td className="py-3 pr-4 text-emerald-600 dark:text-emerald-400 font-medium">{fmt(row.income)}</td>
                <td className="py-3 pr-4 text-red-500 font-medium">{fmt(row.expenses)}</td>
                <td className={`py-3 pr-4 font-bold ${row.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                  {row.balance >= 0 ? '+' : ''}{fmt(row.balance)}
                </td>
                <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">{row.count}</td>
                <td className={`py-3 text-xs font-semibold ${row.health ? HEALTH_COLOR[row.health] : 'text-slate-400'}`}>
                  {row.health ? HEALTH_LABEL[row.health] : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
