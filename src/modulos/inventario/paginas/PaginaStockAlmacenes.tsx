import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, 
  Layers, 
  ArrowUpRight, 
  ArrowDownLeft, 
  ArrowRightLeft, 
  SlidersHorizontal, 
  AlertTriangle, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  FileSpreadsheet, 
  Building2, 
  MapPin, 
  Calendar, 
  User, 
  TrendingDown, 
  Boxes, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Info,
  X,
  RefreshCw,
  Tag
} from 'lucide-react';
import { supabase, StockItem, StockMovement, Warehouse, Location } from '../../../compartido/servicios/supabase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useAllowedLocations } from '../../../compartido/ganchos/useSedesPermitidas';
import LoadingSpinner from '../../../compartido/componentes/interfaz/IndicadorCarga';
import Skeleton, {
  TableSkeleton,
} from '../../../compartido/componentes/interfaz/Skeleton';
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
  TableActionButton,
} from '../../../compartido/componentes/interfaz/Tabla';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';

type TabView = 'stock' | 'movimientos' | 'almacenes';

export default function PaginaStockAlmacenes() {
  const { success: notifySuccess, error: notifyError, confirm } = useNotify();
  const allowedLocations = useAllowedLocations();

  const [activeTab, setActiveTab] = useState<TabView>('stock');
  const [loading, setLoading] = useState(true);

  // Datos principales
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);

  // Filtros y búsquedas
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('todos');
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Modales
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);

  const [showMovementModal, setShowMovementModal] = useState(false);
  const [movementTargetItem, setMovementTargetItem] = useState<StockItem | null>(null);
  const [movementType, setMovementType] = useState<'entrada' | 'salida' | 'ajuste' | 'transferencia'>('entrada');
  const [movementQty, setMovementQty] = useState<string>('1');
  const [movementMotivo, setMovementMotivo] = useState('');
  const [movementDocRef, setMovementDocRef] = useState('');
  const [movementTargetWarehouseId, setMovementTargetWarehouseId] = useState('');
  const [movementOriginWarehouseId, setMovementOriginWarehouseId] = useState('');

  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [newWhName, setNewWhName] = useState('');
  const [newWhCode, setNewWhCode] = useState('');
  const [newWhLocationId, setNewWhLocationId] = useState('');
  const [newWhSpecific, setNewWhSpecific] = useState('');
  const [newWhResponsable, setNewWhResponsable] = useState('');
  const [newWhDesc, setNewWhDesc] = useState('');

  // Form states para nuevo/editar item
  const [formCodigo, setFormCodigo] = useState('');
  const [formNombre, setFormNombre] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCat, setFormCat] = useState('Insumos');
  const [formMarca, setFormMarca] = useState('');
  const [formModelo, setFormModelo] = useState('');
  const [formUnidad, setFormUnidad] = useState('unidad');
  const [formStockMin, setFormStockMin] = useState('5');
  const [formStockInicial, setFormStockInicial] = useState('0');
  const [formWarehouseId, setFormWarehouseId] = useState('');
  const [formUbicacion, setFormUbicacion] = useState('');
  const [formProveedor, setFormProveedor] = useState('');
  const [formPrecio, setFormPrecio] = useState('0');
  const [formObs, setFormObs] = useState('');

  // Cargar datos
  const fetchAllData = async () => {
    try {
      setLoading(true);

      // 1. Almacenes y Sedes
      const [{ data: whData }, { data: locData }] = await Promise.all([
        supabase.from('warehouses').select('*, locations(id, name)').order('nombre'),
        supabase.from('locations').select('id, name').order('name'),
      ]);

      // Restricción por sede: solo almacenes/items/movimientos de las sedes permitidas
      const restricted = allowedLocations !== null;
      const allowedWarehouseIds = new Set(
        restricted
          ? (whData || [])
              .filter((w: any) => w.location_id && allowedLocations!.includes(w.location_id))
              .map((w: any) => w.id)
          : []
      );
      const inAllowedScope = (locationId?: string | null) =>
        !restricted || (locationId != null && allowedLocations!.includes(locationId));

      const filteredWh = restricted ? (whData || []).filter((w: any) => inAllowedScope(w.location_id)) : whData;
      const filteredLocs = restricted ? (locData || []).filter((l: any) => allowedLocations!.includes(l.id)) : locData;

      if (filteredWh) setWarehouses(filteredWh as Warehouse[]);
      if (filteredLocs) setLocations(filteredLocs as Location[]);

      // 2. Artículos de Stock
      const { data: itemsData, error: itemsErr } = await supabase
        .from('stock_items')
        .select('*, warehouses(id, nombre, location_id, locations(name))')
        .order('nombre');

      if (!itemsErr && itemsData) {
        const scopedItems = restricted
          ? itemsData.filter((i: any) => i.warehouse_id ? allowedWarehouseIds.has(i.warehouse_id) : inAllowedScope(i.warehouses?.location_id))
          : itemsData;
        setStockItems(scopedItems as StockItem[]);
      } else {
        // Si la tabla stock_items no estuviera creada aún, intentar leer spare_parts como fallback seguro
        const { data: spData } = await supabase.from('spare_parts').select('*').order('name');
        if (spData) {
          const adapted: StockItem[] = spData.map((sp: any) => ({
            id: sp.id,
            codigo_interno: sp.part_number || `ART-${sp.id.slice(0, 5).toUpperCase()}`,
            nombre: sp.name,
            descripcion: sp.description,
            categoria: sp.category || 'Repuestos',
            marca: sp.manufacturer,
            unidad_medida: sp.unit || 'unidad',
            stock_actual: Number(sp.quantity) || 0,
            stock_minimo: Number(sp.min_quantity) || 5,
            ubicacion_estante: sp.location,
            proveedor: sp.supplier,
            precio_referencial: Number(sp.unit_price) || 0,
            observaciones: '',
          }));
          setStockItems(adapted);
        }
      }

      // 3. Movimientos
      const { data: movData } = await supabase
        .from('stock_movements')
        .select('*, stock_items(codigo_interno, nombre, unidad_medida), warehouses(nombre), target_warehouse:target_warehouse_id(nombre)')
        .order('movement_date', { ascending: false })
        .limit(200);

      if (movData) {
        // Los movimientos heredan el alcance del artículo al que pertenecen
        const sourceItems = itemsData || [];
        const allowedItemIds = new Set(
          (restricted ? sourceItems.filter((i: any) => i.warehouse_id ? allowedWarehouseIds.has(i.warehouse_id) : inAllowedScope(i.warehouses?.location_id)) : sourceItems)
            .map((i: any) => i.id)
        );
        const scopedMovs = restricted
          ? movData.filter((m: any) => allowedItemIds.has(m.item_id))
          : movData;
        setMovements(scopedMovs as StockMovement[]);
      }

    } catch (err) {
      console.error('Error cargando stock:', err);
      notifyError('No se pudieron cargar todos los datos de almacén');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Categorías únicas
  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    stockItems.forEach(i => { if (i.categoria) set.add(i.categoria); });
    return Array.from(set).sort();
  }, [stockItems]);

  // Artículos filtrados
  const filteredItems = useMemo(() => {
    return stockItems.filter(item => {
      // Filtro almacén
      if (selectedWarehouse !== 'todos' && item.warehouse_id !== selectedWarehouse) return false;
      // Filtro categoría
      if (selectedCategory !== 'todas' && item.categoria !== selectedCategory) return false;
      // Filtro bajo stock
      if (onlyLowStock && Number(item.stock_actual) > Number(item.stock_minimo)) return false;
      // Búsqueda
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        item.codigo_interno?.toLowerCase().includes(term) ||
        item.nombre?.toLowerCase().includes(term) ||
        item.marca?.toLowerCase().includes(term) ||
        item.modelo?.toLowerCase().includes(term) ||
        item.proveedor?.toLowerCase().includes(term) ||
        item.ubicacion_estante?.toLowerCase().includes(term)
      );
    });
  }, [stockItems, selectedWarehouse, selectedCategory, onlyLowStock, searchTerm]);

  // Contadores de resumen
  const stats = useMemo(() => {
    const totalProductos = stockItems.length;
    let totalExistencias = 0;
    let bajoStock = 0;
    let valorizadoTotal = 0;

    stockItems.forEach(it => {
      const cant = Number(it.stock_actual) || 0;
      const min = Number(it.stock_minimo) || 0;
      const precio = Number(it.precio_referencial) || 0;
      totalExistencias += cant;
      valorizadoTotal += (cant * precio);
      if (cant <= min) bajoStock++;
    });

    return { totalProductos, totalExistencias, bajoStock, valorizadoTotal };
  }, [stockItems]);

  // Abrir modal de nuevo producto
  const handleOpenNewItem = () => {
    setEditingItem(null);
    setFormCodigo(`PRD-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormNombre('');
    setFormDesc('');
    setFormCat('Insumos');
    setFormMarca('');
    setFormModelo('');
    setFormUnidad('unidad');
    setFormStockMin('5');
    setFormStockInicial('0');
    setFormWarehouseId(warehouses[0]?.id || '');
    setFormUbicacion('');
    setFormProveedor('');
    setFormPrecio('0');
    setFormObs('');
    setShowItemModal(true);
  };

  // Abrir modal de edición
  const handleOpenEditItem = (item: StockItem) => {
    setEditingItem(item);
    setFormCodigo(item.codigo_interno);
    setFormNombre(item.nombre);
    setFormDesc(item.descripcion || '');
    setFormCat(item.categoria || 'Insumos');
    setFormMarca(item.marca || '');
    setFormModelo(item.modelo || '');
    setFormUnidad(item.unidad_medida || 'unidad');
    setFormStockMin(String(item.stock_minimo || 5));
    setFormStockInicial(String(item.stock_actual || 0));
    setFormWarehouseId(item.warehouse_id || '');
    setFormUbicacion(item.ubicacion_estante || '');
    setFormProveedor(item.proveedor || '');
    setFormPrecio(String(item.precio_referencial || 0));
    setFormObs(item.observaciones || '');
    setShowItemModal(true);
  };

  // Guardar producto
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCodigo.trim() || !formNombre.trim()) {
      notifyError('El código interno y el nombre son obligatorios');
      return;
    }

    try {
      const payload: any = {
        codigo_interno: formCodigo.trim(),
        nombre: formNombre.trim(),
        descripcion: formDesc.trim() || null,
        categoria: formCat,
        marca: formMarca.trim() || null,
        modelo: formModelo.trim() || null,
        unidad_medida: formUnidad,
        stock_minimo: parseFloat(formStockMin) || 0,
        warehouse_id: formWarehouseId || null,
        ubicacion_estante: formUbicacion.trim() || null,
        proveedor: formProveedor.trim() || null,
        precio_referencial: parseFloat(formPrecio) || 0,
        observaciones: formObs.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (!editingItem) {
        payload.stock_actual = parseFloat(formStockInicial) || 0;
        const { error } = await supabase.from('stock_items').insert(payload);
        if (error) throw error;
        notifySuccess('Producto registrado exitosamente en catálogo');
      } else {
        const { error } = await supabase.from('stock_items').update(payload).eq('id', editingItem.id);
        if (error) throw error;
        notifySuccess('Producto actualizado correctamente');
      }

      setShowItemModal(false);
      fetchAllData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al guardar producto: ' + err.message);
    }
  };

  // Eliminar producto
  const handleDeleteItem = async (item: StockItem) => {
    const ok = await confirm(
      `¿Deseas eliminar permanentemente "${item.nombre}" (${item.codigo_interno}) del catálogo de stock?`,
      'Confirmar eliminación'
    );
    if (!ok) return;

    try {
      const { error } = await supabase.from('stock_items').delete().eq('id', item.id);
      if (error) throw error;
      notifySuccess('Producto eliminado del catálogo');
      fetchAllData();
    } catch (err: any) {
      console.error(err);
      notifyError('No se pudo eliminar el producto: ' + err.message);
    }
  };

  // Abrir modal de movimiento rápido
  const handleOpenMovementModal = (item: StockItem, type: 'entrada' | 'salida' | 'ajuste' | 'transferencia' = 'entrada') => {
    setMovementTargetItem(item);
    setMovementType(type);
    setMovementQty('1');
    setMovementMotivo('');
    setMovementDocRef('');
    setMovementOriginWarehouseId(item.warehouse_id || warehouses[0]?.id || '');
    setMovementTargetWarehouseId(warehouses.find(w => w.id !== item.warehouse_id)?.id || '');
    setShowMovementModal(true);
  };

  // Ejecutar movimiento
  const handleExecuteMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementTargetItem) return;

    const qty = parseFloat(movementQty);
    if (isNaN(qty) || qty <= 0) {
      notifyError('Ingresa una cantidad válida mayor a 0');
      return;
    }

    if (!movementMotivo.trim()) {
      notifyError('Debes especificar el motivo del movimiento');
      return;
    }

    const currentStock = Number(movementTargetItem.stock_actual) || 0;
    let newStock = currentStock;

    if (movementType === 'entrada') {
      newStock = currentStock + qty;
    } else if (movementType === 'salida') {
      if (qty > currentStock) {
        notifyError(`Stock insuficiente. Stock actual: ${currentStock} ${movementTargetItem.unidad_medida}`);
        return;
      }
      newStock = currentStock - qty;
    } else if (movementType === 'ajuste') {
      // En ajuste, la cantidad ingresada se interpreta como el stock real final conciliado
      newStock = qty;
    } else if (movementType === 'transferencia') {
      if (!movementTargetWarehouseId) {
        notifyError('Selecciona el almacén destino para la transferencia');
        return;
      }
      if (qty > currentStock) {
        notifyError(`Stock insuficiente para transferir. Stock disponible: ${currentStock}`);
        return;
      }
      newStock = currentStock - qty;
    }

    try {
      // 1. Actualizar stock del item
      const { error: updateErr } = await supabase
        .from('stock_items')
        .update({
          stock_actual: newStock,
          updated_at: new Date().toISOString()
        })
        .eq('id', movementTargetItem.id);

      if (updateErr) throw updateErr;

      // 2. Registrar kárdex en stock_movements
      const movPayload = {
        item_id: movementTargetItem.id,
        warehouse_id: movementOriginWarehouseId || movementTargetItem.warehouse_id || null,
        movement_type: movementType,
        quantity: qty,
        previous_stock: currentStock,
        new_stock: newStock,
        target_warehouse_id: movementType === 'transferencia' ? movementTargetWarehouseId : null,
        motivo: movementMotivo.trim(),
        documento_referencia: movementDocRef.trim() || null,
        movement_date: new Date().toISOString()
      };

      await supabase.from('stock_movements').insert(movPayload);

      notifySuccess(`Movimiento de ${movementType} registrado exitosamente. Nuevo stock: ${newStock}`);
      setShowMovementModal(false);
      fetchAllData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error registrando movimiento: ' + err.message);
    }
  };

  // Crear Almacén Físico
  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWhName.trim()) {
      notifyError('El nombre del almacén es obligatorio');
      return;
    }

    try {
      const code = newWhCode.trim() || `ALM-${Math.floor(100 + Math.random() * 900)}`;
      const { error } = await supabase.from('warehouses').insert({
        nombre: newWhName.trim(),
        codigo: code,
        location_id: newWhLocationId || null,
        ubicacion_especifica: newWhSpecific.trim() || null,
        responsable: newWhResponsable.trim() || null,
        descripcion: newWhDesc.trim() || null,
        activo: true
      });

      if (error) throw error;
      notifySuccess('Almacén creado exitosamente');
      setShowWarehouseModal(false);
      fetchAllData();
    } catch (err: any) {
      console.error(err);
      notifyError('Error al crear almacén: ' + err.message);
    }
  };

  // Exportar Excel
  const handleExportExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Inventario de Stock');

      worksheet.columns = [
        { header: 'Código Interno', key: 'codigo', width: 16 },
        { header: 'Nombre del Producto', key: 'nombre', width: 32 },
        { header: 'Categoría', key: 'categoria', width: 18 },
        { header: 'Marca', key: 'marca', width: 16 },
        { header: 'Modelo', key: 'modelo', width: 16 },
        { header: 'Unidad', key: 'unidad', width: 12 },
        { header: 'Stock Actual', key: 'stock_actual', width: 14 },
        { header: 'Stock Mínimo', key: 'stock_minimo', width: 14 },
        { header: 'Almacén', key: 'almacen', width: 22 },
        { header: 'Ubicación / Estante', key: 'ubicacion', width: 20 },
        { header: 'Precio Ref. (S/)', key: 'precio', width: 16 },
        { header: 'Total Valorizado (S/)', key: 'total_val', width: 20 },
        { header: 'Proveedor', key: 'proveedor', width: 24 },
      ];

      filteredItems.forEach(it => {
        const cant = Number(it.stock_actual) || 0;
        const precio = Number(it.precio_referencial) || 0;
        worksheet.addRow({
          codigo: it.codigo_interno,
          nombre: it.nombre,
          categoria: it.categoria,
          marca: it.marca || '—',
          modelo: it.modelo || '—',
          unidad: it.unidad_medida,
          stock_actual: cant,
          stock_minimo: Number(it.stock_minimo) || 0,
          almacen: it.warehouses?.nombre || 'General',
          ubicacion: it.ubicacion_estante || '—',
          precio: precio.toFixed(2),
          total_val: (cant * precio).toFixed(2),
          proveedor: it.proveedor || '—',
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Stock_Almacen_GSC_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      notifySuccess('Reporte de existencias exportado a Excel');
    } catch (e) {
      console.error(e);
      notifyError('Error al exportar Excel');
    }
  };

  // Exportar PDF
  const handleExportPDF = () => {
    const doc = new jsPDF('landscape');
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 297, 30, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('REPORTE GENERAL DE EXISTENCIAS Y STOCK DE ALMACÉN', 14, 18);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`GSC SISTEMA INTEGRADO — FECHA: ${new Date().toLocaleDateString('es-PE')} — TOTAL PRODUCTOS: ${filteredItems.length}`, 14, 25);

    autoTable(doc, {
      startY: 36,
      head: [['Código', 'Producto / Insumo', 'Categoría', 'Marca/Modelo', 'Almacén', 'Stock Actual', 'Stock Mín.', 'Precio Ref.', 'Valor Total']],
      body: filteredItems.map(it => {
        const cant = Number(it.stock_actual) || 0;
        const precio = Number(it.precio_referencial) || 0;
        return [
          it.codigo_interno,
          it.nombre,
          it.categoria,
          `${it.marca || ''} ${it.modelo || ''}`.trim() || '—',
          it.warehouses?.nombre || 'General',
          `${cant} ${it.unidad_medida}`,
          `${it.stock_minimo} ${it.unidad_medida}`,
          `S/ ${precio.toFixed(2)}`,
          `S/ ${(cant * precio).toFixed(2)}`
        ];
      }),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(`Reporte_Stock_GSC_${new Date().toISOString().split('T')[0]}.pdf`);
    notifySuccess('Reporte de existencias exportado a PDF');
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* ENCABEZADO PRINCIPAL */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Módulo de Almacenes
            </span>
            <span className="text-xs text-slate-400">Existencias, Insumos & Kárdex</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Boxes className="text-blue-600" size={26} />
            Gestión Integral de Stock y Almacenes
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Control físico de consumibles, repuestos e insumos empresariales independiente de activos fijos patrimoniales.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fetchAllData}
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            title="Refrescar datos"
          >
            <RefreshCw size={15} />
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet size={14} />
            Excel
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <Download size={14} />
            PDF
          </button>

          <button
            type="button"
            onClick={() => setShowWarehouseModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <Building2 size={14} />
            Nuevo Almacén
          </button>

          <button
            type="button"
            onClick={handleOpenNewItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <Plus size={15} />
            Nuevo Insumo / Producto
          </button>
        </div>
      </div>

      {/* DASHBOARD INDICADORES RÁPIDOS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
            <Package size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Catálogo de Ítems</span>
            <p className="text-lg font-bold text-slate-900">{stats.totalProductos}</p>
            <span className="text-[11px] text-slate-500">Productos registrados</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
            <Layers size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unidades Físicas</span>
            <p className="text-lg font-bold text-slate-900">{stats.totalExistencias.toLocaleString('es-PE')}</p>
            <span className="text-[11px] text-slate-500">Existencias totales</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
            stats.bajoStock > 0 ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
          }`}>
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Stock Crítico</span>
            <p className={`text-lg font-bold ${stats.bajoStock > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {stats.bajoStock}
            </p>
            <span className="text-[11px] text-slate-500">Por debajo del mínimo</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
            <TrendingDown size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Valorización Total</span>
            <p className="text-lg font-bold text-emerald-700">S/ {stats.valorizadoTotal.toFixed(2)}</p>
            <span className="text-[11px] text-slate-500">Inventario valorizado</span>
          </div>
        </div>
      </div>

      {/* TABS DE VISTA */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 pt-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('stock')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'stock'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Boxes size={15} />
            Catálogo y Existencias ({stockItems.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('movimientos')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'movimientos'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowRightLeft size={15} />
            Kárdex y Movimientos ({movements.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('almacenes')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'almacenes'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 size={15} />
            Almacenes por Sede ({warehouses.length})
          </button>
        </div>

        {/* CONTENIDO TAB 1: CATÁLOGO Y EXISTENCIAS */}
        {activeTab === 'stock' && (
          <div>
            {/* Barra de Filtros y Búsqueda */}
            <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative w-full md:w-80">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por código, producto, marca, estante..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
                {/* Selector Almacén */}
                <select
                  value={selectedWarehouse}
                  onChange={(e) => setSelectedWarehouse(e.target.value)}
                  className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-white focus:outline-none font-medium text-slate-700"
                >
                  <option value="todos">Todos los Almacenes</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.nombre}</option>
                  ))}
                </select>

                {/* Selector Categoría */}
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-white focus:outline-none font-medium text-slate-700"
                >
                  <option value="todas">Todas las Categorías</option>
                  {categoriesList.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                {/* Botón Filtro Bajo Stock */}
                <button
                  type="button"
                  onClick={() => setOnlyLowStock(!onlyLowStock)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${
                    onlyLowStock
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle size={13} />
                  Solo Stock Bajo
                </button>
              </div>
            </div>

            {/* TABLA DE PRODUCTOS */}
            {loading ? (
              <div className="p-12 space-y-3">
                <Skeleton variant="card" />
                <Skeleton variant="card" />
                <Skeleton variant="card" />
                <Skeleton variant="card" />
                <Skeleton variant="card" />
              </div>
            ) : filteredItems.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Insumo / Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Almacén & Estante</TableHead>
                    <TableHead>Nivel de Stock</TableHead>
                    <TableHead>Precio Ref.</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead className="text-center">Acciones Rápidas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map(item => {
                    const cant = Number(item.stock_actual) || 0;
                    const min = Number(item.stock_minimo) || 0;
                    const precio = Number(item.precio_referencial) || 0;
                    const isLow = cant <= min;
                    const percentage = min > 0 ? Math.min(100, Math.round((cant / (min * 2)) * 100)) : 100;

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono font-bold text-blue-700">
                          {item.codigo_interno}
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            <TableCellPrimary>{item.nombre}</TableCellPrimary>
                            {(item.marca || item.modelo) && (
                              <TableCellSecondary>
                                {item.marca} {item.modelo}
                              </TableCellSecondary>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <TableCellBadge variant="neutral">
                            {item.categoria}
                          </TableCellBadge>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800 text-[13px]">{item.warehouses?.nombre || 'Almacén General'}</span>
                            <TableCellSecondary>
                              {item.ubicacion_estante ? `Estante: ${item.ubicacion_estante}` : 'Sin estante'}
                            </TableCellSecondary>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-bold ${isLow ? 'text-amber-600' : 'text-slate-800'}`}>
                                {cant} {item.unidad_medida}
                              </span>
                              <TableCellSecondary>
                                Mín: {min}
                              </TableCellSecondary>
                            </div>
                            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isLow ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-slate-600 font-medium">
                          S/ {precio.toFixed(2)}
                        </TableCell>

                        <TableCell className="font-bold text-slate-900">
                          S/ {(cant * precio).toFixed(2)}
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Botón Entrada */}
                            <TableActionButton
                              icon={<ArrowDownLeft size={14} />}
                              onClick={() => handleOpenMovementModal(item, 'entrada')}
                              title="Registrar Entrada"
                            />
                            {/* Botón Salida */}
                            <TableActionButton
                              icon={<ArrowUpRight size={14} />}
                              onClick={() => handleOpenMovementModal(item, 'salida')}
                              title="Registrar Salida"
                            />
                            {/* Botón Transferencia */}
                            <TableActionButton
                              icon={<ArrowRightLeft size={13} />}
                              onClick={() => handleOpenMovementModal(item, 'transferencia')}
                              title="Transferir a otro almacén"
                            />
                            {/* Botón Ajuste */}
                            <TableActionButton
                              icon={<SlidersHorizontal size={13} />}
                              onClick={() => handleOpenMovementModal(item, 'ajuste')}
                              title="Ajuste de inventario físico"
                            />
                            {/* Botón Editar */}
                            <TableActionButton
                              icon={<Edit3 size={13} />}
                              onClick={() => handleOpenEditItem(item)}
                              title="Editar producto"
                            />
                            {/* Botón Eliminar */}
                            <TableActionButton
                              icon={<Trash2 size={13} />}
                              onClick={() => handleDeleteItem(item)}
                              title="Eliminar producto"
                              variant="danger"
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                <Boxes size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="font-semibold text-slate-600">No se encontraron productos o insumos con los filtros seleccionados.</p>
                <p className="text-[11px] text-slate-400 mt-1">Crea un nuevo producto con el botón superior para iniciar el control de stock.</p>
              </div>
            )}
          </div>
        )}

        {/* CONTENIDO TAB 2: KÁRDEX Y MOVIMIENTOS */}
        {activeTab === 'movimientos' && (
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Historial de Movimientos de Almacén (Kárdex)
                </h3>
                <p className="text-xs text-slate-500">Trazabilidad detallada de entradas, salidas, transferencias y correcciones de existencias.</p>
              </div>
            </div>

            {movements.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha y Hora</TableHead>
                    <TableHead>Tipo Movimiento</TableHead>
                    <TableHead>Producto / Insumo</TableHead>
                    <TableHead>Almacén Origen/Destino</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Stock Resultante</TableHead>
                    <TableHead>Motivo / Documento</TableHead>
                    <TableHead>Responsable</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map(mov => {
                    const badgeVariant =
                      mov.movement_type === 'entrada'
                        ? 'success'
                        : mov.movement_type === 'salida'
                        ? 'danger'
                        : mov.movement_type === 'transferencia'
                        ? 'info'
                        : 'warning';

                    const typeLabels: Record<string, string> = {
                      entrada: 'Entrada',
                      salida: 'Salida',
                      transferencia: 'Transferencia',
                      ajuste: 'Ajuste',
                    };

                    return (
                      <TableRow key={mov.id}>
                        <TableCell className="text-slate-500 font-mono text-[11px]">
                          {new Date(mov.movement_date).toLocaleString('es-PE')}
                        </TableCell>

                        <TableCell>
                          <TableCellBadge variant={badgeVariant as any}>
                            {typeLabels[mov.movement_type] || mov.movement_type}
                          </TableCellBadge>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            <TableCellPrimary>{mov.stock_items?.nombre || 'Producto'}</TableCellPrimary>
                            <span className="text-[10px] font-mono text-blue-600">{mov.stock_items?.codigo_interno}</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800 text-[13px]">{mov.warehouses?.nombre || 'Almacén Principal'}</span>
                            {mov.target_warehouse && (
                              <span className="text-[11px] text-indigo-600 font-medium">→ Hacia: {mov.target_warehouse.nombre}</span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="font-bold text-slate-900">
                          {mov.movement_type === 'entrada' ? `+${mov.quantity}` : mov.movement_type === 'salida' ? `-${mov.quantity}` : mov.quantity} {mov.stock_items?.unidad_medida || 'und'}
                        </TableCell>

                        <TableCell className="font-mono text-xs text-slate-600">
                          {mov.previous_stock} → <span className="font-bold text-slate-900">{mov.new_stock}</span>
                        </TableCell>

                        <TableCell className="max-w-xs truncate">
                          <p className="font-medium text-slate-800 truncate" title={mov.motivo}>{mov.motivo}</p>
                          {mov.documento_referencia && (
                            <TableCellSecondary>Doc: {mov.documento_referencia}</TableCellSecondary>
                          )}
                        </TableCell>

                        <TableCell className="text-slate-600 text-xs">
                          {mov.performed_by_name || 'Usuario del Sistema'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
                <ArrowRightLeft size={36} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
                <p className="font-semibold text-slate-600">Sin movimientos de kárdex registrados aún.</p>
                <p className="text-[11px] text-slate-400 mt-1">Las entradas, salidas y transferencias se auditarán automáticamente aquí.</p>
              </div>
            )}
          </div>
        )}

        {/* CONTENIDO TAB 3: ALMACENES POR SEDE */}
        {activeTab === 'almacenes' && (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Almacenes y Depósitos Físicos
                </h3>
                <p className="text-xs text-slate-500">Bodegas de existencias asociadas a sedes operativas de la empresa.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowWarehouseModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus size={14} />
                Agregar Almacén
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {warehouses.map(wh => {
                const whItemCount = stockItems.filter(i => i.warehouse_id === wh.id).length;

                return (
                  <div key={wh.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                          <Building2 size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{wh.nombre}</h4>
                          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">{wh.codigo || 'S/C'}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Activo
                      </span>
                    </div>

                    <div className="text-xs space-y-1.5 pt-2 border-t border-slate-100 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-rose-500 shrink-0" />
                        <span className="truncate">Sede: <strong className="text-slate-800">{wh.locations?.name || 'Sede Principal'}</strong></span>
                      </div>
                      {wh.ubicacion_especifica && (
                        <p className="text-[11px] text-slate-400 pl-4">{wh.ubicacion_especifica}</p>
                      )}
                      {wh.responsable && (
                        <div className="flex items-center gap-1.5">
                          <User size={13} className="text-blue-500 shrink-0" />
                          <span>Responsable: <strong className="text-slate-800">{wh.responsable}</strong></span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Productos almacenados:</span>
                      <span className="font-bold text-blue-600 px-2 py-0.5 bg-blue-50 rounded-lg">{whItemCount} ítems</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: NUEVO / EDITAR PRODUCTO */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[80vh] flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Package size={18} className="text-blue-600" />
                {editingItem ? 'Editar Producto / Insumo' : 'Registrar Nuevo Producto de Stock'}
              </h3>
              <button onClick={() => setShowItemModal(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Código Interno *</label>
                  <input
                    type="text"
                    required
                    value={formCodigo}
                    onChange={(e) => setFormCodigo(e.target.value)}
                    placeholder="PRD-001"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoría *</label>
                  <input
                    type="text"
                    required
                    value={formCat}
                    onChange={(e) => setFormCat(e.target.value)}
                    placeholder="Insumos, Repuestos, Consumibles..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre Descriptivo *</label>
                <input
                  type="text"
                  required
                  value={formNombre}
                  onChange={(e) => setFormNombre(e.target.value)}
                  placeholder="Ej: Cable UTP Categoría 6, Filtro de Aceite, Toner HP..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    value={formMarca}
                    onChange={(e) => setFormMarca(e.target.value)}
                    placeholder="Ej: Siemon, HP, 3M"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Modelo</label>
                  <input
                    type="text"
                    value={formModelo}
                    onChange={(e) => setFormModelo(e.target.value)}
                    placeholder="Ej: Cat6 UTP Azul"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unidad de Medida *</label>
                  <select
                    value={formUnidad}
                    onChange={(e) => setFormUnidad(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    <option value="unidad">Unidad(es)</option>
                    <option value="metro">Metro(s)</option>
                    <option value="caja">Caja(s)</option>
                    <option value="rollo">Rollo(s)</option>
                    <option value="litro">Litro(s)</option>
                    <option value="kg">Kilogramo(s)</option>
                    <option value="par">Par(es)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {editingItem ? 'Stock Actual' : 'Stock Inicial'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={Boolean(editingItem)}
                    value={formStockInicial}
                    onChange={(e) => setFormStockInicial(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Stock Mínimo (Alerta)</label>
                  <input
                    type="number"
                    step="any"
                    value={formStockMin}
                    onChange={(e) => setFormStockMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Precio Ref. (S/)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formPrecio}
                    onChange={(e) => setFormPrecio(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Almacén Asignado</label>
                  <select
                    value={formWarehouseId}
                    onChange={(e) => setFormWarehouseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  >
                    <option value="">Almacén General</option>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ubicación / Estante</label>
                  <input
                    type="text"
                    value={formUbicacion}
                    onChange={(e) => setFormUbicacion(e.target.value)}
                    placeholder="Estante B - Nivel 2"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Proveedor Habitual</label>
                <input
                  type="text"
                  value={formProveedor}
                  onChange={(e) => setFormProveedor(e.target.value)}
                  placeholder="Nombre de la empresa proveedora"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={formObs}
                  onChange={(e) => setFormObs(e.target.value)}
                  placeholder="Detalles sobre uso, compatibilidad o almacenamiento..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors"
                >
                  {editingItem ? 'Guardar Cambios' : 'Registrar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTRAR MOVIMIENTO (KÁRDEX) */}
      {showMovementModal && movementTargetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[80dvh] overflow-y-auto">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Registrar Movimiento de Stock
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {movementTargetItem.codigo_interno} — {movementTargetItem.nombre}
                </p>
              </div>
              <button onClick={() => setShowMovementModal(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleExecuteMovement} className="p-4 sm:p-6 space-y-4 text-xs">
              {/* Selector de Tipo */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Tipo de Operación *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setMovementType('entrada')}
                    className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      movementType === 'entrada'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <ArrowDownLeft size={13} /> Entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('salida')}
                    className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      movementType === 'salida'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <ArrowUpRight size={13} /> Salida
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('transferencia')}
                    className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      movementType === 'transferencia'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <ArrowRightLeft size={13} /> Traslado
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('ajuste')}
                    className={`py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      movementType === 'ajuste'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <SlidersHorizontal size={13} /> Ajuste
                  </button>
                </div>
              </div>

              {/* Cantidad y Stock Info */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 font-medium block text-[11px]">Stock Actual Disponible</span>
                  <span className="text-base font-bold text-slate-900">
                    {movementTargetItem.stock_actual} {movementTargetItem.unidad_medida}
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {movementType === 'ajuste' ? 'Nuevo Stock Físico *' : 'Cantidad a Mover *'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0.01"
                    value={movementQty}
                    onChange={(e) => setMovementQty(e.target.value)}
                    className="w-32 px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-right text-sm"
                  />
                </div>
              </div>

              {/* Si es transferencia: Almacén destino */}
              {movementType === 'transferencia' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Almacén Destino *</label>
                  <select
                    value={movementTargetWarehouseId}
                    onChange={(e) => setMovementTargetWarehouseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium"
                  >
                    <option value="">Selecciona Almacén Receptor...</option>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.nombre} ({w.locations?.name || 'Sede'})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Motivo */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Motivo del Movimiento *</label>
                <input
                  type="text"
                  required
                  placeholder={
                    movementType === 'entrada' ? 'Ej: Compra de reposición mensual según O/C 450' :
                    movementType === 'salida' ? 'Ej: Entrega para mantenimiento de sede central' :
                    movementType === 'transferencia' ? 'Ej: Reabastecimiento de insumos a sede Trujillo' :
                    'Ej: Conteo físico semestral y corrección por merma'
                  }
                  value={movementMotivo}
                  onChange={(e) => setMovementMotivo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              {/* Documento de referencia */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Documento de Referencia (Opcional)</label>
                <input
                  type="text"
                  placeholder="Guía de Remisión, Factura, Vale de Salida N°..."
                  value={movementDocRef}
                  onChange={(e) => setMovementDocRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMovementModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors"
                >
                  Confirmar Movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: NUEVO ALMACÉN FÍSICO */}
      {showWarehouseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[80dvh] overflow-y-auto">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 size={18} className="text-blue-600" />
                Registrar Nuevo Almacén
              </h3>
              <button onClick={() => setShowWarehouseModal(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveWarehouse} className="p-4 sm:p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre del Almacén *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Almacén Principal, Almacén de Tránsito"
                  value={newWhName}
                  onChange={(e) => setNewWhName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Código</label>
                  <input
                    type="text"
                    placeholder="ALM-01"
                    value={newWhCode}
                    onChange={(e) => setNewWhCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sede Asociada</label>
                  <select
                    value={newWhLocationId}
                    onChange={(e) => setNewWhLocationId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  >
                    <option value="">Selecciona Sede...</option>
                    {locations.map(loc => (
                      <option key={loc.id} value={loc.id}>{loc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ubicación Específica</label>
                <input
                  type="text"
                  placeholder="Piso 1, Galpón B, Puerta 3"
                  value={newWhSpecific}
                  onChange={(e) => setNewWhSpecific(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Responsable del Almacén</label>
                <input
                  type="text"
                  placeholder="Nombre del jefe o encargado de almacén"
                  value={newWhResponsable}
                  onChange={(e) => setNewWhResponsable(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  placeholder="Finalidad del almacén o notas..."
                  value={newWhDesc}
                  onChange={(e) => setNewWhDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWarehouseModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors"
                >
                  Crear Almacén
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
