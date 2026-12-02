import { salir } from '../acciones.js';
import { ROL } from '../../lib/formato.js';

export default function Navegacion({ yo }) {
  return (
    <>
      <nav>
        <a href="/panel">Pedidos</a>
        <a href="/panel/menu">Menú</a>
        {yo.rol !== 'cocina' && <a href="/panel/mesas">Mesas</a>}
        {yo.rol === 'dueno' && <a href="/panel/equipo">Equipo</a>}
        <a href="/clave">Contraseña</a>
      </nav>
      <div className="fila no-imprimir">
        <span>{yo.local} · {yo.nombre} ({ROL[yo.rol]})</span>
        <form action={salir} style={{ margin: 0 }}><button className="claro">Salir</button></form>
      </div>
    </>
  );
}
