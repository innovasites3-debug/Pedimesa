'use client';

import Link from 'next/link';
import { startTransition, useActionState, useState } from 'react';
import { crearLocal } from '../../../acciones.js';

const limite = (n, cosa) => (n === null ? `${cosa[0].toUpperCase()}${cosa.slice(1)} sin límite` : `Hasta ${n} ${cosa}`);

export default function NuevoLocal({ planes }) {
  const [estado, enviar, pendiente] = useActionState(crearLocal, null);
  const [plan, setPlan] = useState(planes[0]?.codigo);
  const elegido = planes.find((p) => p.codigo === plan);

  // Sin reiniciar el formulario: si algo falla, lo escrito se conserva.
  function alEnviar(e) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  }

  if (estado?.creado) {
    const c = estado.creado;
    return (
      <section className="tarjeta creado" role="status">
        <h2>Local creado</h2>
        <p><strong>{c.local}</strong> ya está en Pedimesa con 14 días de prueba.</p>
        <p className="ayuda">Comparte estos datos con el dueño. La contraseña solo se muestra ahora y deberá cambiarla al entrar.</p>
        <dl className="datos">
          <div><dt>Correo</dt><dd>{c.correo}</dd></div>
          <div><dt>Contraseña temporal</dt><dd><code>{c.clave}</code></dd></div>
        </dl>
        <div className="grupo">
          <Link className="boton" href={`/admin/locales/${c.id}`}>Ir a la ficha</Link>
          <a className="boton claro" href="/admin/locales/nuevo">Crear otro local</a>
        </div>
      </section>
    );
  }

  return (
    <form className="pasos-form" onSubmit={alEnviar}>
      <div className="pasos">
        <section className="tarjeta">
          <h2><span className="paso">1</span>El local</h2>
          <label>Nombre del local<input name="local" maxLength={120} required placeholder="Ej.: La Parrilla de Juan" /></label>
          <label>Cantidad de mesas <small className="minus">(opcional)</small>
            <input name="mesas" type="number" min="0" max={elegido?.max_mesas ?? 300} placeholder="Si lo dejas vacío, la elige el dueño" />
          </label>
        </section>
        <section className="tarjeta">
          <h2><span className="paso">2</span>El plan</h2>
          <div className="planes" role="radiogroup" aria-label="Plan">
            {planes.map((p) => (
              <label key={p.codigo} className="plan">
                <input type="radio" name="plan" value={p.codigo} checked={plan === p.codigo} onChange={() => setPlan(p.codigo)} />
                <strong>{p.nombre}</strong>
                <span>{limite(p.max_usuarios, 'usuarios')}</span>
                <span>{limite(p.max_mesas, 'mesas')}</span>
              </label>
            ))}
          </div>
        </section>
        <section className="tarjeta">
          <h2><span className="paso">3</span>El dueño</h2>
          <label>Nombre<input name="nombre" maxLength={120} required autoComplete="off" /></label>
          <label>Correo<input name="correo" type="email" maxLength={190} required autoComplete="off" /></label>
          <p className="ayuda">Con este correo entrará al panel de su local.</p>
        </section>
      </div>
      <aside className="tarjeta confirmar">
        <h2>Al crear</h2>
        <ul className="lista">
          <li>Empieza con 14 días de prueba.</li>
          <li>Se crea la cuenta del dueño con una contraseña temporal.</li>
          <li>{elegido ? `Plan ${elegido.nombre}: ${limite(elegido.max_usuarios, 'usuarios').toLowerCase()} y ${limite(elegido.max_mesas, 'mesas').toLowerCase()}.` : ''}</li>
          <li>Logo, colores y funciones se ajustan después en su ficha.</li>
        </ul>
        {estado?.error && <p role="alert" className="error">{estado.error}</p>}
        <button disabled={pendiente}>{pendiente ? 'Creando…' : 'Crear local'}</button>
      </aside>
    </form>
  );
}
