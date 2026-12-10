import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/services/reservationsService.js', () => ({
  findReservationByCode: vi.fn(),
  markReady: vi.fn(),
  markPickedUp: vi.fn(),
}));
vi.mock('../../src/services/configService.js', () => ({ getConfig: vi.fn() }));
// La cámara tiene sus propias pruebas: aquí un botón hace de lectura de un QR.
vi.mock('../../src/components/QrCameraScanner.jsx', () => ({
  QrCameraScanner: ({ onCode }) => (
    <button type="button" onClick={() => onCode('BK-7F3K-9QXA')}>
      Simular lectura
    </button>
  ),
}));

const service = await import('../../src/services/reservationsService.js');
const { getConfig } = await import('../../src/services/configService.js');
const { ApiError } = await import('../../src/services/apiClient.js');
const { ScanReservationDialog } = await import('../../src/components/ScanReservationDialog.jsx');

const CODE = 'BK-7F3K-9QXA';
const found = (status, extra = {}) => ({
  id: 'r1',
  book_title: 'Cien años de soledad',
  store_name: 'Librería Centro',
  price_cents: 18900,
  status,
  cancel_reason: null,
  created_at: '2026-12-09T10:00:00.000Z',
  expires_at: '2026-12-12T10:00:00.000Z',
  pickup_code: CODE,
  user: { id: 'u1', name: 'Ana López', email: 'ana@example.com' },
  ...extra,
});

let onClose;
function renderDialog() {
  onClose = vi.fn();
  render(<ScanReservationDialog onClose={onClose} />);
  return screen.getByRole('dialog', { name: 'Escanear reserva' });
}

const typeCode = async (user, text) => {
  const input = screen.getByRole('textbox', { name: 'Código de la reserva' });
  await user.clear(input);
  await user.type(input, `${text}{Enter}`);
};

beforeEach(() => {
  vi.clearAllMocks();
  getConfig.mockResolvedValue({ currency: 'MXN' });
});

describe('ScanReservationDialog', () => {
  it('abre con el foco en el campo y busca con Intro, normalizando el código', async () => {
    const user = userEvent.setup();
    service.findReservationByCode.mockResolvedValue(found('ready'));
    const dialog = renderDialog();
    expect(within(dialog).getByRole('textbox', { name: 'Código de la reserva' })).toHaveFocus();
    await typeCode(user, ' bk7f3k9qxa ');
    expect(service.findReservationByCode).toHaveBeenCalledWith(CODE);
    expect(await within(dialog).findByText('Cien años de soledad')).toBeInTheDocument();
    expect(within(dialog).getByText('Ana López · ana@example.com')).toBeInTheDocument();
    expect(within(dialog).getByText('Librería Centro')).toBeInTheDocument();
    expect(within(dialog).getByText(/189,00/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Marcar recogida' })).toBeInTheDocument();
  });

  it('no llama a la API si el formato no es válido', async () => {
    const user = userEvent.setup();
    const dialog = renderDialog();
    await typeCode(user, 'BK-0000');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Ese código no es válido');
    expect(service.findReservationByCode).not.toHaveBeenCalled();
  });

  it('una reserva pendiente se marca como lista y el campo queda listo para otra', async () => {
    const user = userEvent.setup();
    service.findReservationByCode.mockResolvedValue(found('pending'));
    service.markReady.mockResolvedValue(found('ready'));
    const dialog = renderDialog();
    await typeCode(user, CODE);
    await user.click(await within(dialog).findByRole('button', { name: 'Marcar lista' }));
    expect(service.markReady).toHaveBeenCalledWith('r1');
    expect(
      await within(dialog).findByText(/está lista para recoger/, { selector: 'p' }),
    ).toBeInTheDocument();
    const input = within(dialog).getByRole('textbox', { name: 'Código de la reserva' });
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it('en una reserva cerrada avisa y no ofrece ninguna acción', async () => {
    const user = userEvent.setup();
    service.findReservationByCode.mockResolvedValue(
      found('cancelled', { cancel_reason: 'user', expires_at: null }),
    );
    const dialog = renderDialog();
    await typeCode(user, CODE);
    expect(
      await within(dialog).findByText(/Esta reserva está cancelada \(por el usuario\)/),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: /^Marcar/ })).toBeNull();
  });

  it('muestra el 404 y, si nada cambió, cierra sin pedir recargar', async () => {
    const user = userEvent.setup();
    service.findReservationByCode.mockRejectedValue(
      new ApiError(404, 'NOT_FOUND', 'No hay ninguna reserva con ese código'),
    );
    const dialog = renderDialog();
    await typeCode(user, 'BK-2222-2222');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'No hay ninguna reserva con ese código',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(onClose).toHaveBeenCalledWith(false);
  });

  it('un 409 al marcar enseña el error y el estado real', async () => {
    const user = userEvent.setup();
    service.findReservationByCode
      .mockResolvedValueOnce(found('ready'))
      .mockResolvedValueOnce(found('picked_up', { expires_at: null }));
    service.markPickedUp.mockRejectedValue(
      new ApiError(409, 'INVALID_TRANSITION', 'La reserva no admite ese cambio de estado'),
    );
    const dialog = renderDialog();
    await typeCode(user, CODE);
    await user.click(await within(dialog).findByRole('button', { name: 'Marcar recogida' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('no admite ese cambio');
    expect(within(dialog).getByText(/Esta reserva está recogida/)).toBeInTheDocument();
  });

  it('un QR leído con la cámara busca la reserva sin escribir nada', async () => {
    const user = userEvent.setup();
    service.findReservationByCode.mockResolvedValue(found('ready'));
    const dialog = renderDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Simular lectura' }));
    expect(service.findReservationByCode).toHaveBeenCalledWith(CODE);
    expect(within(dialog).getByRole('textbox', { name: 'Código de la reserva' })).toHaveValue(CODE);
    expect(
      await within(dialog).findByRole('button', { name: 'Marcar recogida' }),
    ).toBeInTheDocument();
  });
});
