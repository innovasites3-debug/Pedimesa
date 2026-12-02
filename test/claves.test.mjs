import test from 'node:test';
import assert from 'node:assert/strict';
import { cifrar, coincide, datosUsuario, dentroDelLimite, localHabilitado, mismoTexto } from '../lib/claves.js';

test('la contraseña correcta coincide y la incorrecta no', async () => {
  const h = await cifrar('una-clave-larga');
  assert.equal(await coincide('una-clave-larga', h), true);
  assert.equal(await coincide('otra', h), false);
  assert.equal(await coincide('x', 'dañado'), false);
});
test('el límite de usuarios del plan', () => {
  assert.equal(dentroDelLimite(2, 3), true);
  assert.equal(dentroDelLimite(3, 3), false);
  assert.equal(dentroDelLimite(999, null), true);
});
test('un local suspendido o cancelado no entra', () => {
  assert.equal(localHabilitado('suspendida'), false);
  assert.equal(localHabilitado('cancelada'), false);
  assert.equal(localHabilitado('pago_pendiente'), true);
});
test('sin código de instalación configurado nadie instala', () => {
  assert.equal(mismoTexto('', undefined), false);
  assert.equal(mismoTexto('abc', undefined), false);
  assert.equal(mismoTexto('abc', 'abc'), true);
});
test('valida nombre y correo', () => {
  const f = new Map([['nombre', ' Ana '], ['correo', 'ANA@Ejemplo.com']]);
  assert.deepEqual(datosUsuario(f), { nombre: 'Ana', correo: 'ana@ejemplo.com' });
  f.set('correo', 'mal');
  assert.ok(datosUsuario(f).error);
});
