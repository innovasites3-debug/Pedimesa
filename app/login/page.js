import Formulario from '../formulario.js';
import { entrar } from '../acciones.js';

export default function Login() {
  return (
    <main>
      <h1>Iniciar sesión</h1>
      <Formulario accion={entrar} boton="Entrar">
        <label>Correo<input name="correo" type="email" autoComplete="username" required /></label>
        <label>Contraseña<input name="clave" type="password" autoComplete="current-password" required /></label>
      </Formulario>
    </main>
  );
}
