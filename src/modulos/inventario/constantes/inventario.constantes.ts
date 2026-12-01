export interface InventoryColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
}

export const INVENTORY_COLUMNS: InventoryColumn[] = [
  { key: 'codigo_unico', label: 'CÓDIGO', sortable: true, width: '15%' },
  { key: 'category', label: 'CATEGORÍA', sortable: true, width: '25%' },
  { key: 'subcategory', label: 'SUBCATEGORÍA', sortable: true, width: '25%' },
  { key: 'brand', label: 'MARCA', sortable: true, width: '15%' },
  { key: 'model', label: 'MODELO', sortable: true, width: '20%' },
  { key: 'serial_number', label: 'SERIE', sortable: true, width: '20%' },
  { key: 'location', label: 'SEDE', sortable: true, width: '25%' },
  { key: 'area', label: 'ÁREA', sortable: true, width: '20%' },
  { key: 'status', label: 'ESTADO', sortable: true, width: '15%' },
  { key: 'fecha_adquisicion', label: 'FECHA ADQUISICIÓN', sortable: true, width: '20%' },
];

export const STATUS_MAP: Record<string, { label: string, color: string }> = {
  // Legacy
  Operativo: { label: 'Operativo', color: 'emerald' },
  Inoperativo: { label: 'Inoperativo', color: 'slate' },
  'En Reparación': { label: 'En Reparación', color: 'amber' },
  Baja: { label: 'De Baja', color: 'rose' },
  active: { label: 'Activo', color: 'emerald' },
  inactive: { label: 'Inactivo', color: 'slate' },
  maintenance: { label: 'Mantenimiento', color: 'amber' },
  extracted: { label: 'Extraído', color: 'rose' },
  // Nuevos Estados Operativos
  disponible: { label: 'Disponible', color: 'emerald' },
  en_uso: { label: 'En Uso', color: 'blue' },
  en_mantenimiento: { label: 'En Mantenimiento', color: 'amber' },
  en_almacen: { label: 'En Almacén', color: 'violet' },
  de_baja: { label: 'De Baja', color: 'slate' },
  perdido: { label: 'Perdido', color: 'red' },
};

export const ESTADOS_OPERATIVOS = [
  { value: 'disponible', label: 'Disponible', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'en_uso', label: 'En Uso', color: 'blue', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'en_mantenimiento', label: 'En Mantenimiento', color: 'amber', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'en_almacen', label: 'En Almacén', color: 'violet', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'de_baja', label: 'De Baja', color: 'slate', bg: 'bg-slate-100 text-slate-700 border-slate-200' },
  { value: 'perdido', label: 'Perdido', color: 'red', bg: 'bg-red-50 text-red-700 border-red-200' },
] as const;

export const CONDICIONES_FISICAS = [
  { value: 'excelente', label: 'Excelente', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'bueno', label: 'Bueno', color: 'teal', bg: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'regular', label: 'Regular', color: 'amber', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'dañado', label: 'Dañado', color: 'orange', bg: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'irrecuperable', label: 'Irrecuperable', color: 'rose', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
] as const;

export const getEstadoOperativoConfig = (estado?: string | null) => {
  const norm = (estado || '').toLowerCase().trim();
  if (norm === 'en_uso' || norm === 'en uso' || norm === 'operativo' || norm === 'active') {
    return { value: 'en_uso', label: 'En Uso', color: 'blue', bg: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  if (norm === 'en_mantenimiento' || norm === 'en mantenimiento' || norm === 'en reparación' || norm === 'maintenance') {
    return { value: 'en_mantenimiento', label: 'En Mantenimiento', color: 'amber', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  if (norm === 'en_almacen' || norm === 'en almacén' || norm === 'almacen') {
    return { value: 'en_almacen', label: 'En Almacén', color: 'violet', bg: 'bg-purple-50 text-purple-700 border-purple-200' };
  }
  if (norm === 'de_baja' || norm === 'de baja' || norm === 'baja') {
    return { value: 'de_baja', label: 'De Baja', color: 'slate', bg: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  if (norm === 'perdido') {
    return { value: 'perdido', label: 'Perdido', color: 'red', bg: 'bg-red-50 text-red-700 border-red-200' };
  }
  return { value: 'disponible', label: 'Disponible', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
};

export const getCondicionFisicaConfig = (condicion?: string | null) => {
  const norm = (condicion || '').toLowerCase().trim();
  if (norm === 'excelente' || norm === 'nuevo') {
    return { value: 'excelente', label: 'Excelente', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (norm === 'bueno') {
    return { value: 'bueno', label: 'Bueno', color: 'teal', bg: 'bg-teal-50 text-teal-700 border-teal-200' };
  }
  if (norm === 'regular') {
    return { value: 'regular', label: 'Regular', color: 'amber', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  if (norm === 'dañado' || norm === 'malo') {
    return { value: 'dañado', label: 'Dañado', color: 'orange', bg: 'bg-orange-50 text-orange-700 border-orange-200' };
  }
  if (norm === 'irrecuperable') {
    return { value: 'irrecuperable', label: 'Irrecuperable', color: 'rose', bg: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  return { value: 'bueno', label: 'Bueno', color: 'teal', bg: 'bg-teal-50 text-teal-700 border-teal-200' };
};

export const PATH_CATEGORY_MAP: Record<string, string> = {
  'tecnologia': 'Tecnología',
  'seguridad-control': 'Seguridad y Control',
  'equipos-operativos': 'Equipos de Línea',
  'mobiliario': 'Mobiliario',
  'utiles-suministros': 'Útiles y Suministros',
  'flota-vehicular': 'Flota Vehicular',
  'infraestructura-ti': 'Infraestructura TI',
  'herramientas-equipos': 'Herramientas y Equipos',
  'instalaciones': 'Instalaciones',
  'disco-extraido': 'EXTRAIDO',
};

export const SUBCATEGORY_SLUG_MAP: Record<string, string[]> = {
  'cpu': ['Computadoras (CPU)'],
  'monitores': ['Monitores'],
  'laptops': ['Laptops'],
  'perifericos': ['Teclados', 'Mouse'],
  'impresoras': ['Impresoras', 'Impresoras multifuncionales'],
  'redes': ['Redes (router y DVR)'],
  'lector': ['Biométricos'],
  'huella': ['Control de huella'],
  'diagnostico': ['Diagnóstico general'],
  'clinicos': ['Equipos clínicos'],
  'laboratorio': ['Laboratorio - Equipos de análisis', 'Laboratorio - Equipos de esterilización', 'Laboratorio - Equipos de muestras', 'Laboratorio - Equipos ópticos'],
  'evaluacion': ['Evaluación Técnica - Equipos de evaluación visual', 'Evaluación Técnica - Equipos de evaluación auditiva', 'Evaluación Técnica - Equipos psicotécnicos', 'Evaluación Técnica - Equipos de simulación o pruebas'],
  'oficina': ['Escritorios', 'Mesas', 'Sillas', 'Estantes', 'Armarios', 'Muebles de archivo', 'Módulos', 'Biombos'],
  'infraestructura': ['Infraestructura - Refrigeración', 'Infraestructura - Lavaderos', 'Infraestructura - Instalaciones de agua', 'Infraestructura - Dispensadores', 'Infraestructura - Ventilación', 'Infraestructura - Instalaciones del local'],
};
