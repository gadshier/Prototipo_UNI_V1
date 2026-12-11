"use client";

import { useState } from "react";
import { toast } from "sonner";
import { accionesGestion, type AccionMenu, type CeldaMenu, type PlatosMenu } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/compartido/ui/dialog";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { NOMBRES_TIPO } from "./etiquetas";
import { CHIP_MENU } from "./etiquetasGestion";

type Props = {
  /** Celda abierta (`null` = ventana cerrada). */
  celda: CeldaMenu | null;
  /** «martes 24 nov» */
  dia: string;
  hoy: string;
  /** `true` si la celda es de hoy o de mañana (menú que también ve el estudiante). */
  esHoyOManana: boolean;
  alCerrar: () => void;
};

const EXITO: Record<AccionMenu, string> = {
  BORRADOR: "Borrador guardado",
  PROGRAMAR: "Publicación programada",
  PUBLICAR: "Menú publicado",
};

const CAMPOS: { clave: keyof PlatosMenu; etiqueta: string }[] = [
  { clave: "entrada", etiqueta: "Entrada" },
  { clave: "principal", etiqueta: "Plato principal" },
  { clave: "bebidaPostre", etiqueta: "Bebida o postre" },
];

function Formulario({ celda, dia, hoy, esHoyOManana, alCerrar }: Props & { celda: CeldaMenu }) {
  const [platos, setPlatos] = useState<PlatosMenu>(celda.platos);
  const [error, setError] = useState<string | null>(null);
  const soloLectura = celda.estado === "SERVIDO";
  const chip = CHIP_MENU[celda.estado];

  const { ejecutar, ocupado } = useAccionUnica((accion: AccionMenu) => {
    const r = accionesGestion.guardarMenu(celda.fecha, celda.tipo, accion, platos, hoy);
    if (r.ok) {
      toast.success(EXITO[accion], { id: "menu-guardado" });
      alCerrar();
    } else setError(r.mensaje);
  });

  const bloqueos = [...new Set(Object.values(celda.bloqueo).filter((m): m is string => Boolean(m)))];

  return (
    <>
      <DialogHeader className="pr-8">
        <DialogTitle className="font-display text-titulo font-bold text-texto">
          {NOMBRES_TIPO[celda.tipo]} · <span className="capitalize">{dia}</span>
        </DialogTitle>
        <DialogDescription>
          {soloLectura ? "Día servido: solo lectura." : "Escribe el menú y elige si queda en borrador, programado o publicado."}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-3">
        <ChipEstado tono={chip.tono} texto={chip.texto} icono={chip.icono} className={chip.clase} />
        <span className="text-cuerpo-sm text-texto-suave">{celda.nota}</span>
      </div>

      <div className="flex flex-col gap-4">
        {CAMPOS.map(({ clave, etiqueta }) => (
          <div key={clave} className="flex flex-col gap-1.5">
            <Label htmlFor={`menu-${clave}`}>{etiqueta}</Label>
            <Input
              id={`menu-${clave}`}
              value={platos[clave]}
              readOnly={soloLectura}
              disabled={soloLectura}
              onChange={(ev) => {
                setPlatos((p) => ({ ...p, [clave]: ev.target.value }));
                setError(null);
              }}
            />
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-cuerpo-sm font-semibold text-rojo-texto">
          {error}
        </p>
      )}
      {!soloLectura && esHoyOManana && (
        <p className="text-nota text-texto-suave">En esta demostración, el cambio no se refleja en la vista del estudiante.</p>
      )}
      {!soloLectura && bloqueos.length > 0 && (
        <ul className="flex flex-col gap-1 text-nota text-texto-suave">
          {bloqueos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <DialogFooter className="gap-2 sm:justify-end">
        {soloLectura ? (
          <Button type="button" variant="outline" onClick={alCerrar}>
            Cerrar
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={ocupado || Boolean(celda.bloqueo.BORRADOR)}
              onClick={() => ejecutar("BORRADOR")}
            >
              Guardar borrador
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={ocupado || Boolean(celda.bloqueo.PROGRAMAR)}
              onClick={() => ejecutar("PROGRAMAR")}
            >
              Programar publicación
            </Button>
            <Button type="button" disabled={ocupado || Boolean(celda.bloqueo.PUBLICAR)} onClick={() => ejecutar("PUBLICAR")}>
              Publicar ahora
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}

/** Ventana para editar el menú de un día y un servicio. Los días servidos solo se leen. */
export function VentanaEdicionMenu(props: Props) {
  const { celda, alCerrar } = props;
  return (
    <Dialog open={celda !== null} onOpenChange={(abierta) => !abierta && alCerrar()}>
      <DialogContent className="top-[calc(50%+1.25rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto sm:max-w-lg">
        {/* `key` por celda: al abrir otra no quedan textos ni errores de la anterior. */}
        {celda && <Formulario key={`${celda.fecha}|${celda.tipo}`} {...props} celda={celda} />}
      </DialogContent>
    </Dialog>
  );
}
