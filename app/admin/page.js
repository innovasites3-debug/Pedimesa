import Refrescar from './refrescar.js';
import Resumen from './resumen.js';
import { cargarResumen } from '../../lib/resumen.js';
import { exigirRol } from '../../lib/sesion.js';

export default async function Admin() {
  await exigirRol('superadmin');
  return <><Refrescar /><Resumen {...await cargarResumen()} /></>;
}
