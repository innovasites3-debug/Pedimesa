import { generateVAPIDKeys, sendNotification } from 'web-push';
import { consultar } from './db.js';
import { AVISAN } from './pedidos.js';

// Las claves se crean una sola vez y quedan en la base: no hay que configurarlas a mano.
export async function clavesPush() {
  const leer = () => consultar("SELECT valor FROM ajustes WHERE clave = 'vapid'");
  let [a] = await leer();
  if (!a) {
    await consultar("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('vapid', ?)", [JSON.stringify(generateVAPIDKeys())]);
    [a] = await leer();
  }
  return JSON.parse(a.valor);
}

export async function notificar(localId, mensaje) {
  try {
    const roles = AVISAN[mensaje.tipo];
    const subs = await consultar(
      `SELECT s.huella, s.datos FROM suscripciones s JOIN sesiones x ON x.token = s.sesion JOIN usuarios u ON u.id = x.usuario_id
       WHERE u.local_id = ? AND u.activo = 1 AND x.vence > UTC_TIMESTAMP() AND u.rol IN (${roles.map(() => '?').join(', ')})`,
      [localId, ...roles],
    );
    if (!subs.length) return;
    const { publicKey, privateKey } = await clavesPush();
    const subject = process.env.APP_URL || 'https://mannered-midnightblue-toad-03.hostingersite.com';
    await Promise.all(subs.map(async (s) => {
      try {
        await sendNotification(JSON.parse(s.datos), JSON.stringify(mensaje), {
          TTL: 600, urgency: 'high', timeout: 8000, vapidDetails: { subject, publicKey, privateKey },
        });
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await consultar('DELETE FROM suscripciones WHERE huella = ?', [s.huella]);
        else console.error('Push:', e.statusCode || e.code || e.message);
      }
    }));
  } catch (e) {
    console.error('Push:', e.code || e.message);
  }
}
