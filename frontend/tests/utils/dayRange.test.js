import { describe, expect, it } from 'vitest';
import { dayRangeToIso, readDay } from '../../src/utils/dayRange.js';

describe('readDay', () => {
  it('acepta AAAA-MM-DD reales y rechaza el resto', () => {
    expect(readDay('2026-12-08')).toBe('2026-12-08');
    expect(readDay('2026-02-31')).toBe('');
    expect(readDay('08/12/2026')).toBe('');
    expect(readDay(null)).toBe('');
  });
});

describe('dayRangeToIso', () => {
  it('va de la medianoche local de «desde» a la del día siguiente a «hasta»', () => {
    expect(dayRangeToIso('2026-12-08', '2026-12-31')).toEqual({
      from: new Date(2026, 11, 8).toISOString(),
      to: new Date(2027, 0, 1).toISOString(),
    });
  });

  it('deja abierto el extremo vacío o no válido', () => {
    expect(dayRangeToIso('', '2026-12-08')).toEqual({
      from: undefined,
      to: new Date(2026, 11, 9).toISOString(),
    });
    expect(dayRangeToIso('ayer', '')).toEqual({ from: undefined, to: undefined });
  });
});
