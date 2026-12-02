const SIGUIENTES = {
  nuevo: ['preparacion', 'cancelado'],
  preparacion: ['entregado', 'cancelado'],
  entregado: ['cobrado'],
};

export function puedeCambiar(rol, desde, hasta) {
  if (!SIGUIENTES[desde]?.includes(hasta)) return false;
  return rol !== 'cocina' || hasta === 'preparacion' || hasta === 'entregado';
}

export const opciones = (rol, estado) => (SIGUIENTES[estado] || []).filter((e) => puedeCambiar(rol, estado, e));

const centavos = (v) => Math.round(Number(v) * 100);
const decimal = (c) => (c / 100).toFixed(2);

export function leerPrecio(texto) {
  const t = String(texto ?? '').trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  return decimal(centavos(t));
}

// El precio siempre sale de la base, nunca de lo que envía el cliente.
export function armarPedido(solicitud, productos, variantes) {
  if (!Array.isArray(solicitud) || !solicitud.length || solicitud.length > 30) return { error: 'Agrega entre 1 y 30 productos.' };
  let total = 0;
  const items = [];
  for (const s of solicitud) {
    const cantidad = s?.cantidad;
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) return { error: 'Cantidad no válida.' };
    const p = productos.find((x) => x.id === s.producto);
    if (!p) return { error: 'Un producto ya no está en el menú.' };
    if (!p.disponible) return { error: `${p.nombre} está agotado.` };
    const disponibles = variantes.filter((v) => v.producto_id === p.id);
    const v = disponibles.find((x) => x.id === s.variante);
    if (disponibles.length && !v) return { error: `Elige una opción de ${p.nombre}.` };
    const precio = centavos(p.precio) + (v ? centavos(v.extra) : 0);
    total += precio * cantidad;
    items.push({ producto: p.id, nombre: p.nombre, variante: v?.nombre || '', cantidad, precio: decimal(precio) });
  }
  return { items, total: decimal(total) };
}

// Cada fila del formulario trae id (si ya existía), nombre y costo adicional.
export function leerOpciones(ids, nombres, extras) {
  const opciones = [];
  for (let i = 0; i < nombres.length; i++) {
    const nombre = String(nombres[i] || '').trim();
    const costo = String(extras[i] ?? '').trim();
    if (!nombre && !costo) continue;
    if (!nombre || nombre.length > 80) return { error: 'Escribe el nombre de cada opción.' };
    const extra = leerPrecio(costo || '0');
    if (extra === null) return { error: `Revisa el costo adicional de ${nombre}.` };
    opciones.push({ id: Number(ids[i]) || 0, nombre, extra });
  }
  return opciones.length > 20 ? { error: 'Máximo 20 opciones por producto.' } : { opciones };
}

export function mesasNuevas(actuales, total) {
  const usadas = new Set(actuales);
  const nuevas = [];
  for (let n = 1; actuales.length + nuevas.length < total; n++) if (!usadas.has(`Mesa ${n}`)) nuevas.push(`Mesa ${n}`);
  return nuevas;
}

export const MAX_FOTOS = 5;
export const MAX_BYTES_FOTO = 800_000;
export const esJpeg = (b) => b.length > 3 && b.length <= MAX_BYTES_FOTO && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

export const AVISAN = { pedido: ['dueno', 'cocina'], aviso: ['dueno', 'mozo'] };

// Lo que cada rol tiene por atender: es lo que suena y lo que se notifica.
export function pendientes(rol, { pedidos, avisos }) {
  return [
    ...(AVISAN.pedido.includes(rol) ? pedidos.filter((p) => p.estado === 'nuevo').map((p) => ({ clave: `pedido-${p.id}`, tipo: 'pedido', id: p.id, titulo: p.mesa, texto: `Pedido nuevo #${p.id}` })) : []),
    ...(AVISAN.aviso.includes(rol) ? avisos.map((a) => ({ clave: `aviso-${a.id}`, tipo: 'aviso', id: a.id, titulo: a.mesa, texto: a.tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama al camarero' })) : []),
  ];
}

// Solo servicios de push conocidos: el servidor no debe llamar a cualquier dirección.
const SERVICIOS = /(^fcm\.googleapis\.com|\.push\.services\.mozilla\.com|\.notify\.windows\.com|\.push\.apple\.com)$/;
export function suscripcionValida(s) {
  try {
    const u = new URL(s.endpoint);
    return s.endpoint.length <= 1000 && u.protocol === 'https:' && !u.port && SERVICIOS.test(u.hostname)
      && [s.keys.p256dh, s.keys.auth].every((k) => /^[\w-]{10,200}=*$/.test(k));
  } catch {
    return false;
  }
}
