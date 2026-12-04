import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Package, 
  ArrowLeft, 
  Tag, 
  Copy, 
  Check, 
  Printer, 
  Edit3, 
  Building2, 
  MapPin, 
  User, 
  ShieldCheck, 
  FileText, 
  Wrench, 
  History, 
  Users, 
  Cpu, 
  Plus, 
  AlertCircle, 
  Download, 
  Image as ImageIcon,
  DollarSign,
  ArrowRightLeft,
  Info,
  Maximize2,
  X
} from 'lucide-react';
import { supabase, AssetWithDetails, AssetAssignment, AssetTransfer, AssetDocument } from '../../../compartido/servicios/supabase';
import { getEstadoOperativoConfig, getCondicionFisicaConfig } from '../constantes/inventario.constantes.ts';
import { imprimirEtiquetaActivo, generarQRDataUrl, generarUrlEscaneoActivo, obtenerImagenBase64 } from '../../../compartido/utilidades/utilidadesQR';
import { generarActaEntregaPDF, generarActaTransferenciaPDF } from '../../../compartido/utilidades/utilidadesActasPDF';
import LoadingSpinner from '../../../compartido/componentes/interfaz/IndicadorCarga';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  TableCellPrimary,
  TableCellSecondary,
  TableCellBadge,
} from '../../../compartido/componentes/interfaz/Tabla';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useAllowedLocations } from '../../../compartido/ganchos/useSedesPermitidas';
import AssetForm from '../formularios/FormularioActivo';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type TabType = 'general' | 'tecnica' | 'asignaciones' | 'historial' | 'mantenimiento' | 'documentos';

export default function PaginaFichaActivo() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success: notifySuccess, error: notifyError } = useNotify();
  const allowedLocations = useAllowedLocations();

  const [asset, setAsset] = useState<AssetWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [qrUrlLarge, setQrUrlLarge] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);

  // Datos satélite de las pestañas
  const [assignments, setAssignments] = useState<AssetAssignment[]>([]);
  const [transfers, setTransfers] = useState<AssetTransfer[]>([]);
  const [documents, setDocuments] = useState<AssetDocument[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Estados para modales rápidos dentro de la ficha
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allLocations, setAllLocations] = useState<any[]>([]);
  const [allAreas, setAllAreas] = useState<any[]>([]);

  // Form states para asignación rápida
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assignCondicion, setAssignCondicion] = useState('Bueno');

  // Form states para transferencia rápida
  const [targetLocationId, setTargetLocationId] = useState('');
  const [targetAreaId, setTargetAreaId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  // Form states para documento rápido
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<string>('otro');
  const [docUrl, setDocUrl] = useState('');

  // Form states para mantenimiento rápido
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintType, setMaintType] = useState<'preventive' | 'corrective'>('preventive');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintTechnician, setMaintTechnician] = useState('');
  const [maintFailureCause, setMaintFailureCause] = useState('');
  const [maintSolution, setMaintSolution] = useState('');
  const [maintCost, setMaintCost] = useState('');
  const [maintScheduledDate, setMaintScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [maintCompletedDate, setMaintCompletedDate] = useState(new Date().toISOString().split('T')[0]);
  const [maintNextDate, setMaintNextDate] = useState('');
  const [maintStatus, setMaintStatus] = useState('completed');

  // Cargar datos principales del activo con tolerancia a esquemas y relaciones
  const fetchAsset = async () => {
    if (!id) return;
    try {
      setLoading(true);

      // Intento 1: Traer activo con joins de locations, areas, categories por ID
      let assetData: any = null;
      try {
        const { data, error } = await supabase
          .from('assets')
          .select('*, locations(id, name), areas(id, name), categories(id, name), subcategories(id, name)')
          .eq('id', id)
          .maybeSingle();
        if (!error && data) {
          assetData = data;
        }
      } catch {}

      // Intento 2: Si no se encontró por ID o falló sintaxis de UUID, buscar por codigo_patrimonial o codigo_unico
      if (!assetData) {
        try {
          const { data: codeData } = await supabase
            .from('assets')
            .select('*, locations(id, name), areas(id, name), categories(id, name), subcategories(id, name)')
            .or(`codigo_patrimonial.eq.${id},codigo_unico.eq.${id}`)
            .maybeSingle();
          if (codeData) {
            assetData = codeData;
          }
        } catch {}
      }

      // Intento 3: Fallback seguro: select directo sin joins por ID o por código
      if (!assetData) {
        let directQuery = supabase.from('assets').select('*');
        // Chequear si parece un UUID
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
        if (isUUID) {
          directQuery = directQuery.eq('id', id);
        } else {
          directQuery = directQuery.or(`codigo_patrimonial.eq.${id},codigo_unico.eq.${id}`);
        }

        const { data: directData, error: directError } = await directQuery.maybeSingle();

        if (directError || !directData) {
          throw directError || new Error('Activo no encontrado');
        }

        assetData = { ...directData };

        // Cargar nombres de ubicación si existen IDs
        if (directData.location_id) {
          const { data: loc } = await supabase.from('locations').select('id, name').eq('id', directData.location_id).maybeSingle();
          if (loc) assetData.locations = loc;
        }
        if (directData.area_id) {
          const { data: ar } = await supabase.from('areas').select('id, name').eq('id', directData.area_id).maybeSingle();
          if (ar) assetData.areas = ar;
        }
        if (directData.category_id) {
          const { data: cat } = await supabase.from('categories').select('id, name').eq('id', directData.category_id).maybeSingle();
          if (cat) assetData.categories = cat;
        }
        if (directData.subcategory_id) {
          const { data: scat } = await supabase.from('subcategories').select('id, name').eq('id', directData.subcategory_id).maybeSingle();
          if (scat) assetData.subcategories = scat;
        }
      }

      // Restricción por sede: un usuario limitado no puede ver activos de otra sede
      if (allowedLocations !== null && assetData.location_id && !allowedLocations.includes(assetData.location_id)) {
        setAsset(null);
        notifyError('Este activo pertenece a una sede fuera de tu alcance');
        setLoading(false);
        return;
      }

      setAsset(assetData as AssetWithDetails);

      const actualId = assetData.id || id;
      generarQRDataUrl(generarUrlEscaneoActivo(assetData as AssetWithDetails), { width: 180, margin: 1, color: { dark: '#002855' } }).then(setQrUrl);
    } catch (err: any) {
      console.error('Error cargando activo:', err);
      notifyError('No se pudo encontrar el activo solicitado');
    } finally {
      setLoading(false);
    }
  };

  // Cargar datos complementarios (con manejo seguro por pestaña)
  const fetchComplementaryData = async () => {
    if (!id) return;

    // 1. Asignaciones
    try {
      const { data: assignData, error } = await supabase
        .from('asset_assignments')
        .select('*, users:user_id(id, full_name, username), locations(name), areas(name)')
        .eq('asset_id', id)
        .order('assigned_at', { ascending: false });
      if (!error && assignData) setAssignments(assignData as AssetAssignment[]);
    } catch (e) {
      console.warn('Tabla asset_assignments no disponible aún:', e);
    }

    // 2. Transferencias
    try {
      const { data: transData, error } = await supabase
        .from('asset_transfers')
        .select('*, origin_location:origin_location_id(name), destination_location:destination_location_id(name)')
        .eq('asset_id', id)
        .order('transfer_date', { ascending: false });
      if (!error && transData) setTransfers(transData as AssetTransfer[]);
    } catch (e) {
      console.warn('Tabla asset_transfers no disponible aún:', e);
    }

    // 3. Documentos
    try {
      const { data: docData, error } = await supabase
        .from('asset_documents')
        .select('*')
        .eq('asset_id', id)
        .order('created_at', { ascending: false });
      if (!error && docData) setDocuments(docData as AssetDocument[]);
    } catch (e) {
      console.warn('Tabla asset_documents no disponible aún:', e);
    }

    // 4. Mantenimientos
    try {
      const { data: maintData, error } = await supabase
        .from('maintenance_records')
        .select('*')
        .eq('asset_id', id)
        .order('scheduled_date', { ascending: false });
      if (!error && maintData) setMaintenanceRecords(maintData);
    } catch (e) {
      console.warn('Error leyendo maintenance_records:', e);
    }

    // 5. Historial en audit_logs
    try {
      const { data: logsData, error } = await supabase
        .from('audit_logs')
        .select('*, users:user_id(full_name, username)')
        .eq('record_id', id)
        .order('created_at', { ascending: false });
      if (!error && logsData) setAuditLogs(logsData);
    } catch (e) {
      console.warn('Error leyendo audit_logs:', e);
    }
  };

  // Cargar usuarios y sedes para los modales de asignación y transferencia
  const loadSelectorsData = async () => {
    let locsQuery = supabase.from('locations').select('id, name').order('name');
    let arsQuery = supabase.from('areas').select('id, name, location_id').order('name');
    if (allowedLocations !== null) {
      if (allowedLocations.length === 0) {
        setAllUsers([]);
        setAllLocations([]);
        setAllAreas([]);
        return;
      }
      locsQuery = locsQuery.in('id', allowedLocations);
      arsQuery = arsQuery.in('location_id', allowedLocations);
    }
    const [{ data: users }, { data: locs }, { data: ars }] = await Promise.all([
      supabase.from('users').select('id, full_name, username').order('full_name'),
      locsQuery,
      arsQuery,
    ]);
    if (users) setAllUsers(users);
    if (locs) setAllLocations(locs);
    if (ars) setAllAreas(ars);
  };

  useEffect(() => {
    fetchAsset();
    fetchComplementaryData();
    loadSelectorsData();
  }, [id]);

  if (loading) {
    return <LoadingSpinner minHeight="70vh" size={64} label="Cargando ficha del activo..." />;
  }

  if (!asset) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Activo no encontrado</h2>
        <p className="text-sm text-slate-500 mb-6">El activo con el ID especificado no existe o ha sido retirado del sistema.</p>
        <Link
          to="/inventory"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#002855] text-white rounded-xl text-sm font-medium hover:bg-blue-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Volver al inventario general
        </Link>
      </div>
    );
  }

  const codigo = asset.codigo_patrimonial || asset.codigo_unico || 'S/C';
  const nombre = asset.nombre || asset.item || asset.descripcion || `${asset.brand || ''} ${asset.model || ''}`.trim() || 'Activo Empresarial';
  const categoria = asset.categories?.name || asset.tipo_activo || 'General';
  const subcategoria = asset.subcategories?.name || 'General';
  const sede = asset.locations?.name || 'Sede Principal';
  const area = asset.areas?.name || asset.area || 'Área General';
  const ubicacion = asset.ubicacion_especifica || asset.area_ubicacion || 'No especificada';
  const responsable = asset.responsable_asignado || 'Sin custodio asignado';
  const marca = asset.brand || 'No especificada';
  const modelo = asset.model || 'No especificado';
  const serie = asset.serial_number || 'S/N';
  const fotoPrincipal = asset.image_url || (asset.galeria_imagenes && asset.galeria_imagenes[0]);

  const estadoOp = getEstadoOperativoConfig(asset.estado_operativo || asset.estado_uso);
  const condFis = getCondicionFisicaConfig(asset.condicion_fisica || asset.condicion);

  const hasTechSpecs = Boolean(
    asset.processor ||
    asset.ram ||
    asset.almacenamiento ||
    asset.capacity ||
    asset.operating_system ||
    asset.sistema_operativo ||
    asset.ip_address ||
    asset.mac_address ||
    asset.anydesk_id ||
    asset.tipo_impresion ||
    asset.tecnologia_impresion ||
    asset.resolucion ||
    asset.potencia_w ||
    asset.voltage_v ||
    asset.imei ||
    asset.operator ||
    (asset.campos_especificos && Object.keys(asset.campos_especificos).length > 0)
  );

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleOpenQrModal = async () => {
    setShowQrModal(true);
    if (!qrUrlLarge && asset) {
      const large = await generarQRDataUrl(generarUrlEscaneoActivo(asset), { width: 520, margin: 2, color: { dark: '#002855' } });
      setQrUrlLarge(large);
    }
  };

  const handleExportPDF = async () => {
    const doc = new jsPDF();
    const navy: [number, number, number] = [0, 40, 85];
    const negro: [number, number, number] = [15, 23, 42];
    const naranja: [number, number, number] = [249, 115, 22];

    // Encabezado negro con acento naranja
    doc.setFillColor(...negro);
    doc.rect(0, 0, 210, 50, 'F');
    doc.setFillColor(...naranja);
    doc.rect(0, 48.5, 210, 1.5, 'F');

    const [logoBase64, qrDataUrl] = await Promise.all([
      obtenerImagenBase64('/logo-en-blanco.png').catch(() => ''),
      generarQRDataUrl(generarUrlEscaneoActivo(asset), { width: 220, margin: 1, color: { dark: '#002855' } }),
    ]);

    // Logo blanco grande (proporción ~943x240)
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', 14, 7, 58, 14.8);
    }

    // Texto debajo del logo
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('FICHA PATRIMONIAL DEL ACTIVO', 14, 35);
    doc.setFontSize(9.5);
    doc.setTextColor(...naranja);
    doc.text(`Código: ${codigo}`, 14, 43);

    // Raya vertical que separa el bloque del QR
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.4);
    doc.line(140, 7, 140, 46);

    // QR de validación a la derecha
    if (qrDataUrl) {
      doc.addImage(qrDataUrl, 'PNG', 158, 10, 30, 30);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(203, 213, 225);
      doc.text('Escanear para validar', 173, 44, { align: 'center' });
    }

    // Tabla de datos generales (sin encabezado Campo/Detalle)
    autoTable(doc, {
      startY: 56,
      body: [
        [{ content: 'DATOS DEL ACTIVO', colSpan: 2, styles: { halign: 'left', fontStyle: 'bold' } }],
        ['Nombre del Activo', nombre],
        ['Código Patrimonial', codigo],
        ['Categoría / Subcategoría', `${categoria} / ${subcategoria}`],
        ['Marca y Modelo', `${marca} / ${modelo}`],
        ['Número de Serie', serie],
        ['Tipo de Impresión', asset.tipo_impresion || asset.tecnologia_impresion || 'No aplica'],
        ['Resolución', asset.resolucion || 'No aplica'],
        ['Potencia', asset.potencia_w ? `${asset.potencia_w} W` : 'No aplica'],
        ['Voltaje', asset.voltage_v ? `${asset.voltage_v} V` : 'No aplica'],
        ['IMEI', asset.imei || 'No aplica'],
        ['Operador', asset.operator || 'No aplica'],
        [{ content: 'ESTADO Y UBICACIÓN', colSpan: 2, styles: { halign: 'left', fontStyle: 'bold' } }],
        ['Estado Operativo', estadoOp.label],
        ['Condición Física', condFis.label],
        ['Sede', sede],
        ['Área', area],
        ['Ubicación Específica', ubicacion],
        ['Responsable Asignado', responsable],
        ['Fecha de Adquisición', asset.fecha_adquisicion || 'No registrada'],
        ['Proveedor', asset.proveedor || 'No registrado'],
        ['Costo de Adquisición', asset.costo_adquisicion ? `S/ ${asset.costo_adquisicion}` : 'No registrado'],
        ['Garantía hasta', asset.garantia_hasta || asset.garantia_vencimiento || 'No registrada'],
        [{ content: 'OBSERVACIONES', colSpan: 2, styles: { halign: 'left', fontStyle: 'bold' } }],
        ['Notas', asset.notes || 'Ninguna'],
      ],
      headStyles: { fillColor: navy, textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 55, fontStyle: 'bold', textColor: [15, 23, 42] },
        1: { textColor: [51, 65, 85] },
      },
      styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [51, 65, 85] },
      theme: 'striped',
      didParseCell: (data: any) => {
        // Filas de sección: fondo navy claro con texto blanco
        if (data.section === 'body' && data.cell.raw && typeof data.cell.raw === 'object' && data.cell.raw.colSpan === 2) {
          data.cell.styles.fillColor = navy;
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 260;
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('GSC SISTEMA INTEGRADO', 105, Math.min(finalY + 6, 285), { align: 'center' });
    doc.setFontSize(7);
    doc.text(`Generado el ${new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })} — Documento confidencial de control patrimonial`, 105, Math.min(finalY + 12, 290), { align: 'center' });

    doc.save(`Ficha_Activo_${codigo}.pdf`);
  };

  // Manejo de nueva asignación
  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      notifyError('Selecciona el nuevo responsable');
      return;
    }
    try {
      const userObj = allUsers.find(u => u.id === selectedUserId);
      const userNombre = userObj?.full_name || userObj?.username || 'Usuario';

      // 1. Cerrar asignación anterior si existía
      await supabase
        .from('asset_assignments')
        .update({ status: 'transferida', returned_at: new Date().toISOString() })
        .eq('asset_id', asset.id)
        .eq('status', 'activa');

      // 2. Crear nueva asignación
      await supabase.from('asset_assignments').insert({
        asset_id: asset.id,
        user_id: selectedUserId,
        location_id: asset.location_id,
        area_id: asset.area_id,
        condicion_entrega: assignCondicion,
        notes: assignNotes,
        status: 'activa',
      });

      // 3. Actualizar responsable en asset
      await supabase.from('assets').update({
        responsable_asignado: userNombre,
        responsable_usuario_id: selectedUserId,
        estado_operativo: 'en_uso',
        condicion_fisica: assignCondicion.toLowerCase(),
        updated_at: new Date().toISOString(),
      }).eq('id', asset.id);

      // 4. Registrar en audit_logs para trazabilidad
      try {
        await supabase.from('audit_logs').insert({
          table_name: 'assets',
          record_id: asset.id,
          action: 'ASIGNACION',
          old_values: { responsable: asset.responsable_asignado, estado: asset.estado_operativo },
          new_values: { responsable: userNombre, estado: 'en_uso', condicion: assignCondicion, notas: assignNotes }
        });
      } catch {}

      notifySuccess(`Activo asignado exitosamente a ${userNombre}. Descargando acta...`);
      setShowAssignModal(false);

      // Generar Acta Oficial de Entrega
      generarActaEntregaPDF(asset, {
        usuarioNombre: userNombre,
        condicion_entrega: assignCondicion,
        notes: assignNotes,
        sedeNombre: asset.locations?.name,
        areaNombre: asset.areas?.name || asset.area,
      });

      fetchAsset();
      fetchComplementaryData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al asignar activo');
    }
  };

  // Manejo de transferencia de sede
  const handleSaveTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetLocationId) {
      notifyError('Selecciona la sede destino');
      return;
    }
    try {
      const destSedeObj = allLocations.find(l => l.id === targetLocationId);
      const destSedeNombre = destSedeObj?.name || 'Sede Destino';

      await supabase.from('asset_transfers').insert({
        asset_id: asset.id,
        origin_location_id: asset.location_id,
        origin_area_id: asset.area_id,
        destination_location_id: targetLocationId,
        destination_area_id: targetAreaId || null,
        motivo: transferReason || 'Transferencia regular entre sedes',
        status: 'completada',
      });

      await supabase.from('assets').update({
        location_id: targetLocationId,
        area_id: targetAreaId || null,
        updated_at: new Date().toISOString(),
      }).eq('id', asset.id);

      // Registrar en audit_logs
      try {
        await supabase.from('audit_logs').insert({
          table_name: 'assets',
          record_id: asset.id,
          action: 'TRANSFERENCIA',
          old_values: { location_id: asset.location_id, area_id: asset.area_id, sede: asset.locations?.name },
          new_values: { location_id: targetLocationId, area_id: targetAreaId, sede_destino: destSedeNombre, motivo: transferReason }
        });
      } catch {}

      notifySuccess('Transferencia de sede registrada exitosamente. Descargando acta...');
      setShowTransferModal(false);

      // Generar Acta Oficial de Traslado
      generarActaTransferenciaPDF(asset, {
        sedeOrigenNombre: asset.locations?.name,
        sedeDestinoNombre: destSedeNombre,
        motivoTexto: transferReason,
      });

      fetchAsset();
      fetchComplementaryData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al transferir activo');
    }
  };

  // Manejo de registro de mantenimiento
  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintDesc) {
      notifyError('Ingresa la descripción del mantenimiento');
      return;
    }
    try {
      const costNum = maintCost ? parseFloat(maintCost) : 0;
      await supabase.from('maintenance_records').insert({
        asset_id: asset.id,
        maintenance_type: maintType,
        description: maintDesc,
        technician: maintTechnician || 'Técnico Especialista',
        failure_cause: maintFailureCause || null,
        solution_applied: maintSolution || null,
        total_cost: costNum,
        scheduled_date: maintScheduledDate || null,
        completed_date: maintCompletedDate || null,
        next_maintenance_date: maintNextDate ? new Date(maintNextDate).toISOString() : null,
        status: maintStatus,
        location_id: asset.location_id,
      });

      // Actualizar estado operativo del bien
      const nuevoEstado = maintStatus === 'completed' ? 'disponible' : 'en_mantenimiento';
      await supabase.from('assets').update({
        estado_operativo: nuevoEstado,
        updated_at: new Date().toISOString()
      }).eq('id', asset.id);

      // Registrar en audit_logs
      try {
        await supabase.from('audit_logs').insert({
          table_name: 'assets',
          record_id: asset.id,
          action: 'MANTENIMIENTO',
          old_values: { estado: asset.estado_operativo },
          new_values: { tipo: maintType, descripcion: maintDesc, tecnico: maintTechnician, costo: costNum, estado_resultante: nuevoEstado }
        });
      } catch {}

      notifySuccess('Mantenimiento técnico registrado exitosamente');
      setShowMaintModal(false);
      setMaintDesc('');
      setMaintTechnician('');
      setMaintFailureCause('');
      setMaintSolution('');
      setMaintCost('');
      fetchAsset();
      fetchComplementaryData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al registrar mantenimiento');
    }
  };

  // Manejo de subida de documento
  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle || !docUrl) {
      notifyError('Ingresa el título y enlace del documento');
      return;
    }
    try {
      await supabase.from('asset_documents').insert({
        asset_id: asset.id,
        tipo_documento: docType,
        titulo: docTitle,
        archivo_url: docUrl,
      });

      notifySuccess('Documento adjuntado correctamente');
      setDocTitle('');
      setDocUrl('');
      setShowDocModal(false);
      fetchComplementaryData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al guardar documento');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* HERO BANNER: Encabezado del Activo */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 mb-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#002855] via-[#0d3b6e] to-[#1a5fb4]" />

          {/* Acciones de la ficha */}
          <div className="flex flex-wrap items-center justify-end gap-2 mb-4">
            <button
              type="button"
              onClick={() => imprimirEtiquetaActivo(asset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              title="Imprimir código QR y etiqueta"
            >
              <Printer size={13} className="text-slate-600" />
              <span className="hidden sm:inline">Etiqueta QR</span>
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              title="Descargar Ficha en PDF"
            >
              <Download size={13} className="text-slate-600" />
              <span className="hidden sm:inline">Ficha PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEditForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#002855] hover:bg-blue-900 rounded-lg transition-colors shadow-xs"
            >
              <Edit3 size={13} />
              Editar Activo
            </button>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start justify-between">
            {/* Foto principal + QR */}
            <div className="flex items-center gap-4 sm:gap-5 w-full lg:w-auto">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-inner relative group">
                {fotoPrincipal ? (
                  <img src={fotoPrincipal} alt={nombre} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                ) : (
                  <Package size={36} className="text-slate-300 stroke-[1.5]" />
                )}
                {asset.galeria_imagenes && asset.galeria_imagenes.length > 1 && (
                  <span className="absolute bottom-1 right-1 bg-slate-900/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded backdrop-blur-xs">
                    +{asset.galeria_imagenes.length}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-[#002855]/5 text-[#002855] border-[#002855]/20">
                    {categoria}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {subcategoria}
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug tracking-tight">
                  {nombre}
                </h1>

                <div className="flex items-center gap-2.5 mt-2 flex-wrap">
                  <div className="flex items-center bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-mono font-bold text-slate-800">
                    <Tag size={12} className="text-[#002855] mr-1.5" />
                    {codigo}
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="ml-2 text-slate-400 hover:text-slate-700 transition-colors"
                      title="Copiar código"
                    >
                      {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  </div>

                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${estadoOp.bg}`}>
                    <span className="w-2 h-2 rounded-full bg-current" />
                    {estadoOp.label}
                  </span>

                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${condFis.bg}`}>
                    <ShieldCheck size={13} />
                    {condFis.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick stats / Sede y Responsable */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex-1 sm:min-w-[160px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                  <Building2 size={12} className="text-[#002855]" /> Sede & Ubicación
                </span>
                <p className="text-xs font-bold text-slate-800 truncate" title={sede}>{sede}</p>
                <p className="text-[11px] text-slate-500 truncate" title={`${area} • ${ubicacion}`}>{area} • {ubicacion}</p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex-1 sm:min-w-[160px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                  <User size={12} className="text-emerald-500" /> Custodio Actual
                </span>
                <p className="text-xs font-bold text-slate-800 truncate" title={responsable}>{responsable}</p>
                <p className="text-[11px] text-slate-500">
                  {asset.responsable_usuario_id ? 'Usuario Registrado' : 'Asignación Externa'}
                </p>
              </div>

              {qrUrl && (
                <button
                  type="button"
                  onClick={handleOpenQrModal}
                  className="hidden sm:flex flex-col items-center justify-center p-2 rounded-xl bg-[#002855]/5 border border-[#002855]/20 hover:bg-[#002855]/10 hover:border-[#002855]/40 transition-all cursor-zoom-in group/qr shrink-0"
                  title="Ampliar código QR"
                >
                  <img src={qrUrl} alt="QR" className="w-14 h-14 object-contain rounded" />
                  <span className="text-[8px] font-bold text-[#002855] uppercase tracking-wider mt-0.5 flex items-center gap-1">
                    QR Activo
                    <Maximize2 size={9} className="opacity-0 group-hover/qr:opacity-100 transition-opacity" />
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Selector de pestañas estilizado */}
          <div className="flex items-center gap-1 mt-6 pt-2 border-t border-slate-100 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('general')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'general'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Info size={14} />
              General
            </button>

            <button
              onClick={() => setActiveTab('tecnica')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'tecnica'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Cpu size={14} />
              Especificaciones Técnicas
            </button>

            <button
              onClick={() => setActiveTab('asignaciones')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'asignaciones'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users size={14} />
              Asignaciones ({assignments.length})
            </button>

            <button
              onClick={() => setActiveTab('historial')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'historial'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <History size={14} />
              Historial y Movimientos
            </button>

            <button
              onClick={() => setActiveTab('mantenimiento')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'mantenimiento'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Wrench size={14} />
              Mantenimiento ({maintenanceRecords.length})
            </button>

            <button
              onClick={() => setActiveTab('documentos')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'documentos'
                  ? 'bg-[#002855]/5 text-[#002855] border-[#002855]/20 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileText size={14} />
              Documentación ({documents.length})
            </button>
          </div>
        </div>

        {/* CONTENIDO DE LAS PESTAÑAS */}

        {/* PESTAÑA 1: GENERAL */}
        {activeTab === 'general' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Información Principal */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Package size={16} className="text-[#002855]" />
                  Identificación del Activo
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Nombre Descriptivo</span>
                    <p className="font-semibold text-slate-800">{nombre}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Código Patrimonial</span>
                    <p className="font-mono font-bold text-[#002855]">{codigo}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Marca</span>
                    <p className="font-semibold text-slate-800">{marca}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Modelo</span>
                    <p className="font-semibold text-slate-800">{modelo}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Número de Serie</span>
                    <p className="font-mono font-semibold text-slate-800">{serie}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Color / Acabado</span>
                    <p className="font-semibold text-slate-800">{asset.color || 'No especificado'}</p>
                  </div>
                </div>

                {asset.descripcion && (
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs">
                    <span className="text-slate-400 block font-medium mb-1">Descripción Ampliada</span>
                    <p className="text-slate-700 leading-relaxed">{asset.descripcion}</p>
                  </div>
                )}
              </div>

              {/* Adquisición y Garantía */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <DollarSign size={16} className="text-emerald-600" />
                  Datos de Adquisición y Garantía
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Fecha de Compra</span>
                    <p className="font-semibold text-slate-800">
                      {asset.fecha_adquisicion ? new Date(asset.fecha_adquisicion + 'T12:00:00').toLocaleDateString('es-PE') : 'Sin registro'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Proveedor</span>
                    <p className="font-semibold text-slate-800">{asset.proveedor || 'No especificado'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Costo de Adquisición</span>
                    <p className="font-bold text-emerald-600">
                      {asset.costo_adquisicion || asset.valor_estimado ? `S/ ${Number(asset.costo_adquisicion || asset.valor_estimado).toFixed(2)}` : 'No registrado'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Vencimiento de Garantía</span>
                    <p className="font-semibold text-slate-800">
                      {asset.garantia_hasta || asset.garantia_vencimiento ? new Date((asset.garantia_hasta || asset.garantia_vencimiento) + 'T12:00:00').toLocaleDateString('es-PE') : 'Sin garantía'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Número de Factura</span>
                    <p className="font-mono font-medium text-slate-700">{(asset as any).numero_factura_otros || 'No registrada'}</p>
                  </div>
                </div>
              </div>

              {/* Observaciones y Notas */}
              {asset.notes && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs text-xs">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Info size={16} className="text-slate-600" />
                    Notas Adicionales
                  </h3>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{asset.notes}</p>
                </div>
              )}
            </div>

            {/* Columna derecha: Galería de imágenes y Ubicación */}
            <div className="space-y-6">
              {/* Galería de Fotografías */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <ImageIcon size={16} className="text-[#002855]" />
                    Fotografías
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowEditForm(true)}
                    className="text-xs font-semibold text-[#002855] hover:text-[#002855] flex items-center gap-1"
                  >
                    <Plus size={13} />
                    Gestionar
                  </button>
                </div>

                {asset.galeria_imagenes && asset.galeria_imagenes.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {asset.galeria_imagenes.map((img, idx) => (
                      <a
                        key={idx}
                        href={img}
                        target="_blank"
                        rel="noreferrer"
                        className="h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 block group relative"
                      >
                        <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <span className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-semibold">
                          Ver grande
                        </span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                    <ImageIcon size={32} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                    <p className="text-xs text-slate-500 font-medium">Sin galería de imágenes</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Puedes adjuntar fotos editando el activo</p>
                  </div>
                )}
              </div>

              {/* Tarjeta de Ubicación y Custodia */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs text-xs space-y-3.5">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <MapPin size={16} className="text-rose-500" />
                  Ubicación & Custodia
                </h3>

                <div>
                  <span className="text-slate-400 block font-medium mb-0.5">Sede</span>
                  <p className="font-semibold text-slate-800">{sede}</p>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium mb-0.5">Departamento / Área</span>
                  <p className="font-semibold text-slate-800">{area}</p>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium mb-0.5">Ubicación Específica</span>
                  <p className="font-medium text-slate-700">{ubicacion}</p>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-400 block font-medium mb-0.5">Responsable Actual</span>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-7 h-7 rounded-full bg-[#002855]/10 text-[#002855] flex items-center justify-center font-bold text-xs">
                      {responsable.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{responsable}</p>
                      <button
                        type="button"
                        onClick={() => setShowAssignModal(true)}
                        className="text-[11px] text-[#002855] hover:underline font-medium"
                      >
                        Cambiar custodio
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 2: ESPECIFICACIONES TÉCNICAS */}
        {activeTab === 'tecnica' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
                <Cpu size={18} className="text-[#002855]" />
                Características Técnicas Especializadas
              </h3>
              <p className="text-xs text-slate-500">Parámetros específicos configurados para este tipo de activo patrimonial.</p>
            </div>

            {!hasTechSpecs ? (
              <div className="text-center py-12 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <Cpu size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-xs text-slate-600 font-medium">Sin especificaciones técnicas adicionales registradas</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Puedes configurar procesador, RAM, direcciones de red, potencia u otros atributos editando el activo.</p>
                <button
                  type="button"
                  onClick={() => setShowEditForm(true)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#002855]/5 text-[#002855] hover:bg-[#002855]/10 font-semibold rounded-lg text-xs transition-colors"
                >
                  <Edit3 size={13} />
                  Agregar especificaciones
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Informática / Hardware */}
                  {asset.processor && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Procesador</span>
                      <p className="font-bold text-slate-800 text-sm">{asset.processor}</p>
                    </div>
                  )}

                  {asset.ram && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Memoria RAM</span>
                      <p className="font-bold text-slate-800 text-sm">{asset.ram}</p>
                    </div>
                  )}

                  {(asset.almacenamiento || asset.capacity) && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Almacenamiento / Capacidad</span>
                      <p className="font-bold text-slate-800 text-sm">{asset.almacenamiento || asset.capacity}</p>
                    </div>
                  )}

                  {(asset.operating_system || asset.sistema_operativo) && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Sistema Operativo</span>
                      <p className="font-semibold text-slate-800">
                        {asset.operating_system || asset.sistema_operativo} {asset.version_so ? `(${asset.version_so})` : ''}
                      </p>
                    </div>
                  )}

                  {asset.ip_address && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Dirección IP</span>
                      <p className="font-mono font-semibold text-[#002855]">{asset.ip_address}</p>
                    </div>
                  )}

                  {asset.mac_address && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Dirección MAC</span>
                      <p className="font-mono font-semibold text-slate-800">{asset.mac_address}</p>
                    </div>
                  )}

                  {asset.anydesk_id && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">AnyDesk ID</span>
                      <p className="font-mono font-bold text-rose-600">{asset.anydesk_id}</p>
                    </div>
                  )}

                  {/* Impresión */}
                  {asset.tipo_impresion && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Tipo de Impresión</span>
                      <p className="font-semibold text-slate-800">{asset.tipo_impresion}</p>
                    </div>
                  )}

                  {asset.tecnologia_impresion && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Tecnología de Impresión</span>
                      <p className="font-semibold text-slate-800">{asset.tecnologia_impresion}</p>
                    </div>
                  )}

                  {asset.resolucion && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Resolución</span>
                      <p className="font-semibold text-slate-800">{asset.resolucion}</p>
                    </div>
                  )}

                  {/* Eléctrico / Operativo */}
                  {asset.potencia_w && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Potencia</span>
                      <p className="font-bold text-slate-800">{asset.potencia_w} Watts</p>
                    </div>
                  )}

                  {asset.voltage_v && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Voltaje</span>
                      <p className="font-bold text-slate-800">{asset.voltage_v} V</p>
                    </div>
                  )}

                  {/* Celulares / Móviles */}
                  {asset.imei && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Código IMEI</span>
                      <p className="font-mono font-bold text-slate-800">{asset.imei}</p>
                    </div>
                  )}

                  {asset.operator && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-400 font-medium block mb-1">Operador Móvil</span>
                      <p className="font-semibold text-slate-800">{asset.operator}</p>
                    </div>
                  )}
                </div>

                {/* Campos específicos dinámicos JSONB */}
                {asset.campos_especificos && Object.keys(asset.campos_especificos).length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-200">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                      Atributos Adicionales de la Categoría
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      {Object.entries(asset.campos_especificos).map(([k, v]) => (
                        <div key={k} className="p-3 bg-slate-50/80 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase block mb-1">
                            {k.replace(/_/g, ' ')}
                          </span>
                          <p className="font-medium text-slate-800 truncate" title={String(v)}>
                            {String(v)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* PESTAÑA 3: ASIGNACIONES Y TRANSFERENCIAS */}
        {activeTab === 'asignaciones' && (
          <div className="space-y-6">
            {/* Custodio actual y acciones */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#002855]/5 border border-[#002855]/20 flex items-center justify-center text-[#002855] font-bold text-xl shrink-0">
                  {responsable.charAt(0).toUpperCase()}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Custodio / Responsable Asignado
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{responsable}</h3>
                  <p className="text-xs text-slate-500">
                    Sede: <span className="font-medium text-slate-700">{sede}</span> • Área: <span className="font-medium text-slate-700">{area}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#002855] hover:bg-blue-900 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                >
                  <Users size={14} />
                  Reasignar Custodio
                </button>
                <button
                  type="button"
                  onClick={() => setShowTransferModal(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#002855]/5 hover:bg-[#002855]/10 text-[#002855] border border-[#002855]/20 rounded-xl text-xs font-semibold transition-colors"
                >
                  <ArrowRightLeft size={14} />
                  Transferir Sede
                </button>
              </div>
            </div>

            {/* Historial de Responsables */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Historial de Asignaciones de Responsables
                </h4>
              </div>

              {assignments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Fecha Entrega</TableHead>
                      <TableHead>Fecha Devolución</TableHead>
                      <TableHead>Condición</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Observaciones</TableHead>
                      <TableHead className="text-center">Acta Oficial</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignments.map(asig => (
                      <TableRow key={asig.id}>
                        <TableCell className="font-semibold text-slate-900">
                          {asig.users?.full_name || asig.users?.username || 'Usuario'}
                        </TableCell>
                        <TableCell className="text-slate-500 font-mono text-xs">
                          {new Date(asig.assigned_at).toLocaleDateString('es-PE')}
                        </TableCell>
                        <TableCell className="text-slate-500 font-mono text-xs">
                          {asig.returned_at ? new Date(asig.returned_at).toLocaleDateString('es-PE') : 'En custodia'}
                        </TableCell>
                        <TableCell>
                          <TableCellBadge variant="neutral">
                            {asig.condicion_entrega || 'Bueno'}
                          </TableCellBadge>
                        </TableCell>
                        <TableCell>
                          <TableCellBadge variant={asig.status === 'activa' ? 'success' : 'neutral'}>
                            {asig.status}
                          </TableCellBadge>
                        </TableCell>
                        <TableCell className="text-slate-500 max-w-xs truncate text-xs">
                          {asig.notes || '—'}
                        </TableCell>
                        <TableCell className="text-center">
                          <button
                            type="button"
                            onClick={() => generarActaEntregaPDF(asset, {
                              usuarioNombre: asig.users?.full_name || asig.users?.username,
                              condicion_entrega: asig.condicion_entrega,
                              notes: asig.notes,
                              assigned_at: asig.assigned_at,
                              sedeNombre: asset.locations?.name,
                              areaNombre: asset.areas?.name,
                            })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-[#002855] hover:text-white text-slate-700 rounded-md text-[11px] font-semibold transition-colors"
                            title="Descargar Acta de Asignación en PDF"
                          >
                            <FileText size={12} />
                            Acta PDF
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">
                  No hay registros históricos de asignaciones para este activo.
                </div>
              )}
            </div>

            {/* Historial de Transferencias entre Sedes */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Historial de Transferencias entre Sedes
                </h4>
              </div>

              {transfers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Sede Origen</TableHead>
                      <TableHead>Sede Destino</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-center">Acta Oficial</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transfers.map(tr => (
                      <TableRow key={tr.id}>
                        <TableCell className="text-slate-500 font-mono text-xs">
                          {new Date(tr.transfer_date).toLocaleDateString('es-PE')}
                        </TableCell>
                        <TableCell className="text-slate-600 font-medium">
                          {tr.origin_location?.name || 'Sede Origen'}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-900">
                          {tr.destination_location?.name || 'Sede Destino'}
                        </TableCell>
                        <TableCell className="text-slate-600 max-w-xs truncate text-xs">
                          {tr.motivo}
                        </TableCell>
                        <TableCell>
                          <TableCellBadge variant="info">
                            {tr.status}
                          </TableCellBadge>
                        </TableCell>
                        <TableCell className="text-center">
                          <button
                            type="button"
                            onClick={() => generarActaTransferenciaPDF(asset, {
                              sedeOrigenNombre: tr.origin_location?.name,
                              sedeDestinoNombre: tr.destination_location?.name,
                              transfer_date: tr.transfer_date,
                              motivoTexto: tr.motivo,
                            })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-[#002855] hover:text-white text-slate-700 rounded-md text-[11px] font-semibold transition-colors"
                            title="Descargar Acta de Traslado en PDF"
                          >
                            <FileText size={12} />
                            Acta PDF
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">
                  No se han registrado transferencias de sede para este activo.
                </div>
              )}
            </div>
          </div>
        )}

        {/* PESTAÑA 4: HISTORIAL (TIMELINE DE CAMBIOS) */}
        {activeTab === 'historial' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <History size={18} className="text-[#002855]" />
              Línea de Tiempo y Trazabilidad Cronológica
            </h3>
            <p className="text-xs text-slate-500 mb-6">Registro detallado de cambios, ediciones y operaciones efectuadas sobre el activo.</p>

            {auditLogs.length > 0 ? (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {auditLogs.map((log) => (
                  <div key={log.id} className="relative group">
                    <span className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-[#002855] ring-4 ring-white" />
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-slate-800 uppercase tracking-wide">
                          {log.action === 'INSERT' ? 'Creación de Activo' : log.action === 'UPDATE' ? 'Actualización de Datos' : log.action}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {new Date(log.created_at).toLocaleString('es-PE')}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Operación ejecutada por <span className="font-semibold text-slate-800">{log.users?.full_name || log.users?.username || 'Usuario del Sistema'}</span>
                      </p>
                      {log.new_values && (
                        <div className="mt-2 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500 font-mono overflow-x-auto">
                          {JSON.stringify(log.new_values, null, 2).slice(0, 300)}...
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <History size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-xs text-slate-500 font-medium">Sin bitácora registrada aún en audit_logs</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Las operaciones realizadas quedarán registradas cronológicamente aquí.</p>
              </div>
            )}
          </div>
        )}

        {/* PESTAÑA 5: MANTENIMIENTO */}
        {activeTab === 'mantenimiento' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Wrench size={18} className="text-amber-600" />
                  Mantenimientos y Reparaciones
                </h3>
                <p className="text-xs text-slate-500">Historial de órdenes preventivas, correctivas e incidencias técnicas.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowMaintModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus size={14} />
                Registrar Mantenimiento
              </button>
            </div>

            {maintenanceRecords.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {maintenanceRecords.map((maint) => (
                  <div key={maint.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                        {maint.maintenance_type === 'preventive' ? 'Preventivo' : 'Correctivo'}
                      </span>
                      <span className="text-slate-400 font-mono">
                        {maint.scheduled_date || maint.completed_date}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-800 text-sm leading-snug">
                      {maint.description || 'Mantenimiento General'}
                    </h4>

                    {maint.failure_cause && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-700">Diagnóstico:</span> {maint.failure_cause}
                      </p>
                    )}

                    {maint.solution_applied && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-700">Trabajo Realizado:</span> {maint.solution_applied}
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-500">
                      <span>Técnico: <strong className="text-slate-700">{maint.technician || 'Externo'}</strong></span>
                      <span className="font-bold text-emerald-600">
                        {maint.total_cost ? `S/ ${Number(maint.total_cost).toFixed(2)}` : 'Sin costo'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-8">
                <Wrench size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-xs text-slate-600 font-medium">Este activo no tiene mantenimientos registrados</p>
                <p className="text-[11px] text-slate-400 mt-1">Registra revisiones preventivas o correctivas cuando se requieran.</p>
              </div>
            )}
          </div>
        )}

        {/* PESTAÑA 6: DOCUMENTACIÓN */}
        {activeTab === 'documentos' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText size={18} className="text-[#002855]" />
                  Expediente y Documentación del Activo
                </h3>
                <p className="text-xs text-slate-500">Facturas, manuales de usuario, pólizas de garantía y actas de asignación.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowDocModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#002855] hover:bg-blue-900 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus size={14} />
                Adjuntar Documento
              </button>
            </div>

            {documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {documents.map((doc) => (
                  <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#002855]/5 text-[#002855] border-[#002855]/20">
                          {doc.tipo_documento}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(doc.created_at).toLocaleDateString('es-PE')}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-xs line-clamp-2 leading-snug" title={doc.titulo}>
                        {doc.titulo}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                      <a
                        href={doc.archivo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors"
                      >
                        <Download size={13} />
                        Descargar
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-8">
                <FileText size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-xs text-slate-600 font-medium">No se han adjuntado documentos al expediente</p>
                <p className="text-[11px] text-slate-400 mt-1">Sube facturas, certificados de garantía o actas firmadas.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL DE EDICIÓN DEL ACTIVO */}
      {showEditForm && (
        <AssetForm
          editAsset={asset}
          onClose={() => setShowEditForm(false)}
          onSave={() => {
            setShowEditForm(false);
            fetchAsset();
          }}
        />
      )}

      {/* MODAL RÁPIDO DE ASIGNACIÓN */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[80dvh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Reasignar Custodio del Activo</h3>
            <p className="text-xs text-slate-500">Selecciona el nuevo colaborador responsable de la custodia del bien.</p>

            <form onSubmit={handleSaveAssignment} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nuevo Responsable *</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  required
                >
                  <option value="">Selecciona un usuario...</option>
                  {allUsers.map(u => (
                    <option key={u.id} value={u.id}>{u.full_name || u.username}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Condición Física de Entrega</label>
                <select
                  value={assignCondicion}
                  onChange={(e) => setAssignCondicion(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                >
                  <option value="Excelente">Excelente</option>
                  <option value="Bueno">Bueno</option>
                  <option value="Regular">Regular</option>
                  <option value="Dañado">Dañado</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notas / Motivo de Entrega</label>
                <textarea
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  placeholder="Detalles de entrega, accesorios incluidos..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#002855] hover:bg-blue-900 text-white rounded-xl font-semibold shadow-xs"
                >
                  Confirmar Asignación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RÁPIDO DE TRANSFERENCIA */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[80dvh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Transferir Activo a Otra Sede</h3>
            <p className="text-xs text-slate-500">Registra el traslado físico del bien patrimonial hacia una nueva sede.</p>

            <form onSubmit={handleSaveTransfer} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Sede Destino *</label>
                <select
                  value={targetLocationId}
                  onChange={(e) => setTargetLocationId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  required
                >
                  <option value="">Selecciona la sede...</option>
                  {allLocations.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Área / Departamento Destino</label>
                <select
                  value={targetAreaId}
                  onChange={(e) => setTargetAreaId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                >
                  <option value="">(Opcional) Selecciona área...</option>
                  {allAreas.filter(a => !targetLocationId || a.location_id === targetLocationId).map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Motivo del Traslado *</label>
                <textarea
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  placeholder="Justificación del traslado, reemplazo, necesidad operativa..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#002855] hover:bg-blue-900 text-white rounded-xl font-semibold shadow-xs"
                >
                  Registrar Traslado
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RÁPIDO DE ADJUNTAR DOCUMENTO */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[80dvh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Adjuntar Documento al Expediente</h3>
            <p className="text-xs text-slate-500">Registra un archivo de soporte (factura, acta firmada, manual o garantía).</p>

            <form onSubmit={handleSaveDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tipo de Documento</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                >
                  <option value="factura">Factura de Compra</option>
                  <option value="garantia">Póliza / Certificado de Garantía</option>
                  <option value="manual">Manual de Usuario</option>
                  <option value="acta_entrega">Acta de Entrega Firmada</option>
                  <option value="acta_transferencia">Acta de Transferencia</option>
                  <option value="informe_tecnico">Informe Técnico</option>
                  <option value="otro">Otro Documento</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Título del Documento *</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  placeholder="Ej: Factura Proveedor F001-4928"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">URL o Enlace del Archivo *</label>
                <input
                  type="url"
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#002855]"
                  placeholder="https://..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDocModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#002855] hover:bg-blue-900 text-white rounded-xl font-semibold shadow-xs"
                >
                  Guardar Documento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RÁPIDO DE REGISTRO DE MANTENIMIENTO */}
      {showMaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[80vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wrench size={18} className="text-amber-600" />
              Registrar Mantenimiento o Incidencia
            </h3>
            <p className="text-xs text-slate-500">Registra una intervención técnica correctiva, preventiva o revisión para este activo.</p>

            <form onSubmit={handleSaveMaintenance} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tipo de Servicio *</label>
                  <select
                    value={maintType}
                    onChange={(e) => setMaintType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                  >
                    <option value="preventive">Mantenimiento Preventivo</option>
                    <option value="corrective">Mantenimiento Correctivo / Falla</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Estado de Intervención</label>
                  <select
                    value={maintStatus}
                    onChange={(e) => setMaintStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                  >
                    <option value="completed">Completado / Operativo</option>
                    <option value="in_progress">En Progreso (Pasa a Mantenimiento)</option>
                    <option value="pending">Pendiente / Programado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Descripción / Trabajo a Realizar *</label>
                <input
                  type="text"
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  placeholder="Ej: Mantenimiento general, cambio de pasta térmica y limpieza..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Técnico o Proveedor</label>
                  <input
                    type="text"
                    value={maintTechnician}
                    onChange={(e) => setMaintTechnician(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                    placeholder="Nombre del técnico..."
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Costo Total (S/)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={maintCost}
                    onChange={(e) => setMaintCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Diagnóstico o Causa de Falla</label>
                <textarea
                  value={maintFailureCause}
                  onChange={(e) => setMaintFailureCause(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  placeholder="Detalles del diagnóstico o síntomas observados..."
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Solución Aplicada</label>
                <textarea
                  value={maintSolution}
                  onChange={(e) => setMaintSolution(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  placeholder="Repuestos instalados, calibración realizada..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Fecha de Intervención</label>
                  <input
                    type="date"
                    value={maintCompletedDate}
                    onChange={(e) => setMaintCompletedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Próximo Mantenimiento</label>
                  <input
                    type="date"
                    value={maintNextDate}
                    onChange={(e) => setMaintNextDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowMaintModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Guardar Mantenimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISOR AMPLIADO DEL CÓDIGO QR */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-8 max-w-sm w-full text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="text-left">
                <p className="text-[10px] font-bold text-[#002855] uppercase tracking-[0.14em]">Código QR Patrimonial</p>
                <p className="text-xs font-mono font-bold text-slate-700 mt-0.5">{codigo}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                title="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-white border-2 border-[#002855]/15 rounded-xl p-4 inline-block">
              {qrUrlLarge ? (
                <img src={qrUrlLarge} alt="QR ampliado" className="w-56 h-56 sm:w-64 sm:h-64 object-contain" />
              ) : (
                <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                  <Package size={40} className="text-slate-300 animate-pulse" />
                </div>
              )}
            </div>

            <p className="text-xs font-semibold text-slate-700 mt-4 truncate" title={nombre}>{nombre}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{sede}{area ? ` • ${area}` : ''}</p>
            <p className="text-[10px] text-slate-400 mt-3">Apunta la cámara o pistola lectora al código para validar el activo</p>
          </div>
        </div>
      )}
    </div>
  );
}
