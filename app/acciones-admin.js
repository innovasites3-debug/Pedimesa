'use server';

import { revalidatePath } from 'next/cache';
import { consultar, transaccion } from '../lib/db.js';
import { esColor, esPng, FUNCIONES } from '../lib/marca.js';
import { exigirRol } from '../lib/sesion.js';

function fallo(e) {
  console.error(e.code || e.message);
  return { error: 'No se pudo completar. Inténtalo de nuevo.' };
}

async function guardar(id, sql, valores) {
  try {
    const [l] = await consultar('SELECT id FROM locales WHERE id = ?', [id]);
    if (!l) return { error: 'Ese local ya no existe.' };
    await consultar(sql, valores);
    revalidatePath(`/admin/locales/${id}`);
    return { ok: 'Guardado.' };
  } catch (e) {
    return fallo(e);
  }
}

export async function guardarColores(_, form) {
  await exigirRol('superadmin');
  const id = Number(form.get('id')) || 0;
  const [principal, lateral] = [form.get('principal'), form.get('lateral')];
  if (!esColor(principal) || !esColor(lateral)) return { error: 'Color no válido.' };
  return guardar(id, 'INSERT INTO marcas (local_id, principal, lateral) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE principal = ?, lateral = ?', [id, principal, lateral, principal, lateral]);
}

export async function subirLogo(localId, form) {
  await exigirRol('superadmin');
  const id = Number(localId) || 0;
  const archivo = form.get('logo');
  if (!(archivo instanceof Blob) || archivo.size > 800_000) return { error: 'El logo es demasiado grande.' };
  const datos = Buffer.from(await archivo.arrayBuffer());
  if (!esPng(datos)) return { error: 'Ese logo no es válido.' };
  return guardar(id, 'INSERT INTO marcas (local_id, logo, version) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE logo = ?, version = version + 1', [id, datos, datos]);
}

export async function quitarLogo(localId) {
  await exigirRol('superadmin');
  const id = Number(localId) || 0;
  return guardar(id, 'UPDATE marcas SET logo = NULL WHERE local_id = ?', [id]);
}

export async function guardarFunciones(_, form) {
  await exigirRol('superadmin');
  const id = Number(form.get('id')) || 0;
  const elegidas = Object.keys(FUNCIONES).filter((f) => form.get(f) === 'on');
  try {
    const existe = await transaccion(async (q) => {
      const [l] = await q('SELECT id FROM locales WHERE id = ? FOR UPDATE', [id]);
      if (!l) return false;
      await q('DELETE FROM local_funciones WHERE local_id = ?', [id]);
      for (const f of elegidas) await q('INSERT INTO local_funciones (local_id, funcion) VALUES (?, ?)', [id, f]);
      return true;
    });
    if (!existe) return { error: 'Ese local ya no existe.' };
  } catch (e) {
    return fallo(e);
  }
  revalidatePath(`/admin/locales/${id}`);
  return { ok: 'Guardado.' };
}
