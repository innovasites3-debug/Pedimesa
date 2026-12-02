'use client';

import { unstable_isUnrecognizedActionError as versionVieja } from 'next/navigation';

// Una página abierta antes de publicar llama a acciones que el servidor nuevo ya no reconoce.
export const textoFallo = (e, texto) => (versionVieja(e) ? 'Pedimesa se actualizó. Recarga la página y, si tu cambio no aparece, hazlo otra vez.' : texto);
