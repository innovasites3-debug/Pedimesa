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
