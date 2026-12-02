import './globals.css';

export const metadata = { title: 'Pedimesa', description: 'Pedidos por QR y club de clientes' };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
