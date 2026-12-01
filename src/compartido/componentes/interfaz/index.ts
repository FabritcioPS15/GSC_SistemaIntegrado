/**
 * Librería de componentes de UI compartidos.
 * Importa desde aquí para garantizar consistencia en toda la aplicación.
 *
 * Ejemplo:
 *   import { ActionToolbar, FilterSelect, LoadingSpinner } from '.';
 */

export { default as ActionToolbar } from './BarraHerramientasAcciones';
export { default as ActionsDropdown } from './MenuDesplegableAcciones';
export type { ActionsDropdownProps, ExtraAction, SelectionModeConfig } from './MenuDesplegableAcciones';
export { default as Breadcrumbs } from './MigasPan';
export { default as DateRangeFilter } from './FiltroRangoFechas';
export type { DateRange } from './FiltroRangoFechas';
export { default as DetailModal } from './ModalDetalle';
export { default as EmptyState } from './EstadoVacio';
export { default as ExportButtons } from './BotonesExportacion';
export * from './Tabla';
export { default as FilterBar } from './BarraFiltros';
export { default as FilterSelect } from './SelectorFiltro';
export { default as Loader } from './Cargador';
export { default as LoadingSpinner } from './IndicadorCarga';
export { default as ModalOverlay } from './CapaModal';
export { default as Pagination } from './Paginacion';
export { default as PrimaryButton } from './BotonPrincipal';
export { default as RowActions } from './AccionesFila';
export { default as SearchBar } from './BarraBusqueda';
export { default as SortableTableHeader } from './EncabezadoTablaOrdenable';
export { default as StatusBadge } from './InsigniaEstado';
export { default as ViewToggle } from './AlternadorVista';

// Re-exports nombrados de DetailModal
export {
  DetailModalHeader,
  DetailModalBody,
  StandardModalFooter,
  DetailModalGrid,
  DetailModalSection,
  DetailModalCard,
  DetailModalRow,
} from './ModalDetalle';
