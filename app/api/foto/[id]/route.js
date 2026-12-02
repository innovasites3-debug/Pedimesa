import { consultar, hayBase } from '../../../../lib/db.js';

export async function GET(_, { params }) {
  const { id } = await params;
  const [f] = hayBase() && /^\d{1,9}$/.test(id) ? await consultar('SELECT datos FROM fotos WHERE id = ?', [Number(id)]) : [];
  if (!f) return new Response('No existe', { status: 404 });
  return new Response(f.datos, {
    headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
