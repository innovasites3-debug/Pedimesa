'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { quitarLogo, subirLogo } from '../../../acciones-admin.js';
import { textoFallo } from '../../../fallo.js';
import { reducir } from '../../../imagen.js';

export default function Logo({ localId, logo }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(accion) {
    setOcupado(true);
    try {
      setMensaje(await accion());
    } catch (e) {
      setMensaje({ error: textoFallo(e, 'No se pudo guardar. Inténtalo de nuevo.') });
    }
    setOcupado(false);
    router.refresh();
  }

  async function elegir(e) {
    const campo = e.target;
    const archivo = campo.files[0];
    if (!archivo) return;
    await ejecutar(async () => {
      const foto = await reducir(archivo, { tipo: 'image/png', lados: [512, 256], maximo: 800_000 }).catch(() => null);
      if (!foto) return { error: 'No se pudo leer la imagen. Usa PNG, JPG o WebP.' };
      const form = new FormData();
      form.append('logo', foto, 'logo.png');
      return subirLogo(localId, form);
    });
    campo.value = '';
  }

  return (
    <>
      {logo && <img className="logo-previo" src={logo} alt="Logo actual" />}
      <label>{logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={ocupado} onChange={elegir} /></label>
      {logo && <p><button className="claro" disabled={ocupado} onClick={() => ejecutar(() => quitarLogo(localId))}>Quitar logo</button></p>}
      {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
    </>
  );
}
