'use client';

import { textoFallo } from './fallo.js';

export default function ErrorPagina({ error }) {
  return (
    <main>
      <h1>Hay que recargar</h1>
      <p role="alert">{textoFallo(error, 'Algo falló. Recarga la página e inténtalo de nuevo.')}</p>
      <button onClick={() => window.location.reload()}>Recargar</button>
    </main>
  );
}
