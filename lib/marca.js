export const COLORES = { principal: '#14532d', lateral: '#1c1917' };
export const FUNCIONES = { reportes: 'Reportes de ventas' };

export const esColor = (c) => /^#[0-9a-f]{6}$/i.test(String(c));
export const esPng = (b) => b.length > 8 && b.length <= 800_000 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

// Texto claro u oscuro según el que más contraste con el fondo elegido.
export function textoSobre(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luz + 0.05) >= (luz + 0.05) / 0.0556 ? '#ffffff' : '#111111';
}

export function estiloMarca(marca) {
  const principal = esColor(marca?.principal) ? marca.principal : COLORES.principal;
  const lateral = esColor(marca?.lateral) ? marca.lateral : COLORES.lateral;
  return { '--principal': principal, '--sobre-principal': textoSobre(principal), '--lateral': lateral, '--sobre-lateral': textoSobre(lateral) };
}
