import Link from 'next/link';
import Refrescar from '../refrescar.js';
import { BotonNuevo, Cabecera, Insignia } from '../piezas.js';
import { ESTADO_LOCAL } from '../../../lib/formato.js';
import { buscarLocales, cargarPlanes, diasRestantes, ESTADOS, fechaCorta, textoPrueba } from '../../../lib/plataforma.js';
import { exigirRol } from '../../../lib/sesion.js';

const texto = (v) => (typeof v === 'string' ? v.trim().slice(0, 120) : '');

export default async function Locales({ searchParams }) {
  await exigirRol('superadmin');
  const p = await searchParams;
  const planes = await cargarPlanes();
  const filtro = { q: texto(p.q), estado: ESTADOS.includes(p.estado) ? p.estado : '', plan: planes.some((x) => x.codigo === p.plan) ? p.plan : '' };
  const locales = await buscarLocales(filtro);
  const ahora = Date.now();
  const enlace = (cambio) => {
    const n = new URLSearchParams(Object.entries({ ...filtro, ...cambio }).filter(([, v]) => v));
    return `/admin/locales${n.size ? `?${n}` : ''}`;
  };
  return (
    <main className="ancho">
      <Refrescar />
      <Cabecera titulo="Tus" resalte="locales" detalle={`${locales.length} ${locales.length === 1 ? 'local' : 'locales'}${filtro.q || filtro.estado || filtro.plan ? ' con estos filtros' : ''}.`}>
        <a className="boton claro" href="/admin/informes/locales.csv">Descargar CSV</a>
        <BotonNuevo />
      </Cabecera>
      <section className="tarjeta filtros">
        <form className="buscar" action="/admin/locales">
          {filtro.estado && <input type="hidden" name="estado" value={filtro.estado} />}
          {filtro.plan && <input type="hidden" name="plan" value={filtro.plan} />}
          <input name="q" type="search" placeholder="Buscar por nombre" defaultValue={filtro.q} aria-label="Buscar por nombre" />
          <button>Buscar</button>
        </form>
        <nav className="chips" aria-label="Estado">
          <Link href={enlace({ estado: '' })} aria-current={!filtro.estado ? 'true' : undefined}>Todos</Link>
          {ESTADOS.map((e) => <Link key={e} href={enlace({ estado: e })} aria-current={filtro.estado === e ? 'true' : undefined}>{ESTADO_LOCAL[e]}</Link>)}
        </nav>
        <nav className="chips" aria-label="Plan">
          <Link href={enlace({ plan: '' })} aria-current={!filtro.plan ? 'true' : undefined}>Todos los planes</Link>
          {planes.map((x) => <Link key={x.codigo} href={enlace({ plan: x.codigo })} aria-current={filtro.plan === x.codigo ? 'true' : undefined}>{x.nombre}</Link>)}
        </nav>
      </section>
      <section className="tarjeta tabla">
        {locales.length === 0 ? <p className="ayuda">No hay locales que coincidan.</p> : (
          <table>
            <thead><tr><th>Local</th><th>Dueño</th><th>Plan</th><th>Estado</th><th>Mesas</th><th>Usuarios</th><th>Creado</th><th /></tr></thead>
            <tbody>{locales.map((l) => (
              <tr key={l.id}>
                <td><Link href={`/admin/locales/${l.id}`}><strong>{l.nombre}</strong></Link></td>
                <td>{l.dueno || '–'}<br /><small className="minus">{l.correo}</small></td>
                <td>{l.plan_nombre}</td>
                <td><Insignia estado={l.estado} />{l.estado === 'prueba' && <><br /><small className="minus">{textoPrueba(diasRestantes(l.prueba_hasta, ahora))}</small></>}</td>
                <td>{l.mesas}{l.max_mesas !== null && ` / ${l.max_mesas}`}</td>
                <td>{l.usuarios}{l.max_usuarios !== null && ` / ${l.max_usuarios}`}</td>
                <td>{fechaCorta(l.creado)}</td>
                <td><Link className="boton claro" href={`/admin/locales/${l.id}`}>Gestionar</Link></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </main>
  );
}
