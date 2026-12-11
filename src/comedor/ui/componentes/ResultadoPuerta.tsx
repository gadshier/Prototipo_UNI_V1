import { MapPin, ScanLine } from "lucide-react";
import {
  formatearHora,
  type Beneficiario,
  type Entrega,
  type Motivo,
  type Reserva,
  type Turno,
} from "@/comedor/aplicacion";
import { ChipEstado, type TonoEstado } from "@/compartido/componentes/ChipEstado";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import { nombreModalidad } from "./etiquetas";

export type ResultadoPuertaEstado =
  | null
  | {
      tipo: "DIGITAL_OK";
      codigoLeido: string;
      reserva: Reserva;
      beneficiario: Beneficiario;
      turno: Turno;
    }
  | {
      tipo: "CONVENCIONAL_OK";
      entrega: Entrega;
      nombrePersona?: string;
    }
  | {
      tipo: "RECHAZO";
      codigoLeido: string;
      motivo: Motivo;
      mensaje: string;
    };

const FONDO_POR_TONO: Record<TonoEstado, string> = {
  verde: "border-verde-borde bg-verde-suave text-verde-texto",
  ambar: "border-ambar-borde bg-ambar-suave text-ambar-texto",
  rojo: "border-rojo-borde bg-rojo-suave text-rojo-texto",
  gris: "border-gris-borde bg-gris-suave text-gris-texto",
  acento: "border-acento-borde bg-acento-suave text-acento-fuerte",
};

function encabezadoRechazo(motivo: Motivo): { tono: TonoEstado; titulo: string } {
  switch (motivo) {
    case "YA_ENTREGADA":
      return { tono: "rojo", titulo: "YA UTILIZADA" };
    case "CODIGO_NO_VALIDO":
    case "NO_EXISTE":
      return { tono: "rojo", titulo: "CÓDIGO NO VÁLIDO" };
    case "SIN_RESERVA":
      return { tono: "ambar", titulo: "SIN RESERVA" };
    case "RESERVA_NO_VIGENTE":
      return { tono: "ambar", titulo: "RESERVA NO VIGENTE" };
    case "SIN_CUPO":
      return { tono: "rojo", titulo: "SIN CUPO" };
    case "SERVICIO_NO_ABIERTO":
      return { tono: "gris", titulo: "SERVICIO PLANIFICADO" };
    case "YA_TIENE_RACION":
      return { tono: "ambar", titulo: "TIENE RESERVA" };
    default:
      return { tono: "rojo", titulo: "NO PERMITIDO" };
  }
}

/** Título grande del rechazo. Por defecto el mensaje de la lógica; SIN_RESERVA usa un texto sin jerga de la puerta. */
function tituloRechazo(motivo: Motivo, mensaje: string): string {
  if (motivo === "SIN_RESERVA") return "No tiene reserva en este servicio";
  return mensaje;
}

/** Explicación bajo el título: todo rechazo tiene una (nunca un párrafo vacío). */
const EXPLICACION_RECHAZO: Record<Motivo, string> = {
  YA_ENTREGADA: "Esta persona ya recibió su ración en el servicio actual.",
  CODIGO_NO_VALIDO: "Verifica que el código de reserva tenga formato R-000000 o el carnet 8 dígitos y una letra.",
  NO_EXISTE: "Verifica que el código de reserva tenga formato R-000000 o el carnet 8 dígitos y una letra.",
  RESERVA_NO_VIGENTE: "La reserva fue cancelada, venció o corresponde a otro servicio.",
  SIN_RESERVA: "El carnet es válido, pero no reservó en la app. Invítalo a reservar desde su celular.",
  SIN_CUPO: "El servicio ya alcanzó el total de raciones disponibles.",
  SERVICIO_NO_ABIERTO: "Este servicio aún no abre. Elige el servicio en curso o abre sus reservas desde Administración.",
  YA_TIENE_RACION: "Tiene una reserva confirmada: pasa su carnet o el QR de su reserva por el lector.",
  TURNO_LLENO: "No se registró ninguna entrega.",
  MOTIVO_VACIO: "No se registró ninguna entrega.",
  BAJO_LO_COMPROMETIDO: "No se registró ninguna entrega.",
  HORAS_INCOHERENTES: "No se registró ninguna entrega.",
  TRANSICION_NO_PERMITIDA: "No se registró ninguna entrega.",
  ESPERA_VACIA: "No se registró ninguna entrega.",
  YA_EN_ESPERA: "No se registró ninguna entrega.",
};

/** Explicación de SIN_RESERVA cuando la atención convencional está visible (interruptor de la puerta). */
const EXPLICACION_SIN_RESERVA_CON_EXCEPCION =
  "El carnet es válido, pero no reservó en la app. Invítalo a reservar; si no puede, atiéndelo como excepción.";

type Props = {
  resultado: ResultadoPuertaEstado;
  /** Sin esta función no se ofrece «Atender sin reserva (excepción)» (atención convencional oculta). */
  alOfrecerConvencional?: (carnetSugerido?: string) => void;
};

/**
 * Panel de resultado a pantalla grande para la terminal de puerta.
 * Sin animación de entrada para respuesta inmediata en lecturas continuas.
 */
export function ResultadoPuerta({ resultado, alOfrecerConvencional }: Props) {
  if (!resultado) {
    return (
      <section
        aria-live="polite"
        className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-tarjeta border border-dashed border-linea-fuerte bg-superficie p-8 text-center"
      >
        <div className="grid size-14 place-items-center rounded-full bg-hundida text-texto-suave">
          <ScanLine aria-hidden className="size-7" strokeWidth={1.75} />
        </div>
        <div className="max-w-md space-y-1">
          <p className="font-display text-titulo font-bold text-texto">Listo para verificar</p>
          <p className="text-cuerpo text-texto-suave">
            El estudiante ya reservó en la app: pasa su carnet por el lector o escribe el código de su QR y presiona
            Enter.
          </p>
        </div>
      </section>
    );
  }

  if (resultado.tipo === "DIGITAL_OK") {
    const { reserva, beneficiario, turno } = resultado;
    const paraLlevar = reserva.modalidad === "LLEVAR";

    return (
      <section
        aria-live="polite"
        className={cn("flex min-h-64 flex-col justify-between gap-5 rounded-tarjeta border-2 p-6", FONDO_POR_TONO.verde)}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ChipEstado tono="verde" texto="VÁLIDA" tamano="grande" />
          <span className="cifras text-subtitulo font-semibold">{reserva.codigo}</span>
        </div>

        <div className="space-y-1">
          <p className="font-display text-titulo-xl font-bold text-texto">{beneficiario.nombre}</p>
          <p className="cifras text-subtitulo font-semibold text-texto-suave">Carnet · {beneficiario.codigo}</p>
        </div>

        <dl className="grid gap-3 rounded-control border border-verde-borde bg-superficie p-4 text-texto @md:grid-cols-2">
          <div>
            <dt className="text-nota text-texto-suave">Turno</dt>
            <dd className="cifras text-subtitulo font-semibold">
              {formatearHora(turno.inicio)} – {formatearHora(turno.fin)}
            </dd>
          </div>
          <div>
            <dt className="text-nota text-texto-suave">Modalidad</dt>
            <dd className="text-subtitulo font-semibold">{nombreModalidad(reserva.modalidad)}</dd>
          </div>
          {paraLlevar && (
            <div className="flex items-start gap-2 rounded-sm bg-acento-suave px-3 py-2 text-acento-fuerte @md:col-span-2">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
              <div>
                <p className="text-cuerpo-sm font-semibold">Punto de retiro: ventanilla para llevar (módulo lateral)</p>
              </div>
            </div>
          )}
        </dl>
      </section>
    );
  }

  if (resultado.tipo === "CONVENCIONAL_OK") {
    const { entrega, nombrePersona } = resultado;
    const paraLlevar = entrega.modalidad === "LLEVAR";

    return (
      <section
        aria-live="polite"
        className={cn("flex min-h-64 flex-col justify-between gap-5 rounded-tarjeta border-2 p-6", FONDO_POR_TONO.verde)}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ChipEstado tono="verde" texto="VÁLIDA · CONVENCIONAL" tamano="grande" />
          <span className="cifras text-subtitulo font-semibold">{formatearHora(entrega.hora)}</span>
        </div>

        <div className="space-y-1">
          <p className="font-display text-titulo-xl font-bold text-texto">
            {nombrePersona ?? "Persona sin identificar"}
          </p>
          <p className="cifras text-subtitulo font-semibold text-texto-suave">
            {entrega.beneficiario ? `Carnet · ${entrega.beneficiario}` : "Entrega convencional sin carnet"}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-verde-borde bg-superficie p-4 text-texto">
          <div>
            <p className="text-nota text-texto-suave">Modalidad</p>
            <p className="text-subtitulo font-semibold">{nombreModalidad(entrega.modalidad)}</p>
          </div>
          {paraLlevar && (
            <p className="flex items-center gap-1.5 text-cuerpo-sm font-semibold text-acento-fuerte">
              <MapPin aria-hidden className="size-4 shrink-0" strokeWidth={2} />
              Punto de retiro: ventanilla para llevar
            </p>
          )}
        </div>
      </section>
    );
  }

  const { tono, titulo } = encabezadoRechazo(resultado.motivo);
  const esCarnet = /^\d{8}[A-Z]$/i.test(resultado.codigoLeido.trim());
  const ofrecerConvencional = resultado.motivo === "SIN_RESERVA" ? alOfrecerConvencional : undefined;
  const explicacion = ofrecerConvencional ? EXPLICACION_SIN_RESERVA_CON_EXCEPCION : EXPLICACION_RECHAZO[resultado.motivo];

  // Una sola columna alineada a la izquierda: estado, título, explicación y código leído
  // (antes el código quedaba suelto en la esquina derecha, lejos del texto).
  return (
    <section
      aria-live="polite"
      className={cn("flex min-h-64 min-w-0 flex-col items-start gap-4 rounded-tarjeta border-2 p-6", FONDO_POR_TONO[tono])}
    >
      <ChipEstado tono={tono} texto={titulo} tamano="grande" />

      <div className="w-full min-w-0 space-y-2">
        <p className="font-display text-titulo-xl font-bold text-texto">
          {tituloRechazo(resultado.motivo, resultado.mensaje)}
        </p>
        <p className="text-cuerpo text-texto">{explicacion}</p>
      </div>

      {resultado.codigoLeido && (
        <p className="flex w-full min-w-0 items-baseline gap-2 text-cuerpo-sm text-texto-suave">
          <span className="shrink-0">Código leído</span>
          <span className="cifras min-w-0 truncate font-semibold text-texto" title={resultado.codigoLeido}>
            {resultado.codigoLeido}
          </span>
        </p>
      )}

      {ofrecerConvencional && (
        <div>
          <Button
            type="button"
            size="lg"
            onClick={() => ofrecerConvencional(esCarnet ? resultado.codigoLeido.trim().toUpperCase() : undefined)}
          >
            Atender sin reserva (excepción)
          </Button>
        </div>
      )}
    </section>
  );
}
