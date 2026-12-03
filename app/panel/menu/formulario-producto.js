'use client';

import { startTransition, useActionState, useState } from 'react';
import { guardarProducto } from '../../acciones-local.js';
import { dinero } from '../../../lib/formato.js';

export default function FormularioProducto({ categorias, producto, variantes = [], foto }) {
  const [estado, enviar, pendiente] = useActionState(guardarProducto, null);
  const [filas, setFilas] = useState(variantes.map((v) => ({ llave: `v${v.id}`, id: v.id, nombre: v.nombre, extra: Number(v.extra) || '' })));
  const [vista, setVista] = useState({ nombre: producto?.nombre || '', precio: producto ? Number(producto.precio) : '', descripcion: producto?.descripcion || '' });
  const cambiar = (e) => setVista((v) => ({ ...v, [e.target.name]: e.target.value }));
  const precio = Number(String(vista.precio).replace(',', '.'));

  // Sin "action" en el formulario: si hay un error, no se borra lo escrito.
  function alEnviar(e) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  }

  return (
    <form className="pasos-form" onSubmit={alEnviar}>
      {producto && <input type="hidden" name="id" value={producto.id} />}
      <div className="pasos">
        <section className="tarjeta">
          <h2><span className="paso">1</span>Información</h2>
          <label>Categoría<select name="categoria" defaultValue={producto?.categoria_id}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
          <label>Nombre<input name="nombre" maxLength={120} defaultValue={vista.nombre} onChange={cambiar} placeholder="Ej.: Hamburguesa de la casa" required /></label>
          <label>Descripción <small className="minus">(opcional)</small>
            <textarea name="descripcion" rows={3} maxLength={400} defaultValue={vista.descripcion} onChange={cambiar} placeholder="Ingredientes, tamaño o lo que ayude a elegir" />
          </label>
        </section>
        <section className="tarjeta">
          <h2><span className="paso">2</span>Precio y opciones</h2>
          <label>Precio<input name="precio" inputMode="decimal" placeholder="12500" defaultValue={vista.precio} onChange={cambiar} required /></label>
          <p className="ayuda">Sin puntos de miles. Las opciones son opcionales: por ejemplo, café “Pequeño” sin costo adicional y “Grande” con $2.000 más. El camarero elige una al tomar el pedido.</p>
          {filas.map((f) => (
            <div className="opcion" key={f.llave}>
              <input type="hidden" name="opcion_id" value={f.id || ''} />
              <label>Opción<input name="opcion_nombre" maxLength={80} placeholder="Grande" defaultValue={f.nombre} /></label>
              <label>Costo adicional<input name="opcion_extra" inputMode="decimal" placeholder="0" defaultValue={f.extra} /></label>
              <button type="button" className="claro" aria-label={`Quitar opción ${f.nombre}`} onClick={() => setFilas((x) => x.filter((y) => y.llave !== f.llave))}>×</button>
            </div>
          ))}
          <button type="button" className="claro" disabled={filas.length >= 20} onClick={() => setFilas((x) => [...x, { llave: crypto.randomUUID(), nombre: '', extra: '' }])}>+ Agregar opción</button>
        </section>
      </div>
      <aside className="tarjeta confirmar">
        <h2>Así se verá</h2>
        <div className="producto vista-previa">
          {foto ? <img src={`/api/foto/${foto}`} alt="" /> : <div className="sin-foto" aria-hidden="true">{vista.nombre[0] || '?'}</div>}
          <div className="producto-cuerpo">
            <h3>{vista.nombre || 'Nombre del producto'}</h3>
            <strong>{precio > 0 ? dinero(precio) : '$0'}</strong>
            {vista.descripcion && <p className="ayuda recorte">{vista.descripcion}</p>}
          </div>
        </div>
        {!producto && <p className="ayuda">Al crearlo pasarás a agregar hasta 5 fotos.</p>}
        {estado?.error && <p role="alert" className="error">{estado.error}</p>}
        <button disabled={pendiente}>{pendiente ? 'Un momento…' : producto ? 'Guardar cambios' : 'Crear y agregar fotos'}</button>
      </aside>
    </form>
  );
}
