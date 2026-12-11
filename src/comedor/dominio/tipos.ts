// Tipos del dominio del Comedor.
// Las horas son minutos desde las 00:00 (`number`); `formatearHora` da `HH:mm`.

export type Fecha = "HOY" | "MANANA";
export type TipoServicio = "DESAYUNO" | "ALMUERZO" | "CENA";
/** Estado guardado. «COMPLETO» nunca se guarda: se deriva (ver `estadoMostrado`). */
export type EstadoServicio = "PLANIFICADO" | "ABIERTO" | "CERRADO";
export type Modalidad = "COMEDOR" | "LLEVAR";
export type EstadoReserva = "CONFIRMADA" | "ENTREGADA" | "CANCELADA" | "VENCIDA";
export type CanalEntrega = "DIGITAL" | "CONVENCIONAL";
export type EstadoEspera = "EN_ESPERA" | "OFERTA_ENVIADA" | "ACEPTADA";

export type Nutricion = { kcal: number; proteinas: number; carbohidratos: number; grasas: number };

/** Componentes del menú y ficha nutricional de muestra. */
export type Menu = {
  entrada?: string;
  segundo: string;
  refresco: string;
  postre: string;
  nutricion: Nutricion;
};

export type Turno = { id: string; inicio: number; fin: number; capacidad: number };

export type Servicio = {
  id: string;
  fecha: Fecha;
  tipo: TipoServicio;
  estado: EstadoServicio;
  planificadas: number;
  turnos: Turno[];
  menu: Menu;
  /** Texto informativo (`HH:mm`); no cambia nada por sí solo. */
  abreReservas: string;
  /** Texto informativo (`HH:mm`); no cambia nada por sí solo. */
  cierraReservas: string;
  horaServicio: number;
};

/** `codigo` es el código único del estudiante: lo que lleva el código de barras del carnet. */
export type Beneficiario = { codigo: string; nombre: string };

export type Reserva = {
  codigo: string;
  beneficiario: string;
  servicioId: string;
  modalidad: Modalidad;
  turnoId: string;
  estado: EstadoReserva;
  creadaEn: number;
  cerradaEn?: number;
  /** Código de la reserva vencida que liberó esta ración (P1). */
  reasignadaDe?: string;
};

/** `beneficiario` ausente = entrega «sin identificar». */
export type Entrega = {
  id: string;
  servicioId: string;
  beneficiario?: string;
  canal: CanalEntrega;
  modalidad: Modalidad;
  hora: number;
  reservaCodigo?: string;
};

/** No retiene ración. */
export type Intencion = { beneficiario: string; servicioId: string };

export type EntradaEspera = {
  beneficiario: string;
  servicioId: string;
  orden: number;
  estado: EstadoEspera;
};

export type Ajuste = { servicioId: string; cantidad: number; motivo: string; actor: string; hora: number };

export type TipoEvento =
  | "RESERVA_CREADA"
  | "RESERVA_CANCELADA"
  | "RESERVA_VENCIDA"
  | "ENTREGA_DIGITAL"
  | "ENTREGA_CONVENCIONAL"
  | "VALIDACION_RECHAZADA"
  | "INTENCION_MARCADA"
  | "INTENCION_RETIRADA"
  | "ESPERA_UNIDO"
  | "SERVICIO_ABIERTO"
  | "SERVICIO_CERRADO"
  | "SERVICIO_EN_CURSO"
  | "ALTA_DEMANDA"
  | "DOS_A_LA_VEZ"
  | "OFERTA_ACEPTADA"
  | "CAPACIDAD_AJUSTADA"
  | "TURNO_EDITADO"
  | "AVISO_LIBERADAS";

/** Registro de la bitácora. `actor` = rol activo, o «Sistema» en la semilla. */
export type Evento = {
  hora: number;
  actor: string;
  tipo: TipoEvento;
  detalle: string;
  servicioId?: string;
  reservaCodigo?: string;
};

/** Aviso simulado «Hay raciones liberadas» (P1). */
export type AvisoLiberadas = { servicioId: string; hora: number };

export type EstadoComedor = {
  version: number;
  /** Reloj de demostración (minutos). No corre solo: +1 por operación con éxito. */
  reloj: number;
  /** Código de la estudiante en sesión. */
  sesion: string;
  servicioEnCursoId: string;
  servicios: Servicio[];
  beneficiarios: Beneficiario[];
  reservas: Reserva[];
  entregas: Entrega[];
  intenciones: Intencion[];
  espera: EntradaEspera[];
  ajustes: Ajuste[];
  eventos: Evento[];
  siguienteReserva: number;
  siguienteFicticio: number;
  /** `null` cuando no hay aviso (clave siempre presente para que el reinicio lo borre). */
  avisoLiberadas: AvisoLiberadas | null;
  /**
   * Añadido A2. Menús editados en «Menús por fecha», por clave `AAAA-MM-DD|TIPO`. Solo se guarda lo
   * editado: lo demás se deriva (ver `menus.ts`). Empieza `undefined` (= sin ediciones): así un estado
   * guardado por la versión anterior, que no trae esta clave, se sigue aceptando sin perder nada.
   */
  menusPorFecha?: Record<string, MenuGuardado>;
  /** Añadido A2. Decisión sobre cada no recogido, por código de reserva. `undefined` = ninguna. */
  decisionesNoRecogidos?: Record<string, DecisionNoRecogido>;
};

/* ---------- Añadido A2: menús por fecha y no recogidos ---------- */

/** Estado guardado de un menú. «Servido» nunca se guarda: se deriva de la fecha (días pasados). */
export type EstadoMenuGuardado = "BORRADOR" | "PROGRAMADO" | "PUBLICADO";
export type EstadoMenu = EstadoMenuGuardado | "SERVIDO";
export type AccionMenu = "BORRADOR" | "PROGRAMAR" | "PUBLICAR";

/** Platos de un menú del calendario (texto libre). */
export type PlatosMenu = { entrada: string; principal: string; bebidaPostre: string };

export type MenuGuardado = { platos: PlatosMenu; estado: EstadoMenuGuardado };

export type DecisionNoRecogido = "JUSTIFICACION_ACEPTADA" | "FALTA_REGISTRADA";
export type EstadoNoRecogido = "POR_REVISAR" | DecisionNoRecogido;

export type Motivo =
  | "NO_EXISTE"
  | "SERVICIO_NO_ABIERTO"
  | "SIN_CUPO"
  | "TURNO_LLENO"
  | "YA_TIENE_RACION"
  | "CODIGO_NO_VALIDO"
  | "YA_ENTREGADA"
  | "SIN_RESERVA"
  | "RESERVA_NO_VIGENTE"
  | "MOTIVO_VACIO"
  | "BAJO_LO_COMPROMETIDO"
  | "HORAS_INCOHERENTES"
  | "TRANSICION_NO_PERMITIDA"
  | "ESPERA_VACIA"
  | "YA_EN_ESPERA";

export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; motivo: Motivo; mensaje: string };

/** Forma de toda regla del dominio: `(estado, argumentos) → { estado, resultado }`. */
export type Salida<T = object> = { estado: EstadoComedor; resultado: Resultado<T> };

export type Contadores = {
  planificadas: number;
  capacidad: number;
  retenidas: number;
  entregadas: number;
  entregadasDigital: number;
  entregadasConvencional: number;
  /** Entregas (digitales y convencionales) en modalidad para llevar. */
  paraLlevar: number;
  disponibles: number;
  noShow: number;
  canceladas: number;
};

export type EstadoMostrado = EstadoServicio | "COMPLETO";
export type NivelDisponibilidad = "HAY" | "POCAS" | "AGOTADO";
