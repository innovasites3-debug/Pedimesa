import { LogoInnova } from '../innova.js';
import Marco from '../marco.js';
import { usuarioActual } from '../../lib/sesion.js';

export const metadata = { title: 'Pedimesa · InnovaSites', icons: { icon: '/innovasites-icono.svg' } };

export default async function AdminLayout({ children }) {
  const yo = await usuarioActual();
  if (yo?.rol !== 'superadmin') return children;
  return (
    <Marco clase="vidrio innova" cabecera={<LogoInnova />} detalle={`Pedimesa · ${yo.nombre}`} enlaces={[['/admin', 'Resumen'], ['/admin/locales', 'Locales'], ['/admin/locales/nuevo', 'Nuevo local'], ['/admin/informes', 'Informes'], ['/clave', 'Contraseña']]}>
      {children}
    </Marco>
  );
}
