import { consultar } from '../../../lib/db.js';
import { usuarioActual } from '../../../lib/sesion.js';

export async function GET() {
  const yo = await usuarioActual();
  if (!yo?.local_id || yo.debe_cambiar) return Response.json({ error: 'Sin sesión' }, { status: 401 });
  const abiertos = "p.local_id = ? AND p.estado IN ('nuevo', 'preparacion', 'entregado')";
  const pedidos = await consultar(
    `SELECT p.id, p.mesa_id, p.estado, p.nota, p.total, m.nombre AS mesa, TIMESTAMPDIFF(MINUTE, p.creado, NOW()) AS minutos
     FROM pedidos p JOIN mesas m ON m.id = p.mesa_id WHERE ${abiertos} ORDER BY p.id`,
    [yo.local_id],
  );
  const items = await consultar(
    `SELECT i.pedido_id, i.nombre, i.variante, i.cantidad FROM pedido_items i JOIN pedidos p ON p.id = i.pedido_id WHERE ${abiertos} ORDER BY i.id`,
    [yo.local_id],
  );
  const avisos = await consultar(
    `SELECT a.id, a.mesa_id, a.tipo, m.nombre AS mesa FROM avisos a JOIN mesas m ON m.id = a.mesa_id
     WHERE a.local_id = ? AND a.atendido = 0 ORDER BY a.id`,
    [yo.local_id],
  );
  return Response.json({ pedidos: pedidos.map((p) => ({ ...p, items: items.filter((i) => i.pedido_id === p.id) })), avisos });
}
