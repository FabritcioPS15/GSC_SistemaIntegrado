import { useEffect, useRef, useState } from 'react';
import { Camera, X, ScanLine, AlertTriangle, Keyboard } from 'lucide-react';

interface EscanerQRProps {
  onClose: () => void;
  onScan: (texto: string) => void;
}

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>;
};

/**
 * Escáner de códigos QR usando la cámara del dispositivo.
 * Usa la API nativa BarcodeDetector (Chrome/Edge/Android) con fallback manual.
 */
export default function EscanerQR({ onClose, onScan }: EscanerQRProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const finishedRef = useRef(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    finishedRef.current = false;
    let raf = 0;
    let cancelled = false;

    const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
    if (!Detector) {
      setUnsupported(true);
      return;
    }

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const detector = new Detector({ formats: ['qr_code'] });
        const tick = async () => {
          if (cancelled || finishedRef.current) return;
          try {
            const codes = await detector.detect(video);
            if (codes.length > 0 && codes[0].rawValue) {
              finishedRef.current = true;
              stopCamera();
              onScan(codes[0].rawValue);
              return;
            }
          } catch {
            // frame no decodificable, continuar
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        if (!cancelled) setError('No se pudo acceder a la cámara. Revisa los permisos del navegador.');
      }
    };

    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torchOn } as unknown as MediaTrackConstraintSet] });
      setTorchOn(!torchOn);
    } catch {
      // linterna no soportada
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    finishedRef.current = true;
    stopCamera();
    onScan(manualCode.trim());
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#002855] flex items-center justify-center text-white">
              <ScanLine size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Escanear código QR</p>
              <p className="text-[11px] text-slate-500">Apunta la cámara a la etiqueta patrimonial</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {!unsupported && !error && (
            <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-[4/3]">
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              {/* Marco de enfoque */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-40 h-40 border-2 border-white/80 rounded-lg relative">
                  <span className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-[#002855] rounded-tl" />
                  <span className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-[#002855] rounded-tr" />
                  <span className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-[#002855] rounded-bl" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-[#002855] rounded-br" />
                </div>
              </div>
              <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                <button
                  type="button"
                  onClick={handleToggleTorch}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur transition-colors ${
                    torchOn ? 'bg-amber-400 text-slate-900' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <Camera size={12} /> {torchOn ? 'Linterna ON' : 'Linterna'}
                </button>
              </div>
            </div>
          )}

          {unsupported && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-amber-800">Cámara no compatible</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  Este navegador no soporta el escaneo automático. Puedes ingresar el código manualmente abajo.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-rose-500 shrink-0 mt-0.5" />
              <p className="text-xs font-bold text-rose-800">{error}</p>
            </div>
          )}

          {/* Entrada manual de respaldo */}
          <form onSubmit={handleManualSubmit} className="mt-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Keyboard size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                placeholder="O pega el código / URL escaneado"
                className="w-full pl-9 pr-3 py-2.5 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#002855]/30 focus:border-[#002855]"
              />
            </div>
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-4 py-2.5 bg-[#002855] hover:bg-blue-900 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-colors"
            >
              Validar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
