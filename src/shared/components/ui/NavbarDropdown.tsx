import type { ReactNode } from 'react';

type NavbarDropdownProps = {
  id: string;
  ariaLabel: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

export default function NavbarDropdown({
  id,
  ariaLabel,
  title,
  subtitle,
  icon,
  actions,
  children,
}: NavbarDropdownProps) {
  return (
    <div
      id={id}
      role="dialog"
      aria-label={ariaLabel}
      className="fixed inset-x-4 top-14 z-50 flex max-h-[calc(100dvh-4.5rem)] flex-col overflow-hidden rounded-xl border border-black/10 bg-white font-sans text-gray-800 shadow-2xl animate-in fade-in zoom-in-95 duration-200 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
    >
      <div className="flex min-h-[72px] shrink-0 items-center gap-3 border-b border-white/10 bg-black p-4 text-white">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-400/20 bg-orange-500/15 text-orange-300">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold">{title}</h3>
          <p className="truncate text-[11px] text-white/60">{subtitle}</p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
