import { consultar } from './db.js';
import { localHabilitado } from './claves.js';

export async function cargarMenu(localId) {
  const categorias = await consultar('SELECT id, nombre FROM categorias WHERE local_id = ? ORDER BY id', [localId]);
  const productos = await consultar(
    'SELECT id, categoria_id, nombre, descripcion, precio, disponible FROM productos WHERE local_id = ? AND activo = 1 ORDER BY id',
    [localId],
  );
  const variantes = await consultar(
    `SELECT v.id, v.producto_id, v.nombre, v.extra FROM variantes v
     JOIN productos p ON p.id = v.producto_id WHERE p.local_id = ? AND p.activo = 1 ORDER BY v.id`,
    [localId],
  );
  const fotos = await consultar(
    `SELECT f.id, f.producto_id FROM fotos f
     JOIN productos p ON p.id = f.producto_id WHERE p.local_id = ? AND p.activo = 1 ORDER BY f.id`,
    [localId],
  );
  return { categorias, productos, variantes, fotos };
}

export async function mesaPorToken(token) {
  if (!/^[0-9a-f]{32}$/.test(String(token))) return null;
  const [m] = await consultar(
    `SELECT m.id, m.nombre, m.local_id, l.nombre AS local, l.estado
     FROM mesas m JOIN locales l ON l.id = m.local_id WHERE m.token = ? AND m.activa = 1`,
    [token],
  );
  return m && localHabilitado(m.estado) ? m : null;
}
