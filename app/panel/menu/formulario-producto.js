'use client';

import { startTransition, useActionState, useState } from 'react';
import { guardarProducto } from '../../acciones-local.js';

export default function FormularioProducto({ categorias, producto, variantes = [] }) {
  const [estado, enviar, pendiente] = useActionState(guardarProducto, null);
  const [filas, setFilas] = useState(variantes.map((v) => ({ llave: `v${v.id}`, id: v.id, nombre: v.nombre, extra: Number(v.extra) || '' })));

  // Sin "action" en el formulario: si hay un error, no se borra lo escrito.
  function alEnviar(e) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  }

  return (
    <form onSubmit={alEnviar}>
      {producto && <input type="hidden" name="id" value={producto.id} />}
      <label>Categoría<select name="categoria" defaultValue={producto?.categoria_id}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
      <label>Nombre<input name="nombre" maxLength={120} defaultValue={producto?.nombre} required /></label>
      <label>Descripción<input name="descripcion" maxLength={400} defaultValue={producto?.descripcion} /></label>
      <label>Precio<input name="precio" inputMode="decimal" placeholder="12500" defaultValue={producto ? Number(producto.precio) : ''} required /></label>
      <h3>Tamaños u opciones (opcional)</h3>
      <p className="ayuda">Úsalo si el producto se vende de varias formas. Ejemplo: café de $5.000, opción “Pequeño” sin costo adicional y opción “Grande” con $2.000 más. El camarero elige una al tomar el pedido.</p>
      {filas.map((f) => (
        <div className="opcion" key={f.llave}>
          <input type="hidden" name="opcion_id" value={f.id || ''} />
          <label>Opción<input name="opcion_nombre" maxLength={80} placeholder="Grande" defaultValue={f.nombre} /></label>
          <label>Costo adicional<input name="opcion_extra" inputMode="decimal" placeholder="0" defaultValue={f.extra} /></label>
          <button type="button" className="claro" aria-label={`Quitar opción ${f.nombre}`} onClick={() => setFilas((x) => x.filter((y) => y.llave !== f.llave))}>×</button>
        </div>
      ))}
      <button type="button" className="claro" disabled={filas.length >= 20} onClick={() => setFilas((x) => [...x, { llave: crypto.randomUUID(), nombre: '', extra: '' }])}>+ Agregar opción</button>
      {estado?.error && <p role="alert" className="error">{estado.error}</p>}
      <button disabled={pendiente}>{pendiente ? 'Un momento…' : producto ? 'Guardar cambios' : 'Crear y agregar fotos'}</button>
    </form>
  );
}
