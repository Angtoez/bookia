// Número de notificaciones sin leer (feature 004, research R5): se pide al montar, al cambiar de
// página, al volver a la pestaña y cada 60 s mientras la pestaña está visible.
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { getUnreadCount } from '../services/notificationsService.js';

export const UNREAD_POLL_MS = 60_000;

/** @param {boolean} enabled solo con sesión de usuario; si no, no se pide nada y vale 0. */
export function useUnreadNotifications(enabled) {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  // Un fallo puntual se corrige en la siguiente vuelta; un 401 ya lo gestiona la sesión.
  const refresh = useCallback(
    () =>
      getUnreadCount().then(
        ({ unread_count: unread }) => setCount(unread),
        () => {},
      ),
    [],
  );

  useEffect(() => {
    if (!enabled) return undefined;
    // Como en useApiQuery: el estado solo se actualiza cuando llega la respuesta, y no después
    // de desmontar o de cambiar de página.
    let active = true;
    const load = () =>
      getUnreadCount().then(
        ({ unread_count: unread }) => active && setCount(unread),
        () => {},
      );
    load();
    const whenVisible = () => {
      if (!document.hidden) load();
    };
    const timer = setInterval(whenVisible, UNREAD_POLL_MS);
    document.addEventListener('visibilitychange', whenVisible);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', whenVisible);
    };
  }, [enabled, pathname]);

  return { count: enabled ? count : 0, setCount, refresh };
}
