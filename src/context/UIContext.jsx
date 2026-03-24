import { createContext, useContext, useState } from 'react';

const UI_KEY = 'app_ui_settings';

export const ALL_MENU_IDS = [
  'dashboard', 'transactions', 'recurring',
  'reports', 'goals', 'debts', 'time', 'kanban',
];
// 'config' é sempre visível e não entra na lista de toggle

const loadSettings = () => {
  try {
    const v = localStorage.getItem(UI_KEY);
    if (v) {
      const parsed = JSON.parse(v);
      // Garante que novos menus adicionados no código apareçam por padrão
      const merged = ALL_MENU_IDS.filter(id => !parsed.hidden?.includes(id));
      return { hidden: parsed.hidden ?? [] };
    }
  } catch { /* ignore */ }
  return { hidden: [] };
};

const UIContext = createContext();

export const UIProvider = ({ children }) => {
  const [settings, setSettings] = useState(loadSettings);

  const save = (next) => {
    setSettings(next);
    localStorage.setItem(UI_KEY, JSON.stringify(next));
  };

  const isVisible = (id) => !settings.hidden.includes(id);

  const toggleMenu = (id) => {
    if (id === 'config') return; // protegido
    save({
      hidden: isVisible(id)
        ? [...settings.hidden, id]
        : settings.hidden.filter(h => h !== id),
    });
  };

  const showAll = () => save({ hidden: [] });

  return (
    <UIContext.Provider value={{ isVisible, toggleMenu, showAll, hiddenCount: settings.hidden.length }}>
      {children}
    </UIContext.Provider>
  );
};

export const useUI = () => {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI fora do UIProvider');
  return ctx;
};
