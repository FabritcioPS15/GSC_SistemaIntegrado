import { useEffect, useMemo, useState } from 'react';
import { Building2, Calendar, ClipboardCheck, Eye, FileText, Link2, MapPin, Plus, RefreshCw, Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../../compartido/servicios/supabase';
import type { SutranInspectionPresentation } from '../../../compartido/servicios/supabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import { useAllowedLocations } from '../../../compartido/ganchos/useSedesPermitidas';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useSupabaseQuery } from '../../../compartido/ganchos/useConsultaSupabase';
import ActionToolbar from '../../../compartido/componentes/interfaz/BarraHerramientasAcciones';
import LoadingSpinner from '../../../compartido/componentes/interfaz/IndicadorCarga';
import Pagination from '../../../compartido/componentes/interfaz/Paginacion';
import PrimaryButton from '../../../compartido/componentes/interfaz/BotonPrincipal';
import RowActions from '../../../compartido/componentes/interfaz/AccionesFila';
import DetailModal, {
  DetailModalBody,
  DetailModalFooter,
  DetailModalHeader,
  DetailModalRow,
  DetailModalSection,
} from '../../../compartido/componentes/interfaz/ModalDetalle';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../compartido/componentes/interfaz/Tabla';
import SutranInspectionPresentationForm from '../formularios/FormularioPresentacionInspeccionSutran';
import SutranNavigation from '../componentes/NavegacionSutran';

const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('es-PE');

export default function SutranInspectionPresentationsPage() {
  const { canEdit, hasPermission } = useAuth();
  const allowedLocations = useAllowedLocations();
  const { success, error: notifyError, confirm } = useNotify();
  const [searchParams, setSearchParams] = useSearchParams();
  const visitFilter = searchParams.get('visit') ?? '';
  const letterFilter = searchParams.get('letter') ?? '';
  const editable = canEdit('sutran');
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPresentation, setEditingPresentation] = useState<SutranInspectionPresentation>();
  const [viewingPresentation, setViewingPresentation] = useState<SutranInspectionPresentation>();

  const { data, loading, error, refetch } = useSupabaseQuery<SutranInspectionPresentation[]>(
    'sutran_inspection_presentations:all',
    async () => {
      const result = await supabase
        .from('sutran_inspection_presentations')
        .select('*, sutran_visits(id, visit_date, location_name, location_id, inspector_name), sutran_letters(id, letter_number, subject)')
        .order('presentation_date', { ascending: false });
      return { data: result.data as SutranInspectionPresentation[] | null, error: result.error };
    },
  );

  const filteredPresentations = useMemo(() => {
    // Restricción por sede: la presentación hereda la sede de su visita vinculada
    const scoped = allowedLocations !== null
      ? (data ?? []).filter(p => !p.visit?.location_id || allowedLocations.includes(p.visit.location_id))
      : (data ?? []);
    const presentations = scoped;
    const term = search.trim().toLowerCase();
    if (!term && !visitFilter && !letterFilter) return presentations;
    return presentations.filter(presentation => {
      if (visitFilter && presentation.visit_id !== visitFilter) return false;
      if (letterFilter && presentation.letter_id !== letterFilter) return false;
      if (!term) return true;
      return (
        presentation.description.toLowerCase().includes(term) ||
        (presentation.notes ?? '').toLowerCase().includes(term) ||
        (presentation.visit?.location_name ?? '').toLowerCase().includes(term) ||
        (presentation.visit?.inspector_name ?? '').toLowerCase().includes(term) ||
        (presentation.letter?.letter_number ?? '').toLowerCase().includes(term) ||
        (presentation.letter?.subject ?? '').toLowerCase().includes(term)
      );
    });
  }, [data, search, visitFilter, letterFilter, allowedLocations]);

  const totalPages = Math.ceil(filteredPresentations.length / itemsPerPage);
  const page = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedPresentations = filteredPresentations.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const linkedVisit = data?.find(presentation => presentation.visit_id === visitFilter)?.visit;
  const linkedLetter = data?.find(presentation => presentation.letter_id === letterFilter)?.letter;

  const clearRelatedFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('visit');
    nextParams.delete('letter');
    setSearchParams(nextParams, { replace: true });
    setCurrentPage(1);
  };

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!viewingPresentation) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setViewingPresentation(undefined);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [viewingPresentation]);

  const openNewPresentation = () => {
    setEditingPresentation(undefined);
    setFormOpen(true);
  };

  const handleSave = () => {
    setFormOpen(false);
    setEditingPresentation(undefined);
    void refetch();
  };

  const handleDelete = async (presentation: SutranInspectionPresentation) => {
    const confirmed = await confirm('Esta acción no se puede deshacer.', '¿Eliminar presentación?');
    if (!confirmed) return;
    try {
      const { error: deleteError } = await supabase.from('sutran_inspection_presentations').delete().eq('id', presentation.id);
      if (deleteError) throw deleteError;
      if (viewingPresentation?.id === presentation.id) setViewingPresentation(undefined);
      await refetch();
      success('La presentación se eliminó correctamente.');
    } catch (deleteError) {
      notifyError(deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar la presentación.');
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#f8fafc]">
      <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
        <SutranNavigation />
        <ActionToolbar
          totalItems={filteredPresentations.length}
          label="Presentaciones"
          searchComponent={
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <label htmlFor="sutran-presentation-search" className="sr-only">Buscar presentaciones</label>
              <input
                id="sutran-presentation-search"
                type="search"
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por visita, carta, documento u observaciones"
                className="w-full py-3 pl-12 pr-4 text-[12px] font-semibold text-[#002855] bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#002855]/30 focus:ring-4 focus:ring-[#002855]/5 outline-none transition-all placeholder:text-slate-300"
              />
            </div>
          }
        >
          {editable && (
            <PrimaryButton icon={Plus} onClick={openNewPresentation}>Nueva Presentación</PrimaryButton>
          )}
        </ActionToolbar>

        {(visitFilter || letterFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-blue-100 bg-blue-50 px-4 py-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#002855]">
              <Link2 size={15} />
              <span>
                {visitFilter
                  ? `Presentaciones de la visita${linkedVisit?.location_name ? ` · ${linkedVisit.location_name}` : ''}`
                  : `Presentaciones de la carta${linkedLetter?.letter_number ? ` · ${linkedLetter.letter_number}` : ''}`}
              </span>
            </div>
            <button
              type="button"
              onClick={clearRelatedFilters}
              className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#002855]"
            >
              <X size={13} /> Ver todas
            </button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Cargando presentaciones en inspecciones..." />
        ) : error ? (
          <div className="border border-rose-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-rose-700">No se pudieron cargar las presentaciones.</p>
            <p className="mt-1 text-xs text-slate-500">{error instanceof Error ? error.message : 'Intente nuevamente.'}</p>
            <button type="button" onClick={() => void refetch()} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#002855] hover:underline">
              <RefreshCw size={14} /> Reintentar
            </button>
          </div>
        ) : filteredPresentations.length === 0 ? (
          <div className="border border-slate-200 bg-white p-12 text-center shadow-sm">
            <ClipboardCheck size={36} className="mx-auto text-slate-300" />
            <h2 className="mt-4 text-sm font-semibold text-[#002855]">No hay presentaciones registradas</h2>
            <p className="mt-1 text-xs text-slate-500">
              {search || visitFilter || letterFilter ? 'No se encontraron presentaciones con los filtros seleccionados.' : 'Registre lo presentado durante una visita SUTRAN.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={filteredPresentations.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={value => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="divide-y divide-slate-100 md:hidden">
              {paginatedPresentations.map(presentation => (
                <div key={presentation.id} className="space-y-3 p-4">
                  <button type="button" onClick={() => setViewingPresentation(presentation)} className="w-full text-left">
                    <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">{formatDate(presentation.presentation_date)}</span>
                    <span className="mt-1 block text-[13px] font-semibold text-[#002855]">{presentation.description}</span>
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><Building2 size={12} /> {presentation.visit?.location_name || 'Visita no disponible'}</span>
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><FileText size={12} /> {presentation.letter?.letter_number || 'Sin carta relacionada'}</span>
                  </button>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => setViewingPresentation(presentation)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600"><Eye size={14} /> Ver detalle</button>
                    {editable && (
                      <RowActions
                        onEdit={() => {
                          setEditingPresentation(presentation);
                          setFormOpen(true);
                        }}
                        onDelete={() => void handleDelete(presentation)}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Visita SUTRAN</TableHead>
                    <TableHead>Carta Relacionada</TableHead>
                    <TableHead>Presentación</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPresentations.map(presentation => (
                    <TableRow key={presentation.id} onClick={() => setViewingPresentation(presentation)} className="cursor-pointer">
                      <TableCell><span className="whitespace-nowrap text-[12px] text-slate-600">{formatDate(presentation.presentation_date)}</span></TableCell>
                      <TableCell>
                        <div className="min-w-[190px]">
                          <span className="block text-[13px] font-semibold text-[#002855]">{presentation.visit?.location_name || 'Visita no disponible'}</span>
                          <span className="mt-0.5 block text-[10px] text-slate-500">
                            {presentation.visit ? `${formatDate(presentation.visit.visit_date)} · ${presentation.visit.inspector_name}` : 'Registro relacionado eliminado'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {presentation.letter ? (
                          <div className="min-w-[170px]">
                            <span className="block text-[12px] font-semibold text-slate-700">{presentation.letter.letter_number}</span>
                            <span className="mt-0.5 block max-w-[220px] truncate text-[10px] text-slate-500">{presentation.letter.subject}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] italic text-slate-400">Sin carta</span>
                        )}
                      </TableCell>
                      <TableCell><span className="block max-w-[300px] truncate text-[13px] font-semibold text-slate-700" title={presentation.description}>{presentation.description}</span></TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <button type="button" onClick={event => { event.stopPropagation(); setViewingPresentation(presentation); }} className="p-2 text-slate-500 hover:bg-slate-100 hover:text-[#002855]" title="Ver detalle"><Eye size={15} /></button>
                          {editable && (
                            <RowActions
                              onEdit={event => {
                                event.stopPropagation();
                                setEditingPresentation(presentation);
                                setFormOpen(true);
                              }}
                              onDelete={event => {
                                event.stopPropagation();
                                void handleDelete(presentation);
                              }}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

      {formOpen && <SutranInspectionPresentationForm presentation={editingPresentation} onSave={handleSave} onClose={() => setFormOpen(false)} />}

      {viewingPresentation && (
        <DetailModal maxWidth="3xl" onClose={() => setViewingPresentation(undefined)} closeOnBackdrop>
          <DetailModalHeader>
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-white/10 text-white"><ClipboardCheck size={20} /></div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-white">Presentación en Inspección</h2>
                <p className="mt-0.5 text-[10px] uppercase tracking-widest text-blue-200">Detalle del registro SUTRAN</p>
              </div>
            </div>
            <button type="button" onClick={() => setViewingPresentation(undefined)} className="p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Cerrar detalle">×</button>
          </DetailModalHeader>
          <DetailModalBody>
            <div className="space-y-6">
              <DetailModalSection title="Visita SUTRAN Obligatoria">
                <div className="space-y-3 border border-slate-200 bg-slate-50 p-4">
                  <DetailModalRow label="Sede"><span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#002855]"><Building2 size={13} /> {viewingPresentation.visit?.location_name || 'No disponible'}</span></DetailModalRow>
                  <DetailModalRow label="Fecha de visita"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Calendar size={13} /> {viewingPresentation.visit ? formatDate(viewingPresentation.visit.visit_date) : 'No disponible'}</span></DetailModalRow>
                  <DetailModalRow label="Inspector"><span className="text-[12px] text-slate-700">{viewingPresentation.visit?.inspector_name || 'No disponible'}</span></DetailModalRow>
                  {viewingPresentation.visit && (
                    <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                      <Link
                        to={`/sutran?location=${viewingPresentation.visit.id}`}
                        className="inline-flex items-center gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#002855] transition-colors hover:bg-slate-200"
                      >
                        <ClipboardCheck size={13} /> Abrir visita
                      </Link>
                      {hasPermission('locations') && (
                        <Link
                          to="/locations"
                          className="inline-flex items-center gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-600 transition-colors hover:bg-slate-200"
                        >
                          <MapPin size={13} /> Abrir Sedes
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </DetailModalSection>
              <DetailModalSection title="Carta SUTRAN">
                {viewingPresentation.letter ? (
                  <div className="space-y-2 border border-slate-200 bg-white p-4">
                    <p className="text-[13px] font-semibold text-[#002855]">{viewingPresentation.letter.letter_number}</p>
                    <p className="text-[12px] text-slate-600">{viewingPresentation.letter.subject}</p>
                    <Link
                      to={`/sutran/cartas?search=${encodeURIComponent(viewingPresentation.letter.letter_number)}`}
                      className="inline-flex items-center gap-2 pt-2 text-[10px] font-semibold uppercase tracking-wider text-[#002855] hover:underline"
                    >
                      <FileText size={13} /> Abrir carta relacionada
                    </Link>
                  </div>
                ) : (
                  <p className="border border-slate-200 bg-slate-50 p-4 text-[12px] italic text-slate-500">Esta presentación no tiene una carta relacionada.</p>
                )}
              </DetailModalSection>
              <DetailModalSection title="Presentación">
                <div className="space-y-4 border border-slate-200 bg-white p-4">
                  <DetailModalRow label="Fecha de presentación"><span className="text-[12px] font-semibold text-slate-700">{formatDate(viewingPresentation.presentation_date)}</span></DetailModalRow>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Documento o entrega</p>
                    <p className="mt-1 text-[13px] font-semibold text-slate-800">{viewingPresentation.description}</p>
                  </div>
                  {viewingPresentation.notes && (
                    <div className="border-t border-slate-100 pt-3">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Observaciones</p>
                      <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-slate-600">{viewingPresentation.notes}</p>
                    </div>
                  )}
                </div>
              </DetailModalSection>
            </div>
          </DetailModalBody>
          <DetailModalFooter>
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-400"><Link2 size={14} /> Vinculado a una visita</span>
            {editable && (
              <button
                type="button"
                onClick={() => {
                  setEditingPresentation(viewingPresentation);
                  setViewingPresentation(undefined);
                  setFormOpen(true);
                }}
                className="bg-[#002855] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-white hover:bg-blue-800"
              >
                Editar Presentación
              </button>
            )}
          </DetailModalFooter>
        </DetailModal>
      )}
    </div>
  );
}
