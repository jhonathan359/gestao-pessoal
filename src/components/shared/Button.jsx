const VARIANTS = {
  primary:   'bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-sm hover:shadow-md shadow-emerald-200 dark:shadow-emerald-900/30',
  danger:    'bg-red-500 hover:bg-red-600 active:bg-red-700 text-white shadow-sm hover:shadow-md shadow-red-200 dark:shadow-red-900/30',
  secondary: 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 active:bg-slate-300 dark:active:bg-slate-500 text-slate-700 dark:text-slate-200',
  ghost:     'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600 text-slate-600 dark:text-slate-300',
  violet:    'bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white shadow-sm hover:shadow-md shadow-violet-200 dark:shadow-violet-900/30',
  outline:   'border border-slate-200 dark:border-slate-600 bg-transparent hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300',
};

const SIZES = {
  xs: 'px-2.5 py-1.5 text-xs rounded-lg',
  sm: 'px-3 py-2 text-sm rounded-xl',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-5 py-3 text-base rounded-xl',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight,
  disabled,
  className = '',
  ...props
}) => {
  return (
    <button
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2 font-semibold
        transition-all duration-150 ease-out
        disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
        select-none cursor-pointer
        ${VARIANTS[variant]}
        ${SIZES[size]}
        ${className}
      `}
      {...props}
    >
      {Icon && !iconRight && <Icon size={size === 'xs' ? 13 : size === 'sm' ? 14 : 15} strokeWidth={2.2} />}
      {children}
      {Icon && iconRight && <Icon size={size === 'xs' ? 13 : size === 'sm' ? 14 : 15} strokeWidth={2.2} />}
    </button>
  );
};

export const IconButton = ({
  icon: Icon,
  variant = 'ghost',
  size = 'md',
  className = '',
  title,
  ...props
}) => {
  const pad = { xs: 'p-1', sm: 'p-1.5', md: 'p-2', lg: 'p-2.5' }[size];
  const iconSize = { xs: 13, sm: 14, md: 16, lg: 18 }[size];

  return (
    <button
      title={title}
      className={`
        inline-flex items-center justify-center rounded-lg
        transition-all duration-150 ease-out
        disabled:opacity-40 disabled:cursor-not-allowed
        cursor-pointer
        ${VARIANTS[variant]}
        ${pad}
        ${className}
      `}
      {...props}
    >
      <Icon size={iconSize} strokeWidth={2.2} />
    </button>
  );
};
