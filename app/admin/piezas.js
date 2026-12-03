import Link from 'next/link';
import { Pixeles } from '../innova.js';
import { Barras, Cabecera as Base, Cifra as CifraBase } from '../piezas.js';
import { ESTADO_LOCAL } from '../../lib/formato.js';
import { textoPrueba } from '../../lib/plataforma.js';

export const Cabecera = (props) => <Base adorno={<Pixeles />} {...props} />;

export const Insignia = ({ estado }) => <span className={`insignia ${estado}`}>{ESTADO_LOCAL[estado]}</span>;

export const BotonNuevo = () => <Link className="boton" href="/admin/locales/nuevo">+ Nuevo local</Link>;

export const Cifra = (props) => <CifraBase Enlace={Link} {...props} />;

export { Barras };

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
