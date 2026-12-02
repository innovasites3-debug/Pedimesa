export default function Fotos({ fotos, nombre }) {
  if (!fotos.length) return null;
  return (
    <div className="fotos">
      {fotos.map((f, n) => <img key={f.id} src={`/api/foto/${f.id}`} alt={`${nombre}, foto ${n + 1}`} loading="lazy" />)}
    </div>
  );
}
