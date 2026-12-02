import Formulario from '../formulario.js';
import { instalar } from '../acciones.js';

export default function Instalar() {
  return (
    <main>
      <h1>Crear el primer administrador</h1>
      <Formulario accion={instalar} boton="Crear">
        <label>Código de instalación<input name="token" type="password" autoComplete="off" required /></label>
        <label>Nombre<input name="nombre" required /></label>
        <label>Correo<input name="correo" type="email" required /></label>
        <label>Contraseña (12 caracteres o más)<input name="clave" type="password" minLength={12} autoComplete="new-password" required /></label>
      </Formulario>
    </main>
  );
}
