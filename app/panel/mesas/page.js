import Link from 'next/link';
import Formulario from '../../formulario.js';
import Mapa from './mapa.js';
import { Cabecera } from '../../piezas.js';
import { elegirMesas } from '../../acciones-local.js';
import { consultar } from '../../../lib/db.js';
import { MAX_MESAS } from '../../../lib/mesas.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Mesas() {
  const yo = await exigirRol('dueno', 'mozo');
  const mesas = await consultar('SELECT id, nombre FROM mesas WHERE local_id = ? AND activa = 1 ORDER BY id', [yo.local_id]);
  const [{ max_mesas: tope }] = await consultar('SELECT p.max_mesas FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?', [yo.local_id]);
  const dueno = yo.rol === 'dueno';
  return (
    <main className="ancho">
      <Cabecera titulo="Mesas" detalle="Toca una mesa para tomarle el pedido.">
        {dueno && mesas.length > 0 && <Link className="boton claro" href="/panel/mesas/qr">Códigos QR</Link>}
      </Cabecera>
      {mesas.length === 0 ? (
        <p className="tarjeta vacio"><strong>Todavía no hay mesas</strong>{dueno ? 'Escribe abajo cuántas tiene el local.' : 'El dueño del local debe crearlas.'}</p>
      ) : <Mapa mesas={mesas.map((m) => ({ ...m }))} />}
      {dueno && (
        <section className="tarjeta ajuste-mesas">
          <h2>Cantidad de mesas</h2>
          <Formulario accion={elegirMesas} boton="Guardar cantidad" key={mesas.length}>
            <label>Mesas del local
              <input name="mesas" type="number" min="1" max={Math.max(tope ?? MAX_MESAS, mesas.length)} defaultValue={mesas.length || ''} required />
            </label>
            <p className="ayuda">{tope === null ? 'Tu plan no tiene límite de mesas.' : `Tu plan permite hasta ${tope} mesas.`} Cada QR es fijo: si reduces la cantidad, los de las últimas mesas dejan de abrir, y si la aumentas vuelven a funcionar los mismos.</p>
          </Formulario>
        </section>
      )}
    </main>
  );
}
