import { consultar } from '../../../lib/db.js';
import { AVISAN } from '../../../lib/pedidos.js';
import { usuarioActual } from '../../../lib/sesion.js';

// La usa el botón "Atendida" de la notificación.
export async function POST(req) {
  const yo = await usuarioActual();
  if (!yo?.local_id || yo.debe_cambiar) return Response.json({ error: 'Sin sesión' }, { status: 401 });
  if (!req.headers.get('content-type')?.startsWith('application/json')) return Response.json({ error: 'No válido' }, { status: 415 });
  const { tipo, id } = (await req.json().catch(() => null)) || {};
  if (!Object.hasOwn(AVISAN, String(tipo)) || !Number.isInteger(id)) return Response.json({ error: 'No válido' }, { status: 400 });
  if (!AVISAN[tipo].includes(yo.rol)) return Response.json({ error: 'No permitido' }, { status: 403 });
  if (tipo === 'pedido') await consultar("UPDATE pedidos SET estado = 'preparacion' WHERE id = ? AND local_id = ? AND estado = 'nuevo'", [id, yo.local_id]);
  else await consultar('UPDATE avisos SET atendido = 1 WHERE id = ? AND local_id = ?', [id, yo.local_id]);
  return Response.json({ ok: true });
}
