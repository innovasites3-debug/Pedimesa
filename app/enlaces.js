'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Enlaces({ lista }) {
  const ruta = usePathname();
  const actual = lista.map(([h]) => h).filter((h) => ruta === h || ruta.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return (
    <nav aria-label="Secciones">
      {lista.map(([href, texto]) => {
        // Se marca el enlace más específico que contiene la página actual.
        const activo = href === actual;
        return <Link key={href} href={href} aria-current={activo ? 'page' : undefined}>{texto}</Link>;
      })}
    </nav>
  );
}
