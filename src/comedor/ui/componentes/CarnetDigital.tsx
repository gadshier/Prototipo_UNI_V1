"use client";

import Barcode from "react-barcode";
import { QRCodeSVG } from "qrcode.react";
import { IdCard, QrCode } from "lucide-react";
import { formatearHora, type Reserva, type Servicio, type Turno } from "@/comedor/aplicacion";
import { nombreModalidad, tituloServicio } from "./etiquetas";

type Props = {
  reserva: Reserva;
  servicio: Servicio;
  turno?: Turno;
  nombreEstudiante: string;
  codigoEstudiante: string;
};

/**
 * Pase digital de la estudiante: código QR de la reserva y carnet universitario
 * simulado con código de barras Code 128.
 */
export function CarnetDigital({ reserva, servicio, turno, nombreEstudiante, codigoEstudiante }: Props) {
  const horarioTurno = turno ? `${formatearHora(turno.inicio)} – ${formatearHora(turno.fin)}` : "Turno asignado";

  return (
    <div className="flex flex-col gap-4">
      {/* Tarjeta de reserva con QR grande */}
      <section className="flex flex-col items-center gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        <div className="flex w-full items-center justify-between gap-2 border-b border-linea pb-3">
          <div className="flex items-center gap-2 text-cuerpo-sm font-semibold text-texto">
            <QrCode aria-hidden className="size-4 text-acento" strokeWidth={1.75} />
            <span>Código de reserva</span>
          </div>
          <span className="cifras text-subtitulo font-semibold text-acento">{reserva.codigo}</span>
        </div>

        <div className="rounded-control border border-linea bg-superficie p-3">
          <QRCodeSVG
            value={reserva.codigo}
            size={180}
            level="M"
            bgColor="transparent"
            fgColor="var(--texto)"
            title={`Código QR de reserva ${reserva.codigo}`}
          />
        </div>

        <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-2 border-t border-linea pt-3 text-cuerpo-sm">
          <div>
            <dt className="text-nota text-texto-suave">Servicio</dt>
            <dd className="font-semibold text-texto">{tituloServicio(servicio)}</dd>
          </div>
          <div>
            <dt className="text-nota text-texto-suave">Horario de turno</dt>
            <dd className="cifras font-semibold text-texto">{horarioTurno}</dd>
          </div>
          <div>
            <dt className="text-nota text-texto-suave">Modalidad</dt>
            <dd className="font-semibold text-texto">{nombreModalidad(reserva.modalidad)}</dd>
          </div>
          <div>
            <dt className="text-nota text-texto-suave">Registrada</dt>
            <dd className="cifras font-semibold text-texto">{formatearHora(reserva.creadaEn)}</dd>
          </div>
        </dl>
      </section>

      {/* Carnet digital UNI con código de barras Code 128 (momento de color granate) */}
      <section className="overflow-hidden rounded-tarjeta border border-linea bg-superficie shadow-1">
        <div className="bg-acento px-5 py-4 text-sobre-acento">
          <div className="flex items-center justify-between gap-2">
            <p className="titulo-seccion text-cuerpo tracking-wide">Comedor UNI</p>
            <span className="flex items-center gap-1.5 text-nota text-oro">
              <IdCard aria-hidden className="size-4" strokeWidth={1.75} />
              Carnet de muestra
            </span>
          </div>
          <p className="mt-2 font-display text-subtitulo font-semibold">{nombreEstudiante}</p>
          <p className="cifras text-cuerpo-sm text-oro">Código UNI · {codigoEstudiante}</p>
        </div>

        <div className="flex flex-col items-center gap-2 px-4 py-4">
          <div className="flex max-w-full justify-center overflow-hidden rounded-control border border-linea bg-superficie px-3 py-2">
            <Barcode
              value={codigoEstudiante}
              format="CODE128"
              renderer="svg"
              width={1.7}
              height={54}
              margin={0}
              fontSize={14}
              background="transparent"
              lineColor="var(--texto)"
              displayValue
            />
          </div>
          <p className="text-center text-cuerpo-sm font-semibold text-acento-fuerte">
            Tu carnet queda habilitado: pásalo en la puerta
          </p>
        </div>
      </section>
    </div>
  );
}
