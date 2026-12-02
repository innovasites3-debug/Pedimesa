'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { quitarFoto, subirFoto } from '../../../acciones-local.js';
import { textoFallo } from '../../../fallo.js';
import { MAX_BYTES_FOTO, MAX_FOTOS } from '../../../../lib/pedidos.js';

// Reduce la foto en el dispositivo para que la carta cargue rápido.
async function reducir(archivo) {
  const img = await createImageBitmap(archivo);
  const escala = Math.min(1, 1200 / Math.max(img.width, img.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(img.width * escala));
  lienzo.height = Math.max(1, Math.round(img.height * escala));
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  for (const calidad of [0.82, 0.65, 0.45]) {
    const b = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', calidad));
    if (b && b.size <= MAX_BYTES_FOTO) return b;
  }
  return null;
}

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
        const foto = await reducir(a).catch(() => null);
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
      <h2>Fotos ({fotos.length} de {MAX_FOTOS})</h2>
      <div className="grupo">
        {fotos.map((f, n) => (
          <div className="fotos" key={f.id}>
            <img src={`/api/foto/${f.id}`} alt={`Foto ${n + 1}`} />
            <button className="claro" disabled={ocupado} aria-label={`Quitar foto ${n + 1}`} onClick={() => quitar(f.id)}>×</button>
          </div>
        ))}
      </div>
      {fotos.length < MAX_FOTOS && (
        <label>Agregar fotos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={ocupado} onChange={subir} /></label>
      )}
      {ocupado && <p>Un momento…</p>}
      {mensaje && <p role="alert" className={mensaje.error ? 'error' : 'ok'}>{mensaje.error || mensaje.ok}</p>}
    </>
  );
}
