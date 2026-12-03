import { redirect } from 'next/navigation';
import Link from 'next/link';
import '../innova.js';
import '../vidrio.js';
import Formulario from '../formulario.js';
import { temaActual } from '../marco.js';
import { cambiarClave } from '../acciones.js';
import { usuarioActual } from '../../lib/sesion.js';

export default async function Clave() {
  const yo = await usuarioActual();
  if (!yo) redirect('/login');
  return (
    <main className={`zona vidrio ${yo.rol === 'superadmin' ? 'innova' : ''}`} data-tema={await temaActual()}>
      <h1>Cambiar contraseña</h1>
      {Boolean(yo.debe_cambiar) && <p>Tu contraseña es temporal. Elige una nueva para continuar.</p>}
      <Formulario accion={cambiarClave} boton="Guardar">
        <label>Contraseña actual<input name="actual" type="password" autoComplete="current-password" required /></label>
        <label>Nueva (12 caracteres o más)<input name="nueva" type="password" minLength={12} autoComplete="new-password" required /></label>
        <label>Repetir la nueva<input name="repetir" type="password" minLength={12} autoComplete="new-password" required /></label>
      </Formulario>
      {!yo.debe_cambiar && <p><Link href={yo.rol === 'superadmin' ? '/admin' : '/panel'}>Volver al panel</Link></p>}
    </main>
  );
}
