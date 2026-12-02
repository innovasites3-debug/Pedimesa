'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { atenderAviso, cambiarEstado } from '../acciones-local.js';
import { textoFallo } from '../fallo.js';
import { opciones } from '../../lib/pedidos.js';
import { dinero, ESTADO } from '../../lib/formato.js';

const BOTON = { preparacion: 'Preparar', entregado: 'Entregar', cobrado: 'Cobrar', cancelado: 'Cancelar' };

export default function Tablero({ rol }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [sonido, setSonido] = useState(false);
  const audio = useRef(null);
  const vistos = useRef(null);

  const sonar = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.frequency.value = 880;
    o.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
  }, []);

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/panel', { cache: 'no-store' });
      if (r.status === 401) return window.location.assign('/login');
      if (!r.ok) throw new Error();
      const d = await r.json();
      const ids = [...d.pedidos.filter((p) => p.estado === 'nuevo').map((p) => `p${p.id}`), ...d.avisos.map((a) => `a${a.id}`)];
      if (vistos.current && ids.some((i) => !vistos.current.has(i))) sonar();
      vistos.current = new Set([...(vistos.current || []), ...ids]);
      setDatos(d);
      setError('');
    } catch {
      setError('Sin conexión. Reintentando…');
    }
  }, [sonar]);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 4000);
    return () => clearInterval(t);
  }, [cargar]);

  async function hacer(accion) {
    try {
      const r = await accion();
      await cargar();
      if (r?.error) setError(r.error);
    } catch (e) {
      setError(textoFallo(e, 'No se pudo completar. Inténtalo de nuevo.'));
    }
  }

  function activarSonido() {
    audio.current = new AudioContext();
    setSonido(true);
    sonar();
  }

  if (!datos) return <p>{error || 'Cargando…'}</p>;
  return (
    <>
      {!sonido && <button className="claro" onClick={activarSonido}>Activar sonido</button>}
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
