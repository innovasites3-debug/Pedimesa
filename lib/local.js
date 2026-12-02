import { consultar } from './db.js';
import { estiloMarca } from './marca.js';

export async function cargarMarca(localId) {
  const [m] = await consultar('SELECT principal, lateral, version, logo IS NOT NULL AS tiene_logo FROM marcas WHERE local_id = ?', [localId]);
  return { estilo: estiloMarca(m), principal: m?.principal, lateral: m?.lateral, logo: m?.tiene_logo ? `/api/logo/${localId}?v=${m.version}` : null };
}

export async function cargarFunciones(localId) {
  return (await consultar('SELECT funcion FROM local_funciones WHERE local_id = ?', [localId])).map((f) => f.funcion);
}
