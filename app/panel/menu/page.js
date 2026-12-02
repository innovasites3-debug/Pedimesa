import Link from 'next/link';
import Formulario from '../../formulario.js';
import FormularioProducto from './formulario-producto.js';
import Navegacion from '../navegacion.js';
import { alternarProducto, crearCategoria, quitarProducto } from '../../acciones-local.js';
import Fotos from '../../fotos.js';
import { cargarMenu } from '../../../lib/menu.js';
import { dinero } from '../../../lib/formato.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Menu() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  const { categorias, productos, variantes, fotos } = await cargarMenu(yo.local_id);
  const dueno = yo.rol === 'dueno';
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>Menú</h1>
      {categorias.map((c) => (
        <section key={c.id}>
          <h2>{c.nombre}</h2>
          {productos.filter((p) => p.categoria_id === c.id).map((p) => (
            <div className="tarjeta" key={p.id}>
              <div className="fila"><h3>{p.nombre}</h3><strong>{dinero(p.precio)}</strong></div>
              <Fotos fotos={fotos.filter((f) => f.producto_id === p.id)} nombre={p.nombre} />
              {p.descripcion && <p>{p.descripcion}</p>}
              {variantes.filter((v) => v.producto_id === p.id).map((v) => <p key={v.id}>· {v.nombre}{Number(v.extra) > 0 && ` (+${dinero(v.extra)})`}</p>)}
              <div className="grupo">
                {dueno && <Link className="boton" href={`/panel/menu/${p.id}`}>Modificar</Link>}
                <form action={alternarProducto}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="claro">{p.disponible ? 'Marcar agotado' : 'Agotado: volver a ofrecer'}</button>
                </form>
                {dueno && (
                  <form action={quitarProducto}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="claro">Quitar del menú</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}
      {dueno && (
        <>
          <h2>Nueva categoría</h2>
          <Formulario accion={crearCategoria} boton="Crear categoría">
            <label>Nombre<input name="nombre" required /></label>
          </Formulario>
          {categorias.length > 0 && (
            <>
              <h2>Nuevo producto</h2>
              <FormularioProducto categorias={categorias} />
            </>
          )}
        </>
      )}
    </main>
  );
}
