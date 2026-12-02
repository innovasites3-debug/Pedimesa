import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);

export async function cifrar(clave) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${(await derivar(clave, sal, 64)).toString('hex')}`;
}

export async function coincide(clave, guardada) {
  const [sal, hash] = String(guardada).split(':');
  if (!sal || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = await derivar(clave, Buffer.from(sal, 'hex'), 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const huella = (texto) => createHash('sha256').update(texto).digest('hex');

export function mismoTexto(a, b) {
  return Boolean(a && b) && timingSafeEqual(Buffer.from(huella(a)), Buffer.from(huella(b)));
}

export const nuevoToken = () => randomBytes(32).toString('hex');
export const claveTemporal = () => randomBytes(9).toString('base64url');
export const dentroDelLimite = (actual, maximo) => maximo === null || actual < maximo;
export const localHabilitado = (estado) => !['suspendida', 'cancelada'].includes(estado);

export function datosUsuario(form) {
  const texto = (k) => String(form.get(k) || '').trim();
  const d = { nombre: texto('nombre'), correo: texto('correo').toLowerCase() };
  if (!d.nombre || d.nombre.length > 120) return { error: 'Escribe un nombre válido.' };
  if (d.correo.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo)) return { error: 'Escribe un correo válido.' };
  return d;
}
