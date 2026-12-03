import Link from 'next/link';
import Tablero from './tablero.js';
import { Cabecera } from '../piezas.js';
import { exigirRol } from '../../lib/sesion.js';

export default async function Panel() {
  const yo = await exigirRol('dueno', 'mozo', 'cocina');
  const cocina = yo.rol === 'cocina';
  return (
    <main className="ancho">
      <Cabecera titulo={cocina ? 'Cocina' : 'Pedidos'} detalle={cocina ? 'Los pedidos llegan solos. Toca Empezar al prepararlo y Listo al terminarlo.' : 'En vivo: se actualiza solo cada 2 segundos.'}>
        {!cocina && <Link className="boton" href="/panel/mesas">+ Tomar pedido</Link>}
      </Cabecera>
      <Tablero rol={yo.rol} />
    </main>
  );
}
