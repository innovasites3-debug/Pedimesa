'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { consultar, transaccion } from '../lib/db.js';
import { dentroDelLimite } from '../lib/claves.js';
import { cargarMenu } from '../lib/menu.js';
import { armarPedido, leerPrecio, puedeCambiar } from '../lib/pedidos.js';
import { exigirRol } from '../lib/sesion.js';

const texto = (form, campo, max) => String(form.get(campo) || '').trim().slice(0, max);
const numero = (form, campo) => Number(form.get(campo)) || 0;

function fallo(e) {
  console.error(e.code || e.message);
  return { error: 'No se pudo completar. Inténtalo de nuevo.' };
}

export async function crearCategoria(_, form) {
  const yo = await exigirRol('dueno');
  const nombre = texto(form, 'nombre', 80);
  if (!nombre) return { error: 'Escribe un nombre.' };
  try {
    await consultar('INSERT INTO categorias (local_id, nombre) VALUES (?, ?)', [yo.local_id, nombre]);
  } catch (e) {
    return fallo(e);
  }
  revalidatePath('/panel/menu');
  return { ok: 'Categoría creada.' };
}

export async function crearProducto(_, form) {
  const yo = await exigirRol('dueno');
  const nombre = texto(form, 'nombre', 120);
  const precio = leerPrecio(form.get('precio'));
  if (!nombre) return { error: 'Escribe un nombre.' };
  if (precio === null) return { error: 'Escribe el precio sin puntos de miles, por ejemplo 12500.' };
  const variantes = [];
  for (const linea of texto(form, 'variantes', 2000).split('\n').map((l) => l.trim()).filter(Boolean)) {
    const [, n, p] = /^([^:]{1,80})(?::\s*(.+))?$/.exec(linea) || [];
    const extra = n ? leerPrecio(p ?? '0') : null;
    if (extra === null) return { error: `Revisa esta opción: ${linea.slice(0, 60)}` };
    variantes.push([n.trim(), extra]);
  }
  if (variantes.length > 20) return { error: 'Máximo 20 opciones por producto.' };
  try {
    const [c] = await consultar('SELECT id FROM categorias WHERE id = ? AND local_id = ?', [numero(form, 'categoria'), yo.local_id]);
    if (!c) return { error: 'Elige una categoría.' };
    await transaccion(async (q) => {
      const r = await q('INSERT INTO productos (local_id, categoria_id, nombre, descripcion, precio) VALUES (?, ?, ?, ?, ?)', [
        yo.local_id, c.id, nombre, texto(form, 'descripcion', 400), precio,
      ]);
      for (const [n, extra] of variantes) await q('INSERT INTO variantes (producto_id, nombre, extra) VALUES (?, ?, ?)', [r.insertId, n, extra]);
    });
  } catch (e) {
    return fallo(e);
  }
  revalidatePath('/panel/menu');
  return { ok: 'Producto creado.' };
}

export async function guardarPrecio(_, form) {
  const yo = await exigirRol('dueno');
  const precio = leerPrecio(form.get('precio'));
  if (precio === null) return { error: 'Precio no válido.' };
  try {
    await consultar('UPDATE productos SET precio = ? WHERE id = ? AND local_id = ?', [precio, numero(form, 'id'), yo.local_id]);
  } catch (e) {
    return fallo(e);
  }
  revalidatePath('/panel/menu');
  return { ok: 'Precio guardado.' };
}

export async function alternarProducto(form) {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  await consultar('UPDATE productos SET disponible = 1 - disponible WHERE id = ? AND local_id = ?', [numero(form, 'id'), yo.local_id]);
  revalidatePath('/panel/menu');
}

export async function quitarProducto(form) {
  const yo = await exigirRol('dueno');
  await consultar('UPDATE productos SET activo = 0 WHERE id = ? AND local_id = ?', [numero(form, 'id'), yo.local_id]);
  revalidatePath('/panel/menu');
}

export async function crearMesa(_, form) {
  const yo = await exigirRol('dueno');
  const nombre = texto(form, 'nombre', 40);
  if (!nombre) return { error: 'Escribe el nombre o número de la mesa.' };
  try {
    const cabe = await transaccion(async (q) => {
      const [l] = await q('SELECT p.max_mesas FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ? FOR UPDATE', [yo.local_id]);
      const [{ n }] = await q('SELECT COUNT(*) AS n FROM mesas WHERE local_id = ? AND activa = 1', [yo.local_id]);
      if (!dentroDelLimite(n, l.max_mesas)) return false;
      await q('INSERT INTO mesas (local_id, nombre, token) VALUES (?, ?, ?)', [yo.local_id, nombre, randomBytes(16).toString('hex')]);
      return true;
    });
    if (!cabe) return { error: 'Tu plan no permite más mesas.' };
  } catch (e) {
    return fallo(e);
  }
  revalidatePath('/panel/mesas');
  return { ok: 'Mesa creada.' };
}

export async function quitarMesa(form) {
  const yo = await exigirRol('dueno');
  await consultar('UPDATE mesas SET activa = 0 WHERE id = ? AND local_id = ?', [numero(form, 'id'), yo.local_id]);
  revalidatePath('/panel/mesas');
}

export async function cambiarEstado(id, desde, hasta) {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  if (!puedeCambiar(yo.rol, desde, hasta)) return { error: 'No puedes hacer ese cambio.' };
  try {
    const r = await consultar('UPDATE pedidos SET estado = ? WHERE id = ? AND local_id = ? AND estado = ?', [hasta, Number(id) || 0, yo.local_id, desde]);
    return r.affectedRows ? { ok: true } : { error: 'Otra persona ya cambió ese pedido.' };
  } catch (e) {
    return fallo(e);
  }
}

export async function atenderAviso(id) {
  const yo = await exigirRol('dueno', 'mozo');
  try {
    await consultar('UPDATE avisos SET atendido = 1 WHERE id = ? AND local_id = ?', [Number(id) || 0, yo.local_id]);
    return { ok: true };
  } catch (e) {
    return fallo(e);
  }
}

// La clave la genera el dispositivo: reenviar el mismo pedido tras un corte no lo duplica en cocina.
export async function tomarPedido(mesaId, clave, solicitud, nota) {
  const yo = await exigirRol('dueno', 'mozo');
  if (!/^[0-9a-f]{32}$/.test(String(clave))) return { error: 'Recarga la página e inténtalo de nuevo.' };
  try {
    const [mesa] = await consultar('SELECT id FROM mesas WHERE id = ? AND local_id = ? AND activa = 1', [Number(mesaId) || 0, yo.local_id]);
    if (!mesa) return { error: 'Esa mesa ya no está activa.' };
    const [ya] = await consultar('SELECT id FROM pedidos WHERE clave = ? AND local_id = ?', [clave, yo.local_id]);
    if (ya) return { ok: `El pedido #${ya.id} ya había llegado a cocina. Si lo cambiaste después, revísalo en Pedidos.` };
    const { productos, variantes } = await cargarMenu(yo.local_id);
    const r = armarPedido(solicitud, productos, variantes);
    if (r.error) return r;
    const id = await transaccion(async (q) => {
      const p = await q('INSERT INTO pedidos (local_id, mesa_id, clave, nota, total) VALUES (?, ?, ?, ?, ?)', [
        yo.local_id, mesa.id, clave, String(nota || '').trim().slice(0, 300), r.total,
      ]);
      for (const i of r.items) {
        await q('INSERT INTO pedido_items (pedido_id, producto_id, nombre, variante, cantidad, precio) VALUES (?, ?, ?, ?, ?, ?)', [
          p.insertId, i.producto, i.nombre, i.variante, i.cantidad, i.precio,
        ]);
      }
      return p.insertId;
    });
    return { ok: `Pedido #${id} enviado a cocina.` };
  } catch (e) {
    return fallo(e);
  }
}
