import { ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';

interface SortableTableHeaderProps {
  label: string;
  sortKey: string;
  sortConfig?: { key: string; direction: 'asc' | 'desc' } | null;
  onSort: (key: string) => void;
  iconStyle?: 'arrows' | 'characters';
  className?: string;
}

export default function SortableTableHeader({
  label,
  sortKey,
  sortConfig,
  onSort,
  iconStyle = 'characters',
  className = '',
}: SortableTableHeaderProps) {
  const isSorted = sortConfig?.key === sortKey;
  const direction = sortConfig?.direction;

  const renderSortIcon = () => {
    if (iconStyle === 'arrows') {
      if (isSorted) {
        return direction === 'asc' ? (
          <ChevronUp size={12} className="text-black" />
        ) : (
          <ChevronDown size={12} className="text-black" />
        );
      }
      return <ArrowUpDown size={12} className="text-slate-400 opacity-50" />;
    }

    // characters style
    if (isSorted) {
      return (
        <span className="text-black text-[10px]">
          {direction === 'asc' ? '▲' : '▼'}
        </span>
      );
    }
    return <span className="text-slate-400 text-[10px] opacity-50">▲▼</span>;
  };

  return (
    <button
      onClick={() => onSort(sortKey)}
      className={`flex items-center gap-1.5 hover:text-black text-black transition-colors ${className}`}
    >
      <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
        {label}
      </span>
      {renderSortIcon()}
    </button>
  );
}
