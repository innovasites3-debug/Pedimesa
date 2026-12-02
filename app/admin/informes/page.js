import Link from 'next/link';
import { Barras, Cabecera, Insignia, ListaPruebas, Medidas } from '../piezas.js';
import { ESTADO_LOCAL } from '../../../lib/formato.js';
import { cargarPlataforma, limite } from '../../../lib/plataforma.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Informes() {
  await exigirRol('superadmin');
  const d = await cargarPlataforma();
  const altas = d.altas(12);
  return (
    <main className="ancho">
      <Cabecera titulo="Informes de" resalte="la plataforma" detalle="Crecimiento, planes y membresías. No incluye ventas de los locales.">
        <a className="boton claro" href="/admin/informes/locales.csv">Descargar locales (CSV)</a>
      </Cabecera>
      <div className="rejilla">
        <section className="tarjeta ancha-12">
          <h2>Altas por mes</h2>
          <p className="ayuda">{altas.reduce((s, m) => s + m.total, 0)} locales nuevos en los últimos 12 meses</p>
          <Barras datos={altas.map((m) => ({ clave: m.mes, nombre: m.nombre, total: m.total }))} unidad="locales" />
        </section>
        <section className="tarjeta ancha-7">
          <h2>Planes</h2>
          <div className="tabla"><table>
            <thead><tr><th>Plan</th><th>Usuarios</th><th>Mesas</th><th>Locales</th><th>Activos</th></tr></thead>
            <tbody>{d.planes.map((p) => (
              <tr key={p.codigo}><td><Link href={`/admin/locales?plan=${p.codigo}`}>{p.nombre}</Link></td><td>{limite(p.max_usuarios)}</td><td>{limite(p.max_mesas)}</td><td>{p.total}</td><td>{p.activos}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
        <section className="tarjeta ancha-5">
          <h2>Locales por estado</h2>
          <Medidas datos={d.estados.map((e) => ({ clave: e.estado, nombre: ESTADO_LOCAL[e.estado], total: e.total, href: `/admin/locales?estado=${e.estado}` }))} />
        </section>
        <section className="tarjeta ancha-6">
          <h2>Requieren atención</h2>
          {d.atencion.length === 0 ? <p className="ayuda">Ningún local con pago pendiente o suspendido.</p> : (
            <ul className="lista">{d.atencion.map((l) => <li key={l.id}><Link href={`/admin/locales/${l.id}`}>{l.nombre}</Link><Insignia estado={l.estado} /></li>)}</ul>
          )}
        </section>
        <section className="tarjeta ancha-6">
          <h2>Pruebas vencidas</h2>
          <p className="ayuda">Siguen en prueba después de la fecha. Pásalas a activo o a pago pendiente.</p>
          <ListaPruebas pruebas={d.vencidas} vacio="Ninguna prueba vencida." />
        </section>
      </div>
    </main>
  );
}
