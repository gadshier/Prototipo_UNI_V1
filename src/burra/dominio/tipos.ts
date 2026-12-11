export type Sentido = "HACIA_UNI" | "RETORNO";

export type TurnoHorario = "MANANA" | "NOCHE";

export type TipoBus = "BUS" | "MINIBUS";

export type EstadoBusGuardado =
  | "EN_RUTA"
  | "DETENIDO"
  | "AVERIADO"
  | "FUERA_DE_SERVICIO";

export type EstadoMostrado =
  | "AVERIADO"
  | "SIN_SENAL"
  | "RETRASADO"
  | "EN_RUTA"
  | "DETENIDO"
  | "FUERA_DE_SERVICIO";

export type OcupacionBus = "CON_ESPACIO" | "CASI_LLENO" | "LLENO";

export type Paradero = {
  id: string;
  nombre: string;
  posicion: [number, number];
  distanciaEnRuta: number;
};

export type HorariosRuta = {
  /** Salidas hacia la UNI desde el primer paradero. */
  manana: string[];
  /** Salidas de retorno desde la Puerta 5 UNI. */
  noche: string[];
  /** Horas con fuente pública; las demás son referenciales (de muestra). */
  confirmadas?: string[];
};

export type Ruta = {
  id: string;
  nombre: string;
  color: string;
  trazado: [number, number][];
  acumulado: number[];
  longitud: number;
  paraderos: Paradero[];
  horarios: HorariosRuta;
  recorridoConfirmado: boolean;
};

export type Bus = {
  id: string;
  numeroUnidad: string;
  tipo: TipoBus;
  rutaId: string;
  sentido: Sentido;
  estado: EstadoBusGuardado;
  avance: number;
  transmite: boolean;
  ultimaSenal: number;
  retrasoRestante: number;
  viajeIniciado: boolean;
  conductor: string;
  ocupacion: OcupacionBus;
};

export type BusEnMapa = Bus & {
  posicion: [number, number];
  estadoMostrado: EstadoMostrado;
  segundosDesdeSenal: number;
  nombreRuta: string;
};

export type TipoIncidencia = "AVERIA" | "RETRASO" | "DESVIO" | "CANCELACION";

export type EstadoIncidencia = "ABIERTA" | "EN_REVISION" | "RESUELTA";

export type PrioridadIncidencia = "NORMAL" | "URGENTE";

export type Incidencia = {
  id: string;
  rutaId: string;
  busId?: string;
  tipo: TipoIncidencia;
  estado: EstadoIncidencia;
  prioridad: PrioridadIncidencia;
  descripcion: string;
  busReemplazoId?: string;
  creadaEn: number;
  resueltaEn?: number;
};

export type PrioridadAviso = "INFORMATIVA" | "ADVERTENCIA" | "URGENTE";

export type Aviso = {
  id: string;
  titulo: string;
  texto: string;
  rutaId: string | "TODAS";
  prioridad: PrioridadAviso;
  hora: number;
  incidenciaId?: string;
  leido: boolean;
};

export type Evento = {
  hora: number;
  actor: string;
  accion: string;
  detalle: string;
};

export type PreferenciasBurra = {
  rutaId: string;
  paraderoId: string;
  favorito: string | null;
  sentido: Sentido;
  turno: TurnoHorario;
};

export type ProximoBus =
  | { tipo: "SIN_SERVICIO" }
  | { tipo: "YA_PASO" }
  | { tipo: "EN_CAMINO" | "RETRASADO"; segundos: number; busId: string };

export type Indicadores = {
  enRuta: number;
  detenidas: number;
  averiadas: number;
  sinSenal: number;
  fueraDeServicio: number;
  conIncidencia: number;
  incidenciasAbiertas: number;
  rutasActivas: number;
  viajesDelDia: number;
};

export type EstadoItemChequeo = "PENDIENTE" | "OK" | "OBSERVADO";

export type ItemChequeo = {
  id: string;
  etiqueta: string;
  critico: boolean;
  estado: EstadoItemChequeo;
  nota: string;
};

export type ResumenCierreTurno = {
  busId: string;
  numeroUnidad: string;
  rutaId: string;
  sentido: Sentido;
  horometroInicial: number;
  horometroFinal: number;
  horasRecorridas: number;
  combustibleInicial: number;
  combustibleFinal: number;
  novedades: string;
  horaCierre: number;
};

export type TurnoConductor = {
  estado: "INICIADO" | "CERRADO";
  busId: string;
  rutaId: string;
  sentido: Sentido;
  horometroInicial: number;
  combustibleInicial: number;
  horaInicio: number;
  chequeo: ItemChequeo[];
  ultimoCierre: ResumenCierreTurno | null;
};

export type TipoAvisoParadero = "EN_PARADERO" | "LLEGANDO";

export type AvisoParaderoEstudiante = {
  rutaId: string;
  paraderoId: string;
  tipo: TipoAvisoParadero;
  hora: number;
};

export type RespuestaRapidaConductor = "LLEGO_2_MIN" | "BUS_LLENO" | "DESVIO";

export type ConteoParaderoBase = {
  esperando: number;
  llegando: number;
};

export type ResumenParaderoConductor = {
  paraderoId: string;
  nombre: string;
  esperando: number;
  llegando: number;
  incluyeEstudiante: TipoAvisoParadero | null;
};

export type EstadoMantenimiento = "AL_DIA" | "VENCE_PRONTO" | "VENCIDO";

export type ResultadoChequeoFlota = "OK" | "CON_OBSERVACIONES" | "BLOQUEADA";

export type RegistroMantenimientoBus = {
  busId: string;
  horometro: number;
  ultimoMantenimientoH: number;
  consumoGalHora: number;
  ultimoChequeo: ResultadoChequeoFlota;
  chequeoObservaciones: number;
  chequeoNota: string;
  horaChequeo: number;
};

export type FilaFlotaMantenimiento = {
  busId: string;
  numeroUnidad: string;
  tipo: TipoBus;
  rutaId: string;
  nombreRuta: string;
  conductor: string;
  estadoMostrado: EstadoMostrado;
  horometro: number;
  proximoMantenimientoH: number;
  horasParaMantenimiento: number;
  estadoMantenimiento: EstadoMantenimiento;
  ultimoChequeo: ResultadoChequeoFlota;
  chequeoObservaciones: number;
  chequeoNota: string;
  horaChequeo: number;
  consumoGalHora: number;
  desvioConsumoPct: number;
  consumoDesviado: boolean;
};

export type ResumenFlotaMantenimiento = {
  filas: FilaFlotaMantenimiento[];
  promedioConsumoGalHora: number;
  vencidos: number;
  vencePronto: number;
  chequeoOk: number;
  unidadesDesviadas: number;
};

export type EstadoBurra = {
  version: number;
  reloj: number;
  reproduciendo: boolean;
  factorReloj: number;
  buses: Bus[];
  incidencias: Incidencia[];
  avisos: Aviso[];
  eventos: Evento[];
  preferencias: PreferenciasBurra;
  viajesBase: number;
  viajesIniciados: number;
  siguienteId: number;
  turnoConductor: TurnoConductor;
  avisoParadero: AvisoParaderoEstudiante | null;
  mantenimientoFlota: RegistroMantenimientoBus[];
};

export type Motivo =
  | "NO_EXISTE"
  | "BUS_AVERIADO"
  | "SIN_VIAJE"
  | "VIAJE_YA_INICIADO"
  | "TRANSICION_NO_PERMITIDA"
  | "BUS_NO_DISPONIBLE"
  | "TEXTO_VACIO"
  | "DATO_INVALIDO"
  | "UNIDAD_BLOQUEADA";

export type Resultado<T = object> =
  | ({ ok: true } & T)
  | { ok: false; motivo: Motivo; mensaje: string };
