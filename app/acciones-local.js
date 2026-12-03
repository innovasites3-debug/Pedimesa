'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { huella } from '../lib/claves.js';
import { consultar, transaccion } from '../lib/db.js';
import { notificar } from '../lib/notificar.js';
import { cargarMenu } from '../lib/menu.js';
import { ajustarMesas, Aviso, leerMesas } from '../lib/mesas.js';
import { armarPedido, esJpeg, leerOpciones, leerPrecio, MAX_BYTES_FOTO, MAX_FOTOS, puedeCambiar, suscripcionValida } from '../lib/pedidos.js';
import { exigirRol, huellaSesion } from '../lib/sesion.js';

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

export async function guardarProducto(_, form) {
  const yo = await exigirRol('dueno');
  const id = numero(form, 'id');
  const nombre = texto(form, 'nombre', 120);
  const precio = leerPrecio(form.get('precio'));
  if (!nombre) return { error: 'Escribe un nombre.' };
  if (precio === null) return { error: 'Escribe el precio sin puntos de miles, por ejemplo 12500.' };
  const { error, opciones } = leerOpciones(form.getAll('opcion_id'), form.getAll('opcion_nombre'), form.getAll('opcion_extra'));
  if (error) return { error };
  let guardado;
  try {
    const [c] = await consultar('SELECT id FROM categorias WHERE id = ? AND local_id = ?', [numero(form, 'categoria'), yo.local_id]);
    if (!c) return { error: 'Elige una categoría.' };
    const datos = [c.id, nombre, texto(form, 'descripcion', 400), precio];
    guardado = await transaccion(async (q) => {
      if (id) {
        const [p] = await q('SELECT id FROM productos WHERE id = ? AND local_id = ? AND activo = 1 FOR UPDATE', [id, yo.local_id]);
        if (!p) return 0;
        await q('UPDATE productos SET categoria_id = ?, nombre = ?, descripcion = ?, precio = ? WHERE id = ?', [...datos, id]);
      }
      const producto = id || (await q('INSERT INTO productos (categoria_id, nombre, descripcion, precio, local_id) VALUES (?, ?, ?, ?, ?)', [...datos, yo.local_id])).insertId;
      const actuales = (await q('SELECT id FROM variantes WHERE producto_id = ?', [producto])).map((v) => v.id);
      for (const v of actuales) if (!opciones.some((o) => o.id === v)) await q('DELETE FROM variantes WHERE id = ?', [v]);
      for (const o of opciones) {
        if (actuales.includes(o.id)) await q('UPDATE variantes SET nombre = ?, extra = ? WHERE id = ?', [o.nombre, o.extra, o.id]);
        else await q('INSERT INTO variantes (producto_id, nombre, extra) VALUES (?, ?, ?)', [producto, o.nombre, o.extra]);
      }
      return producto;
    });
  } catch (e) {
    return fallo(e);
  }
  if (!guardado) return { error: 'Ese producto ya no existe.' };
  revalidatePath('/panel/menu', 'layout');
  redirect(id ? '/panel/menu' : `/panel/menu/${guardado}`);
}

export async function subirFoto(productoId, form) {
  const yo = await exigirRol('dueno');
  const archivo = form.get('foto');
  if (!(archivo instanceof Blob) || archivo.size > MAX_BYTES_FOTO) return { error: 'La foto es demasiado grande.' };
  const datos = Buffer.from(await archivo.arrayBuffer());
  if (!esJpeg(datos)) return { error: 'Esa foto no es válida.' };
  try {
    const r = await transaccion(async (q) => {
      const [p] = await q('SELECT id FROM productos WHERE id = ? AND local_id = ? AND activo = 1 FOR UPDATE', [Number(productoId) || 0, yo.local_id]);
      if (!p) return { error: 'Ese producto ya no existe.' };
      const [{ n }] = await q('SELECT COUNT(*) AS n FROM fotos WHERE producto_id = ?', [p.id]);
      if (n >= MAX_FOTOS) return { error: `Máximo ${MAX_FOTOS} fotos por producto.` };
      await q('INSERT INTO fotos (producto_id, datos) VALUES (?, ?)', [p.id, datos]);
      return { ok: 'Foto agregada.' };
    });
    revalidatePath('/panel/menu', 'layout');
    return r;
  } catch (e) {
    return fallo(e);
  }
}

export async function quitarFoto(id) {
  const yo = await exigirRol('dueno');
  try {
    await consultar('DELETE f FROM fotos f JOIN productos p ON p.id = f.producto_id WHERE f.id = ? AND p.local_id = ?', [Number(id) || 0, yo.local_id]);
    revalidatePath('/panel/menu', 'layout');
    return { ok: 'Foto quitada.' };
  } catch (e) {
    return fallo(e);
  }
}

export async function alternarProducto(form) {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  await consultar('UPDATE productos SET disponible = 1 - disponible WHERE id = ? AND local_id = ?', [numero(form, 'id'), yo.local_id]);
  revalidatePath('/panel/menu');
}

export async function quitarProducto(form) {
  const yo = await exigirRol('dueno');
  await consultar('UPDATE productos SET activo = 0 WHERE id = ? AND local_id = ?', [numero(form, 'id'), yo.local_id]);
  revalidatePath('/panel/menu', 'layout');
  redirect('/panel/menu');
}

export async function elegirMesas(_, form) {
  const yo = await exigirRol('dueno');
  const total = leerMesas(form);
  if (!total) return { error: 'Escribe una cantidad entre 1 y 300.' };
  try {
    await transaccion((q) => ajustarMesas(q, yo.local_id, total));
  } catch (e) {
    return e instanceof Aviso ? { error: e.message } : fallo(e);
  }
  revalidatePath('/panel/mesas');
  return { ok: `Listo: ${total} mesas.` };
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
    const [mesa] = await consultar('SELECT id, nombre FROM mesas WHERE id = ? AND local_id = ? AND activa = 1', [Number(mesaId) || 0, yo.local_id]);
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
    after(() => notificar(yo.local_id, { tipo: 'pedido', id, titulo: mesa.nombre, texto: `Pedido nuevo #${id}` }));
    return { ok: `Pedido #${id} enviado a cocina.` };
  } catch (e) {
    return fallo(e);
  }
}

// Va atada a la sesión: al cerrarla, ese dispositivo deja de recibir avisos.
export async function suscribir(s) {
  await exigirRol('dueno', 'mozo', 'cocina');
  if (!suscripcionValida(s)) return { error: 'Este navegador no admite notificaciones.' };
  const datos = JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } });
  try {
    const sesion = await huellaSesion();
    await consultar('INSERT INTO suscripciones (huella, sesion, datos) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE sesion = ?, datos = ?', [huella(s.endpoint), sesion, datos, sesion, datos]);
    return { ok: true };
  } catch (e) {
    return fallo(e);
  }
}
