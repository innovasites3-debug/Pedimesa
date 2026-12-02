import Navegacion from './navegacion.js';
import Tablero from './tablero.js';
import { exigirRol } from '../../lib/sesion.js';

export default async function Panel() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  return (
    <main className="ancho">
      <Navegacion yo={yo} />
      <h1>Pedidos</h1>
      <Tablero rol={yo.rol} />
    </main>
  );
}
