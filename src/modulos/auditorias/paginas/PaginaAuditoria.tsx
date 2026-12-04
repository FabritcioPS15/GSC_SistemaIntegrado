import { useEffect, useMemo, useState } from 'react';
import { Activity, Clock3, Eye, Filter, RefreshCw, Search, Shield, User, X } from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import LoadingSpinner from '../../../compartido/componentes/interfaz/IndicadorCarga';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../compartido/componentes/interfaz/Tabla';

type AuditLogRow = {
  id: string;
  user_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: any;
  created_at: string;
  users?: {
    id: string;
    full_name?: string;
    email?: string;
    role?: string;
  } | null;
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Creó',
  INSERT: 'Creó',
  UPDATE: 'Actualizó',
  DELETE: 'Eliminó',
  UPSERT: 'Guardó',
  LOGIN: 'Inició sesión',
  LOGOUT: 'Cerró sesión',
};

const ACTION_STYLES: Record<string, string> = {
  CREATE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INSERT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPDATE: 'bg-blue-50 text-blue-700 border-blue-200',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
  UPSERT: 'bg-amber-50 text-amber-700 border-amber-200',
  LOGIN: 'bg-violet-50 text-violet-700 border-violet-200',
  LOGOUT: 'bg-slate-50 text-slate-700 border-slate-200',
};

const ENTITY_LABELS: Record<string, string> = {
  assets: 'Activos',
  users: 'Usuarios',
  tickets: 'Tickets',
  ticket_comments: 'Comentarios de ticket',
  maintenance_records: 'Mantenimiento',
  locations: 'Sedes',
  companies: 'Empresas',
  servers: 'Servidores',
  cameras: 'Cámaras',
  shipments: 'Envíos',
  spare_parts: 'Repuestos',
  quotations: 'Cotizaciones',
  requests: 'Solicitudes',
  branch_audits: 'Auditorías de sede',
  inventory_audits: 'Auditorías de inventario',
  audit_logs: 'Auditoría',
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

function getActionLabel(action: string) {
  return ACTION_LABELS[action?.toUpperCase()] || action || 'Acción';
}

function getActionStyle(action: string) {
  return ACTION_STYLES[action?.toUpperCase()] || 'bg-slate-50 text-slate-700 border-slate-200';
}

function getEntityLabel(entityType: string) {
  return ENTITY_LABELS[entityType] || entityType || '—';
}

function getSummary(log: AuditLogRow) {
  const d = log.details || {};
  return (
    d.summary ||
    d.actor_name && `${d.actor_name} (${log.action})` ||
    d.record_key ||
    log.entity_id ||
    'Sin detalle'
  );
}

function getActorName(log: AuditLogRow) {
  return (
    log.users?.full_name ||
    log.details?.actor_name ||
    log.users?.email ||
    log.details?.actor_email ||
    (log.user_id ? `Usuario ${String(log.user_id).slice(0, 8)}` : 'Sistema')
  );
}

function getActorEmail(log: AuditLogRow) {
  return log.users?.email || log.details?.actor_email || '';
}

function getActorRole(log: AuditLogRow) {
  return log.users?.role || log.details?.actor_role || '';
}

export default function Audit() {
  const { error: notifyError } = useNotify();
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [entityFilter, setEntityFilter] = useState('all');
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const fetchLogs = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const withUser = await supabase
        .from('audit_logs')
        .select('id, user_id, action, entity_type, entity_id, details, created_at, users(id, full_name, email, role)')
        .order('created_at', { ascending: false })
        .limit(500);

      if (!withUser.error) {
        setLogs((withUser.data || []) as AuditLogRow[]);
        return;
      }

      console.warn('No se pudo cargar audit_logs con relación users, reintentando sin join:', withUser.error);
      const plain = await supabase
        .from('audit_logs')
        .select('id, user_id, action, entity_type, entity_id, details, created_at')
        .order('created_at', { ascending: false })
        .limit(500);

      if (plain.error) throw plain.error;
      setLogs((plain.data || []) as AuditLogRow[]);
    } catch (err: any) {
      console.error('Error cargando auditoría del sistema:', err);
      notifyError('Error al cargar auditoría: ' + (err?.message || 'Error desconocido'));
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const actionOptions = useMemo(() => {
    const values = Array.from(new Set(logs.map(l => l.action).filter(Boolean)));
    return values.sort();
  }, [logs]);

  const entityOptions = useMemo(() => {
    const values = Array.from(new Set(logs.map(l => l.entity_type).filter(Boolean)));
    return values.sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      if (entityFilter !== 'all' && log.entity_type !== entityFilter) return false;
      if (!q) return true;

      const haystack = [
        getActorName(log),
        getActorEmail(log),
        getActorRole(log),
        log.action,
        getActionLabel(log.action),
        log.entity_type,
        getEntityLabel(log.entity_type),
        log.entity_id,
        getSummary(log),
        JSON.stringify(log.details || {}),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [logs, searchTerm, actionFilter, entityFilter]);

  const stats = useMemo(() => {
    const total = logs.length;
    const creates = logs.filter(l => ['CREATE', 'INSERT'].includes((l.action || '').toUpperCase())).length;
    const updates = logs.filter(l => (l.action || '').toUpperCase() === 'UPDATE').length;
    const deletes = logs.filter(l => (l.action || '').toUpperCase() === 'DELETE').length;
    return { total, creates, updates, deletes };
  }, [logs]);

  return (
    <div className="flex flex-col h-full bg-[#f8f9fc]">
      <div className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#002855] p-2.5 text-white rounded-lg">
              <Shield size={20} />
            </div>
            <div>
              <h1 className="text-lg font-black text-[#002855] uppercase tracking-tight">Auditoría del Sistema</h1>
              <p className="text-[11px] font-bold text-slate-400">Registro de acciones realizadas por los usuarios (crear, editar, eliminar y más)</p>
            </div>
          </div>

          <button
            onClick={() => fetchLogs(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-[11px] font-black uppercase tracking-widest hover:bg-slate-50 disabled:opacity-60 rounded-lg"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Total eventos</p>
            <p className="text-2xl font-black text-[#002855] mt-1">{stats.total}</p>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600">Creaciones</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.creates}</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-blue-600">Actualizaciones</p>
            <p className="text-2xl font-black text-blue-700 mt-1">{stats.updates}</p>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-rose-600">Eliminaciones</p>
            <p className="text-2xl font-black text-rose-700 mt-1">{stats.deletes}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por usuario, acción, módulo o detalle..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#002855]/30"
            />
          </div>

          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#002855]/30"
            >
              <option value="all">Todas las acciones</option>
              {actionOptions.map((action) => (
                <option key={action} value={action}>{getActionLabel(action)} ({action})</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Activity size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#002855]/30"
            >
              <option value="all">Todos los módulos</option>
              {entityOptions.map((entity) => (
                <option key={entity} value={entity}>{getEntityLabel(entity)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <LoadingSpinner label="Cargando auditoría del sistema..." />
        ) : filteredLogs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
            <Shield size={36} className="mx-auto text-slate-200 mb-3" />
            <p className="text-sm font-bold text-slate-500">No hay registros de auditoría para mostrar</p>
            <p className="text-xs text-slate-400 mt-1">Las acciones nuevas aparecerán aquí automáticamente.</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Módulo</TableHead>
                    <TableHead>Detalle</TableHead>
                    <TableHead className="text-right">Ver</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-slate-50">
                      <TableCell className="whitespace-nowrap text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Clock3 size={13} className="text-slate-400" />
                          {formatDateTime(log.created_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2 min-w-[180px]">
                          <div className="mt-0.5 p-1.5 rounded bg-slate-100 text-slate-500">
                            <User size={13} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{getActorName(log)}</p>
                            <p className="text-[11px] text-slate-400 truncate">{getActorEmail(log) || getActorRole(log) || '—'}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[10px] font-black uppercase tracking-wide ${getActionStyle(log.action)}`}>
                          {getActionLabel(log.action)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-[140px]">
                          <p className="text-xs font-semibold text-slate-800">{getEntityLabel(log.entity_type)}</p>
                          <p className="text-[11px] text-slate-400 truncate">{log.entity_type}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-[260px] max-w-[420px]">
                          <p className="text-xs text-slate-700 truncate">{String(getSummary(log))}</p>
                          {log.entity_id && <p className="text-[11px] text-slate-400 truncate">ID: {log.entity_id}</p>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:text-[#002855] hover:bg-slate-50"
                          title="Ver detalle"
                        >
                          <Eye size={14} />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <button
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="w-full text-left p-4 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{getActorName(log)}</p>
                      <p className="text-[11px] text-slate-400 truncate">{getEntityLabel(log.entity_type)} · {formatDateTime(log.created_at)}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center px-2 py-1 rounded-md border text-[9px] font-black uppercase tracking-wide ${getActionStyle(log.action)}`}>
                      {getActionLabel(log.action)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">{String(getSummary(log))}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelectedLog(null)}>
          <div className="bg-white w-full max-w-3xl rounded-xl border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-black text-[#002855] uppercase tracking-wide">Detalle de auditoría</h3>
                <p className="text-xs text-slate-400 mt-1">{formatDateTime(selectedLog.created_at)}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Usuario</p>
                  <p className="text-sm font-semibold text-slate-800 mt-1">{getActorName(selectedLog)}</p>
                  <p className="text-xs text-slate-500">{getActorEmail(selectedLog) || 'Sin correo'}</p>
                  <p className="text-xs text-slate-500">{getActorRole(selectedLog) || 'Sin rol'}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Acción</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[10px] font-black uppercase tracking-wide ${getActionStyle(selectedLog.action)}`}>
                      {getActionLabel(selectedLog.action)}
                    </span>
                    <span className="text-xs text-slate-500">{selectedLog.action}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2"><span className="font-semibold">Módulo:</span> {getEntityLabel(selectedLog.entity_type)} ({selectedLog.entity_type})</p>
                  <p className="text-xs text-slate-500"><span className="font-semibold">ID registro:</span> {selectedLog.entity_id || '—'}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Resumen</p>
                <p className="text-sm text-slate-700 break-words">{String(getSummary(selectedLog))}</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Detalle técnico (JSON)</p>
                <pre className="text-xs text-slate-200 overflow-auto whitespace-pre-wrap break-words">
{JSON.stringify(selectedLog.details || {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
