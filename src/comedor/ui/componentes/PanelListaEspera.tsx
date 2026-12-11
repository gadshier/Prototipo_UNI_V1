"use client";

import { UserCheck } from "lucide-react";
import { toast } from "sonner";
import { MENSAJES, acciones, type EntradaEspera } from "@/comedor/aplicacion";
import { ChipEstado, type TonoEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { plural } from "./plural";

type FilaEspera = EntradaEspera & { nombre: string };

type Props = {
  servicioId: string;
  estadoMostrado: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
  espera: FilaEspera[];
  alReasignar: (codigoReserva: string) => void;
};

function infoEstadoEspera(estado: EntradaEspera["estado"]): { tono: TonoEstado; texto: string } {
  switch (estado) {
    case "EN_ESPERA":
      return { tono: "ambar", texto: "En espera" };
    case "OFERTA_ENVIADA":
      return { tono: "acento", texto: "Oferta enviada" };
    case "ACEPTADA":
      return { tono: "verde", texto: "Aceptada" };
  }
}

/** Lista de espera del servicio y reasignación simulada en un paso. */
export function PanelListaEspera({ servicioId, estadoMostrado, espera, alReasignar }: Props) {
  const ofrecerUnaVez = useAccionUnica(ofrecerYAceptar);

  const pendientes = espera.filter((x) => x.estado === "EN_ESPERA");

  let razonBloqueo: string | null = null;
  if (pendientes.length === 0) {
    razonBloqueo = MENSAJES.ESPERA_VACIA;
  } else if (estadoMostrado === "COMPLETO") {
    razonBloqueo = MENSAJES.SIN_CUPO;
  } else if (estadoMostrado !== "ABIERTO") {
    razonBloqueo = MENSAJES.SERVICIO_NO_ABIERTO;
  }

  function ofrecerYAceptar() {
    const res = acciones.aceptarOfertaDeEspera(servicioId);
    if (!res.ok) {
      toast.error(res.mensaje);
      return;
    }
    const nombre = espera.find((x) => x.beneficiario === res.reserva.beneficiario)?.nombre ?? res.reserva.beneficiario;
    toast.success(`Ración reasignada a ${nombre} (${res.reserva.codigo})`);
    alReasignar(res.reserva.codigo);
  }

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="titulo-seccion text-subtitulo text-texto">Lista de espera</h2>
          <p className="cifras text-nota text-texto-suave">
            {pendientes.length} en espera · {plural(espera.length, "registro", "registros")} en total (simulado)
          </p>
        </div>
        <Button
          type="button"
          disabled={ofrecerUnaVez.ocupado || Boolean(razonBloqueo)}
          aria-describedby={razonBloqueo ? "explicacion-bloqueo-espera" : undefined}
          onClick={() => ofrecerUnaVez.ejecutar()}
        >
          <UserCheck aria-hidden />
          Ofrecer y aceptar (simulado)
        </Button>
      </div>

      {razonBloqueo && (
        <p
          id="explicacion-bloqueo-espera"
          className="rounded-control border border-linea bg-hundida px-3 py-2 text-nota text-texto-suave"
        >
          Botón deshabilitado: {razonBloqueo}
        </p>
      )}

      {espera.length === 0 ? (
        <EstadoVacio
          titulo="Lista de espera vacía"
          descripcion="No hay estudiantes anotados en espera para este servicio."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Estudiante</TableHead>
              <TableHead className="text-right">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {espera.map((entrada) => {
              const chip = infoEstadoEspera(entrada.estado);
              return (
                <TableRow key={`${entrada.beneficiario}-${entrada.orden}`}>
                  <TableCell className="cifras font-semibold">{entrada.orden}</TableCell>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium text-texto">{entrada.nombre}</p>
                    <p className="cifras text-nota text-texto-suave">{entrada.beneficiario}</p>
                  </TableCell>
                  <TableCell className="text-right">
                    <ChipEstado tono={chip.tono} texto={chip.texto} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
