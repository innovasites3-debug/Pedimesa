'use server';

import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { consultar, hayBase, transaccion } from '../lib/db.js';
import { cifrar, claveTemporal, coincide, datosUsuario, dentroDelLimite, localHabilitado, mismoTexto } from '../lib/claves.js';
import { mesasNuevas } from '../lib/pedidos.js';
import { abrirSesion, cerrarSesion, exigirRol, usuarioActual } from '../lib/sesion.js';

const PLANES = ['estandar', 'premium', 'empresa'];
const ESTADOS = ['prueba', 'activa', 'pago_pendiente', 'suspendida', 'cancelada'];
const SIN_BASE = { error: 'La base de datos todavía no está configurada.' };

function explicar(e) {
  if (e.code === 'ER_DUP_ENTRY') return { error: 'Ya existe un usuario con ese correo.' };
  console.error(e.code || e.message);
  return { error: 'No se pudo completar. Inténtalo de nuevo.' };
}

export async function entrar(_, form) {
  if (!hayBase()) return SIN_BASE;
  const correo = String(form.get('correo') || '').trim().toLowerCase().slice(0, 190);
  const clave = String(form.get('clave') || '').slice(0, 200);
  let u;
  try {
    const [{ n }] = await consultar(
      'SELECT COUNT(*) AS n FROM intentos_login WHERE correo = ? AND fecha > DATE_SUB(NOW(), INTERVAL 15 MINUTE)',
      [correo],
    );
    if (n >= 10) return { error: 'Demasiados intentos. Espera 15 minutos.' };
    [u] = await consultar(
      `SELECT u.id, u.clave, u.rol, u.local_id, l.estado
       FROM usuarios u LEFT JOIN locales l ON l.id = u.local_id WHERE u.correo = ? AND u.activo = 1`,
      [correo],
    );
    if (!u || !(await coincide(clave, u.clave))) {
      await consultar('INSERT INTO intentos_login (correo) VALUES (?)', [correo]);
      return { error: 'Correo o contraseña incorrectos.' };
    }
    if (u.local_id && !localHabilitado(u.estado)) return { error: 'La membresía de este local está suspendida.' };
    await consultar('DELETE FROM intentos_login WHERE correo = ?', [correo]);
    await abrirSesion(u.id);
  } catch (e) {
    return explicar(e);
  }
  redirect(u.rol === 'superadmin' ? '/admin' : '/panel');
}

export async function salir() {
  await cerrarSesion();
  redirect('/login');
}

export async function instalar(_, form) {
  if (!hayBase()) return SIN_BASE;
  if (!mismoTexto(String(form.get('token') || ''), process.env.SETUP_TOKEN)) return { error: 'Código de instalación incorrecto.' };
  const d = datosUsuario(form);
  if (d.error) return d;
  const clave = String(form.get('clave') || '');
  if (clave.length < 12 || clave.length > 200) return { error: 'La contraseña debe tener entre 12 y 200 caracteres.' };
  try {
    const [{ n }] = await consultar("SELECT COUNT(*) AS n FROM usuarios WHERE rol = 'superadmin'");
    if (n > 0) return { error: 'La instalación ya se hizo.' };
    await consultar("INSERT INTO usuarios (nombre, correo, clave, rol) VALUES (?, ?, ?, 'superadmin')", [d.nombre, d.correo, await cifrar(clave)]);
  } catch (e) {
    return explicar(e);
  }
  redirect('/login');
}

// Agrega mesas hasta el total; nunca quita ni cambia las que ya tienen QR.
async function completarMesas(q, localId, total) {
  const actuales = (await q('SELECT nombre FROM mesas WHERE local_id = ? AND activa = 1', [localId])).map((m) => m.nombre);
  if (total < actuales.length) return 'Las mesas ya creadas no se quitan, para que sus QR sigan funcionando.';
  if (total === actuales.length) return null;
  const [p] = await q('SELECT p.max_mesas FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?', [localId]);
  if (!dentroDelLimite(total - 1, p.max_mesas)) return `Ese plan permite hasta ${p.max_mesas} mesas.`;
  for (const nombre of mesasNuevas(actuales, total)) {
    await q('INSERT INTO mesas (local_id, nombre, token) VALUES (?, ?, ?)', [localId, nombre, randomBytes(16).toString('hex')]);
  }
  return null;
}

const leerMesas = (form) => {
  const n = Number(form.get('mesas'));
  return Number.isInteger(n) && n >= 0 && n <= 300 ? n : null;
};

class Aviso extends Error {}

export async function crearLocal(_, form) {
  await exigirRol('superadmin');
  const d = datosUsuario(form);
  if (d.error) return d;
  const local = String(form.get('local') || '').trim();
  const plan = String(form.get('plan') || '');
  const mesas = leerMesas(form);
  if (!local || local.length > 120) return { error: 'Escribe el nombre del local.' };
  if (!PLANES.includes(plan)) return { error: 'Elige un plan.' };
  if (!mesas) return { error: 'Escribe cuántas mesas tiene, entre 1 y 300.' };
  const clave = claveTemporal();
  try {
    const hash = await cifrar(clave);
    await transaccion(async (q) => {
      const r = await q('INSERT INTO locales (nombre, plan, prueba_hasta) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY))', [local, plan]);
      await q("INSERT INTO usuarios (local_id, nombre, correo, clave, rol, debe_cambiar) VALUES (?, ?, ?, ?, 'dueno', 1)", [r.insertId, d.nombre, d.correo, hash]);
      const error = await completarMesas(q, r.insertId, mesas);
      if (error) throw new Aviso(error);
    });
  } catch (e) {
    return e instanceof Aviso ? { error: e.message } : explicar(e);
  }
  revalidatePath('/admin');
  return { ok: `Local creado con ${mesas} mesas. Contraseña temporal de ${d.correo}: ${clave}` };
}

export async function cambiarLocal(_, form) {
  await exigirRol('superadmin');
  const id = Number(form.get('id')) || 0;
  const plan = String(form.get('plan') || '');
  const estado = String(form.get('estado') || '');
  const mesas = leerMesas(form);
  if (!PLANES.includes(plan) || !ESTADOS.includes(estado)) return { error: 'Revisa el plan y el estado.' };
  if (mesas === null) return { error: 'La cantidad de mesas va de 0 a 300.' };
  try {
    await transaccion(async (q) => {
      const [l] = await q('SELECT id FROM locales WHERE id = ? FOR UPDATE', [id]);
      if (!l) throw new Aviso('Ese local ya no existe.');
      await q('UPDATE locales SET plan = ?, estado = ? WHERE id = ?', [plan, estado, id]);
      const error = await completarMesas(q, id, mesas);
      if (error) throw new Aviso(error);
    });
  } catch (e) {
    return e instanceof Aviso ? { error: e.message } : explicar(e);
  }
  revalidatePath('/admin');
  return { ok: 'Guardado.' };
}

export async function crearEmpleado(_, form) {
  const yo = await exigirRol('dueno');
  const d = datosUsuario(form);
  if (d.error) return d;
  const rol = String(form.get('rol') || '');
  if (!['mozo', 'cocina'].includes(rol)) return { error: 'Elige un rol.' };
  const clave = claveTemporal();
  try {
    const hash = await cifrar(clave);
    const cabe = await transaccion(async (q) => {
      const [l] = await q('SELECT p.max_usuarios FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ? FOR UPDATE', [yo.local_id]);
      const [{ n }] = await q('SELECT COUNT(*) AS n FROM usuarios WHERE local_id = ? AND activo = 1', [yo.local_id]);
      if (!dentroDelLimite(n, l.max_usuarios)) return false;
      await q('INSERT INTO usuarios (local_id, nombre, correo, clave, rol, debe_cambiar) VALUES (?, ?, ?, ?, ?, 1)', [yo.local_id, d.nombre, d.correo, hash, rol]);
      return true;
    });
    if (!cabe) return { error: 'Tu plan no permite más usuarios.' };
  } catch (e) {
    return explicar(e);
  }
  revalidatePath('/panel/equipo');
  return { ok: `Usuario creado. Contraseña temporal de ${d.correo}: ${clave}` };
}

export async function cambiarClave(_, form) {
  const yo = await usuarioActual();
  if (!yo) redirect('/login');
  const actual = String(form.get('actual') || '').slice(0, 200);
  const nueva = String(form.get('nueva') || '');
  if (nueva.length < 12 || nueva.length > 200) return { error: 'La contraseña debe tener entre 12 y 200 caracteres.' };
  if (nueva !== String(form.get('repetir') || '')) return { error: 'Las contraseñas no coinciden.' };
  if (nueva === actual) return { error: 'Elige una contraseña distinta de la actual.' };
  try {
    const [u] = await consultar('SELECT clave FROM usuarios WHERE id = ?', [yo.id]);
    if (!(await coincide(actual, u.clave))) return { error: 'La contraseña actual no es correcta.' };
    await consultar('UPDATE usuarios SET clave = ?, debe_cambiar = 0 WHERE id = ?', [await cifrar(nueva), yo.id]);
    await consultar('DELETE FROM sesiones WHERE usuario_id = ?', [yo.id]);
    await abrirSesion(yo.id);
  } catch (e) {
    return explicar(e);
  }
  redirect(yo.rol === 'superadmin' ? '/admin' : '/panel');
}
