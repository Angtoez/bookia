import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/services/auditLogsService.js', () => ({ listAuditLogs: vi.fn() }));
vi.mock('../../src/services/storesService.js', () => ({ listStores: vi.fn() }));

const { listAuditLogs } = await import('../../src/services/auditLogsService.js');
const { listStores } = await import('../../src/services/storesService.js');
const { AuditLogPage } = await import('../../src/pages/admin/AuditLogPage.jsx');

const log = (id, extra = {}) => ({
  id,
  user: { id: 'u1', name: 'Ana Admin' },
  action: 'update',
  entity_type: 'book',
  entity_id: 'b1',
  entity_label: 'Rayuela',
  before: { _id: 'b1', title: 'Rayuela', price_cents: 1850, updated_at: '2026-10-01' },
  after: { _id: 'b1', title: 'Rayuela', price_cents: 2000, updated_at: '2026-10-02' },
  created_at: '2026-10-22T10:00:00.000Z',
  ...extra,
});
const page = (items) => ({ items, page: 1, limit: 20, total: items.length, total_pages: 1 });

let currentSearch = '';
function Probe() {
  currentSearch = useLocation().search;
  return null;
}

function renderPage(url = '/admin/audit') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/admin/audit"
          element={
            <>
              <AuditLogPage />
              <Probe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

const STORE_ID = '6ada2d140a661fbfdac74e0d';

beforeEach(() => {
  vi.clearAllMocks();
  listStores.mockResolvedValue({
    items: [{ id: STORE_ID, name: 'Librería Diamante' }],
    page: 1,
    limit: 50,
    total: 1,
    total_pages: 1,
  });
  listAuditLogs.mockResolvedValue(
    page([
      log('l1'),
      log('l2', {
        user: null,
        action: 'status_change',
        entity_type: 'reservation',
        entity_label: 'Pedro Páramo',
        before: { status: 'pending' },
        after: { status: 'expired' },
      }),
      log('l3', {
        action: 'create',
        entity_type: 'store',
        entity_label: 'Tienda nueva',
        before: null,
        after: { name: 'Tienda nueva', phone: null },
      }),
    ]),
  );
});

const rowOf = async (label) =>
  within((await screen.findByRole('rowheader', { name: label })).closest('tr'));

describe('AuditLogPage', () => {
  it('muestra fecha, usuario o "Sistema", acción, tipo y elemento', async () => {
    renderPage();
    const book = await rowOf('Rayuela');
    expect(book.getByText('Ana Admin')).toBeInTheDocument();
    expect(book.getByText('Modificación')).toBeInTheDocument();
    expect(book.getByText('Libro')).toBeInTheDocument();
    expect(book.getByText(/2026/)).toBeInTheDocument();
    const system = await rowOf('Pedro Páramo');
    expect(system.getByText('Sistema')).toBeInTheDocument();
    expect(system.getByText('Cambio de estado')).toBeInTheDocument();
    expect(system.getByText('Reserva')).toBeInTheDocument();
  });

  it('a la autora borrada la muestra como «Cuenta eliminada», no como «Sistema» (feature 002)', async () => {
    listAuditLogs.mockResolvedValue(
      page([log('l9', { user: null, user_deleted: true, entity_label: 'Cuenta eliminada' })]),
    );
    renderPage();
    const row = await rowOf('Cuenta eliminada');
    expect(row.getAllByText('Cuenta eliminada')).toHaveLength(2);
    expect(row.queryByText('Sistema')).toBeNull();
  });

  it('al desplegar una fila muestra solo los campos que cambian', async () => {
    const user = userEvent.setup();
    renderPage();
    const button = (await rowOf('Rayuela')).getByRole('button', { name: /Ver cambios/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const detail = document.getElementById(button.getAttribute('aria-controls'));
    expect(within(detail).getByText('price_cents')).toBeInTheDocument();
    expect(within(detail).getByText('1850')).toBeInTheDocument();
    expect(within(detail).getByText('2000')).toBeInTheDocument();
    // Ni los campos sin cambios ni los técnicos.
    expect(within(detail).queryByText('title')).toBeNull();
    expect(within(detail).queryByText('updated_at')).toBeNull();
    await user.click(button);
    expect(document.getElementById(button.getAttribute('aria-controls'))).toBeNull();
  });

  it('en un alta lista todos los campos nuevos', async () => {
    const user = userEvent.setup();
    renderPage();
    const button = (await rowOf('Tienda nueva')).getByRole('button', { name: /Ver cambios/ });
    await user.click(button);
    const detail = document.getElementById(button.getAttribute('aria-controls'));
    expect(within(detail).getByText('name')).toBeInTheDocument();
    expect(within(detail).getByText('phone')).toBeInTheDocument();
    expect(within(detail).getByText('—')).toBeInTheDocument();
  });

  it('filtra por tipo con la URL e ignora tipos desconocidos', async () => {
    const user = userEvent.setup();
    renderPage('/admin/audit?entity_type=genre');
    await rowOf('Rayuela');
    expect(listAuditLogs).toHaveBeenCalledWith({ entity_type: undefined, page: 1 });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), 'user');
    await waitFor(() => expect(currentSearch).toBe('?entity_type=user'));
    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({ entity_type: 'user', page: 1 }),
    );
  });

  it('filtra por establecimiento, incluidos los eliminados', async () => {
    const user = userEvent.setup();
    renderPage();
    await rowOf('Rayuela');
    const select = screen.getByRole('combobox', { name: 'Establecimiento' });
    await screen.findByRole('option', { name: 'Librería Diamante' });
    await user.selectOptions(select, 'Librería Diamante');
    await waitFor(() => expect(currentSearch).toBe(`?store=${STORE_ID}`));
    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({ store: STORE_ID, page: 1 }),
    );
    await user.selectOptions(select, 'Establecimientos eliminados');
    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({ store: 'deleted', page: 1 }),
    );
  });

  it('pasa los días a un intervalo en la hora local, con «Hasta» incluido', async () => {
    renderPage('/admin/audit?from=2026-12-08&to=2026-12-09');
    await rowOf('Rayuela');
    expect(listAuditLogs).toHaveBeenCalledWith({
      page: 1,
      from: new Date(2026, 11, 8).toISOString(),
      to: new Date(2026, 11, 10).toISOString(),
    });
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-12-08');
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-12-09');
  });

  it('ignora días no válidos, un establecimiento mal escrito y un final anterior al inicio', async () => {
    renderPage('/admin/audit?from=2026-12-09&to=2026-12-08&store=todas');
    await rowOf('Rayuela');
    expect(listAuditLogs).toHaveBeenCalledWith({
      page: 1,
      from: new Date(2026, 11, 9).toISOString(),
    });
    expect(screen.getByLabelText('Hasta')).toHaveValue('');
  });

  it('muestra el total y «Quitar filtros» deja la URL limpia', async () => {
    const user = userEvent.setup();
    renderPage(`/admin/audit?entity_type=store&store=${STORE_ID}&from=2026-12-08&page=2`);
    expect(await screen.findByText('3 entradas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    await waitFor(() => expect(currentSearch).toBe(''));
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).toBeNull();
  });
});
