export const Alert = ({ type = 'warning', message, onClose }) => {
  const bgColor = {
    warning: 'bg-yellow-100 border-yellow-400 text-yellow-800',
    critical: 'bg-red-100 border-red-400 text-red-800',
    success: 'bg-green-100 border-green-400 text-green-800',
    'category-warning': 'bg-orange-100 border-orange-400 text-orange-800',
  }[type] || 'bg-blue-100 border-blue-400 text-blue-800';

  return (
    <div className={`border-l-4 p-4 mb-4 rounded ${bgColor}`}>
      <p className="text-sm">{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          className="text-xs mt-2 opacity-70 hover:opacity-100"
        >
          ✕ Fechar
        </button>
      )}
    </div>
  );
};
