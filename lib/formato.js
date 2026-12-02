export const dinero = (v) => `$${Number(v).toLocaleString('es-CO', { maximumFractionDigits: 2 })}`;

export const ESTADO = {
  nuevo: 'Nuevo',
  preparacion: 'En preparación',
  entregado: 'Entregado',
  cobrado: 'Cobrado',
  cancelado: 'Cancelado',
};

export const ESTADO_LOCAL = { prueba: 'Prueba', activa: 'Activo', pago_pendiente: 'Pago pendiente', suspendida: 'Suspendido', cancelada: 'Cancelado' };

export const ROL = { superadmin: 'Superadmin', dueno: 'Dueño', mozo: 'Camarero', cocina: 'Cocina' };
