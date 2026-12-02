import { ESTADO_LOCAL } from '../../../../lib/formato.js';
import { buscarLocales, csv, fechaBogota } from '../../../../lib/plataforma.js';
import { exigirRol } from '../../../../lib/sesion.js';

export async function GET() {
  await exigirRol('superadmin');
  const filas = (await buscarLocales()).map((l) => [
    l.id, l.nombre, l.plan_nombre, ESTADO_LOCAL[l.estado], l.dueno, l.correo, l.mesas, l.usuarios,
    fechaBogota(l.creado), l.prueba_hasta ? fechaBogota(new Date(l.prueba_hasta).getTime() - 1000) : '',
  ]);
  const cuerpo = '﻿' + csv([['ID', 'Local', 'Plan', 'Estado', 'Dueño', 'Correo', 'Mesas', 'Usuarios', 'Creado', 'Fin de prueba'], ...filas]);
  return new Response(cuerpo, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="locales-${fechaBogota(Date.now())}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
