import test from 'node:test';
import assert from 'node:assert/strict';
import { csv, diasRestantes, patron, textoPrueba, ultimosMeses } from '../lib/plataforma.js';

test('los meses terminan en el actual de Bogotá', () => {
  const m = ultimosMeses([{ mes: '2026-12', total: '2' }, { mes: '2026-01', total: 5 }], 3, Date.UTC(2026, 11, 1, 3));
  assert.deepEqual(m.map((x) => [x.mes, x.nombre, x.total]), [['2026-09', 'Sep', 0], ['2026-10', 'Oct', 0], ['2026-11', 'Nov', 0]]);
  const e = ultimosMeses([{ mes: '2026-01', total: 5 }], 2, Date.UTC(2026, 0, 15));
  assert.deepEqual(e.map((x) => [x.mes, x.total]), [['2025-12', 0], ['2026-01', 5]]);
});

test('días de prueba', () => {
  const ahora = Date.UTC(2026, 11, 2, 12);
  assert.equal(diasRestantes(null, ahora), null);
  assert.equal(textoPrueba(diasRestantes(new Date(Date.UTC(2026, 11, 5, 5)), ahora)), 'Quedan 3 días');
  assert.equal(textoPrueba(diasRestantes(new Date(Date.UTC(2026, 11, 1, 5)), ahora)), 'Venció hace 1 día');
  assert.equal(textoPrueba(0), 'Vence hoy');
});

test('la búsqueda toma los comodines como texto', () => {
  assert.equal(patron('50%_a'), '%50\\%\\_a%');
});

test('el CSV escapa comillas y evita fórmulas', () => {
  assert.equal(csv([['a', 'b,c'], ['=1+1', 'di "x"']]), 'a,"b,c"\r\n\'=1+1,"di ""x"""');
  assert.equal(csv([[null, 3]]), ',3');
});

test('el filtro solo incluye lo que se usa', async () => {
  const { filtroLocales } = await import('../lib/plataforma.js');
  assert.deepEqual(filtroLocales(), { donde: '', valores: [] });
  assert.deepEqual(filtroLocales({ q: 'ar', estado: 'prueba' }), { donde: ' WHERE l.estado = ? AND l.nombre LIKE ?', valores: ['prueba', '%ar%'] });
});
