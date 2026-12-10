// Lectura del QR de recogida con la cámara (feature 003, historia 3; research R8). `qr-scanner`
// se carga con import() al montar el componente, así que no pesa en el resto de la SPA. Usa
// BarcodeDetector si el navegador lo tiene y, si no, su decodificador en un worker. Las imágenes
// se procesan en el propio dispositivo: no se envían ni se guardan.
import { useEffect, useRef, useState } from 'react';
import { normalizePickupCode } from '../utils/pickupCode.js';

// El mismo código leído varias veces seguidas se busca una sola vez (FR-023).
export const REPEAT_WINDOW_MS = 3000;

const UNAVAILABLE =
  'La cámara no está disponible o no tiene permiso: escribe el código o usa la pistola lectora.';
const FOREIGN = 'Este QR no es de una reserva de Bookia.';

/** @param {{onCode: (code: string) => void}} props recibe el código ya normalizado. */
export function QrCameraScanner({ onCode }) {
  const videoRef = useRef(null);
  const onCodeRef = useRef(onCode);
  // starting | active | unavailable
  const [status, setStatus] = useState('starting');
  const [foreign, setForeign] = useState(false);

  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let cancelled = false;
    let scanner = null;
    let last = { code: null, at: 0 };

    const handleDecode = ({ data }) => {
      const code = normalizePickupCode(data);
      if (!code) {
        setForeign(true);
        return;
      }
      setForeign(false);
      const now = Date.now();
      if (code === last.code && now - last.at < REPEAT_WINDOW_MS) return;
      last = { code, at: now };
      onCodeRef.current(code);
    };

    (async () => {
      try {
        const { default: QrScanner } = await import('qr-scanner');
        if (cancelled) return;
        if (!(await QrScanner.hasCamera())) throw new Error('Sin cámara');
        if (cancelled) return;
        scanner = new QrScanner(videoRef.current, handleDecode, {
          returnDetailedScanResult: true,
          preferredCamera: 'environment',
          maxScansPerSecond: 5,
        });
        await scanner.start();
        if (!cancelled) setStatus('active');
      } catch {
        // Sin cámara, navegador sin soporte o permiso denegado (FR-025): queda el campo de texto.
        if (!cancelled) setStatus('unavailable');
        scanner?.destroy();
        scanner = null;
      }
    })();

    // Al cerrar el diálogo o salir de la página se apaga la cámara (FR-026).
    return () => {
      cancelled = true;
      scanner?.destroy();
    };
  }, []);

  if (status === 'unavailable') {
    return (
      <p className="rounded-md bg-stone-100 px-3 py-2 text-sm text-stone-700">{UNAVAILABLE}</p>
    );
  }

  return (
    <div className="space-y-2">
      {/* La imagen se recorta al recuadro; sin audio y en línea para que iOS no la abra a
          pantalla completa. */}
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Imagen de la cámara: apunta al QR de la reserva"
        className="aspect-[4/3] max-h-60 w-full rounded-lg bg-black object-cover"
      />
      <p aria-live="polite" className="text-sm text-stone-600">
        {status === 'starting' && 'Encendiendo la cámara…'}
        {status === 'active' && !foreign && 'Apunta la cámara al QR del cliente.'}
        {foreign && <span className="font-medium text-danger">{FOREIGN}</span>}
      </p>
    </div>
  );
}
