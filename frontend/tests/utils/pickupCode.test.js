import { describe, expect, it } from 'vitest';
import { PICKUP_CODE_ALPHABET, normalizePickupCode } from '../../src/utils/pickupCode.js';

describe('normalizePickupCode', () => {
  it('no usa caracteres ambiguos', () => {
    expect(PICKUP_CODE_ALPHABET).not.toMatch(/[01ILO]/);
  });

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
    ['https://example.com'],
    [''],
    [null],
  ])('rechaza %j', (input) => {
    expect(normalizePickupCode(input)).toBeNull();
  });
});
