export function Cabecera({ titulo, resalte, detalle, adorno, children }) {
  return (
    <header className="cabeza">
      <div>
        {adorno}
        <h1>{titulo} {resalte && <em>{resalte}</em>}</h1>
        {detalle && <p className="ayuda">{detalle}</p>}
      </div>
      {children && <div className="grupo">{children}</div>}
    </header>
  );
}

export function Cifra({ nombre, valor, detalle, href, Enlace }) {
  const contenido = <><small>{nombre}</small><p className="cifra">{valor}</p>{detalle && <p className="ayuda">{detalle}</p>}</>;
  return href ? <Enlace className="tarjeta cifra-tarjeta" href={href}>{contenido}</Enlace> : <div className="tarjeta cifra-tarjeta">{contenido}</div>;
}

// Columnas con su número encima; el título de cada una repite el dato para quien pase el cursor.
export function Barras({ datos, unidad, formato = (v) => v }) {
  const max = Math.max(1, ...datos.map((d) => d.total));
  return (
    <ol className="barras">{datos.map((d) => (
      <li key={d.clave} title={`${d.nombre}: ${formato(d.total)} ${unidad}`}>
        <span>{d.total > 0 ? formato(d.total) : ''}</span>
        <div><i style={{ height: `${(d.total / max) * 100}%` }} /></div>
        <span>{d.nombre}</span>
      </li>
    ))}</ol>
  );
}
