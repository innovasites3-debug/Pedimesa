import Link from 'next/link';
import { notFound } from 'next/navigation';
import PantallaPedido from './pantalla-pedido.js';
import { Cabecera } from '../../../piezas.js';
import { consultar } from '../../../../lib/db.js';
import { cargarMenu } from '../../../../lib/menu.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function TomarPedido({ params }) {
  const yo = await exigirRol('dueno', 'mozo');
  const { id } = await params;
  const [mesa] = await consultar('SELECT id, nombre FROM mesas WHERE id = ? AND local_id = ? AND activa = 1', [Number(id) || 0, yo.local_id]);
  if (!mesa) notFound();
  const { categorias, productos, variantes, fotos } = await cargarMenu(yo.local_id);
  const portada = Object.fromEntries(productos.map((p) => [p.id, fotos.find((f) => f.producto_id === p.id)?.id ?? null]));
  return (
    <main className="ancho">
      <p><Link href="/panel/mesas">← Mesas</Link></p>
      <Cabecera titulo="Pedido ·" resalte={mesa.nombre} detalle="Agrega los productos y envíalo a cocina." />
      <PantallaPedido mesa={{ ...mesa }} categorias={categorias} productos={productos} variantes={variantes} portada={portada} />
    </main>
  );
}
