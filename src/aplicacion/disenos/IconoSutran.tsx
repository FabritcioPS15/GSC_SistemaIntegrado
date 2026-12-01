import { useId } from 'react';

interface SutranIconProps {
  size?: number;
  className?: string;
}

/**
 * Versión inline del logo de SUTRAN (public/icono-sutran.svg).
 * Usa `currentColor` para integrarse con el color de los íconos del sidebar,
 * incluyendo el estado activo.
 */
export default function SutranIcon({ size = 18, className = '' }: SutranIconProps) {
  const baselineId = useId().replace(/:/g, '');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 288 288"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {/* Masa superior izquierda */}
      <path
        d="M10.5 201.2
          C2.2 181.5 0.2 158.2 2.2 132.4
          C5.8 86.8 23.7 48.1 58.1 22.8
          C94.2 -3.8 151.6 -5.6 211.5 18.8
          L166.4 34.0
          C140.4 42.5 119.2 53.2 109.9 67.2
          C99.8 82.4 113.1 99.3 134.9 121.5
          C151.7 138.5 171.4 154.4 163.7 171.2
          C151.8 197.1 83.0 209.0 10.5 201.2 Z"
      />
      {/* Segmento superior derecho y remate inferior */}
      <path
        d="M207.9 24.8
          C252.1 44.1 278.4 82.4 284.1 127.2
          C291.0 181.8 263.4 235.1 198.4 278.2
          C235.2 245.7 258.8 207.7 258.7 170.5
          C258.6 136.5 238.5 111.8 207.1 91.7
          C182.4 75.9 155.6 63.8 152.4 49.9
          C149.8 38.8 174.4 31.0 207.9 24.8 Z"
      />
      {/* Texto curvado inferior */}
      <defs>
        <path id={baselineId} d="M27 218 C61 260 124 279 193 281" />
      </defs>
      <text
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="34"
        fontWeight="900"
        letterSpacing="1.2"
      >
        <textPath href={`#${baselineId}`} startOffset="0%">
          SUTRAN
        </textPath>
      </text>
    </svg>
  );
}
