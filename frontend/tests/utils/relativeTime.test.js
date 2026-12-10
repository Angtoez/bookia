import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '../../src/utils/relativeTime.js';

const now = new Date('2026-12-09T12:00:00.000Z');
const ago = (ms) => new Date(now.getTime() - ms).toISOString();

describe('formatRelativeTime', () => {
  it('usa la unidad más grande que cabe', () => {
    expect(formatRelativeTime(ago(20 * 1000), now)).toBe('ahora mismo');
    expect(formatRelativeTime(ago(5 * 60 * 1000), now)).toBe('hace 5 minutos');
    expect(formatRelativeTime(ago(3 * 60 * 60 * 1000), now)).toBe('hace 3 horas');
    expect(formatRelativeTime(ago(24 * 60 * 60 * 1000), now)).toBe('ayer');
    expect(formatRelativeTime(ago(3 * 24 * 60 * 60 * 1000), now)).toBe('hace 3 días');
  });

  it('devuelve vacío con una fecha no válida', () => {
    expect(formatRelativeTime('no', now)).toBe('');
  });
});
