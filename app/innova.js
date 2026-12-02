import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/oswald/latin-700.css';
import '@fontsource/space-mono/latin-400.css';
import './innova.css';

// Logo principal, siempre sobre negro y por encima de 140 px de ancho.
export function LogoInnova() {
  return (
    <div className="logo">
      <img src="/innovasites.svg" alt="" />
      <span className="nombre">Innova<span>Sites</span></span>
    </div>
  );
}

export function Pixeles() {
  return <div className="pixeles" aria-hidden="true">{Array.from({ length: 10 }, (_, n) => <i key={n} />)}</div>;
}
