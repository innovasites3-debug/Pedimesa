import test from 'node:test';
import assert from 'node:assert/strict';
import { ajustarMesas, Aviso } from '../lib/mesas.js';

function base(max, mesas, conPedido = []) {
  const q = async (sql, v) => {
    if (sql.startsWith('SELECT p.max_mesas')) return [{ max_mesas: max }];
    if (sql.startsWith('SELECT id, nombre')) return mesas.map((m) => ({ ...m }));
    if (sql.startsWith('SELECT id FROM pedidos')) return conPedido.includes(v[0]) ? [{ id: 1 }] : [];
    if (sql.startsWith('UPDATE mesas')) mesas.find((m) => m.id === v[0]).activa = Number(/activa = (\d)/.exec(sql)[1]);
    if (sql.startsWith('INSERT INTO mesas')) mesas.push({ id: mesas.length + 1, nombre: v[1], activa: 1, token: v[2] });
    return [];
  };
  return q;
}
const activas = (m) => m.filter((x) => x.activa).map((x) => x.nombre);

test('reducir y volver a aumentar conserva el mismo QR', async () => {
  const mesas = [];
  const q = base(15, mesas);
  await ajustarMesas(q, 1, 3);
  const tokens = mesas.map((m) => m.token);
  await ajustarMesas(q, 1, 1);
  assert.deepEqual(activas(mesas), ['Mesa 1']);
  await ajustarMesas(q, 1, 4);
  assert.deepEqual(activas(mesas), ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4']);
  assert.deepEqual(mesas.slice(0, 3).map((m) => m.token), tokens);
});

test('respeta el plan y los pedidos abiertos', async () => {
  const mesas = [];
  const q = base(15, mesas, [2]);
  await assert.rejects(ajustarMesas(q, 1, 16), Aviso);
  await ajustarMesas(q, 1, 15);
  await assert.rejects(ajustarMesas(q, 1, 1), /Mesa 2/);
  await ajustarMesas(base(null, []), 1, 40);
});
