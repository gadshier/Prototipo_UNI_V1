// Topes de las cifras que el administrador puede escribir. Sin ellos, un número enorme
// (p. ej. 100000) hace que las simulaciones creen cientos de miles de reservas, congelen
// la pestaña y llenen el almacenamiento del navegador. Holgados frente a la semilla
// (turnos de 60 a 300 sitios; servicios de 300 a 500 raciones).

/** Sitios máximos de un turno. */
export const MAX_CAPACIDAD_TURNO = 1000;

/** Raciones máximas de un servicio (planificadas + ajustes). */
export const MAX_CAPACIDAD_SERVICIO = 2000;

export const MENSAJE_TOPE_TURNO = `Cada turno admite como máximo ${MAX_CAPACIDAD_TURNO} sitios, en número entero`;

export const MENSAJE_TOPE_SERVICIO = `La capacidad del servicio no puede pasar de ${MAX_CAPACIDAD_SERVICIO} raciones; usa un número entero`;
