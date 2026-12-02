import Formulario from '../../formulario.js';
import Navegacion from '../navegacion.js';
import { alternarProducto, crearCategoria, crearProducto, guardarPrecio, quitarProducto } from '../../acciones-local.js';
import { cargarMenu } from '../../../lib/menu.js';
import { dinero } from '../../../lib/formato.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Menu() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  const { categorias, productos, variantes } = await cargarMenu(yo.local_id);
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
              {p.descripcion && <p>{p.descripcion}</p>}
              {variantes.filter((v) => v.producto_id === p.id).map((v) => <p key={v.id}>· {v.nombre} (+{dinero(v.extra)})</p>)}
              <div className="grupo">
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
              {dueno && (
                <details>
                  <summary>Cambiar precio</summary>
                  <Formulario accion={guardarPrecio} boton="Guardar precio">
                    <input type="hidden" name="id" value={p.id} />
                    <label>Precio<input name="precio" inputMode="decimal" defaultValue={p.precio} required /></label>
                  </Formulario>
                </details>
              )}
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
              <Formulario accion={crearProducto} boton="Crear producto">
                <label>Categoría<select name="categoria">{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
                <label>Nombre<input name="nombre" required /></label>
                <label>Descripción<input name="descripcion" /></label>
                <label>Precio<input name="precio" inputMode="decimal" placeholder="12500" required /></label>
                <label>Opciones, una por línea (nombre: recargo)<textarea name="variantes" rows={3} placeholder={'Chico\nGrande: 2000'} /></label>
              </Formulario>
            </>
          )}
        </>
      )}
    </main>
  );
}
