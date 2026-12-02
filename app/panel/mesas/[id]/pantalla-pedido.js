'use client';

import { useRef, useState } from 'react';
import { tomarPedido } from '../../../acciones-local.js';
import { textoFallo } from '../../../fallo.js';
import { dinero } from '../../../../lib/formato.js';

function Producto({ p, opciones, agregar, ocupado }) {
  const [variante, setVariante] = useState(opciones[0]?.id);
  return (
    <div className="tarjeta">
      <div className="fila"><h3>{p.nombre}</h3><strong>{dinero(p.precio)}</strong></div>
      <div className="grupo">
        {opciones.length > 0 && (
          <select aria-label={`Opción de ${p.nombre}`} value={variante} onChange={(e) => setVariante(Number(e.target.value))}>
            {opciones.map((v) => <option key={v.id} value={v.id}>{v.nombre}{Number(v.extra) > 0 && ` (+${dinero(v.extra)})`}</option>)}
          </select>
        )}
        <button disabled={ocupado || !p.disponible} onClick={() => agregar(p, opciones.find((v) => v.id === variante))}>
          {p.disponible ? 'Agregar' : 'Agotado'}
        </button>
      </div>
    </div>
  );
}

export default function PantallaPedido({ mesaId, categorias, productos, variantes }) {
  const [carrito, setCarrito] = useState([]);
  const [nota, setNota] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const clave = useRef(null);

  function agregar(p, v) {
    setMensaje(null);
    const llave = `${p.id}-${v?.id || 0}`;
    setCarrito((c) => (c.some((i) => i.llave === llave)
      ? c.map((i) => (i.llave === llave ? { ...i, cantidad: Math.min(20, i.cantidad + 1) } : i))
      : [...c, { llave, producto: p.id, variante: v?.id, nombre: p.nombre + (v ? ` (${v.nombre})` : ''), precio: Number(p.precio) + Number(v?.extra || 0), cantidad: 1 }]));
  }

  const restar = (llave) => setCarrito((c) => c.map((i) => (i.llave === llave ? { ...i, cantidad: i.cantidad - 1 } : i)).filter((i) => i.cantidad > 0));
  const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

  async function enviar() {
    setOcupado(true);
    setMensaje(null);
    clave.current ??= crypto.randomUUID().replaceAll('-', '');
    try {
      const r = await tomarPedido(mesaId, clave.current, carrito.map(({ producto, variante, cantidad }) => ({ producto, variante, cantidad })), nota);
      setMensaje(r);
      if (r.ok) {
        clave.current = null;
        setCarrito([]);
        setNota('');
      }
    } catch (e) {
      setMensaje({ error: textoFallo(e, 'Sin conexión. Vuelve a tocar Enviar: si ya llegó, no se duplica.') });
    }
    setOcupado(false);
  }

  return (
    <>
      {productos.length === 0 && <p>El menú todavía está vacío.</p>}
      {categorias.filter((c) => productos.some((p) => p.categoria_id === c.id)).map((c) => (
        <section key={c.id}>
          <h2>{c.nombre}</h2>
          {productos.filter((p) => p.categoria_id === c.id).map((p) => (
            <Producto key={p.id} p={p} opciones={variantes.filter((v) => v.producto_id === p.id)} agregar={agregar} ocupado={ocupado} />
          ))}
        </section>
      ))}
      {(carrito.length > 0 || mensaje) && (
        <div className="pie">
          {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
          {carrito.map((i) => (
            <div className="fila" key={i.llave}>
              <span>{i.cantidad} × {i.nombre}</span>
              <button className="claro" disabled={ocupado} aria-label={`Quitar uno de ${i.nombre}`} onClick={() => restar(i.llave)}>−</button>
            </div>
          ))}
          {carrito.length > 0 && (
            <>
              <label>Nota para la cocina<input disabled={ocupado} value={nota} maxLength={300} onChange={(e) => setNota(e.target.value)} /></label>
              <p><strong>Total {dinero(total)}</strong></p>
              <button disabled={ocupado} onClick={enviar}>{ocupado ? 'Enviando…' : 'Enviar a cocina'}</button>
            </>
          )}
        </div>
      )}
    </>
  );
}
