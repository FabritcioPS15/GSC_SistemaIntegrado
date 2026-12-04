import React, { useRef, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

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
  const thRef = useRef<HTMLTableCellElement>(null);

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const th = thRef.current;
    const table = th?.closest('table');
    const row = th?.parentElement;
    if (!th || !table || !row) return;

    const colIndex = Array.prototype.indexOf.call(row.children, th);
    const startX = e.clientX;
    const startWidth = th.getBoundingClientRect().width;

    const applyWidth = (px: number) => {
      const clamped = Math.min(Math.max(56, px), 640);
      const width = `${clamped}px`;
      table.querySelectorAll('tr').forEach((tr) => {
        const cell = tr.children[colIndex] as HTMLElement | undefined;
        if (cell) {
          cell.style.width = width;
          cell.style.minWidth = width;
        }
      });
    };

    const onMove = (ev: MouseEvent) => applyWidth(startWidth + ev.clientX - startX);
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp, { once: true });
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const headLabel = typeof children === 'string' ? children.trim().toLowerCase() : '';
  const canDomSort = headLabel !== '' && headLabel !== 'acciones';

  const [domSortDir, setDomSortDir] = useState<0 | 1 | -1>(0);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const effectiveSortDir: 0 | 1 | -1 =
    sortable && isSorted && sortDirection ? (sortDirection === 'asc' ? 1 : -1) : domSortDir;

  const parseCellNumber = (text: string): number | null => {
    if (/[/:]/.test(text)) return null;
    const cleaned = text.replace(/[^\d.,\-]/g, '');
    if (!/\d/.test(cleaned)) return null;
    let normalized = cleaned;
    const hasComma = normalized.includes(',');
    const hasDot = normalized.includes('.');
    if (hasComma && hasDot) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else if (hasComma) {
      normalized = normalized.replace(',', '.');
    }
    const n = parseFloat(normalized);
    return Number.isNaN(n) ? null : n;
  };

  const getSortContext = () => {
    const th = thRef.current;
    const table = th?.closest('table');
    const headRow = th?.parentElement;
    const tbody = table?.querySelector('tbody');
    if (!th || !table || !headRow || !tbody) return null;

    const colIndex = Array.prototype.indexOf.call(headRow.children, th);
    const rows = Array.from(tbody.querySelectorAll(':scope > tr')) as HTMLElement[];
    if (rows.length < 2) return null;

    const getText = (row: HTMLElement) =>
      (row.children[colIndex] as HTMLElement | undefined)?.textContent?.trim() ?? '';
    const texts = rows.map(getText);
    if (texts.every((t) => t === '')) return null;

    const numeric = texts.every((t) => t === '' || parseCellNumber(t) !== null);
    const isPinned = (row: HTMLElement) =>
      row.children.length === 1 && (row.children[0] as HTMLTableCellElement).colSpan > 1;
    return {
      tbody,
      pinned: rows.filter(isPinned),
      sortableRows: rows.filter((r) => !isPinned(r)),
      getText,
      numeric,
    };
  };

  const applyDomSort = (dir: 1 | -1) => {
    const ctx = getSortContext();
    if (!ctx) return;
    ctx.sortableRows.sort((a, b) => {
      const ta = ctx.getText(a);
      const tb = ctx.getText(b);
      const cmp = ctx.numeric
        ? (parseCellNumber(ta) ?? 0) - (parseCellNumber(tb) ?? 0)
        : ta.localeCompare(tb, 'es', { sensitivity: 'base', numeric: true });
      return cmp * dir;
    });
    [...ctx.pinned, ...ctx.sortableRows].forEach((r) => ctx.tbody.appendChild(r));
    setDomSortDir(dir);
    setSortMenuOpen(false);
  };

  return (
    <th ref={thRef} className={`gsc-th group/th relative px-4 py-3.5 text-left whitespace-nowrap ${className}`}>
      {sortable ? (
        <button
          type="button"
          onClick={onClick}
          className="inline-flex items-center gap-1.5 hover:text-black transition-colors focus:outline-none"
        >
          <span className="text-[11px] font-bold text-black uppercase tracking-[0.14em]">
            {children}
          </span>
        </button>
      ) : (
        <span className="text-[11px] font-bold text-black uppercase tracking-[0.14em]">
          {children}
        </span>
      )}
      {canDomSort && (
        <span className="relative ml-1.5 inline-flex items-center align-middle">
          <button
            type="button"
            onClick={() => setSortMenuOpen((o) => !o)}
            title="Opciones de orden"
            className="inline-flex items-center text-slate-300 hover:text-black transition-colors"
          >
            {effectiveSortDir === 1 ? (
              <ArrowUp size={11} />
            ) : effectiveSortDir === -1 ? (
              <ArrowDown size={11} />
            ) : (
              <ArrowUpDown size={11} />
            )}
          </button>
          {sortMenuOpen &&
            (() => {
              const ctx = getSortContext();
              const options = ctx?.numeric
                ? [
                    { label: 'Menor a mayor', dir: 1 as const },
                    { label: 'Mayor a menor', dir: -1 as const },
                  ]
                : [
                    { label: 'A → Z', dir: 1 as const },
                    { label: 'Z → A', dir: -1 as const },
                  ];
              return (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setSortMenuOpen(false)} />
                  <div className="absolute left-0 top-full mt-1 z-40 min-w-[140px] bg-white border border-slate-200 shadow-xl py-1 whitespace-nowrap">
                    {options.map((opt) => {
                      const isActive = effectiveSortDir === opt.dir;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => applyDomSort(opt.dir)}
                          className={`w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-medium transition-colors ${
                            isActive
                              ? 'bg-blue-50 text-[#002855] font-semibold'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-black'
                          }`}
                        >
                          {isActive ? (
                            opt.dir === 1 ? (
                              <ArrowUp size={11} className="shrink-0" />
                            ) : (
                              <ArrowDown size={11} className="shrink-0" />
                            )
                          ) : (
                            <span className="w-[11px] shrink-0" />
                          )}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()}
        </span>
      )}
      <div
        onMouseDown={handleResizeStart}
        title="Arrastrar para ajustar el ancho de la columna"
        className="gsc-col-resize absolute top-0 bottom-0 -right-1.5 w-3 cursor-col-resize z-20 flex items-center justify-center"
      >
        <div className="w-px h-3 bg-slate-300 transition-all duration-150 group-hover/th:h-5 group-hover/th:bg-blue-500" />
      </div>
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
    <span className={`inline-block max-w-full truncate text-[13px] font-semibold text-[#002855] leading-tight tracking-tight ${className}`}>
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
    <span className={`inline-block max-w-full truncate text-[11px] font-medium text-slate-400 tracking-wide ${className}`}>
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
