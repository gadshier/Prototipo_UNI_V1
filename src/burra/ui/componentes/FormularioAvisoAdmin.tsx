"use client";

import { Send, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RUTAS, acciones, type PrioridadAviso } from "@/burra/aplicacion";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/compartido/ui/select";
import { Textarea } from "@/compartido/ui/textarea";

/** Formulario «Publicar aviso» para estudiantes (ESPEC §7.5). */
export function FormularioAvisoAdmin() {
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [rutaId, setRutaId] = useState<string>("TODAS");
  const [prioridad, setPrioridad] = useState<PrioridadAviso>("INFORMATIVA");
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const publicar = useAccionUnica(() => {
    setErrorForm(null);
    const res = acciones.publicarAviso(titulo, texto, rutaId, prioridad);
    if (!res.ok) {
      setErrorForm(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    setTitulo("");
    setTexto("");
    toast.success("Aviso publicado (simulación)", {
      description: "Ya aparece en la bandeja del estudiante.",
    });
  });

  // Un doble envío del formulario publica una sola vez (y no muestra «texto vacío» tras el éxito).
  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    publicar.ejecutar();
  };

  return (
    <section
      aria-labelledby="titulo-publicar-aviso"
      className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="space-y-1">
        <h2
          id="titulo-publicar-aviso"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Publicar aviso
        </h2>
        <p className="text-nota text-texto-suave">
          El mensaje aparece al instante en la pestaña Avisos del estudiante
          (solo dentro de la simulación).
        </p>
      </div>

      {errorForm && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertDescription>{errorForm}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={alEnviar} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="aviso-titulo">Título del aviso</Label>
          <Input
            id="aviso-titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ejemplo: Salida adicional en turno mañana"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="aviso-texto">Mensaje</Label>
          <Textarea
            id="aviso-texto"
            rows={3}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Describe la novedad para los estudiantes"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="aviso-ruta">Ruta destino</Label>
            <Select value={rutaId} onValueChange={setRutaId}>
              <SelectTrigger id="aviso-ruta" className="w-full bg-superficie">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODAS">Todas las rutas</SelectItem>
                {RUTAS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="aviso-prioridad">Prioridad</Label>
            <Select
              value={prioridad}
              onValueChange={(v) => setPrioridad(v as PrioridadAviso)}
            >
              <SelectTrigger
                id="aviso-prioridad"
                className="w-full bg-superficie"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INFORMATIVA">Informativa</SelectItem>
                <SelectItem value="ADVERTENCIA">Advertencia</SelectItem>
                <SelectItem value="URGENTE">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" disabled={publicar.ocupado} className="w-full sm:w-auto">
          <Send aria-hidden className="size-4" strokeWidth={1.75} />
          Publicar aviso
        </Button>
      </form>
    </section>
  );
}
