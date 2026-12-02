'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Trae los datos actuales (mesas, plan, estado) sin recargar ni borrar lo que se esté escribiendo.
export default function Refrescar() {
  const router = useRouter();
  useEffect(() => {
    const refrescar = () => document.visibilityState === 'visible' && router.refresh();
    const t = setInterval(refrescar, 10000);
    document.addEventListener('visibilitychange', refrescar);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', refrescar);
    };
  }, [router]);
  return null;
}
