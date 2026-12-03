import '../vidrio.js';
import './panel.css';
import Marco from '../marco.js';
import Vigilante from './vigilante.js';
import { ROL } from '../../lib/formato.js';
import { cargarFunciones, cargarMarca } from '../../lib/local.js';
import { clavesPush } from '../../lib/notificar.js';
import { usuarioActual } from '../../lib/sesion.js';

export default async function PanelLayout({ children }) {
  const yo = await usuarioActual();
  if (!yo?.local_id || yo.debe_cambiar) return children;
  const [{ publicKey }, marca, funciones] = await Promise.all([clavesPush(), cargarMarca(yo.local_id), cargarFunciones(yo.local_id)]);
  const dueno = yo.rol === 'dueno';
  const enlaces = [
    ['/panel', yo.rol === 'cocina' ? 'Cocina' : 'Pedidos'],
    ['/panel/menu', 'Menú'],
    yo.rol !== 'cocina' && ['/panel/mesas', 'Mesas'],
    dueno && ['/panel/equipo', 'Equipo'],
    dueno && funciones.includes('reportes') && ['/panel/reportes', 'Reportes'],
    ['/clave', 'Contraseña'],
  ].filter(Boolean);
  return (
    <Marco clase="vidrio" titulo={yo.local} detalle={`${yo.nombre} · ${ROL[yo.rol]}`} logo={marca.logo} estilo={marca.estilo} enlaces={enlaces}>
      <Vigilante usuario={yo.id} rol={yo.rol} clavePublica={publicKey}>{children}</Vigilante>
    </Marco>
  );
}
