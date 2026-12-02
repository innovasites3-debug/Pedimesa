import { Cabecera } from '../../piezas.js';
import NuevoLocal from './nuevo-local.js';
import { cargarPlanes } from '../../../../lib/plataforma.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function Nuevo() {
  await exigirRol('superadmin');
  const planes = await cargarPlanes();
  return (
    <main className="ancho">
      <Cabecera titulo="Nuevo" resalte="local" detalle="Da de alta un restaurante o empresa en Pedimesa." />
      <NuevoLocal planes={planes.map((p) => ({ ...p }))} />
    </main>
  );
}
