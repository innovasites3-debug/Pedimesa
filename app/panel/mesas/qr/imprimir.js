'use client';

export default function Imprimir() {
  return <button type="button" onClick={() => window.print()}>Imprimir</button>;
}
