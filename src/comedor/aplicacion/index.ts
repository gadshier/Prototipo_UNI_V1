// Interfaz pública del Comedor. `ui/` entra a la lógica SOLO por aquí.
// Clave de persistencia: `uni-comedor-v2`.
export { acciones } from "./acciones";
export { selectores } from "./selectores";
export { almacen, fijarActor, useComedor } from "./almacen";
export { CARNET_DEMO, CODIGO_RESERVA_DEMO } from "@/comedor/datos";
export { MENSAJES, UMBRAL_POCAS, formatearHora } from "@/comedor/dominio";
// Topes de capacidad (añadido A1-C3, opcional): los formularios los muestran como `max`.
export { MAX_CAPACIDAD_SERVICIO, MAX_CAPACIDAD_TURNO } from "@/comedor/dominio";
// Ayudante único de plurales (añadido A1-C4): lo usan la bitácora y las pantallas.
export { plural } from "@/comedor/dominio";

export type {
  Beneficiario,
  Contadores,
  EntradaEspera,
  Entrega,
  EstadoComedor,
  Evento,
  Menu,
  Modalidad,
  Motivo,
  Reserva,
  Resultado,
  Servicio,
  Turno,
} from "@/comedor/dominio";

// Añadido A2 (no cambia lo anterior): menús por fecha y no recogidos.
export { accionesGestion, hoyReal, selectoresGestion } from "./gestion";
export type { CeldaMenu, DiaSemana, SemanaMenus } from "./gestion";
export { lunesDeSemana, sumarDias, textoReincidencia } from "@/comedor/dominio";
export type {
  AccionMenu,
  DecisionNoRecogido,
  EstadoMenu,
  EstadoNoRecogido,
  FilaNoRecogido,
  PlatosMenu,
} from "@/comedor/dominio";
