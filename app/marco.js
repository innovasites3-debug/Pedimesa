import { cookies } from 'next/headers';
import Enlaces from './enlaces.js';
import Tema from './tema.js';
import { salir } from './acciones.js';

export async function temaActual() {
  return (await cookies()).get('tema')?.value === 'claro' ? 'claro' : 'oscuro';
}

// Estructura común de los dos paneles: menú lateral y contenido.
export default async function Marco({ titulo, detalle, logo, cabecera, clase, estilo, enlaces, children }) {
  const tema = await temaActual();
  return (
    <div className={`zona marco ${clase || ''}`} data-tema={tema} style={estilo}>
      <aside className="lateral no-imprimir">
        {cabecera}
        <div className="marca">
          {logo && <img src={logo} alt="" />}
          <div>{titulo && <strong>{titulo}</strong>}<small>{detalle}</small></div>
        </div>
        <Enlaces lista={enlaces} />
        <div className="lateral-pie">
          <Tema tema={tema} />
          <form action={salir}><button className="claro">Salir</button></form>
        </div>
      </aside>
      <div className="contenido">{children}</div>
    </div>
  );
}
