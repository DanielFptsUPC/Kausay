import { safeUrl, shortDay, unique, upper } from './format';

describe('format', () => {
  it('solo acepta enlaces web', () => {
    expect(safeUrl('https://www.senamhi.gob.pe/?p=aviso-24H')).toBe('https://www.senamhi.gob.pe/?p=aviso-24H');
    expect(safeUrl('javascript:alert(1)')).toBe('#');
    expect(safeUrl('no es un enlace')).toBe('#');
  });

  it('da formato a textos y fechas', () => {
    expect(upper('sábado')).toBe('Sábado');
    expect(unique([1, 2, 1, 3, 2])).toEqual([1, 2, 3]);
    expect(shortDay('2026-12-18')).toMatch(/18/);
  });
});
