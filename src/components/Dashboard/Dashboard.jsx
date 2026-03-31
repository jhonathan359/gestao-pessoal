import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, PiggyBank, ShieldCheck, AlertTriangle, AlertCircle, X, CalendarDays, ArrowRight } from 'lucide-react';
import { InfoTooltip } from '../shared/InfoTooltip';
import { useFinancial } from '../../context/FinancialContext';
import { getAlerts, getMonthClosureData, getBudgetStatus, getHealthClassification, getReserveAmount, getFinancialScore, getProjection } from '../../utils/rules';
import { BudgetBar } from './BudgetBar';
import { getCycleRange } from '../../utils/dateHelpers';

const COLORS = ['#00dc82','#00bffd','#9b71fb','#ff4466','#ffb000','#ec4899','#06b6d4','#84cc16'];

const HEALTH_CFG = {
  healthy:    {
    label: 'Saudável',    Icon: ShieldCheck,
    wrap: 'bg-[#00dc82]/8 dark:bg-[#00dc82]/8 border-[#00dc82]/25 dark:border-[#00dc82]/20',
    text: 'text-emerald-700 dark:text-[#00dc82]',
    iconCls: 'text-[#00dc82]',
    iconBg: 'bg-[#00dc82]/12 border-[#00dc82]/20',
  },
  controlled: {
    label: 'Controlado',  Icon: ShieldCheck,
    wrap: 'bg-[#00bffd]/8 dark:bg-[#00bffd]/8 border-[#00bffd]/25 dark:border-[#00bffd]/20',
    text: 'text-blue-700 dark:text-[#00bffd]',
    iconCls: 'text-[#00bffd]',
    iconBg: 'bg-[#00bffd]/12 border-[#00bffd]/20',
  },
  risk:       {
    label: 'Em Risco',    Icon: AlertTriangle,
    wrap: 'bg-[#ffb000]/8 dark:bg-[#ffb000]/8 border-[#ffb000]/25 dark:border-[#ffb000]/20',
    text: 'text-amber-700 dark:text-[#ffb000]',
    iconCls: 'text-[#ffb000]',
    iconBg: 'bg-[#ffb000]/12 border-[#ffb000]/20',
  },
  critical:   {
    label: 'Crítico',     Icon: AlertCircle,
    wrap: 'bg-[#ff4466]/8 dark:bg-[#ff4466]/8 border-[#ff4466]/25 dark:border-[#ff4466]/20',
    text: 'text-red-700 dark:text-[#ff4466]',
    iconCls: 'text-[#ff4466]',
    iconBg: 'bg-[#ff4466]/12 border-[#ff4466]/20',
  },
};

const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 shadow-xl text-sm border border-white/8
      bg-white dark:bg-transparent">
      <p className="font-semibold text-slate-700 dark:text-white/90">{payload[0].name}</p>
      <p className="text-slate-500 dark:text-[#4a6080]">{fmt(payload[0].value)}</p>
    </div>
  );
};

/* Card wrapper reutilizável */
const Card = ({ children, className = '', delay = '' }) => (
  <div className={`
    glass card-shimmer rounded-2xl
    bg-white dark:bg-transparent
    border border-slate-100 dark:border-white/5
    shadow-sm dark:shadow-none
    animate-fade-up ${delay}
    ${className}
  `}>
    {children}
  </div>
);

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
      name:  cat.name,
      value: currentCycleTransactions
        .filter(t => t.type === 'expense' && t.categoryId === cat.id)
        .reduce((s, t) => s + t.amount, 0),
      color: COLORS[i % COLORS.length],
    }))
    .filter(d => d.value > 0);

  /* KPI config */
  const kpis = [
    {
      label:    'Receita',
      value:    closure.totalIncome,
      sub:      'entradas no ciclo',
      hint:     'Soma de todas as receitas registradas no ciclo atual',
      Icon:     TrendingUp,
      numCls:   'text-grad-green',
      iconBg:   'bg-[#00dc82]/10 border-[#00dc82]/15',
      iconCls:  'text-[#00dc82]',
      glow:     'hover:glow-green',
    },
    {
      label:    'Despesas',
      value:    closure.totalExpenses,
      sub:      'saídas no ciclo',
      hint:     'Soma de todas as despesas registradas no ciclo atual',
      Icon:     TrendingDown,
      numCls:   'text-grad-red',
      iconBg:   'bg-[#ff4466]/10 border-[#ff4466]/15',
      iconCls:  'text-[#ff4466]',
      glow:     'hover:glow-red',
    },
    {
      label:    'Saldo',
      value:    closure.balance,
      sub:      closure.balance >= 0 ? 'sobrou no ciclo' : 'déficit no ciclo',
      hint:     'Receitas menos despesas. Positivo = você gastou menos do que recebeu',
      Icon:     Wallet,
      numCls:   closure.balance >= 0 ? 'text-grad-green' : 'text-grad-red',
      iconBg:   'bg-white/6 border-white/8',
      iconCls:  'text-slate-400 dark:text-slate-400',
    },
    {
      label:    'Reserva RN02',
      value:    reserve,
      sub:      `meta: ${config.reserveRate}% da renda`,
      hint:     `Valor sugerido para guardar todo mês como reserva de emergência (${config.reserveRate}% da renda configurada)`,
      Icon:     PiggyBank,
      numCls:   'text-grad-purple',
      iconBg:   'bg-[#9b71fb]/10 border-[#9b71fb]/15',
      iconCls:  'text-[#9b71fb]',
    },
  ];

  return (
    <div className="space-y-5">

      {/* Alertas */}
      {alerts
        .filter((_, i) => !dismissed.has(i))
        .map((alert, i) => {
          const isCrit = alert.type === 'critical';
          const Icon = isCrit ? AlertCircle : AlertTriangle;
          const color = isCrit ? '#ff4466' : '#ffb000';
          return (
            <div
              key={i}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium
                animate-fade-up delay-${i * 100}
                ${isCrit
                  ? 'bg-[#ff4466]/8 border-[#ff4466]/25 dark:bg-[#ff4466]/8 dark:border-[#ff4466]/20'
                  : 'bg-[#ffb000]/8 border-[#ffb000]/25 dark:bg-[#ffb000]/8 dark:border-[#ffb000]/20'
                }
              `}
              style={{ color }}
            >
              <Icon size={15} strokeWidth={2.2} className="flex-shrink-0" />
              <span className="flex-1">{alert.message.replace(/^[⚠️🚨]\s*/, '')}</span>
              <button
                onClick={() => setDismissed(p => new Set([...p, i]))}
                className="p-1 rounded-lg hover:bg-black/8 transition-colors cursor-pointer opacity-70 hover:opacity-100"
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            </div>
          );
        })}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => (
          <Card key={k.label} className={`p-5 ${k.glow ?? ''}`} delay={`delay-${idx * 75}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070]">
                  {k.label}
                </p>
                <InfoTooltip text={k.hint} />
              </div>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${k.iconBg}`}>
                <k.Icon size={14} strokeWidth={2.2} className={k.iconCls} />
              </div>
            </div>
            <p className={`text-xl font-black tracking-tight animate-count-in ${k.numCls}`}>
              {fmt(k.value)}
            </p>
            <p className="text-xs text-slate-400 dark:text-[#2a3a50] mt-1">{k.sub}</p>
          </Card>
        ))}
      </div>

      {/* Saúde + Ciclo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className={`p-5 border ${hc.wrap} flex items-center gap-4`} delay="delay-300">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${hc.iconBg}`}>
            <hc.Icon size={22} strokeWidth={2} className={hc.iconCls} />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070]">
                Saúde Financeira
              </p>
              <InfoTooltip text="Saudável &lt;70% · Controlado 70-85% · Em Risco 85-100% · Crítico &gt;100% do limite" />
            </div>
            <p className={`text-xl font-black ${hc.text}`}>{hc.label}</p>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-5" delay="delay-400">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays size={14} strokeWidth={2} className="text-[#3a5070]" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070]">
              Ciclo Atual
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-white/80 mb-4">
            <span>{start.toLocaleDateString('pt-BR')}</span>
            <ArrowRight size={13} className="text-slate-400 dark:text-[#2a3a50]" />
            <span>{end.toLocaleDateString('pt-BR')}</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Limite total',  value: fmt(budgetStatus.budgetLimit), hint: 'Valor máximo de gastos no ciclo, calculado como % da renda mensal' },
              { label: 'Disponível',    value: fmt(available), hi: true,       hint: 'Quanto ainda pode ser gasto sem ultrapassar o limite' },
              { label: 'Comprometido',  value: `${budgetStatus.percentUsed.toFixed(1)}%`, hint: 'Percentual do limite já consumido com despesas neste ciclo' },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 dark:bg-white/3 rounded-xl p-3 border border-slate-100 dark:border-white/4">
                <div className="flex items-center gap-1 mb-1">
                  <p className="text-[11px] text-slate-400 dark:text-[#2a3a50]">{s.label}</p>
                  <InfoTooltip text={s.hint} />
                </div>
                <p className={`font-bold text-sm ${s.hi ? 'text-[#00dc82]' : 'text-slate-700 dark:text-white/80'}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Budget Bar */}
      <BudgetBar transactions={currentCycleTransactions} config={config} />

      {/* Score + Projeção */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Score */}
        <Card className="p-6" delay="delay-500">
          <div className="flex items-center gap-2 mb-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070]">
              Score Financeiro
            </h3>
            <InfoTooltip text="Pontuação 0-100 baseada em: controle de gastos, dívidas, reserva, metas e gastos atípicos." />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0 text-center relative">
              {/* Ring de fundo */}
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor"
                  strokeWidth="2.5" className="text-slate-100 dark:text-white/5" />
                <circle cx="18" cy="18" r="15.5" fill="none"
                  stroke={scoreData.color} strokeWidth="2.5"
                  strokeDasharray={`${(scoreData.score / 100) * 97.4} 97.4`}
                  strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 4px ${scoreData.color}80)` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-2xl font-black leading-none" style={{ color: scoreData.color }}>
                  {scoreData.score}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-wider mt-0.5"
                  style={{ color: scoreData.color }}>
                  {scoreData.label}
                </p>
              </div>
            </div>
            <div className="flex-1 space-y-2.5">
              {scoreData.criteria.map((c, idx) => (
                <div key={c.label} className={`animate-fade-up delay-${idx * 100 + 500}`}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-[#3a5070]">{c.label}</span>
                    <span className="font-semibold text-slate-600 dark:text-white/60">{c.pts}/{c.max}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full animate-bar-fill"
                      style={{
                        width: `${(c.pts / c.max) * 100}%`,
                        backgroundColor: scoreData.color,
                        boxShadow: `0 0 6px ${scoreData.color}80`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Projeção */}
        <Card className="p-6" delay="delay-600">
          <div className="flex items-center gap-2 mb-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070]">
              Projeção — 3 Meses
            </h3>
            <InfoTooltip text="Estimativa baseada na média dos últimos 3 meses. Inclui receita configurada quando não há histórico suficiente." />
          </div>
          <div className="space-y-3">
            {projection.map((p, i) => (
              <div key={i} className="bg-slate-50 dark:bg-white/3 rounded-xl px-4 py-3 border border-slate-100 dark:border-white/4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-white/60 uppercase tracking-wide">
                    {p.label}
                  </span>
                  <span className={`text-xs font-bold ${p.balance >= 0 ? 'text-[#00dc82]' : 'text-[#ff4466]'}`}>
                    {p.balance >= 0 ? '+' : ''}{fmt(p.balance)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-[#2a3a50]">Receita</span>
                    <p className="font-semibold text-[#00dc82]">{fmt(p.income)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-[#2a3a50]">Despesas</span>
                    <p className="font-semibold text-[#ff4466]">{fmt(p.expenses)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Gráfico + Categorias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6" delay="delay-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070] mb-5">
            Distribuição por Categoria
          </h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3} dataKey="value"
                >
                  {pieData.map((d, i) => (
                    <Cell key={i} fill={d.color} stroke="transparent"
                      style={{ filter: `drop-shadow(0 0 4px ${d.color}60)` }} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8}
                  wrapperStyle={{ fontSize: 12, color: '#4a6080' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center gap-2">
              <Wallet size={36} strokeWidth={1.5} className="text-slate-300 dark:text-white/10" />
              <p className="text-sm text-slate-400 dark:text-[#2a3a50]">Nenhum gasto registrado</p>
            </div>
          )}
        </Card>

        <Card className="p-6" delay="delay-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#3a5070] mb-5">
            Limite por Categoria
          </h3>
          <div className="space-y-3.5 overflow-y-auto max-h-[220px] scrollbar-thin pr-1">
            {config.categories.map((cat, i) => {
              const total = currentCycleTransactions
                .filter(t => t.type === 'expense' && t.categoryId === cat.id)
                .reduce((s, t) => s + t.amount, 0);
              const limit = (config.monthlyIncome * cat.limitPercent) / 100;
              const pct   = limit > 0 ? Math.min((total / limit) * 100, 100) : 0;
              const over  = total > limit && limit > 0;
              const color = over ? '#ff4466' : COLORS[i % COLORS.length];

              return (
                <div key={cat.id}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700 dark:text-white/70">{cat.name}</span>
                    <span style={over ? { color: '#ff4466' } : {}}
                      className={`font-semibold ${over ? '' : 'text-slate-400 dark:text-[#3a5070]'}`}>
                      {fmt(total)}
                      <span className="text-slate-300 dark:text-[#2a3a50] font-normal"> / {fmt(limit)}</span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full animate-bar-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: color,
                        boxShadow: `0 0 6px ${color}70`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
};
