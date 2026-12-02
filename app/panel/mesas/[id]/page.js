import { notFound } from 'next/navigation';
import Navegacion from '../../navegacion.js';
import PantallaPedido from './pantalla-pedido.js';
import { consultar } from '../../../../lib/db.js';
import { cargarMenu } from '../../../../lib/menu.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function TomarPedido({ params }) {
  const yo = await exigirRol('dueno', 'mozo');
  const { id } = await params;
  const [mesa] = await consultar('SELECT id, nombre FROM mesas WHERE id = ? AND local_id = ? AND activa = 1', [Number(id) || 0, yo.local_id]);
  if (!mesa) notFound();
  const menu = await cargarMenu(yo.local_id);
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>{mesa.nombre}</h1>
      <PantallaPedido mesaId={mesa.id} {...menu} />
    </main>
  );
}
