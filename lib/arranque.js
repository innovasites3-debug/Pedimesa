import { hayBase } from './db.js';
import { crearEsquema } from './esquema.js';

export async function prepararBase() {
  if (!hayBase()) return console.warn('Base de datos sin configurar');
  try {
    await crearEsquema();
    console.log('Base de datos lista');
  } catch (e) {
    console.error('No se pudo preparar la base de datos:', e.code || e.message);
  }
}
