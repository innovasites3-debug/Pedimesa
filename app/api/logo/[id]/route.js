import { consultar, hayBase } from '../../../../lib/db.js';

export async function GET(_, { params }) {
  const { id } = await params;
  const [m] = hayBase() && /^\d{1,9}$/.test(id) ? await consultar('SELECT logo FROM marcas WHERE local_id = ? AND logo IS NOT NULL', [Number(id)]) : [];
  if (!m) return new Response('No existe', { status: 404 });
  return new Response(m.logo, {
    headers: { 'Content-Type': 'image/png', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
