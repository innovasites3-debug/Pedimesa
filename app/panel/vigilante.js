'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { atenderAviso, cambiarEstado, suscribir } from '../acciones-local.js';
import { textoFallo } from '../fallo.js';
import { pendientes } from '../../lib/pedidos.js';

const Panel = createContext(null);
export const usePanel = () => useContext(Panel);

function Notificaciones({ clavePublica }) {
  const [estado, setEstado] = useState('');

  const registrar = useCallback(async () => {
    const sw = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const sub = (await sw.pushManager.getSubscription())
      || (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clavePublica }));
    const r = await suscribir(JSON.parse(JSON.stringify(sub)));
    setEstado(r.error ? 'fallo' : 'activas');
  }, [clavePublica]);

  useEffect(() => {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) setEstado('no');
    else if (Notification.permission === 'granted') registrar().catch(() => setEstado('fallo'));
    else setEstado(Notification.permission === 'denied' ? 'bloqueadas' : 'pedir');
  }, [registrar]);

  async function activar() {
    try {
      const permiso = await Notification.requestPermission();
      if (permiso === 'granted') await registrar();
      else setEstado(permiso === 'denied' ? 'bloqueadas' : 'pedir');
    } catch {
      setEstado('fallo');
    }
  }

  if (estado === 'pedir' || estado === 'fallo') {
    return (
      <p className="tarjeta aviso fila no-imprimir">
        <span>{estado === 'fallo' ? 'No se pudieron activar las notificaciones.' : 'Recibe los avisos aunque estés en otra página.'}</span>
        <button onClick={activar}>{estado === 'fallo' ? 'Reintentar' : 'Activar notificaciones'}</button>
      </p>
    );
  }
  if (estado === 'bloqueadas') return <p className="tarjeta aviso no-imprimir">Las notificaciones están bloqueadas. Permítelas en los ajustes del navegador para este sitio.</p>;
  if (estado === 'no') return <p className="tarjeta aviso no-imprimir">Este navegador no admite notificaciones. En iPhone o iPad, agrega Pedimesa a la pantalla de inicio y ábrela desde ahí.</p>;
  return null;
}

export default function Vigilante({ usuario, rol, clavePublica, children }) {
  const ruta = usePathname();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [fallo, setFallo] = useState('');
  const [sonido, setSonido] = useState(true);
  const audio = useRef(null);

  // El navegador puede exigir un toque antes de permitir sonido; con el primero queda activo.
  useEffect(() => {
    const ctx = new AudioContext();
    audio.current = ctx;
    const ver = () => setSonido(ctx.state === 'running');
    const activar = () => ctx.resume().catch(() => {});
    ctx.onstatechange = ver;
    ver();
    activar();
    window.addEventListener('pointerdown', activar);
    window.addEventListener('keydown', activar);
    return () => {
      ctx.onstatechange = null;
      window.removeEventListener('pointerdown', activar);
      window.removeEventListener('keydown', activar);
      ctx.close();
    };
  }, []);

  const sonar = useCallback(() => {
    const ctx = audio.current;
    if (ctx?.state !== 'running') return;
    for (const n of [0, 1, 2]) {
      const o = ctx.createOscillator();
      o.frequency.value = 880;
      o.connect(ctx.destination);
      o.start(ctx.currentTime + n * 0.4);
      o.stop(ctx.currentTime + n * 0.4 + 0.25);
    }
  }, []);

  const cargar = useCallback(async () => {
    const inicio = Date.now();
    try {
      const r = await fetch('/api/panel', { cache: 'no-store' });
      if (r.status === 401) return window.location.assign('/login');
      if (!r.ok) throw new Error();
      const d = await r.json();
      const claves = pendientes(rol, d).map((p) => p.clave);
      // Lo ya avisado se recuerda al cambiar de página o recargar.
      const llave = `avisados-${usuario}`;
      const vistos = JSON.parse(sessionStorage.getItem(llave) || '[]');
      if (claves.some((c) => !vistos.includes(c))) sonar();
      sessionStorage.setItem(llave, JSON.stringify(claves));
      setDatos(d);
      setError('');
      const sw = await navigator.serviceWorker?.getRegistration();
      for (const n of (await sw?.getNotifications?.()) || []) if (n.data?.creado < inicio && !claves.includes(n.tag)) n.close();
    } catch {
      setError('Sin conexión. Reintentando…');
    }
  }, [rol, usuario, sonar]);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 2000);
    const alMensaje = () => cargar();
    navigator.serviceWorker?.addEventListener('message', alMensaje);
    return () => {
      clearInterval(t);
      navigator.serviceWorker?.removeEventListener('message', alMensaje);
    };
  }, [cargar]);

  const hacer = useCallback(async (accion) => {
    setFallo('');
    try {
      const r = await accion();
      await cargar();
      if (r?.error) setFallo(r.error);
    } catch (e) {
      setFallo(textoFallo(e, 'No se pudo completar. Inténtalo de nuevo.'));
    }
  }, [cargar]);

  const lista = datos ? pendientes(rol, datos) : [];
  return (
    <Panel.Provider value={{ datos, error: fallo || error, hacer }}>
      {ruta !== '/panel' && lista.length > 0 && (
        <div className="flotantes no-imprimir" role="alert">
          {lista.map((p) => (
            <div className="tarjeta aviso fila" key={p.clave}>
              <span><strong>{p.titulo}</strong> {p.texto}</span>
              <button onClick={() => hacer(() => (p.tipo === 'aviso' ? atenderAviso(p.id) : cambiarEstado(p.id, 'nuevo', 'preparacion')))}>Atendida</button>
            </div>
          ))}
          {(fallo || error) && <p className="error">{fallo || error}</p>}
        </div>
      )}
      {children}
      <div className="avisos-panel">
        {!sonido && <p role="alert" className="tarjeta aviso no-imprimir">El navegador tiene el sonido bloqueado. Toca cualquier parte de la pantalla una vez para activarlo.</p>}
        <Notificaciones clavePublica={clavePublica} />
      </div>
    </Panel.Provider>
  );
}
