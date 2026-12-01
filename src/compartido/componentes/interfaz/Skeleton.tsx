import { Loader2 } from 'lucide-react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'card' | 'table-cell' | 'avatar' | 'button';
  label?: string | boolean;
}

export default function Skeleton({
  className = '',
  variant = 'text',
  label,
}: SkeletonProps) {
  const baseClasses = 'bg-slate-200 rounded animate-pulse';
  
  const getVariantClasses = () => {
    switch (variant) {
      case 'card':
        return `${baseClasses} h-48 w-full`;
      
      case 'table-cell':
        return `${baseClasses} h-12 w-full`;
      
      case 'avatar':
        return `${baseClasses} rounded-full w-10 h-10`;
      
      case 'button':
        return `${baseClasses} px-4 py-2 text-[10px] font-semibold uppercase tracking-widest`;
      
      default: // text
        return `${baseClasses} h-4 w-3/4 mb-2`;
    }
  };

  if (label) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <div className={`${getVariantClasses()} shrink-0`}></div>
        <div className="flex-1 h-4 bg-slate-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className={`inline-block ${getVariantClasses()} ${className}`}>
      {variant === 'avatar' && (
        <Loader2 size={16} className="text-slate-400 animate-spin" />
      )}
    </div>
  );
}

/**
 * Skeleton para tablas completas
 */
export function TableSkeleton({ rows = 5, columns = 3 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-2">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-4">
          {[...Array(columns)].map((_, j) => (
            <Skeleton key={j} variant="table-cell" />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton para formularios
 */
export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="space-y-4">
      {[...Array(fields)].map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton variant="text" label />
          <Skeleton variant="button" />
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton para dashboard cards
 */
export function DashboardCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <Skeleton variant="card" className="h-12 w-3/4" />
        <Skeleton variant="avatar" />
      </div>
      <Skeleton variant="text" label />
    </div>
  );
}