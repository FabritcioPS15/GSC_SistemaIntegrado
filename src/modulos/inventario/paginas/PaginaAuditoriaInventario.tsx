import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  ClipboardCheck, 
  Plus, 
  Search, 
  QrCode, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  Building2, 
  User, 
  Calendar, 
  Download, 
  ArrowLeft, 
  Check, 
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { supabase, InventoryAuditCampaign, InventoryAuditItem } from '../../../compartido/servicios/supabase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useAllowedLocations } from '../../../compartido/ganchos/useSedesPermitidas';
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
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function PaginaAuditoriaInventario() {
  const { success: notifySuccess, error: notifyError, confirm } = useNotify();
  const allowedLocations = useAllowedLocations();

  const [campaigns, setCampaigns] = useState<InventoryAuditCampaign[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Campaña seleccionada para ejecutar
  const [selectedCampaign, setSelectedCampaign] = useState<InventoryAuditCampaign | null>(null);
  const [auditItems, setAuditItems] = useState<InventoryAuditItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Modal nueva campaña
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLocationId, setNewLocationId] = useState('');
  const [newResponsableId, setNewResponsableId] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Input de escaneo rápido
  const [scannedCode, setScannedCode] = useState('');
  const [scanVerifCondicion, setScanVerifCondicion] = useState('Bueno');
  const [scanObs, setScanObs] = useState('');
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Filtros de items
  const [filterHallazgo, setFilterHallazgo] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');

  // Cargar campañas y maestros
  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      let campsQuery = supabase
          .from('inventory_audits')
          .select('*, locations(name), users:responsable_id(full_name, username)')
          .order('created_at', { ascending: false });
      let locsQuery = supabase.from('locations').select('id, name').order('name');

      if (allowedLocations !== null) {
        if (allowedLocations.length === 0) {
          setCampaigns([]);
          setLocations([]);
          setLoading(false);
          return;
        }
        campsQuery = campsQuery.in('location_id', allowedLocations);
        locsQuery = locsQuery.in('id', allowedLocations);
      }

      const [{ data: camps }, { data: locs }, { data: usrs }] = await Promise.all([
        campsQuery,
        locsQuery,
        supabase.from('users').select('id, full_name, username').order('full_name'),
      ]);

      if (camps) setCampaigns(camps as InventoryAuditCampaign[]);
      if (locs) setLocations(locs);
      if (usrs) setUsers(usrs);
    } catch (err) {
      console.error(err);
      notifyError('Error cargando campañas de auditoría');
    } finally {
      setLoading(false);
    }
  };

  // Cargar items de la campaña seleccionada
  const fetchAuditItems = async (campaignId: string) => {
    try {
      setLoadingItems(true);
      const { data, error } = await supabase
        .from('inventory_audit_items')
        .select('*, assets:asset_id(*), sede_esperada:sede_esperada_id(name), sede_encontrada:sede_encontrada_id(name)')
        .eq('audit_id', campaignId)
        .order('escaneado_at', { ascending: false });

      if (error) throw error;
      if (data) setAuditItems(data as InventoryAuditItem[]);
    } catch (err) {
      console.error(err);
      notifyError('Error cargando ítems de la auditoría');
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      fetchAuditItems(selectedCampaign.id);
      setTimeout(() => scanInputRef.current?.focus(), 100);
    }
  }, [selectedCampaign]);

  // Crear campaña
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newLocationId) {
      notifyError('Ingresa el título y la sede a auditar');
      return;
    }
    try {
      // Contar activos esperados en la sede
      const { count } = await supabase
        .from('assets')
        .select('*', { count: 'exact', head: true })
        .eq('location_id', newLocationId);

      const correlativo = `CAMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
      const respObj = users.find(u => u.id === newResponsableId);
      const respNombre = respObj?.full_name || respObj?.username || 'Auditor Asignado';

      const { data: newCamp, error } = await supabase
        .from('inventory_audits')
        .insert({
          codigo: correlativo,
          titulo: newTitle,
          location_id: newLocationId,
          responsable_id: newResponsableId || null,
          responsable_nombre: respNombre,
          estado: 'en_progreso',
          total_esperados: count || 0,
          observaciones: newNotes,
        })
        .select('*, locations(name), users:responsable_id(full_name, username)')
        .single();

      if (error) throw error;

      notifySuccess(`Campaña ${correlativo} creada con ${count || 0} activos esperados`);
      setShowCreateModal(false);
      setNewTitle('');
      setNewNotes('');
      fetchCampaigns();
      if (newCamp) setSelectedCampaign(newCamp as InventoryAuditCampaign);
    } catch (err) {
      console.error(err);
      notifyError('Error al crear campaña de auditoría');
    }
  };

  // Procesar escaneo de código
  const handleScanCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedCode.trim() || !selectedCampaign) return;

    setIsProcessingScan(true);
    let rawCode = scannedCode.trim();

    // Si es una URL del sistema, extraer el ID o código
    if (rawCode.includes('/inventory/activo/')) {
      const parts = rawCode.split('/inventory/activo/');
      rawCode = parts[1]?.split('?')[0]?.replace(/\/$/, '') || rawCode;
    }

    try {
      // 1. Buscar en activos
      const { data: assetFound } = await supabase
        .from('assets')
        .select('*, locations(id, name), areas(id, name)')
        .or(`id.eq.${rawCode},codigo_patrimonial.eq.${rawCode},codigo_unico.eq.${rawCode}`)
        .maybeSingle();

      let estadoHallazgo: InventoryAuditItem['estado_hallazgo'] = 'conforme';
      let assetId: string | undefined = undefined;
      let sedeEsperadaId: string | undefined = undefined;
      let respEsperado: string | undefined = undefined;

      if (assetFound) {
        assetId = assetFound.id;
        sedeEsperadaId = assetFound.location_id;
        respEsperado = assetFound.responsable_asignado;

        // Comprobar diferencias
        if (assetFound.location_id !== selectedCampaign.location_id) {
          estadoHallazgo = 'diferencia_ubicacion';
        } else {
          estadoHallazgo = 'conforme';
        }
      } else {
        estadoHallazgo = 'sobrante_no_registrado';
      }

      // 2. Registrar el ítem escaneado
      const { error: insertErr } = await supabase.from('inventory_audit_items').insert({
        audit_id: selectedCampaign.id,
        asset_id: assetId || null,
        codigo_escaneado: rawCode,
        estado_hallazgo: estadoHallazgo,
        condicion_verificada: scanVerifCondicion,
        sede_esperada_id: sedeEsperadaId || null,
        sede_encontrada_id: selectedCampaign.location_id,
        responsable_esperado: respEsperado || null,
        observaciones: scanObs || null,
      });

      if (insertErr) throw insertErr;

      // 3. Actualizar conteos de la campaña
      const nuevosItems = [...auditItems];
      const yaExiste = nuevosItems.some(i => i.codigo_escaneado === rawCode);

      if (!yaExiste) {
        const nuevosEncontrados = selectedCampaign.total_encontrados + (estadoHallazgo === 'conforme' ? 1 : 0);
        const nuevasDiferencias = selectedCampaign.total_diferencias + (estadoHallazgo === 'diferencia_ubicacion' ? 1 : 0);
        const nuevosSobrantes = selectedCampaign.total_sobrantes + (estadoHallazgo === 'sobrante_no_registrado' ? 1 : 0);

        await supabase.from('inventory_audits').update({
          total_encontrados: nuevosEncontrados,
          total_diferencias: nuevasDiferencias,
          total_sobrantes: nuevosSobrantes,
          updated_at: new Date().toISOString(),
        }).eq('id', selectedCampaign.id);

        setSelectedCampaign(prev => prev ? {
          ...prev,
          total_encontrados: nuevosEncontrados,
          total_diferencias: nuevasDiferencias,
          total_sobrantes: nuevosSobrantes,
        } : null);
      }

      notifySuccess(
        estadoHallazgo === 'conforme'
          ? `✓ Activo verificado conforme`
          : estadoHallazgo === 'diferencia_ubicacion'
          ? `⚠️ Activo pertenece a otra sede (${assetFound?.locations?.name || 'Otra'})`
          : `ℹ️ Activo no registrado en el sistema (sobrante)`
      );

      setScannedCode('');
      setScanObs('');
      fetchAuditItems(selectedCampaign.id);
      scanInputRef.current?.focus();
    } catch (err) {
      console.error(err);
      notifyError('Error al procesar escaneo');
    } finally {
      setIsProcessingScan(false);
    }
  };

  // Finalizar campaña
  const handleFinalizeCampaign = async () => {
    if (!selectedCampaign) return;
    const confirmed = await confirm(
      '¿Deseas finalizar la campaña de inventario? Se generará el consolidado de activos faltantes y diferencias.',
      'Finalizar Auditoría Física'
    );
    if (!confirmed) return;

    try {
      const faltantes = Math.max(0, selectedCampaign.total_esperados - selectedCampaign.total_encontrados);

      await supabase.from('inventory_audits').update({
        estado: 'finalizada',
        total_no_encontrados: faltantes,
        fecha_cierre: new Date().toISOString(),
      }).eq('id', selectedCampaign.id);

      notifySuccess('Campaña finalizada exitosamente');
      setSelectedCampaign(prev => prev ? { ...prev, estado: 'finalizada', total_no_encontrados: faltantes } : null);
      fetchCampaigns();
    } catch (err) {
      console.error(err);
      notifyError('Error al finalizar campaña');
    }
  };

  // Exportar reporte de diferencias en PDF
  const handleExportDifferencesPDF = () => {
    if (!selectedCampaign) return;
    const doc = new jsPDF();

    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 34, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('REPORTE DE AUDITORÍA E INVENTARIO FÍSICO', 14, 16);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`CAMPAÑA: ${selectedCampaign.titulo} (${selectedCampaign.codigo}) — SEDE: ${selectedCampaign.locations?.name || 'General'}`, 14, 24);

    // Métricas
    autoTable(doc, {
      startY: 40,
      head: [['Activos Esperados', 'Confirmados', 'Diferencias', 'Sobrantes', 'Estado']],
      body: [[
        selectedCampaign.total_esperados,
        selectedCampaign.total_encontrados,
        selectedCampaign.total_diferencias,
        selectedCampaign.total_sobrantes,
        selectedCampaign.estado.toUpperCase()
      ]],
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9, halign: 'center' }
    });

    // Detalle de ítems verificados
    const itemsTableData = auditItems.map(item => [
      item.codigo_escaneado,
      item.assets?.brand ? `${item.assets.brand} ${item.assets.model || ''}` : 'No registrado',
      item.estado_hallazgo.replace(/_/g, ' ').toUpperCase(),
      item.condicion_verificada || 'Bueno',
      item.sede_esperada?.name || '—',
      item.observaciones || '—'
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 8,
      head: [['Código', 'Bien Patrimonial', 'Resultado', 'Condición', 'Sede Esperada', 'Observación']],
      body: itemsTableData,
      headStyles: { fillColor: [51, 65, 85] },
      styles: { fontSize: 7.5 }
    });

    doc.save(`Auditoria_${selectedCampaign.codigo}_Reporte.pdf`);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
        <LoadingSpinner size={64} />
        <p className="mt-4 text-sm font-medium text-slate-500 animate-pulse">Cargando módulo de inventario físico...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* Vista 1: Detalle y Ejecución de Campaña */}
      {selectedCampaign ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          {/* Barra superior de retorno */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setSelectedCampaign(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs"
            >
              <ArrowLeft size={14} />
              Volver a Campañas
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportDifferencesPDF}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
              >
                <Download size={13} />
                Reporte PDF
              </button>

              {selectedCampaign.estado !== 'finalizada' && (
                <button
                  type="button"
                  onClick={handleFinalizeCampaign}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
                >
                  <Check size={13} />
                  Finalizar Campaña
                </button>
              )}
            </div>
          </div>

          {/* Tarjeta resumen de la campaña activa */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {selectedCampaign.codigo}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    selectedCampaign.estado === 'finalizada'
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}>
                    {selectedCampaign.estado.replace(/_/g, ' ')}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">{selectedCampaign.titulo}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Sede: <strong className="text-slate-700">{selectedCampaign.locations?.name}</strong> • Auditor: <strong className="text-slate-700">{selectedCampaign.responsable_nombre}</strong>
                </p>
              </div>

              {/* Botón de recarga */}
              <button
                type="button"
                onClick={() => fetchAuditItems(selectedCampaign.id)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                title="Recargar datos"
              >
                <RefreshCw size={16} />
              </button>
            </div>

            {/* Contadores KPI */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Esperados</span>
                <span className="text-xl font-bold text-slate-800">{selectedCampaign.total_esperados}</span>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Conformes</span>
                <span className="text-xl font-bold text-emerald-700">{selectedCampaign.total_encontrados}</span>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">Diferencias</span>
                <span className="text-xl font-bold text-amber-700">{selectedCampaign.total_diferencias}</span>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-center">
                <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">Sobrantes</span>
                <span className="text-xl font-bold text-purple-700">{selectedCampaign.total_sobrantes}</span>
              </div>
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-center col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">Faltantes</span>
                <span className="text-xl font-bold text-rose-700">
                  {Math.max(0, selectedCampaign.total_esperados - selectedCampaign.total_encontrados)}
                </span>
              </div>
            </div>
          </div>

          {/* LECTOR / ENTRADA RÁPIDA DE CÓDIGO QR */}
          {selectedCampaign.estado !== 'finalizada' && (
            <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-2xl p-5 text-white shadow-md">
              <div className="flex items-center gap-2 mb-3">
                <QrCode size={20} className="text-blue-300" />
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  Toma Física: Escaneo de Código QR o Patrimonial
                </h3>
              </div>

              <form onSubmit={handleScanCode} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] text-blue-200 mb-1 font-medium">
                    Código QR / Patrimonial (Pistola lectora o manual)
                  </label>
                  <input
                    ref={scanInputRef}
                    type="text"
                    value={scannedCode}
                    onChange={(e) => setScannedCode(e.target.value)}
                    placeholder="Escanea con la pistola o digita el código..."
                    disabled={isProcessingScan}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-hidden focus:ring-2 focus:ring-blue-400 font-mono text-sm"
                    autoFocus
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-blue-200 mb-1 font-medium">Condición Física</label>
                  <select
                    value={scanVerifCondicion}
                    onChange={(e) => setScanVerifCondicion(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/20 text-white text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="Excelente">Excelente</option>
                    <option value="Bueno">Bueno</option>
                    <option value="Regular">Regular</option>
                    <option value="Dañado">Dañado</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-blue-200 mb-1 font-medium">Observación (Opcional)</label>
                  <input
                    type="text"
                    value={scanObs}
                    onChange={(e) => setScanObs(e.target.value)}
                    placeholder="Sin cargador, reubicado..."
                    className="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                <div className="sm:col-span-1">
                  <button
                    type="submit"
                    disabled={isProcessingScan || !scannedCode.trim()}
                    className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center"
                  >
                    Verificar
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TABLA DE CONCILIACIÓN DE ITEMS AUDITADOS */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Ítems Verificados en esta Campaña ({auditItems.length})
              </h3>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Buscador de items auditados */}
                <div className="relative min-w-[200px]">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar código, marca..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Filtro por hallazgo */}
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setFilterHallazgo('todos')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      filterHallazgo === 'todos' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterHallazgo('conforme')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      filterHallazgo === 'conforme' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    Conformes
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterHallazgo('diferencia_ubicacion')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      filterHallazgo === 'diferencia_ubicacion' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    Diferencias
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterHallazgo('sobrante_no_registrado')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      filterHallazgo === 'sobrante_no_registrado' ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                    }`}
                  >
                    Sobrantes
                  </button>
                </div>
              </div>
            </div>

            {loadingItems ? (
              <div className="p-8 text-center"><LoadingSpinner size={40} /></div>
            ) : auditItems.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código Escaneado</TableHead>
                    <TableHead>Bien Patrimonial</TableHead>
                    <TableHead>Resultado del Hallazgo</TableHead>
                    <TableHead>Condición</TableHead>
                    <TableHead>Sede Esperada</TableHead>
                    <TableHead>Observaciones</TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead className="text-center">Ficha</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditItems
                    .filter(i => {
                      const matchesHallazgo = filterHallazgo === 'todos' || i.estado_hallazgo === filterHallazgo;
                      if (!matchesHallazgo) return false;
                      if (!searchTerm.trim()) return true;
                      const term = searchTerm.toLowerCase();
                      return (
                        i.codigo_escaneado?.toLowerCase().includes(term) ||
                        i.assets?.brand?.toLowerCase().includes(term) ||
                        i.assets?.model?.toLowerCase().includes(term) ||
                        i.observaciones?.toLowerCase().includes(term)
                      );
                    })
                    .map((item) => {
                      const badgeVariant =
                        item.estado_hallazgo === 'conforme'
                          ? 'success'
                          : item.estado_hallazgo === 'diferencia_ubicacion'
                          ? 'warning'
                          : 'danger';

                      const badgeLabel =
                        item.estado_hallazgo === 'conforme'
                          ? 'Conforme'
                          : item.estado_hallazgo === 'diferencia_ubicacion'
                          ? 'Diferencia de Sede'
                          : 'Sobrante No Registrado';

                      return (
                        <TableRow key={item.id}>
                          <TableCell className="font-mono font-bold text-slate-900">
                            {item.codigo_escaneado}
                          </TableCell>
                          <TableCell>
                            {item.assets ? (
                              <div className="flex flex-col">
                                <TableCellPrimary>{item.assets.brand} {item.assets.model}</TableCellPrimary>
                                {item.assets.serial_number && (
                                  <TableCellSecondary>S/N: {item.assets.serial_number}</TableCellSecondary>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-xs">No empadronado</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <TableCellBadge variant={badgeVariant as any}>
                              {item.estado_hallazgo === 'conforme' ? (
                                <CheckCircle2 size={12} className="shrink-0" />
                              ) : item.estado_hallazgo === 'diferencia_ubicacion' ? (
                                <AlertTriangle size={12} className="shrink-0" />
                              ) : (
                                <HelpCircle size={12} className="shrink-0" />
                              )}
                              <span>{badgeLabel}</span>
                            </TableCellBadge>
                          </TableCell>
                          <TableCell>
                            <TableCellBadge variant="neutral">
                              {item.condicion_verificada || 'Bueno'}
                            </TableCellBadge>
                          </TableCell>
                          <TableCell className="text-slate-600 font-medium">
                            {item.sede_esperada?.name || '—'}
                          </TableCell>
                          <TableCell className="text-slate-500 max-w-xs truncate text-xs">
                            {item.observaciones || '—'}
                          </TableCell>
                          <TableCell className="text-[11px] text-slate-400 font-mono">
                            {new Date(item.escaneado_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                          </TableCell>
                          <TableCell className="text-center">
                            {item.assets ? (
                              <Link
                                to={`/inventory/activo/${item.assets.id}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-[#002855] hover:text-white text-slate-700 rounded-md text-[11px] font-semibold transition-colors"
                                title="Ver Ficha Completa del Activo"
                              >
                                <ExternalLink size={12} />
                                Ficha
                              </Link>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                Aún no se han escaneado ítems en esta campaña. Utiliza el lector de arriba para comenzar la toma física.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Vista 2: Listado de Campañas de Auditoría e Inventario */
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck size={22} className="text-blue-600" />
                Auditorías e Inventario Físico por Sede
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Campañas de toma física patrimonial, escaneo QR in situ y conciliación de diferencias.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus size={14} />
              Nueva Campaña de Inventario
            </button>
          </div>

          {/* Listado de campañas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {camp.codigo}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      camp.estado === 'finalizada'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {camp.estado.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                    {camp.titulo}
                  </h3>

                  <div className="space-y-1.5 mt-3 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Building2 size={13} className="text-slate-400" />
                      <span>Sede: <strong>{camp.locations?.name || 'General'}</strong></span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <User size={13} className="text-slate-400" />
                      <span>Auditor: <strong>{camp.responsable_nombre || 'Asignado'}</strong></span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-slate-400" />
                      <span>Inicio: {new Date(camp.fecha_inicio).toLocaleDateString('es-PE')}</span>
                    </p>
                  </div>

                  {/* Barra de progreso */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>Avance de Verificación</span>
                      <span>
                        {camp.total_esperados > 0
                          ? `${Math.round((camp.total_encontrados / camp.total_esperados) * 100)}%`
                          : '0%'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-300"
                        style={{
                          width: `${camp.total_esperados > 0 ? Math.min(100, (camp.total_encontrados / camp.total_esperados) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex gap-2 text-[11px] text-slate-500">
                    <span>{camp.total_encontrados} conformes</span>
                    <span>•</span>
                    <span className="text-amber-600 font-semibold">{camp.total_diferencias} dif.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCampaign(camp)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs rounded-xl transition-colors"
                  >
                    Abrir Auditoría
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Nueva Campaña */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[80dvh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardCheck size={18} className="text-blue-600" />
              Nueva Campaña de Inventario Físico
            </h3>
            <p className="text-xs text-slate-500">Configura la sede y el auditor responsable para la toma física patrimonial.</p>

            <form onSubmit={handleCreateCampaign} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Título de la Campaña *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Toma de Inventario Anual Sede Trujillo 2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Sede a Auditar *</label>
                <select
                  value={newLocationId}
                  onChange={(e) => setNewLocationId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                >
                  <option value="">Selecciona la sede...</option>
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Auditor Responsable</label>
                <select
                  value={newResponsableId}
                  onChange={(e) => setNewResponsableId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona un auditor...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.full_name || u.username}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Observaciones</label>
                <textarea
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  placeholder="Alcance, equipo de apoyo, fecha estimada de cierre..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Iniciar Campaña
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
