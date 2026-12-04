import { BUSINESS_TYPE_LABELS } from '../tipos/inventario.tipos.ts';

/**
 * Opciones del filtro "Rubro" derivadas de las sedes visibles.
 *
 * Si el usuario está restringido a una o pocas sedes, `locations` ya viene
 * filtrada por `useAllowedLocations`, así que solo aparecerán los rubros
 * (revisiones técnicas, policlínico, escuela, etc.) que esas sedes tienen.
 *
 * Fallback: si no hay sedes cargadas o ninguna tiene `business_type`,
 * se devuelven todos los rubros para no dejar el filtro vacío.
 */
export function rubroOptionsFromLocations(
  locations: { business_type?: string | null }[] | null | undefined
): { value: string; label: string }[] {
  const entries = Object.entries(BUSINESS_TYPE_LABELS);
  if (!locations || locations.length === 0) return entries.map(([value, label]) => ({ value, label }));

  const present = new Set(
    locations.map(l => l.business_type).filter((t): t is string => Boolean(t))
  );
  if (present.size === 0) return entries.map(([value, label]) => ({ value, label }));

  return entries
    .filter(([value]) => present.has(value))
    .map(([value, label]) => ({ value, label }));
}
