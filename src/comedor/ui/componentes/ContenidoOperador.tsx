"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, IdCard, QrCode, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  CARNET_DEMO,
  CODIGO_RESERVA_DEMO,
  acciones,
  formatearHora,
  selectores,
  useComedor,
  type Modalidad,
} from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { cn } from "@/compartido/utilidades/cn";
import { DialogoConvencional } from "./DialogoConvencional";
import { ResultadoPuerta, type ResultadoPuertaEstado } from "./ResultadoPuerta";
import { TablaUltimasEntregas } from "./TablaUltimasEntregas";
import { ATENCION_CONVENCIONAL_VISIBLE } from "./interruptores";
import { infoEstadoServicio, tituloServicio } from "./etiquetas";

/** Un lector de carnets escribe 9 caracteres; un código de reserva, 8. */
const LARGO_MAXIMO_LECTURA = 32;
/**
 * Una misma lectura repetida dentro de este margen (y en el mismo servicio) se toma como rebote
 * del lector o doble clic. Es corto a propósito: un segundo pase deliberado del presentador
 * (medio segundo después) sí debe mostrar «YA UTILIZADA».
 */
const LECTURA_REPETIDA_MS = 400;

/** Contenido de la terminal de puerta para tableta: lector, resultado grande y atención convencional. */
export function ContenidoOperador() {
  const servicioEnCursoId = useComedor((e) => e.servicioEnCursoId);
  const servicios = useComedor((e) => e.servicios);
  const reloj = useComedor((e) => e.reloj);
  const beneficiarios = useComedor((e) => e.beneficiarios);
  const contadores = useComedor((e) => selectores.contadores(e, servicioEnCursoId));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicioEnCursoId));
  const ultimasEntregas = useComedor((e) => selectores.ultimasEntregas(e, servicioEnCursoId, 8));

  const [entrada, setEntrada] = useState("");
  const [resultado, setResultado] = useState<ResultadoPuertaEstado>(null);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [carnetSugerido, setCarnetSugerido] = useState("");
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);
  // Cada apertura del diálogo lo monta limpio; al cerrarlo no se remonta (conserva su salida).
  const [aperturas, setAperturas] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  // Último código validado: un lector o un doble clic que repite lo mismo al instante se ignora,
  // así una VÁLIDA no se tapa con un YA UTILIZADA fantasma.
  const ultimaLectura = useRef<{ texto: string; servicioId: string; instante: number } | null>(null);
  // La insignia «Lector activo» refleja el foco real del campo (no se queda verde si se pierde).
  const [lectorEnfocado, setLectorEnfocado] = useState(false);
  const convencionalUnaVez = useAccionUnica(confirmarConvencional);

  function enfocarLector() {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  useEffect(() => {
    if (!dialogoAbierto) {
      inputRef.current?.focus();
    }
    // El foco inicial (autoFocus) puede llegar antes de que React escuche `onFocus`.
    setLectorEnfocado(typeof document !== "undefined" && document.activeElement === inputRef.current);
  }, [dialogoAbierto]);

  const servicioActual = servicios.find((s) => s.id === servicioEnCursoId);
  const chip = infoEstadoServicio(estadoMostrado);

  function validarCodigo(texto: string) {
    const limpio = texto.trim();
    if (!limpio) {
      setEntrada("");
      enfocarLector();
      return;
    }
    const ahora = Date.now();
    const previa = ultimaLectura.current;
    if (
      previa &&
      previa.texto === limpio.toUpperCase() &&
      previa.servicioId === servicioEnCursoId &&
      ahora - previa.instante < LECTURA_REPETIDA_MS
    ) {
      setEntrada("");
      enfocarLector();
      return;
    }
    ultimaLectura.current = { texto: limpio.toUpperCase(), servicioId: servicioEnCursoId, instante: ahora };
    const res = acciones.validarEntrega(limpio, servicioEnCursoId);
    setEntrada("");
    if (res.ok) {
      setResultado({
        tipo: "DIGITAL_OK",
        codigoLeido: limpio.toUpperCase(),
        reserva: res.reserva,
        beneficiario: res.beneficiario,
        turno: res.turno,
      });
    } else {
      setResultado({
        tipo: "RECHAZO",
        codigoLeido: limpio.toUpperCase(),
        motivo: res.motivo,
        mensaje: res.mensaje,
      });
    }
    enfocarLector();
  }

  function manejarEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    validarCodigo(entrada);
  }

  function abrirConvencional(sugerencia = "") {
    setErrorDialogo(null);
    setCarnetSugerido(sugerencia);
    setAperturas((n) => n + 1);
    setDialogoAbierto(true);
  }

  function confirmarConvencional(modalidad: Modalidad, carnet?: string) {
    setErrorDialogo(null);
    const res = acciones.atencionConvencional(servicioEnCursoId, modalidad, carnet);
    if (!res.ok) {
      setErrorDialogo(res.mensaje);
      if (res.motivo === "SIN_CUPO" || res.motivo === "SERVICIO_NO_ABIERTO" || res.motivo === "YA_TIENE_RACION") {
        setResultado({
          tipo: "RECHAZO",
          codigoLeido: carnet?.toUpperCase() ?? "",
          motivo: res.motivo,
          mensaje: res.mensaje,
        });
      }
      return;
    }
    const nombrePersona = res.entrega.beneficiario
      ? beneficiarios.find((b) => b.codigo === res.entrega.beneficiario)?.nombre
      : undefined;
    setDialogoAbierto(false);
    setResultado({
      tipo: "CONVENCIONAL_OK",
      entrega: res.entrega,
      nombrePersona,
    });
    toast.success("Atención convencional registrada");
    enfocarLector();
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 @lg:flex-row @lg:items-center @lg:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-titulo font-bold text-texto">Terminal de puerta</h1>
            <ChipEstado tono={chip.tono} texto={chip.texto} />
          </div>
          <p className="cifras flex items-center gap-2 text-cuerpo-sm text-texto-suave">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            Hora demo: {formatearHora(reloj)} · {servicioActual ? tituloServicio(servicioActual) : servicioEnCursoId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="servicio-en-curso" className="text-nota font-semibold text-texto-suave">
              Servicio en curso
            </Label>
            <Select
              value={servicioEnCursoId}
              onValueChange={(id) => {
                // Otro servicio: la próxima lectura cuenta siempre, aunque repita el código.
                ultimaLectura.current = null;
                const res = acciones.cambiarServicioEnCurso(id);
                if (!res.ok) toast.error(res.mensaje);
                else setResultado(null);
                enfocarLector();
              }}
            >
              <SelectTrigger id="servicio-en-curso" className="h-12 min-w-56 text-cuerpo-sm font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                onCloseAutoFocus={(e) => {
                  // El foco vuelve al lector, no al selector: el operador sigue pasando carnets.
                  e.preventDefault();
                  inputRef.current?.focus();
                }}
              >
                {servicios.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {tituloServicio(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-control border border-linea bg-fondo px-4 py-2 text-center">
            <div>
              <p className="text-nota text-texto-suave">Entregadas</p>
              <p className="cifras font-display text-subtitulo font-semibold text-verde-texto">
                {contadores.entregadas}
              </p>
            </div>
            <div>
              <p className="text-nota text-texto-suave">Retenidas</p>
              <p className="cifras font-display text-subtitulo font-semibold text-texto">{contadores.retenidas}</p>
            </div>
            <div>
              <p className="text-nota text-texto-suave">Disponibles</p>
              <p className="cifras font-display text-subtitulo font-semibold text-acento">{contadores.disponibles}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-6 @2xl:grid-cols-12">
        <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 @2xl:col-span-5">
          {/* Sin salto de línea y de ancho fijo: el cambio de estado no debe mover nada (un clic en un botón
              de abajo quita el foco al lector y no puede desplazar el botón bajo el puntero).
              Sin foco no se dice «en pausa» (confundía): se ofrece la acción «Activar lector». */}
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="lector-puerta" className="min-w-0 text-subtitulo font-semibold text-texto">
              Pasa el carnet o escribe el código
            </Label>
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              aria-label={lectorEnfocado ? "Lector activo" : "Activar lector"}
              className={cn(
                "inline-flex min-h-11 w-36 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-nota font-semibold transition-colors duration-150",
                lectorEnfocado ? "text-verde-texto" : "text-texto-suave hover:bg-hundida hover:text-texto",
              )}
            >
              <span
                aria-hidden
                className={cn("size-2 rounded-full", lectorEnfocado ? "bg-verde motion-safe:animate-pulse" : "bg-linea-fuerte")}
              />
              {lectorEnfocado ? "Lector activo" : "Activar lector"}
            </button>
          </div>
          <p className="-mt-2 text-nota text-texto-suave">
            La reserva se hace en la app. En la puerta solo se verifica: carnet (código de barras) o QR de la reserva.
          </p>

          <form onSubmit={manejarEnvio} className="flex flex-col gap-3">
            <Input
              ref={inputRef}
              id="lector-puerta"
              // Tras «Reiniciar ahora» el foco vuelve aquí y no al icono (BotonReiniciarComedor).
              data-foco-tras-reinicio=""
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              onFocus={() => setLectorEnfocado(true)}
              onBlur={() => setLectorEnfocado(false)}
              placeholder={`Ej. ${CARNET_DEMO} o ${CODIGO_RESERVA_DEMO}`}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={LARGO_MAXIMO_LECTURA}
              className="cifras h-14 text-subtitulo tracking-wide"
            />
            <Button type="submit" size="lg" className="h-12 w-full">
              Validar ingreso
            </Button>
          </form>

          <div className="flex flex-col gap-2 border-t border-linea pt-4">
            <p className="text-nota font-semibold text-texto-suave">Atajos de demostración</p>
            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 justify-start"
                onClick={() => validarCodigo(CODIGO_RESERVA_DEMO)}
              >
                <QrCode aria-hidden />
                Usar código de reserva demo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 justify-start"
                onClick={() => validarCodigo(CARNET_DEMO)}
              >
                <IdCard aria-hidden />
                Usar carnet demo
              </Button>
            </div>
          </div>

          {/* Excepción (requerimiento de transición gradual): oculta tras el interruptor; la lógica sigue en el dominio. */}
          {ATENCION_CONVENCIONAL_VISIBLE && (
            <div className="flex flex-col items-start gap-1 border-t border-linea pt-3">
            <Button
              type="button"
              variant="ghost"
              className="-ml-2 h-11 text-texto-suave hover:text-texto"
              onClick={() => abrirConvencional("")}
            >
              <UserPlus aria-hidden />
              Excepción: llegó sin reserva
            </Button>
            <p className="text-nota text-texto-suave">
              Solo para quien aún no usa la app. Se registra como atención convencional y descuenta del mismo total.
            </p>
            </div>
          )}
        </section>

        <div className="@2xl:col-span-7">
          <ResultadoPuerta
            resultado={resultado}
            alOfrecerConvencional={ATENCION_CONVENCIONAL_VISIBLE ? (carnet) => abrirConvencional(carnet) : undefined}
          />
        </div>
      </div>

      <TablaUltimasEntregas entregas={ultimasEntregas} contadores={contadores} />

      <DialogoConvencional
        key={aperturas}
        abierto={dialogoAbierto}
        carnetInicial={carnetSugerido}
        error={errorDialogo}
        alCambiarAbierto={(abierto) => {
          setDialogoAbierto(abierto);
          if (!abierto) enfocarLector();
        }}
        alConfirmar={(modalidad, carnet) => convencionalUnaVez.ejecutar(modalidad, carnet)}
        ocupado={convencionalUnaVez.ocupado}
        alCerrarEnfocar={() => inputRef.current?.focus()}
      />
    </div>
  );
}
