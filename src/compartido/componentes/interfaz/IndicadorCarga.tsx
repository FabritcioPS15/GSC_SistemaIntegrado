import Loader from './Cargador';
import Skeleton from './Skeleton';

interface LoadingSpinnerProps {
  /** Altura mínima del contenedor. Default: '60vh' */
  minHeight?: string;
  /** Tamaño del spinner en px. Default: 64 */
  size?: number;
  /** Clases adicionales para el contenedor */
  className?: string;
  /** Color del anillo exterior. Default: rgba(0, 40, 85, 0.15) */
  color1?: string;
  /** Color del anillo interior. Default: #002855 */
  color2?: string;
  /** Texto opcional debajo del loader */
  label?: string;
  /** Clases adicionales para el texto */
  labelClassName?: string;
}

/**
 * Loader de carga unificado.
 * Usa el anillo animado definido en estilos.css (.gs-loader).
 */
export default function LoadingSpinner({
  minHeight = '60vh',
  size = 64,
  className = '',
  color1 = 'rgba(0, 40, 85, 0.15)',
  color2 = '#002855',
  label,
  labelClassName = 'mt-4 text-sm text-slate-600',
}: LoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center w-full ${className}`}
      style={{ minHeight }}
    >
      {label ? (
        <>
          <Loader size={size} color1={color1} color2={color2} />
          <p className={labelClassName}>{label}</p>
        </>
      ) : (
        // Skeleton loading cuando no hay label
        <div className="flex gap-4 mt-4">
          <Skeleton variant="text" />
          <Skeleton variant="text" />
          <Skeleton variant="text" />
        </div>
      )}
    </div>
  );
}
