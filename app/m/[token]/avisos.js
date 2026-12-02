'use client';

import { useState } from 'react';
import { avisar } from '../../acciones-cliente.js';
import { textoFallo } from '../../fallo.js';

export default function Avisos({ token }) {
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function aviso(tipo) {
    setOcupado(true);
    try {
      setMensaje(await avisar(token, tipo));
    } catch (e) {
      setMensaje({ error: textoFallo(e, 'Sin conexión. Inténtalo de nuevo.') });
    }
    setOcupado(false);
  }

  return (
    <>
      <div className="grupo">
        <button className="claro" disabled={ocupado} onClick={() => aviso('mozo')}>Llamar al camarero</button>
        <button className="claro" disabled={ocupado} onClick={() => aviso('cuenta')}>Pedir la cuenta</button>
      </div>
      {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
    </>
  );
}
