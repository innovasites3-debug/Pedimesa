// Reduce la imagen en el dispositivo para que cargue rápido. PNG conserva la transparencia del logo.
export async function reducir(archivo, { tipo, lados, maximo }) {
  const img = await createImageBitmap(archivo);
  for (const lado of lados) {
    const escala = Math.min(1, lado / Math.max(img.width, img.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(img.width * escala));
    lienzo.height = Math.max(1, Math.round(img.height * escala));
    const ctx = lienzo.getContext('2d');
    if (tipo === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    }
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    for (const calidad of [0.82, 0.65, 0.45]) {
      const b = await new Promise((listo) => lienzo.toBlob(listo, tipo, calidad));
      if (b && b.size <= maximo) return b;
    }
  }
  return null;
}
