import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, MapPin, X, Copy, Wrench, AlertTriangle, ArrowRight, Star, Info, ChevronDown } from 'lucide-react';
import { supabase, AssetWithDetails } from '../../../compartido/servicios/supabase';
import DetailModal, {
  DetailModalHeader,
  DetailModalBody,
  DetailModalCard,
  DetailModalRow,
  DetailModalFooter
} from '../../../compartido/componentes/interfaz/ModalDetalle';

type AssetDetailsProps = {
  asset: AssetWithDetails;
  onClose: () => void;
  onEdit?: () => void;
};

export default function AssetDetails({ asset, onClose, onEdit }: AssetDetailsProps) {
  const navigate = useNavigate();
  const [hasMaintenance, setHasMaintenance] = useState(false);
  const [maintenanceCount, setMaintenanceCount] = useState(0);
  const [showExtraDetails, setShowExtraDetails] = useState(false);

  useEffect(() => {
    const checkMaintenance = async () => {
      const { count, error } = await supabase
        .from('maintenance_records')
        .select('*', { count: 'exact', head: true })
        .eq('asset_id', asset.id);

      if (!error && count && count > 0) {
        setHasMaintenance(true);
        setMaintenanceCount(count);
      }
    };
    checkMaintenance();
  }, [asset.id]);

  const handleMaintenanceClick = () => {
    onClose();
    navigate('/maintenance', { state: { assetFilter: asset.id } });
  };

  const copyToClipboard = async (text?: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    active: { label: 'Activo', color: 'emerald' },
    inactive: { label: 'Inactivo', color: 'slate' },
    maintenance: { label: 'Mantenimiento', color: 'amber' },
    extracted: { label: 'Extraído', color: 'rose' }
  };

  const status = statusMap[asset.status] || { label: asset.status, color: 'slate' };

  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-700',
    slate: 'bg-slate-100 text-slate-600',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
  };

  const getCondicionColor = (condicion?: string | null): string => {
    if (condicion === 'Nuevo' || condicion === 'Bueno') return 'bg-emerald-100 text-emerald-700';
    if (condicion === 'Regular') return 'bg-amber-100 text-amber-700';
    if (condicion === 'Malo') return 'bg-rose-100 text-rose-700';
    return 'bg-slate-100 text-slate-600';
  };

  const getEstadoUsoColor = (estado_uso?: string | null): string => {
    if (estado_uso === 'Operativo') return 'bg-emerald-100 text-emerald-700';
    if (estado_uso === 'Inoperativo') return 'bg-slate-100 text-slate-600';
    if (estado_uso === 'En Reparación') return 'bg-amber-100 text-amber-700';
    if (estado_uso === 'Baja') return 'bg-rose-100 text-rose-700';
    return 'bg-slate-100 text-slate-600';
  };

  const assetTitle = asset.item || asset.descripcion || `${asset.brand || ''} ${asset.model || ''}`.trim() || 'Activo';
  const assetLocation = asset.locations?.name || 'UBICACIÓN INTEGRAL';
  const assetArea = asset.areas?.name || asset.area || '';
  const formatDate = (value?: string | null) => value
    ? new Date(String(value).includes('T') ? String(value) : `${value}T12:00:00`).toLocaleDateString('es-PE')
    : 'Sin fecha';
  const createdAt = formatDate(asset.created_at);
  const updatedAt = formatDate(asset.updated_at);
  const handleViewFullFile = () => {
    onClose();
    navigate(`/inventory/activo/${asset.id}`);
  };

  const hasExtraDetails = Boolean(
    asset.color || asset.cantidad || asset.fecha_adquisicion ||
    asset.processor || asset.ram || asset.capacity || asset.almacenamiento ||
    asset.operating_system || asset.imei || asset.operator ||
    asset.tipo_impresion || asset.tecnologia_impresion || asset.resolucion
  );

  return (
    <DetailModal maxWidth="xl" onClose={onClose} closeOnBackdrop>
      <DetailModalHeader>
        <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 pr-1">
          <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 bg-white/10 border border-white/20 flex items-center justify-center text-white">
            <Package size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className="min-w-0 text-sm sm:text-base font-normal text-white tracking-tight leading-snug line-clamp-2 sm:line-clamp-1"
              title={assetTitle}
            >
              {assetTitle}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] sm:text-[10px] font-normal text-blue-200/70">
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin size={10} className="shrink-0 text-blue-200/50" />
                <span className="truncate">{assetLocation}{assetArea ? ` • ${assetArea}` : ''}</span>
              </span>
              <span className="text-white/20">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-white/50">
                {asset.codigo_unico || 'S/C'}
                {asset.codigo_unico && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(asset.codigo_unico)}
                    className="p-0.5 text-white/30 hover:text-white/70 transition-colors"
                    title="Copiar código único"
                    aria-label="Copiar código único"
                  >
                    <Copy size={10} />
                  </button>
                )}
              </span>
              <span className="text-white/20">·</span>
              <span className="group relative inline-flex items-center gap-1 text-white/40">
                <Info size={10} />
                <span>Agregado {createdAt} · Modificado {updatedAt}</span>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 text-white/50 hover:text-white hover:bg-white/10 transition-all -mr-1 sm:-mr-2"
            aria-label="Cerrar detalle"
          >
            <X size={20} />
          </button>
        </div>
      </DetailModalHeader>

      <DetailModalBody>
        {/* Resumen rápido: solo lo esencial */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${colorClasses[status.color] || colorClasses.slate}`}>
            {status.label}
          </span>
          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${getCondicionColor(asset.condicion)}`}>
            {asset.condicion || 'Bueno'}
          </span>
          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${getEstadoUsoColor(asset.estado_uso)}`}>
            {asset.estado_uso || 'Operativo'}
          </span>
        </div>

        <DetailModalCard className="space-y-2.5 sm:space-y-3">
          <DetailModalRow label="Marca / Modelo">
            <span className="text-[11px] sm:text-xs font-normal text-[#002855] uppercase break-words">
              {asset.brand || 'GENÉRICA'} {asset.model || ''}
            </span>
          </DetailModalRow>
          <DetailModalRow label="Categoría">
            <span className="text-[11px] sm:text-xs font-normal text-[#002855] uppercase break-words">
              {asset.categories?.name || '—'} {asset.subcategories?.name ? `(${asset.subcategories.name})` : ''}
            </span>
          </DetailModalRow>
          <DetailModalRow label="Nº de Serie">
            <div className="flex items-center gap-1.5 justify-end">
              <span className="tabular-nums text-[11px] sm:text-xs font-normal text-slate-700">
                {asset.serial_number || 'S/N'}
              </span>
              {asset.serial_number && (
                <button type="button" onClick={() => copyToClipboard(asset.serial_number)} className="p-1 hover:text-blue-600 transition-colors" title="Copiar">
                  <Copy size={12} />
                </button>
              )}
            </div>
          </DetailModalRow>
          <DetailModalRow label="Sede / Área">
            <span className="text-[11px] sm:text-xs font-normal text-slate-600 uppercase break-words">
              {asset.locations?.name || 'No asignada'}{assetArea ? ` • ${assetArea}` : ''}
            </span>
          </DetailModalRow>
          <DetailModalRow label="Costo">
            <span className="text-[11px] sm:text-xs font-semibold text-emerald-700 tabular-nums">
              S/. {asset.valor_estimado ? Number(asset.valor_estimado).toFixed(2) : '0.00'}
            </span>
          </DetailModalRow>
          {(asset.ip_address || asset.anydesk_id) && (
            <DetailModalRow label="Acceso remoto">
              <span className="text-[11px] sm:text-xs font-normal text-blue-600 tabular-nums break-all">
                {asset.ip_address || asset.anydesk_id}
              </span>
            </DetailModalRow>
          )}
        </DetailModalCard>

        {/* Detalles secundarios plegables */}
        {hasExtraDetails && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowExtraDetails(v => !v)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50 border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              aria-expanded={showExtraDetails}
            >
              <span>{showExtraDetails ? 'Ocultar detalles' : 'Más detalles del activo'}</span>
              <ChevronDown size={14} className={`transition-transform duration-200 ${showExtraDetails ? 'rotate-180' : ''}`} />
            </button>

            {showExtraDetails && (
              <DetailModalCard className="mt-2 space-y-2.5 sm:space-y-3 border-t-0">
                {asset.color && (
                  <DetailModalRow label="Color / Cantidad">
                    <span className="text-[11px] sm:text-xs font-normal text-slate-600 uppercase">
                      {asset.color} (Cant: {asset.cantidad || 1})
                    </span>
                  </DetailModalRow>
                )}
                {asset.fecha_adquisicion && (
                  <DetailModalRow label="Fecha Adquisición">
                    <span className="text-[11px] sm:text-xs font-normal text-slate-600">
                      {new Date(String(asset.fecha_adquisicion).includes('T') ? String(asset.fecha_adquisicion) : `${asset.fecha_adquisicion}T12:00:00`).toLocaleDateString('es-PE')}
                    </span>
                  </DetailModalRow>
                )}
                {(asset.processor || asset.ram || asset.capacity || asset.almacenamiento || asset.operating_system) && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-2">Hardware & Cómputo</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                      {asset.processor && <div><span className="text-slate-400 block text-[8px] uppercase">Procesador</span><span className="text-[11px] text-slate-700 font-medium">{asset.processor}</span></div>}
                      {asset.ram && <div><span className="text-slate-400 block text-[8px] uppercase">RAM</span><span className="text-[11px] text-slate-700 font-medium">{asset.ram}</span></div>}
                      {(asset.capacity || asset.almacenamiento) && <div><span className="text-slate-400 block text-[8px] uppercase">Almacenamiento</span><span className="text-[11px] text-slate-700 font-medium">{asset.capacity || asset.almacenamiento}</span></div>}
                      {asset.operating_system && <div><span className="text-slate-400 block text-[8px] uppercase">Sistema Operativo</span><span className="text-[11px] text-slate-700 font-medium">{asset.operating_system}</span></div>}
                    </div>
                  </div>
                )}
                {(asset.tipo_impresion || asset.tecnologia_impresion || asset.resolucion) && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-2">Impresión</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                      {asset.tipo_impresion && <div><span className="text-slate-400 block text-[8px] uppercase">Tipo</span><span className="text-[11px] text-slate-700 font-medium uppercase">{asset.tipo_impresion}</span></div>}
                      {asset.tecnologia_impresion && <div><span className="text-slate-400 block text-[8px] uppercase">Tecnología</span><span className="text-[11px] text-slate-700 font-medium uppercase">{asset.tecnologia_impresion}</span></div>}
                      {asset.resolucion && <div><span className="text-slate-400 block text-[8px] uppercase">Resolución</span><span className="text-[11px] text-slate-700 font-medium uppercase">{asset.resolucion}</span></div>}
                    </div>
                  </div>
                )}
                {asset.imei && (
                  <DetailModalRow label="IMEI">
                    <span className="text-[11px] sm:text-xs font-normal text-slate-600 tabular-nums break-all">
                      {asset.imei}
                    </span>
                  </DetailModalRow>
                )}
                {asset.operator && (
                  <DetailModalRow label="Operador">
                    <span className="text-[11px] sm:text-xs font-normal text-slate-600 uppercase">
                      {asset.operator}
                    </span>
                  </DetailModalRow>
                )}
              </DetailModalCard>
            )}
          </div>
        )}

        {asset.status === 'maintenance' && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wide block">Equipo en Mantenimiento</span>
              <p className="text-[11px] text-amber-700 mt-0.5">En proceso de revisión técnica o reparación.</p>
            </div>
          </div>
        )}

        {hasMaintenance && (
          <button
            type="button"
            onClick={handleMaintenanceClick}
            className="mt-3 w-full p-3 bg-slate-900 text-white flex items-center justify-between gap-2 hover:bg-slate-800 transition-colors"
          >
            <span className="flex items-center gap-2 text-[10px] font-normal uppercase tracking-wider text-slate-300">
              <Wrench size={13} className="text-blue-400" />
              {maintenanceCount} registro{maintenanceCount > 1 ? 's' : ''} de mantenimiento
            </span>
            <ArrowRight size={14} className="text-blue-400" />
          </button>
        )}

        {asset.notes && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-100">
            <span className="text-[9px] font-normal text-amber-600 tracking-widest mb-1 flex items-center gap-1">
              <Star size={10} /> Observaciones
            </span>
            <p className="text-[11px] font-medium text-amber-900 leading-relaxed line-clamp-3">
              {asset.notes}
            </p>
          </div>
        )}
      </DetailModalBody>

      <DetailModalFooter>
        <button
          type="button"
          onClick={onClose}
          className="w-full sm:w-auto order-1 sm:order-2 px-6 py-3 sm:py-2.5 min-h-[44px] bg-[#002855] sm:bg-slate-200 text-white sm:text-slate-700 text-[10px] font-normal uppercase tracking-widest hover:bg-blue-800 sm:hover:bg-slate-300 transition-all"
        >
          Cerrar
        </button>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="w-full sm:w-auto order-3 sm:order-3 px-6 py-3 sm:py-2.5 min-h-[44px] bg-emerald-600 text-white text-[10px] font-normal uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
          >
            Editar Activo
          </button>
        )}
        <button
          type="button"
          onClick={handleViewFullFile}
          className="w-full sm:w-auto order-2 sm:order-1 px-6 py-3 sm:py-2.5 min-h-[44px] bg-blue-600 text-white text-[10px] font-normal uppercase tracking-widest hover:bg-blue-700 transition-all flex items-center justify-center gap-2 mr-auto sm:mr-0"
        >
          Ver ficha completa
          <ArrowRight size={13} />
        </button>
        <div className="hidden sm:block order-1 mr-auto" />
      </DetailModalFooter>
    </DetailModal>
  );
}

