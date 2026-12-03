import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import Imprimir from './imprimir.js';
import { Cabecera } from '../../../piezas.js';
import { consultar } from '../../../../lib/db.js';
import { exigirRol } from '../../../../lib/sesion.js';

export default async function CodigosQR() {
  const yo = await exigirRol('dueno');
  const mesas = await consultar('SELECT id, nombre, token FROM mesas WHERE local_id = ? AND activa = 1 ORDER BY id', [yo.local_id]);
  const host = (await headers()).get('host');
  const base = process.env.APP_URL || `${host?.startsWith('localhost') ? 'http' : 'https'}://${host}`;
  const lista = await Promise.all(mesas.map(async (m) => ({ ...m, qr: await QRCode.toDataURL(`${base}/m/${m.token}`, { margin: 1, width: 320 }) })));
  return (
    <main className="ancho">
      <p className="no-imprimir"><Link href="/panel/mesas">← Mesas</Link></p>
      <Cabecera titulo="Códigos QR" detalle="Cada mesa tiene su código fijo: el comensal lo escanea y ve la carta.">
        <Imprimir />
      </Cabecera>
      <div className="codigos">{lista.map((m) => (
        <figure className="tarjeta codigo" key={m.id}>
          <img src={m.qr} alt={`Código QR de ${m.nombre}`} />
          <figcaption><strong>{m.nombre}</strong><small>{yo.local}</small></figcaption>
        </figure>
      ))}</div>
    </main>
  );
}
