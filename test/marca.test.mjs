import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORES, esColor, esPng, estiloMarca, textoSobre } from '../lib/marca.js';

test('colores válidos y texto legible', () => {
  assert.ok(esColor('#A1b2c3'));
  for (const c of ['red', '#fff', '#12345g', '#123456;color:red', null]) assert.equal(esColor(c), false);
  assert.equal(textoSobre('#ffff00'), '#111111');
  assert.equal(textoSobre('#14532d'), '#ffffff');
});

test('un color inválido usa el de siempre', () => {
  assert.equal(estiloMarca({ principal: 'x', lateral: null })['--principal'], COLORES.principal);
  assert.equal(estiloMarca(undefined)['--lateral'], COLORES.lateral);
});

test('el logo solo acepta PNG', () => {
  assert.ok(esPng(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0])));
  assert.equal(esPng(Buffer.from('<svg onload=alert(1)>')), false);
});
