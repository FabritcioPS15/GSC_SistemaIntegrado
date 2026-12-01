import { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Eye, FileText, Mail, Plus, RefreshCw, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../../compartido/servicios/supabase';
import type { SutranLetter } from '../../../compartido/servicios/supabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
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
import SutranLetterForm from '../formularios/FormularioCartaSutran';
import SutranNavigation from '../componentes/NavegacionSutran';

const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('es-PE');

export default function SutranLettersPage() {
  const { canEdit } = useAuth();
  const { success, error: notifyError, confirm } = useNotify();
  const [searchParams] = useSearchParams();
  const editable = canEdit('sutran');
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<SutranLetter>();
  const [viewingLetter, setViewingLetter] = useState<SutranLetter>();

  const { data, loading, error, refetch } = useSupabaseQuery<SutranLetter[]>(
    'sutran_letters:all',
    async () => {
      const result = await supabase.from('sutran_letters').select('*').order('issue_date', { ascending: false });
      return { data: result.data as SutranLetter[] | null, error: result.error };
    },
  );

  const filteredLetters = useMemo(() => {
    const letters = data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return letters;
    return letters.filter(letter =>
      letter.letter_number.toLowerCase().includes(term) ||
      letter.subject.toLowerCase().includes(term) ||
      (letter.recipient ?? '').toLowerCase().includes(term) ||
      letter.content.toLowerCase().includes(term),
    );
  }, [data, search]);

  const totalPages = Math.ceil(filteredLetters.length / itemsPerPage);
  const page = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedLetters = filteredLetters.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!viewingLetter) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setViewingLetter(undefined);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [viewingLetter]);

  const openNewLetter = () => {
    setEditingLetter(undefined);
    setFormOpen(true);
  };

  const handleSave = () => {
    setFormOpen(false);
    setEditingLetter(undefined);
    void refetch();
  };

  const handleDelete = async (letter: SutranLetter) => {
    const confirmed = await confirm(
      `Se eliminará la carta ${letter.letter_number}. Las presentaciones asociadas conservarán su registro, pero perderán el enlace a la carta.`,
      '¿Eliminar carta SUTRAN?',
    );
    if (!confirmed) return;
    try {
      const { error: deleteError } = await supabase.from('sutran_letters').delete().eq('id', letter.id);
      if (deleteError) throw deleteError;
      if (viewingLetter?.id === letter.id) setViewingLetter(undefined);
      await refetch();
      success('La carta SUTRAN se eliminó correctamente.');
    } catch (deleteError) {
      notifyError(deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar la carta SUTRAN.');
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#f8fafc]">
      <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
        <SutranNavigation />
        <ActionToolbar
          totalItems={filteredLetters.length}
          label="Cartas"
          searchComponent={
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <label htmlFor="sutran-letter-search" className="sr-only">Buscar cartas SUTRAN</label>
              <input
                id="sutran-letter-search"
                type="search"
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por número, asunto, destinatario o contenido"
                className="w-full py-3 pl-12 pr-4 text-[12px] font-semibold text-[#002855] bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#002855]/30 focus:ring-4 focus:ring-[#002855]/5 outline-none transition-all placeholder:text-slate-300"
              />
            </div>
          }
        >
          {editable && (
            <PrimaryButton icon={Plus} onClick={openNewLetter}>Nueva Carta</PrimaryButton>
          )}
        </ActionToolbar>

        {loading ? (
          <LoadingSpinner label="Cargando cartas SUTRAN..." />
        ) : error ? (
          <div className="border border-rose-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-rose-700">No se pudieron cargar las cartas SUTRAN.</p>
            <p className="mt-1 text-xs text-slate-500">{error instanceof Error ? error.message : 'Intente nuevamente.'}</p>
            <button type="button" onClick={() => void refetch()} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#002855] hover:underline">
              <RefreshCw size={14} /> Reintentar
            </button>
          </div>
        ) : filteredLetters.length === 0 ? (
          <div className="border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Mail size={36} className="mx-auto text-slate-300" />
            <h2 className="mt-4 text-sm font-semibold text-[#002855]">No hay cartas SUTRAN registradas</h2>
            <p className="mt-1 text-xs text-slate-500">
              {search ? 'No se encontraron coincidencias para la búsqueda.' : 'Registre la primera carta para poder relacionarla con una inspección.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={filteredLetters.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={value => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="divide-y divide-slate-100 md:hidden">
              {paginatedLetters.map(letter => (
                <div key={letter.id} className="space-y-3 p-4">
                  <button type="button" onClick={() => setViewingLetter(letter)} className="w-full text-left">
                    <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">{letter.letter_number}</span>
                    <span className="mt-1 block text-[13px] font-semibold text-[#002855]">{letter.subject}</span>
                    <span className="mt-1 block text-[11px] text-slate-500">{formatDate(letter.issue_date)} · {letter.recipient || 'Sin destinatario'}</span>
                  </button>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => setViewingLetter(letter)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                      <Eye size={14} /> Ver carta
                    </button>
                    {editable && (
                      <RowActions
                        onEdit={() => {
                          setEditingLetter(letter);
                          setFormOpen(true);
                        }}
                        onDelete={() => void handleDelete(letter)}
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
                    <TableHead>N°</TableHead>
                    <TableHead>Número</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Asunto</TableHead>
                    <TableHead>Destinatario</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLetters.map((letter, index) => (
                    <TableRow key={letter.id} onClick={() => setViewingLetter(letter)} className="cursor-pointer">
                      <TableCell><span className="text-[11px] text-slate-400">{(page - 1) * itemsPerPage + index + 1}</span></TableCell>
                      <TableCell><span className="text-[13px] font-semibold text-[#002855]">{letter.letter_number}</span></TableCell>
                      <TableCell><span className="text-[12px] text-slate-600">{formatDate(letter.issue_date)}</span></TableCell>
                      <TableCell><span className="block max-w-[320px] truncate text-[13px] font-semibold text-slate-700" title={letter.subject}>{letter.subject}</span></TableCell>
                      <TableCell><span className="block max-w-[220px] truncate text-[12px] text-slate-600">{letter.recipient || '—'}</span></TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <button type="button" onClick={event => { event.stopPropagation(); setViewingLetter(letter); }} className="p-2 text-slate-500 hover:bg-slate-100 hover:text-[#002855]" title="Ver carta"><Eye size={15} /></button>
                          {editable && (
                            <RowActions
                              onEdit={event => {
                                event.stopPropagation();
                                setEditingLetter(letter);
                                setFormOpen(true);
                              }}
                              onDelete={event => {
                                event.stopPropagation();
                                void handleDelete(letter);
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

      {formOpen && <SutranLetterForm letter={editingLetter} onSave={handleSave} onClose={() => setFormOpen(false)} />}

      {viewingLetter && (
        <DetailModal maxWidth="3xl" onClose={() => setViewingLetter(undefined)} closeOnBackdrop>
          <DetailModalHeader>
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-white/10 text-white"><Mail size={20} /></div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-white">Carta {viewingLetter.letter_number}</h2>
                <p className="mt-0.5 text-[10px] uppercase tracking-widest text-blue-200">Detalle de correspondencia SUTRAN</p>
              </div>
            </div>
            <button type="button" onClick={() => setViewingLetter(undefined)} className="p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Cerrar detalle">×</button>
          </DetailModalHeader>
          <DetailModalBody>
            <div className="space-y-6">
              <DetailModalSection title="Identificación">
                <div className="space-y-3 border border-slate-200 bg-slate-50 p-4">
                  <DetailModalRow label="Número"><span className="text-[13px] font-semibold text-[#002855]">{viewingLetter.letter_number}</span></DetailModalRow>
                  <DetailModalRow label="Fecha de emisión"><span className="text-[12px] text-slate-700">{formatDate(viewingLetter.issue_date)}</span></DetailModalRow>
                  <DetailModalRow label="Destinatario"><span className="text-[12px] text-slate-700">{viewingLetter.recipient || 'No especificado'}</span></DetailModalRow>
                </div>
              </DetailModalSection>
              <DetailModalSection title="Asunto">
                <p className="text-[14px] font-semibold text-slate-800">{viewingLetter.subject}</p>
              </DetailModalSection>
              <DetailModalSection title="Contenido">
                <div className="whitespace-pre-wrap border border-slate-200 bg-white p-5 text-[12px] leading-relaxed text-slate-700">
                  {viewingLetter.content || 'Sin contenido.'}
                </div>
              </DetailModalSection>
              <DetailModalSection title="Vinculación con inspecciones">
                <Link
                  to={`/sutran/presentados?letter=${viewingLetter.id}`}
                  className="flex items-center justify-between gap-4 border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-[#002855]/30 hover:bg-slate-100"
                >
                  <span className="flex items-center gap-3">
                    <ClipboardCheck size={18} className="text-[#002855]" />
                    <span>
                      <span className="block text-[12px] font-semibold text-[#002855]">Ver presentaciones relacionadas</span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">Consulta las entregas asociadas a esta carta SUTRAN.</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-lg text-slate-400">→</span>
                </Link>
              </DetailModalSection>
            </div>
          </DetailModalBody>
          <DetailModalFooter>
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-400"><FileText size={14} /> Carta SUTRAN</span>
            {editable && (
              <button
                type="button"
                onClick={() => {
                  setEditingLetter(viewingLetter);
                  setViewingLetter(undefined);
                  setFormOpen(true);
                }}
                className="bg-[#002855] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-white hover:bg-blue-800"
              >
                Editar Carta
              </button>
            )}
          </DetailModalFooter>
        </DetailModal>
      )}
    </div>
  );
}
