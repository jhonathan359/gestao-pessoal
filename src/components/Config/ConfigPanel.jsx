import { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Sparkles, Wallet, Tag, CreditCard, TrendingUp, Download, Upload, Check, AlertTriangle, Eye, EyeOff, LayoutDashboard, RefreshCw, BarChart2, Target, TrendingDown, Clock, Bell, LayoutGrid } from 'lucide-react';
import { useUI, ALL_MENU_IDS } from '../../context/UIContext';
import { isNotifSupported, getNotifPermission, requestNotifPermission, getNotifEnabled, setNotifEnabled } from '../../utils/notifications';
import { useFinancial } from '../../context/FinancialContext';
import { Button, IconButton } from '../shared/Button';
import { Label } from '../shared/Input';
import { ImageUpload } from '../shared/ImageUpload';
import { NumberInput } from '../shared/NumberInput';
import { CustomSelect } from '../shared/CustomSelect';

const SUGGESTION_5030 = [
  { name: 'Moradia',     pct: 30, type: 'essential' },
  { name: 'Alimentação', pct: 15, type: 'essential' },
  { name: 'Transporte',  pct: 10, type: 'essential' },
  { name: 'Saúde',       pct: 5,  type: 'essential' },
  { name: 'Lazer',       pct: 15, type: 'leisure'   },
  { name: 'Compras',     pct: 10, type: 'leisure'   },
  { name: 'Outros',      pct: 5,  type: 'leisure'   },
];

const Section = ({ title, Icon, children }) => (
  <div className="glass card-shimmer rounded-2xl p-6 bg-white dark:bg-transparent shadow-sm dark:shadow-none border border-slate-100 dark:border-white/5">
    <div className="flex items-center gap-2.5 mb-5">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#00dc82]/10 border border-[#00dc82]/15 dark:bg-[#00dc82]/8 dark:border-[#00dc82]/12">
        <Icon size={14} strokeWidth={2} className="text-[#00dc82]" />
      </div>
      <h3 className="text-sm font-bold text-slate-700 dark:text-white/80 uppercase tracking-wider">{title}</h3>
    </div>
    {children}
  </div>
);

const MENU_META = {
  dashboard:    { label: 'Dashboard',      Icon: LayoutDashboard },
  transactions: { label: 'Lançamentos',    Icon: CreditCard      },
  recurring:    { label: 'Recorrentes',    Icon: RefreshCw       },
  reports:      { label: 'Relatórios',     Icon: BarChart2       },
  goals:        { label: 'Metas',          Icon: Target          },
  debts:        { label: 'Dívidas',        Icon: TrendingDown    },
  time:         { label: 'Tempo',          Icon: Clock           },
  kanban:       { label: 'Kanban',         Icon: LayoutGrid      },
};

export const ConfigPanel = () => {
  const { config, transactions, recurring, goals, debts, updateConfig, importData } = useFinancial();
  const { isVisible, toggleMenu, showAll, hiddenCount } = useUI();
  const [newCatName,     setNewCatName]    = useState('');
  const [newCatType,     setNewCatType]    = useState('essential');
  const [newCatLimit,    setNewCatLimit]   = useState('');
  const [newCatImage,    setNewCatImage]   = useState(null);
  const [newPayName,     setNewPayName]    = useState('');
  const [newPayImage,    setNewPayImage]   = useState(null);
  const [newIncCatName,  setNewIncCatName] = useState('');
  const [newIncCatImage, setNewIncCatImage] = useState(null);
  const [importStatus,   setImportStatus]   = useState(null); // null | 'success' | 'error'
  const [notifPerm, setNotifPerm] = useState(() => isNotifSupported() ? getNotifPermission() : 'denied');
  const [notifOn,   setNotifOn]   = useState(getNotifEnabled);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isNotifSupported()) setNotifPerm(getNotifPermission());
  }, []);

  const handleRequestPermission = async () => {
    const perm = await requestNotifPermission();
    setNotifPerm(perm);
    if (perm === 'granted') { setNotifEnabled(true); setNotifOn(true); }
  };

  const handleToggleNotif = (v) => { setNotifEnabled(v); setNotifOn(v); };

  if (!config) return null;

  const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  const reserve   = (config.monthlyIncome * config.reserveRate) / 100;
  const budgetMax = (config.monthlyIncome * config.budgetLimit) / 100;

  const addCategory = () => {
    if (!newCatName.trim()) return;
    updateConfig({
      categories: [...config.categories, {
        id: Date.now().toString(),
        name: newCatName.trim(),
        type: newCatType,
        limitPercent: parseFloat(newCatLimit) || 0,
        image: newCatImage || null,
      }],
    });
    setNewCatName(''); setNewCatLimit(''); setNewCatImage(null);
  };

  const addPaymentMethod = () => {
    const name = newPayName.trim();
    if (!name) return;
    updateConfig({
      paymentMethods: [...config.paymentMethods, {
        id: Date.now().toString(),
        name,
        image: newPayImage || null,
      }],
    });
    setNewPayName(''); setNewPayImage(null);
  };

  const addIncomeCategory = () => {
    if (!newIncCatName.trim()) return;
    updateConfig({
      incomeCategories: [...config.incomeCategories, {
        id: Date.now().toString(),
        name: newIncCatName.trim(),
        image: newIncCatImage || null,
      }],
    });
    setNewIncCatName(''); setNewIncCatImage(null);
  };

  const exportBackup = () => {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      config,
      transactions,
      recurring,
      goals,
      debts,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financeiro-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.config && !data.transactions) throw new Error('invalid');
        importData(data);
        setImportStatus('success');
      } catch {
        setImportStatus('error');
      } finally {
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const cycleOptions = Array.from({ length: 28 }, (_, i) => ({
    value: String(i + 1), label: `Dia ${i + 1}`,
  }));

  return (
    <div className="max-w-6xl mx-auto">
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">

      {/* ── Coluna esquerda ── */}
      <div className="space-y-5">

      {/* Renda e Limites */}
      <Section title="Renda e Limites" Icon={Wallet}>
        <div className="space-y-4">
          <div>
            <Label hint="Renda base para calcular todos os limites">Renda Mensal (R$)</Label>
            <NumberInput
              value={config.monthlyIncome}
              onChange={v => updateConfig({ monthlyIncome: v || 0 })}
              step={100} min={0} decimals={2} prefix="R$"
            />
          </div>
          <div>
            <Label hint={`Máximo de gastos: ${fmt(budgetMax)}`}>Limite Global — RN01 (%)</Label>
            <NumberInput
              value={config.budgetLimit}
              onChange={v => updateConfig({ budgetLimit: v || 80 })}
              step={1} min={1} max={100} decimals={0} suffix="%"
            />
          </div>
          <div>
            <Label hint={`Bloqueado: ${fmt(reserve)} | Livre: ${fmt(config.monthlyIncome - reserve)}`}>
              Reserva Obrigatória — RN02 (%)
            </Label>
            <NumberInput
              value={config.reserveRate}
              onChange={v => updateConfig({ reserveRate: v || 20 })}
              step={1} min={0} max={100} decimals={0} suffix="%"
            />
          </div>
          <div>
            <Label hint={`Ciclo: dia ${config.cycleDay} → dia ${config.cycleDay === 1 ? 'último' : config.cycleDay - 1}`}>
              Dia de Início do Ciclo — RN08
            </Label>
            <CustomSelect
              options={cycleOptions}
              value={String(config.cycleDay)}
              onChange={v => updateConfig({ cycleDay: parseInt(v, 10) })}
            />
          </div>
        </div>
      </Section>

      {/* Regra 50-30-20 */}
      <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 to-indigo-700 dark:from-violet-800 dark:to-indigo-900 rounded-2xl p-6 text-white shadow-lg shadow-violet-200 dark:shadow-violet-900/30">
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex justify-between items-start gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Sparkles size={15} strokeWidth={2} className="text-violet-300" />
              <h3 className="text-sm font-bold">Regra 50-30-20</h3>
            </div>
            <p className="text-violet-200 text-xs mb-4">Distribuição financeira ideal da sua renda</p>
            <div className="flex gap-2 flex-wrap text-xs">
              <span className="bg-white/15 backdrop-blur px-2.5 py-1 rounded-lg font-medium">50% Necessidades</span>
              <span className="bg-white/15 backdrop-blur px-2.5 py-1 rounded-lg font-medium">30% Desejos</span>
              <span className="bg-white/15 backdrop-blur px-2.5 py-1 rounded-lg font-medium">20% Poupança</span>
            </div>
          </div>
          <Button
            variant="secondary" size="sm"
            onClick={() => updateConfig({
              budgetLimit: 80, reserveRate: 20,
              categories: SUGGESTION_5030.map((s, i) => ({ id: (i + 1).toString(), ...s, image: null })),
            })}
            className="flex-shrink-0 !bg-white/20 hover:!bg-white/30 !text-white border-0"
          >
            Aplicar
          </Button>
        </div>
      </div>

      {/* Categorias de Despesa */}
      <Section title="Categorias de Despesa — RN03" Icon={Tag}>
        <div className="space-y-2 mb-5">
          {config.categories.map(cat => {
            const limit = (config.monthlyIncome * cat.limitPercent) / 100;
            return (
              <div key={cat.id}
                className="flex items-center gap-3 bg-slate-50 dark:bg-slate-700/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-600/60 hover:border-slate-300 dark:hover:border-slate-500 transition-colors duration-150"
              >
                <ImageUpload
                  value={cat.image}
                  onChange={img => updateConfig({
                    categories: config.categories.map(c => c.id === cat.id ? { ...c, image: img } : c),
                  })}
                  size={36}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{cat.name}</p>
                  <p className="text-xs text-slate-400">{cat.type === 'essential' ? 'Essencial' : 'Não essencial'}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <input type="number" min="0" max="100" value={cat.limitPercent}
                    onChange={e => updateConfig({
                      categories: config.categories.map(c =>
                        c.id === cat.id ? { ...c, limitPercent: parseFloat(e.target.value) || 0 } : c
                      ),
                    })}
                    className="w-14 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1 text-sm text-center bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 transition-all"
                  />
                  <span className="text-xs text-slate-400">%</span>
                  <span className="text-xs text-slate-400 w-20 text-right hidden sm:block">{fmt(limit)}</span>
                  <IconButton
                    icon={Trash2} variant="ghost" size="sm"
                    onClick={() => updateConfig({ categories: config.categories.filter(c => c.id !== cat.id) })}
                    title="Remover"
                    className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">Adicionar categoria</p>
          <div className="flex gap-2 flex-wrap items-end">
            <ImageUpload value={newCatImage} onChange={setNewCatImage} size={40} />
            <input type="text" placeholder="Nome da categoria" value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCategory()}
              className="flex-1 min-w-32 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all" />
            <select value={newCatType} onChange={e => setNewCatType(e.target.value)}
              className="border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 transition-all cursor-pointer">
              <option value="essential">Essencial</option>
              <option value="leisure">Não essencial</option>
            </select>
            <input type="number" placeholder="%" value={newCatLimit}
              onChange={e => setNewCatLimit(e.target.value)}
              className="w-20 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 transition-all" />
            <Button icon={Plus} size="sm" disabled={!newCatName.trim()} onClick={addCategory}>
              Adicionar
            </Button>
          </div>
        </div>
      </Section>

      {/* Categorias de Receita */}
      <Section title="Categorias de Receita" Icon={TrendingUp}>
        <div className="space-y-2 mb-5">
          {config.incomeCategories.map(cat => (
            <div key={cat.id}
              className="flex items-center gap-3 bg-slate-50 dark:bg-slate-700/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-600/60 hover:border-slate-300 dark:hover:border-slate-500 transition-colors duration-150"
            >
              <ImageUpload
                value={cat.image}
                onChange={img => updateConfig({
                  incomeCategories: config.incomeCategories.map(c => c.id === cat.id ? { ...c, image: img } : c),
                })}
                size={36}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{cat.name}</p>
              </div>
              <IconButton
                icon={Trash2} variant="ghost" size="sm"
                onClick={() => updateConfig({ incomeCategories: config.incomeCategories.filter(c => c.id !== cat.id) })}
                title="Remover"
                className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500"
              />
            </div>
          ))}
        </div>
        <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">Adicionar categoria de receita</p>
          <div className="flex gap-2 flex-wrap items-end">
            <ImageUpload value={newIncCatImage} onChange={setNewIncCatImage} size={40} />
            <input type="text" placeholder="Nome da categoria" value={newIncCatName}
              onChange={e => setNewIncCatName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addIncomeCategory()}
              className="flex-1 min-w-32 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all" />
            <Button icon={Plus} size="sm" disabled={!newIncCatName.trim()} onClick={addIncomeCategory}>
              Adicionar
            </Button>
          </div>
        </div>
      </Section>

      </div>

      {/* ── Coluna direita ── */}
      <div className="space-y-5">

      {/* Backup & Restaurar */}
      <Section title="Backup & Restaurar" Icon={Download}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Exporte todos os seus dados como arquivo JSON para fazer backup ou transferir para outro dispositivo. Na restauração, os dados atuais serão substituídos.
        </p>

        {importStatus === 'success' && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 mb-4">
            <Check size={13} strokeWidth={2.5} /> Dados restaurados com sucesso!
          </div>
        )}
        {importStatus === 'error' && (
          <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2.5 rounded-xl border border-red-200 dark:border-red-800 mb-4">
            <AlertTriangle size={13} strokeWidth={2.5} /> Arquivo inválido. Use um backup exportado por este app.
          </div>
        )}

        <div className="flex gap-3">
          <Button icon={Download} variant="outline" onClick={exportBackup} className="flex-1 justify-center py-2.5">
            Exportar Backup
          </Button>
          <Button icon={Upload} variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1 justify-center py-2.5">
            Restaurar Backup
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>

        <div className="mt-4 grid grid-cols-5 gap-2 text-center">
          {[
            ['Lançamentos', transactions?.length ?? 0],
            ['Recorrentes', recurring?.length ?? 0],
            ['Metas',       goals?.length ?? 0],
            ['Dívidas',     debts?.length ?? 0],
            ['Categorias',  config.categories.length],
          ].map(([label, count]) => (
            <div key={label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl py-2.5">
              <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5">{count}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Visibilidade de Menus */}
      <Section title="Visibilidade de Menus" Icon={Eye}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Oculte menus que você não usa para manter a interface mais limpa. Configurações sempre ficam visíveis.
        </p>

        <div className="space-y-2">
          {ALL_MENU_IDS.map(id => {
            const { label, Icon } = MENU_META[id];
            const visible = isVisible(id);
            return (
              <div key={id}
                className="flex items-center justify-between bg-slate-50 dark:bg-slate-700/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-600/60"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${visible ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-slate-200 dark:bg-slate-700'}`}>
                    <Icon size={14} strokeWidth={2} className={visible ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
                  </div>
                  <span className={`text-sm font-medium transition-colors ${visible ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500 line-through'}`}>
                    {label}
                  </span>
                </div>

                {/* Toggle switch */}
                <button
                  onClick={() => toggleMenu(id)}
                  title={visible ? 'Ocultar menu' : 'Mostrar menu'}
                  className={`
                    relative w-11 h-6 rounded-full transition-all duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-emerald-400/60 cursor-pointer flex-shrink-0
                    ${visible ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}
                  `}
                >
                  <span className={`
                    absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ease-out
                    ${visible ? 'left-5' : 'left-0.5'}
                  `} />
                </button>
              </div>
            );
          })}
        </div>

        {hiddenCount > 0 && (
          <div className="mt-4 flex items-center justify-between bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
              <EyeOff size={13} strokeWidth={2} />
              <span>{hiddenCount} menu{hiddenCount > 1 ? 's' : ''} oculto{hiddenCount > 1 ? 's' : ''}</span>
            </div>
            <button
              onClick={showAll}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Mostrar todos
            </button>
          </div>
        )}
      </Section>

      {/* Notificações */}
      <Section title="Notificações" Icon={Bell}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Receba alertas do navegador sobre orçamento, dívidas a vencer, metas e tarefas atrasadas. Cada alerta é enviado no máximo uma vez por dia.
        </p>

        {!isNotifSupported() ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600">
            <Bell size={13} strokeWidth={2} />
            Seu navegador não suporta notificações.
          </div>
        ) : notifPerm === 'denied' ? (
          <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800">
            <AlertTriangle size={13} strokeWidth={2} />
            Permissão bloqueada no navegador. Habilite nas configurações do site.
          </div>
        ) : notifPerm === 'default' ? (
          <Button icon={Bell} onClick={handleRequestPermission} variant="outline" className="w-full justify-center py-2.5">
            Permitir Notificações
          </Button>
        ) : (
          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-700/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-600/60">
            <div className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${notifOn ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-slate-200 dark:bg-slate-700'}`}>
                <Bell size={14} strokeWidth={2} className={notifOn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
              </div>
              <span className={`text-sm font-medium transition-colors ${notifOn ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
                Alertas do navegador
              </span>
            </div>
            <button
              onClick={() => handleToggleNotif(!notifOn)}
              className={`relative w-11 h-6 rounded-full transition-all duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-emerald-400/60 cursor-pointer flex-shrink-0 ${notifOn ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ease-out ${notifOn ? 'left-5' : 'left-0.5'}`} />
            </button>
          </div>
        )}
      </Section>

      {/* Formas de Pagamento */}
      <Section title="Formas de Pagamento" Icon={CreditCard}>
        <div className="space-y-2 mb-5">
          {config.paymentMethods.map(pm => (
            <div key={pm.id}
              className="flex items-center gap-3 bg-slate-50 dark:bg-slate-700/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-600/60 hover:border-slate-300 dark:hover:border-slate-500 transition-colors duration-150"
            >
              <ImageUpload
                value={pm.image}
                onChange={img => updateConfig({
                  paymentMethods: config.paymentMethods.map(p => p.id === pm.id ? { ...p, image: img } : p),
                })}
                size={36}
              />
              <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">{pm.name}</span>
              <IconButton
                icon={Trash2} variant="ghost" size="sm"
                onClick={() => updateConfig({ paymentMethods: config.paymentMethods.filter(p => p.id !== pm.id) })}
                title="Remover"
                className="hover:!bg-red-50 dark:hover:!bg-red-900/20 hover:!text-red-500"
              />
            </div>
          ))}
        </div>
        <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">Adicionar forma de pagamento</p>
          <div className="flex gap-2 items-end">
            <ImageUpload value={newPayImage} onChange={setNewPayImage} size={40} />
            <input type="text" placeholder="Ex: Cartão Inter" value={newPayName}
              onChange={e => setNewPayName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addPaymentMethod()}
              className="flex-1 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-emerald-400 transition-all" />
            <Button icon={Plus} size="sm" disabled={!newPayName.trim()} onClick={addPaymentMethod}>
              Adicionar
            </Button>
          </div>
        </div>
      </Section>

      </div>

    </div>
    </div>
  );
};
