import { describe, expect, it, vi } from 'vitest';
import {
  isPickupCodeConflict,
  withPickupCodeRetry,
} from '../../../src/services/pickupCodeService.js';
import {
  PICKUP_CODE_ALPHABET,
  PICKUP_CODE_PATTERN,
  generatePickupCode,
  normalizePickupCode,
} from '../../../src/utils/pickupCode.js';

describe('generatePickupCode', () => {
  it('devuelve BK-XXXX-XXXX con el alfabeto sin caracteres ambiguos', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generatePickupCode();
      expect(code).toMatch(PICKUP_CODE_PATTERN);
      for (const char of code.slice(3).replace('-', '')) {
        expect(PICKUP_CODE_ALPHABET).toContain(char);
      }
    }
    expect(PICKUP_CODE_ALPHABET).not.toMatch(/[01ILO]/);
  });

  it('no repite códigos en 1000 generaciones seguidas', () => {
    const codes = new Set(Array.from({ length: 1000 }, generatePickupCode));
    expect(codes.size).toBe(1000);
  });
});

describe('normalizePickupCode', () => {
  it.each([
    ['BK-7F3K-9QXA', 'BK-7F3K-9QXA'],
    ['bk-7f3k-9qxa', 'BK-7F3K-9QXA'],
    ['BK7F3K9QXA', 'BK-7F3K-9QXA'],
    ['  bk 7f3k 9qxa  ', 'BK-7F3K-9QXA'],
    ['BK--7F3K-9QXA', 'BK-7F3K-9QXA'],
  ])('acepta %j', (input, expected) => {
    expect(normalizePickupCode(input)).toBe(expected);
  });

  it.each([
    ['BK-7F3K-9QX'],
    ['BK-7F3K-9QXAA'],
    ['BK-7F3K-9QX0'],
    ['BK-7F3K-9QXO'],
    ['BK-7F3K-9QX1'],
    ['BK-7F3K-9QXI'],
    ['BK-7F3K-9QXL'],
    ['XX-7F3K-9QXA'],
    ['7F3K-9QXA'],
    ['BK-7F3K-9QX$'],
    [''],
    [null],
    [42],
  ])('rechaza %j', (input) => {
    expect(normalizePickupCode(input)).toBeNull();
  });
});

describe('withPickupCodeRetry', () => {
  const conflict = Object.assign(new Error('E11000'), {
    code: 11000,
    keyPattern: { pickup_code: 1 },
  });

  it('repite tras un choque del código', async () => {
    const fn = vi.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce('ok');
    await expect(withPickupCodeRetry(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('se rinde tras 3 intentos', async () => {
    const fn = vi.fn().mockRejectedValue(conflict);
    await expect(withPickupCodeRetry(fn)).rejects.toBe(conflict);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('no repite otros errores, ni otros duplicados', async () => {
    const other = Object.assign(new Error('E11000'), { code: 11000, keyPattern: { user_id: 1 } });
    const fn = vi.fn().mockRejectedValue(other);
    await expect(withPickupCodeRetry(fn)).rejects.toBe(other);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(isPickupCodeConflict(new Error('x'))).toBe(false);
    expect(isPickupCodeConflict({ code: 11000, keyValue: { pickup_code: 'BK' } })).toBe(true);
  });
});
