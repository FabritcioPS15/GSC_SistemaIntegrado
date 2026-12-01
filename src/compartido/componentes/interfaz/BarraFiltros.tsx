import { X, Filter, ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import FilterSelect from './SelectorFiltro';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDef {
  key: string;
  placeholder: string;
  icon?: any;
  iconClassName?: string;
  wrapperClassName?: string;
  multiple?: boolean;
  /**
   * Opciones de este filtro. Puede ser un arreglo estático o una función que
   * recibe los valores actuales de todos los filtros y devuelve las opciones.
   * Permite filtros en cascada (ej. Sede depende del Rubro seleccionado).
   */
  options: FilterOption[] | ((values: Record<string, string | string[]>) => FilterOption[]);
}

interface FilterBarProps {
  filters: FilterDef[];
  values: Record<string, string | string[]>;
  onChange: (key: string, value: string | string[]) => void;
  onClearAll?: () => void;
  hideClearButton?: boolean;
  /** Mostrar botón de expandir/colapsar filtros */
  showToggle?: boolean;
}

export default function FilterBar({
  filters,
  values,
  onChange,
  onClearAll,
  hideClearButton = false,
  showToggle = true,
}: FilterBarProps) {
  const hasActiveFilters = filters.some(f => {
    const v = values[f.key];
    if (Array.isArray(v)) return v.length > 0;
    return v !== '' && v !== undefined && v !== null;
  });

  // Contar filtros activos para mostrar indicador
  const activeFilterCount = Object.values(values).flat().filter(Boolean).length;

  return (
    <>
      {/* Botón de toggle para colapsar/expandir filtros */}
      {showToggle && filters.length > 0 && (
        <button
          onClick={() => {
            // Toggle: si hay filtros activos, los colapsamos, si no, los expandimos
            const allExpanded = Object.keys(values).length === 0;
            if (allExpanded) {
              // Expandir todos
              filters.forEach(f => onChange(f.key, ''));
            } else {
              // Colapsar todos
              filters.forEach(f => onChange(f.key, f.multiple !== false ? [] : ''));
            }
          }}
          className={`flex items-center gap-2 px-3 py-2 text-[10px] font-semibold border rounded-lg transition-all ${
            hasActiveFilters 
              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' 
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
          title={hasActiveFilters ? 'Colapsar filtros' : 'Expandir filtros'}
        >
          <SlidersHorizontal size={14} />
          <span className="hidden md:inline">Filtros</span>
          {activeFilterCount > 0 && (
            <span className="bg-blue-600 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold shrink-0">
              {activeFilterCount}
            </span>
          )}
        </button>
      )}

      {/* Filtros */}
      <div className={`flex flex-wrap items-center gap-2 ${showToggle ? 'ml-2' : ''}`}>
        {filters.map(f => {
          // Por defecto todos los filtros son multi-select (multiple=true)
          // a menos que se pase explícitamente multiple=false
          const isMultiple = f.multiple !== false;
          const resolvedOptions = typeof f.options === 'function' ? f.options(values) : f.options;
          
          return (
            <FilterSelect
              key={f.key}
              icon={f.icon}
              iconClassName={f.iconClassName}
              value={values[f.key] ?? (isMultiple ? [] : '')}
              onChange={(e) => onChange(f.key, e.target.value)}
              wrapperClassName={f.wrapperClassName}
              multiple={isMultiple}
            >
              <option value="">{f.placeholder}</option>
              {resolvedOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </FilterSelect>
          );
        })}
      </div>

      {/* Botón de limpiar filtros */}
      {!hideClearButton && hasActiveFilters && onClearAll && (
        <button
          onClick={onClearAll}
          className="w-full md:w-auto flex items-center justify-center p-3 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200"
          title="Limpiar Filtros"
        >
          <X size={18} className="md:block hidden" />
          <span className="md:hidden text-[10px] font-semibold tracking-widest flex items-center gap-2"><X size={14} /> Limpiar Filtros</span>
        </button>
      )}

      {/* Indicador visual de filtros activos */}
      {hasActiveFilters && (
        <div className="ml-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-full flex items-center gap-2">
          <Filter size={14} className="text-blue-600" />
          <span className="text-[10px] font-semibold text-blue-700">{activeFilterCount} filtros activos</span>
        </div>
      )}
    </>
  );
}
