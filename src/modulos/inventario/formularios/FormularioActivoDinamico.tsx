import { Package, Wrench, Home, Armchair, ClipboardCheck, Paperclip, Server, Box, Search, Layers, ChevronDown, Check, MousePointerClick } from 'lucide-react';
import { FaHelmetSafety } from 'react-icons/fa6';
import { FaLaptop } from 'react-icons/fa';
import { GiMechanicGarage } from 'react-icons/gi';
import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import MultiStepForm from '../../../compartido/componentes/formularios/FormularioMultipaso';
import { FormField, FormInput, FormSelect, FormTextarea, FormGrid } from '../../../compartido/componentes/formularios/FormularioBase';
import DateTimePicker from '../../../compartido/componentes/formularios/SelectorFechaHora';
import { useDynamicAssetForm, UseDynamicAssetFormProps } from '../ganchos/useFormularioActivoDinamico';
import { CATEGORIAS_CONFIG, CampoConfig } from '../configuracion/configuracionInventario';

type DynamicAssetFormProps = UseDynamicAssetFormProps & {
  onClose: () => void;
};

const CATEGORY_META: Record<string, { icon: any; chip: string; chipHover: string; iconColor: string }> = {
  'tecnologia': { icon: FaLaptop, chip: 'bg-sky-100', chipHover: 'group-hover:bg-sky-200', iconColor: 'text-sky-600' },
  'seguridad-control': { icon: FaHelmetSafety, chip: 'bg-rose-100', chipHover: 'group-hover:bg-rose-200', iconColor: 'text-rose-600' },
  'herramientas-equipos': { icon: Wrench, chip: 'bg-amber-100', chipHover: 'group-hover:bg-amber-200', iconColor: 'text-amber-600' },
  'instalaciones': { icon: Home, chip: 'bg-emerald-100', chipHover: 'group-hover:bg-emerald-200', iconColor: 'text-emerald-600' },
  'mobiliario': { icon: Armchair, chip: 'bg-violet-100', chipHover: 'group-hover:bg-violet-200', iconColor: 'text-violet-600' },
  'equipos-revision': { icon: ClipboardCheck, chip: 'bg-cyan-100', chipHover: 'group-hover:bg-cyan-200', iconColor: 'text-cyan-600' },
  'equipos-operativos': { icon: GiMechanicGarage, chip: 'bg-indigo-100', chipHover: 'group-hover:bg-indigo-200', iconColor: 'text-indigo-600' },
  'utiles-suministros': { icon: Paperclip, chip: 'bg-slate-200', chipHover: 'group-hover:bg-slate-300', iconColor: 'text-slate-600' },
  'infraestructura-ti': { icon: Server, chip: 'bg-blue-100', chipHover: 'group-hover:bg-blue-200', iconColor: 'text-blue-700' },
  'otros-activos': { icon: Box, chip: 'bg-stone-200', chipHover: 'group-hover:bg-stone-300', iconColor: 'text-stone-600' },
};

const normalizarTexto = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

const getCategoryMeta = (slug?: string) =>
  (slug && CATEGORY_META[slug]) || { icon: Package, chip: 'bg-slate-200', chipHover: 'group-hover:bg-slate-300', iconColor: 'text-slate-600' };

export default function DynamicAssetForm({ onClose, onSaved, editAsset, initialCategoryId }: DynamicAssetFormProps) {
  const form = useDynamicAssetForm({ editAsset, initialCategoryId, onSaved });
  const [tipoActivoSearch, setTipoActivoSearch] = useState('');

  const [menuCategoriasOpen, setMenuCategoriasOpen] = useState(false);
  const [menuCategoriasPos, setMenuCategoriasPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const menuCategoriasBtnRef = useRef<HTMLButtonElement>(null);
  const menuCategoriasPanelRef = useRef<HTMLDivElement>(null);
  const [menuTipoOpen, setMenuTipoOpen] = useState(false);
  const [menuTipoPos, setMenuTipoPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const menuTipoBtnRef = useRef<HTMLButtonElement>(null);
  const menuTipoPanelRef = useRef<HTMLDivElement>(null);
  const [tieneGarantia, setTieneGarantia] = useState(!!(editAsset && form.formData.garantia_hasta));

  // Categorías ordenadas alfabéticamente (Otros Activos siempre al final)
  const sortedCategories = useMemo(() => {
    return [...form.categories].sort((a, b) => {
      const esOtros = (c: any) => c.slug === 'otros-activos' || c.name?.toLowerCase().includes('otros');
      if (esOtros(a) !== esOtros(b)) return esOtros(a) ? 1 : -1;
      return (a.name || '').localeCompare(b.name || '', 'es');
    });
  }, [form.categories]);

  // Sede seleccionada para obtener su rubro/tipo de negocio
  const selectedLocation = useMemo(() => {
    return form.locations.find(l => l.id === form.formData.location_id);
  }, [form.locations, form.formData.location_id]);

  // Áreas predefinidas según el rubro de la empresa/sede
  const PRESET_AREAS_BY_BUSINESS_TYPE: Record<string, string[]> = useMemo(() => ({
    revisiones_tecnicas: [
      'Línea 1',
      'Línea 2',
      'Counter',
      'Oficina Administrativa',
      'Almacén',
      'Sala de espera',
      'Servicios Higiénicos',
    ],
    escuela_conductores: [
      'Aula 1',
      'Aula 2',
      'Counter',
      'Oficina Administrativa',
      'Almacén',
      'Sala de espera',
      'Simulador',
      'Servicios Higiénicos',
    ],
    policlinico: [
      'Consultorio Médico',
      'Triaje',
      'Psicosensométrico',
      'Laboratorio',
      'Counter',
      'Oficina Administrativa',
      'Almacén',
      'Sala de espera',
      'Servicios Higiénicos',
    ],
    circuito_de_manejo: [
      'Pista / Circuito',
      'Caseta de Control',
      'Counter',
      'Sala de Espera',
      'Servicios Higiénicos',
    ],
    oficinas_administrativas: [
      'Gerencia / Dirección',
      'Contabilidad / Finanzas',
      'Recursos Humanos',
      'Sistemas / TI',
      'Recepción / Counter',
      'Sala de Reuniones',
      'Almacén / Archivo',
      'Servicios Higiénicos',
    ],
  }), []);

  const areaOptions = useMemo(() => {
    const dbAreas = form.areas
      .filter(area => area.location_id === form.formData.location_id)
      .map(area => area.name);

    const bt = selectedLocation?.business_type || '';
    const presetAreas = PRESET_AREAS_BY_BUSINESS_TYPE[bt] || [
      'Línea 1',
      'Línea 2',
      'Counter',
      'Oficina Administrativa',
      'Almacén',
      'Sala de espera',
      'Servicios Higiénicos',
    ];

    return Array.from(new Set([...dbAreas, ...presetAreas]));
  }, [form.areas, form.formData.location_id, selectedLocation, PRESET_AREAS_BY_BUSINESS_TYPE]);

  const areaValue = form.formData.area_ubicacion;
  const areaEsCustom = !!areaValue && areaValue !== '__otro__' && !areaOptions.includes(areaValue);

  const filteredAreaOptions = areaOptions;

  // Normalizar áreas personalizadas antiguas a "Otro" para no permitir texto libre
  useEffect(() => {
    if (areaEsCustom) form.setField('area_ubicacion', 'Otro');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaEsCustom]);

  // Mega menú de categorías: cerrar al click fuera, scroll externo o resize
  useEffect(() => {
    if (!menuCategoriasOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuCategoriasBtnRef.current?.contains(target) || menuCategoriasPanelRef.current?.contains(target)) return;
      setMenuCategoriasOpen(false);
    };
    const handleScroll = (event: Event) => {
      if (menuCategoriasPanelRef.current?.contains(event.target as Node)) return;
      setMenuCategoriasOpen(false);
    };
    const handleResize = () => setMenuCategoriasOpen(false);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuCategoriasOpen]);

  const toggleMenuCategorias = () => {
    if (menuCategoriasOpen) {
      setMenuCategoriasOpen(false);
      return;
    }
    const rect = menuCategoriasBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(Math.max(rect.width, 520), window.innerWidth - 16);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - width - 8);
      }
      const PANEL_MAX_H = 360;
      let top = rect.bottom + 6;
      if (top + PANEL_MAX_H > window.innerHeight - 8 && rect.top > PANEL_MAX_H + 12) {
        top = rect.top - PANEL_MAX_H - 6;
      }
      setMenuCategoriasPos({ top, left, width });
    }
    setMenuCategoriasOpen(true);
  };

  // Mega menú de tipos: cerrar al click fuera, scroll externo o resize
  useEffect(() => {
    if (!menuTipoOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuTipoBtnRef.current?.contains(target) || menuTipoPanelRef.current?.contains(target)) return;
      setMenuTipoOpen(false);
    };
    const handleScroll = (event: Event) => {
      if (menuTipoPanelRef.current?.contains(event.target as Node)) return;
      setMenuTipoOpen(false);
    };
    const handleResize = () => setMenuTipoOpen(false);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuTipoOpen]);

  const toggleMenuTipo = () => {
    if (menuTipoOpen) {
      setMenuTipoOpen(false);
      return;
    }
    const rect = menuTipoBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(Math.max(rect.width, 480), window.innerWidth - 16);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - width - 8);
      }
      const PANEL_MAX_H = 340;
      let top = rect.bottom + 6;
      if (top + PANEL_MAX_H > window.innerHeight - 8 && rect.top > PANEL_MAX_H + 12) {
        top = rect.top - PANEL_MAX_H - 6;
      }
      setMenuTipoPos({ top, left, width });
    }
    setMenuTipoOpen(true);
  };

  const seleccionarTipo = (tipo: string) => {
    form.setField('tipo_activo', tipo);
    form.setField('tipo_activo_custom', '');
    setMenuTipoOpen(false);
  };

  const seleccionarCategoria = (cat: any) => {
    form.setField('category_id', cat.id as string);
    form.setField('tipo_activo', '');
    setTipoActivoSearch('');
    setMenuCategoriasOpen(false);
    setMenuTipoOpen(false);
  };

  const currentCategoryObj = form.categories.find(cat => cat.id === form.formData.category_id) as any;
  const currentCategory = CATEGORIAS_CONFIG.find(c => c.key === currentCategoryObj?.slug);
  const tiposActivo = currentCategory?.tiposActivo || [];

  // Tipos de activo ordenados alfabéticamente (el botón "Otro..." se mantiene al final)
  const sortedTiposActivo = useMemo(() => {
    return [...tiposActivo].sort((a, b) => a.localeCompare(b, 'es'));
  }, [tiposActivo]);

  const filteredTiposActivo = useMemo(() => {
    if (!tipoActivoSearch) return sortedTiposActivo;
    return sortedTiposActivo.filter(t => t.toLowerCase().includes(tipoActivoSearch.toLowerCase()));
  }, [sortedTiposActivo, tipoActivoSearch]);

  // Al editar un activo cuyo tipo no existe en las opciones de su categoría,
  // dejarlo registrado como "Otro" y volcar el valor original en el campo personalizado.
  useEffect(() => {
    const tipo = form.formData.tipo_activo;
    if (!tipo) return;
    const categoriasDelTipo = CATEGORIAS_CONFIG.find(c => c.key === currentCategoryObj?.slug)?.tiposActivo || [];
    if (tipo !== 'Otro' && !categoriasDelTipo.includes(tipo)) {
      form.setField('tipo_activo', 'Otro');
      form.setField('tipo_activo_custom', tipo);
    } else if (tipo === 'Otro' && !form.formData.tipo_activo_custom && form.camposEspecificos?.tipo_activo_custom) {
      form.setField('tipo_activo_custom', String(form.camposEspecificos.tipo_activo_custom));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.categories, form.formData.category_id]);

  const camposCategoria = currentCategory?.camposCategoria || [];
  const tipoActivoValue = form.formData.tipo_activo === 'Otro' ? form.formData.tipo_activo_custom : form.formData.tipo_activo;

  // Sugerencias de tipo existente cuando el usuario escribe un "Otro" personalizado
  const sugerenciasTipo = useMemo(() => {
    const q = normalizarTexto(form.formData.tipo_activo_custom || '');
    if (form.formData.tipo_activo !== 'Otro' || q.length < 3) return [];
    const coincidencias: { catKey: string; catLabel: string; tipo: string; dist: number }[] = [];
    for (const cat of CATEGORIAS_CONFIG) {
      for (const tipo of cat.tiposActivo) {
        const t = normalizarTexto(tipo);
        if (!t) continue;
        const contiene = t.includes(q) || q.includes(t);
        const dist = contiene ? 0 : levenshtein(q, t);
        const maxDist = Math.max(2, Math.floor(t.length * 0.4));
        if (contiene || dist <= maxDist) {
          coincidencias.push({ catKey: cat.key, catLabel: cat.label, tipo, dist });
        }
      }
    }
    coincidencias.sort((a, b) => a.dist - b.dist || a.tipo.localeCompare(b.tipo, 'es'));
    return coincidencias.slice(0, 3);
  }, [form.formData.tipo_activo, form.formData.tipo_activo_custom]);

  const aplicarSugerenciaTipo = (s: { catKey: string; tipo: string }) => {
    const catObj = form.categories.find(c => (c as any).slug === s.catKey);
    if (catObj) form.setField('category_id', catObj.id as string);
    form.setField('tipo_activo', s.tipo);
    form.setField('tipo_activo_custom', '');
    setMenuTipoOpen(false);
  };
  const camposPorTipo = currentCategory?.camposPorTipo[form.formData.tipo_activo] || [];

  const renderField = (config: CampoConfig) => {
    if (config.type === 'boolean') {
      return (
        <FormField key={config.key} label={config.label} required={config.required} gridCols={config.colSpan}>
          <div className="flex items-center h-10 px-3 bg-slate-50 border border-slate-200">
            <input
              type="checkbox"
              id={config.key}
              name={config.key}
              checked={form.camposEspecificos[config.key] === true}
              onChange={(e) => form.handleCamposEspecificosCheckedChange(config.key, e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-white border-slate-300 rounded focus:ring-blue-500"
            />
            <label htmlFor={config.key} className="ml-2 text-[11px] font-normal text-[#002855] tracking-wide cursor-pointer">
              {config.label}
            </label>
          </div>
        </FormField>
      );
    }

    if (config.type === 'select') {
      return (
        <FormField key={config.key} label={config.label} required={config.required} gridCols={config.colSpan}>
          <FormSelect
            name={config.key}
            value={form.camposEspecificos[config.key] || ''}
            onChange={form.handleCamposEspecificosChange}
            required={config.required}
          >
            <option value="">Seleccionar...</option>
            {[...(config.opciones || [])].sort((o1, o2) => o1.localeCompare(o2, 'es')).map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </FormSelect>
        </FormField>
      );
    }

    if (config.type === 'textarea') {
      return (
        <FormField key={config.key} label={config.label} required={config.required} gridCols={config.colSpan || 2}>
          <FormTextarea
            name={config.key}
            value={form.camposEspecificos[config.key] || ''}
            onChange={form.handleCamposEspecificosChange}
            placeholder={config.placeholder}
            required={config.required}
            rows={3}
          />
        </FormField>
      );
    }

    // Default: text, number, date
    return (
      <FormField key={config.key} label={config.label} required={config.required} gridCols={config.colSpan}>
        <FormInput
          type={config.type}
          name={config.key}
          value={form.camposEspecificos[config.key] || ''}
          onChange={form.handleCamposEspecificosChange}
          placeholder={config.placeholder}
          required={config.required}
          step={config.type === 'number' ? 'any' : undefined}
        />
      </FormField>
    );
  };

  const steps = [
    { title: 'Categoría', description: 'Clasificación del activo' },
    { title: 'Ubicación', description: 'Identificación y Sede' },
    { title: 'Estado', description: 'Detalles físicos y adquisición' },
    { title: 'Específicos', description: 'Campos por tipo de activo' },
  ];

  const cantidadLote = editAsset ? Math.max(1, parseInt(editAsset.cantidad?.toString() || '1', 10)) : 1;

  return (
    <MultiStepForm
      title={editAsset ? 'Editar Activo' : 'Nuevo Activo'}
      subtitle={editAsset ? 'Modificar datos del activo seleccionado' : 'Registrar nuevo activo con formulario dinámico'}
      onClose={onClose}
      onSubmit={form.handleSubmit}
      loading={form.loading}
      error={form.errors.submit}
      icon={<Package size={18} />}
      steps={steps}
      maxWidth="max-w-full sm:max-w-2xl"
      compact
    >
      {/* Paso 1: Categoría */}
      <div className="space-y-5 min-h-[240px]">

        {/* Banner para editar 1 unidad de un lote si cantidad > 1 */}
        {editAsset && cantidadLote > 1 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 mt-0.5">
                <Layers size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  Registro agrupado ({cantidadLote} unidades en este registro)
                </h4>
                <p className="text-xs text-amber-700 mt-1">
                  Este registro en inventario representa <strong>{cantidadLote} unidades</strong>. ¿Cómo deseas guardar las modificaciones?
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    !form.editSingleUnitFromGroup
                      ? 'bg-white border-amber-500 shadow-sm text-slate-900 font-semibold'
                      : 'bg-amber-50/30 border-amber-200 text-slate-600 hover:bg-amber-50/60 hover:border-amber-300'
                  }`}>
                    <input
                      type="radio"
                      name="modoEdicionLote"
                      checked={!form.editSingleUnitFromGroup}
                      onChange={() => form.setEditSingleUnitFromGroup(false)}
                      className="w-4 h-4 text-amber-600 focus:ring-amber-500"
                    />
                    <Layers size={18} className={!form.editSingleUnitFromGroup ? 'text-amber-600' : 'text-slate-400'} />
                    <span className="text-sm leading-snug">
                      Editar todo el grupo (<strong>{cantidadLote} unidades</strong>)
                    </span>
                  </label>

                  <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    form.editSingleUnitFromGroup
                      ? 'bg-white border-amber-500 shadow-sm text-slate-900 font-semibold'
                      : 'bg-amber-50/30 border-amber-200 text-slate-600 hover:bg-amber-50/60 hover:border-amber-300'
                  }`}>
                    <input
                      type="radio"
                      name="modoEdicionLote"
                      checked={form.editSingleUnitFromGroup}
                      onChange={() => form.setEditSingleUnitFromGroup(true)}
                      className="w-4 h-4 text-amber-600 focus:ring-amber-500"
                    />
                    <Package size={18} className={form.editSingleUnitFromGroup ? 'text-amber-600' : 'text-slate-400'} />
                    <span className="text-sm leading-snug">
                      Editar solo <strong>1 unidad individual</strong> (desglosar)
                    </span>
                  </label>
                </div>

                {form.editSingleUnitFromGroup && (
                  <p className="text-[11px] text-amber-800 font-semibold mt-2.5 bg-amber-100/70 p-2.5 rounded-xl border border-amber-200">
                    ℹ️ Al guardar, se restará 1 unidad del lote original (quedando {cantidadLote - 1} unidades) y se creará esta unidad editada como un activo individual de 1 unidad sin alterar las demás.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <h3 className="text-[11px] font-bold text-[#002855] uppercase tracking-wider mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            1. Seleccione la Categoría
          </h3>

          {/* Trigger tipo mega menú */}
          <button
            ref={menuCategoriasBtnRef}
            type="button"
            onClick={toggleMenuCategorias}
            className={`w-full h-10 flex items-center gap-2.5 px-3 bg-white border rounded-md shadow-sm hover:border-slate-400 transition-all text-left ${
              menuCategoriasOpen
                ? 'border-[#002855] ring-2 ring-[#002855]/15'
                : 'border-slate-300'
            }`}
          >
            {currentCategoryObj ? (
              <>
                {(() => {
                  const meta = getCategoryMeta((currentCategoryObj as any)?.slug);
                  const Icon = meta.icon;
                  return (
                    <span className={`w-7 h-7 rounded-md ${meta.chip} flex items-center justify-center shrink-0`}>
                      <Icon size={15} strokeWidth={1.75} className={meta.iconColor} />
                    </span>
                  );
                })()}
                <span className="min-w-0 flex-1 text-[11px] font-semibold text-[#002855] truncate">
                  {currentCategoryObj.name}
                </span>
              </>
            ) : (
              <>
                <span className="w-7 h-7 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                  <Package size={15} className="text-slate-400" />
                </span>
                <span className="min-w-0 flex-1 text-[11px] font-medium text-slate-400 truncate">
                  Seleccionar categoría...
                </span>
              </>
            )}
            <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform duration-200 ${menuCategoriasOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Panel mega menú (portal para no ser recortado por el modal) */}
          {menuCategoriasOpen && menuCategoriasPos && createPortal(
            <div
              ref={menuCategoriasPanelRef}
              style={{ position: 'fixed', top: menuCategoriasPos.top, left: menuCategoriasPos.left, width: menuCategoriasPos.width, zIndex: 9999 }}
              className="bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fadeIn"
            >
              <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <p className="text-[10px] font-bold text-[#002855] uppercase tracking-wider">Categorías de activo</p>
                <p className="text-[10px] text-slate-400">{sortedCategories.length} disponibles</p>
              </div>
              <div className="max-h-[300px] overflow-y-auto overscroll-contain p-3 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sortedCategories.map(cat => {
                    const meta = getCategoryMeta((cat as any).slug);
                    const Icon = meta.icon;
                    const isSelected = form.formData.category_id === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => seleccionarCategoria(cat)}
                        className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg border-2 text-left transition-all ${isSelected
                          ? 'border-[#002855] bg-[#002855]/5'
                          : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                          }`}
                      >
                        <span className={`w-9 h-9 rounded-lg ${meta.chip} ${meta.chipHover} flex items-center justify-center shrink-0 transition-colors`}>
                          <Icon size={18} strokeWidth={1.75} className={meta.iconColor} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[11px] font-semibold uppercase tracking-wide truncate ${isSelected ? 'text-[#002855]' : 'text-slate-700'}`}>
                            {cat.name}
                          </span>
                        </span>
                        {isSelected && <Check size={14} className="text-[#002855] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>,
            document.body
          )}
        </div>

        {/* Mini tutorial: guía cuando aún no se elige categoría */}
        {!currentCategory && (
          <div className="border-2 border-dashed border-slate-200 rounded-xl p-5 bg-slate-50/40">
            <div className="flex items-center gap-2 mb-3">
              <MousePointerClick size={15} className="text-[#002855]" />
              <p className="text-[11px] font-bold text-[#002855] uppercase tracking-wider">¿Cómo seleccionar tu activo?</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2.5">
                <span className="w-6 h-6 rounded-full bg-[#002855] text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                <p className="text-[11px] text-slate-600 leading-tight"><strong className="text-[#002855]">Categoría</strong> — abre el menú de arriba y elige una</p>
              </div>
              <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2.5">
                <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-500 text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                <p className="text-[11px] text-slate-600 leading-tight"><strong className="text-slate-500">Tipo</strong> — aquí aparecerán los tipos de esa categoría</p>
              </div>
              <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2.5">
                <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-500 text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
                <p className="text-[11px] text-slate-600 leading-tight"><strong className="text-slate-500">Siguiente</strong> — continúa con ubicación y detalles</p>
              </div>
            </div>
          </div>
        )}

        {currentCategory && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-300">
            <h3 className="text-[11px] font-bold text-[#002855] uppercase tracking-wider mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                2. Seleccione el Tipo de Activo
              </div>
            </h3>

            {/* Confirmación cuando ya hay tipo seleccionado */}
            {form.formData.tipo_activo && (
              <div className="mb-3 flex items-center gap-2 bg-emerald-50/60 border border-emerald-200 rounded-lg px-3 py-2">
                <Check size={14} className="text-emerald-600 shrink-0" />
                <p className="text-[11px] text-emerald-800">
                  Tipo seleccionado: <strong>{tipoActivoValue}</strong> — ya puedes continuar.
                </p>
              </div>
            )}

            {/* Trigger tipo mega menú */}
            <button
              ref={menuTipoBtnRef}
              type="button"
              onClick={toggleMenuTipo}
              className={`w-full h-10 flex items-center gap-2.5 px-3 bg-white border rounded-md shadow-sm hover:border-slate-400 transition-all text-left ${
                menuTipoOpen
                  ? 'border-emerald-500 ring-2 ring-emerald-200'
                  : !form.formData.tipo_activo
                    ? 'border-emerald-300'
                    : 'border-slate-300'
              }`}
            >
              <span className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${form.formData.tipo_activo ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                <Layers size={15} className={form.formData.tipo_activo ? 'text-emerald-600' : 'text-slate-400'} />
              </span>
              {form.formData.tipo_activo ? (
                <span className="min-w-0 flex-1 text-[11px] font-semibold text-[#002855] uppercase truncate">
                  {tipoActivoValue}
                </span>
              ) : (
                <span className="min-w-0 flex-1 text-[11px] font-medium text-slate-400 truncate">
                  Seleccionar tipo de activo...
                </span>
              )}
              <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform duration-200 ${menuTipoOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Panel mega menú de tipos (portal) */}
            {menuTipoOpen && menuTipoPos && createPortal(
              <div
                ref={menuTipoPanelRef}
                style={{ position: 'fixed', top: menuTipoPos.top, left: menuTipoPos.left, width: menuTipoPos.width, zIndex: 9999 }}
                className="bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fadeIn"
              >
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold text-[#002855] uppercase tracking-wider">Tipos de activo</p>
                  <div className="relative flex-1 max-w-[180px]">
                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar tipo..."
                      value={tipoActivoSearch}
                      onChange={(e) => setTipoActivoSearch(e.target.value)}
                      autoFocus
                      className="w-full pl-7 pr-2 py-1.5 text-[11px] font-normal border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white"
                    />
                  </div>
                </div>
                <div className="max-h-[280px] overflow-y-auto overscroll-contain p-2.5 custom-scrollbar">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {filteredTiposActivo.map(tipo => {
                      const isSelected = form.formData.tipo_activo === tipo;
                      return (
                        <button
                          key={tipo}
                          type="button"
                          onClick={() => seleccionarTipo(tipo)}
                          className={`px-3 py-2 rounded-lg border text-center transition-all ${isSelected
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/60'
                            }`}
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-wide leading-tight">{tipo}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(!tipoActivoSearch || 'otro'.includes(tipoActivoSearch.toLowerCase())) && (
                    <button
                      type="button"
                      onClick={() => seleccionarTipo('Otro')}
                      className={`mt-1.5 w-full px-3 py-2 rounded-lg border text-center transition-all ${form.formData.tipo_activo === 'Otro'
                        ? 'border-amber-500 bg-amber-50 text-amber-700'
                        : 'border-dashed border-slate-300 bg-white text-slate-500 hover:border-amber-300 hover:bg-amber-50/60'
                        }`}
                    >
                      <span className="block text-[10px] font-semibold uppercase tracking-wide">Otro (escribir manualmente)...</span>
                    </button>
                  )}
                  {filteredTiposActivo.length === 0 && (
                    <div className="text-center py-4 text-[12px] font-normal text-slate-400">
                      No se encontraron resultados{tipoActivoSearch ? ` para "${tipoActivoSearch}"` : ''}.
                    </div>
                  )}
                </div>
              </div>,
              document.body
            )}

            {form.formData.tipo_activo === 'Otro' && (
              <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                <FormGrid columns={1}>
                  <FormField label="Tipo de Activo (Personalizado)" required>
                    <FormInput
                      name="tipo_activo_custom"
                      value={form.formData.tipo_activo_custom || ''}
                      onChange={form.handleChange}
                      placeholder="Escriba el tipo de activo..."
                      required
                    />
                  </FormField>
                </FormGrid>
                {sugerenciasTipo.length > 0 && (
                  <div className="mt-2 space-y-1.5 animate-in fade-in duration-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">¿No quisiste decir?</p>
                    {sugerenciasTipo.map((s, i) => (
                      <button
                        key={`${s.catKey}-${s.tipo}-${i}`}
                        type="button"
                        onClick={() => aplicarSugerenciaTipo(s)}
                        className="w-full flex items-center gap-2 px-3 py-2 bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-200 rounded-lg text-left transition-colors group"
                      >
                        <Check size={13} className="text-emerald-600 shrink-0" />
                        <span className="text-[11px] text-slate-600">
                          <strong className="text-[#002855]">{s.catLabel}</strong>
                          <span className="text-slate-400"> · </span>
                          {s.tipo}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Paso 2: Ubicación e Identificación */}
      <div className="space-y-4">
        <FormGrid columns={2}>
          <FormField label="Código Único">
            <FormInput name="codigo_unico" value={form.formData.codigo_unico} onChange={form.handleChange} disabled readOnly title="Código generado automáticamente, no editable" className="bg-slate-100 text-slate-500 tabular-nums cursor-not-allowed" />
          </FormField>
          <FormField label="Nombre del Activo" required>
            <FormInput name="item" value={form.formData.item} onChange={form.handleChange} placeholder="Ej. Laptop Dell Latitude" required />
          </FormField>
          <FormField label="Sede" required>
            <FormSelect
              name="location_id"
              value={form.formData.location_id}
              onChange={(e) => form.setField('location_id', e.target.value as string)}
            >
              <option value="">Seleccionar Sede...</option>
              {form.locations.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </FormSelect>
          </FormField>
          <FormField label="Área de Ubicación">
            <FormSelect
              name="area_ubicacion"
              value={areaValue === 'Otro' || areaEsCustom ? '__otro__' : areaValue}
              onChange={(e) => {
                const v = e.target.value;
                form.setField('area_ubicacion', v === '__otro__' ? 'Otro' : v);
              }}
            >
              <option value="">Seleccionar...</option>
              {filteredAreaOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__otro__">Otro</option>
            </FormSelect>
          </FormField>
        </FormGrid>
      </div>

      {/* Paso 3: Detalles Físicos y Estado */}
      <div className="space-y-4">
        <FormGrid columns={3}>
          <FormField label="Marca">
            <FormInput name="brand" value={form.formData.brand} onChange={form.handleChange} placeholder="Ej. Dell, HP, Lenovo" />
          </FormField>
          <FormField label="Modelo">
            <FormInput name="model" value={form.formData.model} onChange={form.handleChange} placeholder="Ej. Latitude 5420" />
          </FormField>
          <FormField label="Número de Serie">
            <FormInput name="serial_number" value={form.formData.serial_number} onChange={form.handleChange} placeholder="S/N" />
          </FormField>
          <FormField label="Estado" required>
            <FormSelect
              name="estado_uso"
              value={form.formData.estado_uso}
              onChange={(e) => form.setField('estado_uso', e.target.value as string)}
            >
              <option value="">Seleccionar Estado...</option>
              <option value="Operativo">Operativo</option>
              <option value="En reparación">En reparación</option>
              <option value="De baja">De baja</option>
              <option value="En almacén">En almacén</option>
            </FormSelect>
          </FormField>
          <FormField label="Fecha de Adquisición">
            <DateTimePicker
              value={form.formData.fecha_adquisicion || ''}
              onChange={(val) => form.setField('fecha_adquisicion', val)}
              placeholder="Seleccionar fecha"
            />
          </FormField>
          <FormField label="Valor de Adquisición (S/.)">
            <FormInput type="number" step="0.01" name="valor_estimado" value={form.formData.valor_estimado} onChange={form.handleChange} placeholder="0.00" />
          </FormField>
          <FormField label="Garantía" gridCols={1}>
            <div className="flex items-center h-10 mt-1">
              <input
                type="checkbox"
                id="tiene_garantia"
                checked={tieneGarantia}
                onChange={(e) => {
                  setTieneGarantia(e.target.checked);
                  if (!e.target.checked) form.setField('garantia_hasta', '');
                }}
                className="w-4 h-4 text-blue-600 bg-white border-slate-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="tiene_garantia" className="ml-2 text-sm text-slate-700 cursor-pointer">
                El activo tiene garantía
              </label>
            </div>
          </FormField>
          {tieneGarantia && (
            <FormField label="Garantía Hasta" gridCols={2}>
              <DateTimePicker
                value={form.formData.garantia_hasta || ''}
                onChange={(val) => form.setField('garantia_hasta', val)}
                placeholder="Seleccionar fecha"
              />
            </FormField>
          )}
        </FormGrid>
      </div>

      {/* Paso 4: Detalles Específicos */}
      <div className="space-y-4">
        {currentCategory && camposCategoria.length > 0 && (
          <FormGrid columns={3}>
            {camposCategoria.map(renderField)}
          </FormGrid>
        )}
        {!currentCategory ? (
          <div className="py-12 flex items-center justify-center text-slate-400 text-sm font-medium tracking-wide">
            Seleccione una categoría en el paso anterior.
          </div>
        ) : camposPorTipo.length === 0 ? (
          <div className="py-12 flex items-center justify-center text-slate-400 text-sm font-medium tracking-wide">
            No hay campos adicionales para este tipo de activo.
          </div>
        ) : (
          <FormGrid columns={3}>
            {camposPorTipo.map(renderField)}
          </FormGrid>
        )}
      </div>
    </MultiStepForm>
  );
}
