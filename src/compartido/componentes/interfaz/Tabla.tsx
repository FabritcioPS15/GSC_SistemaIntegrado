import React from 'react';

// ============================================================
// Componente de Tabla Unificado - Sistema GSC
// FUENTE DE VERDAD de estilos para todas las tablas del sistema.
// ============================================================

export function Table({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto relative group/table w-full">
      <table className={`gsc-table w-full text-left border-collapse border-spacing-0 ${className}`}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <thead className={`bg-slate-50/90 border-b border-slate-200/90 sticky top-0 z-10 ${className}`}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <tbody className={`divide-y divide-slate-100 ${className}`}>
      {children}
    </tbody>
  );
}

export function TableRow({
  children,
  className = '',
  onClick,
  onDoubleClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <tr
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`hover:bg-blue-50/60 transition-colors duration-150 group/row relative border-b border-slate-100 last:border-0 ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHead({
  children,
  className = '',
  sortable,
  isSorted,
  sortDirection,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  sortable?: boolean;
  isSorted?: boolean;
  sortDirection?: 'asc' | 'desc';
  onClick?: () => void;
}) {
  return (
    <th className={`px-4 py-3.5 text-left whitespace-nowrap ${className}`}>
      {sortable ? (
        <button
          type="button"
          onClick={onClick}
          className="flex items-center gap-1.5 hover:text-[#002855] transition-colors focus:outline-none"
        >
          <span className="text-[11px] font-bold text-[#002855] uppercase tracking-[0.14em]">
            {children}
          </span>
          {isSorted ? (
            <span className="text-[#002855] text-[10px] font-bold">
              {sortDirection === 'asc' ? '▲' : '▼'}
            </span>
          ) : (
            <span className="text-slate-300 text-[10px] opacity-60">▲▼</span>
          )}
        </button>
      ) : (
        <span className="text-[11px] font-bold text-[#002855] uppercase tracking-[0.14em]">
          {children}
        </span>
      )}
    </th>
  );
}

/**
 * Celda de datos.
 */
export function TableCell({
  children,
  className = '',
  colSpan,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  colSpan?: number;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <td colSpan={colSpan} onClick={onClick} className={`px-4 py-3.5 text-left align-middle ${className}`}>
      {children}
    </td>
  );
}

// ============================================================
// Sub-componentes de contenido — fuente única de verdad CSS
// ============================================================

/** Icono cuadrado con hover suave al pasar sobre la fila */
export function TableCellIcon({
  icon,
  className = '',
}: {
  icon: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xs transition-all duration-200 bg-slate-100 text-slate-500 group-hover/row:bg-[#002855] group-hover/row:text-white shrink-0 ${className}`}
    >
      {icon}
    </div>
  );
}

/** Texto principal: 13px font-semibold #002855 */
export function TableCellPrimary({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`text-[13px] font-semibold text-[#002855] leading-tight tracking-tight ${className}`}>
      {children}
    </span>
  );
}

/** Texto secundario/subtítulo: 11px font-medium text-slate-400 */
export function TableCellSecondary({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`text-[11px] font-medium text-slate-400 tracking-wide ${className}`}>
      {children}
    </span>
  );
}

/** Etiqueta / Badge para estados y categorías */
export function TableCellBadge({
  children,
  className = '',
  variant = 'default',
  style,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'plain';
  style?: React.CSSProperties;
}) {
  if (variant === 'plain') {
    return <span className={`text-[13px] font-semibold text-slate-800 ${className}`} style={style}>{children}</span>;
  }

  const variantClasses = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/60',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/60',
    info: 'bg-blue-50 text-[#002855] border-blue-200/60',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  }[variant] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border tracking-wide uppercase ${variantClasses} ${className}`}
      style={style}
    >
      {children}
    </span>
  );
}

/** Botón de acción para filas de tabla */
export function TableActionButton({
  icon,
  onClick,
  title,
  variant = 'default',
  className = '',
}: {
  icon: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
  variant?: 'default' | 'danger' | 'primary';
  className?: string;
}) {
  const colorClasses =
    variant === 'danger'
      ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200'
      : variant === 'primary'
      ? 'text-slate-500 hover:text-white hover:bg-[#002855] hover:border-[#002855]'
      : 'text-slate-500 hover:text-[#002855] hover:bg-slate-50 hover:border-slate-300';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`w-8 h-8 flex items-center justify-center ${colorClasses} bg-white rounded-lg border border-slate-200 transition-all shadow-xs shrink-0 ${className}`}
    >
      {icon}
    </button>
  );
}
