import { getHealthClassification } from '../../utils/rules';

export const HealthBadge = ({ transactions, config }) => {
  const health = getHealthClassification(transactions, config);

  const getHealthDisplay = () => {
    const displays = {
      healthy: { icon: '💪', label: 'Saudável', color: 'bg-green-100 text-green-800' },
      controlled: { icon: '👍', label: 'Controlado', color: 'bg-blue-100 text-blue-800' },
      risk: { icon: '⚠️', label: 'Risco', color: 'bg-orange-100 text-orange-800' },
      critical: { icon: '🚨', label: 'Crítico', color: 'bg-red-100 text-red-800' },
    };
    return displays[health];
  };

  const display = getHealthDisplay();

  return (
    <div className={`inline-block px-4 py-2 rounded-full font-semibold text-sm ${display.color}`}>
      {display.icon} {display.label}
    </div>
  );
};
