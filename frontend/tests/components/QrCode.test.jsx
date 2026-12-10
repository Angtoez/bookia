import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QrCode } from '../../src/components/QrCode.jsx';

const pathOf = (container) => container.querySelector('path').getAttribute('d');

describe('QrCode', () => {
  it('dibuja un SVG accesible, negro sobre blanco y con margen', () => {
    const { container } = render(<QrCode value="BK-7F3K-9QXA" label="QR del código" />);
    const svg = screen.getByRole('img', { name: 'QR del código' });
    // 12 caracteres caben en la versión 1 (21 módulos) con nivel M, más 4 de margen por lado.
    expect(svg).toHaveAttribute('viewBox', '0 0 29 29');
    expect(container.querySelector('rect')).toHaveAttribute('fill', '#fff');
    expect(container.querySelector('path')).toHaveAttribute('fill', '#000');
    // El primer módulo oscuro (esquina del patrón de posición) empieza tras el margen.
    expect(pathOf(container)).toMatch(/^M4 4h7v1h-7z/);
  });

  it('códigos distintos dan dibujos distintos', () => {
    const { container: a } = render(<QrCode value="BK-7F3K-9QXA" label="a" />);
    const { container: b } = render(<QrCode value="BK-2222-3333" label="b" />);
    expect(pathOf(a)).not.toBe(pathOf(b));
  });
});
