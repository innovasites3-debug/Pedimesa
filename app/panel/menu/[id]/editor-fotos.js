'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { quitarFoto, subirFoto } from '../../../acciones-local.js';
import { textoFallo } from '../../../fallo.js';
import { reducir } from '../../../imagen.js';
import { MAX_BYTES_FOTO, MAX_FOTOS } from '../../../../lib/pedidos.js';

export default function EditorFotos({ productoId, fotos }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function subir(e) {
    const campo = e.target;
    const archivos = [...campo.files];
    const caben = archivos.slice(0, MAX_FOTOS - fotos.length);
    setOcupado(true);
    let r = null;
    try {
      for (const a of caben) {
        const foto = await reducir(a, { tipo: 'image/jpeg', lados: [1200, 800], maximo: MAX_BYTES_FOTO }).catch(() => null);
        if (!foto) {
          r = { error: `No se pudo leer ${a.name}. Usa una foto JPG o PNG.` };
          break;
        }
        const form = new FormData();
        form.append('foto', foto, 'foto.jpg');
        r = await subirFoto(productoId, form);
        if (r.error) break;
      }
      if (!r?.error && caben.length < archivos.length) r = { error: `Máximo ${MAX_FOTOS} fotos por producto: las demás no se subieron.` };
    } catch (x) {
      r = { error: textoFallo(x, 'No se pudo subir. Inténtalo de nuevo.') };
    }
    campo.value = '';
    setMensaje(r);
    setOcupado(false);
    router.refresh();
  }

  async function quitar(id) {
    setOcupado(true);
    try {
      setMensaje(await quitarFoto(id));
    } catch (x) {
      setMensaje({ error: textoFallo(x, 'No se pudo quitar. Inténtalo de nuevo.') });
    }
    setOcupado(false);
    router.refresh();
  }

  return (
    <>
      <h2 className="fila"><span>Fotos</span><small>{fotos.length} de {MAX_FOTOS}</small></h2>
      <p className="ayuda">La primera es la portada en la carta.</p>
      <div className="galeria">
        {fotos.map((f, n) => (
          <figure key={f.id}>
            <img src={`/api/foto/${f.id}`} alt={`Foto ${n + 1}`} />
            {n === 0 && <figcaption className="insignia marca">Portada</figcaption>}
            <button className="quitar-foto" disabled={ocupado} aria-label={`Quitar foto ${n + 1}`} onClick={() => quitar(f.id)}>×</button>
          </figure>
        ))}
        {fotos.length < MAX_FOTOS && (
          <label className="subir-foto">
            <span aria-hidden="true">+</span>
            {fotos.length ? 'Agregar' : 'Agregar fotos'}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={ocupado} onChange={subir} />
          </label>
        )}
      </div>
      {ocupado && <p>Un momento…</p>}
      {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
    </>
  );
}
