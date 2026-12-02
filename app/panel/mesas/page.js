import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import Navegacion from '../navegacion.js';
import { consultar } from '../../../lib/db.js';
import { exigirRol } from '../../../lib/sesion.js';

export default async function Mesas() {
  const yo = await exigirRol('dueno', 'mozo');
  const mesas = await consultar('SELECT id, nombre, token FROM mesas WHERE local_id = ? AND activa = 1 ORDER BY id', [yo.local_id]);
  const host = (await headers()).get('host');
  const base = process.env.APP_URL || `${host?.startsWith('localhost') ? 'http' : 'https'}://${host}`;
  const lista = await Promise.all(mesas.map(async (m) => ({ ...m, qr: await QRCode.toDataURL(`${base}/m/${m.token}`, { margin: 1, width: 320 }) })));
  return (
    <main>
      <Navegacion yo={yo} />
      <h1>Mesas</h1>
      <div className="columnas">{lista.map((m) => (
        <div className="tarjeta" key={m.id}>
          <h3>{m.nombre}</h3>
          {yo.rol === 'dueno' && <img className="qr" src={m.qr} alt={`Código QR de ${m.nombre}`} />}
          <p className="no-imprimir"><Link className="boton" href={`/panel/mesas/${m.id}`}>Tomar pedido</Link></p>
        </div>
      ))}</div>
      {lista.length === 0 && <p>Todavía no hay mesas asignadas a este local.</p>}
    </main>
  );
}
