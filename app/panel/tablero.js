'use client';

import { atenderAviso, cambiarEstado } from '../acciones-local.js';
import { usePanel } from './vigilante.js';
import { opciones } from '../../lib/pedidos.js';
import { dinero, ESTADO } from '../../lib/formato.js';

const BOTON = { preparacion: 'Preparar', entregado: 'Entregar', cobrado: 'Cobrar', cancelado: 'Cancelar' };

export default function Tablero({ rol }) {
  const { datos, error, hacer } = usePanel();

  if (!datos) return <p>{error || 'Cargando…'}</p>;
  return (
    <>
      {error && <p role="alert" className="error">{error}</p>}
      {datos.avisos.map((a) => (
        <div className="tarjeta aviso fila" key={a.id}>
          <strong>{a.mesa}: {a.tipo === 'cuenta' ? 'pide la cuenta' : 'llama al camarero'}</strong>
          {rol !== 'cocina' && <button onClick={() => hacer(() => atenderAviso(a.id))}>Atendido</button>}
        </div>
      ))}
      <div className="columnas">
        {['nuevo', 'preparacion', 'entregado'].map((estado) => (
          <section key={estado}>
            <h2>{ESTADO[estado]}</h2>
            {datos.pedidos.filter((p) => p.estado === estado).map((p) => (
              <div className="tarjeta" key={p.id}>
                <div className="fila"><h3>{p.mesa}</h3><span>#{p.id} · {p.minutos} min</span></div>
                {p.items.map((i, n) => <p key={n}>{i.cantidad} × {i.nombre}{i.variante && ` (${i.variante})`}</p>)}
                {p.nota && <p><em>{p.nota}</em></p>}
                <p><strong>{dinero(p.total)}</strong></p>
                <div className="grupo">
                  {opciones(rol, p.estado).map((e) => (
                    <button key={e} className={e === 'cancelado' ? 'claro' : undefined}
                      onClick={() => (e !== 'cancelado' || window.confirm('¿Cancelar este pedido?')) && hacer(() => cambiarEstado(p.id, p.estado, e))}>
                      {BOTON[e]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
