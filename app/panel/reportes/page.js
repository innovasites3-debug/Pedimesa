import { notFound } from 'next/navigation';
import { Cabecera, Cifra } from '../../piezas.js';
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
    return { nombre, n: Number(t.n), total: Number(t.total) };
  }));
  const productos = await consultar(
    `SELECT i.nombre, SUM(i.cantidad) AS cantidad, SUM(i.cantidad * i.precio) AS total
     FROM pedido_items i JOIN pedidos p ON p.id = i.pedido_id
     WHERE p.local_id = ? AND p.estado = 'cobrado' AND p.creado > DATE_SUB(NOW(), INTERVAL 30 DAY)
     GROUP BY i.nombre ORDER BY SUM(i.cantidad) DESC LIMIT 5`,
    [yo.local_id],
  );
  const max = Math.max(1, ...productos.map((p) => Number(p.cantidad)));
  return (
    <main className="ancho">
      <Cabecera titulo="Reportes" detalle="Solo cuenta pedidos cobrados." />
      <div className="rejilla">
        {totales.map((t) => (
          <Cifra key={t.nombre} nombre={t.nombre} valor={dinero(t.total)} detalle={t.n ? `${t.n} pedidos · ticket medio ${dinero(Math.round(t.total / t.n))}` : 'Sin ventas'} />
        ))}
        <section className="tarjeta ancha-12">
          <h2>Más vendidos</h2>
          <p className="ayuda">Últimos 30 días, por unidades</p>
          {productos.length === 0 ? <p className="ayuda">Todavía no hay ventas.</p> : productos.map((p) => (
            <div className="medida-fila" key={p.nombre}>
              <p className="fila"><span>{p.nombre}</span><span>{Number(p.cantidad)} · {dinero(p.total)}</span></p>
              <div className="medida"><i style={{ width: `${(Number(p.cantidad) / max) * 100}%` }} /></div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
