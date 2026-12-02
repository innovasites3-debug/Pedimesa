import test from 'node:test';
import assert from 'node:assert/strict';
import { armarPedido, leerPrecio, opciones, puedeCambiar } from '../lib/pedidos.js';

const productos = [
  { id: 1, nombre: 'Café', precio: '5500.50', disponible: 1 },
  { id: 2, nombre: 'Tostada', precio: '12000.00', disponible: 0 },
  { id: 3, nombre: 'Latte', precio: '8000.00', disponible: 1 },
];
const variantes = [{ id: 9, producto_id: 3, nombre: 'Grande', extra: '1500.10' }];

test('suma con centavos y variante, e ignora el precio del cliente', () => {
  const r = armarPedido([{ producto: 1, cantidad: 3 }, { producto: 3, variante: 9, cantidad: 1, precio: 1 }], productos, variantes);
  assert.equal(r.total, '26001.60');
  assert.equal(r.items[1].precio, '9500.10');
});

test('rechaza pedidos inválidos', () => {
  const malos = [null, [], [{ producto: 1, cantidad: 0 }], [{ producto: 1, cantidad: 1.5 }], [{ producto: 99, cantidad: 1 }],
    [{ producto: 2, cantidad: 1 }], [{ producto: 3, cantidad: 1 }], [{ producto: 3, variante: 8, cantidad: 1 }]];
  for (const s of malos) assert.ok(armarPedido(s, productos, variantes).error);
});

test('precios', () => {
  assert.equal(leerPrecio('12,5'), '12.50');
  for (const x of ['-1', '', 'abc', '1.234']) assert.equal(leerPrecio(x), null);
});

test('estados por rol', () => {
  assert.deepEqual(opciones('cocina', 'nuevo'), ['preparacion']);
  assert.equal(puedeCambiar('cocina', 'entregado', 'cobrado'), false);
  assert.equal(puedeCambiar('mozo', 'entregado', 'cobrado'), true);
  assert.equal(puedeCambiar('dueno', 'nuevo', 'cobrado'), false);
  assert.equal(puedeCambiar('dueno', 'cobrado', 'nuevo'), false);
});
