// Una notificación del panel de la campana (feature 004, contracts/ui-routes.md).
import { Link } from 'react-router';
import { formatDateTime } from '../utils/formatDate.js';
import { formatRelativeTime } from '../utils/relativeTime.js';
import { cancelReasonLabel } from '../utils/reservationStatusLabel.js';

const QR_TYPES = ['reservation_ready', 'reservation_expiring'];

/** Título y texto de cada tipo de aviso. */
export function describeNotification(n) {
  const book = `«${n.book_title}»`;
  const deadline = n.expires_at ? formatDateTime(n.expires_at) : '';
  switch (n.type) {
    case 'reservation_ready':
      return {
        title: 'Tu libro está listo',
        text: `${book} te espera en ${n.store_name}${deadline ? ` hasta el ${deadline}` : ''}.`,
      };
    case 'reservation_expiring':
      return {
        title: 'Tu reserva caduca pronto',
        text: `Recoge ${book} en ${n.store_name}${deadline ? ` antes del ${deadline}` : ''}.`,
      };
    case 'reservation_cancelled': {
      const reason = cancelReasonLabel(n.cancel_reason, 'owner');
      return {
        title: 'Reserva cancelada',
        text: `Se canceló tu reserva de ${book} en ${n.store_name}${reason ? ` (${reason})` : ''}.`,
      };
    }
    case 'reservation_expired':
      return {
        title: 'Reserva caducada',
        text: `Tu reserva de ${book} en ${n.store_name} caducó sin recogerse.`,
      };
    default:
      return { title: 'Aviso', text: book };
  }
}

const LINK =
  'inline-block rounded-md text-sm font-medium text-accent-strong underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** @param {{notification: object, onOpen: (notification: object) => void}} props */
export function NotificationItem({ notification, onOpen }) {
  const { title, text } = describeNotification(notification);
  const withQr = QR_TYPES.includes(notification.type);
  const to = withQr
    ? `/me/reservations?qr=${encodeURIComponent(notification.reservation_id)}`
    : '/me/reservations';
  return (
    <li className={`flex gap-3 px-3 py-3 ${notification.read ? '' : 'bg-accent-soft'}`}>
      <span
        aria-hidden="true"
        className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.read ? '' : 'bg-accent'}`}
      />
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-semibold text-stone-900">
          {!notification.read && <span className="sr-only">Sin leer: </span>}
          {title}
        </p>
        <p className="text-stone-700">{text}</p>
        <p className="text-xs text-stone-500">{formatRelativeTime(notification.created_at)}</p>
        <Link to={to} onClick={() => onOpen(notification)} className={LINK}>
          {withQr ? 'Mostrar QR' : 'Ver mis reservas'}
        </Link>
      </div>
    </li>
  );
}
