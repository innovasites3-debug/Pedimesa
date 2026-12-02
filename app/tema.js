'use client';

import { useRouter } from 'next/navigation';

export default function Tema({ tema }) {
  const router = useRouter();
  const otro = tema === 'oscuro' ? 'claro' : 'oscuro';
  function cambiar() {
    document.cookie = `tema=${otro}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  return <button type="button" className="claro" onClick={cambiar}>Modo {otro}</button>;
}
