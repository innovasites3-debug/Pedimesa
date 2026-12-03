'use client';

import { atenderAviso, cambiarEstado } from '../acciones-local.js';
import { usePanel } from './vigilante.js';
import { opciones } from '../../lib/pedidos.js';
import { dinero } from '../../lib/formato.js';

const COLUMNAS = {
  sala: [['nuevo', 'Nuevos'], ['preparacion', 'En preparación'], ['entregado', 'Por cobrar']],
  cocina: [['nuevo', 'Por preparar'], ['preparacion', 'En preparación']],
};
const BOTON = {
  sala: { preparacion: 'Preparar', entregado: 'Entregado', cobrado: 'Cobrar', cancelado: 'Cancelar' },
  cocina: { preparacion: 'Empezar', entregado: 'Listo' },
};
const TARDE = 15; // Minutos a partir de los cuales el pedido se marca como demorado.

function Pedido({ p, rol, modo, hacer }) {
  const cocina = modo === 'cocina';
  return (
    <article className={`tarjeta pedido ${p.minutos >= TARDE ? 'demorado' : ''}`}>
      <header className="fila">
        <h3>{p.mesa}</h3>
        <span className={`insignia ${p.minutos >= TARDE ? 'mal' : ''}`} title="Minutos desde que se tomó">{p.minutos} min</span>
      </header>
      <small>Pedido #{p.id}</small>
      <ul className="platos">
        {p.items.map((i, n) => <li key={n}><b>{i.cantidad}</b><span>{i.nombre}{i.variante && <em> · {i.variante}</em>}</span></li>)}
      </ul>
      {p.nota && <p className="nota"><strong>Nota:</strong> {p.nota}</p>}
      <footer className="fila">
        {!cocina && <strong>{dinero(p.total)}</strong>}
        <div className="grupo">
          {opciones(rol, p.estado).map((e) => (
            <button key={e} className={e === 'cancelado' ? 'claro' : undefined}
              onClick={() => (e !== 'cancelado' || window.confirm(`¿Cancelar el pedido #${p.id}?`)) && hacer(() => cambiarEstado(p.id, p.estado, e))}>
              {BOTON[modo][e]}
            </button>
          ))}
        </div>
      </footer>
    </article>
  );
}

export default function Tablero({ rol }) {
  const { datos, error, hacer } = usePanel();
  const modo = rol === 'cocina' ? 'cocina' : 'sala';
  if (!datos) return <p className="tarjeta vacio">{error || 'Cargando pedidos…'}</p>;
  return (
    <>
      {error && <p role="alert" className="error">{error}</p>}
      {modo === 'sala' && datos.avisos.length > 0 && (
        <div className="avisos-mesa" role="status">
          {datos.avisos.map((a) => (
            <div className="tarjeta aviso" key={a.id}>
              <span><strong>{a.mesa}</strong> {a.tipo === 'cuenta' ? 'pide la cuenta' : 'llama al camarero'}</span>
              <button onClick={() => hacer(() => atenderAviso(a.id))}>Atendido</button>
            </div>
          ))}
        </div>
      )}
      <div className={`tablero ${modo}`}>
        {COLUMNAS[modo].map(([estado, nombre]) => {
          const lista = datos.pedidos.filter((p) => p.estado === estado);
          return (
            <section className="columna" key={estado} aria-label={nombre}>
              <h2 className="fila"><span>{nombre}</span><span className="insignia marca">{lista.length}</span></h2>
              {lista.length === 0 && <p className="ayuda vacio-columna">Nada por aquí.</p>}
              {lista.map((p) => <Pedido key={p.id} p={p} rol={rol} modo={modo} hacer={hacer} />)}
            </section>
          );
        })}
      </div>
    </>
  );
}
