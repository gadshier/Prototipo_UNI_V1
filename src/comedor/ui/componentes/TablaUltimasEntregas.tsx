import { formatearHora, type Contadores, type Entrega } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { nombreModalidad } from "./etiquetas";
import { ATENCION_CONVENCIONAL_VISIBLE } from "./interruptores";
import { detalleEntregas } from "./vistaCanales";

type Props = {
  entregas: (Entrega & { nombre: string })[];
  contadores: Contadores;
};

/** Lista de últimas entregas registradas en la terminal de puerta. */
export function TablaUltimasEntregas({ entregas, contadores }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="titulo-seccion text-subtitulo text-texto">Últimas entregas</h2>
        <span className="cifras text-nota text-texto-suave">
          {ATENCION_CONVENCIONAL_VISIBLE
            ? `Digital: ${contadores.entregadasDigital} · Convencional: ${contadores.entregadasConvencional} · Para llevar: ${contadores.paraLlevar}`
            : detalleEntregas(contadores)}
        </span>
      </div>

      {entregas.length === 0 ? (
        <EstadoVacio
          titulo="Sin entregas registradas"
          descripcion="Todavía no se registraron entregas en el servicio seleccionado."
        />
      ) : (
        // Alto máximo fijo con barra de desplazamiento propia: la lista no empuja la página.
        <div
          role="region"
          aria-label="Últimas entregas (desplazable)"
          tabIndex={0}
          className="max-h-72 overflow-y-auto rounded-control border border-linea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hora</TableHead>
              <TableHead>Estudiante</TableHead>
              {ATENCION_CONVENCIONAL_VISIBLE && <TableHead className="hidden @lg:table-cell">Canal</TableHead>}
              <TableHead className="hidden @lg:table-cell">Modalidad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entregas.map((entrega) => (
              <TableRow key={entrega.id}>
                <TableCell className="cifras font-semibold">{formatearHora(entrega.hora)}</TableCell>
                <TableCell className="whitespace-normal">
                  <span className="font-medium text-texto">{entrega.nombre}</span>
                  {entrega.beneficiario && (
                    <span className="cifras ml-2 text-nota text-texto-suave">{entrega.beneficiario}</span>
                  )}
                  {/* En pantallas angostas, canal y modalidad van bajo el nombre. */}
                  <span className="block text-nota text-texto-suave @lg:hidden">
                    {ATENCION_CONVENCIONAL_VISIBLE && `${entrega.canal === "DIGITAL" ? "Reserva digital" : "Convencional"} · `}
                    {nombreModalidad(entrega.modalidad)}
                  </span>
                </TableCell>
                {ATENCION_CONVENCIONAL_VISIBLE && (
                  <TableCell className="hidden @lg:table-cell">
                    {entrega.canal === "DIGITAL" ? "Reserva digital" : "Convencional"}
                  </TableCell>
                )}
                <TableCell className="hidden @lg:table-cell">{nombreModalidad(entrega.modalidad)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
