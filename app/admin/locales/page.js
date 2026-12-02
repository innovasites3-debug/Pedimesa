import Formulario from '../../formulario.js';
import Link from 'next/link';
import Refrescar from '../refrescar.js';
import { Pixeles } from '../../innova.js';
import { cambiarLocal, crearLocal } from '../../acciones.js';
import { consultar } from '../../../lib/db.js';
import { exigirRol } from '../../../lib/sesion.js';

const ESTADOS = ['prueba', 'activa', 'pago_pendiente', 'suspendida', 'cancelada'];

export default async function Admin() {
  await exigirRol('superadmin');
  const planes = await consultar('SELECT codigo, nombre FROM planes ORDER BY COALESCE(max_usuarios, 9999)');
  const locales = await consultar(`SELECT l.id, l.nombre, l.plan, l.estado, p.max_mesas, (SELECT COUNT(*) FROM mesas m WHERE m.local_id = l.id AND m.activa = 1) AS mesas
     FROM locales l JOIN planes p ON p.codigo = l.plan ORDER BY l.id DESC`);
  const opciones = planes.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>);
  return (
    <main className="ancho">
      <Refrescar />
      <Pixeles />
      <h1>Tus <em>locales</em></h1>
      <div className="tarjeta tabla"><table>
        <thead><tr><th>Local</th><th>Mesas</th><th>Plan y estado</th></tr></thead>
        <tbody>{locales.map((l) => (
          <tr key={l.id}>
            <td><Link href={`/admin/locales/${l.id}`}>{l.nombre}</Link></td>
            <td>{l.mesas} {l.max_mesas === null ? '(sin límite)' : `de ${l.max_mesas}`}</td>
            <td><Formulario accion={cambiarLocal} boton="Guardar" key={`${l.plan}-${l.estado}`}>
              <input type="hidden" name="id" value={l.id} />
              <select name="plan" aria-label="Plan" defaultValue={l.plan}>{opciones}</select>
              <select name="estado" aria-label="Estado" defaultValue={l.estado}>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select>
            </Formulario></td>
          </tr>
        ))}</tbody>
      </table></div>
      <section className="tarjeta">
      <h2>Nuevo local</h2>
      <Formulario accion={crearLocal} boton="Crear local">
        <label>Nombre del local<input name="local" required /></label>
        <label>Plan<select name="plan">{opciones}</select></label>
        <label>Cantidad de mesas (opcional: si lo dejas vacío, la elige el dueño)<input name="mesas" type="number" min="0" max="300" /></label>
        <label>Nombre del dueño<input name="nombre" required /></label>
        <label>Correo del dueño<input name="correo" type="email" required /></label>
      </Formulario>
      </section>
    </main>
  );
}
