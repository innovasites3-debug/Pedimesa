import './globals.css';

export const metadata = { title: 'Pedimesa', description: 'Carta con QR y toma de pedidos para bares, restaurantes y cafés' };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
