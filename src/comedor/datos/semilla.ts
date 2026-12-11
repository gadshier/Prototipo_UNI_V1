// Semilla determinista de la demostración. Misma salida siempre.
import {
  carnetDe,
  codigoReserva,
  type Beneficiario,
  type EntradaEspera,
  type Entrega,
  type EstadoComedor,
  type Evento,
  type Modalidad,
  type Reserva,
} from "@/comedor/dominio";
import { crearServicios, nombreFicticio } from "./catalogo";

/** Sube con cada cambio de la semilla: el almacén descarta lo guardado con otra versión. */
export const VERSION_SEMILLA = 2;

const ALMUERZO = "hoy-almuerzo";
const DESAYUNO = "hoy-desayuno";

// Reparto del almuerzo por turno (tabla de §6): [turno, entregadas, confirmadas].
const REPARTO_ALMUERZO: [string, number, number][] = [
  [`${ALMUERZO}-t1`, 90, 35],
  [`${ALMUERZO}-t2`, 0, 110],
  [`${ALMUERZO}-t3`, 0, 100],
  [`${ALMUERZO}-t4`, 0, 75],
];
const RESERVAS_ALMUERZO = 410;
const CONVENCIONALES_ALMUERZO = 30; // 20 con carnet y 10 sin identificar
const RESERVAS_DESAYUNO = 262; // 250 entregadas + 12 vencidas
const CONVENCIONALES_DESAYUNO = 32; // 24 con carnet y 8 sin identificar
const EN_ESPERA = 3;

// Correlativos de beneficiario (el 1 es Andrea).
const PRIMERO_ALMUERZO = 2; // 2..411 reservan el almuerzo
const PRIMERO_CONV_ALMUERZO = PRIMERO_ALMUERZO + RESERVAS_ALMUERZO; // 412..431
const PRIMERO_ESPERA = PRIMERO_CONV_ALMUERZO + 20; // 432..434
const PRIMERO_CONV_DESAYUNO = PRIMERO_ALMUERZO + RESERVAS_DESAYUNO; // 264..287
const TOTAL_BENEFICIARIOS = PRIMERO_ESPERA + EN_ESPERA - 1;

// Las reservas del desayuno van primero (R-000001…) y luego las del almuerzo.
const PRIMER_CODIGO_ALMUERZO = RESERVAS_DESAYUNO + 1;
const INDICE_PRIMERA_T2 = 90 + 35; // posición de la primera reserva del turno 12:30

/** Reserva CONFIRMADA del turno 12:30 (no es de Andrea). */
export const CODIGO_RESERVA_DEMO = codigoReserva(PRIMER_CODIGO_ALMUERZO + INDICE_PRIMERA_T2);
/** Carnet de OTRO beneficiario con reserva CONFIRMADA en el turno 12:30. */
export const CARNET_DEMO = carnetDe(PRIMERO_ALMUERZO + INDICE_PRIMERA_T2 + 1);

const hora = (h: number, m = 0) => h * 60 + m;

/** Minuto para el elemento `i` de `n`, repartido en tramos de 30 min según `pesos` (curva de demanda). */
function horaEnTramos(i: number, n: number, inicio: number, pesos: number[]): number {
  const total = pesos.reduce((s, p) => s + p, 0);
  let punto = ((i + 0.5) / n) * total;
  for (let tramo = 0; tramo < pesos.length; tramo++) {
    if (punto < pesos[tramo]) return inicio + tramo * 30 + Math.floor((punto / pesos[tramo]) * 30);
    punto -= pesos[tramo];
  }
  return inicio + pesos.length * 30 - 1;
}

/** `true` en las posiciones de `total` que tocan a las `m` convencionales, repartidas de forma pareja. */
const esConvencional = (j: number, m: number, total: number) =>
  Math.floor(((j + 1) * m) / total) > Math.floor((j * m) / total);

const modalidadPorIndice = (i: number): Modalidad => (i % 5 === 4 ? "LLEVAR" : "COMEDOR");

type Registros = { reservas: Reserva[]; entregas: Entrega[] };

/**
 * Reparte entregas digitales (de `entregables`, en orden) y `convencionales` entre
 * `desde` y `desde + minutos`, y marca cada reserva entregada con su hora.
 */
function registrarEntregas(
  r: Registros,
  servicioId: string,
  entregables: Reserva[],
  convencionales: (string | undefined)[],
  desde: number,
  minutos: number,
) {
  const total = entregables.length + convencionales.length;
  let digital = 0;
  let convencional = 0;
  for (let j = 0; j < total; j++) {
    const minuto = desde + Math.floor((j * minutos) / total);
    const id = `E-${String(r.entregas.length + 1).padStart(6, "0")}`;
    if (esConvencional(j, convencionales.length, total)) {
      const beneficiario = convencionales[convencional++];
      const modalidad = modalidadPorIndice(convencional - 1);
      r.entregas.push({ id, servicioId, canal: "CONVENCIONAL", modalidad, hora: minuto, ...(beneficiario ? { beneficiario } : {}) });
    } else {
      const reserva = entregables[digital++];
      reserva.estado = "ENTREGADA";
      reserva.cerradaEn = minuto;
      r.entregas.push({
        id,
        servicioId,
        beneficiario: reserva.beneficiario,
        canal: "DIGITAL",
        modalidad: reserva.modalidad,
        hora: minuto,
        reservaCodigo: reserva.codigo,
      });
    }
  }
}

function crearDesayuno(r: Registros) {
  const reservas: Reserva[] = [];
  for (let i = 0; i < RESERVAS_DESAYUNO; i++) {
    reservas.push({
      codigo: codigoReserva(r.reservas.length + reservas.length + 1),
      beneficiario: carnetDe(PRIMERO_ALMUERZO + i),
      servicioId: DESAYUNO,
      modalidad: modalidadPorIndice(i),
      turnoId: `${DESAYUNO}-t1`,
      estado: "CONFIRMADA",
      creadaEn: horaEnTramos(i, RESERVAS_DESAYUNO, hora(5), [3, 4]),
    });
  }
  // 12 vencidas repartidas (posiciones 20, 41, … 251); las demás se entregan.
  const vencidas = reservas.filter((_, i) => i % 21 === 20);
  for (const v of vencidas) Object.assign(v, { estado: "VENCIDA", cerradaEn: hora(8) });
  r.reservas.push(...reservas);
  const convencionales = Array.from({ length: CONVENCIONALES_DESAYUNO }, (_, k) =>
    k % 4 === 3 ? undefined : carnetDe(PRIMERO_CONV_DESAYUNO + k - Math.floor(k / 4)),
  );
  registrarEntregas(r, DESAYUNO, reservas.filter((x) => x.estado !== "VENCIDA"), convencionales, hora(6), 115);
}

function crearAlmuerzo(r: Registros) {
  const reservas: Reserva[] = [];
  for (const [turnoId, entregadas, confirmadas] of REPARTO_ALMUERZO) {
    for (let k = 0; k < entregadas + confirmadas; k++) {
      const i = reservas.length;
      reservas.push({
        codigo: codigoReserva(PRIMER_CODIGO_ALMUERZO + i),
        beneficiario: carnetDe(PRIMERO_ALMUERZO + i),
        servicioId: ALMUERZO,
        modalidad: modalidadPorIndice(i),
        turnoId,
        estado: "CONFIRMADA",
        creadaEn: horaEnTramos(i, RESERVAS_ALMUERZO, hora(7), [3, 5, 8, 11, 13, 14, 12, 10, 6]),
      });
    }
  }
  r.reservas.push(...reservas);
  // Las 90 primeras (turno 12:00) ya se entregaron. Convencionales: 1 de cada 3 sin identificar.
  const convencionales = Array.from({ length: CONVENCIONALES_ALMUERZO }, (_, k) =>
    k % 3 === 2 ? undefined : carnetDe(PRIMERO_CONV_ALMUERZO + k - Math.floor(k / 3)),
  );
  registrarEntregas(r, ALMUERZO, reservas.slice(0, 90), convencionales, hora(12), 25);
}

/** Bitácora inicial: los 12 últimos hechos de la semilla (entregas del almuerzo). */
function bitacoraInicial(entregas: Entrega[], beneficiarios: Beneficiario[]): Evento[] {
  const nombre = (codigo?: string) => beneficiarios.find((b) => b.codigo === codigo)?.nombre;
  return entregas
    .filter((x) => x.servicioId === ALMUERZO)
    .slice(-12)
    .map((x) =>
      x.canal === "DIGITAL"
        ? {
            hora: x.hora,
            actor: "Sistema",
            tipo: "ENTREGA_DIGITAL" as const,
            detalle: `Entregada a ${nombre(x.beneficiario)} (${x.reservaCodigo})`,
            servicioId: ALMUERZO,
            reservaCodigo: x.reservaCodigo,
          }
        : {
            hora: x.hora,
            actor: "Sistema",
            tipo: "ENTREGA_CONVENCIONAL" as const,
            detalle: `Atención convencional a ${nombre(x.beneficiario) ?? "persona sin identificar"}`,
            servicioId: ALMUERZO,
          },
    );
}

export function crearSemilla(): EstadoComedor {
  const beneficiarios: Beneficiario[] = [{ codigo: carnetDe(1), nombre: "Andrea Torres" }];
  for (let n = 2; n <= TOTAL_BENEFICIARIOS; n++) beneficiarios.push({ codigo: carnetDe(n), nombre: nombreFicticio(n) });

  const registros: Registros = { reservas: [], entregas: [] };
  crearDesayuno(registros);
  crearAlmuerzo(registros);

  const espera: EntradaEspera[] = Array.from({ length: EN_ESPERA }, (_, k) => ({
    beneficiario: carnetDe(PRIMERO_ESPERA + k),
    servicioId: ALMUERZO,
    orden: k + 1,
    estado: "EN_ESPERA",
  }));

  return {
    version: VERSION_SEMILLA,
    reloj: hora(12, 25),
    sesion: carnetDe(1),
    servicioEnCursoId: ALMUERZO,
    servicios: crearServicios(),
    beneficiarios,
    reservas: registros.reservas,
    entregas: registros.entregas,
    intenciones: [],
    espera,
    ajustes: [],
    eventos: bitacoraInicial(registros.entregas, beneficiarios),
    siguienteReserva: registros.reservas.length + 1,
    siguienteFicticio: 1,
    avisoLiberadas: null,
    // Añadido A2: sin ediciones ni decisiones. Van explícitos (`undefined`) para que «Reiniciar demo»
    // los borre; al no guardarse en JSON, un estado guardado sin ellos se sigue aceptando.
    menusPorFecha: undefined,
    decisionesNoRecogidos: undefined,
  };
}
