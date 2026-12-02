export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { prepararBase } = await import('./lib/arranque.js');
    await prepararBase();
  }
}
