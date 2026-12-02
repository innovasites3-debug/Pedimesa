import { randomBytes } from 'node:crypto';
import { dentroDelLimite } from './claves.js';
import { mesasNuevas } from './pedidos.js';

export const MAX_MESAS = 300;

export class Aviso extends Error {}

export function leerMesas(form) {
  const n = Number(form.get('mesas'));
  return Number.isInteger(n) && n >= 0 && n <= MAX_MESAS ? n : null;
}

// Cada mesa conserva siempre su QR: al reducir se desactivan las últimas y al aumentar se reactivan las mismas.
export async function ajustarMesas(q, localId, total) {
  const [l] = await q('SELECT p.max_mesas FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ? FOR UPDATE', [localId]);
  const todas = await q('SELECT id, nombre, activa FROM mesas WHERE local_id = ? ORDER BY id', [localId]);
  const activas = todas.filter((m) => m.activa);
  if (total > activas.length && !dentroDelLimite(total - 1, l.max_mesas)) throw new Aviso(`El plan permite hasta ${l.max_mesas} mesas.`);
  for (const m of total < activas.length ? activas.slice(total) : []) {
    const [abierto] = await q("SELECT id FROM pedidos WHERE mesa_id = ? AND estado IN ('nuevo', 'preparacion', 'entregado') LIMIT 1", [m.id]);
    if (abierto) throw new Aviso(`${m.nombre} tiene un pedido sin cobrar. Ciérralo antes de reducir las mesas.`);
    await q('UPDATE mesas SET activa = 0 WHERE id = ?', [m.id]);
    await q('UPDATE avisos SET atendido = 1 WHERE mesa_id = ?', [m.id]);
  }
  const faltan = Math.max(0, total - activas.length);
  for (const m of todas.filter((x) => !x.activa).slice(0, faltan)) await q('UPDATE mesas SET activa = 1 WHERE id = ?', [m.id]);
  if (total > todas.length) {
    for (const nombre of mesasNuevas(todas.map((m) => m.nombre), total)) {
      await q('INSERT INTO mesas (local_id, nombre, token) VALUES (?, ?, ?)', [localId, nombre, randomBytes(16).toString('hex')]);
    }
  }
}
