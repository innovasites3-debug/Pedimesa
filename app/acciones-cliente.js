'use server';

import { after } from 'next/server';
import { consultar } from '../lib/db.js';
import { mesaPorToken } from '../lib/menu.js';
import { notificar } from '../lib/notificar.js';

export async function avisar(token, tipo) {
  if (!['mozo', 'cuenta'].includes(tipo)) return { error: 'Aviso no válido.' };
  try {
    const mesa = await mesaPorToken(token);
    if (!mesa) return { error: 'Este código ya no está activo. Llama a alguien del local.' };
    const [ya] = await consultar('SELECT id FROM avisos WHERE mesa_id = ? AND tipo = ? AND atendido = 0 LIMIT 1', [mesa.id, tipo]);
    if (!ya) {
      const { insertId } = await consultar('INSERT INTO avisos (local_id, mesa_id, tipo) VALUES (?, ?, ?)', [mesa.local_id, mesa.id, tipo]);
      after(() => notificar(mesa.local_id, { tipo: 'aviso', id: insertId, titulo: mesa.nombre, texto: tipo === 'cuenta' ? 'Pide la cuenta' : 'Llama al camarero' }));
    }
    return { ok: tipo === 'cuenta' ? 'Pedimos tu cuenta.' : 'Avisamos al camarero.' };
  } catch (e) {
    console.error(e.code || e.message);
    return { error: 'No se pudo enviar. Inténtalo de nuevo.' };
  }
}
