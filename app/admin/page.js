import Link from 'next/link';
import Refrescar from './refrescar.js';
import { Barras, BotonNuevo, Cabecera, Cifra, Insignia, ListaPruebas, Medidas } from './piezas.js';
import { cargarPlataforma, fechaCorta } from '../../lib/plataforma.js';
import { exigirRol } from '../../lib/sesion.js';

export default async function Admin() {
  await exigirRol('superadmin');
  const d = await cargarPlataforma();
  const total = (e) => d.estados.find((x) => x.estado === e).total;
  const pronto = d.pruebas.filter((l) => l.dias !== null && l.dias >= 0 && l.dias <= 7).length;
  return (
    <main className="ancho">
      <Refrescar />
      <Cabecera titulo="Resumen de" resalte="la plataforma" detalle="Locales, planes y membresías de Pedimesa.">
        <BotonNuevo />
      </Cabecera>
      <div className="rejilla">
        <Cifra nombre="Locales" valor={d.locales.length} detalle={`${total('cancelada')} cancelados`} href="/admin/locales" />
        <Cifra nombre="Activos" valor={total('activa')} href="/admin/locales?estado=activa" />
        <Cifra nombre="En prueba" valor={total('prueba')} detalle={`${pronto} vencen en 7 días · ${d.vencidas.length} ${d.vencidas.length === 1 ? "vencida" : "vencidas"}`} href="/admin/locales?estado=prueba" />
        <Cifra nombre="Requieren atención" valor={d.atencion.length} detalle="Pago pendiente o suspendidos" href="/admin/informes" />
        <section className="tarjeta ancha-8">
          <h2>Altas de locales</h2>
          <p className="ayuda">Últimos 6 meses</p>
          <Barras datos={d.altas(6).map((m) => ({ clave: m.mes, nombre: m.nombre, total: m.total }))} unidad="locales" />
        </section>
        <section className="tarjeta ancha-4">
          <h2>Locales por plan</h2>
          <Medidas datos={d.planes.map((p) => ({ clave: p.codigo, nombre: p.nombre, total: p.total, href: `/admin/locales?plan=${p.codigo}` }))} />
        </section>
        <section className="tarjeta ancha-5">
          <h2>Pruebas por vencer</h2>
          <ListaPruebas pruebas={d.pruebas.slice(0, 6)} vacio="No hay locales en prueba." />
        </section>
        <section className="tarjeta ancha-7">
          <h2>Últimos locales creados</h2>
          {d.locales.length === 0 ? <p className="ayuda">Todavía no hay locales. <Link href="/admin/locales/nuevo">Crea el primero</Link>.</p> : (
            <div className="tabla"><table>
              <thead><tr><th>Local</th><th>Plan</th><th>Estado</th><th>Creado</th></tr></thead>
              <tbody>{d.locales.slice(0, 5).map((l) => (
                <tr key={l.id}><td><Link href={`/admin/locales/${l.id}`}>{l.nombre}</Link></td><td>{l.plan_nombre}</td><td><Insignia estado={l.estado} /></td><td>{fechaCorta(l.creado)}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
      </div>
    </main>
  );
}
