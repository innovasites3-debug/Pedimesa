import Link from 'next/link';
import { redirect } from 'next/navigation';
import FormularioProducto from '../formulario-producto.js';
import { Cabecera } from '../../../piezas.js';
import { consultar } from '../../../../lib/db.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function NuevoProducto() {
  const yo = await exigirRol('dueno');
  const categorias = await consultar('SELECT id, nombre FROM categorias WHERE local_id = ? ORDER BY id', [yo.local_id]);
  if (!categorias.length) redirect('/panel/menu');
  return (
    <main className="ancho">
      <p><Link href="/panel/menu">← Menú</Link></p>
      <Cabecera titulo="Nuevo" resalte="producto" detalle="Primero los datos; después, las fotos." />
      <FormularioProducto categorias={categorias} />
    </main>
  );
}
