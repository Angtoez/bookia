// Diálogo con el QR de recogida de una reserva (feature 003, historia 1). Como ConfirmDialog,
// usa <dialog>: el navegador gestiona el foco y la tecla Escape.
import { useEffect, useId, useRef } from 'react';
import { formatPrice } from '../utils/formatPrice.js';
import { QrCode } from './QrCode.jsx';

/**
 * @param {{reservation: object|null, currency?: string, onClose: () => void}} props
 *   El diálogo está abierto mientras `reservation` no sea null.
 */
export function PickupQrDialog({ reservation, currency, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  const open = Boolean(reservation);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // jsdom no implementa showModal: en las pruebas basta con el atributo open.
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  const handleCancel = (event) => {
    // Escape: el estado lo controla el padre, no el navegador.
    event.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-surface p-0 shadow-xl backdrop:bg-black/60"
    >
      {reservation && (
        <div className="space-y-4 p-6 text-center">
          <h2 id={titleId} className="text-lg font-semibold text-stone-900">
            Tu código de recogida
          </h2>
          <QrCode
            value={reservation.pickup_code}
            label={`QR del código ${reservation.pickup_code}`}
            className="mx-auto block w-64 max-w-full rounded-md"
          />
          <p className="font-mono text-2xl font-bold tracking-widest text-stone-900">
            {reservation.pickup_code}
          </p>
          <div className="space-y-1 text-sm text-stone-700">
            <p className="font-semibold text-stone-900">{reservation.book_title}</p>
            <p>
              {reservation.store_name} · {formatPrice(reservation.price_cents, currency)}
            </p>
            <p>Enséñalo en la tienda para recoger tu libro.</p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-stone-300 bg-surface px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
