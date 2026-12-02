import Link from 'next/link';
import { salir } from '../acciones.js';
import { ROL } from '../../lib/formato.js';

export default function Navegacion({ yo }) {
  return (
    <>
      <nav>
        <Link href="/panel">Pedidos</Link>
        <Link href="/panel/menu">Menú</Link>
        {yo.rol !== 'cocina' && <Link href="/panel/mesas">Mesas</Link>}
        {yo.rol === 'dueno' && <Link href="/panel/equipo">Equipo</Link>}
        <Link href="/clave">Contraseña</Link>
      </nav>
      <div className="fila no-imprimir">
        <span>{yo.local} · {yo.nombre} ({ROL[yo.rol]})</span>
        <form action={salir} style={{ margin: 0 }}><button className="claro">Salir</button></form>
      </div>
    </>
  );
}
