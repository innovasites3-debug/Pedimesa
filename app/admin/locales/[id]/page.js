import Link from 'next/link';
import { notFound } from 'next/navigation';
import Formulario from '../../../formulario.js';
import Logo from './logo.js';
import { Cabecera, Insignia } from '../../piezas.js';
import { cambiarLocal } from '../../../acciones.js';
import { guardarColores, guardarFunciones } from '../../../acciones-admin.js';
import { consultar } from '../../../../lib/db.js';
import { ESTADO_LOCAL, ROL } from '../../../../lib/formato.js';
import { cargarFunciones, cargarMarca } from '../../../../lib/local.js';
import { COLORES, FUNCIONES } from '../../../../lib/marca.js';
import { cargarPlanes, diasRestantes, ESTADOS, fechaBogota, fechaCorta, textoPrueba } from '../../../../lib/plataforma.js';
import { exigirRol } from '../../../../lib/sesion.js';

const uso = (n, max) => (max === null ? `${n} (sin límite)` : `${n} de ${max}`);

export default async function FichaLocal({ params }) {
  await exigirRol('superadmin');
  const id = Number((await params).id) || 0;
  const [l] = await consultar(
    `SELECT l.id, l.nombre, l.plan, l.estado, l.creado, l.prueba_hasta, p.nombre AS plan_nombre, p.max_mesas, p.max_usuarios,
       (SELECT COUNT(*) FROM mesas m WHERE m.local_id = l.id AND m.activa = 1) AS mesas
     FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?`,
    [id],
  );
  if (!l) notFound();
  const usuarios = await consultar('SELECT id, nombre, correo, rol FROM usuarios WHERE local_id = ? AND activo = 1 ORDER BY id', [id]);
  const planes = await cargarPlanes();
  const marca = await cargarMarca(id);
  const funciones = await cargarFunciones(id);
  const dueno = usuarios.find((u) => u.rol === 'dueno');
  // La prueba termina a las 23:59:59 de Bogotá del día elegido.
  const fin = l.prueba_hasta ? new Date(l.prueba_hasta).getTime() - 1000 : null;
  const datos = [
    ['Plan', l.plan_nombre],
    ['Creado', fechaCorta(l.creado)],
    ['Prueba', fin ? `Hasta ${fechaCorta(fin)}` : 'Sin fecha', l.estado === 'prueba' && textoPrueba(diasRestantes(l.prueba_hasta, Date.now()))],
    ['Mesas activas', uso(l.mesas, l.max_mesas)],
    ['Usuarios', uso(usuarios.length, l.max_usuarios)],
  ];
  return (
    <main className="ancho">
      <p><Link href="/admin/locales">← Locales</Link></p>
      <Cabecera titulo={l.nombre} detalle={dueno ? `Dueño: ${dueno.nombre} · ${dueno.correo}` : 'Sin dueño asignado'}>
        <Insignia estado={l.estado} />
      </Cabecera>
      <div className="rejilla">{datos.map(([n, v, extra]) => (
        <div className="tarjeta ancha-dato" key={n}><small>{n}</small><p><strong>{v}</strong></p>{extra && <p className="ayuda">{extra}</p>}</div>
      ))}</div>
      <div className="rejilla">
        <section className="tarjeta ancha-6">
          <h2>Membresía</h2>
          <Formulario accion={cambiarLocal} boton="Guardar membresía" key={`${l.plan}-${l.estado}-${fin}`}>
            <input type="hidden" name="id" value={id} />
            <label>Plan<select name="plan" defaultValue={l.plan}>{planes.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}</select></label>
            <label>Estado<select name="estado" defaultValue={l.estado}>{ESTADOS.map((e) => <option key={e} value={e}>{ESTADO_LOCAL[e]}</option>)}</select></label>
            <label>Fin de la prueba<input name="prueba" type="date" defaultValue={fin ? fechaBogota(fin) : ''} /></label>
            <p className="ayuda">Cambiar el plan no toca las mesas del local. Si está suspendido o cancelado, su equipo no puede entrar.</p>
          </Formulario>
        </section>
        <section className="tarjeta ancha-6">
          <h2>Equipo</h2>
          <div className="tabla"><table>
            <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead>
            <tbody>{usuarios.map((u) => <tr key={u.id}><td>{u.nombre}</td><td>{u.correo}</td><td>{ROL[u.rol]}</td></tr>)}</tbody>
          </table></div>
        </section>
        <section className="tarjeta ancha-4">
          <h2>Logo</h2>
          <Logo localId={id} logo={marca.logo} />
        </section>
        <section className="tarjeta ancha-4">
          <h2>Colores</h2>
          <Formulario accion={guardarColores} boton="Guardar colores" key={`${marca.principal}-${marca.lateral}`}>
            <input type="hidden" name="id" value={id} />
            <label>Botones<input name="principal" type="color" defaultValue={marca.principal || COLORES.principal} /></label>
            <label>Menú lateral<input name="lateral" type="color" defaultValue={marca.lateral || COLORES.lateral} /></label>
          </Formulario>
        </section>
        <section className="tarjeta ancha-4">
          <h2>Funciones</h2>
          <Formulario accion={guardarFunciones} boton="Guardar funciones" key={funciones.join()}>
            <input type="hidden" name="id" value={id} />
            {Object.entries(FUNCIONES).map(([f, nombre]) => (
              <label className="marcar" key={f}><input type="checkbox" name={f} defaultChecked={funciones.includes(f)} />{nombre}</label>
            ))}
          </Formulario>
        </section>
      </div>
    </main>
  );
}
