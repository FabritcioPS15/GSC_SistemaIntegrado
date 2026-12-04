/**
 * Servicio central de Supabase.
 * Exporta el cliente `supabase` y TODOS los tipos (compartidos) del sistema.
 *
 * ⚠️ REGLA: Cualquier tabla nueva de Supabase debe tener su tipo aquí.
 * ⚠️ REGLA: No pongas interfaces específicas de un módulo aquí (ponlas en su
 *            propio archivo .types.ts dentro del módulo).
 *
 * @see src/shared/types/ — tipos cross-module adicionales
 */

import { createClient } from '@supabase/supabase-js';
import { createAuditedFetch } from './auditoriaSistema';



// Messaging System Types

export type Conversation = {

  id: string;

  created_at: string;

  updated_at: string;

};



export type ConversationParticipant = {

  id: string;

  conversation_id: string;

  user_id: string;

  last_read_at?: string;

  created_at: string;

};



export type Message = {

  id: string;

  conversation_id: string;

  sender_id: string;

  content: string;

  created_at: string;

  read_at?: string;

};



const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;



// Debug: verificar variables de entorno



if (!supabaseUrl || !supabaseAnonKey) {

  console.error('❌ Variables de entorno de Supabase faltantes');

  console.error('VITE_SUPABASE_URL:', supabaseUrl);

  console.error('VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? 'Presente' : 'Faltante');

}



// Auditoría automática de escrituras: desactivada por defecto para reducir
// el volumen de requests y el crecimiento de la tabla audit_logs.
// Activar con VITE_AUDIT_ENABLED=true en el archivo .env si se requiere.
const AUDIT_ENABLED = import.meta.env.VITE_AUDIT_ENABLED === 'true';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: AUDIT_ENABLED ? createAuditedFetch(supabaseUrl, supabaseAnonKey) : fetch,
  },
});



export type Company = {
  id: string;
  name: string;
  business_type: 'revisiones_tecnicas' | 'policlinico' | 'escuela_conductores' | 'oficinas_administrativas';
  ruc?: string;
  address?: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Location = {

  id: string;

  name: string;

  type: 'revision' | 'policlinico' | 'escuela_conductores' | 'central' | 'circuito';

  address?: string;

  notes?: string;

  created_at: string;

  updated_at: string;

  region?: 'lima' | 'provincia';

  checklist_url?: string;

  history_url?: string;

  company_id?: string;
  is_active?: boolean;
  has_checklist?: boolean;

  business_type?: 'revisiones_tecnicas' | 'polclinico' | 'escuela_conductores' | 'oficinas_administrativas' | 'circuito_de_manejo';

  companies?: { id: string; name: string } | null;

};

/**
 * Observación de checklist ingestada desde Google Sheets.
 *
 * La escribe la Edge Function `checklist-ingest` (service role) cuando el
 * Apps Script "Sistema Centralizado Multisede - ESCON" exporta el checklist.
 * Solo se generan filas para las secciones que TIENEN comentario escrito:
 * las secciones en blanco no llegan a existir en la tabla.
 *
 * `sede` es texto plano y no FK a locations.id a propósito: los nombres de
 * sede del Excel ("ESCON MBS ATE") no tienen por qué coincidir 1:1 con los
 * registros de locations, y un FK las rechazaría.
 */
export type ChecklistObservacion = {

  id: string;

  sede: string;

  /**
   * Sede real en `locations`, resuelta por la Edge Function a partir del
   * nombre de la hoja. NULL cuando no hubo coincidencia: la fila se sigue
   * guardando (para que gerencia vea el dato) pero solo gerencia la ve.
   * El filtro por permisos de la app usa ESTE campo, no `sede`.
   */
  location_id: string | null;

  /** ISO date: 'YYYY-MM-DD' */
  fecha: string;

  /** 'PERSONAL' | 'EQUIPOS' — bloque del checklist del que salió la fila */
  bloque: string;

  seccion: string;

  comentario: string;

   origen: string;

   /**
    * Soft-delete. La columna sigue existiendo pero la interfaz ya no la usa:
    * el listado muestra todo junto y el borrado es definitivo.
    */
   archivado: boolean;

   created_at: string;

   updated_at: string;

};



export type Category = {

  id: string;

  name: string;

  slug?: string;

  description?: string;

  created_at: string;

  updated_at: string;

};



export type Subcategory = {

  id: string;

  category_id: string;

  name: string;

  slug?: string;

  description?: string;

  created_at: string;

  updated_at: string;

};



export type Area = {

  id: string;

  name: string;

  location_id: string;

  description?: string;

  created_at: string;

  updated_at: string;

};



export type InventoryMovement = {

  id: string;

  asset_id: string;

  type: 'entry' | 'exit' | 'transfer' | 'maintenance' | 'adjustment';

  origin_location_id?: string;

  origin_area_id?: string;

  destination_location_id?: string;

  destination_area_id?: string;

  quantity: number;

  reason?: string;

  performed_by?: string;

  movement_date: string;

  created_at: string;

};



export type AssetType = {

  id: string;

  name: string;

  created_at: string;

};



export type Asset = {

  id: string;

  asset_type_id: string;

  company_id?: string;

  category_id?: string;

  subcategory_id?: string;

  location_id?: string;

  area_id?: string;

  codigo_unico?: string;

  brand?: string;

  model?: string;

  serial_number?: string;

  anydesk_id?: string;

  ip_address?: string;

  phone_number?: string;

  camera_url?: string;

  camera_username?: string;

  camera_password?: string;

  capacity?: string;

  status: 'active' | 'inactive' | 'maintenance' | 'extracted';

  notes?: string;

  image_url?: string;

  created_at: string;

  updated_at: string;



  // Campos adicionales para maquinarias

  item?: string;

  descripcion?: string;

  unidad_medida?: string;

  cantidad?: number;

  condicion?: string;

  color?: string;

  gama?: string;

  fecha_adquisicion?: string;

  valor_estimado?: number;

  estado_uso?: string;



  // Technical fields (generic)

  operating_system?: string;

  processor?: string;

  ram?: string;

  bios_mode?: string;

  mac_address?: string;

  

  // Electrical/Network

  potencia_w?: number;

  estabilizador_w?: number;

  voltage_v?: number;

  frecuencia_hz?: number;

  velocidad_internet?: string;

  tipo_conector?: string;

  

  marca_motor?: string;

  brillo_lumens?: number;

  

  area?: string;

  placa?: string;



  // Campos adicionales para Cámaras

  name?: string;

  url?: string;

  username?: string;

  password?: string;

  port?: string;

  access_type?: 'url' | 'ivms' | 'esviz';

  auth_code?: string;



  // Campos adicionales para Celulares

  imei?: string;

  operator?: string;

  data_plan?: string;

  physical_condition?: string;

  sistema_operativo?: string;

  version_so?: string;

  almacenamiento?: string;

  bateria_estado?: string;

  accesorios?: string;



  // Campos adicionales para Impresoras/Escáneres

  tipo_impresion?: string;

  tecnologia_impresion?: string;

  velocidad_impresion?: string;

  resolucion?: string;



  // Campos adicionales para Monitores/Proyectores

  tamaño_pantalla?: string;

  resolucion_pantalla?: string;

  tipo_conexion?: string;
  luminosidad?: string;

  // Nuevos campos config-driven (Dinámicos)
  campos_especificos?: any;
  tipo_activo?: string;
  responsable_asignado?: string;
  proveedor?: string;
  garantia_hasta?: string;
  area_ubicacion?: string;

  // Campos de renovación integral
  nombre?: string;
  codigo_patrimonial?: string;
  galeria_imagenes?: string[];
  ubicacion_especifica?: string;
  costo_adquisicion?: number;
  estado_operativo?: EstadoOperativoActivo;
  condicion_fisica?: CondicionFisicaActivo;
  responsable_usuario_id?: string;
  garantia_vencimiento?: string;
  qr_code_data?: string;
};

export type EstadoOperativoActivo =
  | 'disponible'
  | 'en_uso'
  | 'en_mantenimiento'
  | 'en_almacen'
  | 'de_baja'
  | 'perdido';

export type CondicionFisicaActivo =
  | 'excelente'
  | 'bueno'
  | 'regular'
  | 'dañado'
  | 'irrecuperable';

export type User = {
  id: string;
  full_name: string;
  email?: string;
  username?: string;
  role?: string;
  location_id?: string;
  phone?: string;
  status?: 'active' | 'inactive';
  notes?: string;
  permissions?: string[];
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
};

export type AssetAssignment = {
  id: string;
  asset_id: string;
  user_id?: string;
  assigned_by?: string;
  location_id?: string;
  area_id?: string;
  assigned_at: string;
  returned_at?: string;
  returned_to?: string;
  acta_url?: string;
  condicion_entrega?: string;
  condicion_devolucion?: string;
  notes?: string;
  status: 'activa' | 'devuelta' | 'transferida';
  created_at: string;
  updated_at: string;
  users?: User;
  assigned_by_user?: User;
  locations?: Location;
  areas?: Area;
};

export type AssetTransfer = {
  id: string;
  asset_id: string;
  origin_location_id?: string;
  origin_area_id?: string;
  destination_location_id?: string;
  destination_area_id?: string;
  transferred_by?: string;
  received_by?: string;
  transfer_date: string;
  motivo: string;
  guia_remision?: string;
  acta_transferencia_url?: string;
  status: 'solicitada' | 'en_transito' | 'completada' | 'rechazada';
  created_at: string;
  updated_at: string;
  origin_location?: Location;
  destination_location?: Location;
  transferred_by_user?: User;
  received_by_user?: User;
};

export type AssetDocument = {
  id: string;
  asset_id: string;
  tipo_documento: 'factura' | 'garantia' | 'manual' | 'acta_entrega' | 'acta_transferencia' | 'informe_tecnico' | 'fotografia' | 'otro';
  titulo: string;
  archivo_url: string;
  archivo_tamano?: number;
  archivo_tipo?: string;
  subido_por?: string;
  created_at: string;
  updated_at: string;
  users?: User;
};

export type AssetWithDetails = Asset & {
  asset_types?: AssetType;
  categories?: Category;
  subcategories?: Subcategory;
  locations?: Location;
  areas?: Area;
  users?: User;
  assignments?: AssetAssignment[];
};

export type InventoryAuditCampaign = {
  id: string;
  codigo: string;
  titulo: string;
  location_id?: string;
  responsable_id?: string;
  responsable_nombre?: string;
  estado: 'planificada' | 'en_progreso' | 'finalizada' | 'cancelada';
  total_esperados: number;
  total_encontrados: number;
  total_no_encontrados: number;
  total_diferencias: number;
  total_sobrantes: number;
  fecha_inicio: string;
  fecha_cierre?: string;
  observaciones?: string;
  created_at: string;
  updated_at: string;
  locations?: Location;
  users?: User;
};

export type InventoryAuditItem = {
  id: string;
  audit_id: string;
  asset_id?: string;
  codigo_escaneado: string;
  estado_hallazgo: 'conforme' | 'diferencia_ubicacion' | 'diferencia_responsable' | 'no_encontrado' | 'sobrante_no_registrado';
  condicion_verificada?: string;
  sede_esperada_id?: string;
  sede_encontrada_id?: string;
  responsable_esperado?: string;
  responsable_encontrado?: string;
  observaciones?: string;
  foto_evidencia_url?: string;
  escaneado_por?: string;
  escaneado_at: string;
  assets?: Asset;
  sede_esperada?: Location;
  sede_encontrada?: Location;
  users?: User;
};

// ==============================================================================
// TIPOS: MÓDULO DE STOCK Y ALMACENES
// ==============================================================================

export type Warehouse = {
  id: string;
  nombre: string;
  codigo?: string;
  location_id?: string;
  ubicacion_especifica?: string;
  responsable?: string;
  descripcion?: string;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
  locations?: Location;
};

export type StockItem = {
  id: string;
  codigo_interno: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  marca?: string;
  modelo?: string;
  unidad_medida: string;
  stock_actual: number;
  stock_minimo: number;
  warehouse_id?: string;
  ubicacion_estante?: string;
  proveedor?: string;
  precio_referencial?: number;
  imagen_url?: string;
  observaciones?: string;
  created_at?: string;
  updated_at?: string;
  warehouses?: Warehouse;
};

export type StockMovementType = 'entrada' | 'salida' | 'ajuste' | 'transferencia';

export type StockMovement = {
  id: string;
  item_id: string;
  warehouse_id?: string;
  movement_type: StockMovementType;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  target_warehouse_id?: string;
  performed_by?: string;
  performed_by_name?: string;
  motivo: string;
  documento_referencia?: string;
  movement_date: string;
  created_at?: string;
  stock_items?: StockItem;
  warehouses?: Warehouse;
  target_warehouse?: Warehouse;
  users?: User;
};



export type CameraDisk = {

  id: string;

  camera_id: string;

  disk_number: number;

  total_capacity_gb: number;

  remaining_capacity_gb: number;

  used_space_gb: number;

  disk_type: 'HDD' | 'SSD' | 'NVMe' | 'Other';

  status: 'active' | 'full' | 'error' | 'maintenance' | 'extracted';

  brand?: string;

  serial_number?: string;

  stored_from?: string;

  stored_to?: string;

  notes?: string;

  created_at: string;

  updated_at: string;

};



export type StoredDisk = {

  id: string;

  camera_id?: string;

  disk_number?: number;

  brand?: string;

  serial_number?: string;

  disk_type?: string;

  total_capacity_gb: number;

  used_space_gb: number;

  remaining_capacity_gb: number;

  stored_from?: string;

  stored_to?: string;

  notes?: string;

  created_at: string;

  updated_at: string;

};



export type Camera = {

  id: string;

  name: string;

  location_id?: string;

  url: string;

  username?: string;

  password?: string;

  ip_address?: string;

  port?: string;

  brand?: string;

  model?: string;

  status: 'active' | 'inactive' | 'maintenance';

  notes?: string;

  recording_start_date?: string; // Nuevo campo

  access_type?: 'url' | 'ivms' | 'esviz'; // Tipo de acceso

  auth_code?: string; // Código de autenticación para IVMS y ESVIZ

  display_count?: number;

  created_at: string;

  updated_at: string;

  locations?: Location;

  camera_disks?: CameraDisk[];

};



export type WindowsCredential = {

  username: string;

  password?: string;

  description?: string;

};



export type Server = {

  id: string;

  name: string;

  location_id?: string;

  ip_address?: string;

  anydesk_id?: string;

  anydesk_password?: string;

  username?: string; // Mantener por compatibilidad o como usuario principal

  password?: string; // Mantener por compatibilidad o como contraseña principal

  backup_scanner_password?: string;

  windows_credentials?: WindowsCredential[];

  notes?: string;

  created_at: string;

  updated_at: string;

  locations?: Location;

};



export type SutranVisit = {

  id: string;

  visit_date: string;

  inspector_name: string;

  inspector_email?: string;

  inspector_phone?: string;

  location_id?: string;

  location_name: string;

  visit_type: 'programada' | 'no_programada' | 'de_gabinete';

  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';

  observations?: string;

  findings?: string;

  recommendations?: string;

  documents: string[];

  evidence_url?: string;

  estimated_duration?: string;

  estimated_cost?: number;

  created_by?: string;

  created_at: string;

  updated_at: string;

  locations?: Location;

};



export type SutranLetter = {

  id: string;

  letter_number: string;

  issue_date: string;

  subject: string;

  recipient?: string | null;

  content: string;

  created_by?: string | null;

  created_at: string;

  updated_at: string;

};



export type SutranInspectionPresentation = {

  id: string;

  visit_id: string;

  letter_id?: string | null;

  presentation_date: string;

  description: string;

  notes?: string | null;

  created_by?: string | null;

  created_at: string;

  updated_at: string;

  visit?: Pick<SutranVisit, 'id' | 'visit_date' | 'location_name' | 'inspector_name'> | null;

  letter?: Pick<SutranLetter, 'id' | 'letter_number' | 'subject'> | null;

};



export type BranchAudit = {

  id: string;

  location_id: string;

  auditor_name: string;

  administrator_name?: string;

  audit_date: string;

  status: 'excellent' | 'good' | 'regular' | 'critical';

  score: number;

  responses?: any;

  observations?: string;

  created_at: string;

  updated_at: string;

  locations?: Location;

};



export type VehicleType = {

  id: string;

  placa: string;

  marca: string;

  modelo: string;

  año: number;

  estado: 'activa' | 'inactiva' | 'en_proceso';

  ubicacion_actual: string;

  imagen_url?: string;

  fecha_ultimo_mantenimiento: string;

  notas: string;

  citv_emision?: string;

  citv_vencimiento?: string;

  soat_emision?: string;

  soat_vencimiento?: string;

  poliza_emision?: string;

  poliza_vencimiento?: string;

  contrato_alquiler_emision?: string;

  contrato_alquiler_vencimiento?: string;

  color?: string;

  image_position?: string;

  categoria?: string;

  created_at?: string;

  updated_at?: string;

};



// Re-exportar tipos y funciones de relaciones

export * from './relaciones';

export * from './sincronizacion';

