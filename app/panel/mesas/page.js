import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import Formulario from '../../formulario.js';
import Navegacion from '../navegacion.js';
import { elegirMesas } from '../../acciones-local.js';
import { consultar } from '../../../lib/db.js';
import { MAX_MESAS } from '../../../lib/mesas.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Mesas() {
  const yo = await exigirRol('dueno', 'mozo');
  const mesas = await consultar('SELECT id, nombre, token FROM mesas WHERE local_id = ? AND activa = 1 ORDER BY id', [yo.local_id]);
  const [{ max_mesas: tope }] = await consultar('SELECT p.max_mesas FROM locales l JOIN planes p ON p.codigo = l.plan WHERE l.id = ?', [yo.local_id]);
  const host = (await headers()).get('host');
  const base = process.env.APP_URL || `${host?.startsWith('localhost') ? 'http' : 'https'}://${host}`;
  const lista = await Promise.all(mesas.map(async (m) => ({ ...m, qr: await QRCode.toDataURL(`${base}/m/${m.token}`, { margin: 1, width: 320 }) })));
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>Mesas</h1>
      {yo.rol === 'dueno' && (
        <Formulario accion={elegirMesas} boton="Guardar cantidad" key={lista.length}>
          <label>Cantidad de mesas
            <input name="mesas" type="number" min="1" max={Math.max(tope ?? MAX_MESAS, lista.length)} defaultValue={lista.length || ''} required />
          </label>
          <p className="ayuda">{tope === null ? 'Tu plan no tiene límite de mesas.' : `Tu plan permite hasta ${tope} mesas.`} Cada QR es fijo: si reduces la cantidad, los de las últimas mesas dejan de abrir, y si la aumentas vuelven a funcionar los mismos.</p>
        </Formulario>
      )}
      <div className="columnas">{lista.map((m) => (
        <div className="tarjeta" key={m.id}>
          <h3>{m.nombre}</h3>
          {yo.rol === 'dueno' && <img className="qr" src={m.qr} alt={`Código QR de ${m.nombre}`} />}
          <p className="no-imprimir"><Link className="boton" href={`/panel/mesas/${m.id}`}>Tomar pedido</Link></p>
        </div>
      ))}</div>
      {lista.length === 0 && <p>Todavía no hay mesas.</p>}
    </main>
  );
}
