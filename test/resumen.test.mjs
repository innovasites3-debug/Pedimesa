import test from 'node:test';
import assert from 'node:assert/strict';
import { cambio, fechaBogota, semana } from '../lib/resumen.js';

test('el día cambia a medianoche de Bogotá', () => {
  assert.equal(fechaBogota(Date.UTC(2026, 11, 2, 4, 59)), '2026-12-01');
  assert.equal(fechaBogota(Date.UTC(2026, 11, 2, 5, 0)), '2026-12-02');
});

test('la semana tiene 7 días y termina hoy', () => {
  const s = semana([{ dia: '2026-12-02', pedidos: '3', cobrados: '2', ventas: '5000.00' }], Date.UTC(2026, 11, 2, 18));
  assert.equal(s.length, 7);
  assert.deepEqual(s[6], { fecha: '2026-12-02', dia: 'Mié', pedidos: 3, cobrados: 2, ventas: 5000 });
  assert.deepEqual(s[0], { fecha: '2026-11-26', dia: 'Jue', pedidos: 0, cobrados: 0, ventas: 0 });
});

test('el cambio frente a ayer', () => {
  assert.equal(cambio(112, 100), '+12 % vs. ayer');
  assert.equal(cambio(50, 100), '-50 % vs. ayer');
  assert.equal(cambio(50, 0), 'Ayer no hubo ventas');
});
