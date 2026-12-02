export default function manifest() {
  return {
    name: 'Pedimesa',
    short_name: 'Pedimesa',
    start_url: '/panel',
    display: 'standalone',
    background_color: '#f7f5f1',
    theme_color: '#14532d',
    icons: [{ src: '/icono.png', sizes: '512x512', type: 'image/png' }],
  };
}
