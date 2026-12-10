import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/hooks/useAuth.js', () => ({ useAuth: vi.fn() }));
vi.mock('../../src/services/notificationsService.js', () => ({
  listNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

const { useAuth } = await import('../../src/hooks/useAuth.js');
const service = await import('../../src/services/notificationsService.js');
const { NotificationBell, badgeText } = await import('../../src/components/NotificationBell.jsx');
const { UNREAD_POLL_MS } = await import('../../src/hooks/useUnreadNotifications.js');

const notification = (id, extra = {}) => ({
  id,
  type: 'reservation_ready',
  reservation_id: `r-${id}`,
  book_title: 'Cien años de soledad',
  store_name: 'Librería Centro',
  expires_at: '2026-12-12T10:00:00.000Z',
  cancel_reason: null,
  read: false,
  created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  ...extra,
});

let location;
function Probe() {
  location = useLocation();
  return null;
}

function renderBell() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <NotificationBell />
              <button type="button">Fuera</button>
              <Probe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

const asRole = (role) =>
  useAuth.mockReturnValue({ user: { name: 'Ana', email: 'a@example.com', role } });
const bell = () => screen.getByRole('button', { name: /^Notificaciones/ });

beforeEach(() => {
  vi.clearAllMocks();
  asRole('user');
  service.getUnreadCount.mockResolvedValue({ unread_count: 0 });
  service.markNotificationRead.mockResolvedValue(null);
  service.markAllNotificationsRead.mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('badgeText', () => {
  it('muestra 9+ a partir de 10', () => {
    expect(badgeText(3)).toBe('3');
    expect(badgeText(9)).toBe('9');
    expect(badgeText(12)).toBe('9+');
  });
});

describe('NotificationBell', () => {
  it('el administrador y los visitantes no tienen campana ni consultan la API', () => {
    asRole('admin');
    const { unmount } = renderBell();
    expect(screen.queryByRole('button', { name: /Notificaciones/ })).toBeNull();
    unmount();
    useAuth.mockReturnValue({ user: null });
    renderBell();
    expect(screen.queryByRole('button', { name: /Notificaciones/ })).toBeNull();
    expect(service.getUnreadCount).not.toHaveBeenCalled();
  });

  it('muestra el número de sin leer y lo anuncia', async () => {
    service.getUnreadCount.mockResolvedValue({ unread_count: 12 });
    renderBell();
    expect(
      await screen.findByRole('button', { name: 'Notificaciones, 12 sin leer' }),
    ).toBeInTheDocument();
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('vuelve a consultar cada 60 s', async () => {
    vi.useFakeTimers();
    renderBell();
    await act(async () => {});
    expect(service.getUnreadCount).toHaveBeenCalledTimes(1);
    service.getUnreadCount.mockResolvedValue({ unread_count: 1 });
    await act(async () => {
      vi.advanceTimersByTime(UNREAD_POLL_MS);
    });
    expect(service.getUnreadCount).toHaveBeenCalledTimes(2);
    expect(bell()).toHaveAccessibleName('Notificaciones, 1 sin leer');
  });

  it('abre el panel con las notificaciones y se cierra con Esc', async () => {
    const user = userEvent.setup();
    service.getUnreadCount.mockResolvedValue({ unread_count: 1 });
    service.listNotifications.mockResolvedValue({
      items: [
        notification('n1'),
        notification('n2', {
          type: 'reservation_cancelled',
          cancel_reason: 'admin',
          expires_at: null,
          read: true,
        }),
      ],
      unread_count: 1,
    });
    renderBell();
    await user.click(await screen.findByRole('button', { name: 'Notificaciones, 1 sin leer' }));
    const panel = screen.getByRole('region', { name: 'Notificaciones' });
    expect(await within(panel).findByText(/Sin leer:/)).toBeInTheDocument();
    expect(within(panel).getByText('Tu libro está listo')).toBeInTheDocument();
    expect(within(panel).getByText(/te espera en Librería Centro hasta el/)).toBeInTheDocument();
    expect(within(panel).getAllByText('hace 5 minutos')).toHaveLength(2);
    expect(within(panel).getByRole('link', { name: 'Mostrar QR' })).toHaveAttribute(
      'href',
      '/me/reservations?qr=r-n1',
    );
    expect(within(panel).getByText(/\(por la administración\)/)).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Ver mis reservas' })).toHaveAttribute(
      'href',
      '/me/reservations',
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Notificaciones' })).toBeNull();
    expect(bell()).toHaveFocus();
  });

  it('abrir un aviso lo marca como leído, navega y cierra el panel', async () => {
    const user = userEvent.setup();
    service.getUnreadCount.mockResolvedValue({ unread_count: 1 });
    service.listNotifications.mockResolvedValue({ items: [notification('n1')], unread_count: 1 });
    renderBell();
    await user.click(await screen.findByRole('button', { name: /1 sin leer/ }));
    service.getUnreadCount.mockResolvedValue({ unread_count: 0 });
    await user.click(await screen.findByRole('link', { name: 'Mostrar QR' }));
    expect(service.markNotificationRead).toHaveBeenCalledWith('n1');
    expect(location.pathname + location.search).toBe('/me/reservations?qr=r-n1');
    expect(screen.queryByRole('region', { name: 'Notificaciones' })).toBeNull();
    await waitFor(() => expect(bell()).toHaveAccessibleName('Notificaciones'));
  });

  it('«Marcar todo como leído» quita el contador', async () => {
    const user = userEvent.setup();
    service.getUnreadCount.mockResolvedValue({ unread_count: 2 });
    service.listNotifications.mockResolvedValue({
      items: [notification('n1'), notification('n2')],
      unread_count: 2,
    });
    renderBell();
    await user.click(await screen.findByRole('button', { name: /2 sin leer/ }));
    await user.click(await screen.findByRole('button', { name: 'Marcar todo como leído' }));
    expect(service.markAllNotificationsRead).toHaveBeenCalled();
    expect(bell()).toHaveAccessibleName('Notificaciones');
    expect(screen.queryByText(/Sin leer:/)).toBeNull();
  });

  it('sin notificaciones lo dice', async () => {
    const user = userEvent.setup();
    service.listNotifications.mockResolvedValue({ items: [], unread_count: 0 });
    renderBell();
    await user.click(bell());
    expect(await screen.findByText('No tienes notificaciones.')).toBeInTheDocument();
  });
});
