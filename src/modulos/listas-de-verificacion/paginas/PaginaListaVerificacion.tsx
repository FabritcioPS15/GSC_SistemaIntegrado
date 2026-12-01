import { useEffect, useState, useMemo, useCallback } from 'react';
import { Car, ChevronRight, Stethoscope, GraduationCap, FileText, ExternalLink, Edit, MapPin, Search, X, ListChecks, FolderOpen, Plus, MessageSquareWarning, Trash2, Settings2, Check } from 'lucide-react';
import { supabase, Location } from '../../../compartido/servicios/supabase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import LocationForm from '../../sedes/formularios/FormularioSede';
import ActionToolbar from '../../../compartido/componentes/interfaz/BarraHerramientasAcciones';
import ActionsDropdown from '../../../compartido/componentes/interfaz/MenuDesplegableAcciones';
import { useSelectionMode } from '../../../compartido/ganchos/useModoSeleccion';
import FilterBar from '../../../compartido/componentes/interfaz/BarraFiltros';
import ViewToggle from '../../../compartido/componentes/interfaz/AlternadorVista';
import DetailModal, {
   DetailModalHeader,
   DetailModalBody,
} from '../../../compartido/componentes/interfaz/ModalDetalle';
import Pagination from '../../../compartido/componentes/interfaz/Paginacion';

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableActionButton } from '../../../compartido/componentes/interfaz/Tabla';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { Building2 } from 'lucide-react';
import { generateExcel, generatePDF } from '../../../compartido/utilidades/utilidadesExportacion';

export default function Checklist({ type }: { type?: string }) {
   const navigate = useNavigate();
   const { canEdit, user } = useAuth();
   const { error: notifyError, success: notifySuccess, confirm } = useNotify();
   const [locations, setLocations] = useState<Location[]>([]);
   const [searchTerm, setSearchTerm] = useState('');
   const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
   const [showForm, setShowForm] = useState(false);
   const [editingLocation, setEditingLocation] = useState<Location | undefined>();
   const [showManageSedes, setShowManageSedes] = useState(false);
   const [manageSearch, setManageSearch] = useState('');
   const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
   const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
   const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
   const [currentPage, setCurrentPage] = useState(1);
   const [itemsPerPage, setItemsPerPage] = useState(10);
   const [selectedIds, setSelectedIds] = useState<string[]>([]);
   const { selectionMode, toggleSelectionMode } = useSelectionMode();

   const handleToggleSelectionMode = () => {
      setSelectedIds([]);
      toggleSelectionMode();
   };

   const driveLinks: Record<string, string> = {
      escon: 'https://drive.google.com/drive/folders/170_fX-XqA6K8F8-R7Nn-T5R_N4L5lX_h?usp=drive_link',
      ecsal: 'https://drive.google.com/drive/folders/1F-vTj-YV-R9Y8L8X8K7Nn-T5R_N4L5lX_h?usp=drive_link',
      citv: 'https://drive.google.com/drive/folders/11Q8PLtXgaL6T42LkcAb1y3MZjyIKOpUi?usp=drive_link'
   };

   const fetchLocations = useCallback(async () => {
      try {
         const { data: locationsData, error: locationsError } = await supabase
            .from('locations')
            .select('*')
            .order('name');

         if (locationsError) throw locationsError;

         let filteredResults = (locationsData as Location[]).filter(loc => loc.is_active !== false);

         const privilegedRoles = ['super_admin', 'sistemas', 'gerencia', 'supervisores'];
         const isPrivileged = user && privilegedRoles.includes(user.role);

         if (!isPrivileged && user?.location_id) {
            filteredResults = filteredResults.filter(loc => loc.id === user.location_id);
         }

         setLocations(filteredResults);
      } catch (err) {
         console.error('Error fetching locations:', err);
      }
   }, [user]);

   useEffect(() => {
      fetchLocations();
   }, [fetchLocations]);

   const handleEditLinks = (location: Location) => {
      setEditingLocation(location);
      setShowForm(true);
   };

   const handleSaveLinks = async () => {
      setShowForm(false);
      setEditingLocation(undefined);
      await fetchLocations();
   };

   const updateLocationChecklist = async (ids: string[], enable: boolean) => {
      setTogglingIds(prev => {
         const next = new Set(prev);
         ids.forEach(id => next.add(id));
         return next;
      });
      try {
         const { error } = await supabase
            .from('locations')
            .update({ has_checklist: enable })
            .in('id', ids);

         if (error) {
            if (error.code === '42703' || error.code === 'PGRST204' || error.message?.includes('has_checklist')) {
               notifyError(
                  'Falta aplicar la migración "20261201000001_locations_has_checklist.sql" en Supabase para activar/quitar checklists por sede.',
                  'Migración pendiente'
               );
               return false;
            }
            throw error;
         }

         setLocations(prev =>
            prev.map(loc => (ids.includes(loc.id) ? { ...loc, has_checklist: enable } : loc))
         );
         return true;
      } catch (err: any) {
         console.error('Error updating location checklist:', err);
         notifyError(err?.message || 'No se pudo actualizar la configuración del checklist.', 'Error');
         return false;
      } finally {
         setTogglingIds(prev => {
            const next = new Set(prev);
            ids.forEach(id => next.delete(id));
            return next;
         });
      }
   };

   const handleRemoveChecklist = async (location: Location, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const confirmed = await confirm(
         `¿Quitar el checklist de la sede "${location.name}"? La sede seguirá existiendo en el sistema, pero dejará de mostrarse en Checklist.`,
         'Quitar Checklist de Sede'
      );
      if (!confirmed) return;

      const ok = await updateLocationChecklist([location.id], false);
      if (ok) {
         if (selectedLocation?.id === location.id) setSelectedLocation(null);
         setSelectedIds(prev => prev.filter(id => id !== location.id));
         notifySuccess(`Se quitó el checklist de "${location.name}".`, 'Checklist quitado');
      }
   };

   const handleBulkRemoveChecklist = async () => {
      if (selectedIds.length === 0) return;
      const confirmed = await confirm(
         `¿Quitar el checklist de las ${selectedIds.length} sedes seleccionadas? Las sedes seguirán existiendo en el sistema.`,
         'Quitar Checklists Seleccionados'
      );
      if (!confirmed) return;

      const count = selectedIds.length;
      const ok = await updateLocationChecklist(selectedIds, false);
      if (ok) {
         setSelectedIds([]);
         notifySuccess(`Se quitó el checklist de ${count} sede(s).`, 'Checklists quitados');
      }
   };

   const matchesRouteType = useCallback((loc: Location) => {
      if (!type || type === 'all') return true;
      if (type === 'escon') return loc.type === 'escuela_conductores';
      if (type === 'ecsal') return loc.type === 'policlinico';
      if (type === 'citv') return loc.type === 'revision';
      return false;
   }, [type]);

   const filteredLocations = useMemo(() => {
      let filtered = locations.filter(loc => loc.has_checklist !== false);

      // Filtro por ruta
      if (type && type !== 'all') {
         filtered = filtered.filter(matchesRouteType);
      }

      // Filtro por checkboxes (solo si estamos en 'Ver Todo')
      if ((!type || type === 'all') && selectedTypes.length > 0) {
         filtered = filtered.filter(loc => selectedTypes.includes(loc.type));
      }

      // Búsqueda por texto
      if (searchTerm) {
         filtered = filtered.filter(loc =>
            loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (loc.address && loc.address.toLowerCase().includes(searchTerm.toLowerCase()))
         );
      }

      return filtered;
   }, [locations, type, selectedTypes, searchTerm]);

   const totalPages = Math.ceil(filteredLocations.length / itemsPerPage);
   const startIndex = (currentPage - 1) * itemsPerPage;
   const paginatedLocations = filteredLocations.slice(startIndex, startIndex + itemsPerPage);

   const getIconData = (locationType: string) => {
      switch (locationType) {
         case 'escuela_conductores': return { icon: <GraduationCap size={16} />, color: 'blue', route: 'escon', label: 'ESCON' };
         case 'policlinico': return { icon: <Stethoscope size={16} />, color: 'emerald', route: 'ecsal', label: 'ECSAL' };
         case 'revision': return { icon: <Car size={16} />, color: 'orange', route: 'citv', label: 'CITV' };
         default: return { icon: <MapPin size={16} />, color: 'slate', route: 'all', label: 'OTRO' };
      }
   };

   const toggleSelectAll = () => {
      if (selectedIds.length === paginatedLocations.length && paginatedLocations.length > 0) {
         setSelectedIds([]);
      } else {
         setSelectedIds(paginatedLocations.map(loc => loc.id));
      }
   };

   const toggleSelect = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
   };

   const handleExportExcel = async () => {
      try {
         const locationsToExport = selectedIds.length > 0
            ? filteredLocations.filter(loc => selectedIds.includes(loc.id))
            : filteredLocations;

         const data = locationsToExport.map((loc, index) => {
            const { label } = getIconData(loc.type);
            return {
               nro: index + 1,
               name: loc.name,
               type: label,
               address: loc.address || 'Sin dirección',
               checklist_link: loc.checklist_url ? 'Disponible' : 'No configurado',
               evidence_link: loc.history_url ? 'Disponible' : 'No configurado',
            };
         });

         await generateExcel({
            title: 'Reporte de Ubicaciones — Checklist',
            filename: 'Checklist Ubicaciones',
            columns: [
               { header: 'N°', key: 'nro', width: 6 },
               { header: 'UBICACIÓN / EMPRESA', key: 'name', width: 35 },
               { header: 'TIPO', key: 'type', width: 22 },
               { header: 'DIRECCIÓN', key: 'address', width: 40 },
               { header: 'CHECKLIST DRIVE', key: 'checklist_link', width: 22 },
               { header: 'EVIDENCIAS', key: 'evidence_link', width: 22 },
            ],
            data
         });
      } catch (error) {
         console.error('Error exportando Excel:', error);
         notifyError('Error al exportar a Excel', 'Error de exportación');
      }
   };

   const handleExportPdf = () => {
      const locationsToExport = selectedIds.length > 0
         ? filteredLocations.filter(loc => selectedIds.includes(loc.id))
         : filteredLocations;

      const data = locationsToExport.map((loc, index) => {
         const { label } = getIconData(loc.type);
         return {
            nro: index + 1,
            name: loc.name,
            type: label,
            address: loc.address || 'Sin dirección',
            checklist_link: loc.checklist_url ? '? Disponible' : '? No configurado',
            evidence_link: loc.history_url ? '? Disponible' : '? No configurado',
         };
      });

      generatePDF({
         title: 'Reporte de Ubicaciones — Checklist',
         filename: 'Checklist Ubicaciones',
         columns: [
            { header: 'N°', key: 'nro' },
            { header: 'Ubicación / Empresa', key: 'name' },
            { header: 'Tipo', key: 'type' },
            { header: 'Dirección', key: 'address' },
            { header: 'Checklist Drive', key: 'checklist_link' },
            { header: 'Evidencias', key: 'evidence_link' },
         ],
         data
      });
   };

   return (
      <div className="flex flex-col h-full bg-[#f8fafc]">
         <div className="p-6 space-y-6 flex-1 overflow-y-auto">
            <ActionToolbar
               totalItems={filteredLocations.length}
               label="Ubicaciones"
               searchComponent={
                  <>
                     <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within/search:text-[#002855] transition-colors" size={16} />
                     <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => {
                           setSearchTerm(e.target.value);
                           setCurrentPage(1);
                        }}
                        className="w-full pl-12 pr-4 py-3 text-[12px] font-normal text-[#002855] bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#002855]/30 focus:ring-4 focus:ring-[#002855]/5 outline-none transition-all placeholder:text-slate-300 tracking-[0.1em]"
                     />
                  </>
               }
            >
               {(!type || type === 'all') && (
                  <FilterBar
                     filters={[
                        {
                           key: 'type',
                           placeholder: 'TODOS LOS TIPOS',
                           icon: Building2,
                           iconClassName: 'text-blue-500',
                           wrapperClassName: 'md:min-w-[220px]',
                           options: [
                              { value: 'escuela_conductores', label: 'ESCON' },
                              { value: 'policlinico', label: 'ECSAL' },
                              { value: 'revision', label: 'CITV' }
                           ]
                        }
                     ]}
                     values={{ type: selectedTypes }}
                     onChange={(key, value) => {
                        setSelectedTypes(value as string[]);
                        setCurrentPage(1);
                     }}
                  />
               )}

               {type && type !== 'all' && driveLinks[type] && (
                  <a
                     href={driveLinks[type]}
                     target="_blank"
                     rel="noopener noreferrer"
                     className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-3 bg-[#002855] text-white text-[10px] font-normal uppercase tracking-widest hover:bg-blue-800 transition-all shadow-sm"
                  >
                     <ExternalLink size={14} />
                     Abrir Drive
                  </a>
               )}
               {canEdit('checklist') && (
                  <>
                     <button
                        type="button"
                        onClick={() => {
                           setEditingLocation(undefined);
                           setShowForm(true);
                        }}
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-3 bg-[#002855] text-white text-[10px] font-normal uppercase tracking-widest hover:bg-blue-800 transition-all shadow-sm"
                     >
                        <Plus size={14} />
                        NUEVA UBICACIÓN
                     </button>
                     <button
                        type="button"
                        onClick={() => {
                           setManageSearch('');
                           setShowManageSedes(true);
                        }}
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 text-[#002855] text-[10px] font-normal uppercase tracking-widest hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                        title="Activar o quitar checklist por sede"
                     >
                        <Settings2 size={14} />
                        Gestionar Sedes
                     </button>
                  </>
               )}

                <button
                   onClick={() => navigate('/checklist/comentarios')}
                   className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 text-[#002855] text-[10px] font-normal uppercase tracking-widest hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                >
                   <MessageSquareWarning size={14} />
                   Comentarios
                </button>

                <ActionsDropdown
                   selectionMode={
                      canEdit('checklist')
                         ? {
                              active: selectionMode,
                              onToggle: handleToggleSelectionMode,
                              selectedCount: selectedIds.length,
                           }
                         : undefined
                   }
                   onExportExcel={handleExportExcel}
                   onExportPDF={handleExportPdf}
                   extraActions={
                      canEdit('checklist') && selectedIds.length > 0
                         ? [
                              {
                                 label: `Quitar checklist (${selectedIds.length})`,
                                 icon: <Trash2 size={14} />,
                                 onClick: handleBulkRemoveChecklist,
                                 danger: true,
                              },
                           ]
                         : []
                   }
                />


               <ViewToggle viewMode={viewMode} onChange={(m) => setViewMode(m as 'grid' | 'table')} />
            </ActionToolbar>

            {viewMode === 'table' ? (
               <>
                  {/* Mobile cards */}
                  <div className="block md:hidden space-y-3">
                     <div className="bg-white border border-slate-200 shadow-sm">
                        <Pagination
                           currentPage={currentPage}
                           totalPages={totalPages}
                           totalItems={filteredLocations.length}
                           itemsPerPage={itemsPerPage}
                           onPageChange={setCurrentPage}
                           onItemsPerPageChange={setItemsPerPage}
                        />
                     </div>
                     <div className="space-y-3">
                        {paginatedLocations.map(location => {
                           const { icon, color, label } = getIconData(location.type);
                           const isSelected = selectedIds.includes(location.id);
                           return (
                              <div key={location.id} onClick={() => setSelectedLocation(location)} className={`bg-white border ${isSelected ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200'} p-4 active:bg-slate-50 transition-all cursor-pointer`}>
                                 <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                       {canEdit('checklist') && selectionMode && (
                                          <div onClick={e => e.stopPropagation()} className="shrink-0">
                                             <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={(e) => toggleSelect(location.id, e as any)}
                                                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                             />
                                          </div>
                                       )}
                                       <div className={`w-9 h-9 shrink-0 flex items-center justify-center bg-slate-100 text-slate-400`}>
                                          {icon}
                                       </div>
                                       <div className="min-w-0 flex-1">
                                          <p className="text-[13px] font-normal text-[#002855] leading-tight truncate">{location.name}</p>
                                          {location.address && (
                                             <p className="text-[10px] text-slate-500 truncate mt-0.5">{location.address}</p>
                                          )}
                                       </div>
                                    </div>
                                    <span className="shrink-0 text-[14px] font-semibold text-slate-800">
                                       {label}
                                    </span>
                                 </div>
                                 <div className="flex items-center gap-2">
                                    <button
                                       onClick={(e) => { e.stopPropagation(); setSelectedLocation(location); }}
                                       className="flex-1 py-2.5 bg-[#002855] text-white text-[10px] font-normal uppercase tracking-widest hover:bg-blue-800 transition-all flex items-center justify-center gap-2"
                                    >
                                       Ver Opciones
                                    </button>
                                    {canEdit('checklist') && (
                                       <button
                                          type="button"
                                          onClick={(e) => handleRemoveChecklist(location, e)}
                                          disabled={togglingIds.has(location.id)}
                                          className="p-2.5 bg-white border border-rose-200 text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all disabled:opacity-50"
                                          title="Quitar checklist de esta sede"
                                          aria-label={`Quitar checklist de ${location.name}`}
                                       >
                                          <Trash2 size={14} />
                                       </button>
                                    )}
                                 </div>
                              </div>
                           );
                        })}
                        {paginatedLocations.length === 0 && (
                           <div className="py-16 text-center text-slate-400 text-sm font-medium bg-white border border-slate-200">
                              No se encontraron ubicaciones.
                           </div>
                        )}
                     </div>
                  </div>
                  {/* Desktop table */}
                  <div className="hidden md:block bg-white border border-slate-200 rounded-none shadow-sm overflow-hidden flex flex-col">
                     <div className="bg-slate-50 border-b border-slate-200 shrink-0">
                        <Pagination
                           currentPage={currentPage}
                           totalPages={totalPages}
                           totalItems={filteredLocations.length}
                           itemsPerPage={itemsPerPage}
                           onPageChange={setCurrentPage}
                           onItemsPerPageChange={setItemsPerPage}
                        />
                     </div>
                     <div className="overflow-x-auto">
                        <Table>
                           <TableHeader>
                              <tr>
                                 {canEdit('checklist') && selectionMode && (
                                    <TableHead className="text-center w-12">
                                       <input
                                          type="checkbox"
                                          checked={paginatedLocations.length > 0 && selectedIds.length === paginatedLocations.length}
                                          onChange={toggleSelectAll}
                                          className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer"
                                       />
                                    </TableHead>
                                 )}
                                 <TableHead>Ubicación</TableHead>
                                 <TableHead>Dirección</TableHead>
                                 <TableHead className="text-center">Tipo</TableHead>
                                 <TableHead className="text-right">Acciones</TableHead>
                              </tr>
                           </TableHeader>
                           <TableBody>
                              {paginatedLocations.map(location => {
                                 const { icon, color, label } = getIconData(location.type);
                                 const isSelected = selectedIds.includes(location.id);
                                 return (
                                    <TableRow
                                       key={location.id}
                                       className={`cursor-pointer ${isSelected ? 'bg-blue-50/50' : ''}`}
                                       onClick={() => setSelectedLocation(location)}
                                    >
                                       {canEdit('checklist') && selectionMode && (
                                          <TableCell className="text-center w-12" onClick={e => e.stopPropagation()}>
                                             <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={(e) => toggleSelect(location.id, e as any)}
                                                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer"
                                             />
                                          </TableCell>
                                       )}
                                       <TableCell>
                                          <div className="flex items-center gap-3">
                                             <div className={`w-9 h-9 rounded-none flex items-center justify-center shadow-sm transition-all duration-300 bg-slate-100 text-slate-400`}>
                                                {icon}
                                             </div>
                                             <span className="text-[13px] font-normal text-[#002855] leading-tight">
                                                {location.name}
                                             </span>
                                          </div>
                                       </TableCell>
                                       <TableCell>
                                          <div className="flex items-center gap-2">
                                             <MapPin size={12} className="text-slate-400" />
                                             <span className="text-[12px] font-normal text-slate-700 uppercase tracking-widest">
                                                {location.address || 'Sin dirección'}
                                             </span>
                                          </div>
                                       </TableCell>
                                       <TableCell className="text-center">
                                          <span className="text-[14px] font-semibold text-slate-800">
                                             {label}
                                          </span>
                                       </TableCell>
                                       <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                                          <div className="flex items-center justify-end gap-2">
                                             <button
                                                type="button"
                                                onClick={() => setSelectedLocation(location)}
                                                className="text-[10px] font-normal text-[#002855] uppercase tracking-widest hover:underline pr-1 opacity-0 group-hover/row:opacity-100 transition-opacity"
                                             >
                                                Opciones →
                                             </button>
                                             {canEdit('checklist') && (
                                                <TableActionButton
                                                   icon={<Trash2 size={14} />}
                                                   variant="danger"
                                                   title="Quitar checklist de esta sede"
                                                   onClick={(e) => handleRemoveChecklist(location, e)}
                                                />
                                             )}
                                          </div>
                                       </TableCell>
                                    </TableRow>
                                 );
                              })}
                              {paginatedLocations.length === 0 && (
                                 <TableRow>
                                    <TableCell colSpan={canEdit('checklist') ? 5 : 4} className="h-32 text-center text-slate-400 text-sm font-medium">
                                       No se encontraron ubicaciones.
                                    </TableCell>
                                 </TableRow>
                              )}
                           </TableBody>
                        </Table>
                     </div>
                  </div>
               </>
            ) : (
               <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-none shadow-sm overflow-hidden">
                     <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={filteredLocations.length}
                        itemsPerPage={itemsPerPage}
                        onPageChange={setCurrentPage}
                        onItemsPerPageChange={setItemsPerPage}
                     />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                     {paginatedLocations.map((location) => {
                        const { icon, color, label } = getIconData(location.type);
                        return (
                           <div key={location.id} className={`group bg-white rounded-none shadow-sm border border-slate-200 hover:shadow-lg hover:border-${color}-300 transition-all duration-200 flex flex-col overflow-hidden`}>
                              <div className="relative bg-slate-50 px-5 pt-4 pb-4 border-b border-slate-100">
                                 <div className="flex items-start justify-between mb-4">
                                    <div className={`w-12 h-12 rounded-none flex items-center justify-center transition-all bg-white text-slate-400 shadow-sm border border-slate-200 group-hover:bg-${color}-600 group-hover:text-white group-hover:border-transparent`}>
                                       {icon}
                                    </div>
                                    <span className={`px-3 py-1.5 text-[10px] font-normal tracking-wider border border-${color}-200 text-${color}-600 bg-${color}-50 rounded-none`}>
                                       {label}
                                    </span>
                                 </div>
                                 <h3 className="text-[13px] font-normal text-[#002855] leading-tight mb-2">
                                    {location.name}
                                 </h3>
                                 <div className="flex items-center gap-1.5 text-[10px] font-normal text-slate-500 uppercase tracking-widest">
                                    <MapPin size={12} className="text-rose-500" />
                                    <span className="truncate">{location.address || 'Sin dirección'}</span>
                                 </div>
                              </div>

                              <div className="p-4 bg-slate-50 border-t border-slate-100 mt-auto flex items-center gap-2">
                                 <button
                                    onClick={() => setSelectedLocation(location)}
                                    className="flex-1 py-2.5 bg-[#002855] text-white rounded-none hover:bg-blue-800 transition-all text-[10px] font-normal uppercase tracking-widest shadow-sm flex items-center justify-center gap-2"
                                 >
                                    Ver Opciones <ChevronRight size={14} />
                                 </button>
                                 {canEdit('checklist') && (
                                    <button
                                       type="button"
                                       onClick={(e) => handleRemoveChecklist(location, e)}
                                       disabled={togglingIds.has(location.id)}
                                       className="p-2.5 bg-white border border-rose-200 text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all disabled:opacity-50"
                                       title="Quitar checklist de esta sede"
                                       aria-label={`Quitar checklist de ${location.name}`}
                                    >
                                       <Trash2 size={14} />
                                    </button>
                                 )}
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>
            )}

            {/* Modal de Opciones usando DetailModal */}
            {selectedLocation && (
               <DetailModal maxWidth="sm" onClose={() => setSelectedLocation(null)} closeOnBackdrop>
                  <DetailModalHeader>
                     <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
                     <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1 pr-1">
                        <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 bg-white/10 border border-white/20 flex items-center justify-center text-white">
                           <Building2 size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                           <h2 className="text-xs sm:text-base font-normal text-white uppercase tracking-tight leading-snug line-clamp-1">{selectedLocation.name}</h2>
                           <p className="text-[9px] sm:text-[10px] font-normal text-blue-200 uppercase tracking-wide mt-1 flex items-center gap-1">
                              <MapPin size={10} />
                              {selectedLocation.address || 'Sin dirección'}
                           </p>
                        </div>
                     </div>
                     <button onClick={() => setSelectedLocation(null)} className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 text-white/50 hover:text-white hover:bg-white/10 transition-all -mr-1" aria-label="Cerrar">
                        <X size={22} />
                     </button>
                  </DetailModalHeader>

                  <DetailModalBody>
                     <div className="space-y-3">
                        <button
                           onClick={() => {
                              const { route } = getIconData(selectedLocation.type);
                              navigate(`/checklist/${route}/${selectedLocation.id}`);
                           }}
                           className="w-full flex items-center justify-between p-4 bg-blue-50/50 border border-blue-100 hover:bg-blue-50 hover:border-blue-200 transition-all group/link"
                        >
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-white shadow-sm border border-blue-200 text-blue-600">
                                 <ListChecks size={18} />
                              </div>
                              <div className="text-left">
                                 <span className="block text-[12px] font-normal text-[#002855] uppercase tracking-widest">Llenar Checklist</span>
                                 <span className="block text-[10px] text-slate-500 uppercase mt-0.5">Formulario interactivo</span>
                              </div>
                           </div>
                           <ChevronRight size={18} className="text-slate-400 group-hover/link:translate-x-1 group-hover/link:text-blue-600 transition-all" />
                        </button>

                        <a
                           href={selectedLocation.checklist_url || '#'}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="w-full flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 hover:bg-slate-50 hover:border-slate-200 transition-all group/link"
                        >
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-white shadow-sm border border-slate-200 text-slate-600">
                                 <FileText size={18} />
                              </div>
                              <div className="text-left">
                                 <span className="block text-[12px] font-normal text-[#002855] uppercase tracking-widest">Checklist Drive</span>
                                 <span className="block text-[10px] text-slate-500 uppercase mt-0.5">Documento general</span>
                              </div>
                           </div>
                           <ExternalLink size={18} className="text-slate-400 group-hover/link:text-slate-600 transition-all" />
                        </a>

                        <a
                           href={selectedLocation.history_url || '#'}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="w-full flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 hover:bg-slate-50 hover:border-slate-200 transition-all group/link"
                        >
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-white shadow-sm border border-slate-200 text-slate-600">
                                 <FolderOpen size={18} />
                              </div>
                              <div className="text-left">
                                 <span className="block text-[12px] font-normal text-[#002855] uppercase tracking-widest">Evidencias</span>
                                 <span className="block text-[10px] text-slate-500 uppercase mt-0.5">Historial de fotos y docs</span>
                              </div>
                           </div>
                           <ExternalLink size={18} className="text-slate-400 group-hover/link:text-slate-600 transition-all" />
                        </a>

                        {canEdit('checklist') && (
                           <div className="space-y-2 pt-2">
                              <button
                                 onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedLocation(null);
                                    handleEditLinks(selectedLocation);
                                 }}
                                 className="w-full flex items-center justify-center gap-2 p-3 bg-white border border-slate-200 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-600 transition-all text-[10px] font-normal text-slate-500 uppercase tracking-widest"
                              >
                                 <Edit size={14} />
                                 Editar Enlaces Drive
                              </button>
                              <button
                                 onClick={(e) => handleRemoveChecklist(selectedLocation, e)}
                                 disabled={togglingIds.has(selectedLocation.id)}
                                 className="w-full flex items-center justify-center gap-2 p-3 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition-all text-[10px] font-normal uppercase tracking-widest disabled:opacity-50"
                              >
                                 <Trash2 size={14} />
                                 Quitar Checklist de esta Sede
                              </button>
                           </div>
                        )}
                     </div>
                  </DetailModalBody>
               </DetailModal>
            )}

            {/* Modal Gestionar Sedes con Checklist */}
            {showManageSedes && (
               <DetailModal maxWidth="md" onClose={() => setShowManageSedes(false)} closeOnBackdrop>
                  <DetailModalHeader>
                     <div className="absolute top-0 left-0 w-1 h-full bg-orange-500" />
                     <div className="flex items-center gap-3 min-w-0 flex-1 pr-1">
                        <div className="w-10 h-10 shrink-0 bg-white/10 border border-white/20 flex items-center justify-center text-white">
                           <Settings2 size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                           <h2 className="text-sm sm:text-base font-normal text-white uppercase tracking-tight">
                              Sedes con Checklist
                           </h2>
                           <p className="text-[10px] font-normal text-blue-200 uppercase tracking-wide mt-0.5">
                              Activa o desactiva qué sedes tienen checklist habilitado
                           </p>
                        </div>
                     </div>
                     <button
                        type="button"
                        onClick={() => setShowManageSedes(false)}
                        className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 text-white/50 hover:text-white hover:bg-white/10 transition-all -mr-1"
                        aria-label="Cerrar"
                     >
                        <X size={20} />
                     </button>
                  </DetailModalHeader>

                  <DetailModalBody>
                     <div className="space-y-3">
                        <div className="relative">
                           <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                           <input
                              type="text"
                              value={manageSearch}
                              onChange={e => setManageSearch(e.target.value)}
                              placeholder="Buscar sede por nombre o dirección..."
                              className="w-full pl-9 pr-3 py-2 text-xs text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#002855] outline-none"
                           />
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 bg-white">
                           {locations
                              .filter(matchesRouteType)
                              .filter(loc =>
                                 !manageSearch.trim() ||
                                 loc.name.toLowerCase().includes(manageSearch.toLowerCase()) ||
                                 (loc.address && loc.address.toLowerCase().includes(manageSearch.toLowerCase()))
                              )
                              .map(loc => {
                                 const enabled = loc.has_checklist !== false;
                                 const busy = togglingIds.has(loc.id);
                                 const { label } = getIconData(loc.type);
                                 return (
                                    <div
                                       key={loc.id}
                                       className={`flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-slate-50 transition-colors ${busy ? 'opacity-60 pointer-events-none' : ''}`}
                                    >
                                       <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-2">
                                             <span className="text-xs font-semibold text-[#002855] truncate">{loc.name}</span>
                                             <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-600 uppercase shrink-0">
                                                {label}
                                             </span>
                                          </div>
                                          {loc.address && (
                                             <p className="text-[10px] text-slate-400 truncate mt-0.5">{loc.address}</p>
                                          )}
                                       </div>
                                       <button
                                          type="button"
                                          disabled={busy}
                                          onClick={async () => {
                                             const ok = await updateLocationChecklist([loc.id], !enabled);
                                             if (ok) {
                                                notifySuccess(
                                                   !enabled
                                                      ? `Checklist habilitado para "${loc.name}".`
                                                      : `Se quitó el checklist de "${loc.name}".`,
                                                   !enabled ? 'Checklist habilitado' : 'Checklist quitado'
                                                );
                                             }
                                          }}
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider border transition-colors shrink-0 ${
                                             enabled
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                                          }`}
                                       >
                                          {enabled ? <><Check size={12} /> Con checklist</> : 'Sin checklist'}
                                       </button>
                                    </div>
                                 );
                              })}
                        </div>
                     </div>
                  </DetailModalBody>
               </DetailModal>
            )}

            {showForm && (
               <LocationForm
                  editLocation={editingLocation}
                  defaultHasChecklist={true}
                  onClose={() => {
                     setShowForm(false);
                     setEditingLocation(undefined);
                  }}
                  onSave={handleSaveLinks}
               />
            )}
         </div>
      </div>
   );
}
