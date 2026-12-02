import Vigilante from './vigilante.js';
import { clavesPush } from '../../lib/notificar.js';
import { usuarioActual } from '../../lib/sesion.js';

export default async function PanelLayout({ children }) {
  const yo = await usuarioActual();
  if (!yo?.local_id || yo.debe_cambiar) return children;
  const { publicKey } = await clavesPush();
  return <Vigilante usuario={yo.id} rol={yo.rol} clavePublica={publicKey}>{children}</Vigilante>;
}
