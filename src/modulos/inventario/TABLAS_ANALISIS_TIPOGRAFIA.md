# 📊 ANÁLISIS COMPLETO DE TIPOGRAFÍA EN TABLAS

## 🎯 OBJETIVO
Analizar y estandarizar tamaños de fuente, tipografía y consistencia visual en todas las tablas del sistema.

---

## 📐 ESTÁNDAR ACTUAL DE TABLAS (FUENTE DE VERDAD)

### Componente: `src/compartido/componentes/interfaz/Tabla.tsx`

#### **Header de Tabla (`TableHead`)**
```tsx
<span className="text-[11px] font-bold text-[#002855] uppercase tracking-[0.14em]">
  {children}
</span>
```

**Características:**
- Tamaño: `11px` (fijo)
- Peso: `font-bold` (700)
- Color: `#002855` (azul oscuro MTC)
- Tracking: `0.14em` (muy espaciado, estilo técnico)
- Case: `uppercase`

#### **Celdas de Datos (`TableCell`)**
```tsx
<td className="px-4 py-3.5 text-left align-middle">
  {children}
</td>
```

**Contenido por tipo:**

1. **Texto Principal (`TableCellPrimary`):**
   ```tsx
   <span className="text-[13px] font-semibold text-[#002855] leading-tight tracking-tight">
     {children}
   </span>
   ```
   - Tamaño: `13px`
   - Peso: `font-semibold` (600)
   - Color: `#002855` (azul oscuro MTC)
   - Leading: `tight` (líneas muy juntas)
   - Tracking: `tight` (ligero espaciado)

2. **Texto Secundario (`TableCellSecondary`):**
   ```tsx
   <span className="text-[11px] font-medium text-slate-400 tracking-wide">
     {children}
   </span>
   ```
   - Tamaño: `11px`
   - Peso: `font-medium` (500)
   - Color: `slate-400` (gris muy suave)
   - Tracking: `wide` (espaciado amplio)

#### **Badges/Etiquetas (`TableCellBadge`)**
```tsx
<span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border tracking-wide uppercase">
  {children}
</span>
```

**Variantes:**
| Variante | Color de fondo | Color de texto | Border |
|----------|----------------|----------------|--------|
| default | `bg-slate-100` | `text-slate-700` | `border-slate-200` |
| success | `bg-emerald-50` | `text-emerald-700` | `border-emerald-200/60` |
| warning | `bg-amber-50` | `text-amber-700` | `border-amber-200/60` |
| danger | `bg-rose-50` | `text-rose-700` | `border-rose-200/60` |
| info | `bg-blue-50` | `text-[#002855]` | `border-blue-200/60` |
| neutral | `bg-slate-100` | `text-slate-600` | `border-slate-200` |

**Características:**
- Tamaño: `11px` (fijo)
- Peso: `font-semibold` (600)
- Tracking: `wide`
- Case: `uppercase`

#### **Iconos en Celdas (`TableCellIcon`)**
```tsx
<div className="w-9 h-9 rounded-lg flex items-center justify-center shadow-xs transition-all duration-200 bg-slate-100 text-slate-500 group-hover/row:bg-[#002855] group-hover/row:text-white">
  {icon}
</div>
```

**Características:**
- Tamaño: `w-9 h-9` (36px × 36px)
- Fondo: `bg-slate-100` → hover `bg-[#002855]`
- Icono: `text-slate-500` → hover `text-white`

#### **Botones de Acción (`TableActionButton`)**
```tsx
<button className="w-8 h-8 flex items-center justify-center bg-white rounded-lg border border-slate-200 transition-all shadow-xs">
  {icon}
</button>
```

**Características:**
- Tamaño: `w-8 h-8` (32px × 32px)
- Border: `border-slate-200`
- Hover states con colores semánticos

---

## 🎨 ESTILOS GLOBALES CSS (`src/estilos.css`)

### **Zebra Striping**
```css
.gsc-table tbody tr:nth-child(even):not(:hover):not(.bg-blue-50) {
  background-color: #f8fafc;
}
```

**Comportamiento:**
- Filas pares: `#f8fafc` (gris muy suave)
- Filas impares: blanco (por defecto)
- Excepción: filas con hover o clase `.bg-blue-50`

### **Tipografía Base en Tablas GSC**
```css
.gsc-table thead th {
  font-size: 11px;
  letter-spacing: 0.05em;
}

.gsc-table tbody td {
  font-size: 13px;
}
```

**Nota:** Estos estilos globales son redundantes con los componentes de Tabla.tsx, pero proporcionan fallback seguro.

---

## 📊 ANÁLISIS COMPARATIVO POR MÓDULO

### **MÓDULO INVENTARIO** ✅ (Estándar)

#### Header:
```tsx
<TableHead sortable ...>
  Activo
</TableHead>
```
- Tamaño: `11px` ✅
- Color: `#002855` ✅
- Tracking: `0.14em` ✅

#### Celdas:
```tsx
<TableCell className="font-bold">
  <div className="flex flex-col">
    <TableCellPrimary>...</TableCellPrimary>
    <TableCellSecondary>...</TableCellSecondary>
  </div>
</TableCell>
```
- Primary: `13px` ✅
- Secondary: `11px` ✅

#### Badges de Estado:
```tsx
<TableCellBadge variant="success">Activo</TableCellBadge>
```
- Tamaño: `11px` ✅
- Color según variante ✅

**CONCLUSIÓN:** Cumple perfectamente con el estándar.

---

### **MÓDULO SOLICITUDES** ⚠️ (Inconsistencias)

#### Header personalizado:
```tsx
<div className="border-b border-slate-100 pb-2 flex items-center gap-2">
  <div className="w-1 h-4 bg-blue-600 shrink-0" />
  <h3 className="text-[11px] font-normal text-[#002855] uppercase tracking-wider">
    Información de la Solicitud
  </h3>
</div>
```

**PROBLEMA:**
- Tamaño: `11px` ✅ (correcto)
- Peso: `font-normal` ❌ (debería ser `font-bold`)
- Tracking: `tracking-wider` ❌ (debería ser `tracking-[0.14em]`)

**RECOMENDACIÓN:**
```tsx
<h3 className="text-[11px] font-bold text-[#002855] uppercase tracking-[0.14em]">
  Información de la Solicitud
</h3>
```

---

### **MÓDULO MANTENIMIENTO** ⚠️ (Inconsistencias)

#### Header personalizado:
```tsx
<TableHead sortable ... onClick={() => handleSort('asset')}>
  Activo
</TableHead>
```
- Usa componente estándar ✅

#### Celdas con texto personalizado:
```tsx
<div className="flex flex-col">
  <TableCellPrimary>...</TableCellPrimary>
  <TableCellSecondary>...</TableCellSecondary>
</div>
```
- Usa componentes estándar ✅

**EXCEPCIÓN:** En vista de grid (móvil):
```tsx
<p className="text-[12px] font-black text-slate-800 truncate leading-tight">
  {(assetHistory.asset as any).item || ...}
</p>
<p className="text-[10px] font-semibold text-blue-600 tabular-nums">
  {assetHistory.totalRecords} mantenimiento(s)
</p>
```

**PROBLEMA:**
- Tamaño: `12px` ❌ (debería ser `13px`)
- Peso: `font-black` ❌ (demasiado pesado, usar `font-semibold`)
- Color: `text-slate-800` ❌ (usar `#002855` para consistencia)

**RECOMENDACIÓN:**
```tsx
<p className="text-[13px] font-semibold text-[#002855] truncate leading-tight">
  {(assetHistory.asset as any).item || ...}
</p>
<p className="text-[11px] font-medium text-blue-600 tabular-nums">
  {assetHistory.totalRecords} mantenimiento(s)
</p>
```

---

### **MÓDULO ACCESOS MTC** ✅ (Estándar)

#### Header:
```tsx
<TableHead sortable ...>
  Nombre del Acceso
</TableHead>
```
- Usa componente estándar ✅

#### Celdas:
```tsx
<TableCell className="font-bold">
  <TableCellPrimary>{formData.name}</TableCellPrimary>
</TableCell>
```
- Usa componentes estándar ✅

**CONCLUSIÓN:** Cumple perfectamente con el estándar.

---

### **MÓDULO CÁMARAS** ⚠️ (Inconsistencias)

#### Header personalizado:
```tsx
<TableHead sortable ...>
  Nombre de la Cámara
</TableHead>
```
- Usa componente estándar ✅

#### Celdas con iconos:
```tsx
<TableCell className="flex items-center gap-2">
  <Icon size={14} />
  <span className="text-[13px] font-semibold text-[#002855]">{camera.name}</span>
</TableCell>
```

**ANÁLISIS:**
- Tamaño: `13px` ✅ (correcto)
- Peso: `font-semibold` ✅ (correcto)
- Color: `#002855` ✅ (correcto)

**CONCLUSIÓN:** Cumple con el estándar.

---

### **MÓDULO COTIZACIONES** ⚠️ (Inconsistencias)

#### Header personalizado:
```tsx
<TableHead sortable ...>
  Cliente
</TableHead>
```
- Usa componente estándar ✅

#### Celdas con precios:
```tsx
<TableCell className="text-right">
  <span className="text-[13px] font-bold text-emerald-700 tabular-nums">
    S/ {quote.total.toFixed(2)}
  </span>
</TableCell>
```

**ANÁLISIS:**
- Tamaño: `13px` ✅ (correcto)
- Peso: `font-bold` ⚠️ (aceptable para precios, pero usar `font-semibold` para consistencia)
- Color: `text-emerald-700` ✅ (semántico para dinero)

**RECOMENDACIÓN:** Cambiar a `font-semibold` para mantener consistencia.

---

## 📋 CHECKLIST DE CONSISTENCIA

### **Header de Tablas:**
- [ ] Tamaño: `11px` ✅
- [ ] Peso: `font-bold` (700) ⚠️ (algunos usan `font-normal`)
- [ ] Color: `#002855` ✅
- [ ] Tracking: `tracking-[0.14em]` ❌ (algunos usan `tracking-wider`)
- [ ] Case: `uppercase` ✅

### **Celdas de Datos:**
- [ ] Texto principal: `13px font-semibold #002855` ✅
- [ ] Texto secundario: `11px font-medium slate-400` ✅
- [ ] Badges: `11px font-semibold uppercase` ✅

### **Excepciones Permitidas:**
- [x] Precios/monto: puede usar `font-bold` y colores semánticos (emerald, blue)
- [x] Vista móvil/grid: puede ajustar tamaños ligeramente para legibilidad en pantallas pequeñas

---

## 🎨 PALETA DE COLORES ESTÁNDAR PARA TABLAS

### **Texto:**
| Uso | Color | Hex |
|-----|-------|-----|
| Principal | Azul oscuro MTC | `#002855` |
| Secundario | Gris suave | `slate-400` (#cbd5e1) |
| Terciario | Gris medio | `slate-600` (#64748b) |

### **Badges/Etiquetas:**
| Estado | Fondo | Texto | Border |
|--------|-------|-------|--------|
| Activo/Éxito | `emerald-50` | `emerald-700` | `emerald-200/60` |
| Pendiente/Advertencia | `amber-50` | `amber-700` | `amber-200/60` |
| Error/Peligro | `rose-50` | `rose-700` | `rose-200/60` |
| Información | `blue-50` | `#002855` | `blue-200/60` |

### **Fondos:**
| Estado | Color | Uso |
|--------|-------|-----|
| Header | `slate-50/90` | Encabezados fijos |
| Fila par | `#f8fafc` | Zebra striping |
| Hover | `blue-50/60` | Interacción |
| Seleccionado | `blue-50` | Selección múltiple |

---

## 🚀 RECOMENDACIONES DE MEJORA

### **1. Crear Componente de Header Estándar**

```tsx
// src/compartido/componentes/interfaz/TableHeaderStandard.tsx
export function TableHeaderStandard({ 
  title, 
  sortable = true, 
  sortDirection = 'asc', 
  onClick 
}: {
  title: string;
  sortable?: boolean;
  sortDirection?: 'asc' | 'desc';
  onClick?: () => void;
}) {
  return (
    <TableHead sortable={sortable} isSorted={!!onClick} sortDirection={sortDirection} onClick={onClick}>
      {title}
    </TableHead>
  );
}
```

### **2. Crear Componente de Celda Estándar**

```tsx
// src/compartido/componentes/interfaz/TableCellStandard.tsx
export function TableCellStandard({ 
  label, 
  value, 
  align = 'left' 
}: {
  label?: string;
  value: React.ReactNode;
  align?: 'left' | 'center' | 'right';
}) {
  return (
    <TableCell className={align === 'center' ? 'text-center' : ''} align={align}>
      {label && <span className="text-slate-400 text-[10px] uppercase tracking-wide block mb-0.5">{label}</span>}
      <span>{value}</span>
    </TableCell>
  );
}
```

### **3. Mejorar Badges con Variantes Mejoradas**

```tsx
// src/compartido/componentes/interfaz/TableBadgeStandard.tsx
export function TableBadge({ 
  children, 
  variant = 'default',
  size = 'md'
}: {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClasses = {
    sm: 'px-2 py-1 text-[10px]',
    md: 'px-2.5 py-1 text-[11px]',
    lg: 'px-3 py-1.5 text-[12px]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border tracking-wide uppercase ${sizeClasses[size]}`}>
      {children}
    </span>
  );
}
```

---

## 📊 RESUMEN DE ENCONTRADAS

### **Cumplen Estándar:** ✅
- Módulo Inventario (tabla principal)
- Módulo Accesos MTC
- Módulo Cámaras (header y celdas principales)

### **Tienen Inconsistencias:** ⚠️
- Módulo Solicitudes (headers personalizados con tracking incorrecto)
- Módulo Mantenimiento (vista móvil con tamaños diferentes)
- Módulo Cotizaciones (precios con font-bold en lugar de font-semibold)

---

## 💡 CONCLUSIÓN Y PRÓXIMOS PASOS

### **Estado Actual:**
El sistema tiene una base sólida de componentes de tabla estandarizados, pero algunos módulos usan headers y celdas personalizados que rompen la consistencia visual.

### **Prioridades:**

**Alta (Impacto Visual Inmediato):**
1. Unificar todos los headers a usar `TableHead` estándar
2. Corregir tracking en headers personalizados (`tracking-[0.14em]`)
3. Ajustar tamaños en vista móvil de mantenimiento

**Media (Mejora Consistencia):**
4. Usar componentes estandarizados para celdas con texto personalizado
5. Unificar colores de precios a `font-semibold` en lugar de `font-bold`

**Baja (Refinamiento UX):**
6. Crear componentes helper para headers/celdas estándar
7. Documentar guía de estilo para tablas

### **Beneficios de la Unificación:**
- ✅ Consistencia visual en toda la aplicación
- ✅ Mantenimiento más fácil (cambios en un lugar)
- ✅ Mejor accesibilidad (tamaños predecibles)
- ✅ Menor carga cognitiva para usuarios
