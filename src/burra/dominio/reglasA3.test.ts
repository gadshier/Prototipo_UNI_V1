import { describe, expect, it } from "vitest";
import { FACTOR_NORMAL, RELOJ_INICIAL_S } from "./constantes";
import { clasificarMantenimiento, resumenFlotaMantenimiento } from "./reglasFlota";
import {
  aplicarAvisoParaderoEstudiante,
  aplicarRespuestaRapidaConductor,
  resumenParaderosDeRuta,
} from "./reglasParaderos";
import {
  aplicarBloquearUnidadChequeo,
  aplicarCerrarTurno,
  aplicarIniciarTurno,
  crearChequeoInicial,
  evaluarChequeo,
} from "./reglasTurno";
import type { Bus, ConteoParaderoBase, EstadoBurra, Ruta } from "./tipos";

const RUTAS_PRUEBA: Ruta[] = [
  {
    id: "sjl",
    nombre: "San Juan de Lurigancho",
    color: "#7C3AED",
    trazado: [
      [-12.0, -77.0],
      [-12.02, -77.04],
    ],
    acumulado: [0, 5000],
    longitud: 5000,
    paraderos: [
      { id: "sjl-5", nombre: "San Carlos", posicion: [-12.0, -77.0], distanciaEnRuta: 2000 },
      { id: "sjl-6", nombre: "Los Postes", posicion: [-12.01, -77.02], distanciaEnRuta: 3500 },
    ],
    horarios: { manana: ["06:00"], noche: ["18:00"] },
    recorridoConfirmado: true,
  },
  {
    id: "puente-piedra",
    nombre: "Puente Piedra",
    color: "#C026D3",
    trazado: [
      [-11.86, -77.07],
      [-12.02, -77.04],
    ],
    acumulado: [0, 8000],
    longitud: 8000,
    paraderos: [
      { id: "pp-1", nombre: "Arco Santa Rosa", posicion: [-11.86, -77.07], distanciaEnRuta: 0 },
    ],
    horarios: { manana: ["05:50"], noche: ["18:10"] },
    recorridoConfirmado: false,
  },
];

const CONTEO_BASE: Readonly<Record<string, ConteoParaderoBase>> = {
  "sjl-5": { esperando: 4, llegando: 1 },
  "sjl-6": { esperando: 5, llegando: 2 },
};

function crearBus(parcial: Partial<Bus> & { id: string; numeroUnidad: string }): Bus {
  return {
    tipo: "BUS",
    rutaId: "sjl",
    sentido: "HACIA_UNI",
    estado: "EN_RUTA",
    avance: 1000,
    transmite: true,
    ultimaSenal: RELOJ_INICIAL_S,
    retrasoRestante: 0,
    viajeIniciado: true,
    conductor: "Conductor Prueba",
    ocupacion: "CON_ESPACIO",
    ...parcial,
  };
}

function crearEstadoBase(): EstadoBurra {
  return {
    version: 3,
    reloj: RELOJ_INICIAL_S,
    reproduciendo: true,
    factorReloj: FACTOR_NORMAL,
    buses: [
      crearBus({ id: "u03", numeroUnidad: "03", rutaId: "sjl" }),
      crearBus({ id: "u05", numeroUnidad: "05", rutaId: "sjl" }),
      crearBus({
        id: "u08",
        numeroUnidad: "08",
        rutaId: "puente-piedra",
        estado: "DETENIDO",
        viajeIniciado: false,
      }),
    ],
    incidencias: [],
    avisos: [],
    eventos: [],
    preferencias: {
      rutaId: "sjl",
      paraderoId: "sjl-6",
      favorito: "sjl-6",
      sentido: "HACIA_UNI",
      turno: "MANANA",
    },
    viajesBase: 14,
    viajesIniciados: 0,
    siguienteId: 3,
    turnoConductor: {
      estado: "INICIADO",
      busId: "u03",
      rutaId: "sjl",
      sentido: "HACIA_UNI",
      horometroInicial: 1468.5,
      combustibleInicial: 75,
      horaInicio: RELOJ_INICIAL_S - 1200,
      chequeo: crearChequeoInicial("OK"),
      ultimoCierre: null,
    },
    avisoParadero: null,
    mantenimientoFlota: [
      {
        busId: "u03",
        horometro: 1468.5,
        ultimoMantenimientoH: 1250,
        consumoGalHora: 3.4,
        ultimoChequeo: "OK",
        chequeoObservaciones: 0,
        chequeoNota: "",
        horaChequeo: RELOJ_INICIAL_S - 1200,
      },
      {
        busId: "u05",
        horometro: 1512.4,
        ultimoMantenimientoH: 1250,
        consumoGalHora: 5.2,
        ultimoChequeo: "CON_OBSERVACIONES",
        chequeoObservaciones: 1,
        chequeoNota: "Puerta posterior lenta",
        horaChequeo: RELOJ_INICIAL_S - 1500,
      },
      {
        busId: "u08",
        horometro: 985.0,
        ultimoMantenimientoH: 750,
        consumoGalHora: 3.4,
        ultimoChequeo: "OK",
        chequeoObservaciones: 0,
        chequeoNota: "",
        horaChequeo: RELOJ_INICIAL_S - 1800,
      },
    ],
  };
}

describe("Reglas A3 — Turno del conductor", () => {
  it("evaluarChequeo distingue incompleto, OK, con observaciones y bloqueada por ítem crítico", () => {
    const pendiente = crearChequeoInicial("PENDIENTE");
    expect(evaluarChequeo(pendiente).completo).toBe(false);

    const todoOk = crearChequeoInicial("OK");
    expect(evaluarChequeo(todoOk)).toMatchObject({
      completo: true,
      bloqueada: false,
      resultado: "OK",
    });

    const conObsLeve = todoOk.map((item) =>
      item.id === "espejos"
        ? { ...item, estado: "OBSERVADO" as const, nota: "Espejo derecho flojo" }
        : item,
    );
    expect(evaluarChequeo(conObsLeve)).toMatchObject({
      completo: true,
      bloqueada: false,
      resultado: "CON_OBSERVACIONES",
    });

    for (const idCritico of ["frenos", "luces", "llantas"]) {
      const conCritico = todoOk.map((item) =>
        item.id === idCritico
          ? { ...item, estado: "OBSERVADO" as const, nota: "Falla detectada" }
          : item,
      );
      const res = evaluarChequeo(conCritico);
      expect(res.bloqueada).toBe(true);
      expect(res.resultado).toBe("BLOQUEADA");
      expect(res.criticosObservados).toHaveLength(1);
    }
  });

  it("cerrar turno valida horómetro, guarda resumen y refleja el horómetro en flota", () => {
    const inicial = crearEstadoBase();
    expect(inicial.turnoConductor.estado).toBe("INICIADO");

    const invalido = aplicarCerrarTurno(
      inicial,
      { horometroFinal: 1400, combustibleFinal: 50, novedades: "" },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(invalido.ok).toBe(false);
    if (!invalido.ok) expect(invalido.motivo).toBe("DATO_INVALIDO");

    const cerrado = aplicarCerrarTurno(
      inicial,
      {
        horometroFinal: 1471.0,
        combustibleFinal: 50,
        novedades: "Tráfico denso en Av. Próceres",
      },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(cerrado.ok).toBe(true);
    if (!cerrado.ok) return;

    expect(cerrado.resumen.horasRecorridas).toBe(2.5);
    expect(cerrado.estado.turnoConductor.estado).toBe("CERRADO");
    expect(cerrado.estado.turnoConductor.ultimoCierre?.novedades).toBe(
      "Tráfico denso en Av. Próceres",
    );

    const regU03 = cerrado.estado.mantenimientoFlota.find((r) => r.busId === "u03");
    expect(regU03?.horometro).toBe(1471.0);

    // Segundo cierre consecutivo se rechaza
    const repetido = aplicarCerrarTurno(
      cerrado.estado,
      { horometroFinal: 1472, combustibleFinal: 50, novedades: "" },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(repetido.ok).toBe(false);
    if (!repetido.ok) expect(repetido.motivo).toBe("TRANSICION_NO_PERMITIDA");
  });

  it("iniciar turno bloquea con mensaje exacto si un ítem crítico está observado y permite iniciar si todo está OK", () => {
    const inicial = crearEstadoBase();
    const cierre = aplicarCerrarTurno(
      inicial,
      { horometroFinal: 1470.0, combustibleFinal: 50, novedades: "" },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(cierre.ok).toBe(true);
    if (!cierre.ok) return;

    const chequeoCritico = crearChequeoInicial("OK").map((item) =>
      item.id === "frenos"
        ? { ...item, estado: "OBSERVADO" as const, nota: "Pedal largo" }
        : item,
    );

    const bloqueado = aplicarIniciarTurno(
      cierre.estado,
      {
        busId: "u03",
        rutaId: "sjl",
        sentido: "HACIA_UNI",
        horometroInicial: 1470.0,
        combustibleInicial: 75,
        chequeo: chequeoCritico,
      },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(bloqueado.ok).toBe(false);
    if (!bloqueado.ok) {
      expect(bloqueado.motivo).toBe("UNIDAD_BLOQUEADA");
      expect(bloqueado.mensaje).toBe("Unidad bloqueada: avisa a Transporte");
    }

    // Bloquear explícitamente registra incidencia para Transporte y marca la flota como BLOQUEADA
    const avisoTransporte = aplicarBloquearUnidadChequeo(
      cierre.estado,
      "u03",
      chequeoCritico,
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(avisoTransporte.ok).toBe(true);
    if (!avisoTransporte.ok) return;
    expect(avisoTransporte.incidencia.prioridad).toBe("URGENTE");
    const flotaTrasBloqueo = resumenFlotaMantenimiento(avisoTransporte.estado, RUTAS_PRUEBA);
    expect(
      flotaTrasBloqueo.filas.find((f) => f.busId === "u03")?.ultimoChequeo,
    ).toBe("BLOQUEADA");

    // Iniciar turno en Unidad 08 con observación no crítica funciona y se refleja en Flota
    const chequeoConLeve = crearChequeoInicial("OK").map((item) =>
      item.id === "puertas"
        ? { ...item, estado: "OBSERVADO" as const, nota: "Ruido leve al cerrar" }
        : item,
    );
    const iniciado = aplicarIniciarTurno(
      cierre.estado,
      {
        busId: "u08",
        rutaId: "puente-piedra",
        sentido: "RETORNO",
        horometroInicial: 986.5,
        combustibleInicial: 100,
        chequeo: chequeoConLeve,
      },
      "Conductor",
      RUTAS_PRUEBA,
    );
    expect(iniciado.ok).toBe(true);
    if (!iniciado.ok) return;
    expect(iniciado.estado.turnoConductor.estado).toBe("INICIADO");
    expect(iniciado.estado.turnoConductor.busId).toBe("u08");
    expect(iniciado.estado.viajesIniciados).toBe(1);

    const filaU08 = resumenFlotaMantenimiento(iniciado.estado, RUTAS_PRUEBA).filas.find(
      (f) => f.busId === "u08",
    );
    expect(filaU08?.horometro).toBe(986.5);
    expect(filaU08?.ultimoChequeo).toBe("CON_OBSERVACIONES");
    expect(filaU08?.chequeoNota).toContain("Ruido leve al cerrar");
  });
});

describe("Reglas A3 — Avisos de paradero y respuestas rápidas", () => {
  it("alterna un solo aviso activo a la vez y suma +1 en el resumen del conductor", () => {
    const inicial = crearEstadoBase();
    const baseSjl = resumenParaderosDeRuta(inicial, "sjl", RUTAS_PRUEBA, CONTEO_BASE);
    const losPostesBase = baseSjl.find((p) => p.paraderoId === "sjl-6")!;
    expect(losPostesBase).toMatchObject({
      nombre: "Los Postes",
      esperando: 5,
      llegando: 2,
      incluyeEstudiante: null,
    });

    const r1 = aplicarAvisoParaderoEstudiante(
      inicial,
      "sjl",
      "sjl-6",
      "EN_PARADERO",
      RUTAS_PRUEBA,
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const trasEnParadero = resumenParaderosDeRuta(
      r1.estado,
      "sjl",
      RUTAS_PRUEBA,
      CONTEO_BASE,
    ).find((p) => p.paraderoId === "sjl-6")!;
    expect(trasEnParadero).toMatchObject({
      esperando: 6,
      llegando: 2,
      incluyeEstudiante: "EN_PARADERO",
    });

    // Cambiar a «Estoy llegando» reemplaza al anterior (solo uno activo a la vez)
    const r2 = aplicarAvisoParaderoEstudiante(
      r1.estado,
      "sjl",
      "sjl-6",
      "LLEGANDO",
      RUTAS_PRUEBA,
    );
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const trasLlegando = resumenParaderosDeRuta(
      r2.estado,
      "sjl",
      RUTAS_PRUEBA,
      CONTEO_BASE,
    ).find((p) => p.paraderoId === "sjl-6")!;
    expect(trasLlegando).toMatchObject({
      esperando: 5,
      llegando: 3,
      incluyeEstudiante: "LLEGANDO",
    });

    // Volver a pulsar el mismo aviso lo quita
    const r3 = aplicarAvisoParaderoEstudiante(
      r2.estado,
      "sjl",
      "sjl-6",
      "LLEGANDO",
      RUTAS_PRUEBA,
    );
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.avisoParadero).toBeNull();
  });

  it("las tres respuestas rápidas del conductor publican aviso en la ruta y suben siguienteId", () => {
    let estado = crearEstadoBase();
    const idInicial = estado.siguienteId;

    for (const [idx, tipo] of (["LLEGO_2_MIN", "BUS_LLENO", "DESVIO"] as const).entries()) {
      const res = aplicarRespuestaRapidaConductor(
        estado,
        "u03",
        tipo,
        "sjl-6",
        "Conductor",
        RUTAS_PRUEBA,
      );
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.aviso.rutaId).toBe("sjl");
      expect(res.estado.siguienteId).toBe(idInicial + idx + 1);
      estado = res.estado;
    }

    expect(estado.avisos[0].titulo).toContain("Desvío");
    expect(estado.avisos[1].titulo).toContain("Bus lleno");
    expect(estado.avisos[2].titulo).toContain("Llego en 2 min");
  });
});

describe("Reglas A3 — Flota y mantenimiento", () => {
  it("clasifica preventivo (Al día / Vence pronto / Vencido) y resalta la unidad con consumo desviado", () => {
    expect(clasificarMantenimiento(40)).toBe("AL_DIA");
    expect(clasificarMantenimiento(25)).toBe("VENCE_PRONTO");
    expect(clasificarMantenimiento(0)).toBe("VENCIDO");
    expect(clasificarMantenimiento(-12.4)).toBe("VENCIDO");

    const inicial = crearEstadoBase();
    const resumen = resumenFlotaMantenimiento(inicial, RUTAS_PRUEBA);

    expect(resumen.filas).toHaveLength(3);
    expect(resumen.vencidos).toBe(1);
    expect(resumen.vencePronto).toBe(1);
    expect(resumen.unidadesDesviadas).toBe(1);

    const u05 = resumen.filas.find((f) => f.busId === "u05")!;
    expect(u05.estadoMantenimiento).toBe("VENCIDO");
    expect(u05.consumoDesviado).toBe(true);
    expect(u05.ultimoChequeo).toBe("CON_OBSERVACIONES");

    const u08 = resumen.filas.find((f) => f.busId === "u08")!;
    expect(u08.estadoMantenimiento).toBe("VENCE_PRONTO");
    expect(u08.consumoDesviado).toBe(false);

    const u03 = resumen.filas.find((f) => f.busId === "u03")!;
    expect(u03.estadoMantenimiento).toBe("AL_DIA");
    expect(u03.consumoDesviado).toBe(false);
    expect(u03.ultimoChequeo).toBe("OK");
  });
});
