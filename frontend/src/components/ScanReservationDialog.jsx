// Mostrador (feature 003, historias 2 y 3): busca una reserva por su código de recogida, leído
// con la cámara, escrito o tecleado por una pistola lectora (código e Intro), y la hace avanzar
// de estado.
// Se monta al abrirlo y se desmonta al cerrarlo, así que cada apertura empieza de cero.
import { useEffect, useId, useRef, useState } from 'react';
import { useConfig } from '../hooks/useConfig.js';
import { findReservationByCode, markPickedUp, markReady } from '../services/reservationsService.js';
import { formatDateTime } from '../utils/formatDate.js';
import { formatPrice } from '../utils/formatPrice.js';
import { normalizePickupCode } from '../utils/pickupCode.js';
import { cancelReasonLabel, reservationStatusLabel } from '../utils/reservationStatusLabel.js';
import { ErrorMessage } from './ErrorMessage.jsx';
import { QrCameraScanner } from './QrCameraScanner.jsx';
import { StatusBadge } from './StatusBadge.jsx';

// La única acción que se ofrece en cada estado activo (FR-017); cancelar sigue en la tabla.
const NEXT_STEP = {
  pending: { label: 'Marcar lista', run: markReady, done: 'lista para recoger' },
  ready: { label: 'Marcar recogida', run: markPickedUp, done: 'recogida' },
};

const INVALID_CODE = 'Ese código no es válido: tiene la forma BK-XXXX-XXXX.';
const BUTTON =
  'rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60';

/** Icono decorativo del botón «Escanear reserva». */
export function ScanIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
      <path d="M1 1h4v1.5H2.5V5H1zm10 0h4v4h-1.5V2.5H11zM1 11h1.5v2.5H5V15H1zm12.5 0H15v4h-4v-1.5h2.5zM4 7.25h8v1.5H4z" />
    </svg>
  );
}

/** Datos de la reserva encontrada y, según su estado, su acción o un aviso. */
function ReservationResult({ reservation, currency, busy, onAdvance }) {
  const step = NEXT_STEP[reservation.status];
  const reason = cancelReasonLabel(reservation.cancel_reason, 'admin');
  return (
    <div className="space-y-3 rounded-lg border border-stone-200 p-4 text-sm text-stone-700">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-stone-900">{reservation.book_title}</h3>
        <StatusBadge status={reservation.status} />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-stone-500">Usuario</dt>
        <dd>
          {reservation.user ? (
            `${reservation.user.name} · ${reservation.user.email}`
          ) : (
            <span className="italic">Cuenta eliminada</span>
          )}
        </dd>
        <dt className="text-stone-500">Librería</dt>
        <dd>{reservation.store_name}</dd>
        <dt className="text-stone-500">Precio</dt>
        <dd>{formatPrice(reservation.price_cents, currency)}</dd>
        <dt className="text-stone-500">Creada</dt>
        <dd>{formatDateTime(reservation.created_at)}</dd>
        {step && reservation.expires_at && (
          <>
            <dt className="text-stone-500">Plazo</dt>
            <dd>{formatDateTime(reservation.expires_at)}</dd>
          </>
        )}
      </dl>
      {step ? (
        <button
          type="button"
          onClick={onAdvance}
          disabled={busy}
          className={`${BUTTON} w-full bg-primary-700 text-white hover:bg-primary-800 focus-visible:outline-accent`}
        >
          {busy ? 'Procesando…' : step.label}
        </button>
      ) : (
        <p className="rounded-md bg-stone-100 px-3 py-2 font-medium text-stone-800">
          Esta reserva está {reservationStatusLabel(reservation.status).toLowerCase()}
          {reason ? ` (${reason})` : ''}: no hay nada que hacer.
        </p>
      )}
    </div>
  );
}

/**
 * @param {{onClose: (changed: boolean) => void}} props
 *   `changed` indica si se ha cambiado alguna reserva, para recargar la tabla.
 */
export function ScanReservationDialog({ onClose }) {
  const ref = useRef(null);
  const inputRef = useRef(null);
  const titleId = useId();
  const inputId = useId();
  const config = useConfig();
  const [code, setCode] = useState('');
  const [reservation, setReservation] = useState(null);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    // jsdom no implementa showModal: en las pruebas basta con el atributo open.
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    inputRef.current?.focus();
  }, []);

  const close = () => onClose(changed);

  const search = async (raw) => {
    setDone(null);
    setReservation(null);
    const normalized = normalizePickupCode(raw);
    if (!normalized) {
      setError(INVALID_CODE);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      setReservation(await findReservationByCode(normalized));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const advance = async () => {
    const step = NEXT_STEP[reservation.status];
    setBusy(true);
    try {
      await step.run(reservation.id);
      setChanged(true);
      setDone(`Hecho: la reserva de «${reservation.book_title}» está ${step.done}.`);
      setReservation(null);
      setCode('');
      setError(null);
      inputRef.current?.focus();
    } catch (err) {
      // 409: otra persona, o la caducidad, cambió el estado antes. Se enseña el estado real.
      setBusy(false);
      await search(reservation.pickup_code);
      setError(err);
      return;
    }
    setBusy(false);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape: el estado lo controla el padre, no el navegador.
        event.preventDefault();
        close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-0 shadow-xl backdrop:bg-black/60"
    >
      <div className="space-y-4 p-6">
        <h2 id={titleId} className="text-lg font-semibold text-stone-900">
          Escanear reserva
        </h2>
        <QrCameraScanner
          onCode={(scanned) => {
            setCode(scanned);
            search(scanned);
          }}
        />
        <form
          className="space-y-1"
          onSubmit={(event) => {
            event.preventDefault();
            search(code);
          }}
        >
          <label htmlFor={inputId} className="block text-sm font-medium text-stone-800">
            Código de la reserva
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              id={inputId}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="BK-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-md border border-stone-300 bg-surface px-3 py-2 font-mono text-base uppercase shadow-xs focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            />
            <button
              type="submit"
              disabled={busy}
              className={`${BUTTON} bg-primary-700 text-white hover:bg-primary-800 focus-visible:outline-accent`}
            >
              Buscar
            </button>
          </div>
        </form>

        <div aria-live="polite" className="space-y-3">
          {done && (
            <p className="rounded-md bg-success-soft px-3 py-2 text-sm font-medium text-success">
              {done}
            </p>
          )}
          <ErrorMessage error={error} />
          {reservation && (
            <ReservationResult
              reservation={reservation}
              currency={config?.currency}
              busy={busy}
              onAdvance={advance}
            />
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={close}
            className={`${BUTTON} border border-stone-300 bg-surface text-stone-800 hover:bg-stone-100 focus-visible:outline-accent`}
          >
            Cerrar
          </button>
        </div>
      </div>
    </dialog>
  );
}
