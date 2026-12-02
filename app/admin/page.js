import Formulario from '../formulario.js';
import { cambiarLocal, crearLocal, salir } from '../acciones.js';
import { consultar } from '../../lib/db.js';
import { exigirRol } from '../../lib/sesion.js';

const ESTADOS = ['prueba', 'activa', 'pago_pendiente', 'suspendida', 'cancelada'];

export default async function Admin() {
  await exigirRol('superadmin');
  const planes = await consultar('SELECT codigo, nombre FROM planes ORDER BY COALESCE(max_usuarios, 9999)');
  const locales = await consultar('SELECT id, nombre, plan, estado FROM locales ORDER BY id DESC');
  const opciones = planes.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>);
  return (
    <main>
      <h1>Locales</h1>
      <div className="tabla"><table>
        <thead><tr><th>Local</th><th>Plan y estado</th></tr></thead>
        <tbody>{locales.map((l) => (
          <tr key={l.id}>
            <td>{l.nombre}</td>
            <td><form action={cambiarLocal} key={`${l.plan}-${l.estado}`}>
              <input type="hidden" name="id" value={l.id} />
              <select name="plan" aria-label="Plan" defaultValue={l.plan}>{opciones}</select>
              <select name="estado" aria-label="Estado" defaultValue={l.estado}>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select>
              <button>Guardar</button>
            </form></td>
          </tr>
        ))}</tbody>
      </table></div>
      <h2>Nuevo local</h2>
      <Formulario accion={crearLocal} boton="Crear local">
        <label>Nombre del local<input name="local" required /></label>
        <label>Plan<select name="plan">{opciones}</select></label>
        <label>Nombre del dueño<input name="nombre" required /></label>
        <label>Correo del dueño<input name="correo" type="email" required /></label>
      </Formulario>
      <p><a href="/clave">Cambiar contraseña</a></p>
      <form action={salir}><button>Cerrar sesión</button></form>
    </main>
  );
}
