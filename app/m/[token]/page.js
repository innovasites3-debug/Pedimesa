import { notFound } from 'next/navigation';
import Fotos from '../../fotos.js';
import Avisos from './avisos.js';
import { hayBase } from '../../../lib/db.js';
import { dinero } from '../../../lib/formato.js';
import { cargarMarca } from '../../../lib/local.js';
import { cargarMenu, mesaPorToken } from '../../../lib/menu.js';

export const dynamic = 'force-dynamic';

export default async function Mesa({ params }) {
  const { token } = await params;
  const mesa = hayBase() ? await mesaPorToken(token) : null;
  if (!mesa) notFound();
  const { categorias, productos, variantes, fotos } = await cargarMenu(mesa.local_id);
  const marca = await cargarMarca(mesa.local_id);
  return (
    <main style={marca.estilo}>
      {marca.logo && <img className="logo-carta" src={marca.logo} alt={mesa.local} />}
      <h1>{mesa.local}</h1>
      <p>{mesa.nombre} · Mira la carta; un camarero pasará a tomar tu pedido.</p>
      <Avisos token={token} />
      {productos.length === 0 && <p>La carta todavía está vacía.</p>}
      {categorias.filter((c) => productos.some((p) => p.categoria_id === c.id)).map((c) => (
        <section key={c.id}>
          <h2>{c.nombre}</h2>
          {productos.filter((p) => p.categoria_id === c.id).map((p) => (
            <div className="tarjeta" key={p.id}>
              <div className="fila"><h3>{p.nombre}</h3><strong>{p.disponible ? dinero(p.precio) : 'Agotado'}</strong></div>
              <Fotos fotos={fotos.filter((f) => f.producto_id === p.id)} nombre={p.nombre} />
              {p.descripcion && <p>{p.descripcion}</p>}
              {variantes.filter((v) => v.producto_id === p.id).map((v) => (
                <p key={v.id}>{v.nombre}{Number(v.extra) > 0 && ` (+${dinero(v.extra)})`}</p>
              ))}
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
