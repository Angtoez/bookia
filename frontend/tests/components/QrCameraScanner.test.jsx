import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// jsdom no tiene cámara: se simula qr-scanner y se guarda la última instancia.
const camera = vi.hoisted(() => ({ hasCamera: true, startError: null, instance: null }));

vi.mock('qr-scanner', () => ({
  default: class FakeQrScanner {
    static hasCamera = vi.fn(async () => camera.hasCamera);

    constructor(video, onDecode, options) {
      this.video = video;
      this.onDecode = onDecode;
      this.options = options;
      this.destroy = vi.fn();
      camera.instance = this;
    }

    async start() {
      if (camera.startError) throw camera.startError;
    }
  },
}));

const { QrCameraScanner, REPEAT_WINDOW_MS } =
  await import('../../src/components/QrCameraScanner.jsx');

const decode = (data) => act(() => camera.instance.onDecode({ data }));

beforeEach(() => {
  camera.hasCamera = true;
  camera.startError = null;
  camera.instance = null;
});

describe('QrCameraScanner', () => {
  it('enciende la cámara trasera y pide al usuario que apunte al QR', async () => {
    render(<QrCameraScanner onCode={vi.fn()} />);
    expect(screen.getByText('Encendiendo la cámara…')).toBeInTheDocument();
    expect(await screen.findByText('Apunta la cámara al QR del cliente.')).toBeInTheDocument();
    expect(camera.instance.options.preferredCamera).toBe('environment');
    expect(camera.instance.video).toBe(screen.getByLabelText(/Imagen de la cámara/));
  });

  it('sin cámara avisa y no crea el lector', async () => {
    camera.hasCamera = false;
    render(<QrCameraScanner onCode={vi.fn()} />);
    expect(await screen.findByText(/La cámara no está disponible/)).toBeInTheDocument();
    expect(camera.instance).toBeNull();
  });

  it('con el permiso denegado avisa y apaga el lector', async () => {
    camera.startError = new DOMException('Permission denied', 'NotAllowedError');
    render(<QrCameraScanner onCode={vi.fn()} />);
    expect(await screen.findByText(/La cámara no está disponible/)).toBeInTheDocument();
    expect(camera.instance.destroy).toHaveBeenCalled();
    expect(screen.queryByLabelText(/Imagen de la cámara/)).toBeNull();
  });

  it('un código válido llama a onCode una sola vez aunque se lea varias veces', async () => {
    const onCode = vi.fn();
    render(<QrCameraScanner onCode={onCode} />);
    await screen.findByText('Apunta la cámara al QR del cliente.');
    decode('bk-23ab-cd45');
    decode('BK-23AB-CD45');
    decode('BK23ABCD45');
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith('BK-23AB-CD45');
    decode('BK-99XY-ZW88');
    expect(onCode).toHaveBeenCalledTimes(2);
  });

  it('el mismo código vuelve a valer pasado el margen', async () => {
    const onCode = vi.fn();
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    render(<QrCameraScanner onCode={onCode} />);
    await screen.findByText('Apunta la cámara al QR del cliente.');
    decode('BK-23AB-CD45');
    now.mockReturnValue(1_000_000 + REPEAT_WINDOW_MS + 1);
    decode('BK-23AB-CD45');
    expect(onCode).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it('un QR ajeno avisa y la cámara sigue leyendo', async () => {
    const onCode = vi.fn();
    render(<QrCameraScanner onCode={onCode} />);
    await screen.findByText('Apunta la cámara al QR del cliente.');
    decode('https://example.com');
    expect(screen.getByText('Este QR no es de una reserva de Bookia.')).toBeInTheDocument();
    expect(onCode).not.toHaveBeenCalled();
    decode('BK-23AB-CD45');
    expect(screen.queryByText('Este QR no es de una reserva de Bookia.')).toBeNull();
    expect(onCode).toHaveBeenCalledWith('BK-23AB-CD45');
  });

  it('al desmontar apaga la cámara', async () => {
    const { unmount } = render(<QrCameraScanner onCode={vi.fn()} />);
    await screen.findByText('Apunta la cámara al QR del cliente.');
    unmount();
    expect(camera.instance.destroy).toHaveBeenCalled();
  });
});
