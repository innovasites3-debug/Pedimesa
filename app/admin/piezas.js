import Link from 'next/link';
import { Pixeles } from '../innova.js';
import { ESTADO_LOCAL } from '../../lib/formato.js';
import { textoPrueba } from '../../lib/plataforma.js';

export function Cabecera({ titulo, resalte, detalle, children }) {
  return (
    <header className="cabeza">
      <div>
        <Pixeles />
        <h1>{titulo} {resalte && <em>{resalte}</em>}</h1>
        {detalle && <p className="ayuda">{detalle}</p>}
      </div>
      {children && <div className="grupo">{children}</div>}
    </header>
  );
}

export const Insignia = ({ estado }) => <span className={`insignia ${estado}`}>{ESTADO_LOCAL[estado]}</span>;

export const BotonNuevo = () => <Link className="boton" href="/admin/locales/nuevo">+ Nuevo local</Link>;

export function Cifra({ nombre, valor, detalle, href }) {
  const contenido = <><small>{nombre}</small><p className="cifra">{valor}</p>{detalle && <p className="ayuda">{detalle}</p>}</>;
  return href ? <Link className="tarjeta cifra-tarjeta" href={href}>{contenido}</Link> : <div className="tarjeta cifra-tarjeta">{contenido}</div>;
}

// Columnas con su número encima; el título de cada una repite el dato para quien pase el cursor.
export function Barras({ datos, unidad }) {
  const max = Math.max(1, ...datos.map((d) => d.total));
  return (
    <ol className="barras">{datos.map((d) => (
      <li key={d.clave} title={`${d.nombre}: ${d.total} ${unidad}`}>
        <span>{d.total > 0 ? d.total : ''}</span>
        <div><i style={{ height: `${(d.total / max) * 100}%` }} /></div>
        <span>{d.nombre}</span>
      </li>
    ))}</ol>
  );
}

export function Medidas({ datos }) {
  const max = Math.max(1, ...datos.map((d) => d.total));
  return datos.map((d) => (
    <div className="medida-fila" key={d.clave}>
      <p className="fila"><span>{d.href ? <Link href={d.href}>{d.nombre}</Link> : d.nombre}</span><span>{d.total}</span></p>
      <div className="medida"><i style={{ width: `${(d.total / max) * 100}%` }} /></div>
    </div>
  ));
}

export function ListaPruebas({ pruebas, vacio }) {
  if (pruebas.length === 0) return <p className="ayuda">{vacio}</p>;
  return (
    <ul className="lista">{pruebas.map((l) => (
      <li key={l.id}>
        <Link href={`/admin/locales/${l.id}`}>{l.nombre}</Link>
        <span className={l.dias !== null && l.dias <= 3 ? 'error' : 'ayuda'}>{textoPrueba(l.dias)}</span>
      </li>
    ))}</ul>
  );
}
