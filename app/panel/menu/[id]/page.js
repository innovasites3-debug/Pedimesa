import Link from 'next/link';
import { notFound } from 'next/navigation';
import EditorFotos from './editor-fotos.js';
import FormularioProducto from '../formulario-producto.js';
import Navegacion from '../../navegacion.js';
import { cargarMenu } from '../../../../lib/menu.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function Producto({ params }) {
  const yo = await exigirRol('dueno');
  const id = Number((await params).id);
  const { categorias, productos, variantes, fotos } = await cargarMenu(yo.local_id);
  const producto = productos.find((p) => p.id === id);
  if (!producto) notFound();
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>{producto.nombre}</h1>
      <EditorFotos productoId={id} fotos={fotos.filter((f) => f.producto_id === id)} />
      <h2>Datos</h2>
      <FormularioProducto categorias={categorias} producto={producto} variantes={variantes.filter((v) => v.producto_id === id)} />
      <p><Link href="/panel/menu">Volver al menú</Link></p>
    </main>
  );
}
