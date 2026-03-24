import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, PiggyBank, ShieldCheck, AlertTriangle, AlertCircle, X, CalendarDays, ArrowRight } from 'lucide-react';
import { InfoTooltip } from '../shared/InfoTooltip';
import { useFinancial } from '../../context/FinancialContext';
import { getAlerts, getMonthClosureData, getBudgetStatus, getHealthClassification, getReserveAmount, getFinancialScore, getProjection } from '../../utils/rules';
import { BudgetBar } from './BudgetBar';
import { getCycleRange } from '../../utils/dateHelpers';

const COLORS = ['#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16'];

const HEALTH_CFG = {
  healthy:    { label: 'Saudável',   Icon: ShieldCheck,   color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-700/60', iconCls: 'text-emerald-500' },
  controlled: { label: 'Controlado', Icon: ShieldCheck,   color: 'text-blue-600 dark:text-blue-400',       bg: 'bg-blue-50 dark:bg-blue-900/20',       border: 'border-blue-200 dark:border-blue-700/60',       iconCls: 'text-blue-500'    },
  risk:       { label: 'Em Risco',   Icon: AlertTriangle, color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20',     border: 'border-amber-200 dark:border-amber-700/60',     iconCls: 'text-amber-500'   },
  critical:   { label: 'Crítico',    Icon: AlertCircle,   color: 'text-red-600 dark:text-red-400',         bg: 'bg-red-50 dark:bg-red-900/20',         border: 'border-red-200 dark:border-red-700/60',         iconCls: 'text-red-500'     },
};

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg text-sm">
      <p className="font-semibold text-slate-700 dark:text-slate-200">{payload[0].name}</p>
      <p className="text-slate-500 dark:text-slate-400">{fmt(payload[0].value)}</p>
    </div>
  );
};

export const Dashboard = () => {
  const { config, transactions, currentCycleTransactions, debts, goals } = useFinancial();
  const [dismissed, setDismissed] = useState(new Set());

  if (!config) return null;

  const alerts       = getAlerts(currentCycleTransactions, config);
  const closure      = getMonthClosureData(currentCycleTransactions, config);
  const budgetStatus = getBudgetStatus(currentCycleTransactions, config);
  const health       = getHealthClassification(currentCycleTransactions, config);
  const reserve      = getReserveAmount(config);
  const scoreData    = getFinancialScore(currentCycleTransactions, config, debts ?? [], goals ?? []);
  const projection   = getProjection(transactions ?? [], config);
  const hc           = HEALTH_CFG[health];
  const { start, end } = getCycleRange(config.cycleDay);
  const available    = Math.max(budgetStatus.budgetLimit - closure.totalExpenses, 0);

  const pieData = config.categories
    .map((cat, i) => ({
      name: cat.name,
      value: currentCycleTransactions
        .filter(t => t.type === 'expense' && t.categoryId === cat.id)
        .reduce((s, t) => s + t.amount, 0),
      color: COLORS[i % COLORS.length],
    }))
    .filter(d => d.value > 0);

  return (
    <div className="space-y-5">
      {/* Alertas */}
      {alerts
        .filter((_, i) => !dismissed.has(i))
        .map((alert, i) => {
          const isCrit = alert.type === 'critical';
          const Icon = isCrit ? AlertCircle : AlertTriangle;
          return (
            <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-all animate-in slide-in-from-top-2 duration-300 ${
              isCrit
                ? 'bg-red-50 dark:bg-red-900/15 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400'
                : 'bg-amber-50 dark:bg-amber-900/15 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400'
            }`}>
              <Icon size={16} strokeWidth={2.2} className="flex-shrink-0" />
              <span className="flex-1">{alert.message.replace(/^[⚠️🚨]\s*/, '')}</span>
              <button
                onClick={() => setDismissed(p => new Set([...p, i]))}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                <X size={14} strokeWidth={2.5} />
              </button>
            </div>
          );
        })}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Receita',      value: closure.totalIncome,   color: 'text-emerald-600 dark:text-emerald-400', Icon: TrendingUp,   iconBg: 'bg-emerald-100 dark:bg-emerald-900/40', iconCls: 'text-emerald-600 dark:text-emerald-400', sub: 'entradas no ciclo',     hint: 'Soma de todas as receitas registradas no ciclo atual' },
          { label: 'Despesas',     value: closure.totalExpenses, color: 'text-red-500',                          Icon: TrendingDown, iconBg: 'bg-red-100 dark:bg-red-900/30',         iconCls: 'text-red-500',                            sub: 'saídas no ciclo',       hint: 'Soma de todas as despesas registradas no ciclo atual' },
          { label: 'Saldo',        value: closure.balance,       color: closure.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500', Icon: Wallet, iconBg: 'bg-slate-100 dark:bg-slate-700', iconCls: 'text-slate-500 dark:text-slate-300', sub: closure.balance >= 0 ? 'sobrou no ciclo' : 'déficit no ciclo', hint: 'Receitas menos despesas. Positivo = você gastou menos do que recebeu' },
          { label: 'Reserva RN02', value: reserve,               color: 'text-violet-600 dark:text-violet-400',  Icon: PiggyBank,   iconBg: 'bg-violet-100 dark:bg-violet-900/30',   iconCls: 'text-violet-600 dark:text-violet-400',    sub: `meta: ${config.reserveRate}% da renda`, hint: `Valor sugerido para guardar todo mês como reserva de emergência (${config.reserveRate}% da renda configurada)` },
        ].map(k => (
          <div key={k.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
                <InfoTooltip text={k.hint} />
              </div>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.iconBg}`}>
                <k.Icon size={15} strokeWidth={2.2} className={k.iconCls} />
              </div>
            </div>
            <p className={`text-xl font-bold ${k.color}`}>{fmt(k.value)}</p>
            <p className="text-xs text-slate-400 mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Saúde + Ciclo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`rounded-2xl p-5 border ${hc.bg} ${hc.border} flex items-center gap-4`}>
          <div className={`w-12 h-12 rounded-xl bg-white/60 dark:bg-black/20 flex items-center justify-center flex-shrink-0`}>
            <hc.Icon size={24} strokeWidth={2} className={hc.iconCls} />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Saúde Financeira</p>
            <InfoTooltip text="Saudável &lt;70% · Controlado 70-85% · Em Risco 85-100% · Crítico &gt;100% do limite de gastos configurado" />
          </div>
            <p className={`text-xl font-bold ${hc.color}`}>{hc.label}</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays size={15} strokeWidth={2} className="text-slate-400" />
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Ciclo Atual</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
            <span>{start.toLocaleDateString('pt-BR')}</span>
            <ArrowRight size={14} className="text-slate-400" />
            <span>{end.toLocaleDateString('pt-BR')}</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Limite total', value: fmt(budgetStatus.budgetLimit), hint: 'Valor máximo de gastos no ciclo, calculado como % da renda mensal nas configurações' },
              { label: 'Disponível',   value: fmt(available), hi: true,       hint: 'Quanto ainda pode ser gasto sem ultrapassar o limite do ciclo' },
              { label: 'Comprometido', value: `${budgetStatus.percentUsed.toFixed(1)}%`, hint: 'Percentual do limite de orçamento já consumido com despesas neste ciclo' },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                <div className="flex items-center gap-1 mb-0.5">
                  <p className="text-xs text-slate-400">{s.label}</p>
                  <InfoTooltip text={s.hint} />
                </div>
                <p className={`font-bold text-sm ${s.hi ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Barra de orçamento */}
      <BudgetBar transactions={currentCycleTransactions} config={config} />

      {/* Score Financeiro + Projeção */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Score */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">Score Financeiro</h3>
            <InfoTooltip text="Pontuação 0-100 baseada em: controle de gastos, dívidas, reserva, metas e gastos atípicos. Quanto maior, melhor a saúde financeira." />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0 text-center">
              <p className="text-5xl font-black leading-none" style={{ color: scoreData.color }}>{scoreData.score}</p>
              <p className="text-xs font-bold mt-1.5 uppercase tracking-wide" style={{ color: scoreData.color }}>{scoreData.label}</p>
            </div>
            <div className="flex-1 space-y-2.5">
              {scoreData.criteria.map(c => (
                <div key={c.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{c.label}</span>
                    <span className="font-semibold text-slate-600 dark:text-slate-300">{c.pts}/{c.max}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(c.pts / c.max) * 100}%`, backgroundColor: scoreData.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Projeção */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 uppercase tracking-wide">Projeção — 3 Meses</h3>
            <InfoTooltip text="Estimativa baseada na média dos últimos 3 meses de transações. Inclui receita configurada quando não há histórico suficiente." />
          </div>
          <div className="space-y-3">
            {projection.map((p, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase">{p.label}</span>
                  <span className={`text-xs font-bold ${p.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                    {p.balance >= 0 ? '+' : ''}{fmt(p.balance)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400">Receita</span>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">{fmt(p.income)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Despesas</span>
                    <p className="font-semibold text-red-500">{fmt(p.expenses)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gráfico + Categorias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 mb-4 uppercase tracking-wide">Distribuição por Categoria</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {pieData.map((d, i) => <Cell key={i} fill={d.color} stroke="transparent" />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 gap-2">
              <Wallet size={36} strokeWidth={1.5} />
              <p className="text-sm text-slate-400 dark:text-slate-500">Nenhum gasto registrado</p>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/60">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100 mb-4 uppercase tracking-wide">Limite por Categoria</h3>
          <div className="space-y-3.5 overflow-y-auto max-h-[220px] scrollbar-thin pr-1">
            {config.categories.map((cat, i) => {
              const total = currentCycleTransactions.filter(t => t.type === 'expense' && t.categoryId === cat.id).reduce((s, t) => s + t.amount, 0);
              const limit = (config.monthlyIncome * cat.limitPercent) / 100;
              const pct   = limit > 0 ? Math.min((total / limit) * 100, 100) : 0;
              const over  = total > limit && limit > 0;
              const color = over ? '#ef4444' : COLORS[i % COLORS.length];

              return (
                <div key={cat.id}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{cat.name}</span>
                    <span className={`font-semibold ${over ? 'text-red-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {fmt(total)} <span className="text-slate-300 dark:text-slate-600 font-normal">/ {fmt(limit)}</span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
