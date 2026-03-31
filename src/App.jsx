import { useState, useEffect } from 'react';
import {
  LayoutDashboard, CreditCard, RefreshCw, Settings,
  Sun, Moon, Wallet, Bell, BarChart2, Target, TrendingDown, Clock, LayoutGrid,
} from 'lucide-react';
import { FinancialProvider, useFinancial } from './context/FinancialContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Transactions } from './components/Transactions/Transactions';
import { Recurring } from './components/Recurring/Recurring';
import { ConfigPanel } from './components/Config/ConfigPanel';
import { Reports } from './components/Reports/Reports';
import { Goals } from './components/Goals/Goals';
import { Debts } from './components/Debts/Debts';
import { TimeTracker } from './components/Time/TimeTracker';
import { Kanban } from './components/Kanban/Kanban';
import { TimeProvider } from './context/TimeContext';
import { UIProvider, useUI } from './context/UIContext';
import { getAlerts } from './utils/rules';
import { runNotifications } from './utils/notifications';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'transactions', label: 'Lançamentos', Icon: CreditCard },
  { id: 'recurring', label: 'Recorrentes', Icon: RefreshCw },
  { id: 'reports', label: 'Relatórios', Icon: BarChart2 },
  { id: 'goals', label: 'Metas', Icon: Target },
  { id: 'debts', label: 'Dívidas', Icon: TrendingDown },
  { id: 'time', label: 'Tempo', Icon: Clock },
  { id: 'kanban', label: 'Tarefas', Icon: LayoutGrid },
  { id: 'config', label: 'Configurações', Icon: Settings },
];

const PAGE_DESC = {
  dashboard: 'Visão geral da sua saúde financeira',
  transactions: 'Registre e acompanhe seus lançamentos',
  recurring: 'Gerencie pagamentos e receitas automáticas',
  reports: 'Análise de receitas, despesas e exportação',
  goals: 'Defina objetivos e acompanhe seu progresso',
  debts: 'Acompanhe e planeje a quitação das suas dívidas',
  time: 'Cronômetro, registros e análise de como você gasta seu tempo',
  kanban: 'Gerencie suas tarefas diárias — profissional e pessoal',
  config: 'Personalize limites, categorias e formas de pagamento',
};

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      title="Alternar tema"
      className="
        relative w-14 h-7 rounded-full transition-all duration-300 ease-out
        bg-slate-200 dark:bg-slate-600
        focus:outline-none focus:ring-2 focus:ring-emerald-400/60
        cursor-pointer
      "
    >
      <span className="
        absolute top-0.5 left-0.5 w-6 h-6 rounded-full
        flex items-center justify-center
        bg-white dark:bg-slate-800
        shadow-sm transition-all duration-300 ease-out
        translate-x-0 dark:translate-x-7
      ">
        {theme === 'dark'
          ? <Moon size={13} strokeWidth={2.5} className="text-slate-400" />
          : <Sun size={13} strokeWidth={2.5} className="text-amber-500" />
        }
      </span>
    </button>
  );
}

function Sidebar({ active, onChange, alertCount }) {
  const { isVisible } = useUI();
  return (
    <aside className="w-56 min-h-screen bg-slate-900 dark:bg-slate-950 flex flex-col flex-shrink-0 border-r border-slate-800">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-900/50">
            <Wallet size={18} strokeWidth={2.2} className="text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">Jhonathan Bonfim</p>
            <p className="text-slate-500 text-[11px]">Gestão Pessoal</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.filter(({ id }) => id === 'config' || isVisible(id)).map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                text-sm font-medium transition-all duration-150 ease-out
                group cursor-pointer
                ${isActive
                  ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                  : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                }
              `}
            >
              <Icon
                size={17}
                strokeWidth={isActive ? 2.5 : 2}
                className={`transition-all duration-150 ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`}
              />
              <span className="flex-1 text-left">{label}</span>
              {id === 'dashboard' && alertCount > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
              {id === 'recurring' && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-violet-500/20 ring-1 ring-violet-500/40 text-[8px] font-bold text-violet-400">
                  A
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-slate-800">
        <p className="text-slate-600 text-[11px] text-center">Firebird · localhost</p>
      </div>
    </aside>
  );
}

function AppContent() {
  const [active, setActive] = useState('dashboard');
  const { loading, config, currentCycleTransactions, debts, goals } = useFinancial();

  useEffect(() => {
    if (!loading && config) {
      runNotifications({ config, currentCycleTransactions, debts, goals });
    }
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loading || !config) return;
    const handler = () => {
      if (document.visibilityState === 'visible') {
        runNotifications({ config, currentCycleTransactions, debts, goals });
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [loading, config, currentCycleTransactions, debts, goals]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-950">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center animate-pulse">
            <Wallet size={22} className="text-white" />
          </div>
          <p className="text-slate-400 text-sm font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  const alertCount = config ? getAlerts(currentCycleTransactions, config).length : 0;
  const page = NAV.find(n => n.id === active);

  return (
    <div className="flex min-h-screen bg-slate-100 dark:bg-slate-900">
      <Sidebar active={active} onChange={setActive} alertCount={alertCount} />

      <div className="flex-1 flex flex-col min-h-screen overflow-auto">
        {/* Header */}
        <header className="bg-white dark:bg-slate-800/80 backdrop-blur border-b border-slate-200 dark:border-slate-700/60 px-8 py-4 flex-shrink-0 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {page && (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                  <page.Icon size={16} strokeWidth={2} className="text-slate-500 dark:text-slate-300" />
                </div>
              )}
              <div>
                <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 leading-tight">{page?.label}</h2>
                <p className="text-slate-400 dark:text-slate-500 text-xs">{PAGE_DESC[active]}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {alertCount > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <Bell size={13} strokeWidth={2.5} className="text-red-500" />
                  <span className="text-red-600 dark:text-red-400 text-xs font-semibold">{alertCount} alerta{alertCount > 1 ? 's' : ''}</span>
                </div>
              )}
              <ThemeToggle />
              <div className="text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600">
                {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-7">
          {active === 'dashboard' && <Dashboard />}
          {active === 'transactions' && <Transactions />}
          {active === 'recurring' && <Recurring />}
          {active === 'reports' && <Reports />}
          {active === 'goals' && <Goals />}
          {active === 'debts' && <Debts />}
          {active === 'time' && <TimeTracker />}
          {active === 'kanban' && <Kanban />}
          {active === 'config' && <ConfigPanel />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <UIProvider>
        <FinancialProvider>
          <TimeProvider>
            <AppContent />
          </TimeProvider>
        </FinancialProvider>
      </UIProvider>
    </ThemeProvider>
  );
}
