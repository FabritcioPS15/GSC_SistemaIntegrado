import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AssetWithDetails, AssetAssignment, AssetTransfer } from '../servicios/supabase';

/**
 * Genera y descarga un Acta Oficial de Entrega y Recepción de Activo Patrimonial en formato PDF.
 */
export function generarActaEntregaPDF(
  asset: AssetWithDetails,
  assignment: Partial<AssetAssignment> & {
    usuarioNombre?: string;
    usuarioCargo?: string;
    usuarioDni?: string;
    entregadoPorNombre?: string;
    sedeNombre?: string;
    areaNombre?: string;
  }
) {
  const doc = new jsPDF();
  const codigo = asset.codigo_patrimonial || asset.codigo_unico || 'S/C';
  const fecha = assignment.assigned_at
    ? new Date(assignment.assigned_at).toLocaleDateString('es-PE')
    : new Date().toLocaleDateString('es-PE');
  const hora = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

  // Encabezado corporativo
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('ACTA DE ENTREGA Y ASIGNACIÓN DE ACTIVO PATRIMONIAL', 14, 15);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('GSC SISTEMA INTEGRADO — CONTROL PATRIMONIAL Y CUSTODIA DE BIENES', 14, 23);

  // Cuadro informativo de emisión
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`N° ACTA: ACT-${codigo}-${Date.now().toString().slice(-4)}`, 14, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fecha y Hora de Emisión: ${fecha} - ${hora}`, 120, 40);

  // 1. Datos de las Partes
  autoTable(doc, {
    startY: 45,
    head: [['DATOS DEL CUSTODIO RECEPTOR', 'DATOS DE LA SEDE Y ÁREA']],
    body: [
      [
        `Colaborador: ${assignment.usuarioNombre || asset.responsable_asignado || 'Personal asignado'}\n` +
        `Documento / Cargo: ${assignment.usuarioCargo || assignment.usuarioDni || 'Personal de la empresa'}\n` +
        `Estado Asignación: Activa / En uso`,
        `Sede: ${assignment.sedeNombre || asset.locations?.name || 'Sede Principal'}\n` +
        `Departamento / Área: ${assignment.areaNombre || asset.areas?.name || asset.area || 'General'}\n` +
        `Ubicación Específica: ${asset.ubicacion_especifica || 'Puesto de trabajo asignado'}`
      ]
    ],
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
    theme: 'grid'
  });

  // 2. Características del Bien Patrimonial
  const currentY = (doc as any).lastAutoTable.finalY + 6;
  const nombreActivo = asset.nombre || asset.item || asset.descripcion || `${asset.brand || ''} ${asset.model || ''}`.trim() || 'Activo Empresarial';
  const categoria = asset.categories?.name || asset.tipo_activo || 'General';

  autoTable(doc, {
    startY: currentY,
    head: [['DESCRIPCIÓN DEL ACTIVO ASIGNADO', 'CARACTERÍSTICAS TÉCNICAS Y CONDICIÓN']],
    body: [
      [
        `Nombre: ${nombreActivo}\n` +
        `Código Patrimonial: ${codigo}\n` +
        `Categoría: ${categoria}\n` +
        `Marca: ${asset.brand || 'No especificada'}\n` +
        `Modelo: ${asset.model || 'No especificado'}\n` +
        `Número de Serie: ${asset.serial_number || 'S/N'}`,
        `Condición Física de Entrega: ${assignment.condicion_entrega || asset.condicion_fisica || 'Bueno'}\n` +
        `Estado Operativo: ${asset.estado_operativo || 'En Uso'}\n` +
        (asset.processor ? `Procesador: ${asset.processor}\n` : '') +
        (asset.ram ? `RAM: ${asset.ram} | Almacenamiento: ${asset.almacenamiento || asset.capacity || 'N/A'}\n` : '') +
        (asset.operating_system ? `Sistema Operativo: ${asset.operating_system}\n` : '') +
        `Observaciones: ${assignment.notes || asset.notes || 'Ninguna observación especial'}`
      ]
    ],
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
    theme: 'grid'
  });

  // 3. Declaración y Cláusulas de Compromiso
  const clausulasY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('TÉRMINOS Y COMPROMISO DE CUSTODIA PATRIMONIAL:', 14, clausulasY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const clausulaTexto = 
    "El colaborador receptor declara haber recibido en la fecha y en la condición física indicada el bien patrimonial antes detallado, comprometiéndose a destinarlo exclusivamente al desarrollo de sus funciones laborales. Asimismo, asume la responsabilidad de su custodia, conservación y correcto uso conforme a las políticas de seguridad de la información y gestión de activos de la empresa. En caso de pérdida, sustracción, deterioro indebido o desvinculación laboral, el custodio se obliga a notificar de inmediato al área de TI / Patrimonio y restituir el bien en las mismas condiciones en que fue entregado, salvo el desgaste natural derivado de su uso regular.";
  
  const lineas = doc.splitTextToSize(clausulaTexto, 182);
  doc.text(lineas, 14, clausulasY + 5);

  // 4. Firmas
  const firmasY = clausulasY + 38;

  // Línea de firma 1: Entrega
  doc.setDrawColor(100, 116, 139);
  doc.line(20, firmasY, 90, firmasY);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('ENTREGADO POR (PATRIMONIO / TI)', 25, firmasY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(assignment.entregadoPorNombre || 'Administrador de Activos GSC', 25, firmasY + 10);
  doc.text('GSC Sistema Integrado', 25, firmasY + 14);

  // Línea de firma 2: Receptor
  doc.line(120, firmasY, 190, firmasY);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('RECIBÍ CONFORME (CUSTODIO)', 128, firmasY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Nombre: ${assignment.usuarioNombre || asset.responsable_asignado || 'Colaborador'}`, 128, firmasY + 10);
  doc.text('DNI / Firma: ______________________', 128, firmasY + 14);

  doc.save(`Acta_Entrega_${codigo}.pdf`);
}

/**
 * Genera y descarga un Acta Oficial de Traslado y Transferencia Interna de Activo Patrimonial en PDF.
 */
export function generarActaTransferenciaPDF(
  asset: AssetWithDetails,
  transfer: Partial<AssetTransfer> & {
    sedeOrigenNombre?: string;
    sedeDestinoNombre?: string;
    areaOrigenNombre?: string;
    areaDestinoNombre?: string;
    autorizadoPor?: string;
    motivoTexto?: string;
  }
) {
  const doc = new jsPDF();
  const codigo = asset.codigo_patrimonial || asset.codigo_unico || 'S/C';
  const fecha = transfer.transfer_date
    ? new Date(transfer.transfer_date).toLocaleDateString('es-PE')
    : new Date().toLocaleDateString('es-PE');

  // Encabezado
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('ACTA DE TRASLADO Y TRANSFERENCIA INTERNA DE BIEN', 14, 15);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('GSC SISTEMA INTEGRADO — MOVILIDAD PATRIMONIAL INTER-SEDES', 14, 23);

  // Cuadro informativo
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`N° TRASLADO: TRA-${codigo}-${Date.now().toString().slice(-4)}`, 14, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fecha de Movimiento: ${fecha}`, 130, 40);

  // Tabla Sedes Origen y Destino
  autoTable(doc, {
    startY: 45,
    head: [['ORIGEN DEL ACTIVO', 'DESTINO AUTORIZADO']],
    body: [
      [
        `Sede Origen: ${transfer.sedeOrigenNombre || 'Sede Origen'}\n` +
        `Área Origen: ${transfer.areaOrigenNombre || 'General'}\n` +
        `Custodio Previo: ${asset.responsable_asignado || 'Custodia interna'}`,
        `Sede Destino: ${transfer.sedeDestinoNombre || 'Sede Destino'}\n` +
        `Área Destino: ${transfer.areaDestinoNombre || 'Por asignar'}\n` +
        `Estado Traslado: Completado / Recibido`
      ]
    ],
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
    theme: 'grid'
  });

  // Detalle del Activo y Motivo
  const currentY = (doc as any).lastAutoTable.finalY + 6;
  const nombreActivo = asset.nombre || asset.item || asset.descripcion || `${asset.brand || ''} ${asset.model || ''}`.trim() || 'Activo Empresarial';

  autoTable(doc, {
    startY: currentY,
    head: [['DATOS DEL BIEN TRASLADADO', 'MOTIVO Y JUSTIFICACIÓN DEL TRASLADO']],
    body: [
      [
        `Nombre: ${nombreActivo}\n` +
        `Código Patrimonial: ${codigo}\n` +
        `Marca / Modelo: ${asset.brand || '—'} / ${asset.model || '—'}\n` +
        `Serie: ${asset.serial_number || 'S/N'}\n` +
        `Condición Física: ${asset.condicion_fisica || 'Bueno'}`,
        `Motivo: ${transfer.motivoTexto || transfer.motivo || 'Reubicación por necesidad operativa'}\n` +
        `Guía de Remisión: ${transfer.guia_remision || 'No requerida (traslado interno)'}\n` +
        `Autorizado por: ${transfer.autorizadoPor || 'Gerencia de Operaciones / TI'}`
      ]
    ],
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
    theme: 'grid'
  });

  // Firmas
  const firmasY = (doc as any).lastAutoTable.finalY + 35;

  doc.setDrawColor(100, 116, 139);
  doc.line(20, firmasY, 90, firmasY);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('EMISIÓN / DESPACHO (ORIGEN)', 25, firmasY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Sede: ${transfer.sedeOrigenNombre || 'Origen'}`, 25, firmasY + 10);
  doc.text('Firma y DNI: ____________________', 25, firmasY + 14);

  doc.line(120, firmasY, 190, firmasY);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('RECEPCIÓN CONFORME (DESTINO)', 125, firmasY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Sede: ${transfer.sedeDestinoNombre || 'Destino'}`, 125, firmasY + 10);
  doc.text('Firma y DNI: ____________________', 125, firmasY + 14);

  doc.save(`Acta_Transferencia_${codigo}.pdf`);
}
