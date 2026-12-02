import { redirect } from 'next/navigation';
import Formulario from '../formulario.js';
import { cambiarClave } from '../acciones.js';
import { usuarioActual } from '../../lib/sesion.js';

export default async function Clave() {
  const yo = await usuarioActual();
  if (!yo) redirect('/login');
  return (
    <main>
      <h1>Cambiar contraseña</h1>
      {Boolean(yo.debe_cambiar) && <p>Tu contraseña es temporal. Elige una nueva para continuar.</p>}
      <Formulario accion={cambiarClave} boton="Guardar">
        <label>Contraseña actual<input name="actual" type="password" autoComplete="current-password" required /></label>
        <label>Nueva (12 caracteres o más)<input name="nueva" type="password" minLength={12} autoComplete="new-password" required /></label>
        <label>Repetir la nueva<input name="repetir" type="password" minLength={12} autoComplete="new-password" required /></label>
      </Formulario>
    </main>
  );
}
