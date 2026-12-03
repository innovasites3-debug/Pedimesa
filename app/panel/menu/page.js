import Link from 'next/link';
import Formulario from '../../formulario.js';
import { Cabecera } from '../../piezas.js';
import { alternarProducto, crearCategoria } from '../../acciones-local.js';
import { cargarMenu } from '../../../lib/menu.js';
import { dinero } from '../../../lib/formato.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Menu() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  const { categorias, productos, variantes, fotos } = await cargarMenu(yo.local_id);
  const dueno = yo.rol === 'dueno';
  const agotados = productos.filter((p) => !p.disponible).length;
  return (
    <main className="ancho">
      <Cabecera titulo="Menú" detalle={`${productos.length} productos en ${categorias.length} categorías${agotados ? ` · ${agotados} agotados` : ''}.`}>
        {dueno && categorias.length > 0 && <Link className="boton" href="/panel/menu/nuevo">+ Nuevo producto</Link>}
      </Cabecera>
      {categorias.length > 1 && (
        <nav className="chips categorias" aria-label="Categorías">
          {categorias.map((c) => <a key={c.id} href={`#categoria-${c.id}`}>{c.nombre}</a>)}
        </nav>
      )}
      {categorias.length === 0 && (
        <p className="tarjeta vacio"><strong>Tu menú está vacío</strong>{dueno ? 'Empieza creando una categoría, por ejemplo “Entradas” o “Bebidas”.' : 'El dueño del local debe crear el menú.'}</p>
      )}
      {categorias.map((c) => {
        const lista = productos.filter((p) => p.categoria_id === c.id);
        return (
          <section key={c.id} id={`categoria-${c.id}`} className="categoria">
            <h2 className="fila"><span>{c.nombre}</span><small>{lista.length} productos</small></h2>
            {lista.length === 0 && <p className="ayuda">Sin productos todavía.</p>}
            <div className="productos">
              {lista.map((p) => {
                const foto = fotos.find((f) => f.producto_id === p.id);
                const opciones = variantes.filter((v) => v.producto_id === p.id);
                return (
                  <article className={`tarjeta producto ${p.disponible ? '' : 'agotado'}`} key={p.id}>
                    {foto ? <img src={`/api/foto/${foto.id}`} alt={p.nombre} loading="lazy" /> : <div className="sin-foto" aria-hidden="true">{p.nombre[0]}</div>}
                    <div className="producto-cuerpo">
                      <div className="fila"><h3>{p.nombre}</h3>{!p.disponible && <span className="insignia mal">Agotado</span>}</div>
                      <strong>{dinero(p.precio)}</strong>
                      {p.descripcion && <p className="ayuda recorte">{p.descripcion}</p>}
                      {opciones.length > 0 && <p className="ayuda">{opciones.map((v) => v.nombre).join(' · ')}</p>}
                      <div className="grupo acciones">
                        {dueno && <Link className="boton" href={`/panel/menu/${p.id}`}>Editar</Link>}
                        <form action={alternarProducto}>
                          <input type="hidden" name="id" value={p.id} />
                          <button className="claro">{p.disponible ? 'Marcar agotado' : 'Volver a ofrecer'}</button>
                        </form>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
      {dueno && (
        <section className="tarjeta nueva-categoria">
          <h2>Nueva categoría</h2>
          <Formulario accion={crearCategoria} boton="Crear categoría">
            <label>Nombre<input name="nombre" maxLength={80} placeholder="Ej.: Bebidas" required /></label>
          </Formulario>
        </section>
      )}
    </main>
  );
}
