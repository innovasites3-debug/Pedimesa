import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { consultar, hayBase } from './db.js';
import { huella, localHabilitado, nuevoToken } from './claves.js';

const COOKIE = 'sesion';
const DIAS = 7;

export async function abrirSesion(usuarioId) {
  const token = nuevoToken();
  await consultar('DELETE FROM sesiones WHERE vence < UTC_TIMESTAMP()');
  await consultar(
    `INSERT INTO sesiones (token, usuario_id, vence) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ${DIAS} DAY))`,
    [huella(token), usuarioId],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DIAS * 86400,
  });
}

export async function cerrarSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await consultar('DELETE FROM sesiones WHERE token = ?', [huella(token)]);
  jar.delete(COOKIE);
}

export async function huellaSesion() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? huella(token) : null;
}

export async function usuarioActual() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !hayBase()) return null;
  const [u] = await consultar(
    `SELECT u.id, u.nombre, u.rol, u.local_id, u.debe_cambiar, l.nombre AS local, l.plan, l.estado
     FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id LEFT JOIN locales l ON l.id = u.local_id
     WHERE s.token = ? AND s.vence > UTC_TIMESTAMP() AND u.activo = 1`,
    [huella(token)],
  );
  if (!u || (u.local_id && !localHabilitado(u.estado))) return null;
  return u;
}

export async function exigirRol(...roles) {
  const u = await usuarioActual();
  if (!u) redirect('/login');
  if (u.debe_cambiar) redirect('/clave');
  if (!roles.includes(u.rol)) redirect(u.rol === 'superadmin' ? '/admin' : '/panel');
  return u;
}
