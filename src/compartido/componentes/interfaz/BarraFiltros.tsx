import { X, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
}

export default function FilterBar({
  filters,
  values,
  onChange,
  onClearAll,
  hideClearButton = false,
}: FilterBarProps) {
  const hasActiveFilters = filters.some(f => {
    const v = values[f.key];
    if (Array.isArray(v)) return v.length > 0;
    return v !== '' && v !== undefined && v !== null;
  });

  // Contar filtros activos para mostrar indicador
  const activeFilterCount = Object.values(values).flat().filter(Boolean).length;

  // Colapsar automáticamente cuando los filtros ocupan más de una fila
  const filtersRef = useRef<HTMLDivElement>(null);
  const [needsCollapse, setNeedsCollapse] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = filtersRef.current;
    if (!el) return;
    const measure = () => {
      // Una fila de filtros mide ~44px; si el contenido natural supera eso, hay desborde
      setNeedsCollapse(el.scrollHeight > 52);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [filters.length]);

  const collapsed = needsCollapse && !expanded;

  return (
    <>
      {/* Filtros */}
      <div className="relative flex-1 min-w-0">
        <div
          ref={filtersRef}
          className={`flex flex-wrap items-center gap-2 transition-all duration-300 ${collapsed ? 'max-h-[46px] overflow-hidden' : ''}`}
        >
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

        {/* Fundido + toggle cuando está colapsado */}
        {needsCollapse && (
          <>
            {collapsed && (
              <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent pointer-events-none" />
            )}
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="mt-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#002855] hover:text-blue-700 transition-colors"
            >
              {expanded ? (
                <><ChevronUp size={13} /> Mostrar menos filtros</>
              ) : (
                <><ChevronDown size={13} /> Mostrar más filtros</>
              )}
            </button>
          </>
        )}
      </div>

      {/* Botón de limpiar filtros */}
      {!hideClearButton && hasActiveFilters && onClearAll && (
        <button
          onClick={onClearAll}
          className="w-full md:w-auto flex items-center justify-center px-3 h-10 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200"
          title="Limpiar Filtros"
        >
          <X size={18} className="md:block hidden" />
          <span className="md:hidden text-[10px] font-semibold tracking-widest flex items-center gap-2"><X size={14} /> Limpiar Filtros</span>
        </button>
      )}

      {/* Indicador visual de filtros activos */}
      {hasActiveFilters && (
        <div className="ml-2 h-10 px-3 bg-blue-50 border border-blue-200 rounded-full flex items-center gap-2">
          <Filter size={14} className="text-blue-600" />
          <span className="text-[10px] font-semibold text-blue-700">{activeFilterCount} filtros activos</span>
        </div>
      )}
    </>
  );
}
