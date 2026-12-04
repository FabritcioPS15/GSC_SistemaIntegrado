

import { ReactNode, Children, isValidElement, useRef, useState, useEffect, useMemo, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle, ChevronDown, Search } from 'lucide-react';
import ModalOverlay from '../interfaz/CapaModal';
import Loader from '../interfaz/Cargador';
import { DetailModalHeader, DetailModalBody } from '../interfaz/ModalDetalle';

type FormAccent = 'blue' | 'orange';

const FormAccentContext = createContext<FormAccent>('blue');

type BaseFormProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  loading?: boolean;
  children: ReactNode;
  error?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl';
  icon?: ReactNode;
  accent?: FormAccent;
  submitLabel?: string;
  showChangesWarning?: boolean;
  headerActions?: ReactNode;
};

export default function BaseForm({
  title,
  subtitle,
  onClose,
  onSubmit,
  loading = false,
  children,
  error,
  maxWidth = '6xl',
  icon,
  accent = 'blue',
  submitLabel = 'Guardar Cambios',
  showChangesWarning = false,
  headerActions,
}: BaseFormProps) {
  const isOrange = accent === 'orange';
  const maxWidthClass = {
    sm: 'max-w-full sm:max-w-sm',
    md: 'max-w-full sm:max-w-md',
    lg: 'max-w-full sm:max-w-lg',
    xl: 'max-w-full sm:max-w-xl',
    '2xl': 'max-w-full sm:max-w-2xl',
    '3xl': 'max-w-full sm:max-w-3xl',
    '4xl': 'max-w-full sm:max-w-4xl',
    '5xl': 'max-w-full sm:max-w-5xl',
    // Updated width for modern SaaS modal (approx 1000px)
    '6xl': 'max-w-full sm:max-w-[1000px]',
    '7xl': 'max-w-full sm:max-w-7xl',
  }[maxWidth];

  return (
    <ModalOverlay className={isOrange ? 'bg-black/50 backdrop-blur-sm' : 'bg-slate-900/40 backdrop-blur-sm'}>
      <FormAccentContext.Provider value={accent}>
        <div
          className={`bg-white w-full sm:max-h-[80vh] ${maxWidthClass} rounded-none shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-200`}
          onClick={(e) => e.stopPropagation()}
        >
        <DetailModalHeader className={isOrange ? 'bg-black' : undefined}>
          <div className={`absolute top-0 left-0 w-1 h-full ${isOrange ? 'bg-[#ff8c00]' : 'bg-blue-500'}`} />
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 pr-1">
            {icon && (
              <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 bg-white/10 border border-white/20 flex items-center justify-center text-white">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-xs sm:text-base md:text-[18px] font-normal text-white tracking-tight leading-snug line-clamp-2 sm:line-clamp-1">{title}</h2>
              {subtitle && (
                <p className={`text-[9px] sm:text-[10px] font-normal tracking-wide mt-1 flex items-start sm:items-center gap-1.5 ${isOrange ? 'text-neutral-400' : 'text-blue-200'}`}>
                  <span className="line-clamp-2 sm:truncate">{subtitle}</span>
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 text-white/50 hover:text-white hover:bg-white/10 transition-all -mr-1 rounded-none"
              disabled={loading}
              aria-label="Cerrar detalle"
            >
              <X size={22} />
            </button>
          </div>
        </DetailModalHeader>

        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto flex flex-col min-h-0">
          <DetailModalBody>
            {error && (
              <div className={`border p-4 flex items-center gap-3 ${isOrange ? 'bg-[#ff8c00]/[0.06] border-[#ff8c00]/30 text-black' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
                <AlertCircle size={20} className={isOrange ? 'shrink-0 text-[#ff8c00]' : undefined} />
                <p className="text-[11px] font-normal tracking-wide">{error}</p>
              </div>
            )}
            {children}
          </DetailModalBody>

          <div className="bg-white border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-3 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {showChangesWarning && (
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle size={14} />
                <span className="text-[10px] font-normal tracking-wide">Cambios sin guardar</span>
              </div>
            )}
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-6 py-3 sm:py-2.5 min-h-[44px] text-[10px] font-normal uppercase tracking-wide text-slate-700 bg-slate-200 hover:bg-slate-300 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`px-6 py-3 sm:py-2.5 min-h-[44px] text-[10px] font-normal uppercase tracking-wide transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg ${isOrange ? 'text-black bg-[#ff8c00] hover:bg-[#e67e00]' : 'text-white bg-blue-600 hover:bg-blue-700'}`}
              >
                {loading && <Loader size={14} />}
                {loading ? 'Procesando...' : submitLabel}
              </button>
            </div>
          </div>
        </form>
        </div>
      </FormAccentContext.Provider>
    </ModalOverlay>
  );
}

// ─── FormGrid ─────────────────────────────────────────────────────────────────
// Componente de cuadrícula reutilizable. Úsalo dentro de FormSection para
// distribuir campos en 1, 2, 3 o 4 columnas de manera responsiva.
export function FormGrid({
  children,
  columns = 3,
  className = '',
}: {
  children: ReactNode;
  /** Número de columnas en pantallas grandes (≥ lg). Responsivo automático. */
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}) {
  const gridClass: Record<1 | 2 | 3 | 4, string> = {
    1: 'grid grid-cols-1 gap-3',
    2: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    3: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3',
    4: 'grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3',
  };
  return <div className={`${gridClass[columns]} ${className}`}>{children}</div>;
}

// ─── FormSection ──────────────────────────────────────────────────────────────
// Form Section Component
export function FormSection({
  title,
  children,
  color = 'blue',
  className = '',
  titleRight,
  icon,
  columns,
}: {
  title: string;
  children: ReactNode;
  color?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'indigo' | 'orange';
  className?: string;
  titleRight?: ReactNode;
  icon?: ReactNode;
  /** Si se indica, los hijos se envuelven automáticamente en un FormGrid con ese número de columnas.
   *  Útil para no tener que escribir <div className="grid ..."> en cada sección. */
  columns?: 1 | 2 | 3 | 4;
}) {
  const colorClasses = {
    blue: 'bg-blue-600',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    purple: 'bg-purple-500',
    indigo: 'bg-indigo-500',
    orange: 'bg-[#ff8c00]',
  };

  return (
    <section className={`bg-white rounded-lg border border-slate-100 p-4 space-y-4 shadow-sm ${className}`}>
      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
        <div className="flex items-center gap-3">
          <div className={`w-1 h-5 ${colorClasses[color]}`}></div>
          {icon && <span className="text-slate-400">{icon}</span>}
          <h3 className={`text-[11px] font-normal tracking-wide uppercase ${color === 'orange' ? 'text-neutral-900' : 'text-blue-900'}`}>{title}</h3>
        </div>
        {titleRight && (
          <div className="flex items-center">
            {titleRight}
          </div>
        )}
      </div>
      {columns !== undefined ? (
        <FormGrid columns={columns}>{children}</FormGrid>
      ) : (
        children
      )}
    </section>
  );
}

// ─── FormField ────────────────────────────────────────────────────────────────
// Form Field Component
export function FormField({
  label,
  required = false,
  error,
  children,
  className = '',
  gridCols = 1,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
  gridCols?: number;
}) {
  const gridClass = gridCols > 1 ? `md:col-span-${gridCols}` : '';

  return (
    <div data-label={label} className={`flex flex-col ${className} ${gridClass}`}>
      <label className="flex items-end text-[10px] font-normal text-slate-600 mb-1.5 min-h-[24px]">
        <span className="line-clamp-2 leading-tight">
          {label} {required && <span className="text-red-500 ml-0.5">*</span>}
        </span>
      </label>
      <div className="relative w-full">
        {children}
      </div>
      {error && (
        <p className="text-red-500 text-[10px] font-normal mt-1.5">{error}</p>
      )}
    </div>
  );
}

// ─── FormInput ────────────────────────────────────────────────────────────────
// Input Component
export function FormInput({
  className = '',
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  const isOrange = useContext(FormAccentContext) === 'orange';
  const baseClasses = `w-full px-3 py-2 h-10 bg-white border border-slate-300 rounded-md shadow-sm hover:border-slate-400 focus:ring-2 focus:bg-white outline-none transition-all text-[11px] font-normal tracking-normal placeholder:text-slate-300 ${isOrange ? 'text-black focus:ring-[#ff8c00]/20 focus:border-[#ff8c00]' : 'text-[#002855] focus:ring-blue-500/20 focus:border-blue-600'}`;
  const errorClasses = error ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500' : '';
  return (
    <input
      className={`${baseClasses} ${errorClasses} ${className}`}
      {...props}
    />
  );
}

// ─── FormSelect ───────────────────────────────────────────────────────────────
// Custom dropdown select with styled options panel
export function FormSelect({
  className = '',
  error,
  children,
  onChange,
  value,
  defaultValue,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  const isOrange = useContext(FormAccentContext) === 'orange';
  const [isOpen, setIsOpen] = useState(false);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const options = useMemo(() => {
    return Children.toArray(children)
      .filter(isValidElement)
      .filter((el) => (el as React.ReactElement).type === 'option')
      .map((el) => {
        const option = el as React.ReactElement<React.OptionHTMLAttributes<HTMLOptionElement>>;
        return {
          value: String(option.props.value ?? ''),
          label: option.props.children
            ? String(option.props.children)
            : String(option.props.label ?? ''),
          disabled: !!option.props.disabled,
        };
      });
  }, [children]);

  const currentValue = value ?? defaultValue ?? '';
  const selected = options.find((o) => o.value === String(currentValue));
  const hasValue = String(currentValue) !== '';
  const displayValue = selected?.label ?? (hasValue ? String(currentValue) : 'Seleccionar...');

  const showSearch = options.length > 8;
  const filteredOptions = useMemo(() => {
    if (!showSearch || !searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return options.filter((o) =>
      o.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)
    );
  }, [options, searchQuery, showSearch]);

  useEffect(() => {
    if (!isOpen) setSearchQuery('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    // Cerrar al hacer scroll fuera del panel o redimensionar;
    // el scroll interno de la lista de opciones no debe cerrarlo
    const handleScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
    };
    const handleResize = () => setIsOpen(false);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    setIsOpen(false);
    if (onChange) {
      onChange({
        target: { name: props.name, value: optionValue },
      } as React.ChangeEvent<HTMLSelectElement>);
    }
  };

  const baseClasses = `w-full px-3 py-2 h-10 bg-white border border-slate-300 rounded-md shadow-sm hover:border-slate-400 focus:ring-2 outline-none transition-all text-[11px] font-normal tracking-normal cursor-pointer flex items-center justify-between text-left disabled:opacity-50 disabled:cursor-not-allowed ${isOrange ? 'text-black focus:ring-[#ff8c00]/20 focus:border-[#ff8c00]' : 'text-[#002855] focus:ring-blue-500/20 focus:border-blue-600'}`;
  const errorClasses = error ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500' : '';

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (props.disabled) return;
          if (!isOpen && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const PANEL_MAX_H = 280;
            let top = rect.bottom + 6;
            if (top + PANEL_MAX_H > window.innerHeight - 8 && rect.top > 40) {
              top = Math.max(8, rect.top - PANEL_MAX_H - 6);
            }
            let left = rect.left;
            if (left + rect.width > window.innerWidth - 8) {
              left = Math.max(8, window.innerWidth - rect.width - 8);
            }
            setPanelPos({ top, left, width: rect.width });
          }
          setIsOpen(o => !o);
        }}
        {...props}
        className={`${baseClasses} ${errorClasses} ${isOpen ? (isOrange ? 'border-[#ff8c00] ring-2 ring-[#ff8c00]/20' : 'border-blue-600 ring-2 ring-blue-500/20') : ''} ${className}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={`truncate ${hasValue ? (isOrange ? 'text-black' : 'text-[#002855]') : 'text-slate-400'}`}>
          {displayValue}
        </span>
        <div className={`h-6 w-6 flex items-center justify-center rounded-md shrink-0 transition-colors ${isOpen ? (isOrange ? 'bg-[#ff8c00] text-black' : 'bg-blue-600 text-white') : 'bg-slate-100 text-slate-600'}`}>
          <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && panelPos && createPortal(
        <div
          ref={panelRef}
          style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, width: panelPos.width, zIndex: 9999 }}
          className="bg-white border border-slate-200 rounded-md shadow-2xl overflow-hidden animate-fadeIn"
        >
          {showSearch && (
            <div className="px-2.5 py-2 border-b border-slate-100 bg-slate-50/60">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 text-[11px] font-normal border border-slate-200 rounded-md focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>
          )}
          <div className="max-h-[280px] overflow-y-auto overscroll-contain py-1.5 custom-scrollbar">
            {options.length === 0 && (
              <p className={`px-4 py-6 text-center text-[10px] text-slate-400 ${isOrange ? 'font-normal normal-case tracking-normal' : 'font-semibold uppercase tracking-wide'}`}>Sin opciones</p>
            )}
            {options.length > 0 && filteredOptions.length === 0 && (
              <p className="px-4 py-6 text-center text-[10px] text-slate-400">Sin resultados para "{searchQuery}"</p>
            )}
            {filteredOptions.map((option, index) => {
              const isSelected = option.value === String(currentValue);
              const isPlaceholder = option.value === '';
              return (
                <button
                  key={`${option.value}-${index}`}
                  type="button"
                  disabled={option.disabled}
                  onClick={() => handleSelect(option.value)}
                  className={`
                    w-full px-4 py-2.5 text-left text-[11px] ${isOrange ? 'font-normal normal-case tracking-normal' : 'font-semibold uppercase tracking-wide'} truncate transition-colors
                    ${option.disabled
                      ? 'text-slate-300 cursor-not-allowed'
                      : isSelected
                        ? (isOrange ? 'bg-[#ff8c00] text-black' : 'bg-blue-600 text-white')
                        : isPlaceholder
                          ? (isOrange ? 'text-slate-400 hover:bg-[#fff3e0]' : 'text-slate-400 hover:bg-blue-50')
                          : (isOrange ? 'text-slate-700 hover:bg-[#fff3e0] hover:text-black' : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700')}
                  `}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── FormTextarea ─────────────────────────────────────────────────────────────
// Textarea Component
export function FormTextarea({
  className = '',
  error,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }) {
  const isOrange = useContext(FormAccentContext) === 'orange';
  const baseClasses = `w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm hover:border-slate-400 focus:ring-2 focus:bg-white outline-none transition-all text-[11px] font-normal tracking-normal placeholder:text-slate-300 resize-none ${isOrange ? 'text-black focus:ring-[#ff8c00]/20 focus:border-[#ff8c00]' : 'text-[#002855] focus:ring-blue-500/20 focus:border-blue-600'}`;
  const errorClasses = error ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500' : '';

  return (
    <textarea
      rows={rows}
      className={`${baseClasses} ${errorClasses} ${className}`}
      {...props}
    />
  );
}
