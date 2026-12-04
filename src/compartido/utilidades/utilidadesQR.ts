import QRCode from 'qrcode';

export interface GenerarQROptions {
  width?: number;
  margin?: number;
  color?: {
    dark?: string;
    light?: string;
  };
}

/**
 * Genera una DataURL base64 con el código QR para un texto o URL dada.
 */
export async function generarQRDataUrl(texto: string, opciones?: GenerarQROptions): Promise<string> {
  try {
    return await QRCode.toDataURL(texto, {
      width: opciones?.width || 256,
      margin: opciones?.margin ?? 1,
      color: {
        dark: opciones?.color?.dark || '#0f172a',
        light: opciones?.color?.light || '#ffffff',
      },
      errorCorrectionLevel: 'M',
    });
  } catch (error) {
    console.error('Error generando QR DataURL:', error);
    return '';
  }
}

const cacheLogos = new Map<string, Promise<string>>();

/**
 * Carga una imagen pública como base64 (con caché) para incrustarla en canvas/impresión.
 */
export function obtenerImagenBase64(ruta: string): Promise<string> {
  if (!cacheLogos.has(ruta)) {
    cacheLogos.set(ruta, fetch(ruta)
      .then(r => r.blob())
      .then(blob => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      })));
  }
  return cacheLogos.get(ruta)!;
}

/**
 * Construye la URL de escaneo del activo incluyendo datos de validación
 * (código, nombre, marca/modelo, serie y sede) como query params.
 * La ficha sigue abriendo normal y los lectores extraen el ID de la ruta.
 */
export function generarUrlEscaneoActivo(asset: {
  id: string;
  codigo_patrimonial?: string;
  codigo_unico?: string;
  nombre?: string;
  item?: string;
  descripcion?: string;
  brand?: string;
  model?: string;
  serial_number?: string;
  locations?: { name?: string };
}): string {
  const params = new URLSearchParams();
  const codigo = asset.codigo_patrimonial || asset.codigo_unico;
  if (codigo) params.set('cod', codigo);
  const nombre = asset.nombre || asset.item || asset.descripcion;
  if (nombre) params.set('nom', nombre);
  const marcaModelo = [asset.brand, asset.model].filter(Boolean).join(' ');
  if (marcaModelo) params.set('mm', marcaModelo);
  if (asset.serial_number) params.set('ser', asset.serial_number);
  if (asset.locations?.name) params.set('sed', asset.locations.name);
  const qs = params.toString();
  return `${window.location.origin}/inventory/activo/${asset.id}${qs ? `?${qs}` : ''}`;
}

/**
 * Imprime una etiqueta patrimonial profesional para un activo.
 */
export async function imprimirEtiquetaActivo(asset: {
  id: string;
  codigo_patrimonial?: string;
  codigo_unico?: string;
  nombre?: string;
  item?: string;
  descripcion?: string;
  brand?: string;
  model?: string;
  serial_number?: string;
  locations?: { name?: string };
}) {
  const codigo = asset.codigo_patrimonial || asset.codigo_unico || 'S/C';
  const nombre = asset.nombre || asset.item || asset.descripcion || `${asset.brand || ''} ${asset.model || ''}`.trim() || 'Activo';
  const marcaModelo = [asset.brand, asset.model].filter(Boolean).join(' - ') || 'Genérico';
  const serie = asset.serial_number || 'S/N';
  const sede = asset.locations?.name || 'GSC INTEGRADO';

  const scanUrl = generarUrlEscaneoActivo(asset);
  const qrDataUrl = await generarQRDataUrl(scanUrl, { width: 300, margin: 1, color: { dark: '#002855' } });
  const logoBase64 = await obtenerImagenBase64('/logo-en-blanco.png').catch(() => '');

  const printWindow = window.open('', '_blank', 'width=680,height=520');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Etiqueta Patrimonio - ${codigo}</title>
      <style>
        @page {
          size: 80mm 50mm;
          margin: 0;
        }
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #0f172a;
          background: #e2e8f0;
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 24px;
        }
        .etiqueta {
          width: 76mm;
          height: 46mm;
          border: 1.5px solid #0f172a;
          border-radius: 4px;
          padding: 6px 8px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: #ffffff;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
        }
        .header {
          background: #002855;
          border-radius: 3px;
          padding: 3px 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 6px;
        }
        .header .logo {
          height: 5.5mm;
          width: auto;
          object-fit: contain;
          flex-shrink: 0;
        }
        .header .sede {
          font-size: 6.5pt;
          color: rgba(255, 255, 255, 0.85);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          text-align: right;
        }
        .content {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 4px 0;
          flex: 1;
        }
        .qr-box {
          width: 25mm;
          height: 25mm;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .qr-box img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
          overflow: hidden;
        }
        .codigo {
          font-size: 11pt;
          font-weight: 900;
          font-family: monospace;
          color: #0f172a;
          line-height: 1.1;
        }
        .nombre {
          font-size: 7.5pt;
          font-weight: 700;
          color: #334155;
          line-height: 1.1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .meta {
          font-size: 6.5pt;
          color: #64748b;
          margin-top: 2px;
        }
        .meta span {
          font-weight: 600;
          color: #1e293b;
        }
        .footer {
          border-top: 1px solid #cbd5e1;
          padding-top: 2px;
          display: flex;
          justify-content: space-between;
          font-size: 5.5pt;
          color: #94a3b8;
          text-transform: uppercase;
        }
        @media print {
          @page {
            size: 80mm 50mm;
            margin: 0;
          }
          html, body {
            background: #ffffff;
            min-height: 0;
            padding: 0;
          }
          body {
            display: block;
          }
          .etiqueta {
            box-shadow: none;
            margin: 0;
            border-radius: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="etiqueta">
        <div class="header">
          ${logoBase64 ? `<img class="logo" src="${logoBase64}" alt="Logo" />` : ''}
          <span class="sede">${sede}</span>
        </div>
        <div class="content">
          <div class="qr-box">
            <img src="${qrDataUrl}" alt="QR Code" />
          </div>
          <div class="info">
            <div class="codigo">${codigo}</div>
            <div class="nombre">${nombre}</div>
            <div class="meta">Marca: <span>${marcaModelo}</span></div>
            <div class="meta">Serie: <span>${serie}</span></div>
          </div>
        </div>
        <div class="footer">
          <span>GSC SISTEMA INTEGRADO</span>
          <span>PROPIEDAD DE LA EMPRESA</span>
        </div>
      </div>
      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() {
            window.close();
          };
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
