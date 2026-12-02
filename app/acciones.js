'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { consultar, hayBase, transaccion } from '../lib/db.js';
import { cifrar, claveTemporal, coincide, datosUsuario, dentroDelLimite, localHabilitado, mismoTexto } from '../lib/claves.js';
import { abrirSesion, cerrarSesion, exigirRol } from '../lib/sesion.js';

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

export async function crearLocal(_, form) {
  await exigirRol('superadmin');
  const d = datosUsuario(form);
  if (d.error) return d;
  const local = String(form.get('local') || '').trim();
  const plan = String(form.get('plan') || '');
  if (!local || local.length > 120) return { error: 'Escribe el nombre del local.' };
  if (!PLANES.includes(plan)) return { error: 'Elige un plan.' };
  const clave = claveTemporal();
  try {
    const hash = await cifrar(clave);
    await transaccion(async (q) => {
      const r = await q('INSERT INTO locales (nombre, plan, prueba_hasta) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY))', [local, plan]);
      await q("INSERT INTO usuarios (local_id, nombre, correo, clave, rol) VALUES (?, ?, ?, ?, 'dueno')", [r.insertId, d.nombre, d.correo, hash]);
    });
  } catch (e) {
    return explicar(e);
  }
  revalidatePath('/admin');
  return { ok: `Local creado. Contraseña temporal de ${d.correo}: ${clave}` };
}

export async function cambiarLocal(form) {
  await exigirRol('superadmin');
  const plan = String(form.get('plan') || '');
  const estado = String(form.get('estado') || '');
  if (!PLANES.includes(plan) || !ESTADOS.includes(estado)) return;
  await consultar('UPDATE locales SET plan = ?, estado = ? WHERE id = ?', [plan, estado, Number(form.get('id')) || 0]);
  revalidatePath('/admin');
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
      await q('INSERT INTO usuarios (local_id, nombre, correo, clave, rol) VALUES (?, ?, ?, ?, ?)', [yo.local_id, d.nombre, d.correo, hash, rol]);
      return true;
    });
    if (!cabe) return { error: 'Tu plan no permite más usuarios.' };
  } catch (e) {
    return explicar(e);
  }
  revalidatePath('/panel');
  return { ok: `Usuario creado. Contraseña temporal de ${d.correo}: ${clave}` };
}
