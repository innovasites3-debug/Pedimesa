import Link from 'next/link';
import { notFound } from 'next/navigation';
import Confirmar from '../../../confirmar.js';
import EditorFotos from './editor-fotos.js';
import FormularioProducto from '../formulario-producto.js';
import { Cabecera } from '../../../piezas.js';
import { quitarProducto } from '../../../acciones-local.js';
import { cargarMenu } from '../../../../lib/menu.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function Producto({ params }) {
  const yo = await exigirRol('dueno');
  const id = Number((await params).id);
  const { categorias, productos, variantes, fotos } = await cargarMenu(yo.local_id);
  const producto = productos.find((p) => p.id === id);
  if (!producto) notFound();
  const suyas = fotos.filter((f) => f.producto_id === id);
  return (
    <main className="ancho">
      <p><Link href="/panel/menu">← Menú</Link></p>
      <Cabecera titulo={producto.nombre} detalle={producto.disponible ? 'Disponible en la carta.' : 'Marcado como agotado.'} />
      <section className="tarjeta fotos-producto">
        <EditorFotos productoId={id} fotos={suyas} />
      </section>
      <FormularioProducto categorias={categorias} producto={producto} variantes={variantes.filter((v) => v.producto_id === id)} foto={suyas[0]?.id} />
      <section className="tarjeta peligro">
        <div>
          <h2>Quitar del menú</h2>
          <p className="ayuda">Deja de aparecer en la carta y al tomar pedidos. Los pedidos anteriores no cambian.</p>
        </div>
        <Confirmar accion={quitarProducto} pregunta={`¿Quitar ${producto.nombre} del menú?`}>
          <input type="hidden" name="id" value={id} />
          <button className="claro">Quitar producto</button>
        </Confirmar>
      </section>
    </main>
  );
}
