import Link from 'next/link';
import { Pixeles } from '../innova.js';
import { dinero, ESTADO, ESTADO_LOCAL } from '../../lib/formato.js';
import { cambio } from '../../lib/resumen.js';

const corto = (v) => `$${v.toLocaleString('es-CO', { notation: 'compact', maximumFractionDigits: 1 })}`;
const largo = (v, max) => (max ? (v / max) * 100 : 0);
const promedio = (t) => (t.cobrados ? Math.round(t.ventas / t.cobrados) : 0);

export default function Resumen({ dias, enCurso, mesas, ocupadas, mejores, locales, pedidos }) {
  const hoy = dias[6];
  const total = dias.reduce((s, d) => ({ ventas: s.ventas + d.ventas, cobrados: s.cobrados + d.cobrados }), { ventas: 0, cobrados: 0 });
  const maximo = Math.max(...dias.map((d) => d.ventas));
  const cifras = [
    ['Ventas de hoy', dinero(hoy.ventas), cambio(hoy.ventas, dias[5].ventas)],
    ['Pedidos de hoy', hoy.pedidos, `${enCurso} en curso`],
    ['Ticket medio', hoy.cobrados ? dinero(promedio(hoy)) : '–', `${dinero(promedio(total))} en la semana`],
    ['Mesas ocupadas', `${ocupadas} / ${mesas}`, `${Math.round(largo(ocupadas, mesas))} % de ocupación`],
  ];
  return (
    <main className="ancho">
      <Pixeles />
      <h1>Resumen de <em>hoy</em></h1>
      <p className="ayuda">Todos los locales. Las ventas cuentan pedidos cobrados.</p>
      <div className="resumen">
        {cifras.map(([n, v, d]) => <div className="tarjeta" key={n}><small>{n}</small><p className="cifra">{v}</p><p className="ayuda">{d}</p></div>)}
        <section className="tarjeta ventas">
          <h2>Ventas de la semana</h2>
          <ol className="barras">{dias.map((d) => (
            <li key={d.fecha} title={`${d.dia}: ${dinero(d.ventas)}, ${d.pedidos} pedidos`}>
              <span>{d.ventas > 0 && corto(d.ventas)}</span>
              <div><i style={{ height: `${largo(d.ventas, maximo)}%` }} /></div>
              <span>{d.dia}</span>
            </li>
          ))}</ol>
        </section>
        <section className="tarjeta mejores">
          <h2>Locales con más ventas</h2>
          {mejores.length === 0 && <p className="ayuda">Sin ventas en los últimos 7 días.</p>}
          {mejores.map((m) => (
            <div key={m.id}>
              <p className="fila"><Link href={`/admin/locales/${m.id}`}>{m.nombre}</Link><span>{dinero(m.ventas)}</span></p>
              <div className="medida"><i style={{ width: `${largo(m.ventas, mejores[0].ventas)}%` }} /></div>
            </div>
          ))}
        </section>
        <section className="tarjeta locales">
          <h2>Locales</h2>
          {locales.length === 0 && <p className="ayuda">Todavía no hay locales.</p>}
          <div className="fichas">{locales.map((l) => (
            <Link className={l.estado} href={`/admin/locales/${l.id}`} key={l.id}><strong>{l.nombre}</strong><span>{ESTADO_LOCAL[l.estado]}</span></Link>
          ))}</div>
          <p><Link href="/admin/locales">Ver todos</Link></p>
        </section>
        <section className="tarjeta ultimos">
          <h2>Últimos pedidos</h2>
          {pedidos.length === 0 ? <p className="ayuda">Todavía no hay pedidos.</p> : (
            <div className="tabla"><table>
              <thead><tr><th>Pedido</th><th>Origen</th><th>Total</th><th>Estado</th></tr></thead>
              <tbody>{pedidos.map((p) => <tr key={p.id}><td>#{p.id}</td><td>{p.local} · {p.mesa}</td><td>{dinero(p.total)}</td><td>{ESTADO[p.estado]}</td></tr>)}</tbody>
            </table></div>
          )}
        </section>
      </div>
    </main>
  );
}
