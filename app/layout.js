export const metadata = { title: 'Pedimesa', description: 'Pedidos por QR y club de clientes' };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>{children}</body>
    </html>
  );
}
