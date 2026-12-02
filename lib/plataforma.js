import { consultar } from './db.js';

// Datos de la plataforma para el superadmin: locales, planes y estados. Nunca ventas ni pedidos de un local.

export const ESTADOS = ['prueba', 'activa', 'pago_pendiente', 'suspendida', 'cancelada'];
export const ATENCION = ['pago_pendiente', 'suspendida'];
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const fechaBogota = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
export const fechaCorta = (d) => (d ? new Date(d).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric' }) : '–');

// Los últimos n meses, del más antiguo al actual, con cero donde no hubo altas.
export function ultimosMeses(filas, n, ahora) {
  const [a, m] = fechaBogota(ahora).split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const t = a * 12 + (m - 1) - (n - 1 - i);
    const mes = `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
    return { mes, nombre: MESES[t % 12], total: Number(filas.find((f) => f.mes === mes)?.total || 0) };
  });
}

// Días que le quedan a la prueba; negativo si ya venció.
export function diasRestantes(hasta, ahora) {
  if (!hasta) return null;
  return Math.ceil((new Date(hasta).getTime() - ahora) / 86400000);
}

export function textoPrueba(dias) {
  if (dias === null) return 'Sin fecha';
  if (dias < 0) return `Venció hace ${-dias} ${-dias === 1 ? 'día' : 'días'}`;
  if (dias === 0) return 'Vence hoy';
  return `Quedan ${dias} ${dias === 1 ? 'día' : 'días'}`;
}

// Escapa los comodines de LIKE para buscar el texto tal cual.
export const patron = (q) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export const limite = (n) => (n === null ? 'Sin límite' : n);

export function csv(filas) {
  const celda = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    const seguro = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // Evita fórmulas al abrirlo en Excel.
    return /[",\n;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
  };
  return filas.map((f) => f.map(celda).join(',')).join('\r\n');
}

const BASE = `SELECT l.id, l.nombre, l.plan, p.nombre AS plan_nombre, l.estado, l.creado, l.prueba_hasta, p.max_mesas, p.max_usuarios,
    (SELECT COUNT(*) FROM mesas m WHERE m.local_id = l.id AND m.activa = 1) AS mesas,
    (SELECT COUNT(*) FROM usuarios u WHERE u.local_id = l.id AND u.activo = 1) AS usuarios,
    (SELECT u.nombre FROM usuarios u WHERE u.local_id = l.id AND u.rol = 'dueno' ORDER BY u.id LIMIT 1) AS dueno,
    (SELECT u.correo FROM usuarios u WHERE u.local_id = l.id AND u.rol = 'dueno' ORDER BY u.id LIMIT 1) AS correo
  FROM locales l JOIN planes p ON p.codigo = l.plan`;

export const cargarPlanes = () => consultar('SELECT codigo, nombre, max_usuarios, max_mesas FROM planes ORDER BY COALESCE(max_usuarios, 9999)');

// Solo se agregan los filtros usados: comparar dos textos del cliente choca con la intercalación de MySQL.
export function filtroLocales({ q = '', estado = '', plan = '' } = {}) {
  const partes = [], valores = [];
  if (estado) partes.push('l.estado = ?') && valores.push(estado);
  if (plan) partes.push('l.plan = ?') && valores.push(plan);
  if (q) partes.push('l.nombre LIKE ?') && valores.push(patron(q));
  return { donde: partes.length ? ` WHERE ${partes.join(' AND ')}` : '', valores };
}

export function buscarLocales(filtro) {
  const { donde, valores } = filtroLocales(filtro);
  return consultar(`${BASE}${donde} ORDER BY l.id DESC LIMIT 500`, valores);
}

export async function cargarPlataforma() {
  const locales = await consultar(`${BASE} ORDER BY l.id DESC`);
  const altas = await consultar(
    "SELECT DATE_FORMAT(creado, '%Y-%m') AS mes, COUNT(*) AS total FROM locales WHERE creado > DATE_SUB(NOW(), INTERVAL 13 MONTH) GROUP BY mes",
  );
  const planes = await cargarPlanes();
  const ahora = Date.now();
  const cuenta = (f) => locales.filter(f).length;
  const pruebas = locales
    .filter((l) => l.estado === 'prueba')
    .map((l) => ({ ...l, dias: diasRestantes(l.prueba_hasta, ahora) }))
    .sort((a, b) => (a.dias ?? 9999) - (b.dias ?? 9999));
  return {
    ahora,
    locales,
    planes: planes.map((p) => ({ ...p, total: cuenta((l) => l.plan === p.codigo), activos: cuenta((l) => l.plan === p.codigo && l.estado === 'activa') })),
    estados: ESTADOS.map((e) => ({ estado: e, total: cuenta((l) => l.estado === e) })),
    altas: (n) => ultimosMeses(altas, n, ahora),
    pruebas,
    vencidas: pruebas.filter((l) => l.dias !== null && l.dias < 0),
    atencion: locales.filter((l) => ATENCION.includes(l.estado)),
  };
}
