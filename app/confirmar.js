'use client';

// Formulario de un solo botón que pide confirmación antes de enviar.
export default function Confirmar({ accion, pregunta, children, ...resto }) {
  return (
    <form action={accion} onSubmit={(e) => !window.confirm(pregunta) && e.preventDefault()} {...resto}>
      {children}
    </form>
  );
}
