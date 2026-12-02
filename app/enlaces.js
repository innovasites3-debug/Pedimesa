'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Enlaces({ lista }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones">
      {lista.map(([href, texto]) => {
        const activo = href === '/panel' || href === '/admin' ? ruta === href : ruta.startsWith(href);
        return <Link key={href} href={href} aria-current={activo ? 'page' : undefined}>{texto}</Link>;
      })}
    </nav>
  );
}
