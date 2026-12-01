// ============================================================
// Configuración de Filtros Avanzados para Inventario
// ============================================================

import { Filter, SlidersHorizontal } from 'lucide-react';
import { BusinessType, AssetStatus } from '../../../compartido/tipos/inventario.tipos.ts';

/**
 * Definición de filtros avanzados para el módulo de inventario.
 * Incluye: búsqueda multi-campo, estados, rubros, categorías, etc.
 */

export interface InventoryFilterDef {
  key: string;
  placeholder: string;
  icon?: any;
  multiple?: boolean;
  options: any[] | ((values: Record<string, any>) => any[]);
}

/**
 * Definición de estados disponibles para activos
 */
export const STATUS_OPTIONS: { value: AssetStatus; label: string }[] = [
  { value: 'active', label: 'Activo' },
  { value: 'inactive', label: 'Inactivo' },
  { value: 'maintenance', label: 'En Mantenimiento' },
  { value: 'extracted', label: 'Extraído' },
  { value: 'lost', label: 'Perdido' },
  { value: 'damaged', label: 'Dañado' },
];

/**
 * Definición de rubros (business types) con etiquetas legibles
 */
export const BUSINESS_TYPE_OPTIONS: { value: BusinessType; label: string }[] = [
  { value: 'revisiones_tecnicas', label: 'Revisiones Técnicas' },
  { value: 'polclinico', label: 'Policlínico' },
  { value: 'escuela_conductores', label: 'Escuela de Conductores' },
  { value: 'oficinas_administrativas', label: 'Oficinas Administrativas' },
  { value: 'circuito_de_manejo', label: 'Circuito de Manejo' },
  { value: 'almacen_general', label: 'Almacén General' },
];

/**
 * Definición completa de filtros para BarraFiltros
 */
export const INVENTORY_FILTERS: InventoryFilterDef[] = [
  // Filtro por estado del activo
  {
    key: 'status',
    placeholder: 'Todos los estados',
    icon: SlidersHorizontal,
    multiple: true,
    options: STATUS_OPTIONS,
  },

  // Filtro por rubro/sede
  {
    key: 'business_type',
    placeholder: 'Todos los rubros',
    icon: Filter,
    multiple: true,
    options: BUSINESS_TYPE_OPTIONS,
  },

  // Filtro por categoría (opcional - viene de props)
  {
    key: 'category_id',
    placeholder: 'Todas las categorías',
    icon: SlidersHorizontal,
    multiple: false,
    options: [], // Se llena dinámicamente desde useInventory
  },

  // Filtro por subcategoría (opcional - viene de props)
  {
    key: 'subcategory_id',
    placeholder: 'Todas las subcategorías',
    icon: SlidersHorizontal,
    multiple: false,
    options: [], // Se llena dinámicamente desde useInventory
  },
];

/**
 * Función para obtener etiquetas de estados legibles
 */
export const STATUS_LABELS: Record<AssetStatus, string> = {
  active: 'Activo',
  inactive: 'Inactivo',
  maintenance: 'En Mantenimiento',
  extracted: 'Extraído',
  lost: 'Perdido',
  damaged: 'Dañado',
};

/**
 * Función para obtener etiquetas de rubros legibles
 */
export const BUSINESS_TYPE_LABELS_MAP: Record<BusinessType, string> = {
  revisiones_tecnicas: 'Revisiones Técnicas',
  polclinico: 'Policlínico',
  escuela_conductores: 'Escuela de Conductores',
  oficinas_administrativas: 'Oficinas Administrativas',
  circuito_de_manejo: 'Circuito de Manejo',
  almacen_general: 'Almacén General',
};

/**
 * Ejemplo de uso en PaginaInventario.tsx:
 * 
 * import { INVENTORY_FILTERS, STATUS_LABELS } from './constantes/filtrosAvanzados';
 * 
 * // En el componente principal:
 * <FilterBar
 *   filters={INVENTORY_FILTERS}
 *   values={{
 *     status: filterStatus,
 *     business_type: filterRubro,
 *     category_id: filterCategory || '',
 *     subcategory_id: subcategoryFilter || '',
 *   }}
 *   onChange={(key, value) => {
 *     if (key === 'status') setFilterStatus(value as string[]);
 *     else if (key === 'business_type') setFilterRubro(value as string[]);
 *     else if (key === 'category_id') setFilterCategory(value || '');
 *     else if (key === 'subcategory_id') setSubcategoryFilter(value || '');
 *   }}
 *   onClearAll={() => {
 *     setFilterStatus([]);
 *     setFilterRubro([]);
 *     setFilterCategory('');
 *     setSubcategoryFilter('');
 *   }}
 * />
 */

/**
 * Ejemplo de uso con búsqueda mejorada:
 * 
 * import SearchBar from './componentes/interfaz/BarraBusqueda';
 * 
 * <SearchBar
 *   placeholder="Buscar activos por nombre, código, marca..."
 *   value={searchTerm}
 *   onChange={setSearchTerm}
 *   onClear={() => setSearchTerm('')}
 *   recentSearches={[...recentSearchHistory]} // Historial de búsquedas
 *   onSelectRecent={(term) => setSearchTerm(term)}
 * />
 */

/**
 * Mejoras implementadas:
 * 
 * 1. ✅ Búsqueda multi-campo (nombre, código, marca, modelo)
 * 2. ✅ Sugerencias tipo autocomplete al escribir
 * 3. ✅ Historial de búsquedas recientes con acceso rápido
 * 4. ✅ Filtros avanzados con estados y rubros
 * 5. ✅ Indicador visual de filtros activos
 * 6. ✅ Botón toggle para colapsar/expandir filtros
 * 7. ✅ Atajo de teclado ⌘K / Ctrl+K para buscar rápido
 */

export default INVENTORY_FILTERS;
