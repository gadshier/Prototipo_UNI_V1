"use client";

import { formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { etiquetaEvento, tituloServicio } from "./etiquetas";
import { Desplegable } from "./Desplegable";
import { plural } from "./plural";

type FilaCambio = {
  id: string;
  hora: number;
  actor: string;
  accion: string;
  servicioNombre: string;
  motivo: string;
};

const EVENTOS_GESTION = new Set(["TURNO_EDITADO", "SERVICIO_ABIERTO", "SERVICIO_CERRADO", "AVISO_LIBERADAS"]);

/** Registro de cambios de capacidad, turnos y estado de servicio (actor, acción, hora, motivo). Desplegable, cerrado al inicio. */
export function TablaRegistroCambios() {
  const ajustes = useComedor((e) => e.ajustes);
  const servicios = useComedor((e) => e.servicios);
  const eventos = useComedor((e) => selectores.bitacora(e, 100));

  const nombreServicio = (servicioId?: string) => {
    const s = servicios.find((item) => item.id === servicioId);
    return s ? tituloServicio(s) : servicioId ?? "—";
  };

  const cambiosAjustes: FilaCambio[] = ajustes.map((aj, indice) => {
    const signo = aj.cantidad > 0 ? "+" : "";
    return {
      id: `aj-${aj.hora}-${aj.servicioId}-${indice}`,
      hora: aj.hora,
      actor: aj.actor,
      accion: `Capacidad ${signo}${aj.cantidad}`,
      servicioNombre: nombreServicio(aj.servicioId),
      motivo: aj.motivo,
    };
  });

  const cambiosEventos: FilaCambio[] = eventos
    .filter((ev) => EVENTOS_GESTION.has(ev.tipo))
    .map((ev, indice) => ({
      id: `ev-${ev.hora}-${ev.tipo}-${indice}`,
      hora: ev.hora,
      actor: ev.actor,
      accion: etiquetaEvento(ev.tipo),
      servicioNombre: nombreServicio(ev.servicioId),
      motivo: ev.detalle,
    }));

  const filas = [...cambiosAjustes, ...cambiosEventos].sort((a, b) => b.hora - a.hora);

  return (
    <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <Desplegable
        titulo="Registro de cambios"
        encabezado="h2"
        resumen={plural(filas.length, "registro", "registros")}
        claseCuerpo="max-h-96 overflow-y-auto rounded-control border border-linea"
        etiquetaCuerpo="Registro de cambios (desplazable)"
      >
      {filas.length === 0 ? (
        <EstadoVacio
          titulo="Sin cambios registrados todavía"
          descripcion="Los ajustes de capacidad y las ediciones de turnos aparecerán aquí con actor, hora y motivo."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hora</TableHead>
              <TableHead className="hidden md:table-cell">Actor</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead className="hidden md:table-cell">Servicio</TableHead>
              <TableHead>Motivo o detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <TableRow key={fila.id}>
                <TableCell className="cifras font-semibold">{formatearHora(fila.hora)}</TableCell>
                <TableCell className="hidden font-medium text-texto md:table-cell">{fila.actor}</TableCell>
                <TableCell className="whitespace-normal text-texto">
                  <span className="font-semibold">{fila.accion}</span>
                  <span className="block text-nota text-texto-suave md:hidden">
                    {fila.actor} · {fila.servicioNombre}
                  </span>
                </TableCell>
                <TableCell className="hidden text-texto-suave md:table-cell">{fila.servicioNombre}</TableCell>
                <TableCell className="whitespace-normal break-words text-texto">{fila.motivo}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      </Desplegable>
    </section>
  );
}
