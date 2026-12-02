import Link from 'next/link';
import { notFound } from 'next/navigation';
import Formulario from '../../../formulario.js';
import { Pixeles } from '../../../innova.js';
import Logo from './logo.js';
import { guardarColores, guardarFunciones } from '../../../acciones-admin.js';
import { consultar } from '../../../../lib/db.js';
import { ROL } from '../../../../lib/formato.js';
import { cargarFunciones, cargarMarca } from '../../../../lib/local.js';
import { COLORES, FUNCIONES } from '../../../../lib/marca.js';
import { exigirRol } from '../../../../lib/sesion.js';

const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' }) : '–');

export default async function FichaLocal({ params }) {
  await exigirRol('superadmin');
  const id = Number((await params).id) || 0;
  const [l] = await consultar(
    `SELECT l.id, l.nombre, l.estado, l.creado, l.prueba_hasta, p.nombre AS plan, p.max_mesas, p.max_usuarios,
       (SELECT COUNT(*) FROM mesas m WHERE m.local_id = l.id AND m.activa = 1) AS mesas,
       (SELECT COUNT(*) FROM productos x WHERE x.local_id = l.id AND x.activo = 1) AS productos,
       (SELECT COUNT(*) FROM pedidos o WHERE o.local_id = l.id AND o.creado > DATE_SUB(NOW(), INTERVAL 30 DAY)) AS pedidos
     FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?`,
    [id],
  );
  if (!l) notFound();
  const usuarios = await consultar('SELECT id, nombre, correo, rol FROM usuarios WHERE local_id = ? AND activo = 1 ORDER BY id', [id]);
  const marca = await cargarMarca(id);
  const funciones = await cargarFunciones(id);
  const datos = [
    ['Plan', l.plan], ['Estado', l.estado], ['Creado', fecha(l.creado)], ['Prueba hasta', fecha(l.prueba_hasta)],
    ['Mesas', `${l.mesas} ${l.max_mesas === null ? '(sin límite)' : `de ${l.max_mesas}`}`],
    ['Usuarios', `${usuarios.length} ${l.max_usuarios === null ? '(sin límite)' : `de ${l.max_usuarios}`}`],
    ['Productos', l.productos], ['Pedidos en 30 días', l.pedidos],
  ];
  return (
    <main className="ancho">
      <p><Link href="/admin/locales">← Locales</Link></p>
      <Pixeles />
      <h1>{l.nombre}</h1>
      <div className="columnas">{datos.map(([n, v]) => <div className="tarjeta" key={n}><small>{n}</small><p><strong>{v}</strong></p></div>)}</div>
      <div className="columnas">
        <section className="tarjeta">
          <h2>Logo</h2>
          <Logo localId={id} logo={marca.logo} />
        </section>
        <section className="tarjeta">
          <h2>Colores</h2>
          <Formulario accion={guardarColores} boton="Guardar colores" key={`${marca.principal}-${marca.lateral}`}>
            <input type="hidden" name="id" value={id} />
            <label>Botones<input name="principal" type="color" defaultValue={marca.principal || COLORES.principal} /></label>
            <label>Menú lateral<input name="lateral" type="color" defaultValue={marca.lateral || COLORES.lateral} /></label>
          </Formulario>
        </section>
        <section className="tarjeta">
          <h2>Funciones</h2>
          <Formulario accion={guardarFunciones} boton="Guardar funciones" key={funciones.join()}>
            <input type="hidden" name="id" value={id} />
            {Object.entries(FUNCIONES).map(([f, nombre]) => (
              <label className="marcar" key={f}><input type="checkbox" name={f} defaultChecked={funciones.includes(f)} />{nombre}</label>
            ))}
          </Formulario>
        </section>
      </div>
      <section className="tarjeta">
      <h2>Equipo</h2>
      <div className="tabla"><table>
        <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead>
        <tbody>{usuarios.map((u) => <tr key={u.id}><td>{u.nombre}</td><td>{u.correo}</td><td>{ROL[u.rol]}</td></tr>)}</tbody>
      </table></div>
      </section>
    </main>
  );
}
