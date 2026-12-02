import test from 'node:test';
import assert from 'node:assert/strict';
import { armarPedido, esJpeg, leerOpciones, leerPrecio, mesasNuevas, opciones, pendientes, puedeCambiar, suscripcionValida } from '../lib/pedidos.js';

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

test('opciones del producto', () => {
  assert.deepEqual(leerOpciones(['7', '', ''], ['Grande', 'Chico', ''], ['2000', '', '']).opciones,
    [{ id: 7, nombre: 'Grande', extra: '2000.00' }, { id: 0, nombre: 'Chico', extra: '0.00' }]);
  assert.ok(leerOpciones([''], [''], ['500']).error);
  assert.ok(leerOpciones([''], ['Grande'], ['-5']).error);
});

test('mesas nuevas sin repetir las existentes', () => {
  assert.deepEqual(mesasNuevas([], 2), ['Mesa 1', 'Mesa 2']);
  assert.deepEqual(mesasNuevas(['Mesa 2', 'Barra'], 4), ['Mesa 1', 'Mesa 3']);
  assert.deepEqual(mesasNuevas(['Mesa 1'], 1), []);
});

test('solo acepta JPEG', () => {
  assert.ok(esJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xe0])));
  assert.equal(esJpeg(Buffer.from('<svg></svg>')), false);
});

test('cada rol recibe lo suyo', () => {
  const d = { pedidos: [{ id: 1, estado: 'nuevo', mesa: 'M1' }, { id: 2, estado: 'preparacion', mesa: 'M2' }], avisos: [{ id: 5, tipo: 'cuenta', mesa: 'M1' }] };
  assert.deepEqual(pendientes('cocina', d).map((p) => p.clave), ['pedido-1']);
  assert.deepEqual(pendientes('mozo', d).map((p) => p.clave), ['aviso-5']);
  assert.deepEqual(pendientes('dueno', d).map((p) => p.clave), ['pedido-1', 'aviso-5']);
});

test('solo servicios de push conocidos', () => {
  const keys = { p256dh: 'BNcRdreALRFXTkOOUHK1', auth: 'tBHItJI5svbpez7KI4CCXg' };
  assert.ok(suscripcionValida({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys }));
  assert.ok(suscripcionValida({ endpoint: 'https://web.push.apple.com/abc', keys }));
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evilfcm.googleapis.com/x', 'https://fcm.googleapis.com.malo.com/x', 'https://fcm.googleapis.com:8443/x', 'x']) {
    assert.equal(suscripcionValida({ endpoint, keys }), false);
  }
  assert.equal(suscripcionValida(null), false);
});
