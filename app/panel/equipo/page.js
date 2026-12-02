import Formulario from '../../formulario.js';
import Navegacion from '../navegacion.js';
import { crearEmpleado } from '../../acciones.js';
import { ROL } from '../../../lib/formato.js';
import { consultar } from '../../../lib/db.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Equipo() {
  const yo = await exigirRol('dueno');
  const equipo = await consultar('SELECT id, nombre, correo, rol FROM usuarios WHERE local_id = ? AND activo = 1', [yo.local_id]);
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>Equipo</h1>
      <p>Plan {yo.plan} ({yo.estado})</p>
      <div className="tabla"><table>
        <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead>
        <tbody>{equipo.map((u) => <tr key={u.id}><td>{u.nombre}</td><td>{u.correo}</td><td>{ROL[u.rol]}</td></tr>)}</tbody>
      </table></div>
      <h2>Agregar usuario</h2>
      <Formulario accion={crearEmpleado} boton="Agregar">
        <label>Nombre<input name="nombre" required /></label>
        <label>Correo<input name="correo" type="email" required /></label>
        <label>Rol<select name="rol"><option value="mozo">Camarero</option><option value="cocina">Cocina</option></select></label>
      </Formulario>
    </main>
  );
}
