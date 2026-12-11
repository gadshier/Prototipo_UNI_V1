import { useCallback, useEffect, useRef, useState } from "react";

export type OpcionesAccionUnica = {
  /** Tiempo mínimo (ms) en que se ignoran clics repetidos. Por defecto 500. */
  esperaMs?: number;
  /**
   * Si la acción devuelve una promesa que no termina, a los cuántos ms se
   * vuelve a habilitar el botón igualmente. Por defecto 10 000.
   */
  maxEsperaMs?: number;
};

function esPromesa(valor: unknown): valor is PromiseLike<unknown> {
  return (
    (typeof valor === "object" || typeof valor === "function") &&
    valor !== null &&
    typeof (valor as { then?: unknown }).then === "function"
  );
}

/**
 * Evita el doble envío: la primera llamada ejecuta la acción y las siguientes
 * se ignoran durante `esperaMs` (y, si la acción devuelve una promesa, hasta
 * que termine o pasen `maxEsperaMs`). `ocupado` sirve para deshabilitar el
 * botón mientras tanto.
 *
 *   const { ejecutar, ocupado } = useAccionUnica(() => confirmarReserva());
 *   <Button onClick={() => ejecutar()} disabled={ocupado}>Confirmar reserva</Button>
 *
 * El bloqueo usa una referencia, así que también frena dos clics en el mismo
 * instante (antes de que React vuelva a pintar). Nunca deja el botón bloqueado:
 * se libera si la acción lanza, si su promesa no termina a tiempo y al desmontar.
 */
export function useAccionUnica<A extends unknown[], R>(
  accion: (...args: A) => R,
  { esperaMs = 500, maxEsperaMs = 10_000 }: OpcionesAccionUnica = {},
): { ejecutar: (...args: A) => R | undefined; ocupado: boolean } {
  const bloqueado = useRef(false);
  // Cada ejecución tiene su turno: una promesa vieja no libera una ejecución nueva.
  const turno = useRef(0);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const limite = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [ocupado, setOcupado] = useState(false);
  const ultimaAccion = useRef(accion);

  useEffect(() => {
    ultimaAccion.current = accion;
  });

  const liberar = useCallback((suTurno: number) => {
    if (suTurno !== turno.current) return;
    turno.current++;
    clearTimeout(temporizador.current);
    clearTimeout(limite.current);
    bloqueado.current = false;
    setOcupado(false);
  }, []);

  // Al desmontar (o en el doble montaje de StrictMode) se suelta cualquier bloqueo.
  useEffect(
    () => () => {
      if (bloqueado.current) liberar(turno.current);
    },
    [liberar],
  );

  const ejecutar = useCallback(
    (...args: A): R | undefined => {
      if (bloqueado.current) return undefined;
      bloqueado.current = true;
      setOcupado(true);
      const suTurno = turno.current;
      const inicio = Date.now();
      const liberarTrasEspera = () => {
        if (suTurno !== turno.current) return;
        clearTimeout(temporizador.current);
        const resta = Math.max(0, esperaMs - (Date.now() - inicio));
        temporizador.current = setTimeout(() => liberar(suTurno), resta);
      };
      let resultado: R;
      try {
        resultado = ultimaAccion.current(...args);
      } catch (error) {
        liberar(suTurno);
        throw error;
      }
      if (esPromesa(resultado)) {
        limite.current = setTimeout(() => liberar(suTurno), Math.max(esperaMs, maxEsperaMs));
        resultado.then(liberarTrasEspera, liberarTrasEspera);
      } else {
        liberarTrasEspera();
      }
      return resultado;
    },
    [esperaMs, maxEsperaMs, liberar],
  );

  return { ejecutar, ocupado };
}
