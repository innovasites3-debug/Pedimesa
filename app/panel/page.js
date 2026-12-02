import Formulario from '../formulario.js';
import { crearEmpleado, salir } from '../acciones.js';
import { consultar } from '../../lib/db.js';
import { exigirRol } from '../../lib/sesion.js';

export default async function Panel() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  const equipo = yo.rol === 'dueno'
    ? await consultar('SELECT id, nombre, correo, rol FROM usuarios WHERE local_id = ? AND activo = 1', [yo.local_id])
    : [];
  return (
    <main>
      <h1>{yo.local}</h1>
      <p>{yo.nombre} · {yo.rol} · plan {yo.plan} ({yo.estado})</p>
      {yo.rol === 'dueno' && (
        <>
          <h2>Equipo</h2>
          <div className="tabla"><table>
            <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead>
            <tbody>{equipo.map((u) => <tr key={u.id}><td>{u.nombre}</td><td>{u.correo}</td><td>{u.rol}</td></tr>)}</tbody>
          </table></div>
          <h2>Agregar usuario</h2>
          <Formulario accion={crearEmpleado} boton="Agregar">
            <label>Nombre<input name="nombre" required /></label>
            <label>Correo<input name="correo" type="email" required /></label>
            <label>Rol<select name="rol"><option value="mozo">Mozo</option><option value="cocina">Cocina</option></select></label>
          </Formulario>
        </>
      )}
      <form action={salir}><button>Cerrar sesión</button></form>
    </main>
  );
}
