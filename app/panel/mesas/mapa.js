'use client';

import Link from 'next/link';
import { usePanel } from '../vigilante.js';
import { dinero } from '../../../lib/formato.js';

const ETAPA = { nuevo: 'Pedido nuevo', preparacion: 'En cocina', entregado: 'Por cobrar' };
const ORDEN = ['nuevo', 'preparacion', 'entregado'];

// Estado de cada mesa con los pedidos abiertos y los avisos que llegan en vivo.
export default function Mapa({ mesas }) {
  const { datos } = usePanel();
  const estado = (m) => {
    const pedidos = datos?.pedidos.filter((p) => p.mesa_id === m.id) || [];
    const aviso = datos?.avisos.find((a) => a.mesa_id === m.id);
    const etapa = ORDEN.find((e) => pedidos.some((p) => p.estado === e));
    return { pedidos, aviso, etapa, total: pedidos.reduce((s, p) => s + Number(p.total), 0) };
  };
  const lista = mesas.map((m) => ({ ...m, ...estado(m) }));
  const ocupadas = lista.filter((m) => m.pedidos.length).length;
  const avisos = lista.filter((m) => m.aviso).length;
  return (
    <>
      <p className="chips resumen-mesas">
        <span className="insignia">{mesas.length - ocupadas} libres</span>
        <span className="insignia marca">{ocupadas} con pedido</span>
        {avisos > 0 && <span className="insignia alerta">{avisos} llamando</span>}
      </p>
      <div className="mapa">
        {lista.map((m) => (
          <Link key={m.id} href={`/panel/mesas/${m.id}`} className={`mesa ${m.aviso ? 'llama' : m.pedidos.length ? 'ocupada' : 'libre'}`}>
            <strong>{m.nombre.replace(/^Mesa /, 'M')}</strong>
            <span>{m.aviso ? (m.aviso.tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama') : m.etapa ? ETAPA[m.etapa] : 'Libre'}</span>
            {m.total > 0 && <small>{dinero(m.total)}</small>}
          </Link>
        ))}
      </div>
    </>
  );
}
