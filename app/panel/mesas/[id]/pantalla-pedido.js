'use client';

import { useRef, useState } from 'react';
import { tomarPedido } from '../../../acciones-local.js';
import { textoFallo } from '../../../fallo.js';
import { dinero } from '../../../../lib/formato.js';

function Producto({ p, foto, opciones, agregar, ocupado }) {
  const [variante, setVariante] = useState(opciones[0]?.id);
  return (
    <div className={`tarjeta producto ${p.disponible ? '' : 'agotado'}`}>
      {foto ? <img src={`/api/foto/${foto}`} alt="" loading="lazy" /> : <div className="sin-foto" aria-hidden="true">{p.nombre[0]}</div>}
      <div className="producto-cuerpo">
        <h3>{p.nombre}</h3>
        <strong>{dinero(p.precio)}</strong>
        {opciones.length > 0 && (
          <select aria-label={`Opción de ${p.nombre}`} value={variante} onChange={(e) => setVariante(Number(e.target.value))}>
            {opciones.map((v) => <option key={v.id} value={v.id}>{v.nombre}{Number(v.extra) > 0 && ` (+${dinero(v.extra)})`}</option>)}
          </select>
        )}
        <button disabled={ocupado || !p.disponible} onClick={() => agregar(p, opciones.find((v) => v.id === variante))}>
          {p.disponible ? '+ Agregar' : 'Agotado'}
        </button>
      </div>
    </div>
  );
}

export default function PantallaPedido({ mesa, categorias, productos, variantes, portada }) {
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
      : [...c, { llave, producto: p.id, variante: v?.id, nombre: p.nombre, opcion: v?.nombre, precio: Number(p.precio) + Number(v?.extra || 0), cantidad: 1 }]));
  }

  const cambiar = (llave, d) => setCarrito((c) => c.map((i) => (i.llave === llave ? { ...i, cantidad: Math.min(20, i.cantidad + d) } : i)).filter((i) => i.cantidad > 0));
  const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);
  const conProductos = categorias.filter((c) => productos.some((p) => p.categoria_id === c.id));

  async function enviar() {
    setOcupado(true);
    setMensaje(null);
    clave.current ??= crypto.randomUUID().replaceAll('-', '');
    try {
      const r = await tomarPedido(mesa.id, clave.current, carrito.map(({ producto, variante, cantidad }) => ({ producto, variante, cantidad })), nota);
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
    <div className="caja">
      <div className="catalogo">
        {productos.length === 0 && <p className="tarjeta vacio"><strong>El menú está vacío</strong>Agrega productos en Menú para poder tomar pedidos.</p>}
        {conProductos.length > 1 && (
          <nav className="chips categorias" aria-label="Categorías">
            {conProductos.map((c) => <a key={c.id} href={`#categoria-${c.id}`}>{c.nombre}</a>)}
          </nav>
        )}
        {conProductos.map((c) => (
          <section key={c.id} id={`categoria-${c.id}`}>
            <h2>{c.nombre}</h2>
            <div className="productos">
              {productos.filter((p) => p.categoria_id === c.id).map((p) => (
                <Producto key={p.id} p={p} foto={portada[p.id]} opciones={variantes.filter((v) => v.producto_id === p.id)} agregar={agregar} ocupado={ocupado} />
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside className="tarjeta ticket" id="ticket" aria-label="Pedido">
        <h2 className="fila"><span>{mesa.nombre}</span>{unidades > 0 && <span className="insignia marca">{unidades}</span>}</h2>
        {carrito.length === 0 && <p className="ayuda">Toca “Agregar” en los productos.</p>}
        <ul className="lineas">
          {carrito.map((i) => (
            <li key={i.llave}>
              <div><strong>{i.nombre}</strong>{i.opcion && <small className="minus"> {i.opcion}</small>}<br /><span className="ayuda">{dinero(i.precio * i.cantidad)}</span></div>
              <div className="contador">
                <button className="claro" disabled={ocupado} aria-label={`Quitar uno de ${i.nombre}`} onClick={() => cambiar(i.llave, -1)}>−</button>
                <b aria-live="polite">{i.cantidad}</b>
                <button className="claro" disabled={ocupado || i.cantidad >= 20} aria-label={`Agregar uno de ${i.nombre}`} onClick={() => cambiar(i.llave, 1)}>+</button>
              </div>
            </li>
          ))}
        </ul>
        {carrito.length > 0 && <label>Nota para la cocina<textarea rows={2} disabled={ocupado} value={nota} maxLength={300} placeholder="Ej.: sin cebolla" onChange={(e) => setNota(e.target.value)} /></label>}
        <p className="fila total"><span>Total</span><strong>{dinero(total)}</strong></p>
        {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
        <button className="enviar" disabled={ocupado || carrito.length === 0} onClick={enviar}>{ocupado ? 'Enviando…' : 'Enviar a cocina'}</button>
      </aside>
      {unidades > 0 && <a className="boton barra-pedido" href="#ticket">Ver pedido · {unidades} · {dinero(total)}</a>}
    </div>
  );
}
