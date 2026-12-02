import { notFound } from 'next/navigation';
import { consultar } from '../../../lib/db.js';
import { dinero } from '../../../lib/formato.js';
import { cargarFunciones } from '../../../lib/local.js';
import { exigirRol } from '../../../lib/sesion.js';

const PERIODOS = [[1, 'Últimas 24 horas'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días']];

export default async function Reportes() {
  const yo = await exigirRol('dueno');
  if (!(await cargarFunciones(yo.local_id)).includes('reportes')) notFound();
  const totales = await Promise.all(PERIODOS.map(async ([dias, nombre]) => {
    const [t] = await consultar(
      `SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS total FROM pedidos
       WHERE local_id = ? AND estado = 'cobrado' AND creado > DATE_SUB(NOW(), INTERVAL ${dias} DAY)`,
      [yo.local_id],
    );
    return { nombre, ...t };
  }));
  const productos = await consultar(
    `SELECT i.nombre, SUM(i.cantidad) AS cantidad, SUM(i.cantidad * i.precio) AS total
     FROM pedido_items i JOIN pedidos p ON p.id = i.pedido_id
     WHERE p.local_id = ? AND p.estado = 'cobrado' AND p.creado > DATE_SUB(NOW(), INTERVAL 30 DAY)
     GROUP BY i.nombre ORDER BY SUM(i.cantidad) DESC LIMIT 5`,
    [yo.local_id],
  );
  return (
    <main className="ancho">
      <h1>Reportes</h1>
      <p className="ayuda">Solo cuenta pedidos cobrados.</p>
      <div className="columnas">{totales.map((t) => (
        <div className="tarjeta" key={t.nombre}>
          <h3>{t.nombre}</h3>
          <p className="cifra">{dinero(t.total)}</p>
          <p>{t.n} pedidos{t.n > 0 && ` · promedio ${dinero(Math.round(t.total / t.n))}`}</p>
        </div>
      ))}</div>
      <h2>Más vendidos en 30 días</h2>
      {productos.length === 0 ? <p>Todavía no hay ventas.</p> : (
        <div className="tabla"><table>
          <thead><tr><th>Producto</th><th>Unidades</th><th>Ventas</th></tr></thead>
          <tbody>{productos.map((p) => <tr key={p.nombre}><td>{p.nombre}</td><td>{Number(p.cantidad)}</td><td>{dinero(p.total)}</td></tr>)}</tbody>
        </table></div>
      )}
    </main>
  );
}
