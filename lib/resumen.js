import { consultar } from './db.js';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DESFASE = 300; // Minutos entre UTC y la hora de Bogotá.
const DIA = `DATE_FORMAT(DATE_ADD(creado, INTERVAL TIMESTAMPDIFF(MINUTE, NOW(), UTC_TIMESTAMP()) - ${DESFASE} MINUTE), '%Y-%m-%d')`;

export const fechaBogota = (ms) => new Date(ms - DESFASE * 60000).toISOString().slice(0, 10);

// Los últimos 7 días, de más antiguo a hoy, con cero en los que no hubo pedidos.
export function semana(filas, ahora) {
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = fechaBogota(ahora - (6 - i) * 86400000);
    const f = filas.find((x) => x.dia === fecha);
    return { fecha, dia: DIAS[new Date(fecha).getUTCDay()], pedidos: Number(f?.pedidos || 0), cobrados: Number(f?.cobrados || 0), ventas: Number(f?.ventas || 0) };
  });
}

export function cambio(hoy, ayer) {
  if (!ayer) return 'Ayer no hubo ventas';
  const p = Math.round(((hoy - ayer) / ayer) * 100);
  return `${p > 0 ? '+' : ''}${p} % vs. ayer`;
}

export async function cargarResumen() {
  const filas = await consultar(
    `SELECT ${DIA} AS dia, SUM(estado <> 'cancelado') AS pedidos, SUM(estado = 'cobrado') AS cobrados, SUM(IF(estado = 'cobrado', total, 0)) AS ventas
     FROM pedidos WHERE creado > DATE_SUB(NOW(), INTERVAL 8 DAY) GROUP BY dia`,
  );
  const [t] = await consultar(
    `SELECT (SELECT COUNT(*) FROM pedidos WHERE estado IN ('nuevo', 'preparacion', 'entregado')) AS en_curso,
       (SELECT COUNT(*) FROM mesas WHERE activa = 1) AS mesas,
       (SELECT COUNT(DISTINCT m.id) FROM mesas m JOIN pedidos p ON p.mesa_id = m.id AND p.estado IN ('nuevo', 'preparacion', 'entregado') WHERE m.activa = 1) AS ocupadas`,
  );
  const mejores = await consultar(
    `SELECT l.id, l.nombre, SUM(p.total) AS ventas FROM pedidos p JOIN locales l ON l.id = p.local_id
     WHERE p.estado = 'cobrado' AND p.creado > DATE_SUB(NOW(), INTERVAL 7 DAY) GROUP BY l.id, l.nombre ORDER BY SUM(p.total) DESC LIMIT 4`,
  );
  const locales = await consultar('SELECT id, nombre, estado FROM locales ORDER BY id DESC LIMIT 12');
  const pedidos = await consultar(
    `SELECT p.id, l.nombre AS local, m.nombre AS mesa, p.total, p.estado FROM pedidos p
     JOIN locales l ON l.id = p.local_id JOIN mesas m ON m.id = p.mesa_id ORDER BY p.id DESC LIMIT 5`,
  );
  return { dias: semana(filas, Date.now()), enCurso: Number(t.en_curso), mesas: Number(t.mesas), ocupadas: Number(t.ocupadas), mejores: mejores.map((m) => ({ ...m, ventas: Number(m.ventas) })), locales, pedidos };
}
