import { describe, it, expect } from 'vitest';
import { parseFilas } from './parse';

describe('parseFilas', () => {
  it('extrae líneas con descripción y precio en la misma fila (Mercadona)', () => {
    const filas = [
      'MERCADONA S.A.',
      '30/10/2026',
      'Descripcion Importe',
      'LECHE SEMIDESNAT 0,68',
      'PAN MOLDE 1,29',
      '*TOTAL 1,97',
    ];
    const lineas = parseFilas(filas);
    const activas = lineas.filter((l) => !l.descartado);
    expect(activas).toHaveLength(2);
    expect(activas[0]!.precio).toBeCloseTo(0.68);
    expect(activas[1]!.precio).toBeCloseTo(1.29);
  });

  it('se detiene al llegar a TOTAL', () => {
    const filas = [
      'Descripcion Importe',
      'LECHE 0,68',
      'TOTAL 0,68',
      'IVA 4% 0,03',
    ];
    const lineas = parseFilas(filas);
    const norms = lineas.map((l) => l.norm);
    expect(norms.every((n) => !n.includes('IVA'))).toBe(true);
  });

  it('Froiz — línea de descripción + línea de precio por separado', () => {
    const filas = [
      'NIF A12345678',
      'LECHE ENTEIRA',
      '1,09',
      'TOTAL 1,09',
    ];
    const lineas = parseFilas(filas).filter((l) => !l.descartado);
    expect(lineas).toHaveLength(1);
    expect(lineas[0]!.precio).toBeCloseTo(1.09);
  });

  it('descarta líneas con precio negativo (descuentos)', () => {
    const filas = [
      'Descripcion Importe',
      'JAMON IBERICO 5,99',
      'DESCUENTO -1,00',
      'TOTAL 4,99',
    ];
    const lineas = parseFilas(filas);
    const descartadas = lineas.filter((l) => l.descartado);
    expect(descartadas.length).toBeGreaterThan(0);
  });

  it('devuelve array vacío si no hay líneas de producto', () => {
    const filas = ['MERCADONA S.A.', 'TOTAL 0,00'];
    const lineas = parseFilas(filas).filter((l) => !l.descartado);
    expect(lineas).toHaveLength(0);
  });

  it('fallback sin marcador (Lidl) encuentra líneas igualmente', () => {
    const filas = [
      'YOGUR NATURAL 0,45',
      'MANTEQUILLA 1,20',
      'TOTAL 1,65',
    ];
    const lineas = parseFilas(filas).filter((l) => !l.descartado);
    expect(lineas.length).toBeGreaterThan(0);
  });
});
