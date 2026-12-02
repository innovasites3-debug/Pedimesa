import Marco from '../marco.js';
import { estiloMarca } from '../../lib/marca.js';
import { usuarioActual } from '../../lib/sesion.js';

export default async function AdminLayout({ children }) {
  const yo = await usuarioActual();
  if (yo?.rol !== 'superadmin') return children;
  return (
    <Marco titulo="Pedimesa" detalle={`${yo.nombre} · Superadmin`} estilo={estiloMarca()} enlaces={[['/admin', 'Locales'], ['/clave', 'Contraseña']]}>
      {children}
    </Marco>
  );
}
