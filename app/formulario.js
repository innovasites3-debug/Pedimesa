'use client';

import { useActionState } from 'react';

export default function Formulario({ accion, boton, children }) {
  const [estado, enviar, pendiente] = useActionState(accion, null);
  return (
    <form action={enviar}>
      {children}
      {estado?.error && <p role="alert" className="error">{estado.error}</p>}
      {estado?.ok && <p role="status" className="ok">{estado.ok}</p>}
      <button disabled={pendiente}>{pendiente ? 'Un momento…' : boton}</button>
    </form>
  );
}
