const VARIANTS = {
  primary: `
    relative overflow-hidden
    bg-gradient-to-r from-[#00dc82] to-[#00a862]
    hover:from-[#00f090] hover:to-[#00c070]
    text-[#001a0f] font-bold
    shadow-lg shadow-[rgba(0,220,130,0.25)]
    hover:shadow-[rgba(0,220,130,0.4)]
    border border-[rgba(0,220,130,0.3)]
    after:absolute after:inset-0
    after:bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.15)_50%,transparent_100%)]
    after:translate-x-[-200%] after:skew-x-[-12deg]
    hover:after:translate-x-[200%] hover:after:transition-transform hover:after:duration-700
    dark:shadow-[rgba(0,220,130,0.3)]
  `,
  danger: `
    relative overflow-hidden
    bg-gradient-to-r from-[#ff4466] to-[#cc2244]
    hover:from-[#ff5577] hover:to-[#dd3355]
    text-white font-bold
    shadow-lg shadow-[rgba(255,68,102,0.25)]
    hover:shadow-[rgba(255,68,102,0.4)]
    border border-[rgba(255,68,102,0.3)]
  `,
  secondary: `
    bg-white/8 dark:bg-white/6 hover:bg-white/12 dark:hover:bg-white/10
    bg-slate-100 hover:bg-slate-200
    text-slate-700 dark:text-slate-200
    border border-slate-200 dark:border-white/8
    hover:border-slate-300 dark:hover:border-white/15
  `,
  ghost: `
    bg-transparent hover:bg-white/6
    hover:bg-slate-100
    text-slate-500 dark:text-[#4a6080]
    hover:text-slate-700 dark:hover:text-slate-300
    border border-transparent hover:border-white/8
    hover:border-slate-200
  `,
  violet: `
    relative overflow-hidden
    bg-gradient-to-r from-[#9b71fb] to-[#7c3aed]
    hover:from-[#a980ff] hover:to-[#8b4ded]
    text-white font-bold
    shadow-lg shadow-[rgba(155,113,251,0.25)]
    hover:shadow-[rgba(155,113,251,0.4)]
    border border-[rgba(155,113,251,0.3)]
  `,
  outline: `
    bg-transparent
    border border-slate-200 dark:border-white/10
    hover:bg-slate-50 dark:hover:bg-white/6
    hover:border-slate-300 dark:hover:border-white/20
    text-slate-600 dark:text-slate-400
  `,
};

const SIZES = {
  xs: 'px-2.5 py-1.5 text-xs  rounded-lg  gap-1.5',
  sm: 'px-3   py-2   text-sm  rounded-xl  gap-1.5',
  md: 'px-4   py-2.5 text-sm  rounded-xl  gap-2',
  lg: 'px-5   py-3   text-base rounded-xl  gap-2',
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
  const iconSize = { xs: 13, sm: 13, md: 15, lg: 16 }[size];
  return (
    <button
      disabled={disabled}
      className={`
        inline-flex items-center justify-center font-semibold
        transition-all duration-200 ease-out
        disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
        select-none cursor-pointer
        ${VARIANTS[variant]}
        ${SIZES[size]}
        ${className}
      `}
      {...props}
    >
      {Icon && !iconRight && <Icon size={iconSize} strokeWidth={2.2} />}
      {children}
      {Icon && iconRight  && <Icon size={iconSize} strokeWidth={2.2} />}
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
  const pad      = { xs: 'p-1', sm: 'p-1.5', md: 'p-2', lg: 'p-2.5' }[size];
  const iconSize = { xs: 13, sm: 14, md: 15, lg: 17 }[size];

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
