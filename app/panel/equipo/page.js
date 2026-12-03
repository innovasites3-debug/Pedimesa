import Formulario from '../../formulario.js';
import { Cabecera } from '../../piezas.js';
import { crearEmpleado } from '../../acciones.js';
import { ROL } from '../../../lib/formato.js';
import { consultar } from '../../../lib/db.js';
import { exigirRol } from '../../../lib/sesion.js';

const FUNCION = { dueno: 'Administra el local', mozo: 'Toma pedidos y atiende mesas', cocina: 'Prepara los pedidos' };

export default async function Equipo() {
  const yo = await exigirRol('dueno');
  const equipo = await consultar("SELECT id, nombre, correo, rol FROM usuarios WHERE local_id = ? AND activo = 1 ORDER BY rol = 'dueno' DESC, id", [yo.local_id]);
  const [{ nombre: plan, max_usuarios: tope }] = await consultar('SELECT p.nombre, p.max_usuarios FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?', [yo.local_id]);
  const lleno = tope !== null && equipo.length >= tope;
  return (
    <main className="ancho">
      <Cabecera titulo="Equipo" detalle={`Plan ${plan}: ${equipo.length} ${tope === null ? 'personas (sin límite)' : `de ${tope} personas`}.`} />
      <div className="personas">
        {equipo.map((u) => (
          <article className="tarjeta persona" key={u.id}>
            <span className="inicial" aria-hidden="true">{u.nombre[0]}</span>
            <div>
              <h3>{u.nombre}{u.id === yo.id && <small className="minus"> (tú)</small>}</h3>
              <p className="ayuda">{u.correo}</p>
              <p><span className={`insignia ${u.rol === 'dueno' ? 'marca' : ''}`}>{ROL[u.rol]}</span> <span className="ayuda">{FUNCION[u.rol]}</span></p>
            </div>
          </article>
        ))}
      </div>
      <section className="tarjeta agregar-persona">
        <h2>Agregar persona</h2>
        {lleno ? <p className="ayuda">Tu plan ya no permite más personas. Escríbenos para cambiar de plan.</p> : (
          <Formulario accion={crearEmpleado} boton="Agregar al equipo">
            <div className="planes" role="radiogroup" aria-label="Rol">
              <label className="plan"><input type="radio" name="rol" value="mozo" defaultChecked /><strong>Camarero</strong><span>{FUNCION.mozo}</span></label>
              <label className="plan"><input type="radio" name="rol" value="cocina" /><strong>Cocina</strong><span>{FUNCION.cocina}</span></label>
            </div>
            <label>Nombre<input name="nombre" maxLength={120} required /></label>
            <label>Correo<input name="correo" type="email" maxLength={190} required /></label>
            <p className="ayuda">Recibirá una contraseña temporal que debe cambiar al entrar.</p>
          </Formulario>
        )}
      </section>
    </main>
  );
}
