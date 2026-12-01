import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Package, 
  MapPin, 
  User, 
  QrCode, 
  ExternalLink, 
  Edit3, 
  UserCheck, 
  ArrowRightLeft, 
  Wrench, 
  AlertTriangle, 
  Printer, 
  X, 
  Tag, 
  Copy, 
  Check, 
  Building2, 
  ShieldCheck, 
  Maximize2 
} from 'lucide-react';
import { AssetWithDetails } from '../../../compartido/servicios/supabase';
import { getEstadoOperativoConfig, getCondicionFisicaConfig } from '../constantes/inventario.constantes.ts';
import { imprimirEtiquetaActivo, generarQRDataUrl } from '../../../compartido/utilidades/utilidadesQR';

interface ModalConsultaRapidaProps {
  asset: AssetWithDetails;
  onClose: () => void;
  onEdit?: (asset: AssetWithDetails) => void;
  onAsignar?: (asset: AssetWithDetails) => void;
  onTransferir?: (asset: AssetWithDetails) => void;
  onMantenimiento?: (asset: AssetWithDetails) => void;
  onIncidencia?: (asset: AssetWithDetails) => void;
}

export default function ModalConsultaRapidaActivo({
  asset,
  onClose,
  onEdit,
  onAsignar,
  onTransferir,
  onMantenimiento,
  onIncidencia,
}: ModalConsultaRapidaProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');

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
  const foto = asset.image_url || (asset.galeria_imagenes && asset.galeria_imagenes[0]);

  const estadoOp = getEstadoOperativoConfig(asset.estado_operativo || asset.estado_uso);
  const condFis = getCondicionFisicaConfig(asset.condicion_fisica || asset.condicion);

  useEffect(() => {
    const scanUrl = `${window.location.origin}/inventory/activo/${asset.id}`;
    generarQRDataUrl(scanUrl, { width: 140, margin: 1 }).then(setQrUrl);
  }, [asset.id]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleVerFicha = () => {
    onClose();
    navigate(`/inventory/activo/${asset.id}`);
  };

  const handlePrintLabel = () => {
    imprimirEtiquetaActivo(asset);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Cabecera estilizada */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-4 sm:p-5 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title="Cerrar ventana"
          >
            <X size={20} />
          </button>

          <div className="flex items-start gap-3.5 pr-8">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0 shadow-inner">
              <Package size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {categoria}
                </span>
                <span className="text-[10px] text-slate-300">
                  • {subcategoria}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-1 leading-snug truncate" title={nombre}>
                {nombre}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-mono font-bold text-blue-200 bg-white/10 px-2 py-0.5 rounded flex items-center gap-1.5">
                  <Tag size={12} className="text-blue-300" />
                  {codigo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors text-xs flex items-center gap-1"
                  title="Copiar código patrimonial"
                >
                  {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Cuerpo del modal de consulta rápida */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Fila principal: Foto, QR y Estados */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {/* Foto del activo */}
            <div className="sm:col-span-4 flex justify-center">
              <div className="w-full max-w-[160px] h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 relative group flex items-center justify-center">
                {foto ? (
                  <img
                    src={foto}
                    alt={nombre}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                    <Package size={32} className="stroke-[1.5] text-slate-300 mb-1" />
                    <span className="text-[10px] text-slate-400">Sin fotografía</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleVerFicha}
                  className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1"
                >
                  <Maximize2 size={14} />
                  Ver galería
                </button>
              </div>
            </div>

            {/* Datos de estado e identificación */}
            <div className="sm:col-span-5 space-y-2.5">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Estado Operativo
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${estadoOp.bg}`}>
                  <span className={`w-2 h-2 rounded-full bg-current`} />
                  {estadoOp.label}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Condición Física
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${condFis.bg}`}>
                  <ShieldCheck size={13} />
                  {condFis.label}
                </span>
              </div>

              <div className="text-xs text-slate-600">
                <span className="text-slate-400">Serie:</span>{' '}
                <span className="font-mono font-medium text-slate-800">{serie}</span>
              </div>
            </div>

            {/* Código QR rápido */}
            <div className="sm:col-span-3 flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200/80">
              {qrUrl ? (
                <img src={qrUrl} alt="QR" className="w-20 h-20 object-contain rounded" />
              ) : (
                <QrCode size={48} className="text-slate-300 animate-pulse" />
              )}
              <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
                QR Patrimonial
              </span>
            </div>
          </div>

          {/* Grilla de datos técnicos y ubicación */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block mb-0.5">Marca y Modelo</span>
              <p className="font-medium text-slate-800 truncate" title={`${marca} ${modelo}`}>
                {marca} <span className="text-slate-500">• {modelo}</span>
              </p>
            </div>

            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block mb-0.5 flex items-center gap-1">
                <User size={11} className="text-blue-500" /> Responsable
              </span>
              <p className="font-medium text-slate-800 truncate" title={responsable}>
                {responsable}
              </p>
            </div>

            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block mb-0.5 flex items-center gap-1">
                <Building2 size={11} className="text-slate-500" /> Sede y Área
              </span>
              <p className="font-medium text-slate-800 truncate" title={`${sede} / ${area}`}>
                {sede} <span className="text-slate-500">• {area}</span>
              </p>
            </div>

            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block mb-0.5 flex items-center gap-1">
                <MapPin size={11} className="text-rose-500" /> Ubicación Específica
              </span>
              <p className="font-medium text-slate-800 truncate" title={ubicacion}>
                {ubicacion}
              </p>
            </div>
          </div>

          {/* Acciones Rápidas */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Acciones Rápidas
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleVerFicha}
                className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
              >
                <ExternalLink size={14} />
                Ver Ficha Completa
              </button>

              {onEdit && (
                <button
                  type="button"
                  onClick={() => { onClose(); onEdit(asset); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  <Edit3 size={14} className="text-slate-600" />
                  Editar
                </button>
              )}

              {onAsignar && (
                <button
                  type="button"
                  onClick={() => { onClose(); onAsignar(asset); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  <UserCheck size={14} className="text-blue-600" />
                  Asignar
                </button>
              )}

              {onTransferir && (
                <button
                  type="button"
                  onClick={() => { onClose(); onTransferir(asset); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  <ArrowRightLeft size={14} className="text-indigo-600" />
                  Transferir
                </button>
              )}

              {onMantenimiento && (
                <button
                  type="button"
                  onClick={() => { onClose(); onMantenimiento(asset); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  <Wrench size={14} className="text-amber-600" />
                  Mantenimiento
                </button>
              )}

              {onIncidencia && (
                <button
                  type="button"
                  onClick={() => { onClose(); onIncidencia(asset); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  <AlertTriangle size={14} className="text-rose-600" />
                  Incidencia
                </button>
              )}

              <button
                type="button"
                onClick={handlePrintLabel}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              >
                <Printer size={14} className="text-emerald-600" />
                Imprimir Etiqueta
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
