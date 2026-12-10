// Campana de notificaciones de la cabecera (feature 004, contracts/ui-routes.md). Solo para
// usuarios: el administrador no reserva. Es un desplegable como UserMenu: botón con
// aria-expanded y panel que se cierra con Esc, al pulsar fuera o al navegar.
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationsService.js';
import { ErrorMessage } from './ErrorMessage.jsx';
import { NotificationItem } from './NotificationItem.jsx';
import { Spinner } from './Spinner.jsx';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2';
const BELL = 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0';

export const badgeText = (count) => (count > 9 ? '9+' : String(count));

export function NotificationBell() {
  const { user } = useAuth();
  const enabled = user?.role === 'user';
  const { count, setCount, refresh } = useUnreadNotifications(enabled);
  const { pathname, search } = useLocation();
  const panelId = useId();
  const titleId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState('');
  // {items?, error?}: lo que se cargó al abrir el panel.
  const [panel, setPanel] = useState({});

  // Al cambiar de página (por un enlace del panel o por Atrás) el panel se cierra.
  if (open && openedAt !== pathname + search) setOpen(false);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!enabled) return null;

  const load = async () => {
    setPanel({});
    try {
      const page = await listNotifications({ limit: 10 });
      setPanel({ items: page.items });
      setCount(page.unread_count);
    } catch (err) {
      setPanel({ error: err });
    }
  };

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpenedAt(pathname + search);
    setOpen(true);
    load();
  };

  const handleOpenItem = (notification) => {
    setOpen(false);
    if (notification.read) return;
    setCount((value) => Math.max(0, value - 1));
    markNotificationRead(notification.id).then(refresh, refresh);
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setCount(0);
      setPanel((value) => ({ items: value.items?.map((n) => ({ ...n, read: true })) }));
    } catch (err) {
      setPanel((value) => ({ ...value, error: err }));
    }
  };

  // Si el foco sale del desplegable con Tab, se cierra.
  const handleBlur = (event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };

  let body;
  if (panel.error) body = <ErrorMessage error={panel.error} onRetry={load} />;
  else if (!panel.items) body = <Spinner label="Cargando las notificaciones…" />;
  else if (panel.items.length === 0) {
    body = (
      <p className="px-3 py-6 text-center text-sm text-stone-600">No tienes notificaciones.</p>
    );
  } else {
    body = (
      <ul className="divide-y divide-stone-200">
        {panel.items.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onOpen={handleOpenItem}
          />
        ))}
      </ul>
    );
  }

  return (
    <div ref={rootRef} className="sm:relative" onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={count > 0 ? `Notificaciones, ${count} sin leer` : 'Notificaciones'}
        onClick={toggle}
        className={`relative rounded-full p-2 text-primary-50 hover:bg-primary-800 ${FOCUS} focus-visible:outline-white`}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-6 fill-none stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={BELL} />
        </svg>
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white ring-2 ring-primary-700"
          >
            {badgeText(count)}
          </span>
        )}
      </button>
      {open && (
        // En móvil el panel ocupa el ancho de la pantalla bajo la cabecera; en escritorio cuelga
        // de la campana.
        <section
          id={panelId}
          aria-labelledby={titleId}
          className="fixed inset-x-4 top-16 z-30 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-lg bg-surface text-stone-900 shadow-lg ring-1 ring-stone-200 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-3 py-2">
            <h2 id={titleId} className="text-sm font-semibold">
              Notificaciones
            </h2>
            {count > 0 && (
              <button
                type="button"
                onClick={markAll}
                className={`rounded-md px-2 py-1 text-xs font-medium text-accent-strong hover:bg-stone-100 ${FOCUS} focus-visible:outline-accent`}
              >
                Marcar todo como leído
              </button>
            )}
          </div>
          {body}
        </section>
      )}
    </div>
  );
}
