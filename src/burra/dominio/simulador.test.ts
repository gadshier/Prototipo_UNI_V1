import { describe, expect, it } from "vitest";
import {
  FACTOR_NORMAL,
  RELOJ_INICIAL_S,
  UMBRAL_SIN_SENAL_S,
  VELOCIDAD_BUS_MPS,
} from "./constantes";
import {
  calcularAcumulado,
  posicionBusEnMapa,
  posicionEnTrazado,
} from "./geometria";
import {
  avanzar,
  estadoMostrado,
  etaPorParadero,
  proximoBus,
  sinSenal,
} from "./simulador";
import type { Bus, EstadoBurra, Ruta } from "./tipos";

const TRAZADO_PRUEBA: [number, number][] = [
  [-12.0, -77.0],
  [-12.0, -77.05],
  [-12.0, -77.1],
];

const ACUMULADO_PRUEBA = calcularAcumulado(TRAZADO_PRUEBA);
const LONGITUD_PRUEBA = Math.round(ACUMULADO_PRUEBA[ACUMULADO_PRUEBA.length - 1]);

const RUTA_PRUEBA: Ruta = {
  id: "ruta-1",
  nombre: "Ruta de prueba",
  color: "#2563EB",
  trazado: TRAZADO_PRUEBA,
  acumulado: ACUMULADO_PRUEBA,
  longitud: LONGITUD_PRUEBA,
  paraderos: [
    {
      id: "p-1",
      nombre: "Paradero 1",
      posicion: TRAZADO_PRUEBA[0],
      distanciaEnRuta: 0,
    },
    {
      id: "p-2",
      nombre: "Paradero 2",
      posicion: TRAZADO_PRUEBA[1],
      distanciaEnRuta: Math.round(ACUMULADO_PRUEBA[1]),
    },
    {
      id: "p-3",
      nombre: "Paradero 3",
      posicion: TRAZADO_PRUEBA[2],
      distanciaEnRuta: LONGITUD_PRUEBA,
    },
  ],
  horarios: { manana: ["06:00"], noche: ["21:00"] },
  recorridoConfirmado: false,
};

const RUTAS_PRUEBA = [RUTA_PRUEBA];

function crearBusPrueba(parcial: Partial<Bus> = {}): Bus {
  return {
    id: "b1",
    numeroUnidad: "01",
    tipo: "BUS",
    rutaId: "ruta-1",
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

function crearEstadoPrueba(buses: Bus[]): EstadoBurra {
  return {
    version: 3,
    reloj: RELOJ_INICIAL_S,
    reproduciendo: true,
    factorReloj: FACTOR_NORMAL,
    buses,
    incidencias: [],
    avisos: [],
    eventos: [],
    preferencias: {
      rutaId: "ruta-1",
      paraderoId: "p-2",
      favorito: "p-2",
      sentido: "HACIA_UNI",
      turno: "MANANA",
    },
    viajesBase: 10,
    viajesIniciados: 0,
    siguienteId: 1,
    turnoConductor: {
      estado: "INICIADO",
      busId: buses[0]?.id ?? "b1",
      rutaId: "ruta-1",
      sentido: "HACIA_UNI",
      horometroInicial: 1000,
      combustibleInicial: 75,
      horaInicio: RELOJ_INICIAL_S - 600,
      chequeo: [],
      ultimoCierre: null,
    },
    avisoParadero: null,
    mantenimientoFlota: buses.map((b) => ({
      busId: b.id,
      horometro: 1000,
      ultimoMantenimientoH: 750,
      consumoGalHora: 3.5,
      ultimoChequeo: "OK",
      chequeoObservaciones: 0,
      chequeoNota: "",
      horaChequeo: RELOJ_INICIAL_S - 600,
    })),
  };
}

describe("Simulador P0 (§8 pruebas 1-7, 14, 18)", () => {
  it("1. es determinista y avanzar(e, a + b) === avanzar(avanzar(e, a), b) incluso con retraso y vuelta", () => {
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", avance: LONGITUD_PRUEBA - 100 }),
      crearBusPrueba({ id: "b2", avance: 500, retrasoRestante: 20 }),
    ]);

    const directo1 = avanzar(estado, 45, RUTAS_PRUEBA);
    const directo2 = avanzar(estado, 45, RUTAS_PRUEBA);
    expect(directo1).toEqual(directo2);

    const enDosPasos = avanzar(
      avanzar(estado, 15, RUTAS_PRUEBA),
      30,
      RUTAS_PRUEBA,
    );
    expect(enDosPasos).toEqual(directo1);
  });

  it("2. bus EN_RUTA avanza 8*s metros y su ETA al paradero siguiente disminuye sin ser negativo", () => {
    const estado = crearEstadoPrueba([crearBusPrueba({ id: "b1", avance: 1000 })]);
    const etaAntes = proximoBus(estado, "ruta-1", "p-2", "HACIA_UNI", RUTAS_PRUEBA);
    expect(etaAntes.tipo).toBe("EN_CAMINO");
    if (etaAntes.tipo !== "EN_CAMINO") return;

    const s = 30;
    const despues = avanzar(estado, s, RUTAS_PRUEBA);
    expect(despues.buses[0].avance).toBe(1000 + VELOCIDAD_BUS_MPS * s);

    const etaDespues = proximoBus(despues, "ruta-1", "p-2", "HACIA_UNI", RUTAS_PRUEBA);
    expect(etaDespues.tipo).toBe("EN_CAMINO");
    if (etaDespues.tipo !== "EN_CAMINO") return;

    expect(etaDespues.segundos).toBeLessThan(etaAntes.segundos);
    expect(etaDespues.segundos).toBeGreaterThanOrEqual(0);
  });

  it("3. bus que superó un paradero lo deja no pendiente; con un solo bus da YA_PASO", () => {
    const p2Dist = RUTA_PRUEBA.paraderos[1].distanciaEnRuta;
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", avance: p2Dist + 50 }),
    ]);

    const etas = etaPorParadero(estado, "b1", RUTAS_PRUEBA);
    expect(etas.find((e) => e.paradero.id === "p-2")?.segundos).toBeNull();

    expect(proximoBus(estado, "ruta-1", "p-2", "HACIA_UNI", RUTAS_PRUEBA)).toEqual({
      tipo: "YA_PASO",
    });
  });

  it("4. con dos buses en la ruta, proximoBus devuelve el de menor ETA con paradero pendiente", () => {
    const p2Dist = RUTA_PRUEBA.paraderos[1].distanciaEnRuta;
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", avance: p2Dist - 500 }),
      crearBusPrueba({ id: "b2", avance: 200 }),
    ]);

    const prox1 = proximoBus(estado, "ruta-1", "p-2", "HACIA_UNI", RUTAS_PRUEBA);
    expect(prox1.tipo).toBe("EN_CAMINO");
    if (prox1.tipo === "EN_CAMINO") expect(prox1.busId).toBe("b1");

    const estado2 = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", avance: p2Dist + 100 }),
      crearBusPrueba({ id: "b2", avance: 200 }),
    ]);
    const prox2 = proximoBus(estado2, "ruta-1", "p-2", "HACIA_UNI", RUTAS_PRUEBA);
    expect(prox2.tipo).toBe("EN_CAMINO");
    if (prox2.tipo === "EN_CAMINO") expect(prox2.busId).toBe("b2");
  });

  it("5. al llegar a L el bus vuelve a 0 con el mismo sentido", () => {
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", avance: LONGITUD_PRUEBA - 80 }),
    ]);

    const despues = avanzar(estado, 10, RUTAS_PRUEBA);
    expect(despues.buses[0].avance).toBe(0);
    expect(despues.buses[0].sentido).toBe("HACIA_UNI");
  });

  it("6. bus AVERIADO, DETENIDO, FUERA_DE_SERVICIO o sin transmitir no avanza", () => {
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", estado: "AVERIADO", avance: 400 }),
      crearBusPrueba({ id: "b2", estado: "DETENIDO", avance: 500 }),
      crearBusPrueba({ id: "b3", estado: "FUERA_DE_SERVICIO", avance: 600 }),
      crearBusPrueba({ id: "b4", transmite: false, avance: 700 }),
    ]);

    const despues = avanzar(estado, 60, RUTAS_PRUEBA);
    expect(despues.buses.map((b) => b.avance)).toEqual([400, 500, 600, 700]);
  });

  it("7. señal: 120 s exactos no es sin señal; 121 s sí", () => {
    const bus = crearBusPrueba({
      transmite: false,
      ultimaSenal: RELOJ_INICIAL_S,
    });

    expect(sinSenal(bus, RELOJ_INICIAL_S + UMBRAL_SIN_SENAL_S)).toBe(false);
    expect(sinSenal(bus, RELOJ_INICIAL_S + UMBRAL_SIN_SENAL_S + 1)).toBe(true);
  });

  it("18. RETORNO: posición y paradero pendiente se calculan con L - ...", () => {
    const busRetorno = crearBusPrueba({
      id: "ret-1",
      sentido: "RETORNO",
      avance: 1000,
    });
    const estado = crearEstadoPrueba([busRetorno]);

    expect(posicionBusEnMapa(RUTA_PRUEBA, busRetorno)).toEqual(
      posicionEnTrazado(RUTA_PRUEBA, LONGITUD_PRUEBA - 1000),
    );
    // Control: en HACIA_UNI la misma distancia daría otra posición.
    expect(posicionBusEnMapa(RUTA_PRUEBA, busRetorno)).not.toEqual(
      posicionEnTrazado(RUTA_PRUEBA, 1000),
    );

    // Paradero final (p-3) tiene d = L - L = 0 < 1000 -> YA_PASO
    expect(proximoBus(estado, "ruta-1", "p-3", "RETORNO", RUTAS_PRUEBA)).toEqual({
      tipo: "YA_PASO",
    });

    // Paradero inicial (p-1) tiene d = L - 0 = L >= 1000 -> pendiente
    const proxOrigen = proximoBus(estado, "ruta-1", "p-1", "RETORNO", RUTAS_PRUEBA);
    expect(proxOrigen.tipo).toBe("EN_CAMINO");
    if (proxOrigen.tipo === "EN_CAMINO") {
      expect(proxOrigen.segundos).toBe((LONGITUD_PRUEBA - 1000) / VELOCIDAD_BUS_MPS);
    }
  });

  it("7c. señal: todo bus que transmite refresca ultimaSenal (múltiplo de 10) aunque no se mueva", () => {
    const estado = crearEstadoPrueba([
      crearBusPrueba({ id: "b1", estado: "EN_RUTA" }),
      crearBusPrueba({ id: "b2", estado: "DETENIDO", viajeIniciado: false }),
      crearBusPrueba({ id: "b3", estado: "AVERIADO" }),
      crearBusPrueba({ id: "b4", estado: "FUERA_DE_SERVICIO" }),
      crearBusPrueba({ id: "b5", transmite: false }),
    ]);

    const despues = avanzar(estado, 307, RUTAS_PRUEBA);
    const esperada = Math.floor((RELOJ_INICIAL_S + 307) / 10) * 10;
    for (const id of ["b1", "b2", "b3", "b4"]) {
      const bus = despues.buses.find((b) => b.id === id)!;
      expect(bus.ultimaSenal).toBe(esperada);
      expect(bus.ultimaSenal % 10).toBe(0);
    }
    expect(despues.buses.find((b) => b.id === "b5")!.ultimaSenal).toBe(RELOJ_INICIAL_S);
    expect(estadoMostrado(despues.buses[1], despues)).toBe("DETENIDO");
    expect(estadoMostrado(despues.buses[2], despues)).toBe("AVERIADO");
  });

  it("7d. señal: los buses de una ruta cancelada no se mueven pero siguen transmitiendo", () => {
    const base = crearEstadoPrueba([crearBusPrueba({ id: "b1", avance: 1000 })]);
    const estado: EstadoBurra = {
      ...base,
      incidencias: [
        {
          id: "inc-1",
          rutaId: "ruta-1",
          tipo: "CANCELACION",
          estado: "ABIERTA",
          prioridad: "URGENTE",
          descripcion: "Cancelada",
          creadaEn: RELOJ_INICIAL_S,
        },
      ],
    };
    const despues = avanzar(estado, 300, RUTAS_PRUEBA);
    expect(despues.buses[0].avance).toBe(1000);
    expect(despues.buses[0].ultimaSenal).toBe(RELOJ_INICIAL_S + 300);
    expect(sinSenal(despues.buses[0], despues.reloj)).toBe(false);
  });

  it("1b. avanzar(e, a + b) === avanzar(avanzar(e, a), b) con buses quietos y relojes no múltiplos de 10", () => {
    const estado = {
      ...crearEstadoPrueba([
        crearBusPrueba({ id: "b1", estado: "DETENIDO" }),
        crearBusPrueba({ id: "b2", estado: "AVERIADO" }),
        crearBusPrueba({ id: "b3", avance: 300, retrasoRestante: 7 }),
      ]),
      reloj: RELOJ_INICIAL_S + 3,
    };
    expect(avanzar(avanzar(estado, 13, RUTAS_PRUEBA), 29, RUTAS_PRUEBA)).toEqual(
      avanzar(estado, 42, RUTAS_PRUEBA),
    );
  });

  it("19. estadoMostrado respeta la prioridad AVERIADO > SIN_SENAL > RETRASADO > guardado", () => {
    const estado = crearEstadoPrueba([]);
    const viejo = RELOJ_INICIAL_S - (UMBRAL_SIN_SENAL_S + 1);
    const todo = crearBusPrueba({
      estado: "AVERIADO",
      transmite: false,
      ultimaSenal: viejo,
      retrasoRestante: 60,
    });
    expect(estadoMostrado(todo, estado)).toBe("AVERIADO");
    expect(estadoMostrado({ ...todo, estado: "EN_RUTA" }, estado)).toBe("SIN_SENAL");
    expect(
      estadoMostrado({ ...todo, estado: "EN_RUTA", ultimaSenal: RELOJ_INICIAL_S }, estado),
    ).toBe("RETRASADO");
    expect(
      estadoMostrado(
        { ...todo, estado: "DETENIDO", ultimaSenal: RELOJ_INICIAL_S, retrasoRestante: 0 },
        estado,
      ),
    ).toBe("DETENIDO");
  });
});
