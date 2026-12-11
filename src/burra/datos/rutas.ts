import rutasJson from "./rutas_burra.json";
import { calcularAcumulado } from "../dominio/geometria";
import type { Ruta } from "../dominio/tipos";

const NOMBRES_EN_PANTALLA: Record<string, string> = {
  carabayllo: "Carabayllo",
  ves: "Villa El Salvador (Ruta Sur)",
  sjl: "San Juan de Lurigancho",
  "puente-piedra": "Puente Piedra",
};

const COLORES_RUTA: Record<string, string> = {
  carabayllo: "#2563EB",
  ves: "#0891B2",
  sjl: "#7C3AED",
  "puente-piedra": "#C026D3",
};

/** Las cuatro rutas oficiales de demostración con distancias acumuladas calculadas. */
export const RUTAS: Ruta[] = rutasJson.rutas.map((raw) => {
  const trazado = raw.trazado as [number, number][];
  const acumulado = calcularAcumulado(trazado);
  const longitud =
    acumulado.length > 0
      ? Math.round(acumulado[acumulado.length - 1])
      : raw.longitudMetros;

  return {
    id: raw.id,
    nombre: NOMBRES_EN_PANTALLA[raw.id] ?? raw.nombre,
    color: COLORES_RUTA[raw.id] ?? "#2563EB",
    trazado,
    acumulado,
    longitud,
    paraderos: raw.paraderos.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      posicion: p.posicion as [number, number],
      distanciaEnRuta: p.distanciaEnRuta,
    })),
    horarios: {
      manana: [...raw.horarios.manana],
      noche: [...raw.horarios.noche],
      confirmadas: [...(raw.horarios.confirmadas ?? [])],
    },
    recorridoConfirmado: raw.confirmado.recorrido,
  };
});
