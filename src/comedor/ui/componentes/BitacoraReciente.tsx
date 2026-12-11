import { formatearHora, type Evento } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { Desplegable } from "./Desplegable";
import { etiquetaEvento } from "./etiquetas";
import { detalleVisible } from "./textoBitacora";
import { eventosVisibles } from "./vistaCanales";

type Props = {
  eventos: Evento[];
};

/** Actividad reciente de la bitácora del Comedor: desplegable, cerrada al inicio y con desplazamiento interno. */
export function BitacoraReciente({ eventos: todos }: Props) {
  // Con la atención convencional oculta, sus entregas no se listan (siguen en el registro del dominio).
  const eventos = eventosVisibles(todos);
  return (
    <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <Desplegable
        titulo="Bitácora reciente"
        encabezado="h2"
        resumen={eventos.length === 0 ? "Sin registros" : eventos.length === 1 ? "Último registro" : `Últimos ${eventos.length} registros`}
        claseCuerpo="max-h-80 overflow-y-auto rounded-control border border-linea"
        etiquetaCuerpo="Bitácora reciente (desplazable)"
      >
      {eventos.length === 0 ? (
        <EstadoVacio
          titulo="Sin actividad registrada"
          descripcion="Las reservas, entregas y acciones de demostración aparecerán aquí."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hora</TableHead>
              <TableHead className="hidden md:table-cell">Actor</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eventos.map((ev, indice) => (
              <TableRow key={`${ev.hora}-${ev.tipo}-${indice}`}>
                <TableCell className="cifras font-semibold">{formatearHora(ev.hora)}</TableCell>
                <TableCell className="hidden font-medium text-texto md:table-cell">{ev.actor}</TableCell>
                <TableCell className="whitespace-normal text-texto-suave">
                  {etiquetaEvento(ev.tipo)}
                  <span className="block text-nota md:hidden">{ev.actor}</span>
                </TableCell>
                <TableCell className="whitespace-normal break-words text-texto">{detalleVisible(ev.detalle)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      </Desplegable>
    </section>
  );
}
