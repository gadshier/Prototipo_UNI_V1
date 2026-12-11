"use client";

import { toast } from "sonner";
import { accionesGestion, textoReincidencia, type DecisionNoRecogido, type FilaNoRecogido } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Button } from "@/compartido/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { cn } from "@/compartido/utilidades/cn";
import { NOMBRES_TIPO } from "./etiquetas";
import { CHIP_NO_RECOGIDO } from "./etiquetasGestion";

const EXITO: Record<DecisionNoRecogido, string> = {
  JUSTIFICACION_ACEPTADA: "Justificación aceptada",
  FALTA_REGISTRADA: "Falta registrada",
};

function decidir(fila: FilaNoRecogido, decision: DecisionNoRecogido) {
  const r = accionesGestion.decidirNoRecogido(fila.codigo, decision);
  if (r.ok) toast.success(`${EXITO[decision]}: ${fila.nombre}`, { id: "no-recogido" });
  else toast.error(r.mensaje, { id: "no-recogido" });
}

function Fila({ fila }: { fila: FilaNoRecogido }) {
  const chip = CHIP_NO_RECOGIDO[fila.estado];
  const porRevisar = fila.estado === "POR_REVISAR";
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <p className="font-semibold text-texto">{fila.nombre}</p>
        <p className="cifras text-nota text-texto-suave">{fila.carnet}</p>
      </TableCell>
      <TableCell className="whitespace-normal">
        <p className="text-texto">{NOMBRES_TIPO[fila.tipo]}</p>
        <p className="cifras text-nota text-texto-suave">Turno {fila.turno}</p>
      </TableCell>
      <TableCell className={cn("whitespace-normal", fila.justificacion ? "text-texto" : "text-texto-suave")}>
        {fila.justificacion ?? "Sin justificar"}
      </TableCell>
      <TableCell className={cn("cifras", fila.vez >= 2 ? "font-semibold text-ambar-texto" : "text-texto-suave")}>
        {textoReincidencia(fila.vez)}
      </TableCell>
      <TableCell>
        <ChipEstado tono={chip.tono} texto={chip.texto} icono={chip.icono} />
      </TableCell>
      <TableCell className="text-right">
        {porRevisar && (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!fila.justificacion}
              title={fila.justificacion ? undefined : "No hay justificación que aceptar"}
              onClick={() => decidir(fila, "JUSTIFICACION_ACEPTADA")}
            >
              Aceptar justificación
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => decidir(fila, "FALTA_REGISTRADA")}>
              Registrar falta
            </Button>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

/** Tabla de no recogidos con sus dos acciones por fila. */
export function TablaNoRecogidos({ filas }: { filas: FilaNoRecogido[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Estudiante</TableHead>
          <TableHead>Servicio</TableHead>
          <TableHead>Justificación</TableHead>
          <TableHead>Reincidencia</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="text-right">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((f) => (
          <Fila key={f.codigo} fila={f} />
        ))}
      </TableBody>
    </Table>
  );
}
